import React from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  SkipForward, 
  Volume2, 
  VolumeX, 
  Briefcase, 
  BookOpen, 
  Heart, 
  Flame, 
  CheckCircle, 
  Clipboard,
  Brain,
  Coffee,
  Sparkles,
  Info,
  Clock,
  Flag,
  Plus,
  Trash2,
  X,
  Zap,
  Check,
  Maximize2,
  Square,
  Tv
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Task, FocusSession, Settings } from '../types';
import { FullScreenFocusView } from './FullScreenFocusView';
import { TimerDisplay } from './TimerDisplay';
import { useTimerContext } from '../context/TimerContext';

export interface LapEntry {
  id: number;
  lapTime: string;
  totalTime: string;
  timestampMs: number;
}

interface FocusTimerProps {
  settings: Settings;
  tasks: Task[];
  activeTaskId: string | null;
  onSessionComplete: (session: FocusSession) => void;
  onUpdateTaskPomodoro: (taskId: string, increment: boolean) => void;
  onClearActiveTask: () => void;
}

// 4 Clean MD3 Default Categories (Coding removed, Study set as default fallback)
const CATEGORIES = [
  { 
    name: 'Study', 
    icon: BookOpen, 
    activeColor: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700/80 shadow-sm shadow-amber-500/10 ring-2 ring-amber-400/40',
    inactiveColor: 'bg-neutral-100/70 hover:bg-neutral-150 text-neutral-600 dark:bg-neutral-800/60 dark:hover:bg-neutral-800 dark:text-neutral-300 border-neutral-200/80 dark:border-neutral-700/60'
  },
  { 
    name: 'Work', 
    icon: Briefcase, 
    activeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700/80 shadow-sm shadow-emerald-500/10 ring-2 ring-emerald-400/40',
    inactiveColor: 'bg-neutral-100/70 hover:bg-neutral-150 text-neutral-600 dark:bg-neutral-800/60 dark:hover:bg-neutral-800 dark:text-neutral-300 border-neutral-200/80 dark:border-neutral-700/60'
  },
  { 
    name: 'Wellness', 
    icon: Heart, 
    activeColor: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-700/80 shadow-sm shadow-rose-500/10 ring-2 ring-rose-400/40',
    inactiveColor: 'bg-neutral-100/70 hover:bg-neutral-150 text-neutral-600 dark:bg-neutral-800/60 dark:hover:bg-neutral-800 dark:text-neutral-300 border-neutral-200/80 dark:border-neutral-700/60'
  },
  { 
    name: 'General', 
    icon: Flame, 
    activeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-700/80 shadow-sm shadow-indigo-500/10 ring-2 ring-indigo-400/40',
    inactiveColor: 'bg-neutral-100/70 hover:bg-neutral-150 text-neutral-600 dark:bg-neutral-800/60 dark:hover:bg-neutral-800 dark:text-neutral-300 border-neutral-200/80 dark:border-neutral-700/60'
  },
];

