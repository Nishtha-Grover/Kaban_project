import { useEffect, useRef, useState } from 'react';
import { useUIOptional } from '../../context/UIContext.jsx';
import { useInView } from '../../hooks/useInView.js';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';
import { useScrollProgress } from '../../hooks/useScrollProgress.js';
import { CheckIcon, LockIcon, UnlockIcon } from '../ui/Icons.jsx';
import { ProgressRing } from '../ui/ProgressRing.jsx';

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));

const STEPS = [
  {
    num: '01',
    title: "Add what's on your plate.",
    copy: "Jot tasks down in seconds. Type it the way you'd say it and FlowForge catches the date, priority and tags.",
  },
  {
    num: '02',
    title: 'Link what comes first.',
    copy: 'Tell FlowForge which tasks need others. Anything with unfinished prerequisites locks itself.',
  },
  {
    num: '03',
    title: 'Finish one, unlock the next.',
    copy: "Complete a prerequisite and everything waiting on it unlocks with a satisfying pop. There's always one clear next step.",
  },
];

export function HowItWorksSection() {
  // ℹ core React (not a new library): useRef tracks the tall sticky section for scroll-driven progress.
  const sectionRef = useRef(null);
  // ℹ core React (not a new library): useRef measures the stage container width to scale the 560x460 mini-board.
  const stageBoxRef = useRef(null);

  const reduced = prefersReducedMotion();
  const scrollP = useScrollProgress(sectionRef);
  const inView = useInView(stageBoxRef, { threshold: 0.15 });
  const ui = useUIOptional();

  const [isLg, setIsLg] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [mobileStep, setMobileStep] = useState(0);
  const [fitScale, setFitScale] = useState(1);
  // ℹ core React (not a new library): useRef ensures completion confetti fires once per scroll entry.
  const celebratedRef = useRef(false);

  useEffect(() => {
    const updateLayout = () => {
      setIsLg(window.innerWidth >= 1024);
      const width = stageBoxRef.current?.clientWidth || 560;
      setFitScale(Math.min(1, width / 560));
    };
    updateLayout();
    window.addEventListener('resize', updateLayout, { passive: true });
    return () => window.removeEventListener('resize', updateLayout);
  }, []);

  // Mobile fallback auto-play (3s per step) when section is visible
  useEffect(() => {
    if (isLg || reduced || !inView) return;
    const id = window.setInterval(() => {
      setMobileStep((prev) => (prev + 1) % 3);
    }, 3000);
    return () => window.clearInterval(id);
  }, [isLg, reduced, inView]);

  const p = reduced ? 1 : isLg ? scrollP : (mobileStep + 1) * 0.33;
  const activeStep = Math.min(2, Math.floor(p * 3));

  useEffect(() => {
    if (p > 0.97 && !celebratedRef.current && isLg && inView && ui?.burst) {
      celebratedRef.current = true;
      const rect = stageBoxRef.current?.getBoundingClientRect();
      if (rect) ui.burst({ x: rect.left + rect.width * 0.75, y: rect.top + 80, count: 20 });
    } else if (p < 0.7) {
      celebratedRef.current = false;
    }
  }, [p, isLg, inView, ui]);

  // Phase segments
  const wire1 = seg(p, 0.36, 0.52);
  const wire2 = seg(p, 0.46, 0.62);
  const linksActive = p >= 0.58;

  // Positions across 3 columns (x: 0, 196, 392; card width 168, height 72)
  const researchDoneP = seg(p, 0.66, 0.77);
  const draftProgressP = seg(p, 0.78, 0.85);
  const draftDoneP = seg(p, 0.85, 0.92);
  const editProgressP = seg(p, 0.9, 0.96);
  const editDoneP = seg(p, 0.96, 1);

  const cards = [
    {
      id: 'research',
      title: 'Research sources',
      sub: researchDoneP > 0.7 ? 'Completed ✓' : 'Step 1 · Ready',
      enter: seg(p, 0, 0.22),
      x: researchDoneP * 392,
      y: 78,
      locked: false,
      done: researchDoneP > 0.7,
      inprogress: researchDoneP > 0.1 && researchDoneP <= 0.7,
    },
    {
      id: 'draft',
      title: 'Draft essay',
      sub:
        draftDoneP > 0.7
          ? 'Completed ✓'
          : draftProgressP > 0.1
            ? 'Unlocked — writing'
            : linksActive && researchDoneP < 0.7
              ? 'Waiting on Research'
              : 'Step 2',
      enter: seg(p, 0.07, 0.29),
      x: draftProgressP * 196 + draftDoneP * 196,
      y: 184,
      locked: linksActive && researchDoneP < 0.7,
      done: draftDoneP > 0.7,
      inprogress: draftProgressP > 0.1 && draftDoneP <= 0.7,
    },
    {
      id: 'edit',
      title: 'Edit & submit',
      sub:
        editDoneP > 0.7
          ? 'Completed ✓'
          : editProgressP > 0.1
            ? 'Final polish'
            : linksActive && draftDoneP < 0.7
              ? 'Waiting on Draft'
              : 'Step 3',
      enter: seg(p, 0.14, 0.36),
      x: editProgressP * 196 + editDoneP * 196,
      y: 290,
      locked: linksActive && draftDoneP < 0.7,
      done: editDoneP > 0.7,
      inprogress: editProgressP > 0.1 && editDoneP <= 0.7,
    },
  ];

  const completedCount = cards.filter((c) => c.done).length;
  const ringPercent = Math.round((completedCount / 3) * 100);

  return (
    <section
      id="how"
      ref={sectionRef}
      className="relative px-6 py-20 lg:h-[320vh] lg:py-0"
    >
      <div className="mx-auto max-w-[1200px] lg:sticky lg:top-0 lg:grid lg:h-[100svh] lg:grid-cols-12 lg:items-center lg:gap-12">
        {/* Steps column */}
        <div className="order-2 mt-10 lg:order-1 lg:col-span-5 lg:mt-0">
          <p className="t-micro text-grape">HOW IT WORKS</p>
          <div className="relative mt-6 pl-6">
            {/* Progress rail */}
            <div
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-0 w-1 overflow-hidden rounded-full bg-ink/15"
            >
              <div
                className="h-full w-full origin-top bg-sun"
                style={{ transform: `scaleY(${p})` }}
              />
            </div>

            <div className="space-y-8">
              {STEPS.map((step, idx) => {
                const active = activeStep === idx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => !isLg && setMobileStep(idx)}
                    className={`block w-full text-left transition-all duration-400 ${
                      active ? 'opacity-100 translate-x-0' : 'opacity-35 -translate-x-2'
                    } ${isLg ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border-2 border-ink font-[family-name:var(--font-display)] text-[18px] font-extrabold transition-colors duration-300 ${
                          active ? 'bg-grape text-white' : 'bg-ink text-sun'
                        }`}
                      >
                        {step.num}
                      </span>
                      <div>
                        <h2 className="t-h2 text-ink">{step.title}</h2>
                        <p className="mt-2 text-[16px] font-medium leading-relaxed text-ink-2">
                          {step.copy}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Stage column */}
        <div ref={stageBoxRef} className="order-1 lg:order-2 lg:col-span-7">
          <div
            className="relative mx-auto overflow-hidden rounded-[28px] border-2 border-ink bg-paper p-5 shadow-pop-lg"
            style={{ height: 460 * fitScale + 40 }}
          >
            <div
              className="relative origin-top-left"
              style={{
                width: 560,
                height: 460,
                transform: `scale(${fitScale})`,
                perspective: '1200px',
              }}
            >
              {/* Top-right progress ring */}
              <div className="absolute top-1 right-1 z-20 rounded-full border-2 border-ink bg-paper p-1 shadow-pop-sm">
                <ProgressRing
                  size={64}
                  stroke={8}
                  value={ringPercent}
                  color="var(--color-mint)"
                  transitionMs={400}
                >
                  <span className="tabular text-[13px] font-extrabold text-ink">{ringPercent}%</span>
                </ProgressRing>
              </div>

              {/* 3 mini columns */}
              {[
                { label: 'To do', x: 0, bg: 'bg-grape-100/60' },
                { label: 'In progress', x: 196, bg: 'bg-sun-100/60' },
                { label: 'Done', x: 392, bg: 'bg-mint-100/60' },
              ].map((col) => (
                <div
                  key={col.label}
                  style={{ left: col.x, top: 20, width: 168, height: 420 }}
                  className={`absolute rounded-[20px] border-2 border-dashed border-ink/45 p-3 ${col.bg}`}
                >
                  <span className="t-micro text-ink">{col.label}</span>
                </div>
              ))}

              {/* SVG dependency wires */}
              <svg
                width="560"
                height="460"
                viewBox="0 0 560 460"
                className="pointer-events-none absolute inset-0 z-10"
                aria-hidden="true"
              >
                <path
                  d="M 84 150 L 84 184"
                  fill="none"
                  stroke="#6D4AFF"
                  strokeWidth="4"
                  strokeLinecap="round"
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset={1 - wire1}
                />
                <path
                  d="M 84 256 L 84 290"
                  fill="none"
                  stroke="#6D4AFF"
                  strokeWidth="4"
                  strokeLinecap="round"
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset={1 - wire2}
                />
              </svg>

              {/* Cards */}
              {cards.map((card) => {
                const enterY = (1 - card.enter) * 60;
                const enterZ = (1 - card.enter) * -300;
                const enterRot = (1 - card.enter) * 35;
                return (
                  <div
                    key={card.id}
                    style={{
                      position: 'absolute',
                      left: card.x,
                      top: card.y,
                      width: 168,
                      height: 72,
                      opacity: card.enter,
                      transform: `translate3d(0, ${enterY.toFixed(1)}px, ${enterZ.toFixed(1)}px) rotateX(${enterRot.toFixed(1)}deg)`,
                      transition: 'background-color 350ms ease',
                    }}
                    className={`z-20 rounded-[14px] border-2 border-ink px-3 py-2.5 shadow-pop-sm ${
                      card.locked
                        ? 'bg-paper hatch'
                        : card.done
                          ? 'bg-mint-100'
                          : card.inprogress
                            ? 'bg-sun-100'
                            : 'bg-paper'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-[family-name:var(--font-display)] text-[14px] font-bold text-ink">
                        {card.title}
                      </span>
                      {card.locked ? (
                        <LockIcon size={14} className="shrink-0 text-ink" />
                      ) : card.done ? (
                        <CheckIcon size={14} className="shrink-0 text-mint-700" />
                      ) : (
                        linksActive && <UnlockIcon size={14} className="shrink-0 text-grape" />
                      )}
                    </div>
                    <p className="mt-1 truncate text-[11px] font-semibold text-ink-2">{card.sub}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
