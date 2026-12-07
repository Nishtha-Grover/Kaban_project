import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { prefersReducedMotion } from '../hooks/useReducedMotion.js';

const UIContext = createContext(null);

const DEFAULT_COLORS = ['#6D4AFF', '#FFC933', '#2FD9A0', '#FF5D73', '#3EC8FF', '#FF8A3D'];

export function UIProvider({ children }) {
  const [bursts, setBursts] = useState([]);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [quickCaptureStatus, setQuickCaptureStatus] = useState('todo');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [migrationOpen, setMigrationOpen] = useState(false);
  const [showCriticalPath, setShowCriticalPath] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useLocalStorage('flowforge:v2:sidebarOpen', true);

  // ℹ core React (not a new library): useRef enforces the 400ms cooldown and incremental burst IDs.
  const lastBurstRef = useRef(0);
  // ℹ core React (not a new library): useRef keeps a counter for unique confetti burst IDs.
  const burstIdRef = useRef(1);

  // ℹ core React (not a new library): useCallback keeps the confetti trigger stable across pages.
  const burst = useCallback(({ x, y, count = 28, colors = DEFAULT_COLORS } = {}) => {
    if (prefersReducedMotion()) return;
    const now = Date.now();
    if (now - lastBurstRef.current < 400) return;
    lastBurstRef.current = now;

    const originX = typeof x === 'number' ? x : window.innerWidth / 2;
    const originY = typeof y === 'number' ? y : window.innerHeight * 0.45;
    const particles = Array.from({ length: count }, (_, i) => ({
      id: i,
      dx: Math.round(-180 + Math.random() * 360),
      dy: Math.round(-260 + Math.random() * 180),
      rot: Math.round(-540 + Math.random() * 1080),
      dur: Math.round(900 + Math.random() * 500),
      color: colors[i % colors.length],
      circle: i % 3 === 2,
    }));

    const id = burstIdRef.current++;
    setBursts((prev) => [...prev, { id, x: originX, y: originY, particles }]);
  }, []);

  // ℹ core React (not a new library): useCallback keeps burst cleanup identity stable.
  const clearBurst = useCallback((id) => {
    setBursts((prev) => prev.filter((b) => b.id !== id));
  }, []);

  // ℹ core React (not a new library): useCallback opens Quick Capture with an optional default status.
  const openQuickCapture = useCallback((status = 'todo') => {
    setQuickCaptureStatus(status);
    setQuickCaptureOpen(true);
  }, []);

  // ℹ core React (not a new library): useCallback keeps Quick Capture close handler stable.
  const closeQuickCapture = useCallback(() => {
    setQuickCaptureOpen(false);
  }, []);

  // ℹ core React (not a new library): useCallback keeps the sidebar toggle identity stable for hotkeys.
  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, [setSidebarOpen]);

  // ℹ core React (not a new library): useMemo prevents unnecessary consumer re-renders when UIProvider renders.
  const value = useMemo(
    () => ({
      bursts,
      burst,
      clearBurst,
      quickCaptureOpen,
      quickCaptureStatus,
      openQuickCapture,
      closeQuickCapture,
      paletteOpen,
      setPaletteOpen,
      shortcutsOpen,
      setShortcutsOpen,
      libraryOpen,
      setLibraryOpen,
      migrationOpen,
      setMigrationOpen,
      showCriticalPath,
      setShowCriticalPath,
      sidebarOpen,
      setSidebarOpen,
      toggleSidebar,
    }),
    [
      bursts,
      burst,
      clearBurst,
      quickCaptureOpen,
      quickCaptureStatus,
      openQuickCapture,
      closeQuickCapture,
      paletteOpen,
      shortcutsOpen,
      libraryOpen,
      migrationOpen,
      showCriticalPath,
      sidebarOpen,
      setSidebarOpen,
      toggleSidebar,
    ]
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used within UIProvider.');
  return ctx;
}

export function useUIOptional() {
  return useContext(UIContext);
}
