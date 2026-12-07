import { Flo } from './Flo.jsx';

export function SplashScreen({ message = 'Warming up your workspace…' }) {
  return (
    <div className="flex min-h-[100svh] flex-col items-center justify-center bg-cream px-6 text-center">
      <div className="animate-[bounce_600ms_var(--ease-inout)_infinite]">
        <Flo size={112} mood="idle" />
      </div>
      <p className="mt-5 text-[14px] font-bold text-ink">{message}</p>
    </div>
  );
}
