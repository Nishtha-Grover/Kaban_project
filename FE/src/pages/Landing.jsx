import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BentoSection } from '../components/landing/BentoSection.jsx';
import { HeroScene } from '../components/landing/HeroScene.jsx';
import { HowItWorksSection } from '../components/landing/HowItWorksSection.jsx';
import { LandingNav } from '../components/landing/LandingNav.jsx';
import { UnlockDemo } from '../components/landing/UnlockDemo.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Flo } from '../components/ui/Flo.jsx';
import { FloatingShapes } from '../components/ui/FloatingShapes.jsx';
import {
  ArrowDownIcon,
  ArrowRightIcon,
  CommandIcon,
  FlameIcon,
  LockIcon,
  StarIcon,
  TargetIcon,
} from '../components/ui/Icons.jsx';
import { Logo } from '../components/ui/Logo.jsx';
import { TiltCard } from '../components/ui/TiltCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useInView } from '../hooks/useInView.js';
import { prefersReducedMotion } from '../hooks/useReducedMotion.js';
import { useReveal } from '../hooks/useReveal.js';

const CHAOS_CARDS = [
  {
    problem: 'Three assignments due Friday.',
    answer: 'Up Next ranks them for you.',
    bg: 'bg-sun-100',
    rot: '-rotate-2',
    Icon: StarIcon,
  },
  {
    problem: 'The lab file needs your notes first.',
    answer: 'Dependency locks keep the order honest.',
    bg: 'bg-grape-100',
    rot: 'rotate-2',
    Icon: LockIcon,
  },
  {
    problem: "Exam in five days and you can't start.",
    answer: 'Focus Sprints make starting easy.',
    bg: 'bg-mint-100',
    rot: '-rotate-2',
    Icon: FlameIcon,
  },
  {
    problem: 'Forty tabs. One brain.',
    answer: '⌘K jumps anywhere in a keystroke.',
    bg: 'bg-coral-100',
    rot: 'rotate-2',
    Icon: CommandIcon,
  },
];

const MARQUEE_ITEMS = [
  'KANBAN',
  'DEPENDENCY LOCKS',
  'UP NEXT',
  'FOCUS SPRINTS',
  'QUICK CAPTURE',
  '⌘K',
];

