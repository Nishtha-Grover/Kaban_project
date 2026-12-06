import { useEffect, useRef, useState } from 'react';

// Registers global single keys, modifier combos (mod+k), and 2-key sequences (g d).
export function useHotkeys(bindings, { enabled = true } = {}) {
  // ℹ core React (not a new library): useRef holds latest bindings & sequence timer without re-binding listener.
  const bindingsRef = useRef(bindings);
  bindingsRef.current = bindings;
  // ℹ core React (not a new library): useRef tracks the two-key sequence reset timer ID.
  const timerRef = useRef(null);
  const [pendingPrefix, setPendingPrefix] = useState('');

  useEffect(() => {
    if (!enabled) return;

    const clearPending = () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = null;
      setPendingPrefix('');
    };

    const onKeyDown = (event) => {
      if (event.isComposing) return;
      const key = event.key?.toLowerCase() || '';
      const mod = event.metaKey || event.ctrlKey;
      const inInput = Boolean(event.target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));

      // Always allow Escape and mod+K even inside inputs.
      if (key === 'escape' && bindingsRef.current.escape) {
        clearPending();
        bindingsRef.current.escape(event);
        return;
      }
      if (mod && !event.shiftKey && !event.altKey && key === 'k' && bindingsRef.current['mod+k']) {
        event.preventDefault();
        clearPending();
        bindingsRef.current['mod+k'](event);
        return;
      }

      if (inInput || mod || event.altKey) return;

      const map = bindingsRef.current;
      if (pendingPrefix) {
        const combo = `${pendingPrefix} ${key}`;
        clearPending();
        if (typeof map[combo] === 'function') {
          event.preventDefault();
          map[combo](event);
          return;
        }
      }

      if (Object.keys(map).some((k) => k.startsWith(`${key} `))) {
        event.preventDefault();
        setPendingPrefix(key);
        timerRef.current = window.setTimeout(clearPending, 1000);
        return;
      }

      const exact = event.key === '?' ? '?' : key;
      if (typeof map[exact] === 'function') {
        event.preventDefault();
        map[exact](event);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      clearPending();
    };
  }, [enabled, pendingPrefix]);

  return pendingPrefix;
}
