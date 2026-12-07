import { createPortal } from 'react-dom';
import { useToast } from '../../context/ToastContext.jsx';
import { AlertIcon, CheckIcon, InfoIcon, XIcon } from './Icons.jsx';

const TYPE_STYLE = {
  success: { tab: 'bg-mint', iconBg: 'bg-mint', Icon: CheckIcon },
  error: { tab: 'bg-coral', iconBg: 'bg-coral', Icon: AlertIcon },
  info: { tab: 'bg-sky', iconBg: 'bg-sky', Icon: InfoIcon },
  warn: { tab: 'bg-sun', iconBg: 'bg-sun', Icon: AlertIcon },
};

function ToastItem({ item, onDismiss }) {
  const cfg = TYPE_STYLE[item.type] || TYPE_STYLE.info;
  const Icon = cfg.Icon;
  const isError = item.type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className="group relative flex overflow-hidden rounded-[16px] border-2 border-ink bg-paper shadow-pop animate-[toast-in_320ms_var(--ease-spring)]"
    >
      {/* 8px colour tab along the left edge */}
      <div className={`w-2 shrink-0 border-r-2 border-ink ${cfg.tab}`} aria-hidden="true" />

      <div className="flex flex-1 flex-col">
        <div className="flex items-start gap-3 px-4 py-3.5">
          <span
            aria-hidden="true"
            className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-ink text-ink ${cfg.iconBg}`}
          >
            <Icon size={18} />
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-extrabold leading-snug text-ink">{item.title}</p>
            {item.message && (
              <p className="mt-0.5 text-[14px] font-medium leading-snug text-ink-2">
                {item.message}
              </p>
            )}
            {item.action && (
              <button
                type="button"
                onClick={() => {
                  item.action.onClick?.();
                  onDismiss(item.id);
                }}
                className="mt-1.5 text-[14px] font-extrabold text-grape underline underline-offset-2 hover:text-grape-600"
              >
                {item.action.label}
              </button>
            )}
          </div>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(item.id)}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-ink-3 hover:bg-ink/8 hover:text-ink"
          >
            <XIcon size={16} />
          </button>
        </div>

        {/* 3px shrinking timer bar paused on hover/focus */}
        <div className="h-[3px] w-full bg-ink/8">
          <div
            className={`h-full origin-left ${cfg.tab} group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]`}
            style={{ animation: `shrink-x ${item.duration}ms linear forwards` }}
            onAnimationEnd={() => onDismiss(item.id)}
          />
        </div>
      </div>
    </div>
  );
}

export function ToastStack() {
  const { toasts, dismiss } = useToast();
  if (!toasts.length) return null;

  // ℹ core React (not a new library): createPortal keeps toasts above modals and overlays.
  return createPortal(
    <div
      className="fixed right-6 bottom-6 z-100 flex w-[360px] flex-col gap-3 max-md:right-auto max-md:left-1/2 max-md:bottom-[88px] max-md:w-[calc(100vw-32px)] max-md:-translate-x-1/2"
      aria-label="Notifications"
    >
      {toasts.map((item) => (
        <ToastItem key={item.id} item={item} onDismiss={dismiss} />
      ))}
    </div>,
    document.body
  );
}
