import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useBoard } from '../../context/BoardContext.jsx';
import { useFocus } from '../../context/FocusContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { computeNextUp } from '../../utils/nextUp.js';
import { Button } from '../ui/Button.jsx';
import { Chip } from '../ui/Chips.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { SparkleIcon, TargetIcon } from '../ui/Icons.jsx';

export function UpNextCard() {
  const { tasks, criticalChain, updateTaskStatus } = useBoard();
  const { requestFocus } = useFocus();
  const { toast } = useToast();
  const { burst } = useUI();

  // ℹ core React (not a new library): useMemo computes ranked Up Next candidates and bottleneck hint.
  const { items, hint } = useMemo(() => computeNextUp(tasks, { limit: 3 }), [tasks]);

  const handleAction = async (task) => {
    const targetStatus = task.status === 'inprogress' ? 'done' : 'inprogress';
    try {
      await updateTaskStatus(task.id, targetStatus);
      if (targetStatus === 'done') {
        burst({ count: 16 });
        toast({ type: 'success', title: `Nice. “${task.title}” is done 🎉` });
      } else {
        toast({ type: 'success', title: `Moved “${task.title}” to In progress.` });
      }
    } catch (err) {
      toast({ type: 'error', title: 'Could not update task', message: err.message });
    }
  };

  const chainTasks = criticalChain.map((id) => tasks[id]).filter(Boolean);
  const firstUnfinishedId = chainTasks.find((t) => t.status !== 'done')?.id;

  return (
    <section className="flex h-full flex-col justify-between rounded-[28px] border-2 border-ink bg-paper p-6 shadow-pop-lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="t-micro text-ink-3">UP NEXT</p>
          <h2 className="t-h2 mt-0.5 text-ink">Do this next.</h2>
        </div>
        <span
          aria-hidden="true"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border-2 border-ink bg-sun text-ink shadow-pop-sm"
        >
          <SparkleIcon size={20} />
        </span>
      </div>

      {items.length === 0 ? (
        <EmptyState
          mood="party"
          floSize={88}
          title="Nothing to chase."
          description="Add a task or take the win."
        />
      ) : (
        <div
          className="relative mt-4"
          style={{ height: Math.max(88, items.length * 96 - 8) }}
        >
          {items.map((entry, idx) => {
            const { task, reasons } = entry;
            const isWorking = task.status === 'inprogress';
            return (
              <div
                key={task.id}
                style={{
                  transform: `translateY(${idx * 96}px)`,
                  transition: 'transform 500ms var(--ease-expo)',
                }}
                className="absolute right-0 left-0 flex h-[88px] items-center justify-between gap-3 rounded-[18px] border-2 border-ink bg-cream/60 px-4"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className="shrink-0 select-none font-[family-name:var(--font-display)] text-[40px] font-extrabold leading-none"
                    style={{
                      color: idx === 0 ? 'var(--color-sun)' : 'transparent',
                      WebkitTextStroke: '2px var(--color-ink)',
                    }}
                  >
                    {idx + 1}
                  </span>

                  <div className="min-w-0">
                    <p className="truncate font-[family-name:var(--font-display)] text-[17px] font-extrabold text-ink">
                      {task.title}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {reasons.map((r) => (
                        <Chip key={r.text} compact tone={r.tone} className="h-6!">
                          {r.text}
                        </Chip>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    size="sm"
                    variant={isWorking ? 'success' : 'primary'}
                    onClick={() => handleAction(task)}
                  >
                    {isWorking ? 'Finish' : 'Start'}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<TargetIcon size={15} />}
                    onClick={() => requestFocus(task)}
                  >
                    <span className="hidden sm:inline">Focus</span>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 space-y-2 border-t-2 border-ink/10 pt-3">
        {hint && (
          <p className="text-[12px] font-bold text-ink-2">
            🔒 {hint}
          </p>
        )}

        {chainTasks.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] font-extrabold text-ink-3">
                Critical path · {chainTasks.length} steps
              </span>
              {chainTasks.slice(0, 4).map((t, i) => (
                <span key={t.id} className="inline-flex items-center gap-1">
                  {i > 0 && <span className="text-xs font-bold text-ink-3">→</span>}
                  <span
                    className={`inline-flex h-7 max-w-[16ch] items-center truncate rounded-full border-[1.5px] border-ink px-2.5 text-[11px] font-extrabold ${
                      t.id === firstUnfinishedId ? 'bg-sun text-ink' : 'bg-paper text-ink'
                    }`}
                  >
                    {t.title}
                  </span>
                </span>
              ))}
              {chainTasks.length > 4 && (
                <span className="text-[11px] font-bold text-ink-3">+{chainTasks.length - 4}</span>
              )}
            </div>

            <Link
              to="/workspace/graph"
              className="text-[13px] font-extrabold text-grape hover:underline"
            >
              See it in the graph →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
