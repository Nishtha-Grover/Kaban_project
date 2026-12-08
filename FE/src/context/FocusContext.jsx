import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useInterval } from '../hooks/useInterval.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { formatYmd } from '../utils/deadlines.js';
import { computeFocusStats, formatClock, remainingMs, shouldLogSprint } from '../utils/focusMath.js';
import { useAuth } from './AuthContext.jsx';
import { useBoard } from './BoardContext.jsx';
import { useToast } from './ToastContext.jsx';
import { useUI } from './UIContext.jsx';

const FocusContext = createContext(null);

export function FocusProvider({ children }) {
  const { user } = useAuth();
  const { tasks, getLockState, updateTaskStatus } = useBoard();
  const { toast } = useToast();
  const { burst } = useUI();

  const userId = user?.id || 'anon';
  const [active, setActive] = useLocalStorage(`flowforge:v2:${userId}:focus-active`, null);
  const [log, setLog] = useLocalStorage(`flowforge:v2:${userId}:focus-log`, []);
  const [minimized, setMinimized] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [promptTask, setPromptTask] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  // ℹ core React (not a new library): useRef remembers original document.title so FocusMode restores it cleanly.
  const prevTitleRef = useRef(typeof document !== 'undefined' ? document.title : 'FlowForge');

  const isRunning = Boolean(active && active.remainingMs === null && !completed);

  useInterval(() => {
    setNow(Date.now());
  }, isRunning ? 250 : null);

  const msLeft = active
    ? active.remainingMs !== null
      ? active.remainingMs
      : remainingMs(active.endsAt, now)
    : 0;

  // ℹ core React (not a new library): useCallback keeps sprint logging helper stable for completion effect.
  const logSession = useCallback(
    (session) => {
      if (!session || session.mode !== 'focus') return;
      const mins = Math.round(session.durationMs / 60000);
      if (!shouldLogSprint(mins)) return;
      const today = formatYmd(new Date());
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 90);
      const cutoffStr = formatYmd(cutoff);
      setLog((prev) => [
        ...(Array.isArray(prev) ? prev.filter((item) => item?.d >= cutoffStr) : []),
        { d: today, m: mins, t: session.taskId },
      ]);
    },
    [setLog]
  );

  // Detect natural completion (either while open or stale on load)
  useEffect(() => {
    if (!active || completed || active.remainingMs !== null) return;
    if (remainingMs(active.endsAt, now) <= 0) {
      setCompleted(true);
      setMinimized(false);
      logSession(active);
      burst({ count: 40 });
    }
  }, [active, completed, now, logSession, burst]);

  // Update browser tab title while active
  useEffect(() => {
    if (!active || completed) {
      if (document.title.startsWith('⏱ ')) {
        document.title = prevTitleRef.current || 'FlowForge';
      }
      return;
    }
    if (!document.title.startsWith('⏱ ')) {
      prevTitleRef.current = document.title;
    }
    const taskTitle = tasks[active.taskId]?.title || 'Focus sprint';
    document.title = `⏱ ${formatClock(msLeft)} · ${taskTitle}`;
    return () => {
      if (document.title.startsWith('⏱ ')) {
        document.title = prevTitleRef.current || 'FlowForge';
      }
    };
  }, [active, completed, msLeft, tasks]);

  // ℹ core React (not a new library): useMemo derives streak and today's sprint minutes from the log.
  const stats = useMemo(() => computeFocusStats(log, new Date()), [log]);

  // ℹ core React (not a new library): useCallback keeps focus trigger stable across cards and hotkeys.
  const requestFocus = useCallback(
    (task) => {
      if (!task) return;
      const lock = getLockState(task.id);
      if (task.status === 'todo' && lock.locked) {
        const blocker = lock.blockingDeps[0] || 'prerequisite';
        toast({
          type: 'warn',
          title: `Locked — finish “${blocker}” first.`,
        });
        return;
      }
      if (task.status === 'done') {
        toast({ type: 'info', title: 'This task is already done.' });
        return;
      }
      setPromptTask(task);
    },
    [getLockState, toast]
  );

  // ℹ core React (not a new library): useCallback keeps timer starter stable for FocusMode dialog.
  const startSession = useCallback(
    async ({ task, minutes = 25, mode = 'focus', moveToInProgress = false }) => {
      if (!task) return;
      if (moveToInProgress && task.status === 'todo') {
        try {
          await updateTaskStatus(task.id, 'inprogress');
        } catch (err) {
          toast({ type: 'error', title: 'Could not start task', message: err.message });
          return;
        }
      }
      const durationMs = minutes * 60 * 1000;
      const startNow = Date.now();
      setActive({
        taskId: task.id,
        mode,
        durationMs,
        endsAt: startNow + durationMs,
        remainingMs: null,
      });
      setNow(startNow);
      setCompleted(false);
      setMinimized(false);
      setPromptTask(null);
    },
    [setActive, updateTaskStatus, toast]
  );

  // ℹ core React (not a new library): useCallback keeps pause/resume toggle stable.
  const togglePause = useCallback(() => {
    if (!active || completed) return;
    if (active.remainingMs === null) {
      const rem = remainingMs(active.endsAt, Date.now());
      setActive({ ...active, remainingMs: rem });
    } else {
      const startNow = Date.now();
      setActive({
        ...active,
        endsAt: startNow + active.remainingMs,
        remainingMs: null,
      });
      setNow(startNow);
    }
  }, [active, completed, setActive]);

  // ℹ core React (not a new library): useCallback keeps +5 min adjuster stable.
  const addFiveMinutes = useCallback(() => {
    if (!active || completed) return;
    const extra = 5 * 60 * 1000;
    if (active.remainingMs !== null) {
      setActive({
        ...active,
        durationMs: active.durationMs + extra,
        remainingMs: active.remainingMs + extra,
      });
    } else {
      setActive({
        ...active,
        durationMs: active.durationMs + extra,
        endsAt: active.endsAt + extra,
      });
    }
  }, [active, completed, setActive]);

  // ℹ core React (not a new library): useCallback keeps preset duration selector stable.
  const setPresetMinutes = useCallback(
    (minutes) => {
      if (!active || active.remainingMs === null || completed) return;
      const durationMs = minutes * 60 * 1000;
      setActive({ ...active, durationMs, remainingMs: durationMs });
    },
    [active, completed, setActive]
  );

  // ℹ core React (not a new library): useCallback keeps sprint stop handler stable.
  const stopSession = useCallback(() => {
    setActive(null);
    setCompleted(false);
    setMinimized(false);
  }, [setActive]);

  // ℹ core React (not a new library): useCallback keeps completion task-done handler stable.
  const markCurrentTaskDone = useCallback(async () => {
    if (!active?.taskId) return;
    const task = tasks[active.taskId];
    if (!task) {
      stopSession();
      return;
    }
    try {
      await updateTaskStatus(task.id, 'done');
      burst({ count: 24 });
      toast({ type: 'success', title: `Nice. “${task.title}” is done 🎉` });
      stopSession();
    } catch (err) {
      toast({ type: 'error', title: 'Could not mark done', message: err.message });
    }
  }, [active, tasks, updateTaskStatus, burst, toast, stopSession]);

  return (
    <FocusContext.Provider
      value={{
        active,
        msLeft,
        minimized,
        setMinimized,
        completed,
        promptTask,
        setPromptTask,
        stats,
        requestFocus,
        startSession,
        togglePause,
        addFiveMinutes,
        setPresetMinutes,
        stopSession,
        markCurrentTaskDone,
      }}
    >
      {children}
    </FocusContext.Provider>
  );
}

export function useFocus() {
  const ctx = useContext(FocusContext);
  if (!ctx) throw new Error('useFocus must be used within FocusProvider.');
  return ctx;
}
