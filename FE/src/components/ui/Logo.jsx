export function Logo({
  size = 40,
  showWordmark = true,
  wordmarkSize = 'text-[20px]',
  wordmarkColor = 'text-ink',
  className = '',
}) {
  return (
    <span className={`group inline-flex items-center gap-2.5 select-none ${className}`.trim()}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        aria-hidden="true"
        className="shrink-0 overflow-visible"
      >
        {/* Hard offset ink shadow drawn behind the main square */}
        <rect x="4" y="4" width="34" height="34" rx="12" fill="#1A1033" />
        <rect
          x="2"
          y="2"
          width="34"
          height="34"
          rx="12"
          fill="#6D4AFF"
          stroke="#1A1033"
          strokeWidth="2"
        />
        <path
          d="M13 30 V11 H29 M13 20 H25"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="origin-[20px_20px] transition-transform duration-200 group-hover:rotate-[-6deg]"
        />
        <circle
          cx="29"
          cy="29"
          r="4"
          fill="#FFC933"
          stroke="#1A1033"
          strokeWidth="2"
          className="origin-[29px_29px] transition-transform duration-300 [transition-timing-function:var(--ease-spring)] group-hover:scale-125"
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-[family-name:var(--font-display)] font-extrabold tracking-[-0.03em] leading-none ${wordmarkSize} ${wordmarkColor}`}
        >
          FlowForge
        </span>
      )}
    </span>
  );
}
