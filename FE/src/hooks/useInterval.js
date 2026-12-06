import { useEffect, useRef } from 'react';

// Safe setInterval wrapper that always calls the latest callback and pauses when delayMs is null.
export function useInterval(callback, delayMs) {
  // ℹ core React (not a new library): useRef avoids resetting the timer when callback identity changes.
  const savedCallback = useRef(callback);
  savedCallback.current = callback;

  useEffect(() => {
    if (delayMs === null || delayMs === undefined) return;
    const id = window.setInterval(() => savedCallback.current(), delayMs);
    return () => window.clearInterval(id);
  }, [delayMs]);
}
