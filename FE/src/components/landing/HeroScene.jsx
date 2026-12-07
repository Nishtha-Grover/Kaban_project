import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';
import { useUIOptional } from '../../context/UIContext.jsx';
import { CheckIcon, LockIcon, UnlockIcon } from '../ui/Icons.jsx';
import { FloatingShapes } from '../ui/FloatingShapes.jsx';

// Timeline beat durations (ms) matching the 6.6s loop in §7 L2b:
// 0 -> 1500 (beat 1: A done) -> 2300 (beat 2: B unlocks) -> 3600 (beat 3: B inprogress)
// -> 4300 (beat 4: B done) -> 5100 (beat 5: C unlocks) -> 6000 (beat 6: C done) -> 6600 (reset)
const BEAT_DELAYS = [1500, 800, 1300, 700, 800, 900, 600];

export function HeroScene({ compact = false, showShapes = true }) {
  const reduced = prefersReducedMotion();
  const [beat, setBeat] = useState(() => (reduced ? 6 : 0));
  const [paused, setPaused] = useState(false);
  const [fading, setFading] = useState(false);
  const ui = useUIOptional();

  // ℹ core React (not a new library): useRef holds the 3D stage DOM element for rAF mouse parallax without re-rendering.
  const stageRef = useRef(null);
  // ℹ core React (not a new library): useRef holds the scene wrapper for direct CSS var tilt updates.
  const sceneRef = useRef(null);

  // Auto-play story timeline
  useEffect(() => {
    if (reduced || paused) return;

    let hidden = typeof document !== 'undefined' && document.hidden;
    const onVisibility = () => {
      hidden = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);

    let timer = 0;
    let fadeTimer = 0;

    const scheduleNext = (currentBeat) => {
      const delay = BEAT_DELAYS[currentBeat] ?? 1000;
      timer = window.setTimeout(() => {
        if (hidden) {
          scheduleNext(currentBeat);
          return;
        }
        if (currentBeat >= 6) {
          setFading(true);
          fadeTimer = window.setTimeout(() => {
            setBeat(0);
            setFading(false);
          }, 400);
        } else {
          const next = currentBeat + 1;
          setBeat(next);
          if (next === 1 && !compact && ui?.burst && stageRef.current) {
            const rect = stageRef.current.getBoundingClientRect();
            ui.burst({ x: rect.left + 160, y: rect.top + 88, count: 8 });
          }
        }
      }, delay);
    };

    scheduleNext(beat);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(fadeTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [beat, paused, reduced, compact, ui]);

  // Smooth mouse parallax (desktop) using single idle-stopping rAF loop
  useEffect(() => {
    if (reduced || typeof window === 'undefined') return;
    if (window.matchMedia('(hover: none)').matches) return;

    const stage = stageRef.current;
    const scene = sceneRef.current;
    if (!stage || !scene) return;

    let targetRx = 0;
    let targetRy = 0;
    let currentRx = 0;
    let currentRy = 0;
    let rafId = 0;

    const tick = () => {
      currentRx += (targetRx - currentRx) * 0.08;
      currentRy += (targetRy - currentRy) * 0.08;
      scene.style.setProperty('--rx', `${currentRx.toFixed(2)}deg`);
      scene.style.setProperty('--ry', `${currentRy.toFixed(2)}deg`);
      if (Math.abs(targetRx - currentRx) > 0.04 || Math.abs(targetRy - currentRy) > 0.04) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const onMove = (event) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      targetRy = (x - 0.5) * 16;
      targetRx = (0.5 - y) * 10;
      startLoop();
    };

    const onLeave = () => {
      targetRx = 0;
      targetRy = 0;
      startLoop();
    };

    stage.addEventListener('mousemove', onMove, { passive: true });
    stage.addEventListener('mouseleave', onLeave);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      stage.removeEventListener('mousemove', onMove);
      stage.removeEventListener('mouseleave', onLeave);
    };
  }, [reduced]);

  const advanceBeat = () => {
    if (reduced) return;
    setBeat((prev) => (prev >= 6 ? 0 : prev + 1));
  };

  const aStatus = beat >= 1 ? 'done' : 'inprogress';
  const bStatus = beat >= 4 ? 'done' : beat === 3 ? 'inprogress' : beat >= 2 ? 'ready' : 'locked';
  const cStatus = beat >= 6 ? 'done' : beat >= 5 ? 'ready' : 'locked';

  const statusTag = (st) => {
    if (st === 'done') return { text: 'DONE', cls: 'bg-mint text-ink' };
    if (st === 'inprogress') return { text: 'IN PROGRESS', cls: 'bg-sun text-ink' };
    if (st === 'ready') return { text: 'READY', cls: 'bg-grape text-white' };
    return { text: 'LOCKED', cls: 'bg-ink text-cream' };
  };

  const cards = [
    {
      id: 'A',
      title: 'Read chapter 4',
      sub: 'Due today · 25 min sprint',
      due: 'TODAY',
      status: aStatus,
      left: 20,
      top: 40,
      z: 0,
      dur: 7,
      active: beat === 0,
      popUnlock: false,
    },
    {
      id: 'B',
      title: 'Write summary',
      sub: bStatus === 'locked' ? 'Waiting on “Read chapter 4”' : 'Unlocked — ready to write',
      due: 'TOMORROW',
      status: bStatus,
      left: 44,
      top: 176,
      z: 56,
      dur: 8,
      active: beat >= 2 && beat <= 3,
      popUnlock: beat === 2,
    },
    {
      id: 'C',
      title: 'Submit report',
      sub: cStatus === 'locked' ? 'Waiting on “Write summary”' : 'Final upload unlocked',
      due: 'FRI',
      status: cStatus,
      left: 68,
      top: 312,
      z: 112,
      dur: 9,
      active: beat === 5,
      popUnlock: beat === 5,
    },
  ];

  const isTouch =
    typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: none)').matches;

  return (
    <div
      ref={stageRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`relative mx-auto select-none ${compact ? 'origin-top-left scale-[0.8]' : ''}`}
      style={{
        width: 'min(520px, 100%)',
        height: compact ? 420 : 500,
        perspective: '1400px',
      }}
      aria-label="Interactive 3D preview showing tasks unlocking in sequence"
    >
      {showShapes && !compact && (
        <FloatingShapes
          items={[
            { type: 'star', color: '#FFC933', top: '12px', left: '8px' },
            { type: 'ring', color: '#2FD9A0', bottom: '28px', right: '14px' },
            { type: 'squiggle', color: '#6D4AFF', top: '210px', right: '4px' },
          ]}
        />
      )}

      <div
        ref={sceneRef}
        className={`absolute inset-0 transition-opacity duration-400 ${fading ? 'opacity-30' : 'opacity-100'} ${
          !reduced && isTouch ? 'animate-[sway_9s_var(--ease-inout)_infinite]' : ''
        }`}
        style={{
          transformStyle: 'preserve-3d',
          transform: 'rotateX(calc(14deg + var(--rx, 0deg))) rotateY(calc(-26deg + var(--ry, 0deg)))',
        }}
      >
        {/* Connectors A->B and B->C */}
        {[
          { left: 60, top: 136, z: 28, pulse: beat >= 1 && beat <= 2 },
          { left: 84, top: 272, z: 84, pulse: beat >= 4 && beat <= 5 },
        ].map((conn, idx) => (
          <div
            key={idx}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: conn.left,
              top: conn.top,
              height: 40,
              width: 3,
              borderLeft: '3px dashed #1A1033',
              transform: `translateZ(${conn.z}px)`,
            }}
          >
            {conn.pulse && (
              <span
                className="absolute -left-[6.5px] top-0 h-2.5 w-2.5 rounded-full border-2 border-ink bg-sun"
                style={{
                  animation: 'rise 700ms ease-out reverse forwards',
                  transform: 'translateY(36px)',
                }}
              />
            )}
          </div>
        ))}

        {cards.map((card, i) => {
          const tag = statusTag(card.status);
          const isLocked = card.status === 'locked';
          return (
            <button
              key={card.id}
              type="button"
              onClick={advanceBeat}
              aria-label={`${card.title} (${tag.text}). Click to advance demo step.`}
              style={{
                position: 'absolute',
                left: card.left,
                top: card.top,
                width: 280,
                height: 96,
                transform: `translateZ(${card.z}px)`,
                animation: reduced
                  ? undefined
                  : `float ${card.dur}s var(--ease-inout) ${i * 0.4}s infinite alternate`,
              }}
              className={`group text-left rounded-[18px] border-2 border-ink px-4 py-3.5 shadow-pop transition-[background-color,transform] duration-400 ${
                isLocked ? 'bg-paper hatch' : 'bg-paper'
              } ${card.popUnlock ? 'animate-[pop_420ms_var(--ease-spring)]' : ''} ${
                card.active ? 'ring-3 ring-grape/35' : ''
              }`}
            >
              {/* Lock badge */}
              {isLocked ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-2.5 -right-2.5 inline-flex h-8 w-8 rotate-[8deg] items-center justify-center rounded-full border-2 border-ink bg-ink text-sun"
                >
                  <LockIcon size={15} />
                </span>
              ) : (
                card.status === 'ready' && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-2.5 -right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink bg-sun text-ink animate-[pop-in_320ms_var(--ease-spring)]"
                  >
                    <UnlockIcon size={15} />
                  </span>
                )
              )}

              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex h-[22px] items-center gap-1 rounded-full border-[1.5px] border-ink px-2 text-[11px] font-extrabold uppercase tracking-[0.04em] ${tag.cls}`}
                >
                  {card.status === 'done' && (
                    <CheckIcon size={11} className="animate-[pop-in_240ms_var(--ease-spring)]" />
                  )}
                  {tag.text}
                </span>
                <span className="text-[11px] font-bold tracking-wide text-ink-3">{card.due}</span>
              </div>

              <div className="mt-1.5 font-[family-name:var(--font-display)] text-[17px] font-bold leading-tight text-ink">
                {card.title}
              </div>
              <div className="truncate text-[13px] font-medium text-ink-3">{card.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Completion pill under stage */}
      <div className="pointer-events-none absolute right-6 bottom-4 left-6 flex justify-center">
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-mint px-4 py-1.5 text-[13px] font-extrabold text-ink shadow-pop-sm transition-all duration-300 ${
            beat === 6 ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
          }`}
        >
          <CheckIcon size={15} />3 of 3 done
        </div>
      </div>
    </div>
  );
}