export default function FocusTimer({
  settings,
  tasks,
  activeTaskId,
  onSessionComplete,
  onUpdateTaskPomodoro,
  onClearActiveTask
}: FocusTimerProps) {
  const {
    activeSubTab,
    mode,
    timeLeft,
    totalDuration,
    isRunning,
    isPaused,
    selectedCategory,
    customSessionTitle,
    sessionNotes,
    sessionsCompletedToday,
    isMuted,
    deepWorkPreset,
    customMinutes,
    stopwatchSeconds,
    stopwatchHundredths,
    laps,
    activeTask,
    isFullScreen,
    isEarlyTerminationModalOpen,
    isPiPActive,
    setActiveSubTab,
    setIsRunning,
    setSelectedCategory,
    setCustomSessionTitle,
    setSessionNotes,
    setIsMuted,
    setDeepWorkPreset,
    setCustomMinutes,
    setIsFullScreen,
    setIsEarlyTerminationModalOpen,
    toggleTimer,
    resetTimer,
    skipTimer,
    handleSubTabChange,
    handleDeepWorkPresetChange,
    handleCustomMinutesChange,
    handleSelectCategory,
    handleToggleStopwatch,
    handleResetStopwatch,
    handleLap,
    clearLaps,
    isTimerAtStart,
    isFocusSessionActive,
    handleRequestEarlyTermination,
    handleCancelEarlyTerminationAndResume,
    handleSubmitEarlyTermination,
    openDocumentPiP,
    closePiP,
    togglePiP,
    formatTime,
    formatStopwatchTime,
  } = useTimerContext();

  // SVG Radial Pastel Ring Calculations
  const radius = 120;
  const circumference = 2 * Math.PI * radius;

  const getStrokeDashoffset = () => {
    if (activeSubTab === 'stopwatch') {
      const currentSecs = stopwatchSeconds % 60;
      return circumference - (currentSecs / 60) * circumference;
    }
    const currentTotal = totalDuration || 1;
    return circumference - (timeLeft / currentTotal) * circumference;
  };

  const strokeDashoffset = getStrokeDashoffset();

  return (
    <div id="focus-timer-section" className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      
      {/* LEFT: Core Material Design 3 Focus Workspace */}
      <div className="lg:col-span-7 flex flex-col items-center bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-[32px] p-6 sm:p-8 shadow-sm transition-all">
        
        {/* Material You Rounded Pill Subtab Switcher */}
        <div className="w-full max-w-md flex p-1.5 bg-neutral-100 dark:bg-neutral-800/80 rounded-full mb-6 border border-neutral-200/60 dark:border-neutral-700/60 shadow-inner">
          {(['pomodoro', 'deep', 'custom', 'stopwatch'] as const).map(tab => {
            const isTabActive = activeSubTab === tab;
            return (
              <button
                id={`timer-subtab-${tab}`}
                key={tab}
                onClick={() => handleSubTabChange(tab)}
                className={`flex-1 py-2 px-3 text-center text-xs font-black rounded-full transition-all duration-200 capitalize select-none cursor-pointer ${
                  isTabActive
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-sm ring-1 ring-neutral-200/60 dark:ring-neutral-700/60'
                    : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
                }`}
              >
                {tab === 'deep' ? 'Deep Work' : tab}
              </button>
            );
          })}
        </div>

        {/* Nested Subtab Controls: Deep Work Presets */}
        {activeSubTab === 'deep' && (
          <div className="flex gap-2.5 mb-6">
            {([50, 90] as const).map(p => (
              <button
                id={`btn-deep-preset-${p}`}
                key={p}
                onClick={() => handleDeepWorkPresetChange(p)}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition-all active:scale-95 cursor-pointer ${
                  deepWorkPreset === p
                    ? 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800 shadow-sm'
                    : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                }`}
              >
                {p === 50 ? '⚡ 50m Sprint' : '🌊 90m Marathon'}
              </button>
            ))}
          </div>
        )}

        {/* Nested Subtab Controls: Custom minutes config */}
        {activeSubTab === 'custom' && (
          <div className="flex items-center gap-2 mb-6">
            <button
              id="btn-custom-minus-5"
              onClick={() => handleCustomMinutesChange(customMinutes - 5)}
              className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 font-black text-sm flex items-center justify-center hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
            >
              -
            </button>
            <span className="text-xs font-black px-4 py-1.5 rounded-full bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200 border border-rose-200 dark:border-rose-800">
              {customMinutes} Minutes Target
            </span>
            <button
              id="btn-custom-plus-5"
              onClick={() => handleCustomMinutesChange(customMinutes + 5)}
              className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 font-black text-sm flex items-center justify-center hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
            >
              +
            </button>
          </div>
        )}

        {/* Nested Subtab Controls: Pomodoro Phase Switcher (When not running) */}
        {activeSubTab === 'pomodoro' && (
          <div className="flex gap-2 mb-6">
            <button
              id="btn-phase-focus"
              onClick={() => resetTimer()}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                mode === 'focus'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                  : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              Focus ({settings.focusDuration}m)
            </button>
            <button
              id="btn-phase-short-break"
              onClick={() => {
                if (isRunning) return;
                useTimerContext().setMode('short_break');
                useTimerContext().setTimeLeft(settings.shortBreak * 60);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                mode === 'short_break'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                  : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              Short Break ({settings.shortBreak}m)
            </button>
            <button
              id="btn-phase-long-break"
              onClick={() => {
                if (isRunning) return;
                useTimerContext().setMode('long_break');
                useTimerContext().setTimeLeft(settings.longBreak * 60);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                mode === 'long_break'
                  ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-300 dark:border-sky-800'
                  : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              Long Break ({settings.longBreak}m)
            </button>
          </div>
        )}

        {/* 3D Realistic Chronograph / Digital Display */}
        <div className="relative my-2 flex items-center justify-center">
          <TimerDisplay
            activeSubTab={activeSubTab}
            mode={mode}
            timeLeft={timeLeft}
            totalDuration={totalDuration}
            stopwatchSeconds={stopwatchSeconds}
            stopwatchHundredths={stopwatchHundredths}
            isRunning={isRunning}
            onToggleStopwatch={handleToggleStopwatch}
            onResetStopwatch={handleResetStopwatch}
            onLapStopwatch={handleLap}
            laps={laps}
            category={selectedCategory}
          />
        </div>

        {/* Material You Tactile Pill Timer Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-6 mb-4 w-full max-w-md">
          
          {/* 1. Reset / Save Pill Button */}
          {activeSubTab === 'stopwatch' ? (
            <button
              id="btn-timer-stopwatch-reset"
              onClick={handleResetStopwatch}
              disabled={stopwatchSeconds === 0 && stopwatchHundredths === 0}
              className="px-5 py-3 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-bold text-xs flex items-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed border border-neutral-200 dark:border-neutral-700 shadow-sm active:scale-95 cursor-pointer"
              title="Reset & Save Session to Logs"
            >
              <RotateCcw className="w-4 h-4 text-rose-500" />
              <span>Reset & Save</span>
            </button>
          ) : (
            <button
              id="btn-timer-reset"
              onClick={resetTimer}
              disabled={isTimerAtStart()}
              className="px-5 py-3 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-bold text-xs flex items-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed border border-neutral-200 dark:border-neutral-700 shadow-sm active:scale-95 cursor-pointer"
              title="Reset Timer"
            >
              <RotateCcw className="w-4 h-4 text-neutral-500" />
              <span>Reset</span>
            </button>
          )}

          {/* 2. Main Tactile Toggle Pill Button (Start / Pause / Resume) */}
          <button
            id="btn-timer-toggle"
            onClick={activeSubTab === 'stopwatch' ? handleToggleStopwatch : toggleTimer}
            className={`px-8 py-3.5 rounded-full text-white font-black text-sm flex items-center gap-2.5 shadow-md transition-all active:scale-95 cursor-pointer ${
              isRunning
                ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/25'
                : activeSubTab === 'stopwatch'
                  ? 'bg-cyan-600 hover:bg-cyan-700 shadow-cyan-600/25'
                  : activeSubTab === 'deep'
                    ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/25'
                    : activeSubTab === 'custom'
                      ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/25'
                      : mode === 'focus'
                        ? 'bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] shadow-emerald-600/25'
                        : 'bg-sky-600 hover:bg-sky-700 shadow-sky-600/25'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-5 h-5 fill-white" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-white ml-0.5" />
                <span>
                  {activeSubTab === 'stopwatch'
                    ? (stopwatchSeconds > 0 || stopwatchHundredths > 0 ? 'Resume' : 'Start')
                    : (isTimerAtStart() ? 'Start Focus' : 'Resume')}
                </span>
              </>
            )}
          </button>

          {/* 3. Lap / Skip Pill Button */}
          {activeSubTab === 'stopwatch' ? (
            <button
              id="btn-timer-lap"
              onClick={handleLap}
              disabled={!isRunning}
              className="px-5 py-3 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-bold text-xs flex items-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed border border-neutral-200 dark:border-neutral-700 shadow-sm active:scale-95 cursor-pointer"
              title="Record Lap Split"
            >
              <Flag className="w-4 h-4 text-amber-500" />
              <span>Lap</span>
            </button>
          ) : (
            <button
              id="btn-timer-skip"
              onClick={skipTimer}
              disabled={!isRunning && isTimerAtStart()}
              className="px-5 py-3 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-bold text-xs flex items-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed border border-neutral-200 dark:border-neutral-700 shadow-sm active:scale-95 cursor-pointer"
              title="Skip Phase"
            >
              <SkipForward className="w-4 h-4 text-neutral-500" />
              <span>Skip</span>
            </button>
          )}

          {/* Picture-in-Picture Pop-out Floating Window Button */}
          <button
            id="btn-timer-pip-popout"
            onClick={togglePiP}
            title={isPiPActive ? 'Mini Floating Player Active' : 'Pop out Picture-in-Picture Mini-Player'}
            className={`p-3 rounded-full border shadow-sm active:scale-95 transition-all cursor-pointer ${
              isPiPActive 
                ? 'bg-[var(--accent-bg-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]' 
                : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
            }`}
          >
            <Tv className="w-4 h-4" />
          </button>

          {/* Fullscreen Focus View Button */}
          <button
            id="btn-timer-fullscreen"
            onClick={() => setIsFullScreen(true)}
            title="Open Fullscreen Focus Mode"
            className="p-3 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* 4. Prominent Early Termination Pill Button (Visible during active focus timer) */}
        {isFocusSessionActive() && (
          <button
            id="btn-end-session-early"
            onClick={handleRequestEarlyTermination}
            className="mt-2 mb-4 px-6 py-2.5 rounded-full text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900 transition-all flex items-center gap-2 shadow-sm active:scale-95 cursor-pointer animate-in fade-in duration-200"
            title="End focus session early and log reason"
          >
            <Square className="w-3.5 h-3.5 fill-current text-rose-600 dark:text-rose-400" />
            <span>End Session Early</span>
          </button>
        )}

        {/* Recorded Stopwatch Laps Drawer */}
        {activeSubTab === 'stopwatch' && laps.length > 0 && (
          <div className="w-full max-w-sm bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 mt-2 mb-4 shadow-sm animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-neutral-200 dark:border-neutral-700/60">
              <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-amber-500" /> Recorded Laps ({laps.length})
              </span>
              <button 
                onClick={clearLaps} 
                className="text-[11px] text-neutral-400 hover:text-rose-500 transition-colors font-medium cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div className="max-h-32 overflow-y-auto pr-1 space-y-1.5 scrollbar-thin">
              {laps.map((lap) => (
                <div 
                  key={lap.id} 
                  className="flex items-center justify-between text-xs font-mono py-1.5 px-3 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                >
                  <span className="text-neutral-500 font-sans font-bold">Lap {lap.id}</span>
                  <span className="text-neutral-700 dark:text-neutral-300 font-semibold">+{lap.lapTime}</span>
                  <span className="text-amber-600 dark:text-amber-400 font-bold">{lap.totalTime}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ambient Sound Minimal Pill Footer */}
        {settings.ambientSound !== 'none' && (
          <div className="flex items-center justify-between w-full max-w-sm px-4 py-2.5 rounded-full bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800 mt-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button 
                id="btn-ambient-mute-toggle"
                onClick={() => setIsMuted(!isMuted)} 
                className="text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                title={isMuted ? 'Unmute Ambient Sound' : 'Mute Ambient Sound'}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />}
              </button>
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300 truncate capitalize">
                Ambient: {isMuted ? 'Muted' : settings.ambientSound}
              </span>
            </div>
            {isRunning && !isMuted && (
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-primary)] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent-primary)]" />
              </span>
            )}
          </div>
        )}

      </div>

      {/* RIGHT: Minimalist Material Design 3 Category & Task Controls */}
      <div className="lg:col-span-5 flex flex-col gap-5">
        
        {/* Card 1: Focus Session Title & Category Presets */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-[28px] p-6 shadow-sm flex flex-col gap-4">
          
          {/* Editable Session Title with Dynamic Sync */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-neutral-600 dark:text-neutral-300 mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Brain className="w-4 h-4 text-[var(--accent-primary)]" /> Focus Session Title
              </span>
              <span className="text-[10px] text-neutral-400 font-normal normal-case">Auto-synced</span>
            </label>
            <input
              id="input-focus-session-title"
              type="text"
              value={customSessionTitle}
              onChange={(e) => setCustomSessionTitle(e.target.value)}
              placeholder="e.g., Study Focus Session"
              className="w-full px-4 py-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-800 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] transition-all placeholder:text-neutral-400"
            />
          </div>

          {/* Category Preset Library (4 Clean Categories) */}
          <div>
            <h3 className="font-sans font-black text-xs uppercase tracking-wider text-neutral-600 dark:text-neutral-300 mb-2.5 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-500" /> Category Preset
            </h3>
            
            <div className="grid grid-cols-2 gap-2.5">
              {(settings.categories && settings.categories.length > 0 ? settings.categories : CATEGORIES.map(c => ({ id: c.name, name: c.name, color: '#059669' }))).map(cat => {
                const isSelected = selectedCategory === cat.name;
                return (
                  <button
                    id={`btn-cat-${cat.name}`}
                    key={cat.id || cat.name}
                    onClick={() => handleSelectCategory(cat.name)}
                    disabled={mode !== 'focus'}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-xs font-bold border transition-all active:scale-95 cursor-pointer ${
                      isSelected 
                        ? 'bg-[var(--accent-bg-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)] ring-2 ring-[var(--accent-ring)] shadow-xs'
                        : 'bg-neutral-100/70 hover:bg-neutral-150 text-neutral-600 dark:bg-neutral-800/60 dark:hover:bg-neutral-800 dark:text-neutral-300 border-neutral-200/80 dark:border-neutral-700/60'
                    } ${mode !== 'focus' ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {'color' in cat && (
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                    )}
                    <span className="truncate">{cat.name}</span>
                  </button>
                );
              })}
            </div>

            {mode !== 'focus' && (
              <p className="text-[11px] text-neutral-400 flex items-center gap-1 mt-2.5">
                <Info className="w-3.5 h-3.5" /> Category locked during break cycles.
              </p>
            )}
          </div>
        </div>

        {/* Card 2: Linked Task Pill Card */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-[28px] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-sans font-black text-xs uppercase tracking-wider text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5">
              <Clipboard className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Linked Focus Task
            </h3>
            {activeTask && (
              <button 
                id="btn-clear-active-task"
                onClick={onClearActiveTask}
                className="text-[11px] font-bold text-rose-500 hover:text-rose-600 transition-colors cursor-pointer"
              >
                Unlink
              </button>
            )}
          </div>

          <AnimatePresence mode="wait">
            {activeTask ? (
              <motion.div
                key={activeTask.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-black text-neutral-800 dark:text-neutral-100 leading-snug">
                      {activeTask.title}
                    </h4>
                    {activeTask.description && (
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-2">
                        {activeTask.description}
                      </p>
                    )}
                  </div>
                  <span className={`text-[10px] uppercase tracking-wider font-black px-2 py-0.5 rounded-full ${
                    activeTask.priority === 'high' 
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300' 
                      : activeTask.priority === 'medium'
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                        : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-300'
                  }`}>
                    {activeTask.priority}
                  </span>
                </div>

                <div className="mt-3 pt-3 border-t border-neutral-200/60 dark:border-neutral-700/60 flex items-center justify-between text-xs text-neutral-500">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold">Est:</span>
                    <div className="flex gap-1">
                      {Array.from({ length: activeTask.estimatedPomodoros }).map((_, i) => (
                        <div 
                          key={i} 
                          className={`w-2 h-2 rounded-full ${
                            i < activeTask.completedPomodoros 
                              ? 'bg-[var(--accent-primary)]' 
                              : 'bg-neutral-300 dark:bg-neutral-600'
                          }`} 
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 ml-1">
                      {activeTask.completedPomodoros}/{activeTask.estimatedPomodoros}
                    </span>
                  </div>

                  <button
                    id={`btn-increment-pomo-${activeTask.id}`}
                    onClick={() => onUpdateTaskPomodoro(activeTask.id, true)}
                    className="text-[11px] font-black text-[var(--accent-primary)] hover:opacity-80 bg-[var(--accent-bg-subtle)] px-2.5 py-1 rounded-full cursor-pointer transition-colors border border-[var(--accent-border)]"
                  >
                    +1 Done
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="text-center py-5 px-4 bg-neutral-50/60 dark:bg-neutral-800/30 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl flex flex-col items-center justify-center">
                <Clipboard className="w-6 h-6 text-neutral-300 dark:text-neutral-600 mb-1.5" />
                <p className="text-xs font-bold text-neutral-600 dark:text-neutral-400">No active task linked</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">Select a task from Tasks tab to track Pomodoros.</p>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Card 3: Daily Focus Target Progress */}
        <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800/80 flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-[var(--accent-primary)]" />
            <span className="font-bold text-neutral-800 dark:text-neutral-100">
              {sessionsCompletedToday} / {settings.dailyTarget} Sessions Today
            </span>
          </div>

          <div className="w-24 bg-neutral-200 dark:bg-neutral-700 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-[var(--accent-primary)] h-full rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(100, (sessionsCompletedToday / settings.dailyTarget) * 100)}%` }}
            />
          </div>
        </div>

      </div>

      {/* Full-Screen Immersive Focus Mode View */}
      <FullScreenFocusView
        isOpen={isFullScreen}
        onClose={() => setIsFullScreen(false)}
        activeSubTab={activeSubTab}
        mode={mode}
        timeLeft={timeLeft}
        totalDuration={totalDuration}
        stopwatchSeconds={stopwatchSeconds}
        stopwatchHundredths={stopwatchHundredths}
        isRunning={isRunning}
        onToggleTimer={activeSubTab === 'stopwatch' ? handleToggleStopwatch : toggleTimer}
        onResetTimer={resetTimer}
        onResetStopwatch={handleResetStopwatch}
        onSkipTimer={activeSubTab !== 'stopwatch' ? skipTimer : undefined}
        onEndSessionEarly={handleRequestEarlyTermination}
        onLapStopwatch={activeSubTab === 'stopwatch' ? handleLap : undefined}
        laps={laps}
        category={selectedCategory}
        onUpdateCategory={handleSelectCategory}
        activeTaskTitle={activeTask?.title}
        sessionTitle={customSessionTitle || activeTask?.title || `${selectedCategory} Focus Session`}
        onUpdateSessionTitle={setCustomSessionTitle}
      />

    </div>
  );
}
