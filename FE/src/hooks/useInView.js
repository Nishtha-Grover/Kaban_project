import { useEffect, useState } from 'react';
import { prefersReducedMotion } from './useReducedMotion.js';

// Tracks whether a DOM ref is currently inside the viewport so loops can pause off-screen.
export function useInView(ref, { threshold = 0.05 } = {}) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setInView(false);
      return;
    }
    const el = ref?.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, threshold]);

  return inView;
}
