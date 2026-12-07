const AVATAR_BG = [
  'bg-grape-100',
  'bg-sun-100',
  'bg-mint-100',
  'bg-sky-100',
  'bg-coral-100',
  'bg-tangerine-100',
];

export function Avatar({ username = 'U', size = 40, className = '' }) {
  const name = String(username || 'U');
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  const bg = AVATAR_BG[sum % AVATAR_BG.length];
  const initial = name.trim().charAt(0).toUpperCase() || 'U';

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-ink font-[family-name:var(--font-display)] text-[16px] font-extrabold text-ink ${bg} ${className}`.trim()}
    >
      {initial}
    </span>
  );
}
