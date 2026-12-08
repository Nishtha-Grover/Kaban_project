import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CommandPalette } from '../features/CommandPalette.jsx';
import { FocusMode, FocusPill } from '../features/FocusMode.jsx';
import { QuickCapture } from '../features/QuickCapture.jsx';
import { ShortcutsSheet } from '../features/ShortcutsSheet.jsx';
import { AppShell } from './AppShell.jsx';
import { useBoard } from '../../context/BoardContext.jsx';
import { useFocus } from '../../context/FocusContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { useHotkeys } from '../../hooks/useHotkeys.js';
import { computeNextUp } from '../../utils/nextUp.js';

export function WorkspaceShell() {
  const {
    paletteOpen,
    setPaletteOpen,
    quickCaptureOpen,
    openQuickCapture,
    closeQuickCapture,
    shortcutsOpen,
    setShortcutsOpen,
    toggleSidebar,
  } = useUI();
  const { tasks, canUndo, undoLastAction } = useBoard();
  const { stats, requestFocus } = useFocus();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // ℹ core React (not a new library): useMemo caches the top Up Next task for the F shortcut.
  const topUpNextTask = useMemo(
    () => computeNextUp(tasks, { limit: 1 }).items[0]?.task || null,
    [tasks]
  );

  const pendingPrefix = useHotkeys({
    'mod+k': () => setPaletteOpen((prev) => !prev),
    n: () => openQuickCapture('todo'),
    '/': () => {
      if (!location.pathname.startsWith('/workspace/board')) {
        navigate('/workspace/board');
        window.setTimeout(() => document.getElementById('board-search')?.focus(), 80);
      } else {
        document.getElementById('board-search')?.focus();
      }
    },
    'g d': () => navigate('/workspace/dashboard'),
    'g b': () => navigate('/workspace/board'),
    'g g': () => navigate('/workspace/graph'),
    'g a': () => navigate('/workspace/activity'),
    'g s': () => navigate('/workspace/studio'),
    f: () => {
      if (topUpNextTask) requestFocus(topUpNextTask);
      else toast({ type: 'info', title: 'No ready tasks to focus on.' });
    },
    u: () => {
      if (!canUndo) return;
      undoLastAction().catch((err) =>
        toast({ type: 'error', title: 'Undo failed', message: err.message })
      );
    },
    '?': () => setShortcutsOpen((prev) => !prev),
    '[': () => toggleSidebar(),
    escape: () => {
      if (paletteOpen) setPaletteOpen(false);
      else if (quickCaptureOpen) closeQuickCapture();
      else if (shortcutsOpen) setShortcutsOpen(false);
    },
  });

  return (
    <AppShell
      focusBadge={<FocusPill />}
      momentum={{ streak: stats.streak, today: stats.today }}
      pendingHotkey={pendingPrefix}
      extraGlobalLayer={
        <>
          <QuickCapture />
          <CommandPalette />
          <FocusMode />
          <ShortcutsSheet />
        </>
      }
    />
  );
}
