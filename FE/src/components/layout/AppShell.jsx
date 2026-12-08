import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useBoard } from '../../context/BoardContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { Avatar } from '../ui/Avatar.jsx';
import { Button, IconButton } from '../ui/Button.jsx';
import { Flo } from '../ui/Flo.jsx';
import {
  ActivityIcon,
  BoardIcon,
  CapIcon,
  DatabaseIcon,
  FlameIcon,
  GraphIcon,
  GridIcon,
  HomeIcon,
  KeyboardIcon,
  LogoutIcon,
  PlusIcon,
  SearchIcon,
  SidebarIcon,
  UndoIcon,
} from '../ui/Icons.jsx';
import { Kbd } from '../ui/Kbd.jsx';
import { Logo } from '../ui/Logo.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Tooltip } from '../ui/Tooltip.jsx';
import { LibraryModal } from '../board/LibraryModal.jsx';
import { MigrationDialog } from '../board/MigrationDialog.jsx';

const NAV_ITEMS = [
  { to: '/workspace/dashboard', label: 'Dashboard', breadcrumb: 'Dashboard', subtitle: 'A clear view of your work, deadlines and momentum.', Icon: HomeIcon },
  { to: '/workspace/board', label: 'Board', breadcrumb: 'Kanban Board', subtitle: 'Plan work, manage dependencies and keep tasks moving.', Icon: BoardIcon },
  { to: '/workspace/graph', label: 'Dependencies', breadcrumb: 'Dependencies', subtitle: 'See how tasks connect and what is blocking progress.', Icon: GraphIcon },
  { to: '/workspace/activity', label: 'Activity', breadcrumb: 'Activity', subtitle: 'A timeline of changes across your workspace.', Icon: ActivityIcon },
  { to: '/workspace/studio', label: 'Database Studio', breadcrumb: 'Database Studio', subtitle: 'Explore collections, schemas, relationships and aggregation insights.', Icon: DatabaseIcon },
];

