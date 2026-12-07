import { Link } from 'react-router-dom';
import { Flo } from '../ui/Flo.jsx';
import { FloatingShapes } from '../ui/FloatingShapes.jsx';
import { ArrowLeftIcon } from '../ui/Icons.jsx';
import { Logo } from '../ui/Logo.jsx';
import { HeroScene } from '../landing/HeroScene.jsx';

export function AuthLayout({
  headline,
  eyebrow,
  title,
  subtitle,
  floMood = 'idle',
  footerLink,
  children,
}) {
  return (
    <div className="grid min-h-[100svh] lg:grid-cols-2">
      {/* Left story panel (lg+) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r-2 border-ink bg-grape p-12 text-white lg:flex">
        <FloatingShapes
          items={[
            { type: 'star', color: '#FFC933', top: '48px', right: '44px' },
            { type: 'ring', color: '#2FD9A0', bottom: '90px', right: '56px' },
            { type: 'plus', color: '#FF5D73', top: '44%', left: '24px' },
            { type: 'triangle', color: '#3EC8FF', bottom: '40px', left: '44%' },
          ]}
        />

        <div className="relative z-10">
          <Link to="/" className="inline-flex">
            <Logo size={40} wordmarkColor="text-white" />
          </Link>
        </div>

        <div className="relative z-10 my-6 space-y-6">
          <h2 className="t-display-lg max-w-[460px] text-white">{headline}</h2>
          <div className="h-[340px] w-full overflow-visible">
            <HeroScene compact showShapes={false} />
          </div>
        </div>

        <p className="relative z-10 text-[14px] font-semibold text-white/80">
          A little order for your big ideas.
        </p>
      </aside>

      {/* Right form panel */}
      <main className="relative flex flex-col items-center justify-center bg-cream px-6 py-16">
        <Link
          to="/"
          className="absolute top-6 left-6 inline-flex h-10 items-center gap-2 rounded-[12px] px-3 text-[14px] font-bold text-ink hover:bg-ink/8"
        >
          <ArrowLeftIcon size={16} />
          Back to home
        </Link>

        <div className="relative mt-6 w-full max-w-[460px] rounded-[28px] border-2 border-ink bg-paper p-10 shadow-pop-lg max-md:p-6 animate-[rise-in_520ms_var(--ease-expo)]">
          <div className="pointer-events-none absolute -top-9 right-6">
            <Flo size={72} mood={floMood} follow />
          </div>

          <p className="t-micro text-ink-3">{eyebrow}</p>
          <h1 className="t-h1 mt-1.5 text-ink">{title}</h1>
          <p className="mt-2 text-[15px] font-medium text-ink-2">{subtitle}</p>

          <div className="mt-6">{children}</div>

          {footerLink && <div className="mt-6 text-center text-[15px] font-semibold text-ink-2">{footerLink}</div>}
        </div>
      </main>
    </div>
  );
}
