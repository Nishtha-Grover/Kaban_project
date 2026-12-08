import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as tasksApi from '../api/tasksApi.js';
import { transitionError } from '../utils/dependencyRules.js';
import { buildDependencyIndex, computeLockStates, criticalPath } from '../utils/graph.js';
import { calculateMetrics } from '../utils/metrics.js';
import { useAuth } from './AuthContext.jsx';

const BoardContext = createContext(null);

export function BoardProvider({ children }) {
  const { user, status: authStatus } = useAuth();
  const owner = user ? `database-${user.id}` : null;

  const [tasks, setTasks] = useState({});
  const [activities, setActivities] = useState([]);
  const [history, setHistory] = useState({ revision: 0, canUndo: false, label: '' });
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Transient animation states
  const [justMovedId, setJustMovedId] = useState(null);
  const [justUnlockedIds, setJustUnlockedIds] = useState([]);
  const [highlightId, setHighlightId] = useState(null);

  // ℹ core React (not a new library): useRef keeps latest owner, tasks, history, and guard flags inside async mutations.
  const ownerRef = useRef(owner);
  ownerRef.current = owner;
  // ℹ core React (not a new library): useRef avoids stale task snapshots when serialising mutations.
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  // ℹ core React (not a new library): useRef avoids stale ready/busy checks during async operations.
  const readyRef = useRef(ready);
  readyRef.current = ready;
  // ℹ core React (not a new library): useRef enforces serialised mutations one at a time.
  const busyRef = useRef(busy);
  busyRef.current = busy;
  // ℹ core React (not a new library): useRef keeps current revision accessible inside undo/reset calls.
  const historyRef = useRef(history);
  historyRef.current = history;
  // ℹ core React (not a new library): useRef tracks transient highlight timeouts for cleanup.
  const pulseTimerRef = useRef(0);

  // ℹ core React (not a new library): useCallback keeps owner assertion stable inside async reads and writes.
  const assertOwner = useCallback((expectedOwner) => {
    if (!expectedOwner || expectedOwner !== ownerRef.current) {
      throw new Error('Your session changed. Reload before editing.');
    }
  }, []);

  // ℹ core React (not a new library): useCallback keeps revision-checked board reader stable.
  const readBoard = useCallback(
    async (expectedOwner, attempt = 0) => {
      const before = await tasksApi.loadHistory();
      const [taskList, activityDocs] = await Promise.all([
        tasksApi.loadDatabaseTasks(),
        tasksApi.loadActivities(),
      ]);
      const after = await tasksApi.loadHistory();
      if (before.revision !== after.revision) {
        if (attempt < 2) return readBoard(expectedOwner, attempt + 1);
        throw new Error('The board is changing in another tab. Wait a moment and reload.');
      }
      assertOwner(expectedOwner);

      const nextTasks = Object.fromEntries(taskList.map((task) => [task.id, task]));
      const nextActivities = activityDocs.map((item) => ({
        id: item._id,
        type: item.action,
        message: item.message,
        taskId: item.task,
        createdAt: item.createdAt,
      }));

      setHistory(after);
      setTasks(nextTasks);
      setActivities(nextActivities);
      return { tasks: nextTasks, activities: nextActivities, history: after };
    },
    [assertOwner]
  );

  // ℹ core React (not a new library): useCallback keeps loadState stable for effect and retry calls.
  const loadState = useCallback(async () => {
    if (!ownerRef.current) return;
    if (busyRef.current) throw new Error('Wait for the current save to finish.');
    const expectedOwner = ownerRef.current;

    busyRef.current = true;
    readyRef.current = false;
    setBusy(true);
    setReady(false);
    setStatus('loading');
    setError('');
    setHistory({ revision: 0, canUndo: false, label: '' });

    try {
      assertOwner(expectedOwner);
      await readBoard(expectedOwner);
      readyRef.current = true;
      setReady(true);
      setStatus('ready');
    } catch (err) {
      setError(err.message || 'Could not load your board.');
      setStatus('error');
      throw err;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [assertOwner, readBoard]);

  useEffect(() => {
    if (authStatus === 'authed' && owner) {
      loadState().catch(() => {});
    } else if (authStatus === 'guest') {
      setTasks({});
      setActivities([]);
      setReady(false);
      readyRef.current = false;
    }
  }, [authStatus, owner, loadState]);

  useEffect(() => () => window.clearTimeout(pulseTimerRef.current), []);

  // ℹ core React (not a new library): useCallback keeps transient card highlight trigger stable.
  const flashHighlight = useCallback((id) => {
    setHighlightId(id);
    window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setHighlightId(null), 2600);
  }, []);

  // ℹ core React (not a new library): useCallback serialises writes and reconciles board state via readBoard.
  const mutate = useCallback(
    async (action) => {
      const expectedOwner = ownerRef.current;
      assertOwner(expectedOwner);
      if (!readyRef.current) {
        throw new Error(
          'Reload the board before editing. A previous request may have saved on the server.'
        );
      }
      if (busyRef.current) {
        throw new Error('A task is being saved. Wait a moment before changing another task.');
      }

      busyRef.current = true;
      setBusy(true);
      try {
        const result = await action();
        assertOwner(expectedOwner);
        const updated = await readBoard(expectedOwner);
        return { result, ...updated };
      } catch (err) {
        // Never retry failed writes; mark board unready until reload.
        readyRef.current = false;
        setReady(false);
        err.message = `${err.message} Reload the board to check its latest saved state before trying again.`;
        throw err;
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [assertOwner, readBoard]
  );

  // ℹ core React (not a new library): useCallback keeps task lookup helper stable across mutations.
  const taskAt = useCallback((id) => {
    const task = tasksRef.current[id];
    if (!task) throw new Error('This task is unavailable. Reload the board.');
    return task;
  }, []);

  // ℹ core React (not a new library): useMemo caches derived lock states whenever tasks change.
  const locks = useMemo(() => computeLockStates(tasks), [tasks]);
  // ℹ core React (not a new library): useMemo caches forward/reverse dependency maps.
  const index = useMemo(() => buildDependencyIndex(tasks), [tasks]);
  // ℹ core React (not a new library): useMemo caches board metrics without recomputing on unrelated renders.
  const metrics = useMemo(
    () => calculateMetrics(Object.values(tasks), (id) => locks[id] || { locked: false, blockingDeps: [] }),
    [tasks, locks]
  );
  // ℹ core React (not a new library): useMemo caches the longest unfinished critical chain.
  const criticalChain = useMemo(() => criticalPath(tasks), [tasks]);

  // ℹ core React (not a new library): useCallback provides memoized lock lookup to Board consumers.
  const getLockState = useCallback(
    (id) => locks[id] || { locked: false, blockingDeps: [] },
    [locks]
  );

  // ℹ core React (not a new library): useCallback provides memoized dependency lookup to Graph and Board.
  const getTaskDependencies = useCallback(
    (id) => ({
      prerequisites: [...(index.prerequisites.get(id) || [])],
      dependents: [...(index.dependents.get(id) || [])],
      missing: [...(index.missing.get(id) || [])],
    }),
    [index]
  );

  // ℹ core React (not a new library): useCallback keeps task creation handler stable across Board/QuickCapture.
  const addTask = useCallback(
    async (data) => {
      const { result: created } = await mutate(() => tasksApi.createDatabaseTask(data));
      flashHighlight(created.id);
      return created.id;
    },
    [mutate, flashHighlight]
  );

  // ℹ core React (not a new library): useCallback keeps task edit handler stable for TaskModal.
  const updateTask = useCallback(
    async (id, data) => {
      const { result: updated } = await mutate(() => tasksApi.updateDatabaseTask(taskAt(id), data));
      flashHighlight(updated.id);
      return updated;
    },
    [mutate, taskAt, flashHighlight]
  );

  // Optimistic status move with rollback and unlock-cascade detection.
  // ℹ core React (not a new library): useCallback keeps optimistic status move + rollback handler stable.
  const updateTaskStatus = useCallback(
    async (id, nextStatus) => {
      const currentTasks = tasksRef.current;
      const err = transitionError(currentTasks, id, nextStatus);
      if (err) throw new Error(err);

      const snapshotTasks = currentTasks;
      const prevLocks = computeLockStates(snapshotTasks);
      const targetTask = taskAt(id);

      setJustMovedId(id);
      setTasks((prev) => ({
        ...prev,
        [id]: { ...prev[id], status: nextStatus },
      }));

      try {
        const { tasks: freshTasks } = await mutate(() =>
          tasksApi.updateDatabaseTask(targetTask, { status: nextStatus })
        );
        const freshLocks = computeLockStates(freshTasks);
        const unlocked = Object.keys(freshTasks).filter(
          (tid) =>
            tid !== id &&
            freshTasks[tid].status === 'todo' &&
            prevLocks[tid]?.locked &&
            !freshLocks[tid]?.locked
        );
        if (unlocked.length) {
          setJustUnlockedIds(unlocked);
          window.setTimeout(() => setJustUnlockedIds([]), 3000);
        }
        window.setTimeout(() => setJustMovedId(null), 900);
        return { unlockedIds: unlocked };
      } catch (err2) {
        setTasks(snapshotTasks);
        setJustMovedId(null);
        throw err2;
      }
    },
    [mutate, taskAt]
  );

  // ℹ core React (not a new library): useCallback keeps delete handler stable for TaskCard.
  const deleteTask = useCallback(
    async (id) => {
      await mutate(() => tasksApi.deleteDatabaseTask(taskAt(id)));
    },
    [mutate, taskAt]
  );

  // ℹ core React (not a new library): useCallback keeps library batch import handler stable for LibraryModal/Onboarding.
  const importTasks = useCallback(
    async (items) => {
      const fields = ['title', 'description', 'priority', 'category', 'dueDate', 'tags'];
      const payload = items.map((item) => ({
        ...Object.fromEntries(
          fields.filter((k) => item[k] !== undefined).map((k) => [k, item[k]])
        ),
        dependsOn: [],
      }));
      const { result: imported } = await mutate(() => tasksApi.importLibraryTasks(payload));
      return imported;
    },
    [mutate]
  );

  // ℹ core React (not a new library): useCallback keeps browser backup import handler stable for MigrationDialog.
  const importBrowserTasks = useCallback(
    async (items) => {
      const { result } = await mutate(() => tasksApi.importBrowserTasks(items));
      return result;
    },
    [mutate]
  );

  // ℹ core React (not a new library): useCallback keeps undo handler stable for Topbar and hotkeys.
  const undoLastAction = useCallback(async () => {
    if (!readyRef.current || !historyRef.current.canUndo) return false;
    await mutate(() => tasksApi.undoBoardAction(historyRef.current.revision));
    return true;
  }, [mutate]);

  // ℹ core React (not a new library): useCallback keeps board reset handler stable for Board danger zone.
  const resetBoard = useCallback(async () => {
    await mutate(() => tasksApi.resetDatabaseBoard(historyRef.current.revision));
  }, [mutate]);

  const canUndo = ready && history.canUndo;
  const undoInfo = {
    count: canUndo ? 1 : 0,
    label: history.label || 'Nothing to undo',
  };

  return (
    <BoardContext.Provider
      value={{
        tasks,
        activities,
        history,
        locks,
        index,
        metrics,
        criticalChain,
        status,
        ready,
        busy,
        error,
        owner,
        canUndo,
        undoInfo,
        justMovedId,
        justUnlockedIds,
        highlightId,
        loadState,
        addTask,
        updateTask,
        updateTaskStatus,
        deleteTask,
        importTasks,
        importBrowserTasks,
        undoLastAction,
        resetBoard,
        getLockState,
        getTaskDependencies,
      }}
    >
      {children}
    </BoardContext.Provider>
  );
}

export function useBoard() {
  const ctx = useContext(BoardContext);
  if (!ctx) throw new Error('useBoard must be used within BoardProvider.');
  return ctx;
}
