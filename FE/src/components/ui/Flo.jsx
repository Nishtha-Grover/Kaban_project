import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';
import { useUIOptional } from '../../context/UIContext.jsx';

// Friendly padlock-creature mascot "Flo" with interactive moods and optional pointer tracking.
export function Flo({
  size = 120,
  mood = 'idle',
  follow = false,
  className = '',
  label,
}) {
  const ui = useUIOptional();
  const burst = ui?.burst;
  // ℹ core React (not a new library): useRef stores pupil SVG groups to shift them via rAF without re-rendering.
  const leftPupilRef = useRef(null);
  // ℹ core React (not a new library): useRef stores the right pupil SVG group for pointer tracking.
  const rightPupilRef = useRef(null);
  // ℹ core React (not a new library): useRef tracks the root SVG bounding box for relative pointer math.
  const svgRef = useRef(null);
  // ℹ core React (not a new library): useRef ensures party-mood confetti fires only once per mood entry.
  const partyBurstRef = useRef(false);

  useEffect(() => {
    if (mood !== 'party') {
      partyBurstRef.current = false;
      return;
    }
    if (partyBurstRef.current || !burst) return;
    const rect = svgRef.current?.getBoundingClientRect();
    if (rect && rect.width > 0) {
      partyBurstRef.current = true;
      burst({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, count: 18 });
    }
  }, [mood, burst]);

  useEffect(() => {
    if (!follow || prefersReducedMotion() || mood === 'sleepy') return;

    let rafId = 0;
    let latestEvent = null;

    const updatePupils = () => {
      rafId = 0;
      const svg = svgRef.current;
      const event = latestEvent;
      if (!svg || !event) return;
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = event.clientX - cx;
      const dy = event.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxOffset = 3.5;
      const scale = Math.min(1, dist / 180) * maxOffset;
      const ox = (dx / dist) * scale;
      const oy = (dy / dist) * scale;
      const tf = `translate(${ox.toFixed(2)}px, ${oy.toFixed(2)}px)`;
      if (leftPupilRef.current) leftPupilRef.current.style.transform = tf;
      if (rightPupilRef.current) rightPupilRef.current.style.transform = tf;
    };

    const onMove = (event) => {
      latestEvent = event;
      if (!rafId) rafId = window.requestAnimationFrame(updatePupils);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      if (leftPupilRef.current) leftPupilRef.current.style.transform = '';
      if (rightPupilRef.current) rightPupilRef.current.style.transform = '';
    };
  }, [follow, mood]);

  const shackleOpen = mood === 'happy' || mood === 'party';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center select-none ${
        prefersReducedMotion() ? '' : 'animate-[float_6s_var(--ease-inout)_infinite_alternate]'
      } ${className}`.trim()}
      style={{ width: size, height: size }}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : 'true'}
    >
      <svg
        ref={svgRef}
        width={size}
        height={size}
        viewBox="0 0 120 120"
        className="overflow-visible"
      >
        {/* Shackle (the hat) */}
        <path
          d="M46 24 V16 a14 14 0 0 1 28 0 V24"
          fill="none"
          stroke="#1A1033"
          strokeWidth="5"
          strokeLinecap="round"
          style={{
            transformOrigin: '46px 24px',
            transform: shackleOpen ? 'rotate(-24deg) translateY(-3px)' : 'none',
            transition: 'transform 300ms var(--ease-spring)',
          }}
        />

        {/* Party hat */}
        {mood === 'party' && (
          <g transform="translate(68, -2) rotate(14)">
            <polygon
              points="16,0 0,24 32,24"
              fill="#FFC933"
              stroke="#1A1033"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <circle cx="16" cy="0" r="4.5" fill="#FF5D73" stroke="#1A1033" strokeWidth="2.5" />
          </g>
        )}

        {/* Body */}
        <rect
          x="12"
          y="24"
          width="96"
          height="88"
          rx="30"
          fill="#6D4AFF"
          stroke="#1A1033"
          strokeWidth="5"
        />

        {/* Gloss highlight arc */}
        <path
          d="M26 46 q2 -10 12 -14"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.55"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Curious raised eyebrow */}
        {mood === 'curious' && (
          <path
            d="M36 48 l16 -4"
            fill="none"
            stroke="#1A1033"
            strokeWidth="4"
            strokeLinecap="round"
          />
        )}

        {/* Eyes */}
        {mood === 'sleepy' ? (
          <g>
            <path
              d="M35 64 q9 7 18 0"
              fill="none"
              stroke="#1A1033"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M67 64 q9 7 18 0"
              fill="none"
              stroke="#1A1033"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <text
              x="92"
              y="38"
              fill="#1A1033"
              fontSize="13"
              fontWeight="800"
              className="animate-[rise_2.4s_ease-out_infinite]"
            >
              z
            </text>
            <text
              x="101"
              y="28"
              fill="#1A1033"
              fontSize="11"
              fontWeight="800"
              className="animate-[rise_2.4s_ease-out_0.7s_infinite]"
            >
              z
            </text>
            <text
              x="108"
              y="18"
              fill="#1A1033"
              fontSize="9"
              fontWeight="800"
              className="animate-[rise_2.4s_ease-out_1.4s_infinite]"
            >
              z
            </text>
          </g>
        ) : (
          <g
            style={{ transformOrigin: '60px 64px' }}
            className="animate-[blink_5s_infinite]"
          >
            <ellipse cx="44" cy="64" rx="9" ry="11" fill="#FFFFFF" stroke="#1A1033" strokeWidth="3" />
            <ellipse cx="76" cy="64" rx="9" ry="11" fill="#FFFFFF" stroke="#1A1033" strokeWidth="3" />
            <g ref={leftPupilRef}>
              <circle cx="44" cy="64" r="4.5" fill="#1A1033" />
            </g>
            <g ref={rightPupilRef}>
              <circle cx="76" cy="64" r="4.5" fill="#1A1033" />
            </g>
          </g>
        )}

        {/* Cheeks */}
        <circle cx="30" cy="80" r="6" fill="#FF5D73" opacity="0.8" />
        <circle cx="90" cy="80" r="6" fill="#FF5D73" opacity="0.8" />

        {/* Mouth */}
        {(mood === 'happy' || mood === 'party') && (
          <path d="M44 84 Q60 106 76 84 Z" fill="#1A1033" stroke="#1A1033" strokeWidth="3" strokeLinejoin="round" />
        )}
        {mood === 'idle' && (
          <path d="M46 86 Q60 98 74 86" fill="none" stroke="#1A1033" strokeWidth="4.5" strokeLinecap="round" />
        )}
        {mood === 'worried' && (
          <path d="M48 92 Q60 84 72 92" fill="none" stroke="#1A1033" strokeWidth="4.5" strokeLinecap="round" />
        )}
        {mood === 'sleepy' && (
          <path d="M54 88 h12" fill="none" stroke="#1A1033" strokeWidth="4" strokeLinecap="round" />
        )}
        {mood === 'curious' && (
          <path d="M52 88 q8 4 16 -2" fill="none" stroke="#1A1033" strokeWidth="4.5" strokeLinecap="round" />
        )}
      </svg>
    </span>
  );
}
