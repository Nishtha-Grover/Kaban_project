import { useEffect, useRef, useState } from 'react';
import { Button, IconButton } from '../ui/Button.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { LockIcon, PlusIcon } from '../ui/Icons.jsx';

const COLUMN_META = {
  todo: {
    title: 'To do',
    description: 'A home for your next steps.',
    footnote: '01 / Start with a small step',
    dotClass: 'bg-grape',
    tintClass: 'bg-grape-100/55',
    hoverClass: 'bg-grape-100',
    emptyMood: 'curious',
    emptyTitle: 'A fresh start. Add your first task.',
  },
  inprogress: {
    title: 'In progress',
    description: 'Give good ideas your attention.',
    footnote: '02 / Find your rhythm',
    dotClass: 'bg-sun',
    tintClass: 'bg-sun-100/55',
    hoverClass: 'bg-sun-100',
    emptyMood: 'idle',
    emptyTitle: 'Your next focus session starts here.',
  },
  done: {
    title: 'Done',
    description: 'Every little win belongs here.',
    footnote: '03 / Celebrate the progress',
    dotClass: 'bg-mint',
    tintClass: 'bg-mint-100/55',
    hoverClass: 'bg-mint-100',
    emptyMood: 'sleepy',
    emptyTitle: 'Your finished work will appear here.',
  },
};

export function BoardColumn({
  status,
  tasksCountTotal,
  visibleCount,
  draggingTask,
  draggingLocked,
  draggingBlocker,
  onDropTask,
  onAddQuick,
  hasActiveFilters,
  onClearFilters,
  children,
}) {
  const meta = COLUMN_META[status];
  const [dragOver, setDragOver] = useState(false);
  const [countBump, setCountBump] = useState(false);
  // ℹ core React (not a new library): useRef tracks previous count so the bubble bumps only when count changes.
  const prevCountRef = useRef(visibleCount);

  useEffect(() => {
    if (prevCountRef.current !== visibleCount) {
      prevCountRef.current = visibleCount;
      setCountBump(true);
      const id = window.setTimeout(() => setCountBump(false), 260);
      return () => window.clearTimeout(id);
    }
  }, [visibleCount]);

  const invalidDrop = Boolean(
    dragOver && draggingTask && draggingLocked && (status === 'inprogress' || status === 'done')
  );

  const handleDragOver = (event) => {
    if (!draggingTask) return;
    event.preventDefault();
    event.dataTransfer.dropEffect =
      draggingLocked && (status === 'inprogress' || status === 'done') ? 'none' : 'move';
    if (!dragOver) setDragOver(true);
  };

  const handleDragLeave = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setDragOver(false);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    if (!draggingTask) return;
    onDropTask(draggingTask.id, status);
  };

  return (
    <section
      aria-labelledby={`col-title-${status}`}
      data-status={status}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{
        outline: dragOver
          ? `3px dashed ${invalidDrop ? 'var(--color-coral)' : 'var(--color-ink)'}`
          : undefined,
        outlineOffset: dragOver ? '-8px' : undefined,
        transform: dragOver ? 'scale(1.01)' : undefined,
      }}
      className={`relative flex min-h-[320px] flex-col rounded-[28px] border-2 border-ink p-3 transition-[background-color,transform] duration-200 max-lg:w-[86vw] max-lg:shrink-0 max-lg:snap-center ${
        dragOver ? meta.hoverClass : meta.tintClass
      }`}
    >
      {/* Invalid locked drop chip */}
      {invalidDrop && (
        <div className="pointer-events-none sticky top-4 z-20 mx-auto mb-2 flex w-fit items-center gap-1.5 rounded-full border-2 border-ink bg-coral-100 px-3.5 py-1.5 text-[12px] font-extrabold text-coral-700 shadow-pop-sm animate-[pop-in_200ms_var(--ease-spring)]">
          <LockIcon size={13} />
          <span>Finish “{draggingBlocker}” first</span>
        </div>
      )}

      {/* Column Header */}
      <div className="px-2 pt-1 pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={`h-3 w-3 rounded-full border-2 border-ink ${meta.dotClass}`}
            />
            <h2 id={`col-title-${status}`} className="t-h4 text-ink">
              {meta.title}
            </h2>
            <span
              aria-label={`${meta.title} count`}
              className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-ink px-2 text-[13px] font-extrabold text-cream tabular ${
                countBump ? 'animate-[pop_240ms_var(--ease-spring)]' : ''
              }`}
            >
              {visibleCount}
            </span>
          </div>

          {status === 'todo' && (
            <IconButton label="Quick capture to To do" size="sm" onClick={onAddQuick}>
              <PlusIcon size={17} />
            </IconButton>
          )}
        </div>
        <p className="mt-1 text-[13px] font-medium text-ink-2">{meta.description}</p>
      </div>

      {/* Cards list */}
      <div className="flex flex-1 flex-col gap-3 py-1">
        {visibleCount > 0 ? (
          children
        ) : (
          <div className="flex min-h-[180px] flex-1 items-center justify-center rounded-[20px] border-2 border-dashed border-ink/20 bg-paper/45 px-4">
            {tasksCountTotal > 0 && hasActiveFilters ? (
              <EmptyState
                floSize={72}
                mood="curious"
                title="No matches."
                description="Try adjusting your filters."
                action={
                  <Button size="sm" variant="secondary" onClick={onClearFilters}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                floSize={72}
                mood={meta.emptyMood}
                title={meta.emptyTitle}
                action={
                  status === 'todo' ? (
                    <Button size="sm" onClick={onAddQuick}>
                      Quick capture
                    </Button>
                  ) : null
                }
              />
            )}
          </div>
        )}
      </div>

      <p className="t-micro mt-3 px-2 pt-1 text-ink-3">{meta.footnote}</p>
    </section>
  );
}
