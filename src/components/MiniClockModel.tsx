import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';

export type MiniClockVariant = 'analog' | 'mechanical' | 'precision';

interface MiniClockModelProps {
  activeSubTab: 'pomodoro' | 'deep' | 'custom' | 'stopwatch';
  mode: 'focus' | 'short_break' | 'long_break';
  timeLeft: number;
  totalDuration: number;
  stopwatchSeconds: number;
  stopwatchHundredths: number;
  isRunning: boolean;
  accentColor?: string;
  size?: number;
  allowModelSwitch?: boolean;
}

export const MiniClockModel: React.FC<MiniClockModelProps> = ({
  activeSubTab,
  mode,
  timeLeft,
  totalDuration,
  stopwatchSeconds,
  stopwatchHundredths,
  isRunning,
  accentColor = '#10B981',
  size = 68,
  allowModelSwitch = true,
}) => {
  // Default variant is 'analog', user can click to cycle models if enabled
  const [variant, setVariant] = useState<MiniClockVariant>('analog');

  const isStopwatch = activeSubTab === 'stopwatch';
  const elapsedSeconds = isStopwatch 
    ? stopwatchSeconds + (stopwatchHundredths / 100)
    : Math.max(0, (totalDuration || 1) - timeLeft);

  // Dynamic hand angles in degrees
  const secondAngle = isStopwatch 
    ? ((stopwatchSeconds % 60) + stopwatchHundredths / 100) * 6
    : ((elapsedSeconds % 60) * 6);

  const minuteAngle = isStopwatch
    ? ((stopwatchSeconds / 60) % 60) * 6
    : (((elapsedSeconds / 60) % 60) * 6) + ((elapsedSeconds % 60) * 0.1);

  const hourAngle = isStopwatch
    ? ((stopwatchSeconds / 3600) % 12) * 30 + ((stopwatchSeconds % 3600) / 60) * 0.5
    : (((elapsedSeconds / 3600) % 12) * 30) + (((elapsedSeconds % 3600) / 60) * 0.5);

  // Progress Ratio (0 to 1)
  const progressRatio = isStopwatch
    ? (stopwatchSeconds % 60) / 60
    : totalDuration > 0 ? Math.min(1, Math.max(0, (totalDuration - timeLeft) / totalDuration)) : 0;

  // Arc math for 100x100 SVG
  const center = 50;
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressRatio * circumference);

  // Dynamic Accent based on active mode
  const getThemeColor = () => {
    if (isStopwatch) return '#06B6D4'; // Cyan
    if (activeSubTab === 'deep') return '#6366F1'; // Indigo
    if (activeSubTab === 'custom') return '#EC4899'; // Rose / Pink
    if (mode === 'short_break') return '#F59E0B'; // Amber
    if (mode === 'long_break') return '#0EA5E9'; // Sky
    return accentColor; // Emerald default
  };

  const themeHex = getThemeColor();

  const handleToggleVariant = (e: React.MouseEvent) => {
    if (!allowModelSwitch) return;
    e.stopPropagation();
    setVariant(prev => {
      if (prev === 'analog') return 'precision';
      if (prev === 'precision') return activeSubTab === 'pomodoro' ? 'mechanical' : 'analog';
      return 'analog';
    });
  };

  return (
    <div 
      id="mini-clock-model-wrapper"
      onClick={handleToggleVariant}
      title={allowModelSwitch ? `Click to switch clock style (${variant.toUpperCase()})` : undefined}
      className={`relative flex items-center justify-center flex-shrink-0 cursor-pointer select-none group transition-transform duration-200 active:scale-95`}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      {/* ================================================================= */}
      {/* 1. ANALOG CHRONO DIAL (High-Contrast Modern Mini Clock Face)      */}
      {/* ================================================================= */}
      {variant === 'analog' && (
        <svg 
          id="mini-analog-clock-face" 
          viewBox="0 0 100 100" 
          className="w-full h-full drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
        >
          <defs>
            <radialGradient id="miniDialBgGrad" cx="40%" cy="40%" r="65%">
              <stop offset="0%" stopColor="#242424" />
              <stop offset="60%" stopColor="#141414" />
              <stop offset="100%" stopColor="#0a0a0a" />
            </radialGradient>

            <linearGradient id="miniBezelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3d3d3d" />
              <stop offset="50%" stopColor="#1f1f1f" />
              <stop offset="100%" stopColor="#111111" />
            </linearGradient>

            <filter id="miniEmeraldGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="1.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer Bezel Rim */}
          <circle cx={center} cy={center} r="48" fill="url(#miniBezelGrad)" stroke="#4a4a4a" strokeWidth="1.2" />
          <circle cx={center} cy={center} r="45" fill="none" stroke="#000000" strokeWidth="1" />

          {/* Dial Face Canvas */}
          <circle cx={center} cy={center} r="44" fill="url(#miniDialBgGrad)" />

          {/* Sweeping Progress Arc Background Track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="3.5"
          />

          {/* Dynamic Active Progress Arc (Remaining/Elapsed Time) */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={themeHex}
            strokeWidth="3.5"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${center} ${center})`}
            filter="url(#miniEmeraldGlow)"
            className="transition-all duration-300"
          />

          {/* 12 Hour / 5-Minute Index Ticks */}
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30) * (Math.PI / 180);
            const isCardinal = i % 3 === 0; // 12, 3, 6, 9
            const r1 = isCardinal ? 32 : 35;
            const r2 = 39;
            const x1 = center + r1 * Math.sin(angle);
            const y1 = center - r1 * Math.cos(angle);
            const x2 = center + r2 * Math.sin(angle);
            const y2 = center - r2 * Math.cos(angle);

            return (
              <line
                key={`mini-tick-${i}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isCardinal ? '#ffffff' : 'rgba(255, 255, 255, 0.35)'}
                strokeWidth={isCardinal ? '2' : '1'}
                strokeLinecap="round"
              />
            );
          })}

          {/* Hour Numbers at Cardinal Positions (12, 3, 6, 9) */}
          <text x={center} y="22" textAnchor="middle" dominantBaseline="middle" fill="#e5e5e5" fontSize="7" fontWeight="900" fontFamily="sans-serif">12</text>
          <text x="80" y={center + 0.5} textAnchor="middle" dominantBaseline="middle" fill="#a3a3a3" fontSize="6.5" fontWeight="800" fontFamily="sans-serif">3</text>
          <text x={center} y="79" textAnchor="middle" dominantBaseline="middle" fill="#a3a3a3" fontSize="6.5" fontWeight="800" fontFamily="sans-serif">6</text>
          <text x="20" y={center + 0.5} textAnchor="middle" dominantBaseline="middle" fill="#a3a3a3" fontSize="6.5" fontWeight="800" fontFamily="sans-serif">9</text>

          {/* Sub-Dial Miniature Ring */}
          <circle cx={center} cy="36" r="5" fill="rgba(0,0,0,0.5)" stroke="rgba(255,255,255,0.15)" strokeWidth="0.6" />
          <circle cx={center} cy="36" r="1.5" fill={themeHex} />

          {/* 1. Hour Hand (Bold Tapered Dark/Silver with Lume Inset) */}
          <g transform={`rotate(${hourAngle} ${center} ${center})`}>
            <line x1={center} y1={center} x2={center} y2="28" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
            <line x1={center} y1={center} x2={center} y2="30" stroke={themeHex} strokeWidth="1.4" strokeLinecap="round" />
          </g>

          {/* 2. Minute Hand (Crisp Long Needle Hand) */}
          <g transform={`rotate(${minuteAngle} ${center} ${center})`}>
            <line x1={center} y1={center} x2={center} y2="18" stroke="#f1f5f9" strokeWidth="2" strokeLinecap="round" />
            <line x1={center} y1={center - 8} x2={center} y2="20" stroke={themeHex} strokeWidth="1" strokeLinecap="round" />
          </g>

          {/* 3. Second Hand (Sweeping High-Contrast Emerald/Red Needle with Counterweight) */}
          <g transform={`rotate(${secondAngle} ${center} ${center})`}>
            {/* Tail Counterbalance */}
            <line x1={center} y1={center} x2={center} y2={center + 9} stroke="#ef4444" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx={center} cy={center + 6} r="1.8" fill="#ef4444" />
            {/* Long Needle Tip */}
            <line x1={center} y1={center} x2={center} y2="14" stroke="#ef4444" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx={center} cy="14" r="1.2" fill="#ef4444" />
          </g>

          {/* Center Jewel / Pivot */}
          <circle cx={center} cy={center} r="3.8" fill="#171717" stroke="#404040" strokeWidth="1" />
          <circle cx={center} cy={center} r="1.8" fill={themeHex} />
        </svg>
      )}

      {/* ================================================================= */}
      {/* 2. PRECISION RADIAL GAUGE (Neon Micro-Ticks & Sweeping Orbit)     */}
      {/* ================================================================= */}
      {variant === 'precision' && (
        <svg 
          id="mini-precision-gauge-face" 
          viewBox="0 0 100 100" 
          className="w-full h-full drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
        >
          <defs>
            <radialGradient id="precBgGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#1a1a1a" />
              <stop offset="85%" stopColor="#0d0d0d" />
              <stop offset="100%" stopColor="#050505" />
            </radialGradient>
          </defs>

          {/* Bezel & Canvas */}
          <circle cx={center} cy={center} r="48" fill="#141414" stroke="#262626" strokeWidth="1.5" />
          <circle cx={center} cy={center} r="44" fill="url(#precBgGrad)" />

          {/* 60 Micro-Ticks */}
          {Array.from({ length: 30 }).map((_, i) => {
            const angle = (i * 12) * (Math.PI / 180);
            const isMajor = i % 5 === 0;
            const r1 = isMajor ? 32 : 35;
            const r2 = 39;
            const x1 = center + r1 * Math.sin(angle);
            const y1 = center - r1 * Math.cos(angle);
            const x2 = center + r2 * Math.sin(angle);
            const y2 = center - r2 * Math.cos(angle);

            return (
              <line
                key={`prec-tick-${i}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isMajor ? themeHex : 'rgba(255, 255, 255, 0.2)'}
                strokeWidth={isMajor ? '1.8' : '0.8'}
              />
            );
          })}

          {/* Progress Arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="4"
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={themeHex}
            strokeWidth="4"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${center} ${center})`}
            className="transition-all duration-300"
          />

          {/* Center Digital Monospace Remaining Indicator */}
          <circle cx={center} cy={center} r="22" fill="#09090b" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          <text 
            x={center} 
            y={center - 2} 
            textAnchor="middle" 
            dominantBaseline="middle" 
            fill="#ffffff" 
            fontSize="9" 
            fontWeight="900" 
            fontFamily="ui-monospace, monospace"
          >
            {isStopwatch 
              ? `${Math.floor(stopwatchSeconds % 60)}s`
              : `${Math.ceil(timeLeft / 60)}m`}
          </text>
          <text 
            x={center} 
            y={center + 8} 
            textAnchor="middle" 
            dominantBaseline="middle" 
            fill={themeHex} 
            fontSize="5.5" 
            fontWeight="800" 
            fontFamily="sans-serif"
            className="uppercase tracking-wider"
          >
            {isStopwatch ? 'SPLIT' : 'LEFT'}
          </text>

          {/* Sweeping Orbit Needle Head */}
          {(() => {
            const orbitAngle = (progressRatio * 360 - 90) * (Math.PI / 180);
            const ox = center + radius * Math.cos(orbitAngle);
            const oy = center + radius * Math.sin(orbitAngle);
            return (
              <circle 
                cx={ox} 
                cy={oy} 
                r="3" 
                fill="#ffffff" 
                stroke={themeHex} 
                strokeWidth="1.5" 
              />
            );
          })()}
        </svg>
      )}

      {/* ================================================================= */}
      {/* 3. MECHANICAL TOMATO MINI DIAL (Tactile Rotating Collar Dial)     */}
      {/* ================================================================= */}
      {variant === 'mechanical' && (
        <svg 
          id="mini-mechanical-tomato-face" 
          viewBox="0 0 100 100" 
          className="w-full h-full drop-shadow-[0_4px_12px_rgba(229,45,39,0.35)]"
        >
          <defs>
            <radialGradient id="miniTomatoGrad" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#ff5a5f" />
              <stop offset="50%" stopColor="#e52d27" />
              <stop offset="90%" stopColor="#b31015" />
              <stop offset="100%" stopColor="#7a0307" />
            </radialGradient>
          </defs>

          {/* Tomato Body */}
          <path 
            d="M 50 18 C 22 18, 11 42, 11 62 C 11 83, 31 90, 50 90 C 69 90, 89 83, 89 62 C 89 42, 78 18, 50 18 Z" 
            fill="url(#miniTomatoGrad)" 
            stroke="#5a0408" 
            strokeWidth="1"
          />

          {/* Leaves */}
          <path d="M 50 18 C 40 20, 31 27, 22 32 C 32 29, 43 23, 50 18 Z" fill="#228b22" />
          <path d="M 50 18 C 60 20, 69 27, 78 32 C 68 29, 57 23, 50 18 Z" fill="#228b22" />
          <path d="M 50 18 C 45 11, 39 7, 35 4 C 40 9, 46 13, 50 18 Z" fill="#1b4d1b" />
          <path d="M 50 18 C 55 11, 61 7, 65 4 C 60 9, 54 13, 50 18 Z" fill="#1b4d1b" />

          {/* Collar Band */}
          <path d="M 11 54 Q 50 63, 89 54 L 88.5 63 Q 50 72, 11.5 63 Z" fill="rgba(0, 0, 0, 0.35)" />

          {/* Top Arrow Pointer */}
          <polygon points="47,50 53,50 50,54" fill="#ffffff" stroke="#7a0307" strokeWidth="0.5" />

          {/* Rotating Numbers & Ticks */}
          {(() => {
            const ticks = [];
            const minutesRemaining = timeLeft / 60;
            for (let i = 0; i < 60; i += 5) {
              const alpha = Math.PI / 2 + ((i - minutesRemaining) / 60) * 2 * Math.PI;
              const sinAlpha = Math.sin(alpha);
              if (sinAlpha < -0.1) continue;
              const opacity = Math.pow(Math.max(0, sinAlpha), 1.2);
              const rx = 36;
              const ry = 8;
              const x = 50 + rx * Math.cos(alpha);
              const y = 55 + ry * sinAlpha;

              ticks.push(
                <g key={`mini-tomato-tick-${i}`} style={{ opacity }}>
                  <line x1={x} y1={y - 2} x2={x} y2={y + 2} stroke="#ffffff" strokeWidth="1.2" />
                  <text x={x} y={y + 6.5} textAnchor="middle" dominantBaseline="middle" fill="#ffffff" fontSize="4.5" fontWeight="900" fontFamily="ui-monospace, monospace">
                    {i}
                  </text>
                </g>
              );
            }
            return ticks;
          })()}
        </svg>
      )}

      {/* Micro Hover Hint Icon */}
      {allowModelSwitch && (
        <div className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-neutral-800/90 text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity border border-neutral-700 pointer-events-none">
          <RotateCw className="w-2.5 h-2.5" />
        </div>
      )}
    </div>
  );
};
