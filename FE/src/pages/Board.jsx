import { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import { BoardColumn } from '../components/board/BoardColumn.jsx';
import { FilesDrawer } from '../components/board/FilesDrawer.jsx';
import { TaskCard } from '../components/board/TaskCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Flo } from '../components/ui/Flo.jsx';
import { ChevronDownIcon, SearchIcon, TrashIcon } from '../components/ui/Icons.jsx';
import { Kbd } from '../components/ui/Kbd.jsx';
import { BoardSkeleton } from '../components/ui/Skeleton.jsx';
import { useBoard } from '../context/BoardContext.jsx';
import { useFocus } from '../context/FocusContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { isDueSoon, isOverdue } from '../utils/deadlines.js';
import { computeNextUp } from '../utils/nextUp.js';
import { sortTasks } from '../utils/taskSort.js';

const SPECIAL_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'blocked', label: 'Blocked' },
  { id: 'due-soon', label: 'Due soon' },
  { id: 'overdue', label: 'Overdue' },
];

export default function Board() {
  const {
    tasks,
    status,
    error,
    loadState,
    getLockState,
    getTaskDependencies,
    updateTaskStatus,
    deleteTask,
    resetBoard,
    undoLastAction,
    justMovedId,
    justUnlockedIds,
    highlightId,
  } = useBoard();
  const { requestFocus } = useFocus();
  const { toast } = useToast();
  const { burst, openQuickCapture } = useUI();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // ℹ core React (not a new library): useMemo identifies the single #1 Up Next task to display its badge.
  const topUpNextId = useMemo(() => computeNextUp(tasks, { limit: 1 }).items[0]?.task.id || null, [tasks]);

  const search = searchParams.get('q') || '';
  const priority = searchParams.get('priority') || 'all';
  const category = searchParams.get('category') || 'all';
  const special = searchParams.get('special') || 'all';
  const sort = searchParams.get('sort') || 'created-desc';

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || (key === 'sort' && value === 'created-desc')) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
    searchInputRef.current?.focus();
  };

  // ℹ core React (not a new library): useRef targets the search input for the "/" shortcut and clear button.
  const searchInputRef = useRef(null);
  // ℹ core React (not a new library): useRef observes the mobile horizontal snap scroller for pagination dots.
  const snapRef = useRef(null);

  const [draggingId, setDraggingId] = useState(null);
  const [shakingId, setShakingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [filesTask, setFilesTask] = useState(null);
  const [activeMobileCol, setActiveMobileCol] = useState(0);

  // Sync live filesTask title if board changes
  useEffect(() => {
    if (filesTask && tasks[filesTask.id]) {
      setFilesTask(tasks[filesTask.id]);
    }
  }, [tasks, filesTask]);

  // ℹ core React (not a new library): useMemo converts the task dictionary to an array when tasks change.
  const allTasksList = useMemo(() => Object.values(tasks), [tasks]);

  // ℹ core React (not a new library): useMemo derives sorted categories for the Category filter select.
  const categories = useMemo(() => {
    return [...new Set(allTasksList.map((t) => t.category || 'General'))].sort((a, b) =>
      a.localeCompare(b)
    );
  }, [allTasksList]);

  // ℹ core React (not a new library): useMemo computes live counts for quick-filter chips.
  const specialCounts = useMemo(() => {
    const now = new Date();
    let blocked = 0;
    let dueSoon = 0;
    let overdue = 0;
    for (const task of allTasksList) {
      if (getLockState(task.id).locked && task.status !== 'done') blocked++;
      if (isDueSoon(task, now)) dueSoon++;
      if (isOverdue(task, now)) overdue++;
    }
    return {
      all: allTasksList.length,
      blocked,
      'due-soon': dueSoon,
      overdue,
    };
  }, [allTasksList, getLockState]);

  // ℹ core React (not a new library): useMemo filters and sorts visible tasks cleanly.
  const visibleTasks = useMemo(() => {
    const now = new Date();
    const q = search.trim().toLowerCase();
    const filtered = allTasksList.filter((task) => {
      const lockState = getLockState(task.id);
      const searchable = [task.title, task.description, task.category, ...(task.tags || [])]
        .join(' ')
        .toLowerCase();
      if (q && !searchable.includes(q)) return false;
      if (priority !== 'all' && task.priority !== priority) return false;
      if (category !== 'all' && (task.category || 'General') !== category) return false;
      if (special === 'blocked' && !lockState.locked) return false;
      if (special === 'overdue' && !isOverdue(task, now)) return false;
      if (special === 'due-soon' && !isDueSoon(task, now)) return false;
      return true;
    });
    return sortTasks(filtered, sort);
  }, [allTasksList, search, priority, category, special, sort, getLockState]);

  // ℹ core React (not a new library): useMemo groups filtered tasks into the three Kanban columns.
  const byColumn = useMemo(
    () => ({
      todo: visibleTasks.filter((t) => t.status === 'todo'),
      inprogress: visibleTasks.filter((t) => t.status === 'inprogress'),
      done: visibleTasks.filter((t) => t.status === 'done'),
    }),
    [visibleTasks]
  );

  const hasFilters = Boolean(
    search.trim() || priority !== 'all' || category !== 'all' || special !== 'all'
  );

  const handleMove = async (taskId, nextStatus) => {
    const task = tasks[taskId];
    if (!task || task.status === nextStatus) return;

    const lock = getLockState(taskId);
    if ((nextStatus === 'inprogress' || nextStatus === 'done') && lock.locked) {
      setShakingId(taskId);
      window.setTimeout(() => setShakingId(null), 500);
      const blockers = lock.blockingDeps.map((t) => `“${t}”`).join(', ');
      toast({
        type: 'warn',
        title: `Locked — “${task.title}” is waiting on ${blockers}.`,
      });
      return;
    }

    try {
      const { unlockedIds } = await updateTaskStatus(taskId, nextStatus);
      const colNames = { todo: 'To do', inprogress: 'In progress', done: 'Done' };

      if (nextStatus === 'done') {
        const cardEl = document.querySelector(`[data-task-id="${taskId}"]`);
        const rect = cardEl?.getBoundingClientRect();
        burst({
          x: rect ? rect.left + rect.width / 2 : undefined,
          y: rect ? rect.top + 30 : undefined,
          count: 16,
        });
        toast({
          type: 'success',
          title: `Nice. “${task.title}” is done 🎉`,
        });
      } else {
        toast({
          type: 'success',
          title: `Moved “${task.title}” to ${colNames[nextStatus]}.`,
        });
      }

      if (unlockedIds?.length) {
        toast({
          type: 'info',
          title: `${unlockedIds.length} task${unlockedIds.length === 1 ? '' : 's'} unlocked 🔓`,
          action: {
            label: 'Undo',
            onClick: () => {
              undoLastAction().catch((err) =>
                toast({ type: 'error', title: 'Undo failed', message: err.message })
              );
            },
          },
        });
      }
    } catch (err) {
      setShakingId(taskId);
      window.setTimeout(() => setShakingId(null), 500);
      toast({ type: 'error', title: 'Could not move task', message: err.message });
    }
  };

  const handleDragStart = (event, taskId) => {
    if (event.target.closest('button, select, input, a')) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.setData('text/plain', taskId);
    event.dataTransfer.effectAllowed = 'move';
    window.requestAnimationFrame(() => setDraggingId(taskId));
  };

  const handleDragEnd = () => setDraggingId(null);

  const handleDeleteClick = (task) => {
    const deps = getTaskDependencies(task.id).dependents.filter((id) => tasks[id]);
    if (deps.length) {
      toast({
        type: 'warn',
        title: 'Cannot delete prerequisite',
        message: 'Remove prerequisite links from dependent tasks before deleting this task.',
        duration: 8000,
      });
      return;
    }
    setDeleteTarget(task);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteTask(deleteTarget.id);
      toast({ type: 'success', title: 'Task deleted.' });
      setDeleteTarget(null);
    } catch (err) {
      toast({ type: 'error', title: 'Delete failed', message: err.message });
    } finally {
      setDeleting(false);
    }
  };

  const confirmReset = async () => {
    if (resetting) return;
    setResetting(true);
    try {
      await resetBoard();
      toast({
        type: 'info',
        title: 'Board reset.',
        message: 'Undo is available until your next workspace change.',
      });
      setResetOpen(false);
    } catch (err) {
      toast({ type: 'error', title: 'Reset failed', message: err.message });
    } finally {
      setResetting(false);
    }
  };

  const handleMobileScroll = () => {
    const el = snapRef.current;
    if (!el) return;
    const width = el.clientWidth || 1;
    setActiveMobileCol(Math.min(2, Math.max(0, Math.round(el.scrollLeft / (width * 0.86)))));
  };

  if (status === 'loading') return <BoardSkeleton />;

  if (status === 'error') {
    return (
      <Card className="mx-auto max-w-[480px] text-center">
        <div className="flex justify-center">
          <Flo size={96} mood="worried" />
        </div>
        <h2 className="t-h2 mt-3">Could not load your board</h2>
        <p className="mt-2 text-ink-2">{error}</p>
        <div className="mt-5 flex justify-center">
          <Button onClick={() => loadState().catch(() => {})}>Try again</Button>
        </div>
      </Card>
    );
  }

  const draggingTask = draggingId ? tasks[draggingId] : null;
  const draggingLock = draggingTask ? getLockState(draggingTask.id) : { locked: false, blockingDeps: [] };

  const pillSelectClass =
    'h-12 appearance-none rounded-full border-2 border-ink bg-paper pl-4 pr-9 text-[14px] font-bold text-ink focus:shadow-[4px_4px_0_0_var(--color-grape)] focus:outline-none';

  return (
    <div className="space-y-5">
      {/* Sticky Toolbar */}
      <div
        className="sticky top-3 z-20 space-y-3 rounded-[24px] border-2 border-ink p-3 shadow-pop-sm backdrop-blur-md"
        style={{ backgroundColor: 'rgba(255, 248, 236, 0.9)' }}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 max-w-[420px]">
            <SearchIcon
              size={18}
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-3"
            />
            <input
              ref={searchInputRef}
              id="board-search"
              type="search"
              aria-label="Search task titles, descriptions, categories and tags"
              value={search}
              onChange={(e) => setFilter('q', e.target.value)}
              placeholder="Search title, tag, category…"
              className="h-12 w-full rounded-full border-2 border-ink bg-paper pl-11 pr-12 text-[14px] font-semibold text-ink placeholder:text-ink-3 focus:shadow-[4px_4px_0_0_var(--color-grape)] focus:outline-none"
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2">
              <Kbd>/</Kbd>
            </span>
          </div>

          <div className="relative">
            <select
              aria-label="Filter by priority"
              value={priority}
              onChange={(e) => setFilter('priority', e.target.value)}
              className={pillSelectClass}
            >
              <option value="all">All priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <ChevronDownIcon
              size={16}
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setFilter('category', e.target.value)}
              className={pillSelectClass}
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <ChevronDownIcon
              size={16}
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by deadline or blocked status"
              value={special}
              onChange={(e) => setFilter('special', e.target.value)}
              className={pillSelectClass}
            >
              <option value="all">All tasks</option>
              <option value="blocked">Blocked</option>
              <option value="due-soon">Due soon</option>
              <option value="overdue">Overdue</option>
            </select>
            <ChevronDownIcon
              size={16}
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Sort tasks"
              value={sort}
              onChange={(e) => setFilter('sort', e.target.value)}
              className={pillSelectClass}
            >
              <option value="created-desc">Newest first</option>
              <option value="created-asc">Oldest first</option>
              <option value="due-asc">Due: earliest first</option>
              <option value="due-desc">Due: latest first</option>
              <option value="priority-desc">Priority: highest first</option>
              <option value="priority-asc">Priority: lowest first</option>
              <option value="title-asc">Title A–Z</option>
              <option value="title-desc">Title Z–A</option>
            </select>
            <ChevronDownIcon
              size={16}
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
            />
          </div>
        </div>

        {/* Row 2: Quick filter chips + live summary */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {SPECIAL_CHIPS.map((chip) => {
              const active = special === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active ? 'true' : 'false'}
                  onClick={() => setFilter('special', chip.id)}
                  className={`inline-flex h-9 items-center gap-2 rounded-full border-2 border-ink px-3.5 text-[14px] font-extrabold transition-colors ${
                    active
                      ? 'bg-ink text-cream'
                      : 'bg-paper text-ink hover:bg-cream-2'
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] tabular ${
                      active ? 'bg-cream text-ink' : 'bg-cream-2 text-ink'
                    }`}
                  >
                    {specialCounts[chip.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4 text-[13px] font-bold text-ink-2">
            <span role="status" aria-live="polite">
              Showing {visibleTasks.length} of {allTasksList.length} tasks
            </span>
            <button
              type="button"
              disabled={!hasFilters}
              onClick={clearFilters}
              className="text-grape underline underline-offset-2 hover:text-grape-600 disabled:opacity-40 disabled:no-underline"
            >
              Clear filters
            </button>
          </div>
        </div>
      </div>

      {/* 3 Columns (desktop grid / mobile snap strip) */}
      <div
        ref={snapRef}
        onScroll={handleMobileScroll}
        className="grid gap-4 lg:grid-cols-3 max-lg:flex max-lg:snap-x max-lg:snap-mandatory max-lg:overflow-x-auto max-lg:gap-3 max-lg:pb-2"
      >
        {['todo', 'inprogress', 'done'].map((colStatus) => {
          const list = byColumn[colStatus];
          const totalInCol = allTasksList.filter((t) => t.status === colStatus).length;
          return (
            <BoardColumn
              key={colStatus}
              status={colStatus}
              tasksCountTotal={totalInCol}
              visibleCount={list.length}
              draggingTask={draggingTask}
              draggingLocked={draggingLock.locked}
              draggingBlocker={draggingLock.blockingDeps[0] || ''}
              onDropTask={handleMove}
              onAddQuick={() => openQuickCapture('todo')}
              hasActiveFilters={hasFilters}
              onClearFilters={clearFilters}
            >
              {list.map((task, idx) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  allTasks={tasks}
                  lockState={getLockState(task.id)}
                  isUpNext={topUpNextId === task.id}
                  justMoved={justMovedId === task.id}
                  justUnlocked={justUnlockedIds.includes(task.id)}
                  highlighted={highlightId === task.id}
                  shaking={shakingId === task.id}
                  dragging={draggingId === task.id}
                  revealIndex={idx}
                  initialRevealed
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  onMove={handleMove}
                  onEdit={(t) => navigate(`/workspace/board/tasks/${t.id}`)}
                  onDelete={handleDeleteClick}
                  onOpenFiles={(t) => setFilesTask(t)}
                  onFocus={requestFocus}
                />
              ))}
            </BoardColumn>
          );
        })}
      </div>

      {/* Mobile column dots */}
      <div className="flex justify-center gap-2 lg:hidden" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`h-2 w-2 rounded-full border border-ink transition-colors ${
              activeMobileCol === i ? 'bg-grape' : 'bg-paper'
            }`}
          />
        ))}
      </div>

      {/* Danger Zone */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border-2 border-dashed border-coral bg-coral-100/45 p-4">
        <div>
          <p className="text-[14px] font-extrabold text-ink">Danger zone</p>
          <p className="text-[13px] font-medium text-ink-2">
            Reset up to 500 tasks (remove attachments first). Undo remains available until your next change.
          </p>
        </div>
        <Button
          variant="danger"
          size="sm"
          icon={<TrashIcon size={16} />}
          disabled={allTasksList.length === 0}
          onClick={() => setResetOpen(true)}
        >
          Reset board
        </Button>
      </div>

      {/* Nested TaskModal route */}
      <Outlet />

      {/* Files Drawer */}
      <FilesDrawer
        open={Boolean(filesTask)}
        task={filesTask}
        onClose={() => setFilesTask(null)}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete “${deleteTarget?.title}”?`}
        message="It will be removed from your database. You can undo until your next change."
        confirmLabel="Delete task"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Reset confirmation */}
      <ConfirmDialog
        open={resetOpen}
        title="Reset the entire board?"
        message="This removes all tasks in your workspace. You can undo immediately afterwards."
        confirmLabel="Reset board"
        loading={resetting}
        onConfirm={confirmReset}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
