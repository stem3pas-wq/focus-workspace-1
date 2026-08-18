import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  Square, 
  SkipForward, 
  RotateCcw, 
  Flag, 
  Minimize2, 
  X,
  Brain, 
  Sparkles, 
  Clock, 
  Flame,
  ChevronDown,
  ChevronUp,
  RotateCw,
  Edit3,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LapEntry } from './FocusTimer';
import { CategoryOption } from '../types';
import { DEFAULT_CATEGORIES } from '../utils';

interface FullScreenFocusViewProps {
  isOpen: boolean;
  onClose: () => void;
  activeSubTab: 'pomodoro' | 'deep' | 'custom' | 'stopwatch';
  mode: 'focus' | 'short_break' | 'long_break';
  timeLeft: number;
  totalDuration: number;
  stopwatchSeconds: number;
  stopwatchHundredths: number;
  isRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onResetStopwatch?: () => void;
  onSkipTimer?: () => void;
  onEndSessionEarly?: () => void;
  onLapStopwatch?: () => void;
  laps?: LapEntry[];
  category: string;
  categories?: CategoryOption[];
  onUpdateCategory?: (newCategory: string) => void;
  activeTaskTitle?: string;
  sessionTitle?: string;
  onUpdateSessionTitle?: (newTitle: string) => void;
}

// 7-Segment Digit Render Helper for Digital Stopwatch LCD
const render7SegDigit = (
  char: string, 
  x: number, 
  y: number, 
  w: number = 20, 
  h: number = 38, 
  thickness: number = 3.5
) => {
  const digitMap: Record<string, boolean[]> = {
    '0': [true, true, true, false, true, true, true],
    '1': [false, false, true, false, false, true, false],
    '2': [true, false, true, true, true, false, true],
    '3': [true, false, true, true, false, true, true],
    '4': [false, true, true, true, false, true, false],
    '5': [true, true, false, true, false, true, true],
    '6': [true, true, false, true, true, true, true],
    '7': [true, false, true, false, false, true, false],
    '8': [true, true, true, true, true, true, true],
    '9': [true, true, true, true, false, true, true],
    '-': [false, false, false, true, false, false, false],
    ' ': [false, false, false, false, false, false, false],
  };

  const segs = digitMap[char] || digitMap[' '];
  const colorOn = '#101d0c';
  const colorOff = '#101d0c20';

  const t = thickness;
  const h2 = h / 2;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Top - A */}
      <polygon points={`${t},0 ${w-t},0 ${w-t*1.5},${t} ${t*1.5},${t}`} fill={segs[0] ? colorOn : colorOff} />
      {/* Top Left - B */}
      <polygon points={`0,${t} ${t},${t*1.5} ${t},${h2-t*0.5} 0,${h2}`} fill={segs[1] ? colorOn : colorOff} />
      {/* Top Right - C */}
      <polygon points={`${w},${t} ${w},${h2} ${w-t},${h2-t*0.5} ${w-t},${t*1.5}`} fill={segs[2] ? colorOn : colorOff} />
      {/* Middle - D */}
      <polygon points={`${t*1.5},${h2-t*0.5} ${w-t*1.5},${h2-t*0.5} ${w-t},${h2+t*0.5} ${t},${h2+t*0.5}`} fill={segs[3] ? colorOn : colorOff} />
      {/* Bottom Left - E */}
      <polygon points={`0,${h2} ${t},${h2+t*0.5} ${t},${h-t*1.5} 0,${h-t}`} fill={segs[4] ? colorOn : colorOff} />
      {/* Bottom Right - F */}
      <polygon points={`${w},${h2} ${w},${h-t} ${w-t},${h-t*1.5} ${w-t},${h2+t*0.5}`} fill={segs[5] ? colorOn : colorOff} />
      {/* Bottom - G */}
      <polygon points={`${t*1.5},${h-t} ${w-t*1.5},${h-t} ${w-t},${h} ${t},${h}`} fill={segs[6] ? colorOn : colorOff} />
    </g>
  );
};

