const SHAPE_GLYPHS = {
  star: (color = '#FFC933') => (
    <svg width="36" height="36" viewBox="0 0 36 36">
      <path
        d="M18 2l4.2 11.8L34 18l-11.8 4.2L18 34l-4.2-11.8L2 18l11.8-4.2L18 2z"
        fill={color}
        stroke="#1A1033"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  ),
  squiggle: (color = '#6D4AFF') => (
    <svg width="48" height="16" viewBox="0 0 48 16">
      <path
        d="M3 10 Q9 2 15 10 T27 10 T39 10 T45 6"
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  ),
  ring: (color = '#2FD9A0') => (
    <svg width="40" height="40" viewBox="0 0 40 40">
      <circle cx="20" cy="20" r="14" fill="none" stroke="#1A1033" strokeWidth="9" />
      <circle cx="20" cy="20" r="14" fill="none" stroke={color} strokeWidth="5.5" />
    </svg>
  ),
  plus: (color = '#FF5D73') => (
    <svg width="28" height="28" viewBox="0 0 28 28">
      <path
        d="M11 3h6v8h8v6h-8v8h-6v-8H3v-6h8V3z"
        fill={color}
        stroke="#1A1033"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  ),
  triangle: (color = '#3EC8FF') => (
    <svg width="34" height="32" viewBox="0 0 34 32">
      <path
        d="M17 3L31 28H3L17 3z"
        fill={color}
        stroke="#1A1033"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

// Renders up to 4 decorative floating SVG stickers with optional --sy scroll parallax.
export function FloatingShapes({ items = [], parallax = false, className = '' }) {
  const visible = items.slice(0, 4);
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`.trim()}
    >
      {visible.map((item, idx) => {
        const renderer = SHAPE_GLYPHS[item.type] || SHAPE_GLYPHS.star;
        const duration = 8 + (idx % 3) * 2;
        const speed = item.speed ?? -0.06 - idx * 0.015;
        return (
          <div
            key={`${item.type}-${idx}`}
            className="absolute"
            style={{
              top: item.top,
              left: item.left,
              right: item.right,
              bottom: item.bottom,
              transform: parallax
                ? `translate3d(0, calc(var(--sy, 0) * ${speed}px), 0)`
                : undefined,
            }}
          >
            <div
              style={{
                animation: `float ${duration}s var(--ease-inout) infinite alternate`,
                animationDelay: `${idx * -1.4}s`,
              }}
            >
              {renderer(item.color)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
