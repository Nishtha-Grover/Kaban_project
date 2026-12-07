import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  // ℹ core React (not a new library): useRef generates unique sequential toast IDs without re-rendering.
  const nextIdRef = useRef(1);

  // ℹ core React (not a new library): useCallback keeps dismiss identity stable across toast items.
  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ℹ core React (not a new library): useCallback provides a stable toast() emitter to contexts and components.
  const toast = useCallback(({ type = 'info', title, message = '', action = null, duration } = {}) => {
    const id = nextIdRef.current++;
    const resolvedDuration = duration ?? (type === 'error' ? 8000 : 4000);
    setToasts((prev) => {
      const next = [...prev, { id, type, title, message, action, duration: resolvedDuration }];
      return next.length > 3 ? next.slice(next.length - 3) : next;
    });
    return id;
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider.');
  return ctx;
}
