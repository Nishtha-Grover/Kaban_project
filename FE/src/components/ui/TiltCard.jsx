import { useTilt } from '../../hooks/useTilt.js';

export function TiltCard({ className = '', children, ...rest }) {
  const { ref, handlers } = useTilt();

  return (
    <div
      ref={ref}
      {...handlers}
      className={`relative transition-transform [transition-timing-function:var(--ease-expo)] ${className}`.trim()}
      style={{
        transform:
          'perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))',
      }}
      {...rest}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] transition-opacity duration-200"
        style={{
          opacity: 'var(--glare, 0)',
          background:
            'radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,.55), transparent 55%)',
        }}
      />
      {children}
    </div>
  );
}