export const FullScreenFocusView: React.FC<FullScreenFocusViewProps> = ({
  isOpen,
  onClose,
  activeSubTab,
  mode,
  timeLeft,
  totalDuration,
  stopwatchSeconds,
  stopwatchHundredths,
  isRunning,
  onToggleTimer,
  onResetTimer,
  onResetStopwatch,
  onSkipTimer,
  onEndSessionEarly,
  onLapStopwatch,
  laps = [],
  category,
  categories = DEFAULT_CATEGORIES,
  onUpdateCategory,
  activeTaskTitle,
  sessionTitle,
  onUpdateSessionTitle,
}) => {
  const [showLapsDrawer, setShowLapsDrawer] = useState(false);
  const [currentModel, setCurrentModel] = useState<'pomodoro' | 'deep' | 'custom' | 'stopwatch'>(activeSubTab);
  const [isTomatoFlipped, setIsTomatoFlipped] = useState(false);

  // Session title editing
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(sessionTitle || activeTaskTitle || `${category} Session`);

  useEffect(() => {
    setTempTitle(sessionTitle || activeTaskTitle || `${category} Session`);
  }, [sessionTitle, activeTaskTitle, category]);

  const handleSaveTitle = () => {
    const trimmed = tempTitle.trim();
    if (trimmed && onUpdateSessionTitle) {
      onUpdateSessionTitle(trimmed);
    }
    setIsEditingTitle(false);
  };

  // Sync internal model tab when activeSubTab changes
  useEffect(() => {
    setCurrentModel(activeSubTab);
  }, [activeSubTab]);

  // Esc key listener to exit full screen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Time calculations
  const isStopwatch = currentModel === 'stopwatch';
  const elapsedSeconds = isStopwatch ? stopwatchSeconds : Math.max(0, totalDuration - timeLeft);

  // Formatting digital timer text
  const formatTimeMinutes = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatLargeTimeSpent = (secs: number) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const remainingSecs = secs % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  const formatStopwatchDigital = () => {
    const hrs = Math.floor(stopwatchSeconds / 3600);
    const mins = Math.floor((stopwatchSeconds % 3600) / 60);
    const secs = stopwatchSeconds % 60;
    const hundredthsStr = stopwatchHundredths.toString().padStart(2, '0');
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${hundredthsStr}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${hundredthsStr}`;
  };

  // Angles for Analog Hands
  const watchSecondAngle = (elapsedSeconds % 60) * 6;
  const watchMinuteAngle = ((elapsedSeconds / 60) % 60) * 6 + (elapsedSeconds % 60) * 0.1;
  const watchHourAngle = ((elapsedSeconds / 3600) % 12) * 30 + ((elapsedSeconds % 3600) / 60) * 0.5;

  // Ring Progress Calculation
  const progressRatio = isStopwatch 
    ? (stopwatchSeconds % 60) / 60 
    : totalDuration > 0 ? (totalDuration - timeLeft) / totalDuration : 0;

  const ringRadius = 130;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - progressRatio * ringCircumference;

  const handleStopSession = () => {
    if (currentModel !== 'stopwatch' && (currentModel === 'deep' || currentModel === 'custom' || mode === 'focus')) {
      if (onEndSessionEarly) {
        onEndSessionEarly();
        return;
      }
    }
    if (isRunning) {
      onToggleTimer();
    }
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.25 }}
        className="fixed inset-0 z-50 bg-[#000000] text-white flex flex-col justify-between p-4 sm:p-6 pb-8 sm:pb-12 select-none overflow-y-auto font-sans min-h-screen scrollbar-thin scrollbar-thumb-neutral-800 scrollbar-track-transparent"
      >
        {/* Glowing Ambient Background Effect */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-gradient-to-tr from-rose-600/15 via-red-600/10 to-transparent rounded-full blur-[140px] animate-pulse" />
          <div className="absolute bottom-10 left-10 w-96 h-96 bg-purple-600/10 rounded-full blur-[120px]" />
          <div className="absolute top-10 right-10 w-96 h-96 bg-cyan-400/10 rounded-full blur-[120px]" />
        </div>

        {/* TOP BAR: Model Selector and Exit Fullscreen */}
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-3 w-full max-w-5xl mx-auto">
          
          {/* Model Switcher */}
          <div className="flex items-center p-1 rounded-2xl bg-neutral-900/90 border border-neutral-800 shadow-lg">
            {[
              { id: 'pomodoro', label: 'Pomodoro', icon: Flame },
              { id: 'deep', label: 'Deep Work', icon: Brain },
              { id: 'custom', label: 'Custom', icon: Sparkles },
              { id: 'stopwatch', label: 'Stopwatch', icon: Clock },
            ].map(m => {
              const Icon = m.icon;
              const isSelected = currentModel === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setCurrentModel(m.id as any)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-gradient-to-r from-red-600 to-rose-500 text-white shadow-md'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Action Bar: Exit */}
          <div className="flex items-center gap-2.5">
            <button
              id="btn-exit-fullscreen"
              onClick={onClose}
              className="p-2.5 rounded-full bg-neutral-900/90 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-700 transition-all shadow-lg flex items-center gap-2 text-xs font-bold cursor-pointer"
              title="Exit Full Screen (Esc)"
            >
              <X className="w-4 h-4 text-rose-400" />
              <span className="hidden md:inline">Exit Fullscreen</span>
            </button>
          </div>

        </div>

        {/* CENTER STAGE: RENDER SPECIFIC MODEL VISUAL */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center my-auto w-full max-w-4xl mx-auto">
          
          {/* Header Info Banner with Editable Title & Category */}
          <div className="flex flex-col items-center gap-2 mb-2 text-center z-20">
            <div className="flex items-center gap-2 flex-wrap justify-center">
              <span className="px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-widest bg-gradient-to-r from-red-600/20 to-rose-500/20 text-rose-300 border border-rose-500/30 shadow-sm">
                {currentModel === 'pomodoro' ? `${mode.replace('_', ' ')}` : currentModel.toUpperCase()}
              </span>

              {/* Category Selector */}
              <div className="relative inline-flex items-center">
                <select
                  value={category}
                  onChange={(e) => onUpdateCategory?.(e.target.value)}
                  className="bg-neutral-900/90 hover:bg-neutral-800 text-rose-300 hover:text-white border border-rose-500/30 rounded-full px-3 py-0.5 text-[11px] font-bold appearance-none cursor-pointer pr-6 focus:outline-none focus:ring-1 focus:ring-rose-500"
                >
                  {categories.map(cat => (
                    <option key={cat.id || cat.name} value={cat.name} className="bg-neutral-900 text-white">
                      {cat.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-rose-300 absolute right-2 pointer-events-none" />
              </div>
            </div>

            {/* Editable Session / Task Title */}
            <div className="flex items-center justify-center gap-2">
              {isEditingTitle ? (
                <div className="flex items-center gap-1.5 bg-neutral-900/95 border border-rose-500/80 rounded-xl px-2.5 py-1 shadow-2xl">
                  <input
                    type="text"
                    value={tempTitle}
                    onChange={(e) => setTempTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveTitle();
                      if (e.key === 'Escape') setIsEditingTitle(false);
                    }}
                    autoFocus
                    placeholder="Enter custom session title..."
                    className="bg-transparent text-xs sm:text-sm font-extrabold text-white focus:outline-none w-48 sm:w-64"
                  />
                  <button
                    onClick={handleSaveTitle}
                    className="p-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors"
                    title="Save Title"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setIsEditingTitle(false)}
                    className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
                    title="Cancel"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setTempTitle(sessionTitle || activeTaskTitle || `${category} Session`);
                    setIsEditingTitle(true);
                  }}
                  className="flex items-center gap-2 px-3.5 py-1 rounded-xl bg-neutral-900/80 hover:bg-neutral-800 border border-neutral-700/80 hover:border-rose-500/50 text-neutral-200 hover:text-white transition-all cursor-pointer shadow-sm group"
                  title="Click to edit title"
                >
                  <span className="text-xs sm:text-sm font-extrabold tracking-wide truncate max-w-xs sm:max-w-md">
                    🎯 {sessionTitle || activeTaskTitle || `${category} Focus Session`}
                  </span>
                  <Edit3 className="w-3.5 h-3.5 text-neutral-400 group-hover:text-rose-400 transition-colors opacity-80" />
                </button>
              )}
            </div>
          </div>

          {/* ========================================================= */}
          {/* MODEL 1: PHYSICAL TOMATO TIMER MODEL (image_2.png representation) */}
          {/* ========================================================= */}
          {currentModel === 'pomodoro' && (
            <div className="flex flex-col items-center justify-center my-auto">
              {/* Top Text Tooltip */}
              <div 
                onClick={() => setIsTomatoFlipped(!isTomatoFlipped)}
                className="mb-2 px-3.5 py-1 rounded-full bg-neutral-900/80 border border-neutral-800 text-neutral-400 hover:text-white text-[11px] font-mono font-bold tracking-wide cursor-pointer transition-all flex items-center gap-1.5 shadow-md"
              >
                <RotateCw className="w-3 h-3 text-red-400 animate-spin-slow" />
                <span>Click to flip between physical dial and digital clock</span>
              </div>

              {/* Tomato Timer Flip Container */}
              <div 
                id="fullscreen-tomato-timer-container"
                className="relative flex items-center justify-center w-72 h-72 sm:w-80 sm:h-80 md:w-96 md:h-96 select-none cursor-pointer [perspective:1000px]"
                onClick={() => setIsTomatoFlipped(!isTomatoFlipped)}
                title="Click to flip between physical dial and digital clock"
              >
                <div 
                  className="w-full h-full relative transition-transform duration-700"
                  style={{
                    transform: isTomatoFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                    transformStyle: 'preserve-3d'
                  }}
                >
                  {/* FRONT SIDE: Physical Tomato Timer Dial */}
                  <div 
                    className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-2"
                    style={{
                      backfaceVisibility: 'hidden'
                    }}
                  >
                    {/* Immersive High-Resolution 3D Mechanical Vector Tomato */}
                    <svg viewBox="0 0 240 240" className="w-full h-full select-none drop-shadow-[0_16px_36px_rgba(229,45,39,0.35)] dark:drop-shadow-[0_20px_45px_rgba(0,0,0,0.8)]">
                      <defs>
                        {/* Rich 3D Radial Gradient for the Tomato Red Body */}
                        <radialGradient id="fsTomatoBodyGrad" cx="35%" cy="30%" r="65%">
                          <stop offset="0%" stopColor="#ff5a5f" />
                          <stop offset="40%" stopColor="#e52d27" />
                          <stop offset="85%" stopColor="#b31015" />
                          <stop offset="100%" stopColor="#7a0307" />
                        </radialGradient>
                        
                        {/* Shadow for Leaves */}
                        <filter id="fsLeafShadow" x="-10%" y="-10%" width="120%" height="120%">
                          <feDropShadow dx="0" dy="1.5" stdDeviation="1" floodOpacity="0.25"/>
                        </filter>
                      </defs>

                      {/* BOTTOM GLOW / SHADOW */}
                      <ellipse cx="120" cy="216" rx="68" ry="8" fill="rgba(0, 0, 0, 0.4)" className="filter blur-[4px]" />

                      {/* STATIC TOMATO RED BODY (BACKDROP & SHAPE) */}
                      <path 
                        d="M 120 45 C 52 45, 26 102, 26 148 C 26 200, 75 215, 120 215 C 165 215, 214 200, 214 148 C 214 102, 188 45, 120 45 Z" 
                        fill="url(#fsTomatoBodyGrad)" 
                      />

                      {/* ORGANIC GREEN LEAVES & STEM */}
                      <g filter="url(#fsLeafShadow)">
                        {/* Front-left leaf */}
                        <path d="M 120 45 C 95 50, 74 65, 52 78 C 76 71, 102 58, 120 45 Z" fill="#228b22" stroke="#145214" strokeWidth="0.5" />
                        {/* Front-right leaf */}
                        <path d="M 120 45 C 145 50, 166 65, 188 78 C 164 71, 138 58, 120 45 Z" fill="#228b22" stroke="#145214" strokeWidth="0.5" />
                        {/* Left side leaf */}
                        <path d="M 120 45 C 90 38, 65 32, 40 38 C 65 46, 92 48, 120 45 Z" fill="#2e8b57" stroke="#145214" strokeWidth="0.5" />
                        {/* Right side leaf */}
                        <path d="M 120 45 C 150 38, 175 32, 200 38 C 175 46, 148 48, 120 45 Z" fill="#2e8b57" stroke="#145214" strokeWidth="0.5" />
                        {/* Top back leaf */}
                        <path d="M 120 45 C 110 28, 95 18, 85 10 C 98 22, 110 32, 120 45 Z" fill="#1b4d1b" />
                        <path d="M 120 45 C 130 28, 145 18, 155 10 C 142 22, 130 32, 120 45 Z" fill="#1b4d1b" />
                        
                        {/* Stem */}
                        <path d="M 120 45 Q 124 20, 136 15 Q 130 13, 119 36 Z" fill="#145214" />
                      </g>

                      {/* GLOSSY HIGHLIGHT OVERLAY */}
                      <path d="M 60 90 A 45 45 0 0 1 180 90 A 45 35 0 0 0 60 90 Z" fill="rgba(255, 255, 255, 0.12)" />
                      <ellipse cx="90" cy="80" rx="18" ry="8" fill="rgba(255, 255, 255, 0.18)" transform="rotate(-15, 90, 80)" />

                      {/* THE DIAL COLLAR BAND (Slightly darker translucent inset band) */}
                      <path 
                        d="M 26 130 Q 120 152, 214 130 L 213 150 Q 120 172, 27 150 Z" 
                        fill="rgba(0, 0, 0, 0.22)" 
                      />

                      {/* ROTATING TICK MARKS & NUMBERS INSIDE THE COLLAR BAND */}
                      {(() => {
                        const ticks = [];
                        const minutesRemaining = timeLeft / 60;
                        for (let i = 0; i < 60; i++) {
                          const isMajor = i % 5 === 0;
                          // Calculate the angle of this tick on the rotating dial
                          const alpha = Math.PI / 2 + ((i - minutesRemaining) / 60) * 2 * Math.PI;
                          const sinAlpha = Math.sin(alpha);
                          
                          // Skip rendering if it is on the back half of the tomato
                          if (sinAlpha < -0.15) continue;

                          // Natural fade out near horizons to simulate 3D cylinder sphere roll-off
                          const opacity = Math.pow(Math.max(0, sinAlpha), 1.3);
                          
                          // Compute 3D ellipse projected coordinates
                          const rx = 87; // Matches collar width inside tomato
                          const ry = 19; // Matches collar bowing depth
                          const x = 120 + rx * Math.cos(alpha);
                          const y = 131 + ry * sinAlpha;

                          if (isMajor) {
                            ticks.push(
                              <g key={`fs-tick-g-${i}`} style={{ opacity }}>
                                <line 
                                  x1={x} 
                                  y1={y - 6} 
                                  x2={x} 
                                  y2={y + 6} 
                                  stroke="#ffffff" 
                                  strokeWidth="2.5" 
                                />
                                <text
                                  x={x}
                                  y={y + 17}
                                  textAnchor="middle"
                                  dominantBaseline="middle"
                                  className="fill-white font-mono text-[10px] font-black tracking-tighter"
                                >
                                  {i}
                                </text>
                              </g>
                            );
                          } else {
                            ticks.push(
                              <line 
                                key={`fs-tick-line-${i}`}
                                x1={x} 
                                y1={y - 3} 
                                x2={x} 
                                y2={y + 3} 
                                stroke="rgba(255, 255, 255, 0.65)" 
                                strokeWidth="1.2"
                                style={{ opacity }}
                              />
                            );
                          }
                        }
                        return ticks;
                      })()}

                      {/* HORIZONTAL SEAM SHADOW LINE */}
                      <path 
                        d="M 26 130 Q 120 152, 214 130" 
                        fill="none" 
                        stroke="#500204" 
                        strokeWidth="1.5" 
                      />
                      {/* HORIZONTAL SEAM HIGHLIGHT LINE */}
                      <path 
                        d="M 26 131 Q 120 153, 214 131" 
                        fill="none" 
                        stroke="rgba(255, 255, 255, 0.12)" 
                        strokeWidth="1" 
                      />

                      {/* STATIONARY TOP ARROW INDICATOR */}
                      <polygon 
                        points="115,121 125,121 120,130" 
                        fill="#ffffff" 
                        stroke="#800a0d"
                        strokeWidth="0.5"
                        filter="drop-shadow(0px 1px 1.5px rgba(0,0,0,0.4))"
                      />
                    </svg>

                    {/* Red Digital Capsule Display Overlay on Tomato Bottom */}
                    <div className="absolute bottom-6 bg-red-600/95 dark:bg-red-700/95 backdrop-blur-md border border-red-400/40 text-white font-mono font-black text-sm sm:text-base px-4 py-1.5 rounded-full shadow-xl flex items-center gap-2 z-30 transform hover:scale-105 transition-transform">
                      <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                      <span>• {formatTimeMinutes(timeLeft)}</span>
                    </div>
                  </div>

                  {/* BACK SIDE: Elegant Digital Clock */}
                  <div 
                    className="absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-neutral-900 via-neutral-950 to-red-950/40 border border-neutral-800 rounded-full p-8 shadow-2xl"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)'
                    }}
                  >
                    <div className="flex flex-col items-center text-center">
                      <div className="absolute inset-4 rounded-full bg-red-600/5 blur-3xl" />
                      
                      <span className="text-5xl font-mono font-black tracking-tight text-white z-10">
                        {formatTimeMinutes(timeLeft)}
                      </span>
                      <span className="text-xs text-red-400 font-extrabold tracking-wider mt-3 uppercase z-10">
                        {mode === 'focus' ? 'STAY CONCENTRATED' : 'BREATHE & REST'}
                      </span>

                      <div className="mt-4 flex items-center gap-2 bg-neutral-900/80 px-3.5 py-1.5 rounded-xl border border-neutral-800 z-10">
                        <Brain className="w-4 h-4 text-red-500 animate-pulse" />
                        <span className="text-xs text-neutral-300 font-bold font-mono">
                          POMODORO: 25 MIN CAP
                        </span>
                      </div>

                      <span className="text-[10px] text-neutral-400 font-bold tracking-widest uppercase mt-6 hover:text-red-400 transition-colors z-10">
                        Click to flip
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* MODEL 2: STOPWATCH MODEL (Handheld Digital Chronograph) */}
          {/* ========================================================= */}
          {currentModel === 'stopwatch' && (
            <div className="relative flex flex-col items-center justify-center w-72 sm:w-80 h-[380px] my-auto select-none">
              <svg viewBox="0 0 340 400" className="w-full h-full drop-shadow-[0_20px_45px_rgba(0,0,0,0.85)]">
                <defs>
                  <linearGradient id="fsStopwatchBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#3d3a37" />
                    <stop offset="30%" stopColor="#22201e" />
                    <stop offset="70%" stopColor="#121110" />
                    <stop offset="100%" stopColor="#080807" />
                  </linearGradient>

                  <radialGradient id="fsStopwatchFaceGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#1e1d1b" />
                    <stop offset="75%" stopColor="#11100f" />
                    <stop offset="100%" stopColor="#080707" />
                  </radialGradient>

                  <linearGradient id="fsLcdGlassGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#c5d6ba" />
                    <stop offset="50%" stopColor="#aebd9d" />
                    <stop offset="100%" stopColor="#9cb08a" />
                  </linearGradient>

                  <linearGradient id="fsLcdGlareGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.35)" />
                    <stop offset="40%" stopColor="rgba(255,255,255,0.05)" />
                    <stop offset="100%" stopColor="rgba(255,255,255,0.0)" />
                  </linearGradient>

                  <linearGradient id="fsBtnGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#4a4744" />
                    <stop offset="50%" stopColor="#252422" />
                    <stop offset="100%" stopColor="#100f0e" />
                  </linearGradient>
                </defs>

                {/* Lanyard Cord */}
                <g id="lanyard-rope" className="pointer-events-none">
                  <path d="M 152 360 C 130 390, 110 410, 80 390 C 50 370, 40 330, 25 310 C 15 295, 30 280, 45 290 C 60 300, 75 330, 95 350 C 115 370, 140 380, 160 360 Z" fill="none" stroke="#181716" strokeWidth="8" strokeLinecap="round" />
                  <path d="M 152 360 C 130 390, 110 410, 80 390 C 50 370, 40 330, 25 310 C 15 295, 30 280, 45 290 C 60 300, 75 330, 95 350 C 115 370, 140 380, 160 360 Z" fill="none" stroke="#312f2c" strokeWidth="4" strokeDasharray="3,3" strokeLinecap="round" />
                  <rect x="156" y="348" width="28" height="12" rx="3" fill="#11100f" stroke="#3d3a37" strokeWidth="1" />
                </g>

                {/* Handheld Shell Body */}
                <path d="M 112 36 C 130 30, 210 30, 228 36 C 260 46, 288 68, 296 100 C 305 138, 305 210, 292 250 C 280 285, 250 320, 215 338 C 195 348, 145 348, 125 338 C 90 320, 60 285, 48 250 C 35 210, 35 138, 44 100 C 52 68, 80 46, 112 36 Z" fill="url(#fsStopwatchBodyGrad)" stroke="#090808" strokeWidth="3.5" className="pointer-events-none" />

                {/* Inner Faceplate */}
                <circle cx="170" cy="185" r="110" fill="url(#fsStopwatchFaceGrad)" stroke="#0a0a09" strokeWidth="3" className="pointer-events-none" />
                <circle cx="170" cy="185" r="106" fill="none" stroke="#2d2b28" strokeWidth="1.5" className="pointer-events-none" />

                {/* Push Buttons with Unobstructed Hit Targets & Tactile Press Animation */}
                {/* Top-Left: Reset Button (resets elapsedTime back to 0, clears laps, pauses timer, persists session) */}
                <motion.g
                  id="fs-stopwatch-btn-reset-top-left"
                  whileTap={{ y: 3, scale: 0.98 }}
                  transition={{ duration: 0.05 }}
                  className="cursor-pointer transition-transform duration-75 active:translate-y-1 select-none group pointer-events-auto"
                  style={{ pointerEvents: 'auto' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    (onResetStopwatch || onResetTimer)?.();
                  }}
                  title="Reset & Save Stopwatch"
                >
                  {/* Invisible Generous Bounding Box */}
                  <rect x="58" y="8" width="60" height="48" rx="8" fill="transparent" className="cursor-pointer" />
                  <path d="M 82 48 L 72 26 C 70 20, 84 14, 98 22 L 108 42 Z" fill="url(#fsBtnGrad)" stroke="#0d0d0c" strokeWidth="1.5" />
                  <rect x="74" y="22" width="26" height="6" rx="2" fill="#ef4444" transform="rotate(-22, 87, 25)" />
                </motion.g>

                {/* Top-Center: Start / Pause Toggle Button */}
                <motion.g
                  id="fs-stopwatch-btn-toggle-top-center"
                  whileTap={{ y: 3, scale: 0.98 }}
                  transition={{ duration: 0.05 }}
                  className="cursor-pointer transition-transform duration-75 active:translate-y-1 select-none group pointer-events-auto"
                  style={{ pointerEvents: 'auto' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleTimer?.();
                  }}
                  title={isRunning ? "Pause Stopwatch" : "Start Stopwatch"}
                >
                  {/* Invisible Generous Bounding Box */}
                  <rect x="136" y="2" width="68" height="40" rx="8" fill="transparent" className="cursor-pointer" />
                  <rect x="146" y="10" width="48" height="22" rx="5" fill="url(#fsBtnGrad)" stroke="#0d0d0c" strokeWidth="1.5" />
                  <rect x="152" y="8" width="36" height="5" rx="2" fill={isRunning ? "#ef4444" : "#10b981"} />
                </motion.g>

                {/* Top-Right: Lap Button */}
                <motion.g
                  id="fs-stopwatch-btn-lap-top-right"
                  whileTap={{ y: 3, scale: 0.98 }}
                  transition={{ duration: 0.05 }}
                  className="cursor-pointer transition-transform duration-75 active:translate-y-1 select-none group pointer-events-auto"
                  style={{ pointerEvents: 'auto' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onLapStopwatch?.();
                  }}
                  title="Record Lap Split"
                >
                  {/* Invisible Generous Bounding Box */}
                  <rect x="222" y="8" width="60" height="48" rx="8" fill="transparent" className="cursor-pointer" />
                  <path d="M 258 48 L 268 26 C 270 20, 256 14, 242 22 L 232 42 Z" fill="url(#fsBtnGrad)" stroke="#0d0d0c" strokeWidth="1.5" />
                  <rect x="240" y="22" width="26" height="6" rx="2" fill={isRunning ? "#f59e0b" : "#524e4a"} transform="rotate(22, 253, 25)" />
                </motion.g>

                {/* Faceplate Labels */}
                <text x="110" y="102" textAnchor="middle" className="fill-[#f5d020] font-sans text-[9px] font-black tracking-wider uppercase pointer-events-none select-none">RESET</text>
                <text x="170" y="92" textAnchor="middle" className="fill-[#f5d020] font-sans text-[9px] font-black tracking-wider uppercase pointer-events-none select-none">{isRunning ? 'PAUSE' : 'START'}</text>
                <text x="230" y="102" textAnchor="middle" className="fill-[#f5d020] font-sans text-[9px] font-black tracking-wider uppercase pointer-events-none select-none">LAP</text>
                <text x="170" y="122" textAnchor="middle" className="fill-white font-sans text-[12px] font-black tracking-widest uppercase pointer-events-none select-none">STOPWATCH</text>

                {/* LCD Screen Display */}
                <rect x="76" y="132" width="188" height="88" rx="12" fill="#181715" stroke="#f5d020" strokeWidth="2.5" />
                <rect x="80" y="136" width="180" height="80" rx="9" fill="url(#fsLcdGlassGrad)" stroke="#111110" strokeWidth="1.5" />

                <g id="lcd-screen-content">
                  <text x="92" y="150" textAnchor="start" className="fill-[#101d0c] font-mono text-[7.5px] font-black tracking-wider uppercase opacity-90">
                    {isRunning ? '▶ RUN' : '⏸ PAUSE'}
                  </text>
                  <text x="170" y="150" textAnchor="middle" className="fill-[#101d0c] font-mono text-[7.5px] font-black tracking-widest uppercase opacity-75">
                    STOPWATCH
                  </text>
                  <text x="248" y="150" textAnchor="end" className="fill-[#101d0c] font-mono text-[7.5px] font-black tracking-wider uppercase opacity-90">
                    1/100S
                  </text>

                  {(() => {
                    const mm = Math.floor((stopwatchSeconds % 3600) / 60).toString().padStart(2, '0');
                    const ss = (stopwatchSeconds % 60).toString().padStart(2, '0');
                    const hs = stopwatchHundredths.toString().padStart(2, '0');

                    return (
                      <g>
                        {render7SegDigit(mm[0], 90, 160, 20, 38, 3.5)}
                        {render7SegDigit(mm[1], 115, 160, 20, 38, 3.5)}
                        <circle cx="140" cy="171" r="2.2" fill="#101d0c" />
                        <circle cx="140" cy="187" r="2.2" fill="#101d0c" />
                        {render7SegDigit(ss[0], 148, 160, 20, 38, 3.5)}
                        {render7SegDigit(ss[1], 173, 160, 20, 38, 3.5)}
                        {render7SegDigit(hs[0], 210, 172, 13, 26, 2.4)}
                        {render7SegDigit(hs[1], 227, 172, 13, 26, 2.4)}
                      </g>
                    );
                  })()}

                  <path d="M 80 136 Q 170 160 260 136 L 260 160 Q 170 175 80 160 Z" fill="url(#fsLcdGlareGrad)" pointerEvents="none" />
                </g>

                <text x="170" y="248" textAnchor="middle" className="fill-[#f5d020] font-sans text-[13px] font-black tracking-widest uppercase">STOPWATCH</text>
                <text x="170" y="264" textAnchor="middle" className="fill-[#d4cbba] font-mono text-[9px] font-bold tracking-wider">DIGITAL TIMER</text>
              </svg>
            </div>
          )}

          {/* ========================================================= */}
          {/* MODEL 3: DEEP WORK MODEL (Precision Luxury Chronometer Watch) */}
          {/* ========================================================= */}
          {currentModel === 'deep' && (
            <div className="relative w-72 sm:w-80 h-72 sm:h-80 flex items-center justify-center my-auto select-none">
              <div className="absolute inset-0 rounded-full border-2 border-cyan-500/30 bg-neutral-950/90 shadow-[0_0_60px_rgba(0,242,254,0.2)] backdrop-blur-xl flex items-center justify-center" />

              <svg viewBox="0 0 320 320" className="w-full h-full relative z-10">
                <defs>
                  <radialGradient id="fsDeepDialGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#0b1329" />
                    <stop offset="70%" stopColor="#050811" />
                    <stop offset="100%" stopColor="#020307" />
                  </radialGradient>
                  <filter id="fsCyanLumeGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="2" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <circle cx="160" cy="160" r="145" fill="url(#fsDeepDialGrad)" stroke="#1a2e4a" strokeWidth="2.5" />

                {/* Progress Arc */}
                <circle cx="160" cy="160" r={ringRadius} fill="none" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="8" />
                <circle
                  cx="160"
                  cy="160"
                  r={ringRadius}
                  fill="none"
                  stroke="#00f2fe"
                  strokeWidth="8"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  transform="rotate(-90 160 160)"
                  filter="url(#fsCyanLumeGlow)"
                  className="transition-all duration-300"
                />

                {/* 60 Minute Scale Ticks */}
                {Array.from({ length: 60 }).map((_, i) => {
                  const angle = (i * 6) * (Math.PI / 180);
                  const isMajor = i % 5 === 0;
                  const r1 = isMajor ? 136 : 140;
                  const r2 = 146;
                  const x1 = 160 + r1 * Math.sin(angle);
                  const y1 = 160 - r1 * Math.cos(angle);
                  const x2 = 160 + r2 * Math.sin(angle);
                  const y2 = 160 - r2 * Math.cos(angle);

                  return (
                    <line key={`deep-tick-${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={isMajor ? '#00f2fe' : 'rgba(255, 255, 255, 0.2)'} strokeWidth={isMajor ? 2.5 : 1} />
                  );
                })}

                {/* Hour Numbers */}
                {[
                  { num: '12', x: 160, y: 40 },
                  { num: '3', x: 284, y: 160 },
                  { num: '6', x: 160, y: 284 },
                  { num: '9', x: 36, y: 160 },
                ].map((item) => (
                  <text key={`deep-num-${item.num}`} x={item.x} y={item.y} textAnchor="middle" dominantBaseline="middle" fill="#00f2fe" fontSize="15" fontWeight="900" filter="url(#fsCyanLumeGlow)">
                    {item.num}
                  </text>
                ))}

                {/* Date Box */}
                <g transform="translate(202, 148)">
                  <rect x="0" y="0" width="26" height="24" rx="4" fill="#030712" stroke="#00f2fe" strokeWidth="1.5" />
                  <text x="13" y="12" textAnchor="middle" dominantBaseline="central" className="fill-cyan-300 font-mono font-bold text-[12px]">
                    {new Date().getDate()}
                  </text>
                </g>

                {/* Sub-Dials */}
                <circle cx="160" cy="115" r="22" fill="#050b1a" stroke="#1f3a60" strokeWidth="1" />
                <text x="160" y="115" textAnchor="middle" dominantBaseline="middle" className="fill-cyan-400 font-mono text-[9px] font-black">DEEP</text>

                {/* Hour Hand */}
                <g transform={`rotate(${watchHourAngle} 160 160)`}>
                  <line x1="160" y1="160" x2="160" y2="90" stroke="#9d4edd" strokeWidth="5" strokeLinecap="round" filter="url(#fsCyanLumeGlow)" />
                </g>

                {/* Minute Hand */}
                <g transform={`rotate(${watchMinuteAngle} 160 160)`}>
                  <line x1="160" y1="160" x2="160" y2="62" stroke="#00f2fe" strokeWidth="3.5" strokeLinecap="round" filter="url(#fsCyanLumeGlow)" />
                </g>

                {/* Second Hand */}
                <g transform={`rotate(${watchSecondAngle} 160 160)`}>
                  <line x1="160" y1="180" x2="160" y2="50" stroke="#f43f5e" strokeWidth="1.5" />
                  <circle cx="160" cy="50" r="3" fill="#f43f5e" />
                </g>

                <circle cx="160" cy="160" r="7" fill="#000" stroke="#00f2fe" strokeWidth="2" />
                <circle cx="160" cy="160" r="3" fill="#00f2fe" />
              </svg>
            </div>
          )}

          {/* ========================================================= */}
          {/* MODEL 4: CUSTOM FOCUS MODEL (Custom Radial Glow & Chrono) */}
          {/* ========================================================= */}
          {currentModel === 'custom' && (
            <div className="relative w-72 sm:w-80 h-72 sm:h-80 flex items-center justify-center my-auto select-none">
              <div className="absolute inset-0 rounded-full border-2 border-purple-500/30 bg-neutral-950/90 shadow-[0_0_60px_rgba(157,78,221,0.2)] backdrop-blur-xl flex items-center justify-center" />

              <svg viewBox="0 0 320 320" className="w-full h-full relative z-10">
                <defs>
                  <linearGradient id="fsCustomGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#c084fc" />
                    <stop offset="50%" stopColor="#a855f7" />
                    <stop offset="100%" stopColor="#00f2fe" />
                  </linearGradient>
                </defs>

                <circle cx="160" cy="160" r="145" fill="#0c0714" stroke="#2a163d" strokeWidth="2" />

                {/* Progress Arc */}
                <circle cx="160" cy="160" r={ringRadius} fill="none" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="8" />
                <circle
                  cx="160"
                  cy="160"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#fsCustomGrad)"
                  strokeWidth="8"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  transform="rotate(-90 160 160)"
                  className="transition-all duration-300"
                />

                {/* Ticks */}
                {Array.from({ length: 60 }).map((_, i) => {
                  const angle = (i * 6) * (Math.PI / 180);
                  const isMajor = i % 5 === 0;
                  const r1 = isMajor ? 136 : 140;
                  const r2 = 146;
                  const x1 = 160 + r1 * Math.sin(angle);
                  const y1 = 160 - r1 * Math.cos(angle);
                  const x2 = 160 + r2 * Math.sin(angle);
                  const y2 = 160 - r2 * Math.cos(angle);

                  return (
                    <line key={`cust-tick-${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={isMajor ? '#c084fc' : 'rgba(255, 255, 255, 0.15)'} strokeWidth={isMajor ? 2.5 : 1} />
                  );
                })}

                {/* Hands */}
                <g transform={`rotate(${watchMinuteAngle} 160 160)`}>
                  <line x1="160" y1="160" x2="160" y2="60" stroke="#c084fc" strokeWidth="4" strokeLinecap="round" />
                </g>
                <g transform={`rotate(${watchSecondAngle} 160 160)`}>
                  <line x1="160" y1="175" x2="160" y2="48" stroke="#38bdf8" strokeWidth="1.5" />
                </g>
                <circle cx="160" cy="160" r="6" fill="#12091f" stroke="#c084fc" strokeWidth="2" />
              </svg>
            </div>
          )}

          {/* INTEGRATED LARGE TIME SPENT DISPLAY */}
          <div className="flex flex-col items-center mt-4">
            <span className="text-5xl sm:text-6xl md:text-7xl font-black font-mono tracking-tight text-white drop-shadow-[0_0_30px_rgba(239,68,68,0.45)]">
              {currentModel === 'stopwatch' ? formatStopwatchDigital() : formatLargeTimeSpent(timeLeft)}
            </span>
            <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest mt-1.5 flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isRunning ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
              {isRunning ? '•• ACTIVE FOCUS SESSION ••' : '•• PAUSED ••'}
            </span>
          </div>

          {/* LAP DRAWER FOR STOPWATCH */}
          {currentModel === 'stopwatch' && laps.length > 0 && (
            <div className="mt-2 w-full max-w-xs">
              <button
                onClick={() => setShowLapsDrawer(!showLapsDrawer)}
                className="w-full text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center justify-center gap-1 py-1"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{laps.length} Lap{laps.length > 1 ? 's' : ''} Recorded</span>
                {showLapsDrawer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showLapsDrawer && (
                <div className="max-h-24 overflow-y-auto space-y-1 mt-1 p-2 rounded-xl bg-neutral-900/90 border border-neutral-800 text-[11px] font-mono scrollbar-thin">
                  {laps.map((lap) => (
                    <div key={lap.id} className="flex items-center justify-between px-2 py-1 rounded bg-neutral-950/60 text-neutral-300">
                      <span className="text-cyan-400 font-bold">Lap {lap.id}</span>
                      <span>Split: {lap.lapTime}</span>
                      <span className="text-neutral-500">{lap.totalTime}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* MINIMAL CONTEXTUAL ACTION CONTROLS (Flat style, thin white borders) */}
        <div className="relative z-10 w-full max-w-xl mx-auto flex items-center justify-center gap-3 sm:gap-4 pt-2 pb-4">
          
          {/* PAUSE / RESUME (Dynamic, state-aware) */}
          <button
            id="btn-fullscreen-toggle"
            onClick={onToggleTimer}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold border transition-all flex items-center gap-2 shadow-lg active:scale-95 ${
              isRunning
                ? 'bg-neutral-900/90 hover:bg-neutral-800 text-amber-400 border-amber-500/40'
                : 'bg-neutral-900/90 hover:bg-neutral-800 text-emerald-400 border-emerald-500/40'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Resume</span>
              </>
            )}
          </button>

          {/* STOP (Exits full-screen) */}
          <button
            id="btn-fullscreen-stop"
            onClick={handleStopSession}
            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-neutral-900/90 hover:bg-neutral-800 text-rose-400 border border-white/20 transition-all flex items-center gap-2 shadow-lg active:scale-95"
            title="Stop & Exit Full-Screen"
          >
            <Square className="w-4 h-4 fill-current" />
            <span>Stop</span>
          </button>

          {/* CONTEXTUAL BUTTONS: Reset for Timers & Stopwatch; Lap for Stopwatch */}
          {currentModel === 'stopwatch' ? (
            <>
              <button
                id="btn-fullscreen-lap"
                onClick={onLapStopwatch}
                disabled={!isRunning}
                className="px-5 py-2.5 rounded-xl text-sm font-bold bg-neutral-900/90 hover:bg-neutral-800 disabled:opacity-30 text-cyan-400 border border-white/20 transition-all flex items-center gap-2 shadow-lg active:scale-95"
                title="Record Lap Split"
              >
                <Flag className="w-4 h-4" />
                <span>Lap</span>
              </button>

              <button
                id="btn-fullscreen-reset"
                onClick={onResetStopwatch || onResetTimer}
                className="px-5 py-2.5 rounded-xl text-sm font-bold bg-neutral-900/90 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-white/20 transition-all flex items-center gap-2 shadow-lg active:scale-95 cursor-pointer"
                title="Reset & Save Stopwatch"
              >
                <RotateCcw className="w-4 h-4 text-rose-400" />
                <span>Reset & Save</span>
              </button>
            </>
          ) : (
            <>
              <button
                id="btn-fullscreen-reset"
                onClick={onResetTimer}
                className="px-5 py-2.5 rounded-xl text-sm font-bold bg-neutral-900/90 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-white/20 transition-all flex items-center gap-2 shadow-lg active:scale-95"
                title="Reset Timer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>

              {onSkipTimer && (
                <button
                  id="btn-fullscreen-skip"
                  onClick={onSkipTimer}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold bg-neutral-900/90 hover:bg-neutral-800 text-neutral-300 hover:text-cyan-400 border border-white/20 transition-all flex items-center gap-2 shadow-lg active:scale-95"
                  title="Skip Phase"
                >
                  <SkipForward className="w-4 h-4" />
                  <span>Skip</span>
                </button>
              )}
            </>
          )}

        </div>

      </motion.div>
    </AnimatePresence>
  );
};
