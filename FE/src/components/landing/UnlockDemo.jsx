import { useEffect, useRef, useState } from 'react';
import { useUIOptional } from '../../context/UIContext.jsx';
import { Button } from '../ui/Button.jsx';
import { Chip } from '../ui/Chips.jsx';
import { CheckIcon, LockIcon, UndoIcon } from '../ui/Icons.jsx';

const DEFAULT_ROWS = [
  { id: '1', title: 'Finish the design' },
  { id: '2', title: 'Build the prototype' },
  { id: '3', title: 'Ship it' },
];

export function UnlockDemo({
  rows = DEFAULT_ROWS,
  onComplete,
  compact = false,
}) {
  const [completedCount, setCompletedCount] = useState(0);
  const [recentlyUnlockedIdx, setRecentlyUnlockedIdx] = useState(-1);
  const ui = useUIOptional();
  // ℹ core React (not a new library): useRef cleans up the "Unlocked!" badge timeout on reset/unmount.
  const timerRef = useRef(0);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleDone = (idx, event) => {
    if (idx !== completedCount) return;
    const next = completedCount + 1;
    setCompletedCount(next);

    if (next < rows.length) {
      setRecentlyUnlockedIdx(next);
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setRecentlyUnlockedIdx(-1), 2500);
    } else {
      const rect = event?.currentTarget?.getBoundingClientRect();
      if (ui?.burst) {
        ui.burst({
          x: rect ? rect.left + rect.width / 2 : undefined,
          y: rect ? rect.top : undefined,
          count: 40,
        });
      }
      onComplete?.();
    }
  };

  const reset = () => {
    window.clearTimeout(timerRef.current);
    setRecentlyUnlockedIdx(-1);
    setCompletedCount(0);
  };

  const allDone = completedCount >= rows.length;

  return (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="flex flex-col">
        {rows.map((row, idx) => {
          const isDone = idx < completedCount;
          const isActive = idx === completedCount;
          const isLocked = idx > completedCount;
          const justUnlocked = idx === recentlyUnlockedIdx;

          return (
            <div key={row.id}>
              {idx > 0 && (
                <div className="flex justify-start pl-10" aria-hidden="true">
                  <div
                    className={`h-4 w-[3px] border-l-[3px] border-dashed transition-colors ${
                      idx <= completedCount ? 'border-grape' : 'border-ink'
                    }`}
                  />
                </div>
              )}

              <div
                className={`flex min-h-[88px] items-center justify-between gap-4 rounded-[20px] border-2 border-ink px-5 py-3 shadow-pop transition-[background-color,transform] duration-300 ${
                  isLocked
                    ? 'bg-paper hatch'
                    : isDone
                      ? 'bg-mint-100/60'
                      : 'bg-paper'
                } ${justUnlocked ? 'animate-[ring-pulse_900ms_ease-out]' : ''} ${
                  compact ? 'min-h-[76px]' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-2 border-ink transition-colors ${
                      isDone
                        ? 'bg-mint text-ink animate-[pop-in_320ms_var(--ease-spring)]'
                        : isLocked
                          ? 'bg-ink text-sun'
                          : 'bg-sun-100 text-ink'
                    }`}
                  >
                    {isDone ? (
                      <CheckIcon size={20} />
                    ) : isLocked ? (
                      <LockIcon size={18} />
                    ) : (
                      <span className="font-[family-name:var(--font-display)] text-[15px] font-extrabold">
                        0{idx + 1}
                      </span>
                    )}
                  </span>

                  <div className="min-w-0 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-[family-name:var(--font-display)] text-[17px] font-extrabold ${
                          isDone ? 'line-through text-ink/50' : 'text-ink'
                        }`}
                      >
                        {row.title}
                      </span>
                      {justUnlocked && (
                        <Chip tone="sun" compact className="animate-[pop-in_240ms_var(--ease-spring)]">
                          Unlocked!
                        </Chip>
                      )}
                    </div>
                    <p className="text-[14px] font-medium text-ink-3">
                      {isDone
                        ? 'Completed ✓'
                        : isLocked
                          ? `Waiting on “${rows[idx - 1].title}”`
                          : 'Ready to complete'}
                    </p>
                  </div>
                </div>

                {isActive && (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={(e) => handleDone(idx, e)}
                    trailingIcon={<CheckIcon size={15} />}
                  >
                    Done
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {allDone && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border-2 border-ink bg-mint-100 px-5 py-3 animate-[pop-in_280ms_var(--ease-spring)]">
          <p className="font-[family-name:var(--font-display)] text-[17px] font-extrabold text-ink">
            That&apos;s the whole idea. 🎉
          </p>
          <Button variant="ghost" size="sm" icon={<UndoIcon size={16} />} onClick={reset}>
            Reset
          </Button>
        </div>
      )}
    </div>
  );
}
