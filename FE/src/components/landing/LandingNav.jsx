import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button, IconButton } from '../ui/Button.jsx';
import { ArrowRightIcon, MenuIcon, XIcon } from '../ui/Icons.jsx';
import { Logo } from '../ui/Logo.jsx';

const NAV_LINKS = [
  { href: '#how', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#try', label: 'Try it' },
];

export function LandingNav({ scrolled, hidden }) {
  const { status } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <>
      {/* L0 — Top scroll progress bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 right-0 left-0 z-120 h-1 origin-left"
        style={{
          background: 'linear-gradient(90deg, var(--color-grape), var(--color-coral))',
          transform: 'scaleX(var(--page-progress, 0))',
        }}
      />

      {/* L1 — Floating pill nav */}
      <header
        style={{
          transform: hidden ? 'translate(-50%, -140%)' : 'translate(-50%, 0)',
          transition: 'transform 320ms var(--ease-expo), box-shadow 200ms ease',
        }}
        className={`fixed top-4 left-1/2 z-40 flex h-16 w-[min(1120px,calc(100%-32px))] items-center justify-between rounded-full border-2 border-ink bg-white/85 pl-5 pr-3 backdrop-blur-md ${
          scrolled ? 'shadow-pop' : 'shadow-pop-sm'
        } animate-[rise-in_400ms_var(--ease-expo)]`}
      >
        <Link to="/" className="shrink-0" aria-label="FlowForge home">
          <Logo size={36} wordmarkSize="text-[19px]" />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group relative py-1 text-[15px] font-bold text-ink"
            >
              <span>{item.label}</span>
              <span
                aria-hidden="true"
                className="absolute right-0 -bottom-0.5 left-0 h-1.5 origin-left scale-x-0 rounded-full bg-sun transition-transform duration-200 group-hover:scale-x-100"
              />
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {status === 'authed' ? (
            <Link to="/workspace/dashboard">
              <Button size="sm" trailingIcon={<ArrowRightIcon size={16} />}>
                Open workspace
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Log in
                </Button>
              </Link>
              <Link to="/signup">
                <Button size="sm">Get started</Button>
              </Link>
            </>
          )}
        </div>

        <div className="md:hidden">
          <IconButton
            label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen ? 'true' : 'false'}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <XIcon size={20} /> : <MenuIcon size={20} />}
          </IconButton>
        </div>
      </header>

      {/* Mobile full-screen cream sheet */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-cream px-6 pt-24 pb-8 md:hidden animate-[rise-in_240ms_var(--ease-expo)]"
        >
          <div className="absolute top-4 right-6">
            <IconButton label="Close navigation menu" onClick={() => setMenuOpen(false)}>
              <XIcon size={20} />
            </IconButton>
          </div>
          <nav aria-label="Mobile" className="flex flex-col gap-4">
            {NAV_LINKS.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                style={{ animation: `rise-in 320ms var(--ease-expo) ${idx * 60}ms both` }}
                className="font-[family-name:var(--font-display)] text-[32px] font-extrabold tracking-tight text-ink"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex flex-col gap-3">
            {status === 'authed' ? (
              <Link to="/workspace/dashboard" onClick={() => setMenuOpen(false)}>
                <Button size="lg" className="w-full" trailingIcon={<ArrowRightIcon size={18} />}>
                  Open workspace
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/signup" onClick={() => setMenuOpen(false)}>
                  <Button size="lg" className="w-full">
                    Get started
                  </Button>
                </Link>
                <Link to="/login" onClick={() => setMenuOpen(false)}>
                  <Button variant="secondary" size="lg" className="w-full">
                    Log in
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