export function AppShell({
  extraGlobalLayer = null,
  focusBadge = null,
  momentum = { streak: 0, today: 0 },
  pendingHotkey = '',
}) {
  const { user, logout, checkingSession } = useAuth();
  const { ready, busy, status: boardStatus, canUndo, undoInfo, undoLastAction, loadState } = useBoard();
  const { toast } = useToast();
  const {
    openQuickCapture,
    setPaletteOpen,
    setLibraryOpen,
    setMigrationOpen,
    setShortcutsOpen,
    sidebarOpen,
    toggleSidebar,
  } = useUI();

  const location = useLocation();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [undoing, setUndoing] = useState(false);

  const activeIdx = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => location.pathname.startsWith(item.to))
  );
  const currentMeta = NAV_ITEMS[activeIdx] || NAV_ITEMS[0];

  useEffect(() => {
    document.title = `${currentMeta.breadcrumb} · FlowForge`;
  }, [currentMeta.breadcrumb]);

  const handleUndo = async () => {
    if (!canUndo || undoing) return;
    setUndoing(true);
    const label = undoInfo.label;
    try {
      const done = await undoLastAction();
      if (done) toast({ type: 'info', title: `Undid: ${label}.` });
    } catch (err) {
      toast({ type: 'error', title: 'Undo failed', message: err.message });
    } finally {
      setUndoing(false);
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } catch (err) {
      toast({ type: 'error', title: 'Log out failed', message: err.message });
      setLoggingOut(false);
    }
  };

  const handleNewTaskClick = (event) => {
    if (event.shiftKey || !extraGlobalLayer) {
      navigate('/workspace/board/tasks/new');
      return;
    }
    openQuickCapture('todo');
  };

  return (
    <div className="min-h-[100svh] bg-cream">
      <a href="#workspace-main" className="skip-link">
        Skip to content
      </a>

      {/* Busy top progress shimmer */}
      {busy && (
        <div
          aria-hidden="true"
          className="fixed top-0 right-0 left-0 z-120 h-[3px] bg-grape"
          style={{
            backgroundImage:
              'linear-gradient(90deg, var(--color-grape) 25%, var(--color-sun) 50%, var(--color-grape) 75%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.1s linear infinite',
          }}
        />
      )}

      {/* Desktop Sidebar (lg+) */}
      <aside
        aria-hidden={!sidebarOpen || undefined}
        inert={!sidebarOpen ? '' : undefined}
        className={`fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r-2 border-ink bg-paper px-4 py-5 transition-transform duration-240 ease-[var(--ease-expo)] lg:flex ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-1">
          <Link to="/" aria-label="FlowForge landing page">
            <Logo size={40} wordmarkSize="text-[24px]" />
          </Link>
          <Tooltip text="Hide sidebar ( [ )">
            <IconButton
              size="sm"
              variant="ghost"
              label="Hide sidebar"
              onClick={toggleSidebar}
            >
              <SidebarIcon size={18} />
            </IconButton>
          </Tooltip>
        </div>

        <div className="mt-4 flex h-[72px] items-center gap-3 rounded-[18px] border-2 border-ink bg-cream-2 px-3">
          <Flo size={40} mood="idle" />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-extrabold leading-tight text-ink">My workspace</p>
            <p className="truncate text-[12px] font-medium text-ink-3">A little space for big ideas</p>
          </div>
        </div>

        <p className="t-micro mt-6 mb-2 px-2 text-ink-3">YOUR EVERYDAY FLOW</p>

        <nav aria-label="Workspace navigation" className="relative flex flex-col gap-[6px]">
          {/* Sliding active pill */}
          <div
            aria-hidden="true"
            style={{
              transform: `translateY(${activeIdx * 54}px)`,
              transition: 'transform 320ms var(--ease-spring)',
            }}
            className="pointer-events-none absolute top-0 right-0 left-0 h-12 rounded-[14px] border-2 border-ink bg-grape shadow-pop-sm"
          />

          {NAV_ITEMS.map((item) => {
            const Icon = item.Icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `group relative z-10 flex h-12 items-center gap-3 rounded-[14px] px-3.5 text-[15px] font-bold transition-colors ${
                    isActive ? 'text-white' : 'text-ink hover:bg-grape-100'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={22}
                      className={
                        isActive ? '' : 'transition-transform group-hover:animate-[wiggle_400ms_ease]'
                      }
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Momentum card */}
        <div className="mt-6 flex h-[88px] items-center gap-3 rounded-[18px] border-2 border-ink bg-sun-100 px-3.5">
          <span
            aria-hidden="true"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-2 border-ink bg-paper text-coral ${
              momentum.streak > 0 ? 'animate-[flicker_1.6s_var(--ease-inout)_infinite]' : ''
            }`}
          >
            <FlameIcon size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-extrabold leading-tight text-ink">
              {momentum.streak}-day streak
            </p>
            <p className="text-[12px] font-semibold text-ink-2">
              {momentum.today} sprint{momentum.today === 1 ? '' : 's'} today
            </p>
          </div>
        </div>

        {/* Bottom group */}
        <div className="mt-auto space-y-3 pt-4">
          <div className="flex items-center justify-between px-1">
            <Link
              to="/welcome"
              className="text-[13px] font-bold text-ink-3 hover:text-ink hover:underline"
            >
              Replay intro
            </Link>
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="inline-flex items-center gap-1 text-[13px] font-bold text-ink-3 hover:text-ink"
            >
              <KeyboardIcon size={15} />
              <span>?</span>
            </button>
          </div>

          <div className="flex h-16 items-center gap-3 rounded-[18px] border-2 border-ink bg-paper px-2.5">
            <Avatar username={user?.username || 'U'} />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-extrabold leading-tight text-ink">
                {user?.username || 'User'}
              </p>
              <p className="truncate text-[12px] font-medium text-ink-3">Personal workspace</p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            loading={loggingOut}
            onClick={handleLogout}
            icon={<LogoutIcon size={16} />}
            className="w-full"
          >
            Log out
          </Button>
        </div>
      </aside>

      {/* Main area */}
      <div
        className={`max-lg:pb-24 transition-[padding] duration-240 ease-[var(--ease-expo)] ${
          sidebarOpen ? 'lg:pl-[264px]' : 'lg:pl-0'
        }`}
      >
        {/* Topbar */}
        <header className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-4 pt-5 md:px-5 lg:px-8 lg:pt-6">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="hidden lg:block">
              <Tooltip text={sidebarOpen ? 'Hide sidebar ( [ )' : 'Show sidebar ( [ )'}>
                <IconButton
                  label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
                  aria-expanded={sidebarOpen}
                  onClick={toggleSidebar}
                >
                  <SidebarIcon size={19} />
                </IconButton>
              </Tooltip>
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-ink-3">
                My workspace / {currentMeta.breadcrumb}
              </p>
              <h1 className="t-h1 mt-0.5 text-ink">{currentMeta.breadcrumb}</h1>
              <p className="mt-0.5 hidden text-[15px] font-medium text-ink-2 lg:block">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center gap-3 lg:flex">
            {focusBadge}

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="pop pop-interactive flex h-11 w-[260px] items-center justify-between rounded-full bg-paper px-3.5 text-[14px] font-semibold text-ink-3"
            >
              <span className="flex items-center gap-2 truncate">
                <SearchIcon size={17} className="text-ink" />
                <span className="truncate">Search or jump to…</span>
              </span>
              <Kbd>⌘K</Kbd>
            </button>

            <Tooltip text={canUndo ? `Undo: ${undoInfo.label}` : 'Nothing to undo'}>
              <Button
                variant="secondary"
                size="sm"
                disabled={!canUndo}
                loading={undoing}
                onClick={handleUndo}
                icon={<UndoIcon size={16} />}
              >
                Undo
              </Button>
            </Tooltip>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setLibraryOpen(true)}
              icon={<CapIcon size={17} />}
            >
              Library
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handleNewTaskClick}
              icon={<PlusIcon size={17} />}
              rotateLeadingPlus
            >
              New task
            </Button>
          </div>

          {/* Mobile compact actions */}
          <div className="flex items-center gap-2 lg:hidden">
            {focusBadge}
            <IconButton label="Open command palette" onClick={() => setPaletteOpen(true)}>
              <SearchIcon size={19} />
            </IconButton>
            <IconButton label="New task" variant="primary" onClick={handleNewTaskClick}>
              <PlusIcon size={20} />
            </IconButton>
          </div>
        </header>

        {/* Stale / failed-write recovery notice */}
        {!ready && boardStatus === 'ready' && (
          <div className="mx-auto mt-4 max-w-[1360px] px-4 md:px-5 lg:px-8">
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border-2 border-coral bg-coral-100 px-5 py-3"
            >
              <p className="text-[14px] font-bold text-coral-700">
                A previous change may have completed on the server. Reload the board to verify the latest saved state before editing.
              </p>
              <Button size="sm" variant="secondary" onClick={() => loadState().catch(() => {})}>
                Reload board
              </Button>
            </div>
          </div>
        )}

        <main
          id="workspace-main"
          inert={checkingSession ? '' : undefined}
          className="mx-auto max-w-[1360px] px-4 py-6 md:px-5 lg:px-8"
        >
          <div
            key={location.pathname.split('/').slice(0, 3).join('/')}
            className="animate-[page-in_240ms_var(--ease-expo)]"
          >
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav (<lg) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t-2 border-ink bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden"
        style={{ height: 'calc(72px + env(safe-area-inset-bottom))' }}
      >
        <NavLink
          to="/workspace/dashboard"
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-extrabold"
        >
          {({ isActive }) => (
            <>
              <span
                className={`inline-flex h-7 w-11 items-center justify-center rounded-full ${
                  isActive ? 'bg-grape text-white' : 'text-ink'
                }`}
              >
                <HomeIcon size={18} />
              </span>
              <span>Dashboard</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/workspace/board"
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-extrabold"
        >
          {({ isActive }) => (
            <>
              <span
                className={`inline-flex h-7 w-11 items-center justify-center rounded-full ${
                  isActive ? 'bg-grape text-white' : 'text-ink'
                }`}
              >
                <BoardIcon size={18} />
              </span>
              <span>Board</span>
            </>
          )}
        </NavLink>

        <div className="flex items-start justify-center">
          <button
            type="button"
            aria-label="New task"
            onClick={handleNewTaskClick}
            className="pop pop-interactive flex h-14 w-14 -translate-y-[18px] items-center justify-center rounded-full bg-grape text-white active:rotate-90"
          >
            <PlusIcon size={24} />
          </button>
        </div>

        <NavLink
          to="/workspace/graph"
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-extrabold"
        >
          {({ isActive }) => (
            <>
              <span
                className={`inline-flex h-7 w-11 items-center justify-center rounded-full ${
                  isActive ? 'bg-grape text-white' : 'text-ink'
                }`}
              >
                <GraphIcon size={18} />
              </span>
              <span>Graph</span>
            </>
          )}
        </NavLink>

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-extrabold text-ink"
        >
          <span className="inline-flex h-7 w-11 items-center justify-center rounded-full">
            <GridIcon size={18} />
          </span>
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Sheet */}
      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="More workspace" floMood="idle">
        <div className="grid gap-2.5">
          <Link
            to="/workspace/activity"
            onClick={() => setMoreOpen(false)}
            className="pop pop-interactive flex h-12 items-center gap-3 rounded-[14px] bg-paper px-4 font-bold"
          >
            <ActivityIcon size={19} /> Activity timeline
          </Link>
          <Link
            to="/workspace/studio"
            onClick={() => setMoreOpen(false)}
            className="pop pop-interactive flex h-12 items-center gap-3 rounded-[14px] bg-paper px-4 font-bold"
          >
            <DatabaseIcon size={19} /> Database Studio
          </Link>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              setLibraryOpen(true);
            }}
            className="pop pop-interactive flex h-12 items-center gap-3 rounded-[14px] bg-paper px-4 text-left font-bold"
          >
            <CapIcon size={19} /> College Task Library
          </button>
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => {
              setMoreOpen(false);
              handleUndo();
            }}
            className="pop pop-interactive flex h-12 items-center gap-3 rounded-[14px] bg-paper px-4 text-left font-bold disabled:opacity-50"
          >
            <UndoIcon size={19} /> Undo ({undoInfo.label})
          </button>
          <Link
            to="/welcome"
            onClick={() => setMoreOpen(false)}
            className="pop pop-interactive flex h-12 items-center gap-3 rounded-[14px] bg-paper px-4 font-bold"
          >
            Replay intro
          </Link>
          <Button
            variant="danger"
            size="md"
            loading={loggingOut}
            icon={<LogoutIcon size={18} />}
            onClick={handleLogout}
          >
            Log out
          </Button>
        </div>
      </Modal>

      {/* Two-key hotkey HUD pill */}
      {pendingHotkey && (
        <div
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-80 -translate-x-1/2 rounded-full border-2 border-ink bg-ink px-4 py-2 text-[14px] font-extrabold text-cream shadow-pop animate-[pop-in_160ms_var(--ease-spring)]"
        >
          {pendingHotkey.toUpperCase()} …
        </div>
      )}

      <LibraryModal />
      <MigrationDialog />
      {extraGlobalLayer}
    </div>
  );
}
