import React, { useEffect, useRef, useState, useId } from 'react';

/**
 * Resolves 'auto' ambient theme from real local clock & season.
 */
export function resolveOrbTheme(theme = 'winter') {
  if (theme !== 'auto') return theme;
  const now = new Date();
  const h = now.getHours();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  if (h >= 22 || h < 6) return 'night';
  if (m === 12 && d >= 22 && d <= 27) return 'christmas';
  if (m === 12 || m <= 2) return 'winter';
  return 'clear';
}

/**
 * Volumetric procedural interactive Kimi Agent Orb entity (no raster texture).
 * Styled after Kimi Work's official luminous translucent-aura velvety jelly sphere:
 * - Soft ambient outer halo + velvety inner glow + organic squishy motion
 * - Live cursor eye tracking, natural blinking, 6 semantic states
 * - Contextual living themes ('winter' | 'christmas' | 'night' | 'clear' | 'auto'):
 *   lively during idle/peek/updated, snaps sharp & awake immediately during working/urgent/dragging.
 */
export function Orb({
  size = 44,
  state = 'idle',
  color = 'blue', // 'blue' | 'purple' | 'teal' | 'orange'
  theme = 'winter', // 'winter' | 'christmas' | 'night' | 'clear' | 'auto'
  trackCursor = true,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const hostRef = useRef(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [blinking, setBlinking] = useState(false);
  const [shivering, setShivering] = useState(false);
  const [yawning, setYawning] = useState(false);

  const activeTheme = resolveOrbTheme(theme);
  const showDecor = size >= 24 && activeTheme !== 'clear';
  const isRelaxed = state === 'idle' || state === 'peek' || state === 'updated';
  const showSleepy = showDecor && activeTheme === 'night' && isRelaxed;
  const showWinter = showDecor && activeTheme === 'winter';
  const showChristmas = showDecor && activeTheme === 'christmas';

  // Kimi official luminous velvety palettes (soft outer halo + bright rim + rich core)
  const palettes = {
    blue: {
      aura: '#6eb8ff',
      rimTop: '#7cc6ff',
      core: '#2e83ff',
      deep: '#1962e6',
      bounce: '#8bd0ff',
      glow: 'rgba(46, 131, 255, 0.36)',
    },
    purple: {
      aura: '#b69aff',
      rimTop: '#ccb5ff',
      core: '#7d54e8',
      deep: '#532ec0',
      bounce: '#d2bdff',
      glow: 'rgba(125, 84, 232, 0.34)',
    },
    teal: {
      aura: '#6de5d3',
      rimTop: '#8af0e0',
      core: '#14a18c',
      deep: '#0a7164',
      bounce: '#9cf5e7',
      glow: 'rgba(20, 161, 140, 0.34)',
    },
    orange: {
      aura: '#ffbe7d',
      rimTop: '#ffd19c',
      core: '#eb7d2b',
      deep: '#bd5210',
      bounce: '#ffd8aa',
      glow: 'rgba(235, 125, 43, 0.34)',
    },
  };
  const pal = palettes[color] || palettes.blue;

  // Natural blinking cycle
  useEffect(() => {
    if (size < 22 || state === 'working' || state === 'urgent' || state === 'dragging') return;
    let t1 = 0;
    let t2 = 0;
    const schedule = () => {
      t1 = window.setTimeout(() => {
        setBlinking(true);
        t2 = window.setTimeout(() => {
          setBlinking(false);
          schedule();
        }, 145);
      }, 2700 + Math.random() * 2500);
    };
    schedule();
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [size, state]);

  // Winter periodic playful shiver to shake off snowflakes (only in relaxed states)
  useEffect(() => {
    if (!showWinter || !isRelaxed || size < 28) {
      setShivering(false);
      return;
    }
    let t1 = 0;
    let t2 = 0;
    const schedule = () => {
      t1 = window.setTimeout(() => {
        setShivering(true);
        t2 = window.setTimeout(() => {
          setShivering(false);
          schedule();
        }, 620);
      }, 4200 + Math.random() * 2400);
    };
    schedule();
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [showWinter, isRelaxed, size]);

  // Late-night gentle yawn cycle (snaps awake immediately when working/urgent)
  useEffect(() => {
    if (!showSleepy || size < 28) {
      setYawning(false);
      return;
    }
    let t1 = 0;
    let t2 = 0;
    const schedule = () => {
      t1 = window.setTimeout(() => {
        setYawning(true);
        t2 = window.setTimeout(() => {
          setYawning(false);
          schedule();
        }, 1700);
      }, 4600 + Math.random() * 2200);
    };
    schedule();
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [showSleepy, size]);

  // Live cursor eye tracking with gentle head-tilt feel
  useEffect(() => {
    if (!trackCursor || size < 28) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const onMove = (e) => {
      const el = hostRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > 360) {
        setGaze((prev) => (prev.x === 0 && prev.y === 0 ? prev : { x: 0, y: 0 }));
        return;
      }
      const maxShift = 4.6;
      const factor = Math.min(1, dist / 140);
      const angle = Math.atan2(dy, dx);
      setGaze({
        x: Math.cos(angle) * maxShift * factor,
        y: Math.sin(angle) * (maxShift * 0.78) * factor,
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [trackCursor, size]);

  const gx = state === 'peek' ? 3.8 : state === 'working' ? 0 : gaze.x;
  const gy = state === 'peek' ? -0.8 : state === 'dragging' ? -1.4 : gaze.y;

  const renderEyes = () => {
    if (state === 'urgent') {
      return (
        <g transform={`translate(${gx.toFixed(1)}, ${gy.toFixed(1)})`} className="orb-eyes-urgent">
          <path d="M35 31 Q35 41 27.5 43.5 Q35 46 35 56 Q35 46 42.5 43.5 Q35 41 35 31 Z" fill="#ffffff" />
          <path d="M64 31 Q64 41 56.5 43.5 Q64 46 64 56 Q64 46 71.5 43.5 Q64 41 64 31 Z" fill="#ffffff" />
        </g>
      );
    }
    if (state === 'working') {
      return (
        <g className="orb-eyes-working">
          <rect x="28" y="42" width="16" height="5.8" rx="2.9" fill="#ffffff" />
          <rect x="56" y="42" width="16" height="5.8" rx="2.9" fill="#ffffff" />
        </g>
      );
    }
    if (showSleepy) {
      if (yawning) {
        return (
          <g transform="translate(0, -1)" className="orb-yawn-face">
            <path d="M29 43 Q35.5 48 42 43" fill="none" stroke="#ffffff" strokeWidth="4.6" strokeLinecap="round" />
            <path d="M58 43 Q64.5 48 71 43" fill="none" stroke="#ffffff" strokeWidth="4.6" strokeLinecap="round" />
            <ellipse cx="50" cy="61" rx="7.5" ry="9.5" fill="#ffffff" fillOpacity="0.92" />
            <ellipse cx="50" cy="62" rx="4.5" ry="6" fill={pal.deep} fillOpacity="0.45" />
          </g>
        );
      }
      return (
        <g transform={`translate(${(gx * 0.4).toFixed(1)}, ${(gy * 0.4 + 1.5).toFixed(1)})`}>
          <path d="M29 44 Q35.5 49 42 44" fill="none" stroke="#ffffff" strokeWidth="4.8" strokeLinecap="round" />
          <path d="M58 44 Q64.5 49 71 44" fill="none" stroke="#ffffff" strokeWidth="4.8" strokeLinecap="round" />
        </g>
      );
    }
    if (state === 'updated') {
      return (
        <g transform={`translate(${(gx * 0.55).toFixed(1)}, ${(gy * 0.55).toFixed(1)})`}>
          <path d="M29 46 Q36 37.5 43 46" fill="none" stroke="#ffffff" strokeWidth="5.2" strokeLinecap="round" />
          <path d="M57 46 Q64 37.5 71 46" fill="none" stroke="#ffffff" strokeWidth="5.2" strokeLinecap="round" />
        </g>
      );
    }

    // Official Kimi tall crisp rounded-pill eyes (positioned slightly high & expressive)
    const eyeH = blinking ? 2.4 : state === 'dragging' ? 22 : 19.5;
    const eyeY = 43.5 - eyeH / 2;
    const eyeW = state === 'dragging' ? 9.6 : 9.2;
    return (
      <g transform={`translate(${gx.toFixed(1)}, ${gy.toFixed(1)}) rotate(-3 50 44)`}>
        <rect x={36.5 - eyeW / 2} y={eyeY} width={eyeW} height={eyeH} rx={eyeW / 2} fill="#ffffff" />
        <rect x={63.5 - eyeW / 2} y={eyeY} width={eyeW} height={eyeH} rx={eyeW / 2} fill="#ffffff" />
      </g>
    );
  };

  return (
    <span
      ref={hostRef}
      data-orb-theme={activeTheme}
      className={`orb orb-entity orb-${state} ${shivering ? 'is-shivering' : ''} ${yawning ? 'is-yawning' : ''} ${className}`.trim()}
      style={{
        width: size,
        height: size,
        '--orb-glow': pal.glow,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="orb-svg">
        <defs>
          {/* Kimi official dreamy ambient halo */}
          <radialGradient id={`aura-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="68%" stopColor={pal.aura} stopOpacity="0.34" />
            <stop offset="88%" stopColor={pal.aura} stopOpacity="0.14" />
            <stop offset="100%" stopColor={pal.aura} stopOpacity="0" />
          </radialGradient>
          {/* Velvety jelly core gradient */}
          <radialGradient id={`body-${uid}`} cx="38%" cy="32%" r="68%" fx="34%" fy="26%">
            <stop offset="0%" stopColor={pal.rimTop} />
            <stop offset="44%" stopColor={pal.core} />
            <stop offset="88%" stopColor={pal.deep} />
            <stop offset="100%" stopColor={pal.rimTop} stopOpacity="0.95" />
          </radialGradient>
          {/* Luminous rim-light bounce */}
          <radialGradient id={`rim-${uid}`} cx="56%" cy="84%" r="54%">
            <stop offset="0%" stopColor={pal.bounce} stopOpacity="0.72" />
            <stop offset="56%" stopColor={pal.core} stopOpacity="0.08" />
            <stop offset="100%" stopColor={pal.core} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`sheen-${uid}`} x1="15%" y1="5%" x2="72%" y2="85%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
            <stop offset="48%" stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Soft translucent outer Kimi halo */}
        <circle cx="50" cy="50" r="54" fill={`url(#aura-${uid})`} className="orb-halo" />

        {/* Main velvety 3D jelly sphere */}
        <circle cx="50" cy="50" r="45.5" fill={`url(#body-${uid})`} />
        <circle cx="50" cy="50" r="45" fill={`url(#rim-${uid})`} />
        <circle cx="50" cy="50" r="44.5" fill={`url(#sheen-${uid})`} />
        <circle cx="50" cy="50" r="44.8" fill="none" stroke="#ffffff" strokeOpacity="0.34" strokeWidth="1.5" />

        {/* Expressive eyes (snaps awake on working/urgent) */}
        {renderEyes()}

        {/* WINTER THEME: soft snow cap + gentle falling flakes that shake off on shiver */}
        {showWinter && (
          <g className={`orb-winter-layer ${shivering ? 'shake-off' : ''}`}>
            <path
              d="M20 22 C28 11 45 7 63 10 C71 12 77 16 79 20 C73 17 65 21 57 18 C49 15 41 21 33 19 C27 17 23 22 20 22 Z"
              fill="#ffffff"
              fillOpacity="0.93"
            />
            <circle cx="24" cy="4" r="2.6" fill="#ffffff" className="snow-flake f1" />
            <circle cx="77" cy="2" r="2.1" fill="#ffffff" className="snow-flake f2" />
            <circle cx="52" cy="-5" r="2.3" fill="#e9f4ff" className="snow-flake f3" />
          </g>
        )}

        {/* CHRISTMAS THEME: jaunty soft-shaded red velvet Santa hat with bobbing pom-pom */}
        {showChristmas && (
          <g className="orb-santa-hat" transform="translate(0, -1)">
            <path
              d="M21 21 C31 -8 58 -14 82 5 C71 8 69 16 74 20 C57 15 36 16 21 21 Z"
              fill="#e33b3b"
            />
            <path
              d="M27 17 C36 -4 56 -9 74 3 C63 4 49 7 27 17 Z"
              fill="#ff6b6b"
              fillOpacity="0.38"
            />
            <path
              d="M17 22 C33 14 59 13 77 20 C78 24 75 27 71 26 C55 21 35 21 20 27 C16 27 15 24 17 22 Z"
              fill="#ffffff"
            />
            <circle cx="84" cy="8" r="6.8" fill="#ffffff" className="hat-pom" />
          </g>
        )}

        {/* NIGHT THEME: delicate floating zZz while relaxed */}
        {showSleepy && (
          <g className="orb-zzz" fill="#5e87d6" fontWeight="700" fontFamily="Inter, sans-serif">
            <text x="76" y="20" fontSize="12" className="z1">
              z
            </text>
            <text x="85" y="10" fontSize="9.5" className="z2">
              z
            </text>
          </g>
        )}
      </svg>
    </span>
  );
}
