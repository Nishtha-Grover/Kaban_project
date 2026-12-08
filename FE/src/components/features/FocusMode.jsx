import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBoard } from '../../context/BoardContext.jsx';
import { useFocus } from '../../context/FocusContext.jsx';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';
import { formatClock } from '../../utils/focusMath.js';
import { Button, IconButton } from '../ui/Button.jsx';
import { CategoryPill } from '../ui/Chips.jsx';
import { CheckIcon, PauseIcon, PlayIcon, StopIcon, TargetIcon } from '../ui/Icons.jsx';
import { Modal } from '../ui/Modal.jsx';
import { ProgressRing } from '../ui/ProgressRing.jsx';

export function FocusPill() {
  const { active, msLeft, completed, setMinimized } = useFocus();
  const { tasks } = useBoard();
  if (!active || completed) return null;
  const title = tasks[active.taskId]?.title || 'Sprint';
  const shortTitle = title.length > 18 ? `${title.slice(0, 18)}…` : title;

  return (
    <button
      type="button"
      onClick={() => setMinimized(false)}
      className="pop pop-interactive inline-flex h-11 items-center gap-2 rounded-full bg-mint px-3.5 text-[13px] font-extrabold text-ink"
    >
      <TargetIcon size={16} />
      <span className="tabular">{formatClock(msLeft)}</span>
      <span className="hidden max-w-[140px] truncate sm:inline">{shortTitle}</span>
    </button>
  );
}

