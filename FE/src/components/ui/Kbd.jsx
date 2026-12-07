export function Kbd({ children, className = '' }) {
  return (
    <kbd
      className={`inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] border-2 border-ink bg-paper px-1.5 font-[family-name:var(--font-body)] text-[12px] font-extrabold leading-none text-ink shadow-[0_2px_0_0_#1A1033] ${className}`.trim()}
    >
      {children}
    </kbd>
  );
}
