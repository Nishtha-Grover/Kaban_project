import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useBoard } from '../../context/BoardContext.jsx';
import { useFocus } from '../../context/FocusContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { fuzzyMatch } from '../../utils/fuzzy.js';
import { computeNextUp } from '../../utils/nextUp.js';
import {
  ActivityIcon,
  BoardIcon,
  BoltIcon,
  CapIcon,
  DatabaseIcon,
  GraphIcon,
  HomeIcon,
  KeyboardIcon,
  LockIcon,
  LogoutIcon,
  PlusIcon,
  SearchIcon,
  SidebarIcon,
  TargetIcon,
  UndoIcon,
} from '../ui/Icons.jsx';
import { Kbd } from '../ui/Kbd.jsx';

function HighlightText({ text, indices = [] }) {
  if (!indices.length) return <span>{text}</span>;
  const set = new Set(indices);
  return (
    <span>
      {Array.from(text).map((ch, idx) =>
        set.has(idx) ? (
          <strong key={idx} className="font-extrabold underline decoration-sun decoration-4 underline-offset-2">
            {ch}
          </strong>
        ) : (
          <span key={idx}>{ch}</span>
        )
      )}
    </span>
  );
}

export function CommandPalette() {
  const {
    paletteOpen,
    setPaletteOpen,
    openQuickCapture,
    setLibraryOpen,
    setMigrationOpen,
    setShortcutsOpen,
    setShowCriticalPath,
    toggleSidebar,
  } = useUI();
  const { tasks, canUndo, undoLastAction, getLockState } = useBoard();
  const { requestFocus } = useFocus();
  const { logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  // ℹ core React (not a new library): useRef traps focus inside the palette dialog.
  const panelRef = useRef(null);

  useFocusTrap(panelRef, paletteOpen);

  useEffect(() => {
    if (paletteOpen) {
      setQuery('');
      setActiveIdx(0);
    }
  }, [paletteOpen]);

  useEffect(() => {
    if (!paletteOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setPaletteOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [paletteOpen, setPaletteOpen]);

  // ℹ core React (not a new library): useMemo caches the top Up Next candidate for the palette action.
  const topUpNextTask = useMemo(() => computeNextUp(tasks, { limit: 1 }).items[0]?.task, [tasks]);

  // ℹ core React (not a new library): useMemo builds the searchable command and task list without re-allocating every render.
  const allItems = useMemo(() => {
    const closeAnd = (fn) => () => {
      setPaletteOpen(false);
      fn();
    };

    const actions = [
      {
        id: 'act-capture',
        group: 'ACTIONS',
        label: 'New task (quick capture)',
        Icon: BoltIcon,
        keys: ['N'],
        run: closeAnd(() => openQuickCapture('todo')),
      },
      {
        id: 'act-form',
        group: 'ACTIONS',
        label: 'New task (full form)',
        Icon: PlusIcon,
        run: closeAnd(() => navigate('/workspace/board/tasks/new')),
      },
      {
        id: 'act-lib',
        group: 'ACTIONS',
        label: 'Open College Library',
        Icon: CapIcon,
        run: closeAnd(() => setLibraryOpen(true)),
      },
      {
        id: 'act-undo',
        group: 'ACTIONS',
        label: 'Undo last action',
        Icon: UndoIcon,
        keys: ['U'],
        run: closeAnd(() => {
          if (!canUndo) {
            toast({ type: 'info', title: 'Nothing to undo.' });
            return;
          }
          undoLastAction().catch((err) =>
            toast({ type: 'error', title: 'Undo failed', message: err.message })
          );
        }),
      },
      {
        id: 'act-focus',
        group: 'ACTIONS',
        label: 'Start focus on top task',
        Icon: TargetIcon,
        keys: ['F'],
        run: closeAnd(() => {
          if (topUpNextTask) requestFocus(topUpNextTask);
          else toast({ type: 'info', title: 'No ready tasks to focus on.' });
        }),
      },
      {
        id: 'act-crit',
        group: 'ACTIONS',
        label: 'Show critical path',
        Icon: GraphIcon,
        run: closeAnd(() => {
          setShowCriticalPath(true);
          navigate('/workspace/graph');
        }),
      },
      {
        id: 'act-mig',
        group: 'ACTIONS',
        label: 'Import older browser tasks',
        Icon: CapIcon,
        run: closeAnd(() => setMigrationOpen(true)),
      },
      {
        id: 'act-intro',
        group: 'ACTIONS',
        label: 'Replay intro',
        Icon: HomeIcon,
        run: closeAnd(() => navigate('/welcome')),
      },
      {
        id: 'act-sidebar',
        group: 'ACTIONS',
        label: 'Toggle sidebar',
        Icon: SidebarIcon,
        keys: ['['],
        run: closeAnd(() => toggleSidebar()),
      },
      {
        id: 'act-keys',
        group: 'ACTIONS',
        label: 'Show keyboard shortcuts',
        Icon: KeyboardIcon,
        keys: ['?'],
        run: closeAnd(() => setShortcutsOpen(true)),
      },
      {
        id: 'act-logout',
        group: 'ACTIONS',
        label: 'Log out',
        Icon: LogoutIcon,
        run: closeAnd(() => logout().catch(() => {})),
      },
    ];

    const goto = [
      { id: 'go-dash', group: 'GO TO', label: 'Dashboard', Icon: HomeIcon, keys: ['G', 'D'], run: closeAnd(() => navigate('/workspace/dashboard')) },
      { id: 'go-board', group: 'GO TO', label: 'Board', Icon: BoardIcon, keys: ['G', 'B'], run: closeAnd(() => navigate('/workspace/board')) },
      { id: 'go-graph', group: 'GO TO', label: 'Dependencies', Icon: GraphIcon, keys: ['G', 'G'], run: closeAnd(() => navigate('/workspace/graph')) },
      { id: 'go-act', group: 'GO TO', label: 'Activity', Icon: ActivityIcon, keys: ['G', 'A'], run: closeAnd(() => navigate('/workspace/activity')) },
      { id: 'go-studio', group: 'GO TO', label: 'Database Studio', Icon: DatabaseIcon, keys: ['G', 'S'], run: closeAnd(() => navigate('/workspace/studio')) },
      {
        id: 'go-legacy',
        group: 'GO TO',
        label: 'Legacy version',
        hint: 'Opens original site in new tab',
        Icon: HomeIcon,
        run: closeAnd(() => window.open('/legacy/index.html', '_blank', 'noopener')),
      },
    ];

    const filters = [
      { id: 'flt-blocked', group: 'FILTERS', label: 'Show blocked', Icon: LockIcon, run: closeAnd(() => navigate('/workspace/board?special=blocked')) },
      { id: 'flt-due', group: 'FILTERS', label: 'Show due soon', Icon: BoardIcon, run: closeAnd(() => navigate('/workspace/board?special=due-soon')) },
      { id: 'flt-overdue', group: 'FILTERS', label: 'Show overdue', Icon: BoardIcon, run: closeAnd(() => navigate('/workspace/board?special=overdue')) },
      { id: 'flt-urgent', group: 'FILTERS', label: 'Show urgent', Icon: BoardIcon, run: closeAnd(() => navigate('/workspace/board?priority=urgent')) },
    ];

    const recentTasks = [...Object.values(tasks)]
      .sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0))
      .map((task) => {
        const locked = task.status === 'todo' && getLockState(task.id).locked;
        return {
          id: `task-${task.id}`,
          group: 'TASKS',
          label: task.title,
          hint: `${task.category || 'General'} · ${task.status}${locked ? ' · locked' : ''}`,
          Icon: locked ? LockIcon : TargetIcon,
          task,
          run: closeAnd(() => navigate(`/workspace/board/tasks/${task.id}`)),
          focusRun: closeAnd(() => requestFocus(task)),
        };
      });

    return { actions, goto, filters, recentTasks };
  }, [
    tasks,
    canUndo,
    topUpNextTask,
    getLockState,
    setPaletteOpen,
    openQuickCapture,
    setLibraryOpen,
    setMigrationOpen,
    setShortcutsOpen,
    setShowCriticalPath,
    toggleSidebar,
    undoLastAction,
    requestFocus,
    logout,
    toast,
    navigate,
  ]);

  // ℹ core React (not a new library): useMemo runs fuzzy search across commands and tasks.
  const results = useMemo(() => {
    const q = query.trim();
    if (!q) {
      return [...allItems.actions, ...allItems.recentTasks.slice(0, 5)];
    }
    const pool = [
      ...allItems.actions,
      ...allItems.goto,
      ...allItems.recentTasks,
      ...allItems.filters,
    ];
    return pool
      .map((item) => {
        const m = fuzzyMatch(q, item.label);
        return m ? { ...item, score: m.score, indices: m.indices } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
  }, [query, allItems]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const handleKeyDown = (event) => {
    if (!results.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIdx((i) => (i + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIdx((i) => (i - 1 + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = results[activeIdx] || results[0];
      if (!chosen) return;
      if (event.shiftKey && chosen.focusRun) chosen.focusRun();
      else chosen.run();
    }
  };

  if (!paletteOpen) return null;

  let lastGroup = '';

  // ℹ core React (not a new library): createPortal keeps Command Palette above all workspace panels.
  return createPortal(
    <div
      className="fixed inset-0 z-80 flex items-start justify-center px-4 pt-[14vh]"
      style={{ backgroundColor: 'rgba(26, 16, 51, 0.55)', backdropFilter: 'blur(6px)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setPaletteOpen(false);
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-[min(640px,92vw)] overflow-hidden rounded-[24px] border-2 border-ink bg-paper shadow-pop-xl animate-[rise-in_200ms_var(--ease-spring)]"
      >
        {/* Input row */}
        <div className="flex h-[60px] items-center gap-3 border-b-2 border-ink px-5">
          <SearchIcon size={20} className="shrink-0 text-ink" />
          <input
            autoFocus
            type="text"
            aria-label="Search commands or tasks"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command or search tasks…"
            className="h-full w-full border-none bg-transparent text-[18px] font-bold text-ink placeholder:text-ink-3 focus:outline-none"
          />
          <Kbd>Esc</Kbd>
        </div>

        {/* Results */}
        <div className="max-h-[360px] overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="py-10 text-center text-[14px] font-bold text-ink-3">
              No matching commands or tasks.
            </p>
          ) : (
            results.map((item, idx) => {
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              const active = idx === activeIdx;
              const Icon = item.Icon;

              return (
                <div key={item.id}>
                  {showGroup && (
                    <p className="t-micro px-3 pt-2.5 pb-1 text-ink-3">{item.group}</p>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => item.run()}
                    style={{
                      animation: !query ? `rise-in 200ms var(--ease-expo) ${Math.min(idx, 10) * 20}ms both` : undefined,
                    }}
                    className={`flex h-12 w-full items-center justify-between gap-3 rounded-[12px] border-2 px-3 text-left transition-colors ${
                      active
                        ? 'border-ink bg-grape text-white'
                        : 'border-transparent text-ink hover:bg-cream'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Icon size={18} className="shrink-0" />
                      <span className="truncate text-[15px] font-bold">
                        <HighlightText text={item.label} indices={item.indices} />
                      </span>
                      {item.hint && (
                        <span
                          className={`hidden truncate text-[12px] font-semibold sm:inline ${
                            active ? 'text-white/80' : 'text-ink-3'
                          }`}
                        >
                          {item.hint}
                        </span>
                      )}
                    </div>

                    {item.keys && (
                      <div className="flex shrink-0 items-center gap-1">
                        {item.keys.map((k) => (
                          <Kbd key={k}>{k}</Kbd>
                        ))}
                      </div>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex h-10 items-center justify-between border-t-2 border-ink bg-cream-2 px-4 text-[12px] font-bold text-ink-2">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Kbd>↑↓</Kbd> navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>↵</Kbd> select
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>Esc</Kbd> close
            </span>
          </div>
          <span className="hidden sm:inline">⇧↵ focus task</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
