import { createPortal } from 'react-dom';
import { useUI } from '../../context/UIContext.jsx';

export function ConfettiLayer() {
  const { bursts, clearBurst } = useUI();
  if (!bursts.length) return null;

  // ℹ core React (not a new library): createPortal renders confetti fixed over the viewport at z-110.
  return createPortal(
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-110 overflow-hidden">
      {bursts.map((b) => {
        const lastIdx = b.particles.length - 1;
        return (
          <div key={b.id}>
            {b.particles.map((p, idx) => (
              <i
                key={p.id}
                onAnimationEnd={idx === lastIdx ? () => clearBurst(b.id) : undefined}
                style={{
                  position: 'fixed',
                  left: b.x,
                  top: b.y,
                  width: p.circle ? '10px' : '8px',
                  height: p.circle ? '10px' : '14px',
                  backgroundColor: p.color,
                  border: '1.5px solid #1A1033',
                  borderRadius: p.circle ? '9999px' : '2px',
                  '--dx': `${p.dx}px`,
                  '--dy': `${p.dy}px`,
                  '--rot': `${p.rot}deg`,
                  animation: `confetti ${p.dur}ms forwards`,
                }}
              />
            ))}
          </div>
        );
      })}
    </div>,
    document.body
  );
}
