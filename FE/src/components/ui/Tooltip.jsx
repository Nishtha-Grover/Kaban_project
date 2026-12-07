import { useEffect, useId, useRef, useState } from 'react';

export function Tooltip({ text, position = 'top', className = '', children }) {
  const [open, setOpen] = useState(false);
  // ℹ core React (not a new library): useRef tracks the 400ms hover-intent timer without re-rendering.
  const timerRef = useRef(null);
  const id = useId();

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const show = () => {
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setOpen(true), 400);
  };
  const hide = () => {
    window.clearTimeout(timerRef.current);
    setOpen(false);
  };

  if (!text) return children;

  const posClass =
    position === 'bottom'
      ? 'top-full left-1/2 -translate-x-1/2 mt-2'
      : 'bottom-full left-1/2 -translate-x-1/2 mb-2';

  return (
    <span
      className={`relative inline-flex ${className}`.trim()}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      aria-describedby={open ? id : undefined}
    >
      {children}
      {open && (
        <span
          id={id}
          role="tooltip"
          className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-[8px] bg-ink px-2.5 py-1.5 text-[12px] font-bold text-cream shadow-pop-sm animate-[pop-in_160ms_var(--ease-spring)] ${posClass}`}
        >
          {text}
        </span>
      )}
    </span>
  );
}
