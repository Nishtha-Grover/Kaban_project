import { useCallback, useState } from 'react';

// Safely reads and persists JSON values in localStorage, degrading quietly if blocked.
export function useLocalStorage(key, initialValue) {
  const read = () => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? initialValue : JSON.parse(raw);
    } catch {
      return initialValue;
    }
  };

  const [value, setValue] = useState(read);

  // ℹ core React (not a new library): useCallback keeps the storage setter stable across consumers.
  const setStoredValue = useCallback(
    (updater) => {
      setValue((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        try {
          if (next === undefined) window.localStorage.removeItem(key);
          else window.localStorage.setItem(key, JSON.stringify(next));
        } catch {
          // Ignore storage quota / privacy mode restrictions.
        }
        return next;
      });
    },
    [key]
  );

  return [value, setStoredValue];
}
