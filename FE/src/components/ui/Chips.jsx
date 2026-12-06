import { CheckIcon, LockIcon } from './Icons.jsx';

export function Chip({
  tone = 'paper',
  compact = false,
  className = '',
  children,
}) {
  const tones = {
    paper: 'bg-paper text-ink',
    grape: 'bg-grape text-white',
    'grape-100': 'bg-grape-100 text-ink',
    sun: 'bg-sun text-ink',
    'sun-100': 'bg-sun-100 text-ink',
    mint: 'bg-mint text-ink',
    'mint-100': 'bg-mint-100 text-mint-700',
    sky: 'bg-sky-100 text-ink',
    coral: 'bg-coral text-ink',
    'coral-100': 'bg-coral-100 text-coral-700',
    tangerine: 'bg-tangerine-100 text-ink',
    lilac: 'bg-lilac-100 text-ink',
    ink: 'bg-ink text-cream',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink font-bold uppercase tracking-[0.04em] ${
        compact ? 'h-6 px-2.5 text-[11px]' : 'h-7 px-3 text-[12px]'
      } ${tones[tone] || tones.paper} ${className}`.trim()}
    >
      {children}
    </span>
  );
}

const PRIORITY_STYLE = {
  low: { label: 'Low', bg: 'bg-lilac-100', dot: 'bg-lilac', anim: '' },
  medium: { label: 'Medium', bg: 'bg-sky-100', dot: 'bg-sky', anim: '' },
  high: { label: 'High', bg: 'bg-tangerine-100', dot: 'bg-tangerine', anim: '' },
  urgent: {
    label: 'Urgent',
    bg: 'bg-coral-100',
    dot: 'bg-coral',
    anim: 'animate-[wiggle_600ms_var(--ease-spring)_1]',
  },
};

export function PriorityPill({ priority = 'medium', compact = true }) {
  const cfg = PRIORITY_STYLE[priority] || PRIORITY_STYLE.medium;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink font-bold uppercase tracking-[0.04em] text-ink ${
        compact ? 'h-6 px-2.5 text-[11px]' : 'h-7 px-3 text-[12px]'
      } ${cfg.bg} ${cfg.anim}`.trim()}
    >
      <span className={`h-2 w-2 rounded-full border border-ink ${cfg.dot}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

export function CategoryPill({ category = 'General', compact = true }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border-[1.5px] border-ink bg-sky-100 font-extrabold uppercase tracking-[0.04em] text-ink ${
        compact ? 'h-6 px-2.5 text-[11px]' : 'h-7 px-3 text-[12px]'
      }`}
    >
      {category}
    </span>
  );
}

export function TagChip({ tag, onRemove, className = '' }) {
  return (
    <span
      className={`inline-flex h-[22px] items-center gap-1 rounded-[8px] bg-cream-2 px-2 text-[12px] font-semibold text-ink ${className}`.trim()}
    >
      <span>#{tag}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove tag ${tag}`}
          className="ml-0.5 rounded px-0.5 font-extrabold text-ink-2 hover:text-coral-700"
        >
          ×
        </button>
      )}
    </span>
  );
}

export function StatusBadge({ status = 'todo', locked = false }) {
  if (locked) {
    return (
      <span className="inline-flex h-6 items-center gap-1 rounded-full border-[1.5px] border-ink bg-paper hatch px-2.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-ink">
        <LockIcon size={12} />
        Locked
      </span>
    );
  }
  const map = {
    todo: { label: 'To do', cls: 'bg-grape-100 text-ink' },
    inprogress: { label: 'In progress', cls: 'bg-sun-100 text-ink' },
    done: { label: 'Done', cls: 'bg-mint-100 text-mint-700' },
  };
  const item = map[status] || map.todo;
  return (
    <span
      className={`inline-flex h-6 items-center gap-1 rounded-full border-[1.5px] border-ink px-2.5 text-[11px] font-extrabold uppercase tracking-[0.04em] ${item.cls}`}
    >
      {status === 'done' && <CheckIcon size={12} />}
      {item.label}
    </span>
  );
}
