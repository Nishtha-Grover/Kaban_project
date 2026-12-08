import { deadlineLabel, isDueSoon, isOverdue } from '../../utils/deadlines.js';
import { CategoryPill, PriorityPill, TagChip } from '../ui/Chips.jsx';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  LockIcon,
  PaperclipIcon,
  PencilIcon,
  StarIcon,
  TargetIcon,
  TrashIcon,
  UnlockIcon,
} from '../ui/Icons.jsx';
import { Tooltip } from '../ui/Tooltip.jsx';

function duePillClass(task, now) {
  if (!task.dueDate || task.status === 'done') return 'bg-paper text-ink-2';
  if (isOverdue(task, now)) return 'bg-coral-100 text-coral-700';
  const days = Math.round(
    (new Date(`${task.dueDate}T00:00:00Z`) -
      new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))) /
      86400000
  );
  if (days === 0) return 'bg-tangerine-100 text-ink';
  if (isDueSoon(task, now)) return 'bg-sun-100 text-ink';
  return 'bg-paper text-ink-2';
}

export function TaskCard({
  task,
  allTasks,
  lockState,
  isUpNext = false,
  justMoved = false,
  justUnlocked = false,
  highlighted = false,
  shaking = false,
  dragging = false,
  revealIndex = 0,
  initialRevealed = false,
  onDragStart,
  onDragEnd,
  onMove,
  onEdit,
  onDelete,
  onOpenFiles,
  onFocus,
}) {
  const now = new Date();
  const isDone = task.status === 'done';
  const visuallyLocked = task.status === 'todo' && lockState.locked;
  const isUrgent = task.priority === 'urgent';
  const tags = task.tags || [];
  const deps = task.dependsOn || [];

  const blockerText = lockState.blockingDeps.length
    ? `Waiting on: ${lockState.blockingDeps.join(', ')}`
    : '';

  const colOrder = ['todo', 'inprogress', 'done'];
  const colIdx = colOrder.indexOf(task.status);
  const prevCol = colIdx > 0 ? colOrder[colIdx - 1] : null;
  const nextCol = colIdx < 2 ? colOrder[colIdx + 1] : null;
  const colNames = { todo: 'To do', inprogress: 'In progress', done: 'Done' };

  return (
    <article
      draggable
      data-task-id={task.id}
      onDragStart={(e) => onDragStart(e, task.id)}
      onDragEnd={onDragEnd}
      style={{
        '--i': Math.min(revealIndex, 11),
        borderLeftWidth: isUrgent ? '6px' : '2px',
        borderLeftColor: isUrgent ? 'var(--color-coral)' : 'var(--color-ink)',
      }}
      className={`group relative flex cursor-grab flex-col gap-2.5 rounded-[18px] border-2 border-ink p-4 shadow-pop-sm transition-[transform,box-shadow,background-color,opacity] duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-pop ${
        visuallyLocked ? 'bg-paper hatch' : 'bg-paper'
      } ${isDone ? 'opacity-88' : ''} ${
        dragging ? 'rotate-2 scale-[1.03] opacity-92 shadow-float cursor-grabbing' : ''
      } ${justMoved ? 'animate-[pop-in_320ms_var(--ease-spring)]' : ''} ${
        justUnlocked ? 'animate-[ring-pulse_900ms_ease-out]' : ''
      } ${highlighted ? 'animate-[ring-pulse_1s_ease-out_2]' : ''} ${
        shaking ? 'animate-[shake_420ms_var(--ease-expo)]' : ''
      } ${initialRevealed ? 'reveal is-visible' : ''}`}
    >
      {/* Top-right stickers: Locked / Unlocked / Done / Up Next */}
      {visuallyLocked && (
        <Tooltip text={blockerText}>
          <span
            aria-label={blockerText}
            className="absolute -top-2.5 -right-2.5 z-10 inline-flex h-8 w-8 rotate-[8deg] items-center justify-center rounded-full border-2 border-ink bg-ink text-sun shadow-pop-sm"
          >
            <LockIcon size={15} />
          </span>
        </Tooltip>
      )}
      {!visuallyLocked && justUnlocked && (
        <span className="absolute -top-2.5 -right-2.5 z-10 inline-flex items-center gap-1 rounded-full border-2 border-ink bg-sun px-2.5 py-1 text-[11px] font-extrabold uppercase text-ink shadow-pop-sm animate-[pop-in_280ms_var(--ease-spring)]">
          <UnlockIcon size={12} /> Unlocked!
        </span>
      )}
      {isDone && (
        <span
          aria-hidden="true"
          className="absolute -top-2 -right-2 inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-ink bg-mint text-ink shadow-pop-sm animate-[pop-in_240ms_var(--ease-spring)]"
        >
          <CheckIcon size={14} />
        </span>
      )}
      {isUpNext && !isDone && !visuallyLocked && (
        <span
          title="Top Up Next recommendation"
          className="inline-flex w-fit items-center gap-1 rounded-full border-[1.5px] border-ink bg-sun px-2 py-0.5 text-[11px] font-extrabold uppercase text-ink animate-[wiggle_500ms_var(--ease-spring)_1]"
        >
          <StarIcon size={11} /> Up next
        </span>
      )}

      {/* Row 1: Category, Priority, Hover Actions */}
      <div className="flex flex-wrap items-center gap-1.5 pr-2">
        <CategoryPill category={task.category || 'General'} />
        <PriorityPill priority={task.priority || 'medium'} />
        <div className="ml-auto flex items-center gap-1 opacity-0 transition-opacity duration-160 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100">
          {!isDone && !visuallyLocked && onFocus && (
            <Tooltip text="Focus sprint">
              <button
                type="button"
                aria-label={`Focus on ${task.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onFocus(task);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border-2 border-ink bg-paper text-ink hover:bg-mint-100"
              >
                <TargetIcon size={15} />
              </button>
            </Tooltip>
          )}
          <Tooltip text="Files">
            <button
              type="button"
              aria-label={`Files for ${task.title}`}
              onClick={(e) => {
                e.stopPropagation();
                onOpenFiles(task);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border-2 border-ink bg-paper text-ink hover:bg-sky-100"
            >
              <PaperclipIcon size={15} />
            </button>
          </Tooltip>
          <Tooltip text="Edit">
            <button
              type="button"
              aria-label={`Edit ${task.title}`}
              onClick={(e) => {
                e.stopPropagation();
                onEdit(task);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border-2 border-ink bg-paper text-ink hover:bg-sun-100"
            >
              <PencilIcon size={15} />
            </button>
          </Tooltip>
          <Tooltip text="Delete">
            <button
              type="button"
              aria-label={`Delete ${task.title}`}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(task);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border-2 border-ink bg-paper text-ink hover:bg-coral-100"
            >
              <TrashIcon size={15} />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Row 2: Title */}
      <h3
        className={`line-clamp-3 font-[family-name:var(--font-display)] text-[18px] font-bold leading-[1.25] text-ink ${
          visuallyLocked ? 'opacity-80' : ''
        } ${isDone ? 'line-through decoration-2 decoration-ink/40' : ''}`}
      >
        {task.title}
      </h3>

      {isDone && (
        <span className="text-[11px] font-extrabold uppercase tracking-wide text-mint-700">
          ✓ Completed
        </span>
      )}

      {/* Row 3: Description */}
      {task.description && (
        <p className="line-clamp-2 text-[14px] font-medium leading-[1.5] text-ink-2">
          {task.description}
        </p>
      )}

      {/* Row 4: Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.slice(0, 3).map((tag) => (
            <TagChip key={tag} tag={tag} />
          ))}
          {tags.length > 3 && (
            <span className="inline-flex h-[22px] items-center rounded-[8px] bg-cream-2 px-2 text-[12px] font-bold text-ink-2">
              +{tags.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Row 5: Footer (due, locked chip, dependencies, keyboard arrows) */}
      <div className="mt-1 flex flex-wrap items-center gap-1.5 pt-1">
        {task.dueDate && (
          <time
            dateTime={task.dueDate}
            className={`inline-flex h-7 items-center gap-1.5 rounded-full border-[1.5px] border-ink px-2.5 text-[12px] font-bold ${duePillClass(
              task,
              now
            )}`}
          >
            <CalendarIcon size={13} />
            {deadlineLabel(task, now)}
          </time>
        )}

        {visuallyLocked && (
          <Tooltip text={blockerText}>
            <span className="inline-flex h-7 items-center gap-1 rounded-full border-[1.5px] border-ink bg-ink px-2.5 text-[11px] font-extrabold text-cream">
              <LockIcon size={11} />
              Waiting on {lockState.blockingDeps.length}
            </span>
          </Tooltip>
        )}

        {deps.slice(0, 2).map((depId) => {
          const dep = allTasks[depId];
          const done = dep?.status === 'done';
          const label = dep ? dep.title : 'Missing task';
          const short = label.length > 14 ? `${label.slice(0, 14)}…` : label;
          return (
            <span
              key={depId}
              title={label}
              className={`inline-flex h-6 items-center gap-1 rounded-[8px] border border-ink px-2 text-[12px] font-bold ${
                done
                  ? 'bg-mint-100 text-mint-700'
                  : `bg-paper hatch text-ink ${shaking ? 'animate-[ring-pulse-coral_700ms_ease-out]' : ''}`
              }`}
            >
              {done ? <CheckIcon size={11} /> : <LockIcon size={11} />}
              <span>{short}</span>
            </span>
          );
        })}
        {deps.length > 2 && (
          <span className="inline-flex h-6 items-center rounded-[8px] border border-ink bg-cream-2 px-2 text-[11px] font-bold">
            +{deps.length - 2}
          </span>
        )}

        {/* Accessible keyboard column move arrows */}
        <div className="ml-auto flex items-center gap-1">
          {prevCol && (
            <button
              type="button"
              aria-label={`Move “${task.title}” to ${colNames[prevCol]}`}
              onClick={(e) => {
                e.stopPropagation();
                onMove(task.id, prevCol);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border-2 border-ink bg-paper text-ink hover:bg-cream-2"
            >
              <ArrowLeftIcon size={15} />
            </button>
          )}
          {nextCol && (
            <button
              type="button"
              aria-label={`Move “${task.title}” to ${colNames[nextCol]}`}
              onClick={(e) => {
                e.stopPropagation();
                onMove(task.id, nextCol);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border-2 border-ink bg-paper text-ink hover:bg-cream-2"
            >
              <ArrowRightIcon size={15} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
