import { useCallback, useRef } from 'react';
import { prefersReducedMotion } from './useReducedMotion.js';

// Applies subtle CSS-variable 3D tilt + glare coordinates directly on a DOM ref without re-rendering.
export function useTilt() {
  // ℹ core React (not a new library): useRef stores the card element and hover capability without re-rendering.
  const ref = useRef(null);

  const canTilt = () => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return false;
    return !window.matchMedia('(hover: none)').matches;
  };

  // ℹ core React (not a new library): useCallback keeps pointer handlers stable across renders.
  const onMouseMove = useCallback((event) => {
    const el = ref.current;
    if (!el || !canTilt()) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    el.style.setProperty('--ry', `${((x - 0.5) * 12).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - y) * 12).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
    el.style.setProperty('--glare', '0.35');
    el.style.transitionDuration = '120ms';
  }, []);

  // ℹ core React (not a new library): useCallback keeps pointer leave handler identity stable.
  const onMouseLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transitionDuration = '400ms';
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--glare', '0');
  }, []);

  return {
    ref,
    handlers: { onMouseMove, onMouseLeave },
  };
}
