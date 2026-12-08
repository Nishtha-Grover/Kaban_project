import { useMemo } from 'react';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Flo } from '../components/ui/Flo.jsx';
import {
  ArrowRightIcon,
  DownloadIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  UndoIcon,
  UploadIcon,
} from '../components/ui/Icons.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { useBoard } from '../context/BoardContext.jsx';
import { useReveal } from '../hooks/useReveal.js';
import { formatActivityTime, formatDayHeading } from '../utils/format.js';

const ACTION_STYLE = {
  create: { label: 'Created', bg: 'bg-mint', Icon: PlusIcon },
  edit: { label: 'Edited', bg: 'bg-sky', Icon: PencilIcon },
  move: { label: 'Moved', bg: 'bg-grape text-white', Icon: ArrowRightIcon },
  delete: { label: 'Deleted', bg: 'bg-coral', Icon: TrashIcon },
  import: { label: 'Imported', bg: 'bg-sun', Icon: DownloadIcon },
  undo: { label: 'Undone', bg: 'bg-lilac', Icon: UndoIcon },
  upload: { label: 'Uploaded', bg: 'bg-mint-100', Icon: UploadIcon },
  download: { label: 'Downloaded', bg: 'bg-sky-100', Icon: DownloadIcon },
  'delete-attachment': { label: 'Removed file', bg: 'bg-coral-100', Icon: TrashIcon },
};

export default function Activity() {
  const { activities, status, error, loadState } = useBoard();
  const [listRef, listVisible] = useReveal({ threshold: 0.05 });

  // ℹ core React (not a new library): useMemo sorts and groups events by local date label.
  const groups = useMemo(() => {
    const sorted = [...activities].sort(
      (a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)
    );
    const map = new Map();
    for (const act of sorted) {
      const label = formatDayHeading(act.createdAt);
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(act);
    }
    return [...map.entries()];
  }, [activities]);

  if (status === 'loading') {
    return (
      <div className="space-y-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-[16px]" />
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <Card className="mx-auto max-w-[480px] text-center">
        <div className="flex justify-center">
          <Flo size={96} mood="worried" />
        </div>
        <h2 className="t-h2 mt-3">Could not load activity</h2>
        <p className="mt-2 text-ink-2">{error}</p>
        <div className="mt-5 flex justify-center">
          <Button onClick={() => loadState().catch(() => {})}>Try again</Button>
        </div>
      </Card>
    );
  }

  if (!activities.length) {
    return (
      <Card>
        <EmptyState
          mood="sleepy"
          title="No activity yet."
          description="Create or move a task to begin."
        />
      </Card>
    );
  }

  let runningIndex = 0;

  return (
    <div ref={listRef} className="space-y-6">
      <p className="text-[14px] font-bold text-ink-2">
        {activities.length} recent events · Showing the latest 50 database events.
      </p>

      <div className="space-y-8">
        {groups.map(([dayLabel, events]) => (
          <section key={dayLabel} className="space-y-4">
            <h2 className="sticky top-3 z-10 inline-flex h-10 items-center rounded-full border-2 border-ink bg-sun-100 px-4 font-[family-name:var(--font-display)] text-[15px] font-extrabold text-ink shadow-pop-sm">
              {dayLabel}
            </h2>

            <ol className="relative space-y-4 pl-14">
              {/* Vertical timeline rail */}
              <div
                aria-hidden="true"
                className="absolute top-3 bottom-3 left-[19px] w-[3px] rounded-full bg-ink"
              />

              {events.map((act) => {
                const cfg = ACTION_STYLE[act.type] || {
                  label: 'Updated',
                  bg: 'bg-cream-2',
                  Icon: PencilIcon,
                };
                const Icon = cfg.Icon;
                const idx = Math.min(runningIndex++, 11);
                return (
                  <li
                    key={act.id}
                    style={{ '--i': idx }}
                    className={`reveal ${listVisible ? 'is-visible' : ''} relative`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute top-3 -left-14 inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink shadow-pop-sm ${cfg.bg}`}
                    >
                      <Icon size={18} />
                    </span>

                    <div className="rounded-[16px] border-2 border-ink bg-paper px-4 py-3 shadow-pop-sm">
                      <span className="inline-block rounded-full border border-ink bg-cream-2 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-ink">
                        {cfg.label}
                      </span>
                      <p className="mt-1 line-clamp-2 text-[15px] font-bold text-ink">
                        {act.message}
                      </p>
                      <p className="mt-1 text-[12px] font-medium text-ink-3">
                        {formatActivityTime(act.createdAt)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
