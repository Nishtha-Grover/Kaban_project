import { useEffect, useRef, useState } from 'react';
import { useInView } from '../../hooks/useInView.js';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';
import { CheckIcon, FileIcon, LockIcon, SearchIcon, UnlockIcon } from '../ui/Icons.jsx';
import { Kbd } from '../ui/Kbd.jsx';
import { ProgressRing } from '../ui/ProgressRing.jsx';
import { TiltCard } from '../ui/TiltCard.jsx';

export function BentoSection() {
  // ℹ core React (not a new library): useRef attaches IntersectionObserver so tile loops pause off-screen.
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, { threshold: 0.05 });
  const reduced = prefersReducedMotion();
  const active = inView && !reduced;

  // Tile 1: Smart Kanban moving card column (0 -> 1 -> 2)
  const [kanbanCol, setKanbanCol] = useState(0);
  // Tile 2: Dependency locks hover toggle
  const [depHovered, setDepHovered] = useState(false);
  // Tile 3: Up Next reordering cycle
  const [rankCycle, setRankCycle] = useState(0);
  // Tile 4: Focus ring progress
  const [focusPct, setFocusPct] = useState(64);
  // Tile 5: Quick capture typewriter count
  const captureText = 'Finish DSA lab tomorrow !high #arrays';
  const [typedLen, setTypedLen] = useState(reduced ? captureText.length : 0);
  // Tile 6: Command palette step
  const [paletteStep, setPaletteStep] = useState(reduced ? 2 : 0);

  useEffect(() => {
    if (!active) return;
    const t1 = window.setInterval(() => setKanbanCol((c) => (c + 1) % 3), 4000);
    const t3 = window.setInterval(() => setRankCycle((r) => (r + 1) % 3), 5000);
    const t4 = window.setInterval(() => setFocusPct((p) => (p >= 100 ? 12 : p + 12)), 1000);
    const t6 = window.setInterval(() => setPaletteStep((s) => (s + 1) % 4), 1500);
    return () => {
      window.clearInterval(t1);
      window.clearInterval(t3);
      window.clearInterval(t4);
      window.clearInterval(t6);
    };
  }, [active]);

  useEffect(() => {
    if (!active) {
      if (reduced) setTypedLen(captureText.length);
      return;
    }
    const id = window.setInterval(() => {
      setTypedLen((prev) => (prev >= captureText.length + 28 ? 0 : prev + 1));
    }, 55);
    return () => window.clearInterval(id);
  }, [active, reduced, captureText.length]);

  const upNextItems = [
    { id: 'a', title: 'CNDC Lab 4', tag: 'Overdue' },
    { id: 'b', title: 'DSA Sheet', tag: 'Unlocks 2' },
    { id: 'c', title: 'OS Notes', tag: 'Due today' },
  ];
  const orderOffsets = [
    [0, 1, 2],
    [1, 0, 2],
    [2, 1, 0],
  ][rankCycle];

  const colCounts = [
    kanbanCol === 0 ? 2 : 1,
    kanbanCol === 1 ? 2 : 1,
    kanbanCol === 2 ? 2 : 1,
  ];

  const shownChars = Math.min(captureText.length, typedLen);

  return (
    <section id="features" ref={sectionRef} className="mx-auto max-w-[1200px] px-6 py-20">
      <div className="mb-10">
        <p className="t-micro text-grape">EVERYTHING YOU NEED</p>
        <h2 className="t-display-lg mt-2 text-ink">
          Small app. Big{' '}
          <span className="relative inline-block text-grape">
            feel
            <svg
              aria-hidden="true"
              viewBox="0 0 120 14"
              className="absolute -bottom-1 left-0 -z-10 w-full"
            >
              <path
                d="M3 10 Q 60 2 117 8"
                fill="none"
                stroke="#FFC933"
                strokeWidth="8"
                strokeLinecap="round"
              />
            </svg>
          </span>
          .
        </h2>
      </div>

      <div className="grid grid-cols-12 gap-5">
        {/* 1. Smart Kanban */}
        <TiltCard className="col-span-12 lg:col-span-7">
          <div className="flex h-full min-h-[360px] flex-col justify-between overflow-hidden rounded-[28px] border-2 border-ink bg-paper p-7 shadow-pop">
            <div>
              <p className="t-micro text-ink-3">01 · BOARD</p>
              <h3 className="t-h3 mt-1">Smart Kanban</h3>
              <p className="mt-1 text-[15px] font-medium text-ink-2">
                Drag tasks through To do, Doing and Done.
              </p>
            </div>
            <div className="relative mt-5 grid h-[196px] grid-cols-3 gap-3 rounded-[20px] border-2 border-ink bg-cream p-3">
              {['To do', 'Doing', 'Done'].map((col, idx) => (
                <div key={col} className="rounded-[14px] border border-dashed border-ink/30 bg-paper/70 p-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase text-ink-2">{col}</span>
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[11px] font-extrabold text-cream">
                      {colCounts[idx]}
                    </span>
                  </div>
                  <div className="mt-2 h-9 rounded-[10px] border-2 border-ink/20 bg-cream-2/60" />
                </div>
              ))}
              <div
                style={{
                  transform: `translateX(${kanbanCol * 106}%)`,
                  transition: 'transform 650ms var(--ease-inout)',
                }}
                className="absolute bottom-5 left-5 w-[28%] rounded-[12px] border-2 border-ink bg-sun px-3 py-2 shadow-pop-sm"
              >
                <p className="truncate text-[12px] font-extrabold text-ink">Ship UI kit</p>
                <span className="text-[10px] font-bold text-ink-2">High priority</span>
              </div>
            </div>
          </div>
        </TiltCard>

        {/* 2. Dependency locks */}
        <TiltCard className="col-span-12 lg:col-span-5">
          <div
            onMouseEnter={() => setDepHovered(true)}
            onMouseLeave={() => setDepHovered(false)}
            className="flex h-full min-h-[360px] flex-col justify-between overflow-hidden rounded-[28px] border-2 border-ink bg-grape p-7 text-white shadow-pop"
          >
            <div>
              <p className="t-micro text-sun">02 · RULES</p>
              <h3 className="t-h3 mt-1 text-white">Dependency locks</h3>
              <p className="mt-1 text-[15px] font-medium text-white/85">
                Tasks wait for what they need. Hover to complete step one.
              </p>
            </div>
            <div className="relative mt-5 flex flex-col gap-3 rounded-[20px] border-2 border-ink bg-paper p-4 text-ink shadow-pop-sm">
              <div className="flex items-center justify-between rounded-[12px] border-2 border-ink bg-mint-100/50 px-3 py-2.5">
                <span className="text-[14px] font-bold">1. Collect notes</span>
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink ${
                    depHovered ? 'bg-mint text-ink' : 'bg-paper text-transparent'
                  }`}
                >
                  <CheckIcon size={13} />
                </span>
              </div>
              <div className="ml-6 h-4 border-l-2 border-dashed border-ink" aria-hidden="true" />
              <div
                className={`flex items-center justify-between rounded-[12px] border-2 border-ink px-3 py-2.5 transition-colors duration-300 ${
                  depHovered ? 'bg-grape-100' : 'bg-paper hatch'
                }`}
              >
                <span className="text-[14px] font-bold">2. Write lab report</span>
                {depHovered ? (
                  <UnlockIcon size={17} className="text-grape" />
                ) : (
                  <LockIcon size={17} className="text-ink" />
                )}
              </div>
            </div>
          </div>
        </TiltCard>

        {/* 3. Up Next */}
        <TiltCard className="col-span-12 md:col-span-4">
          <div className="flex h-full min-h-[320px] flex-col justify-between overflow-hidden rounded-[28px] border-2 border-ink bg-sun-100 p-7 shadow-pop">
            <div>
              <p className="t-micro text-ink-2">03 · PRIORITISE</p>
              <h3 className="t-h3 mt-1">Up Next</h3>
              <p className="mt-1 text-[15px] font-medium text-ink-2">
                Never wonder what to do first.
              </p>
            </div>
            <div className="relative mt-4 h-[172px]">
              {upNextItems.map((item, idx) => {
                const slot = orderOffsets[idx];
                return (
                  <div
                    key={item.id}
                    style={{
                      transform: `translateY(${slot * 60}px)`,
                      transition: 'transform 500ms var(--ease-expo)',
                    }}
                    className="absolute right-0 left-0 flex h-[52px] items-center justify-between rounded-[14px] border-2 border-ink bg-paper px-3 shadow-pop-sm"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-sun text-[13px] font-extrabold">
                        {slot + 1}
                      </span>
                      <span className="truncate text-[14px] font-bold">{item.title}</span>
                    </div>
                    <span className="rounded-full bg-cream-2 px-2 py-0.5 text-[11px] font-bold text-ink-2">
                      {item.tag}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </TiltCard>

        {/* 4. Focus Sprints */}
        <TiltCard className="col-span-12 md:col-span-4">
          <div className="flex h-full min-h-[320px] flex-col justify-between overflow-hidden rounded-[28px] border-2 border-ink bg-mint-100 p-7 shadow-pop">
            <div>
              <p className="t-micro text-mint-700">04 · DEEP WORK</p>
              <h3 className="t-h3 mt-1">Focus Sprints</h3>
              <p className="mt-1 text-[15px] font-medium text-ink-2">
                25 minutes. One task. Go.
              </p>
            </div>
            <div className="mt-4 flex justify-center">
              <ProgressRing size={120} stroke={12} value={focusPct} color="var(--color-grape)">
                <span className="tabular font-[family-name:var(--font-display)] text-[22px] font-extrabold">
                  24:12
                </span>
              </ProgressRing>
            </div>
          </div>
        </TiltCard>

        {/* 5. Quick Capture */}
        <TiltCard className="col-span-12 md:col-span-4">
          <div className="flex h-full min-h-[320px] flex-col justify-between overflow-hidden rounded-[28px] border-2 border-ink bg-sky-100 p-7 shadow-pop">
            <div>
              <p className="t-micro text-ink-2">05 · NATURAL INPUT</p>
              <h3 className="t-h3 mt-1">Quick Capture</h3>
              <p className="mt-1 text-[15px] font-medium text-ink-2">
                Type it like you&apos;d say it.
              </p>
            </div>
            <div className="mt-4 space-y-3 rounded-[18px] border-2 border-ink bg-paper p-3.5 shadow-pop-sm">
              <div className="min-h-[44px] font-[family-name:var(--font-display)] text-[14px] font-bold text-ink">
                {captureText.slice(0, shownChars)}
                <span className="inline-block h-4 w-0.5 animate-pulse bg-grape align-middle" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {shownChars >= 24 && (
                  <span className="rounded-full border border-ink bg-sun-100 px-2 py-0.5 text-[11px] font-bold animate-[pop-in_220ms_var(--ease-spring)]">
                    Tomorrow
                  </span>
                )}
                {shownChars >= 30 && (
                  <span className="rounded-full border border-ink bg-tangerine-100 px-2 py-0.5 text-[11px] font-bold animate-[pop-in_220ms_var(--ease-spring)]">
                    High
                  </span>
                )}
                {shownChars >= captureText.length && (
                  <span className="rounded-[8px] bg-cream-2 px-2 py-0.5 text-[11px] font-bold animate-[pop-in_220ms_var(--ease-spring)]">
                    #arrays
                  </span>
                )}
              </div>
            </div>
          </div>
        </TiltCard>

        {/* 6. Command Palette */}
        <TiltCard className="col-span-12 lg:col-span-7">
          <div className="flex h-full min-h-[240px] flex-col justify-between overflow-hidden rounded-[28px] border-2 border-ink bg-lilac-100 p-7 shadow-pop sm:flex-row sm:items-center sm:gap-6">
            <div className="max-w-[240px]">
              <p className="t-micro text-ink-2">06 · SHORTCUTS</p>
              <h3 className="t-h3 mt-1">Command palette</h3>
              <p className="mt-1 text-[15px] font-medium text-ink-2">
                Press ⌘K. Do anything.
              </p>
              <div className="mt-4 flex gap-2">
                <Kbd className={paletteStep === 0 ? 'translate-y-0.5 shadow-none!' : ''}>⌘</Kbd>
                <Kbd className={paletteStep === 0 ? 'translate-y-0.5 shadow-none!' : ''}>K</Kbd>
              </div>
            </div>
            <div className="mt-4 flex-1 rounded-[18px] border-2 border-ink bg-paper p-3 shadow-pop-sm sm:mt-0">
              <div className="flex items-center gap-2 border-b-2 border-ink/10 pb-2 text-[13px] font-bold text-ink-3">
                <SearchIcon size={15} />
                <span>Jump to board or run command…</span>
              </div>
              <div className="mt-2 space-y-1.5">
                {['Start focus sprint', 'Go to Dependency Graph', 'Show blocked tasks'].map((row, idx) => (
                  <div
                    key={row}
                    className={`rounded-[10px] px-2.5 py-1.5 text-[13px] font-bold transition-colors ${
                      paletteStep % 3 === idx ? 'bg-grape text-white' : 'text-ink'
                    }`}
                  >
                    {row}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TiltCard>

        {/* 7. Files & Library */}
        <TiltCard className="col-span-12 lg:col-span-5">
          <div className="group flex h-full min-h-[240px] flex-col justify-between overflow-hidden rounded-[28px] border-2 border-ink bg-tangerine-100 p-7 shadow-pop">
            <div>
              <p className="t-micro text-ink-2">07 · WORKSPACE</p>
              <h3 className="t-h3 mt-1">Files &amp; Library</h3>
              <p className="mt-1 text-[15px] font-medium text-ink-2">
                Attach notes. Import a semester&apos;s tasks.
              </p>
            </div>
            <div className="mt-4 flex items-center justify-center gap-2 pt-2">
              {[
                { label: 'notes.pdf', bg: 'bg-coral-100', rot: '-rotate-8 group-hover:-rotate-16' },
                { label: 'lab4.csv', bg: 'bg-mint-100', rot: 'rotate-0 z-10' },
                { label: 'slides.png', bg: 'bg-sky-100', rot: 'rotate-8 group-hover:rotate-16' },
              ].map((file) => (
                <div
                  key={file.label}
                  className={`flex h-20 w-24 flex-col items-center justify-center rounded-[14px] border-2 border-ink shadow-pop-sm transition-transform duration-300 [transition-timing-function:var(--ease-spring)] ${file.bg} ${file.rot}`}
                >
                  <FileIcon size={20} />
                  <span className="mt-1 text-[11px] font-extrabold text-ink">{file.label}</span>
                </div>
              ))}
            </div>
          </div>
        </TiltCard>
      </div>
    </section>
  );
}