export default function Landing() {
  const { status } = useAuth();
  const reduced = prefersReducedMotion();
  // ℹ core React (not a new library): useRef sets --sy and --page-progress CSS variables directly on the page root.
  const pageRef = useRef(null);
  // ℹ core React (not a new library): useRef attaches IntersectionObserver to pause the marquee when off-screen.
  const marqueeRef = useRef(null);
  // ℹ core React (not a new library): useRef tracks last scrollY to detect scroll direction without re-rendering on every pixel.
  const lastScrollRef = useRef(0);

  const marqueeVisible = useInView(marqueeRef, { threshold: 0.05 });
  const [navState, setNavState] = useState({ scrolled: false, hidden: false });
  const [chaosRef, chaosVisible] = useReveal();
  const [tryRef, tryVisible] = useReveal();
  const [ctaRef, ctaVisible] = useReveal();

  useEffect(() => {
    document.title = 'FlowForge — Tasks that unlock each other';
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, y / maxScroll));

      if (pageRef.current) {
        pageRef.current.style.setProperty('--sy', String(Math.round(y)));
        pageRef.current.style.setProperty('--page-progress', progress.toFixed(4));
      }

      const scrolled = y > 24;
      const goingDown = y > lastScrollRef.current + 4;
      const goingUp = y < lastScrollRef.current - 4;
      lastScrollRef.current = y;

      setNavState((prev) => {
        const nextHidden = y <= 200 ? false : goingDown ? true : goingUp ? false : prev.hidden;
        if (prev.scrolled === scrolled && prev.hidden === nextHidden) return prev;
        return { scrolled, hidden: nextHidden };
      });
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div ref={pageRef} className="relative min-h-[100svh] overflow-x-clip">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <LandingNav scrolled={navState.scrolled} hidden={navState.hidden} />

      <main id="main-content">
        {/* L2 — Hero */}
        <section className="relative overflow-hidden px-6 pt-32 pb-16 lg:min-h-[100svh] lg:pt-28">
          {/* Three blurred color blobs */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div
              className="absolute -top-16 -right-20 h-[420px] w-[420px] rounded-full bg-grape/35 blur-[60px] animate-[blob-drift_14s_var(--ease-inout)_infinite_alternate]"
            />
            <div
              className="absolute bottom-4 -left-24 h-[420px] w-[420px] rounded-full bg-sun/45 blur-[60px] animate-[blob-drift_18s_var(--ease-inout)_infinite_alternate-reverse]"
            />
            <div
              className="absolute top-1/2 right-1/4 h-[360px] w-[360px] rounded-full bg-mint/35 blur-[60px] animate-[blob-drift_16s_var(--ease-inout)_infinite_alternate]"
            />
          </div>

          <div className="mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-12">
            {/* Hero copy */}
            <div className="lg:col-span-6">
              <div
                style={{ animation: 'rise-in 480ms var(--ease-expo) 150ms both' }}
                className="inline-flex h-9 items-center gap-2 rounded-full border-2 border-ink bg-sun px-4 text-[13px] font-extrabold uppercase tracking-[0.06em] text-ink shadow-pop-sm"
              >
                <StarIcon size={14} className="animate-[spin_12s_linear_infinite]" />
                <span>Tasks that unlock each other</span>
              </div>

              <h1 className="t-display-xl mt-6 text-ink">
                <span
                  className="block"
                  style={{ animation: 'rise-in 480ms var(--ease-expo) 240ms both' }}
                >
                  Tasks that know
                </span>
                <span
                  className="block"
                  style={{ animation: 'rise-in 480ms var(--ease-expo) 330ms both' }}
                >
                  what comes
                </span>
                <span
                  className="relative inline-block text-grape"
                  style={{ animation: 'rise-in 480ms var(--ease-expo) 420ms both' }}
                >
                  first.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 200 18"
                    className="absolute -bottom-1 left-0 -z-10 w-full overflow-visible"
                  >
                    <path
                      d="M4 12 C 60 2, 120 18, 196 6"
                      fill="none"
                      stroke="#FFC933"
                      strokeWidth="10"
                      strokeLinecap="round"
                      pathLength="1"
                      strokeDasharray="1"
                      style={{
                        animation: reduced ? 'none' : 'draw 700ms var(--ease-expo) 700ms both',
                      }}
                    />
                  </svg>
                </span>
              </h1>

              <p
                className="t-lead mt-6 max-w-[520px]"
                style={{ animation: 'rise-in 480ms var(--ease-expo) 510ms both' }}
              >
                FlowForge is a Kanban board where tasks can wait for other tasks. Link a task to
                what it needs first and it stays locked until that&apos;s done — so you always know
                exactly what to do next.
              </p>

              <div
                className="mt-8 flex flex-wrap items-center gap-4"
                style={{ animation: 'rise-in 480ms var(--ease-expo) 600ms both' }}
              >
                <Link to={status === 'authed' ? '/workspace/dashboard' : '/signup'}>
                  <Button size="lg" trailingIcon={<ArrowRightIcon size={20} />}>
                    {status === 'authed' ? 'Open workspace' : 'Start free'}
                  </Button>
                </Link>
                <a href="#how">
                  <Button variant="secondary" size="lg" trailingIcon={<ArrowDownIcon size={18} />}>
                    See how it works
                  </Button>
                </a>
              </div>

              <div
                className="mt-8 flex flex-wrap gap-3"
                style={{ animation: 'rise-in 480ms var(--ease-expo) 690ms both' }}
              >
                {[
                  { icon: CommandIcon, text: 'Drag & drop' },
                  { icon: LockIcon, text: 'Dependency locks' },
                  { icon: TargetIcon, text: 'Focus mode' },
                ].map(({ icon: ChipIcon, text }) => (
                  <span
                    key={text}
                    className="inline-flex h-9 items-center gap-2 rounded-full border-[1.5px] border-ink bg-paper px-3.5 text-[14px] font-bold text-ink-2"
                  >
                    <ChipIcon size={16} className="text-grape" />
                    {text}
                  </span>
                ))}
              </div>
            </div>

            {/* Hero 3D scene */}
            <div
              className="lg:col-span-6"
              style={{ animation: 'rise-in 600ms var(--ease-spring) 500ms both' }}
            >
              <HeroScene />
            </div>
          </div>
        </section>

        {/* L3 — Marquee strip */}
        <div
          ref={marqueeRef}
          aria-hidden="true"
          className="group my-10 flex h-16 w-[110vw] -ml-[5vw] -rotate-[1.5deg] items-center overflow-hidden border-y-2 border-ink bg-ink text-cream"
        >
          <div
            className="flex shrink-0 items-center whitespace-nowrap font-[family-name:var(--font-display)] text-[20px] font-extrabold uppercase tracking-wide group-hover:[animation-play-state:paused]"
            style={{
              animation: 'marquee 28s linear infinite',
              animationPlayState: marqueeVisible && !reduced ? 'running' : 'paused',
            }}
          >
            {[0, 1, 2, 3].map((dup) => (
              <span key={dup} className="inline-flex items-center">
                {MARQUEE_ITEMS.map((item) => (
                  <span key={`${dup}-${item}`} className="inline-flex items-center">
                    <span className="px-4">{item}</span>
                    <span className="text-sun">✦</span>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>

        {/* L4 — How it works (scroll-pinned on lg+) */}
        <HowItWorksSection />

        {/* L5 — Feature bento */}
        <BentoSection />

        {/* L6 — Built for real student chaos */}
        <section className="mx-auto max-w-[1200px] px-6 py-20">
          <p className="t-micro text-grape">SOUND FAMILIAR?</p>
          <h2 className="t-display-lg mt-2 text-ink">Built for real student chaos.</h2>

          <div ref={chaosRef} className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {CHAOS_CARDS.map((card, idx) => {
              const Icon = card.Icon;
              return (
                <article
                  key={card.problem}
                  style={{ '--i': idx }}
                  className={`reveal ${chaosVisible ? 'is-visible' : ''} ${card.rot} flex h-[260px] flex-col justify-between rounded-[28px] border-2 border-ink p-6 shadow-pop transition-transform duration-300 [transition-timing-function:var(--ease-spring)] hover:rotate-0 hover:-translate-y-1.5 ${card.bg}`}
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] border-2 border-ink bg-paper shadow-pop-sm">
                    <Icon size={20} />
                  </span>
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-[20px] font-extrabold leading-snug text-ink">
                      {card.problem}
                    </h3>
                    <p className="mt-2 text-[15px] font-medium text-ink-2">{card.answer}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* L7 — Poke it interactive demo */}
        <section id="try" ref={tryRef} className="mx-auto max-w-[1200px] px-6 py-20">
          <div className={`reveal ${tryVisible ? 'is-visible' : ''} text-center`}>
            <p className="t-micro text-grape">POKE IT</p>
            <h2 className="t-display-lg mt-2 mb-10 text-ink">Go on. Unlock something.</h2>
            <UnlockDemo />
          </div>
        </section>

        {/* L8 — Final CTA */}
        <section ref={ctaRef} className="mx-auto max-w-[1200px] px-6 py-20">
          <TiltCard className={`reveal ${ctaVisible ? 'is-visible' : ''}`}>
            <div className="relative rounded-[40px] border-2 border-ink bg-grape px-12 py-20 text-center text-white shadow-pop-xl max-md:px-6 max-md:py-14">
              <FloatingShapes
                items={[
                  { type: 'star', color: '#FFC933', top: '24px', left: '36px' },
                  { type: 'ring', color: '#2FD9A0', bottom: '24px', left: '48px' },
                  { type: 'plus', color: '#FF5D73', bottom: '32px', right: '42px' },
                  { type: 'triangle', color: '#3EC8FF', top: '32px', right: '140px' },
                ]}
              />

              <div className="pointer-events-none absolute -top-10 right-8 rotate-[8deg]">
                <Flo size={96} mood="party" />
              </div>

              <div className="relative z-10 mx-auto max-w-[540px]">
                <h2 className="t-display-lg text-white">Find your flow.</h2>
                <p className="t-lead mt-3 text-white/85">
                  Free to start. Takes about a minute.
                </p>
                <div className="mt-8 flex justify-center">
                  <Link to={status === 'authed' ? '/workspace/dashboard' : '/signup'}>
                    <Button variant="accent" size="lg" trailingIcon={<ArrowRightIcon size={20} />}>
                      {status === 'authed' ? 'Open your workspace' : 'Create your workspace'}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </TiltCard>
        </section>
      </main>

      {/* L9 — Footer */}
      <footer className="border-t-2 border-ink bg-cream px-6 pt-12">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-4">
            <Logo size={36} />
            <span className="text-[14px] font-semibold text-ink-2">
              A little order for your big ideas.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[14px] font-bold">
            <Link to="/login" className="text-ink hover:text-grape">
              Log in
            </Link>
            <Link to="/signup" className="text-ink hover:text-grape">
              Sign up
            </Link>
            <a
              href="/legacy/index.html"
              title="The original vanilla JS version used in the earlier evaluation"
              className="text-ink-2 hover:text-ink"
            >
              Legacy version ↗
            </a>
            <span className="text-ink-3">© 2026 FlowForge</span>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="mt-8 select-none overflow-hidden text-center font-[family-name:var(--font-display)] font-extrabold leading-[0.8]"
          style={{
            fontSize: 'clamp(6rem, 22vw, 20rem)',
            color: 'transparent',
            WebkitTextStroke: '2px rgba(26,16,51,.14)',
            marginBottom: '-0.18em',
          }}
        >
          FlowForge
        </div>
      </footer>
    </div>
  );
}