export function FocusMode() {
  const {
    active,
    msLeft,
    minimized,
    setMinimized,
    completed,
    promptTask,
    setPromptTask,
    stats,
    startSession,
    togglePause,
    addFiveMinutes,
    setPresetMinutes,
    stopSession,
    markCurrentTaskDone,
  } = useFocus();
  const { tasks, getLockState } = useBoard();

  const [preset, setPreset] = useState(25);
  const [autoMove, setAutoMove] = useState(true);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    if (promptTask) {
      setPreset(25);
      setAutoMove(promptTask.status === 'todo');
    }
  }, [promptTask]);

  useEffect(() => {
    if (!active || minimized) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMinimized(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active, minimized, setMinimized]);

  const currentTask = active ? tasks[active.taskId] : null;
  const isUnlocked = currentTask
    ? !(currentTask.status === 'todo' && getLockState(currentTask.id).locked)
    : false;
  const isPaused = Boolean(active && active.remainingMs !== null);
  const pct = active?.durationMs ? Math.min(100, Math.max(0, (1 - msLeft / active.durationMs) * 100)) : 0;
  const breakMins = stats.today > 0 && stats.today % 4 === 0 ? 15 : 5;

  return (
    <>
      {/* Start Focus Dialog */}
      <Modal
        open={Boolean(promptTask)}
        onClose={() => setPromptTask(null)}
        eyebrow="FOCUS SPRINT"
        title="Ready to focus?"
        floMood="happy"
        maxWidth="380px"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setPromptTask(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<PlayIcon size={15} />}
              onClick={() =>
                startSession({
                  task: promptTask,
                  minutes: preset,
                  mode: 'focus',
                  moveToInProgress: autoMove,
                })
              }
            >
              Start sprint
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="font-[family-name:var(--font-display)] text-[18px] font-bold text-ink">
            {promptTask?.title}
          </p>

          <div className="grid grid-cols-3 gap-2">
            {[15, 25, 50].map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={preset === m ? 'true' : 'false'}
                onClick={() => setPreset(m)}
                className={`h-11 rounded-[12px] border-2 border-ink font-extrabold transition-colors ${
                  preset === m ? 'bg-grape text-white shadow-pop-sm' : 'bg-paper text-ink hover:bg-cream-2'
                }`}
              >
                {m} min
              </button>
            ))}
          </div>

          {promptTask?.status === 'todo' && (
            <label className="flex cursor-pointer items-center gap-2.5 text-[14px] font-bold text-ink">
              <input
                type="checkbox"
                checked={autoMove}
                onChange={(e) => setAutoMove(e.target.checked)}
                className="h-4 w-4 accent-grape"
              />
              <span>Move to In progress when I start</span>
            </label>
          )}
        </div>
      </Modal>

      {/* Full-screen Focus Overlay */}
      {active &&
        !minimized &&
        // ℹ core React (not a new library): createPortal mounts the distraction-free focus overlay at document.body.
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Focus sprint timer"
            style={{
              background: 'linear-gradient(160deg, var(--color-cream) 0%, var(--color-grape-100) 100%)',
            }}
            className="fixed inset-0 z-90 flex flex-col justify-between overflow-y-auto px-8 py-6 max-md:px-5"
          >
            {/* Top bar */}
            <header className="mx-auto flex w-full max-w-[1000px] items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="t-micro text-grape">
                  {active.mode === 'break' ? 'BREAK TIME' : 'FOCUS SPRINT'}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <h1 className="t-h2 truncate text-ink">
                    {currentTask?.title || 'Focused task'}
                  </h1>
                  {currentTask && <CategoryPill category={currentTask.category || 'General'} />}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => setMinimized(true)}>
                  Minimize
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<StopIcon size={16} />}
                  onClick={stopSession}
                >
                  Stop
                </Button>
              </div>
            </header>

            {/* Centre Ring / Completion */}
            <div className="relative mx-auto flex flex-col items-center justify-center gap-8 py-8 text-center">
              {!completed && !isPaused && !reduced && (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute h-[440px] w-[440px] rounded-full bg-grape/8 animate-[breathe_4s_var(--ease-inout)_infinite]"
                  />
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((dot) => (
                    <span
                      key={dot}
                      aria-hidden="true"
                      className="pointer-events-none absolute h-1.5 w-1.5 rounded-full bg-grape/45"
                      style={{
                        left: `${15 + dot * 7}%`,
                        bottom: '20%',
                        animation: `rise ${8 + (dot % 5) * 1.4}s linear ${dot * 0.7}s infinite`,
                      }}
                    />
                  ))}
                </>
              )}

              {completed ? (
                <div className="relative z-10 max-w-[460px] space-y-6 animate-[pop-in_360ms_var(--ease-spring)]">
                  <h2 className="t-display-lg text-ink">Sprint complete 🎉</h2>
                  <p className="t-lead">
                    {active.mode === 'break'
                      ? 'Break finished. Ready to pick back up?'
                      : 'Nice focus block. Take a breather or keep rolling.'}
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    {active.mode === 'focus' && currentTask && (
                      <Button
                        variant="primary"
                        onClick={() =>
                          startSession({
                            task: currentTask,
                            minutes: breakMins,
                            mode: 'break',
                          })
                        }
                      >
                        Take a {breakMins}-min break
                      </Button>
                    )}
                    {currentTask && isUnlocked && currentTask.status !== 'done' && (
                      <Button
                        variant="success"
                        icon={<CheckIcon size={18} />}
                        onClick={markCurrentTaskDone}
                      >
                        Mark task done
                      </Button>
                    )}
                    {currentTask && (
                      <Button
                        variant="secondary"
                        onClick={() =>
                          startSession({
                            task: currentTask,
                            minutes: Math.round(active.durationMs / 60000) || 25,
                            mode: 'focus',
                          })
                        }
                      >
                        One more sprint
                      </Button>
                    )}
                    <Button variant="ghost" onClick={stopSession}>
                      Finish
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="relative z-10 flex flex-col items-center gap-7">
                  <div className="rounded-full border-2 border-ink bg-paper p-3 shadow-pop-xl">
                    <ProgressRing
                      size={320}
                      stroke={20}
                      value={pct}
                      color={active.mode === 'break' ? 'var(--color-sky)' : 'var(--color-grape)'}
                      transitionMs={250}
                      linear
                    >
                      <span className="tabular font-[family-name:var(--font-display)] text-[88px] font-extrabold leading-none text-ink max-sm:text-[64px]">
                        {formatClock(msLeft)}
                      </span>
                      <span className="mt-2 text-[13px] font-bold text-ink-3">
                        {active.mode === 'break'
                          ? 'Breathe'
                          : isPaused
                            ? 'Paused'
                            : 'Stay with it'}
                      </span>
                    </ProgressRing>
                  </div>

                  {isPaused && (
                    <div className="flex gap-2">
                      {[15, 25, 50].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPresetMinutes(m)}
                          className={`h-11 rounded-[12px] border-2 border-ink px-4 text-[14px] font-extrabold ${
                            Math.round(active.durationMs / 60000) === m
                              ? 'bg-grape text-white'
                              : 'bg-paper text-ink'
                          }`}
                        >
                          {m} min
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-4">
                    <IconButton
                      size="md"
                      variant="primary"
                      label={isPaused ? 'Resume timer' : 'Pause timer'}
                      onClick={togglePause}
                      className="h-[72px]! w-[72px]! rounded-full!"
                    >
                      {isPaused ? <PlayIcon size={32} /> : <PauseIcon size={32} />}
                    </IconButton>
                    <Button variant="secondary" size="md" onClick={addFiveMinutes}>
                      +5 min
                    </Button>
                    {isUnlocked && currentTask?.status !== 'done' && (
                      <Button
                        variant="success"
                        size="md"
                        icon={<CheckIcon size={18} />}
                        onClick={markCurrentTaskDone}
                      >
                        Mark done
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <p className="text-center text-[13px] font-bold text-ink-3">
              Press Esc to minimize without stopping your timer.
            </p>
          </div>,
          document.body
        )}
    </>
  );
}
