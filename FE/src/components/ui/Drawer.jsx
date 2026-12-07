import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { IconButton } from './Button.jsx';
import { XIcon } from './Icons.jsx';

export function Drawer({
  open,
  onClose,
  title,
  eyebrow,
  icon = null,
  preventClose = false,
  children,
}) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  // ℹ core React (not a new library): useRef holds the drawer surface for keyboard focus trapping.
  const panelRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (open) {
      setMounted(true);
      const id = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(id);
    }
    if (!mounted) return;
    setVisible(false);
    const timer = window.setTimeout(() => setMounted(false), 220);
    return () => window.clearTimeout(timer);
  }, [open, mounted]);

  useFocusTrap(panelRef, mounted && visible);

  useEffect(() => {
    if (!mounted) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !preventClose) {
        event.stopPropagation();
        onClose?.();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mounted, preventClose, onClose]);

  if (!mounted) return null;

  // ℹ core React (not a new library): createPortal mounts the right-hand drawer into document.body.
  return createPortal(
    <div
      className={`fixed inset-0 z-60 flex justify-end overscroll-contain transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ backgroundColor: 'rgba(26, 16, 51, 0.55)', backdropFilter: 'blur(6px)' }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !preventClose) {
          onClose?.();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={{
          overscrollBehavior: 'contain',
          transform: visible ? 'translateX(0)' : 'translateX(100%)',
          transition: visible
            ? 'transform 360ms var(--ease-expo)'
            : 'transform 200ms var(--ease-expo)',
        }}
        className="flex h-full w-[440px] max-w-full flex-col border-l-2 border-ink bg-paper shadow-float max-md:w-screen max-md:border-l-0"
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-ink px-6 py-5">
          <div className="flex min-w-0 items-center gap-3">
            {icon && (
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-2 border-ink bg-sun-100">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              {eyebrow && <p className="t-micro text-ink-3">{eyebrow}</p>}
              <h1 id={titleId} className="t-h4 truncate text-ink">
                {title}
              </h1>
            </div>
          </div>
          <IconButton label="Close drawer" disabled={preventClose} onClick={onClose}>
            <XIcon size={20} />
          </IconButton>
        </div>

        <div className="flex-1 overflow-y-auto p-6 overscroll-contain">{children}</div>
      </div>
    </div>,
    document.body
  );
}
