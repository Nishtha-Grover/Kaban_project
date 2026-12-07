import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { IconButton } from './Button.jsx';
import { Flo } from './Flo.jsx';
import { XIcon } from './Icons.jsx';

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  floMood = 'idle',
  showFlo = true,
  maxWidth = '720px',
  preventBackdropClose = false,
  footer = null,
  children,
}) {
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);
  // ℹ core React (not a new library): useRef points to the modal panel for keyboard focus trapping.
  const panelRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
      return;
    }
    if (!mounted) return;
    setClosing(true);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [open, mounted]);

  useFocusTrap(panelRef, mounted && !closing);

  useEffect(() => {
    if (!mounted) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !preventBackdropClose) {
        event.stopPropagation();
        onClose?.();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mounted, preventBackdropClose, onClose]);

  if (!mounted) return null;

  // ℹ core React (not a new library): createPortal mounts the modal above layout stacking contexts at document.body.
  return createPortal(
    <div
      className={`fixed inset-0 z-70 flex items-center justify-center p-4 max-md:items-end max-md:p-0 overscroll-contain transition-opacity duration-200 ${
        closing ? 'opacity-0' : 'opacity-100'
      }`}
      style={{ backgroundColor: 'rgba(26, 16, 51, 0.55)', backdropFilter: 'blur(6px)' }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !preventBackdropClose) {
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
          width: `min(${maxWidth}, calc(100vw - 32px))`,
          overscrollBehavior: 'contain',
          transform: closing
            ? 'translateY(24px) scale(.96) rotate(-1deg)'
            : 'none',
          transition: closing
            ? 'transform 200ms var(--ease-expo), opacity 200ms ease'
            : 'transform 360ms var(--ease-spring), opacity 200ms ease',
        }}
        className="relative flex max-h-[calc(100svh-48px)] flex-col overflow-hidden rounded-[28px] border-2 border-ink bg-paper shadow-pop-xl max-md:w-screen! max-md:max-h-[92svh] max-md:rounded-b-none max-md:rounded-t-[28px] animate-[rise-in_240ms_var(--ease-spring)]"
      >
        {/* Mobile sheet grab handle */}
        <div className="hidden justify-center pt-3 md:hidden max-md:flex" aria-hidden="true">
          <span className="h-[5px] w-10 rounded-full bg-ink/20" />
        </div>

        <div className="flex items-start justify-between gap-4 px-8 pt-7 pb-4 max-md:px-6 max-md:pt-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {showFlo && <Flo size={48} mood={floMood} />}
            <div className="min-w-0">
              {eyebrow && <p className="t-micro text-ink-3">{eyebrow}</p>}
              <h1 id={titleId} className="t-h2 truncate text-ink">
                {title}
              </h1>
            </div>
          </div>
          <IconButton label="Close dialog" onClick={onClose}>
            <XIcon size={20} />
          </IconButton>
        </div>

        <div className="flex-1 overflow-y-auto px-8 pb-6 max-md:px-6 overscroll-contain">
          {children}
        </div>

        {footer && (
          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-3 border-t-2 border-ink bg-paper px-8 py-4 max-md:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
