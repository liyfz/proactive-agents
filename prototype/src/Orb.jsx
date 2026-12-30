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
  shiverNonce = 0,
  trackCursor = true,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const hostRef = useRef(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [blinking, setBlinking] = useState(false);
  const [snowStage, setSnowStage] = useState('full'); // 'full' | 'shaking' | 'building'
  const [snowCycle, setSnowCycle] = useState(0);
  const [yawning, setYawning] = useState(false);

  const activeTheme = resolveOrbTheme(theme);
  const showDecor = size >= 22 && activeTheme !== 'clear';
  const isRelaxed = state === 'idle' || state === 'peek' || state === 'updated';
  const showSleepy = showDecor && activeTheme === 'night' && isRelaxed;
  const showWinter = showDecor && activeTheme === 'winter';
  const showChristmas = showDecor && activeTheme === 'christmas';
  const shivering = showWinter && snowStage === 'shaking';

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

  // Winter snow accumulation & playful shiver cycle:
  // full (cozy snow pillow) -> shaking (640ms: flings snow off in puffs) -> building (5.4s: clean head slowly re-accumulates snow) -> full
  useEffect(() => {
    if (!showWinter || !isRelaxed || size < 24) {
      setSnowStage('full');
      return;
    }
    let t = 0;
    if (snowStage === 'full') {
      t = window.setTimeout(() => {
        setSnowStage('shaking');
      }, 3000 + Math.random() * 1800);
    } else if (snowStage === 'shaking') {
      t = window.setTimeout(() => {
        setSnowCycle((c) => c + 1);
        setSnowStage('building');
      }, 640);
    } else if (snowStage === 'building') {
      t = window.setTimeout(() => {
        setSnowStage('full');
      }, 5450);
    }
    return () => clearTimeout(t);
  }, [showWinter, isRelaxed, size, snowStage]);

  // Manual shiver trigger (e.g. clicking '抖雪' or the orb in Showcase)
  useEffect(() => {
    if (!shiverNonce || !showWinter) return;
    setSnowCycle((c) => c + 1);
    setSnowStage('shaking');
  }, [shiverNonce, showWinter]);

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
      }, 4400 + Math.random() * 2200);
    };
    schedule();
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [showSleepy, size]);

  // Live cursor eye tracking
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
  // Slightly lower eyes when wearing Santa hat so the brim sits naturally above the brow
  const hatEyeDrop = showChristmas ? 3.6 : 0;
  const gy = (state === 'peek' ? -0.8 : state === 'dragging' ? -1.4 : gaze.y) + hatEyeDrop;

  const renderEyes = () => {
    if (state === 'urgent') {
      return (
        <g transform={`translate(${gx.toFixed(1)}, ${(gy - hatEyeDrop * 0.4).toFixed(1)})`} className="orb-eyes-urgent">
          <path d="M35 31 Q35 41 27.5 43.5 Q35 46 35 56 Q35 46 42.5 43.5 Q35 41 35 31 Z" fill="#ffffff" />
          <path d="M64 31 Q64 41 56.5 43.5 Q64 46 64 56 Q64 46 71.5 43.5 Q64 41 64 31 Z" fill="#ffffff" />
        </g>
      );
    }
    if (state === 'working') {
      return (
        <g className="orb-eyes-working" transform={`translate(0, ${hatEyeDrop.toFixed(1)})`}>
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

  // Helper for crisp 6-point snowflake crystal
  const Snowflake = ({ cx, cy, r = 4.2, cls = '', stroke = '#72b8fa' }) => (
    <g transform={`translate(${cx}, ${cy})`} className={`snow-flake ${cls}`}>
      <g stroke={stroke} strokeWidth="1.45" strokeLinecap="round">
        <line x1={-r} y1="0" x2={r} y2="0" />
        <line x1={-r * 0.5} y1={-r * 0.86} x2={r * 0.5} y2={r * 0.86} />
        <line x1={r * 0.5} y1={-r * 0.86} x2={-r * 0.5} y2={r * 0.86} />
      </g>
      <circle cx="0" cy="0" r={r * 0.28} fill="#ffffff" />
    </g>
  );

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
      <svg viewBox="-20 -26 140 140" className="orb-svg">
        <defs>
          <radialGradient id={`body-${uid}`} cx="38%" cy="32%" r="68%" fx="34%" fy="26%">
            <stop offset="0%" stopColor={pal.rimTop} />
            <stop offset="44%" stopColor={pal.core} />
            <stop offset="88%" stopColor={pal.deep} />
            <stop offset="100%" stopColor={pal.rimTop} stopOpacity="0.95" />
          </radialGradient>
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
          {/* 3D velvet Santa hat shading */}
          <linearGradient id={`hatRed-${uid}`} x1="20%" y1="0%" x2="88%" y2="100%">
            <stop offset="0%" stopColor="#ff5d55" />
            <stop offset="48%" stopColor="#de2626" />
            <stop offset="100%" stopColor="#9e1318" />
          </linearGradient>
          <linearGradient id={`fur-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="72%" stopColor="#f3f6fb" />
            <stop offset="100%" stopColor="#d9e3f2" />
          </linearGradient>
          {/* Fluffy snow mound shading */}
          <linearGradient id={`snowCap-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="68%" stopColor="#eef6ff" />
            <stop offset="100%" stopColor="#c7e0fc" />
          </linearGradient>
        </defs>

        {/* Main velvety 3D jelly sphere (clean edge, zero outer canvas ring) */}
        <circle cx="50" cy="50" r="47" fill={`url(#body-${uid})`} />
        <circle cx="50" cy="50" r="46.5" fill={`url(#rim-${uid})`} />
        <circle cx="50" cy="50" r="46" fill={`url(#sheen-${uid})`} />
        <circle cx="50" cy="50" r="46.3" fill="none" stroke="#ffffff" strokeOpacity="0.34" strokeWidth="1.5" />

        {/* Expressive eyes */}
        {renderEyes()}

        {/* WINTER THEME: Snow shakes off completely during shiver, then gradually accumulates back layer-by-layer */}
        {showWinter && (
          <g className={`orb-winter-layer stage-${snowStage}`}>
            <g key={`pile-${snowCycle}-${snowStage}`} className="orb-snow-pile">
              {/* Soft shadow under the snow mound on the sphere */}
              <path
                className="orb-snow-shadow"
                d="M16 24 C29 14 67 13 83 23 C73 28 60 22 49 27 C37 22 25 29 16 24 Z"
                fill="#0b3b94"
                fillOpacity="0.22"
              />
              {/* Thin frost dusting base (appears first as snow starts settling) */}
              <path
                className="orb-snow-base"
                d="M17 21 C24 12 37 8 50 8 C63 8 76 12 83 20 C82 23 76 24 70 22 C61 19 54 23 47 21 C38 19 30 24 22 23 C18 23 16 22 17 21 Z"
                fill="#f5faff"
                fillOpacity="0.92"
              />
              {/* Fluffy sculpted snow pillow plumping up snugly on the dome */}
              <path
                className="orb-snow-mound"
                d="M14 21 C18 8 32 0.5 49.5 0.5 C67 0.5 81 8 85 20 C86 23 82 26 77 24 C70 20 65 25 57 22 C50 19 44 25 35 22 C28 19 23 25 16 24 C14 24 13 22 14 21 Z"
                fill={`url(#snowCap-${uid})`}
                stroke="#cde3fc"
                strokeWidth="0.9"
              />
            </g>

            {/* Flying snow fluff burst particles released on shiver */}
            {snowStage === 'shaking' && (
              <g key={`burst-${snowCycle}`} className="orb-snow-burst">
                <circle cx="28" cy="14" r="4.2" fill="#ffffff" stroke="#cde3fc" strokeWidth="0.7" className="snow-puff p1" />
                <circle cx="42" cy="8" r="3.4" fill="#eef6ff" stroke="#cde3fc" strokeWidth="0.6" className="snow-puff p2" />
                <circle cx="52" cy="6" r="4.6" fill="#ffffff" stroke="#cde3fc" strokeWidth="0.7" className="snow-puff p3" />
                <circle cx="68" cy="12" r="4" fill="#ffffff" stroke="#cde3fc" strokeWidth="0.7" className="snow-puff p4" />
                <circle cx="78" cy="18" r="3.1" fill="#eef6ff" stroke="#cde3fc" strokeWidth="0.6" className="snow-puff p5" />
                <circle cx="34" cy="18" r="2.8" fill="#ffffff" className="snow-puff p6" />
              </g>
            )}

            {/* Continuous gently falling snowflake crystals */}
            <g className="orb-snow-ambient">
              <Snowflake cx={8} cy={-4} r={5.4} cls="f1" stroke="#62b0fa" />
              <Snowflake cx={93} cy={6} r={4.6} cls="f2" stroke="#5aa8f6" />
              <Snowflake cx={55} cy={-14} r={4.2} cls="f3" stroke="#75bdfc" />
              <Snowflake cx={86} cy={46} r={3.6} cls="f4" stroke="#75bdfc" />
              <circle cx="23" cy="28" r="2.1" fill="#ffffff" fillOpacity="0.9" className="snow-flake f2" />
              <circle cx="74" cy="32" r="1.8" fill="#ffffff" fillOpacity="0.88" className="snow-flake f1" />
            </g>
          </g>
        )}

        {/* CHRISTMAS THEME: Snug dome-wrapping 3D Santa hat with cast shadow, plush scalloped cuff & drooping tip */}
        {showChristmas && (
          <g className="orb-santa-hat">
            {/* Cast shadow grounded onto the sphere below the fur cuff */}
            <path
              d="M11 33 C30 22 66 21 88 32 C86 36 82 37 78 36 C60 28 33 29 17 37 C13 38 10 36 11 33 Z"
              fill="#0b2d7a"
              fillOpacity="0.28"
            />
            {/* Main red velvet crown wrapping fully over the top of the sphere, flopping gently right */}
            <path
              d="M14 28 C18 4 36 -10 58 -10 C75 -10 88 1 95 16 C97 21 93 25 89 23 C81 17 77 12 71 14 C75 18 81 22 84 26 C64 17 34 18 14 28 Z"
              fill={`url(#hatRed-${uid})`}
            />
            {/* Folded crease shadow where the hat tip droops to the right */}
            <path
              d="M62 -5 C71 2 76 10 73 16 C67 12 63 5 62 -5 Z"
              fill="#7a0d12"
              fillOpacity="0.34"
            />
            {/* Soft velvet top highlight */}
            <path
              d="M23 18 C29 1 44 -6 60 -5 C51 -1 38 5 23 18 Z"
              fill="#ff9b94"
              fillOpacity="0.42"
            />
            {/* Plush curved fluffy white fur brim hugging the dome from edge to edge */}
            <path
              d="M9 29 C11 22 22 17 36 16 C51 14 67 16 80 20 C88 22 92 27 89 32 C86 35 81 35 76 33 C68 30 62 32 55 29 C47 28 41 31 33 30 C25 30 19 34 13 34 C9 34 8 31 9 29 Z"
              fill={`url(#fur-${uid})`}
              stroke="#dbe4f2"
              strokeWidth="0.9"
            />
            {/* Soft round bobbing pom-pom hanging naturally at the drooping tip */}
            <g className="hat-pom">
              <circle cx="95" cy="21" r="8.2" fill={`url(#fur-${uid})`} stroke="#dbe4f2" strokeWidth="0.8" />
              <circle cx="92.5" cy="18.2" r="2.8" fill="#ffffff" fillOpacity="0.9" />
            </g>
          </g>
        )}

        {/* NIGHT THEME: delicate floating zZz while relaxed */}
        {showSleepy && (
          <g className="orb-zzz" fill="#89b8ff" fontWeight="700" fontFamily="Inter, sans-serif">
            <text x="77" y="19" fontSize="13" className="z1">
              z
            </text>
            <text x="87" y="8" fontSize="10" className="z2">
              z
            </text>
          </g>
        )}
      </svg>
    </span>
  );
}
