import { useCountUp } from '../../hooks/useCountUp.js';

export function ProgressRing({
  size = 120,
  stroke = 12,
  value = 0,
  color = 'var(--color-grape)',
  transitionMs = 900,
  linear = false,
  className = '',
  children,
}) {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const counted = useCountUp(Math.round(clamped), { duration: 700, enabled: !children });

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`.trim()}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(26, 16, 51, 0.1)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: `stroke-dashoffset ${transitionMs}ms ${
              linear ? 'linear' : 'var(--ease-expo)'
            }, stroke 300ms ease`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children || <span className="tabular font-[family-name:var(--font-display)] text-[26px] font-extrabold">{counted}%</span>}
      </div>
    </div>
  );
}
