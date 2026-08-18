import React from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  SkipForward, 
  Flag, 
  ExternalLink, 
  Maximize2,
  X, 
  BookOpen,
  Briefcase,
  Heart,
  Flame,
  Tv,
  Clock
} from 'lucide-react';
import { useTimerContext } from '../context/TimerContext';
import { MiniClockModel } from './MiniClockModel';

interface GlobalMiniPlayerProps {
  isPiPMode?: boolean;
  onReturnToApp?: () => void;
  onExpandToWatchMode?: () => void;
  onClosePiP?: () => void;
  onDismissFloating?: () => void;
}

export function GlobalMiniPlayer({
  isPiPMode = false,
  onReturnToApp,
  onExpandToWatchMode,
  onClosePiP,
  onDismissFloating
}: GlobalMiniPlayerProps) {
  const {
    activeSubTab,
    mode,
    timeLeft,
    totalDuration,
    isRunning,
    selectedCategory,
    customSessionTitle,
    activeTask,
    stopwatchSeconds,
    stopwatchHundredths,
    laps,
    toggleTimer,
    resetTimer,
    skipTimer,
    handleToggleStopwatch,
    handleResetStopwatch,
    handleLap,
    formatTime,
    formatStopwatchTime,
    openDocumentPiP,
    openWatchModeFromMiniPlayer,
    isTimerAtStart,
  } = useTimerContext();

  const handleExpandWatch = () => {
    if (onExpandToWatchMode) {
      onExpandToWatchMode();
    } else if (openWatchModeFromMiniPlayer) {
      openWatchModeFromMiniPlayer();
    }
  };

  const isStopwatch = activeSubTab === 'stopwatch';

  const getCategoryIcon = () => {
    switch (selectedCategory) {
      case 'Study': return <BookOpen className="w-3.5 h-3.5 text-amber-400" />;
      case 'Work': return <Briefcase className="w-3.5 h-3.5 text-emerald-400" />;
      case 'Wellness': return <Heart className="w-3.5 h-3.5 text-rose-400" />;
      default: return <Flame className="w-3.5 h-3.5 text-indigo-400" />;
    }
  };

  // Header pill badge label
  const getHeaderBadge = () => {
    if (isStopwatch) return 'STOPWATCH';
    const mins = Math.round((totalDuration || 1500) / 60);
    if (activeSubTab === 'deep') return `DEEP • ${mins}M`;
    if (activeSubTab === 'custom') return `CUSTOM • ${mins}M`;
    if (mode === 'focus') return `FOCUS • ${mins}M`;
    if (mode === 'short_break') return `SHORT BREAK • ${mins}M`;
    return `LONG BREAK • ${mins}M`;
  };

  const getBadgeColorClasses = () => {
    if (isStopwatch) return 'text-cyan-400 border-cyan-500/30 bg-cyan-950/60';
    if (activeSubTab === 'deep') return 'text-indigo-300 border-indigo-500/30 bg-indigo-950/60';
    if (activeSubTab === 'custom') return 'text-pink-300 border-pink-500/30 bg-pink-950/60';
    if (mode === 'focus') return 'text-emerald-400 border-emerald-500/40 bg-emerald-950/60';
    if (mode === 'short_break') return 'text-amber-300 border-amber-500/40 bg-amber-950/60';
    return 'text-sky-300 border-sky-500/40 bg-sky-950/60';
  };

  const getStateLabel = () => {
    if (isRunning) {
      if (mode === 'short_break' || mode === 'long_break') return 'Resting';
      return 'Focusing';
    }
    if (isTimerAtStart()) return 'Ready';
    return 'Paused';
  };

  const getStateBadgeClass = () => {
    if (isRunning) {
      if (mode === 'short_break' || mode === 'long_break') {
        return 'bg-sky-950/80 text-sky-300 border-sky-500/40';
      }
      return 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40';
    }
    if (isTimerAtStart()) {
      return 'bg-neutral-800 text-neutral-300 border-neutral-700';
    }
    return 'bg-amber-950/80 text-amber-300 border-amber-500/40';
  };

  const handleMainToggle = () => {
    if (isStopwatch) {
      handleToggleStopwatch();
    } else {
      toggleTimer();
    }
  };

  const handleMainReset = () => {
    if (isStopwatch) {
      handleResetStopwatch();
    } else {
      resetTimer();
    }
  };

  const handleMainSkip = () => {
    if (isStopwatch) {
      handleLap();
    } else {
      skipTimer();
    }
  };

  return (
    <div 
      id={isPiPMode ? 'pip-mini-player-container' : 'floating-mini-player-card'}
      className={`relative w-full rounded-2xl select-none transition-all shadow-2xl ${
        isPiPMode 
          ? 'bg-[#121212] border border-neutral-800 p-3.5 text-white w-full' 
          : 'bg-[#141414]/98 backdrop-blur-xl border border-neutral-800/90 p-3.5 text-white max-w-sm'
      }`}
    >
      {/* 1. Header Tag & Top Window Controls */}
      <div id="mini-player-header-row" className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="p-1 rounded-md bg-neutral-800 border border-neutral-700/60 flex items-center justify-center shadow-inner">
            {getCategoryIcon()}
          </span>
          <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${getBadgeColorClasses()} shadow-sm`}>
            {getHeaderBadge()}
          </span>
          {isRunning && (
            <span className="relative flex h-2 w-2 ml-0.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          )}
        </div>

        {/* Top-Right Window Controls */}
        <div id="mini-player-window-controls" className="flex items-center gap-1">
          {/* Direct Expand into Full-Screen Immersive Watch Mode */}
          <button
            id={isPiPMode ? 'btn-pip-expand-watch' : 'btn-floating-expand-watch'}
            onClick={handleExpandWatch}
            title="Expand into Full-Screen Watch Mode"
            className="p-1.5 rounded-lg bg-neutral-850 hover:bg-neutral-800 border border-neutral-750/70 text-neutral-300 hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          {onReturnToApp && !isPiPMode && (
            <button
              id="btn-pip-return-app"
              onClick={onReturnToApp}
              title="Return to Main Timer"
              className="p-1.5 rounded-lg bg-neutral-850 hover:bg-neutral-800 border border-neutral-750/70 text-neutral-400 hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}

          {!isPiPMode && (
            <button
              id="btn-floating-popout-pip"
              onClick={() => openDocumentPiP()}
              title="Pop out to floating PiP window"
              className="p-1.5 rounded-lg bg-neutral-850 hover:bg-neutral-800 border border-neutral-750/70 text-neutral-400 hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <Tv className="w-3.5 h-3.5" />
            </button>
          )}

          {onDismissFloating && (
            <button
              id="btn-floating-dismiss"
              onClick={onDismissFloating}
              title="Dismiss Mini Player"
              className="p-1.5 rounded-lg bg-neutral-850 hover:bg-neutral-800 border border-neutral-750/70 text-neutral-400 hover:text-rose-400 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {isPiPMode && onClosePiP && (
            <button
              id="btn-pip-close"
              onClick={onClosePiP}
              title="Close Mini-Player Window"
              className="p-1.5 rounded-lg bg-neutral-850 hover:bg-neutral-800 border border-neutral-750/70 text-neutral-400 hover:text-rose-400 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Bold Session Header Title */}
      <div id="mini-player-session-title" className="mb-2.5 px-0.5">
        <h4 className="text-xs font-bold text-neutral-100 truncate tracking-tight">
          {activeTask ? activeTask.title : (customSessionTitle || `${selectedCategory} Focus Session`)}
        </h4>
      </div>

      {/* 3. Inner Card: Mini Clock Model + High-Contrast Digits & State */}
      <div 
        id="mini-player-inner-card" 
        className="flex items-center justify-between gap-3.5 bg-[#1a1a1c] rounded-xl p-2.5 border border-neutral-750/80 mb-3 shadow-inner"
      >
        {/* Dynamic Mini Clock / Timer Model (Replaces basic 0% circle) */}
        <MiniClockModel
          activeSubTab={activeSubTab}
          mode={mode}
          timeLeft={timeLeft}
          totalDuration={totalDuration}
          stopwatchSeconds={stopwatchSeconds}
          stopwatchHundredths={stopwatchHundredths}
          isRunning={isRunning}
          accentColor="#10B981"
          size={64}
          allowModelSwitch={true}
        />

        {/* Time Digits & High-Contrast Status Indicators */}
        <div id="mini-player-digits-column" className="flex flex-col justify-center flex-grow min-w-0 pr-1">
          {isStopwatch ? (
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-2xl font-black tracking-tight text-white drop-shadow-sm">
                {formatStopwatchTime(stopwatchSeconds)}
              </span>
              <span className="font-mono text-xs font-bold text-cyan-400">
                .{stopwatchHundredths.toString().padStart(2, '0')}
              </span>
            </div>
          ) : (
            <span className="font-mono text-2xl sm:text-[28px] font-black tracking-tight text-white drop-shadow-sm leading-none py-0.5">
              {formatTime(timeLeft)}
            </span>
          )}

          {/* State Badge & Details */}
          <div className="flex items-center gap-1.5 mt-1.5">
            <span className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-md border ${getStateBadgeClass()}`}>
              {getStateLabel()}
            </span>
            <span className="text-[10px] font-medium text-neutral-400 truncate">
              {isStopwatch 
                ? (laps.length > 0 ? `${laps.length} Laps` : 'Chronograph')
                : (mode === 'focus' ? 'Session Active' : 'Break Time')}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Action Bar: Three Uniform Control Buttons at the Bottom */}
      <div id="mini-player-action-bar" className="grid grid-cols-3 gap-2">
        {/* Left: Reset Button (Subtle dark pill with refresh icon) */}
        <button
          id={isPiPMode ? 'pip-btn-reset' : 'floating-btn-reset'}
          onClick={handleMainReset}
          className="py-2 px-2 rounded-xl bg-neutral-800 hover:bg-neutral-750 active:bg-neutral-700 border border-neutral-700/70 text-neutral-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer"
          title={isStopwatch ? 'Reset & Save Stopwatch' : 'Reset Timer'}
        >
          <RotateCcw className="w-3.5 h-3.5 text-neutral-400" />
          <span className="truncate">Reset</span>
        </button>

        {/* Center: Primary Resume / Start / Pause Button */}
        <button
          id={isPiPMode ? 'pip-btn-toggle' : 'floating-btn-toggle'}
          onClick={handleMainToggle}
          className={`py-2 px-2.5 rounded-xl text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer ${
            isRunning
              ? 'bg-amber-600 hover:bg-amber-500 border border-amber-400/40 shadow-amber-950/40'
              : 'bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] border border-white/20 shadow-sm'
          }`}
          title={isRunning ? 'Pause Timer' : 'Resume Timer'}
        >
          {isRunning ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-white" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
              <span>Resume</span>
            </>
          )}
        </button>

        {/* Right: Skip / Lap Button (Subtle dark pill with forward/flag icon) */}
        {isStopwatch ? (
          <button
            id={isPiPMode ? 'pip-btn-lap' : 'floating-btn-lap'}
            onClick={handleLap}
            disabled={!isRunning}
            className="py-2 px-2 rounded-xl bg-neutral-800 hover:bg-neutral-750 active:bg-neutral-700 border border-neutral-700/70 text-neutral-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm active:scale-95 cursor-pointer"
            title="Record Lap Split"
          >
            <Flag className="w-3.5 h-3.5 text-amber-400" />
            <span className="truncate">Lap</span>
          </button>
        ) : (
          <button
            id={isPiPMode ? 'pip-btn-skip' : 'floating-btn-skip'}
            onClick={handleMainSkip}
            className="py-2 px-2 rounded-xl bg-neutral-800 hover:bg-neutral-750 active:bg-neutral-700 border border-neutral-700/70 text-neutral-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer"
            title="Skip or Complete Session"
          >
            <SkipForward className="w-3.5 h-3.5 text-neutral-400" />
            <span className="truncate">Skip</span>
          </button>
        )}
      </div>
    </div>
  );
}

