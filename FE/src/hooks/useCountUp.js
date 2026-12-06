import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from './useReducedMotion.js';

// Animates an integer value toward target using requestAnimationFrame with ease-out-cubic.
export function useCountUp(target, { duration = 700, enabled = true } = {}) {
  const numeric = Number.isFinite(Number(target)) ? Math.round(Number(target)) : 0;
  // ℹ core React (not a new library): useRef remembers the previous number across animations.
  const prevRef = useRef(0);
  const [display, setDisplay] = useState(() => (prefersReducedMotion() || !enabled ? numeric : 0));

  useEffect(() => {
    if (!enabled || prefersReducedMotion()) {
      prevRef.current = numeric;
      setDisplay(numeric);
      return;
    }

    const startVal = prevRef.current;
    if (startVal === numeric) {
      setDisplay(numeric);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + (numeric - startVal) * eased);
      setDisplay(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        prevRef.current = numeric;
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      prevRef.current = numeric;
    };
  }, [numeric, duration, enabled]);

  return display;
}
