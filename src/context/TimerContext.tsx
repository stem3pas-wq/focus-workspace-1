import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Task, FocusSession, Settings, CategoryOption } from '../types';
import { audioSynth, DEFAULT_CATEGORIES } from '../utils';
import { LapEntry } from '../components/FocusTimer';
import { GlobalMiniPlayer } from '../components/GlobalMiniPlayer';

export type TimerSubTab = 'pomodoro' | 'deep' | 'custom' | 'stopwatch';
export type TimerMode = 'focus' | 'short_break' | 'long_break';

interface TimerContextType {
  // Global Settings & Categories
  settings: Settings;
  categories: CategoryOption[];

  // Mode & Subtab
  activeSubTab: TimerSubTab;
  mode: TimerMode;
  timeLeft: number;
  totalDuration: number;
  isRunning: boolean;
  isPaused: boolean;
  
  // Customization & Metadata
  selectedCategory: string;
  customSessionTitle: string;
  sessionNotes: string;
  sessionsCompletedToday: number;
  consecutiveSessions: number;
  isMuted: boolean;
  deepWorkPreset: 50 | 90;
  customMinutes: number;
  
  // Stopwatch
  stopwatchSeconds: number;
  stopwatchHundredths: number;
  laps: LapEntry[];
  
  // Active Task
  activeTask: Task | null;
  
  // Fullscreen & Modals
  isFullScreen: boolean;
  isEarlyTerminationModalOpen: boolean;
  
  // PiP & Floating Mini-Player
  isPiPActive: boolean;
  isPiPAvailable: boolean;
  isFloatingMiniPlayerVisible: boolean;
  
  // Actions
  setActiveSubTab: (tab: TimerSubTab) => void;
  setMode: (mode: TimerMode) => void;
  setTimeLeft: React.Dispatch<React.SetStateAction<number>>;
  setIsRunning: (running: boolean) => void;
  setSelectedCategory: (cat: string) => void;
  setCustomSessionTitle: (title: string) => void;
  setSessionNotes: (notes: string) => void;
  setIsMuted: (muted: boolean) => void;
  setDeepWorkPreset: (preset: 50 | 90) => void;
  setCustomMinutes: (mins: number) => void;
  setIsFullScreen: (full: boolean) => void;
  setIsEarlyTerminationModalOpen: (open: boolean) => void;
  setIsFloatingMiniPlayerVisible: (visible: boolean) => void;
  
  // Timer Action Handlers
  toggleTimer: () => Promise<void>;
  resetTimer: () => void;
  skipTimer: () => void;
  handleSubTabChange: (newTab: TimerSubTab) => void;
  handleDeepWorkPresetChange: (preset: 50 | 90) => void;
  handleCustomMinutesChange: (mins: number) => void;
  handleSelectCategory: (categoryName: string) => void;
  handleToggleStopwatch: () => Promise<void>;
  handleResetStopwatch: () => void;
  handleSaveStopwatchSession: () => void;
  handleLap: () => void;
  clearLaps: () => void;
  isTimerAtStart: () => boolean;
  isFocusSessionActive: () => boolean;
  handleRequestEarlyTermination: () => boolean;
  handleCancelEarlyTerminationAndResume: () => void;
  handleSubmitEarlyTermination: (reason: string, details?: string) => void;
  
  // PiP Handlers
  openDocumentPiP: () => Promise<void>;
  closePiP: () => void;
  togglePiP: () => void;
  openWatchModeFromMiniPlayer: () => void;
  
  // Formatters
  formatTime: (seconds: number) => string;
  formatStopwatchTime: (totalSeconds: number) => string;
  getActiveModeChipLabel: () => string;
}

const TimerContext = createContext<TimerContextType | null>(null);

export function useTimerContext() {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error('useTimerContext must be used within a TimerProvider');
  }
  return context;
}

interface TimerProviderProps {
  children: ReactNode;
  settings: Settings;
  tasks: Task[];
  activeTaskId: string | null;
  activeTab: string;
  onNavigateToTab: (tab: 'timer' | 'tasks' | 'schedule' | 'reports' | 'history' | 'journal' | 'settings') => void;
  onSessionComplete: (session: FocusSession) => void;
  onUpdateTaskPomodoro: (taskId: string, increment: boolean) => void;
  onClearActiveTask: () => void;
}

export function TimerProvider({
  children,
  settings,
  tasks,
  activeTaskId,
  activeTab,
  onNavigateToTab,
  onSessionComplete,
  onUpdateTaskPomodoro,
  onClearActiveTask,
}: TimerProviderProps) {
  const activeTask = tasks.find(t => t.id === activeTaskId) || null;

  // Timer mode & subtab
  const [activeSubTab, setActiveSubTab] = useState<TimerSubTab>('pomodoro');
  const [mode, setMode] = useState<TimerMode>('focus');
  const [timeLeft, setTimeLeft] = useState(settings.focusDuration * 60);
  const [isRunning, setIsRunning] = useState(false);

  const categoriesList = (settings.categories && settings.categories.length > 0) 
    ? settings.categories 
    : DEFAULT_CATEGORIES;

  // Category & dynamic session title
  const [selectedCategory, setSelectedCategory] = useState(() => {
    return categoriesList[0]?.name || 'Study';
  });
  const [customSessionTitle, setCustomSessionTitle] = useState(() => `${categoriesList[0]?.name || 'Study'} Focus Session`);
  const [sessionNotes, setSessionNotes] = useState('');
  const [sessionsCompletedToday, setSessionsCompletedToday] = useState(0);
  const [consecutiveSessions, setConsecutiveSessions] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  // Sync selectedCategory if categories change or the selected category was deleted in Settings
  useEffect(() => {
    const currentList = (settings.categories && settings.categories.length > 0)
      ? settings.categories
      : DEFAULT_CATEGORIES;
    const exists = currentList.some(c => c.name.toLowerCase() === selectedCategory.toLowerCase());
    if (!exists && currentList.length > 0) {
      const fallbackName = currentList[0].name;
      setSelectedCategory(fallbackName);
      setCustomSessionTitle(`${fallbackName} Focus Session`);
    }
  }, [settings.categories, selectedCategory]);

  // Deep Work & Custom states
  const [deepWorkPreset, setDeepWorkPreset] = useState<50 | 90>(50);
  const [customMinutes, setCustomMinutes] = useState<number>(45);

  // Stopwatch states
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0);
  const [stopwatchHundredths, setStopwatchHundredths] = useState<number>(0);
  const [laps, setLaps] = useState<LapEntry[]>([]);

  // Modals & Fullscreen
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isEarlyTerminationModalOpen, setIsEarlyTerminationModalOpen] = useState(false);

  // Picture-in-Picture & Floating Mini Player States
  const [isPiPActive, setIsPiPActive] = useState(false);
  const [pipWindow, setPipWindow] = useState<Window | null>(null);
  const [isFloatingMiniPlayerVisible, setIsFloatingMiniPlayerVisible] = useState(true);
  const isPiPAvailable = typeof window !== 'undefined' && ('documentPictureInPicture' in window || typeof window.open === 'function');

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const startTimeRef = useRef<string | null>(null);
  const targetEndTimestampRef = useRef<number | null>(null);
  const stopwatchBaseTimestampRef = useRef<number | null>(null);
  const pipWindowRef = useRef<Window | null>(null);

  // Initialize background Web Worker to avoid browser background throttling
  useEffect(() => {
    try {
      const workerCode = `
        let timer = null;
        self.onmessage = function(e) {
          if (e.data === 'start_stopwatch') {
            if (timer) clearInterval(timer);
            timer = setInterval(() => self.postMessage('tick'), 25);
          } else if (e.data === 'start_countdown') {
            if (timer) clearInterval(timer);
            timer = setInterval(() => self.postMessage('tick'), 250);
          } else if (e.data === 'stop') {
            if (timer) clearInterval(timer);
            timer = null;
          }
        };
      `;
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      const worker = new Worker(URL.createObjectURL(blob));
      workerRef.current = worker;

      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch (e) {
      console.warn('Web Worker initialization skipped, falling back to interval/wall-clock', e);
    }
  }, []);

  // Load today's completed session count
  useEffect(() => {
    try {
      const savedSessions = localStorage.getItem('focus_sessions');
      if (savedSessions) {
        const parsed: FocusSession[] = JSON.parse(savedSessions);
        const todayStr = new Date().toDateString();
        const count = parsed.filter(s => s.completed && new Date(s.startTime).toDateString() === todayStr).length;
        setSessionsCompletedToday(count);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Update timeLeft if settings durations change when timer is idle
  useEffect(() => {
    if (!isRunning && activeSubTab === 'pomodoro') {
      if (mode === 'focus') setTimeLeft(settings.focusDuration * 60);
      else if (mode === 'short_break') setTimeLeft(settings.shortBreak * 60);
      else setTimeLeft(settings.longBreak * 60);
    }
  }, [settings.focusDuration, settings.shortBreak, settings.longBreak, activeSubTab]);

  // Sync category & title when active task changes
  useEffect(() => {
    if (activeTask) {
      const titleLower = activeTask.title.toLowerCase();
      if (titleLower.includes('study') || titleLower.includes('read') || titleLower.includes('learn') || titleLower.includes('exam') || titleLower.includes('book')) {
        setSelectedCategory('Study');
        setCustomSessionTitle(activeTask.title);
      } else if (titleLower.includes('exercise') || titleLower.includes('workout') || titleLower.includes('stretch') || titleLower.includes('health') || titleLower.includes('meditat')) {
        setSelectedCategory('Wellness');
        setCustomSessionTitle(activeTask.title);
      } else if (titleLower.includes('work') || titleLower.includes('code') || titleLower.includes('project') || titleLower.includes('task')) {
        setSelectedCategory('Work');
        setCustomSessionTitle(activeTask.title);
      } else {
        setSelectedCategory('General');
        setCustomSessionTitle(activeTask.title);
      }
    }
  }, [activeTaskId]);

  // Ambient sound playback on state change
  useEffect(() => {
    if (isRunning && settings.ambientSound !== 'none' && !isMuted) {
      audioSynth.playAmbient(settings.ambientSound, settings.ambientVolume);
    } else {
      audioSynth.stopAmbient();
    }

    return () => {
      audioSynth.stopAmbient();
    };
  }, [isRunning, mode, settings.ambientSound, isMuted, settings.ambientVolume, activeSubTab]);

  // Global Page Title sync with timer status
  useEffect(() => {
    if (isRunning) {
      if (activeSubTab === 'stopwatch') {
        document.title = `(${formatStopwatchTime(stopwatchSeconds)}) ⏱️ Stopwatch | FocusFlow`;
      } else {
        const mins = Math.floor(timeLeft / 60);
        const secs = timeLeft % 60;
        const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        const modeLabel = mode === 'focus' ? 'Focus' : 'Break';
        document.title = `(${timeStr}) ${modeLabel} | FocusFlow`;
      }
    } else {
      document.title = 'FocusFlow • Material Productivity Suite';
    }
  }, [isRunning, timeLeft, stopwatchSeconds, activeSubTab, mode]);

  // Total Duration helper
  const totalDurationByMode = () => {
    if (mode === 'focus') return settings.focusDuration * 60;
    if (mode === 'short_break') return settings.shortBreak * 60;
    return settings.longBreak * 60;
  };

  const getCurrentTotalDuration = () => {
    if (activeSubTab === 'pomodoro') return totalDurationByMode();
    if (activeSubTab === 'deep') return deepWorkPreset * 60;
    if (activeSubTab === 'custom') return customMinutes * 60;
    return 3600;
  };

  const totalDuration = getCurrentTotalDuration();
  const isPaused = !isRunning && (activeSubTab === 'stopwatch' ? (stopwatchSeconds > 0 || stopwatchHundredths > 0) : timeLeft < totalDuration);

  const resetTimerByMode = (targetMode: TimerMode) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRunning(false);
    setMode(targetMode);
    
    if (targetMode === 'focus') {
      setTimeLeft(settings.focusDuration * 60);
    } else if (targetMode === 'short_break') {
      setTimeLeft(settings.shortBreak * 60);
    } else {
      setTimeLeft(settings.longBreak * 60);
    }
    startTimeRef.current = null;
  };

  // Synchronize wall-clock timestamps whenever timer starts or resumes
  useEffect(() => {
    if (isRunning) {
      if (!startTimeRef.current) {
        startTimeRef.current = new Date().toISOString();
      }

      if (activeSubTab === 'stopwatch') {
        stopwatchBaseTimestampRef.current = Date.now() - (stopwatchSeconds * 1000 + stopwatchHundredths * 10);
        if (workerRef.current) {
          workerRef.current.postMessage('start_stopwatch');
        }
      } else {
        targetEndTimestampRef.current = Date.now() + timeLeft * 1000;
        if (workerRef.current) {
          workerRef.current.postMessage('start_countdown');
        }
      }
    } else {
      targetEndTimestampRef.current = null;
      stopwatchBaseTimestampRef.current = null;
      if (workerRef.current) {
        workerRef.current.postMessage('stop');
      }
    }
  }, [isRunning, activeSubTab]);

  // Centralized Global Timer Ticker (combines Worker ticks with interval fallback and wall-clock accuracy)
  useEffect(() => {
    const handleTick = () => {
      if (!isRunning) return;

      if (activeSubTab === 'stopwatch') {
        const base = stopwatchBaseTimestampRef.current || Date.now();
        const elapsedMs = Math.max(0, Date.now() - base);
        setStopwatchSeconds(Math.floor(elapsedMs / 1000));
        setStopwatchHundredths(Math.floor((elapsedMs % 1000) / 10));
      } else {
        if (!targetEndTimestampRef.current) return;
        const diffMs = targetEndTimestampRef.current - Date.now();
        const remainingSecs = Math.max(0, Math.ceil(diffMs / 1000));

        if (remainingSecs <= 0) {
          setTimeLeft(0);
          targetEndTimestampRef.current = null;
          handleTimerExpiration();
        } else {
          setTimeLeft(remainingSecs);
        }
      }
    };

    // Attach worker listener if available
    const worker = workerRef.current;
    if (worker) {
      worker.onmessage = () => handleTick();
    }

    // Interval fallback in main thread
    if (isRunning) {
      timerRef.current = setInterval(handleTick, activeSubTab === 'stopwatch' ? 25 : 500);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, activeSubTab, mode, settings.focusDuration, settings.shortBreak, settings.longBreak, settings.longBreakInterval, settings.autoStartBreaks, settings.autoStartFocus, selectedCategory, customSessionTitle, sessionNotes, activeTask, deepWorkPreset, customMinutes]);

  // Session Completion / Expiration Handler
  const handleTimerExpiration = () => {
    setIsRunning(false);
    audioSynth.playAlarm(settings.alarmSound || 'chime', settings.alarmVolume ?? 0.8);

    const end = new Date().toISOString();

    if (activeSubTab === 'pomodoro') {
      if (mode === 'focus') {
        const start = startTimeRef.current || new Date(Date.now() - settings.focusDuration * 60 * 1000).toISOString();

        const newSession: FocusSession = {
          id: `sess-${Date.now()}`,
          startTime: start,
          endTime: end,
          durationMinutes: settings.focusDuration,
          targetMinutes: settings.focusDuration,
          timerType: 'pomodoro',
          category: selectedCategory,
          taskId: activeTask?.id || undefined,
          taskTitle: activeTask?.title || undefined,
          completed: true,
          status: 'completed',
          notes: sessionNotes.trim() || undefined,
        };

        onSessionComplete(newSession);
        setSessionsCompletedToday(prev => prev + 1);
        
        if (activeTask) {
          onUpdateTaskPomodoro(activeTask.id, true);
        }

        const nextConsecutive = consecutiveSessions + 1;
        setConsecutiveSessions(nextConsecutive);

        setSessionNotes('');
        startTimeRef.current = null;

        const isLongBreakTime = nextConsecutive % settings.longBreakInterval === 0;
        const nextMode = isLongBreakTime ? 'long_break' : 'short_break';
        
        setMode(nextMode);
        setTimeLeft(nextMode === 'long_break' ? settings.longBreak * 60 : settings.shortBreak * 60);

        if (settings.autoStartBreaks) {
          setTimeout(() => setIsRunning(true), 1000);
        }
      } else {
        setMode('focus');
        setTimeLeft(settings.focusDuration * 60);
        startTimeRef.current = null;

        if (settings.autoStartFocus) {
          setTimeout(() => setIsRunning(true), 1000);
        }
      }
    } else if (activeSubTab === 'deep') {
      const start = startTimeRef.current || new Date(Date.now() - deepWorkPreset * 60 * 1000).toISOString();
      const newSession: FocusSession = {
        id: `sess-${Date.now()}`,
        startTime: start,
        endTime: end,
        durationMinutes: deepWorkPreset,
        targetMinutes: deepWorkPreset,
        timerType: 'deep',
        category: selectedCategory,
        taskId: activeTask?.id || undefined,
        taskTitle: activeTask?.title || undefined,
        completed: true,
        status: 'completed',
        notes: sessionNotes.trim() || undefined,
      };

      onSessionComplete(newSession);
      setSessionsCompletedToday(prev => prev + 1);
      
      if (activeTask) {
        onUpdateTaskPomodoro(activeTask.id, true);
      }

      setSessionNotes('');
      startTimeRef.current = null;
      setTimeLeft(deepWorkPreset * 60);
    } else if (activeSubTab === 'custom') {
      const start = startTimeRef.current || new Date(Date.now() - customMinutes * 60 * 1000).toISOString();
      const newSession: FocusSession = {
        id: `sess-${Date.now()}`,
        startTime: start,
        endTime: end,
        durationMinutes: customMinutes,
        targetMinutes: customMinutes,
        timerType: 'custom',
        category: selectedCategory,
        taskId: activeTask?.id || undefined,
        taskTitle: activeTask?.title || undefined,
        completed: true,
        status: 'completed',
        notes: sessionNotes.trim() || undefined,
      };

      onSessionComplete(newSession);
      setSessionsCompletedToday(prev => prev + 1);
      
      if (activeTask) {
        onUpdateTaskPomodoro(activeTask.id, true);
      }

      setSessionNotes('');
      startTimeRef.current = null;
      setTimeLeft(customMinutes * 60);
    }
  };

  const toggleTimer = async () => {
    if (!isRunning) {
      setIsRunning(true);
      if (settings.watchModeAutoOpenOnStart) {
        setIsFullScreen(true);
      }
    } else {
      setIsRunning(false);
    }
  };

  const isTimerAtStart = () => {
    if (activeSubTab === 'pomodoro') {
      return timeLeft === totalDurationByMode();
    }
    if (activeSubTab === 'deep') {
      return timeLeft === deepWorkPreset * 60;
    }
    if (activeSubTab === 'custom') {
      return timeLeft === customMinutes * 60;
    }
    return stopwatchSeconds === 0;
  };

  const isFocusSessionActive = () => {
    if (activeSubTab === 'stopwatch') return false;
    if (activeSubTab === 'pomodoro') {
      return mode === 'focus' && (!isTimerAtStart() || isRunning || startTimeRef.current !== null);
    }
    if (activeSubTab === 'deep' || activeSubTab === 'custom') {
      return !isTimerAtStart() || isRunning || startTimeRef.current !== null;
    }
    return false;
  };

  const handleRequestEarlyTermination = () => {
    if (isFocusSessionActive()) {
      if (isRunning) {
        setIsRunning(false);
      }
      if (settings.earlyTerminationPromptEnabled === false) {
        handleSubmitEarlyTermination('Stopped manually');
        return true;
      }
      setIsEarlyTerminationModalOpen(true);
      return true;
    }
    return false;
  };

  const handleCancelEarlyTerminationAndResume = () => {
    setIsEarlyTerminationModalOpen(false);
    setIsRunning(true);
  };

  const handleSubmitEarlyTermination = (reason: string, details?: string) => {
    setIsEarlyTerminationModalOpen(false);

    const currentTotal = getCurrentTotalDuration();
    const elapsedSecs = Math.max(1, currentTotal - timeLeft);
    const elapsedMins = Math.max(1, Math.round(elapsedSecs / 60));
    const end = new Date().toISOString();
    const start = startTimeRef.current || new Date(Date.now() - elapsedSecs * 1000).toISOString();

    const formattedNotes = details 
      ? `[Interrupted: ${reason}] ${details}` 
      : `[Interrupted: ${reason}]`;

    const timerTypeVal: 'pomodoro' | 'deep' | 'custom' = activeSubTab === 'pomodoro' ? 'pomodoro' : (activeSubTab === 'deep' ? 'deep' : 'custom');
    const targetMins = Math.max(1, Math.round(currentTotal / 60));

    const newSession: FocusSession = {
      id: `sess-${Date.now()}`,
      startTime: start,
      endTime: end,
      durationMinutes: elapsedMins,
      targetMinutes: targetMins,
      timerType: timerTypeVal,
      category: selectedCategory,
      taskId: activeTask?.id || undefined,
      taskTitle: activeTask?.title || undefined,
      completed: false,
      status: 'interrupted',
      interruptionReason: reason,
      notes: formattedNotes,
    };

    onSessionComplete(newSession);

    startTimeRef.current = null;
    setIsRunning(false);

    if (activeSubTab === 'pomodoro') {
      resetTimerByMode('focus');
    } else if (activeSubTab === 'deep') {
      setTimeLeft(deepWorkPreset * 60);
    } else if (activeSubTab === 'custom') {
      setTimeLeft(customMinutes * 60);
    }

    setIsFullScreen(false);
  };

  const skipTimer = () => {
    if (isFocusSessionActive()) {
      handleRequestEarlyTermination();
      return;
    }

    if (activeSubTab === 'pomodoro' && (mode === 'short_break' || mode === 'long_break')) {
      resetTimerByMode('focus');
      return;
    }
  };

  const resetTimer = () => {
    if (activeSubTab === 'stopwatch') {
      handleResetStopwatch();
      return;
    }

    if (isFocusSessionActive()) {
      handleRequestEarlyTermination();
      return;
    }

    if (activeSubTab === 'pomodoro') {
      resetTimerByMode(mode);
    } else if (activeSubTab === 'deep') {
      setTimeLeft(deepWorkPreset * 60);
      setIsRunning(false);
    } else if (activeSubTab === 'custom') {
      setTimeLeft(customMinutes * 60);
      setIsRunning(false);
    }
    startTimeRef.current = null;
  };

  const handleSubTabChange = (newTab: TimerSubTab) => {
    if (isRunning) {
      if (!confirm('A focus timer is currently running. Switch modes and pause the session?')) {
        return;
      }
    }
    
    setIsRunning(false);
    if (timerRef.current) clearInterval(timerRef.current);
    startTimeRef.current = null;
    setActiveSubTab(newTab);

    if (newTab === 'pomodoro') {
      if (mode === 'focus') {
        setTimeLeft(settings.focusDuration * 60);
      } else if (mode === 'short_break') {
        setTimeLeft(settings.shortBreak * 60);
      } else {
        setTimeLeft(settings.longBreak * 60);
      }
    } else if (newTab === 'deep') {
      setTimeLeft(deepWorkPreset * 60);
    } else if (newTab === 'custom') {
      setTimeLeft(customMinutes * 60);
    } else if (newTab === 'stopwatch') {
      setStopwatchSeconds(0);
      setStopwatchHundredths(0);
    }
  };

  const handleDeepWorkPresetChange = (preset: 50 | 90) => {
    if (isRunning) {
      if (!confirm('An active Deep Work session is running. Reset to the new duration?')) {
        return;
      }
    }
    setDeepWorkPreset(preset);
    setTimeLeft(preset * 60);
    setIsRunning(false);
    startTimeRef.current = null;
  };

  const handleCustomMinutesChange = (newMins: number) => {
    const mins = Math.max(1, Math.min(180, newMins));
    setCustomMinutes(mins);
    if (!isRunning) {
      setTimeLeft(mins * 60);
    }
  };

  const handleSelectCategory = (categoryName: string) => {
    if (mode !== 'focus') return;
    setSelectedCategory(categoryName);
    setCustomSessionTitle(`${categoryName} Focus Session`);
  };

  // Stopwatch Handlers
  const handleToggleStopwatch = async () => {
    if (isRunning) {
      setIsRunning(false);
    } else {
      if (!startTimeRef.current) {
        startTimeRef.current = new Date().toISOString();
      }
      setIsRunning(true);
    }
  };

  const handleSaveStopwatchSession = () => {
    if (stopwatchSeconds > 0 || stopwatchHundredths > 0) {
      const end = new Date().toISOString();
      const start = startTimeRef.current || new Date(Date.now() - stopwatchSeconds * 1000).toISOString();
      const mins = Math.max(1, Math.round(stopwatchSeconds / 60));

      const newSession: FocusSession = {
        id: `sess-${Date.now()}`,
        startTime: start,
        endTime: end,
        durationMinutes: mins,
        targetMinutes: mins,
        timerType: 'stopwatch',
        category: selectedCategory,
        taskId: activeTask?.id || undefined,
        taskTitle: activeTask?.title || undefined,
        completed: true,
        status: 'completed',
        notes: sessionNotes.trim() || (laps.length > 0 ? `Stopwatch focus with ${laps.length} recorded lap(s).` : undefined),
      };

      onSessionComplete(newSession);
      setSessionsCompletedToday(prev => prev + 1);
      
      if (activeTask) {
        onUpdateTaskPomodoro(activeTask.id, true);
      }
      setSessionNotes('');
    }
  };

  const handleResetStopwatch = () => {
    if (stopwatchSeconds > 0 || stopwatchHundredths > 0) {
      handleSaveStopwatchSession();
    }
    setStopwatchSeconds(0);
    setStopwatchHundredths(0);
    setLaps([]);
    setIsRunning(false);
    startTimeRef.current = null;
  };

  const handleLap = () => {
    if (!isRunning) return;
    const currentTotalMs = stopwatchSeconds * 1000 + stopwatchHundredths * 10;
    const lastTotalMs = laps.length > 0 ? laps[0].timestampMs : 0;
    const splitMs = Math.max(0, currentTotalMs - lastTotalMs);

    const splitSecs = Math.floor(splitMs / 1000);
    const splitHundredths = Math.floor((splitMs % 1000) / 10);

    const formattedTotal = `${formatStopwatchTime(stopwatchSeconds)}.${stopwatchHundredths.toString().padStart(2, '0')}`;
    const formattedLap = `${formatStopwatchTime(splitSecs)}.${splitHundredths.toString().padStart(2, '0')}`;

    const newLap: LapEntry = {
      id: laps.length + 1,
      lapTime: formattedLap,
      totalTime: formattedTotal,
      timestampMs: currentTotalMs,
    };

    setLaps(prev => [newLap, ...prev]);
  };

  const clearLaps = () => setLaps([]);

  // Formatters
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatStopwatchTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getActiveModeChipLabel = () => {
    if (activeSubTab === 'pomodoro') {
      if (mode === 'focus') return `Focus • ${settings.focusDuration}m`;
      if (mode === 'short_break') return `Short Break • ${settings.shortBreak}m`;
      return `Long Break • ${settings.longBreak}m`;
    }
    if (activeSubTab === 'deep') return `Deep Work • ${deepWorkPreset}m`;
    if (activeSubTab === 'custom') return `Custom • ${customMinutes}m`;
    return 'Precision Stopwatch';
  };

  // =========================================================================
  // PICTURE-IN-PICTURE (PiP) & FLOATING MINI-PLAYER SYSTEM
  // =========================================================================

  // =========================================================================
  // DOCUMENT PICTURE-IN-PICTURE & FLOATING WINDOW MANAGEMENT
  // =========================================================================
  const copyStylesToWindow = (targetDoc: Document) => {
    try {
      // 1. Copy linked and inline stylesheets and fonts
      Array.from(document.querySelectorAll('link[rel="stylesheet"], style')).forEach(node => {
        targetDoc.head.appendChild(node.cloneNode(true));
      });

      // 2. Mirror root theme classes, CSS variables, and attributes
      targetDoc.documentElement.className = document.documentElement.className;
      targetDoc.documentElement.style.cssText = document.documentElement.style.cssText;
      targetDoc.documentElement.setAttribute('data-theme', document.documentElement.getAttribute('data-theme') || 'emerald');
      targetDoc.body.className = `${document.body.className} bg-neutral-900 text-white overflow-hidden p-0 m-0 select-none`;
      
      // Ensure dark theme background
      targetDoc.body.style.backgroundColor = '#121212';
      targetDoc.body.style.margin = '0';
      targetDoc.body.style.padding = '0';
      targetDoc.body.style.height = '100vh';
      targetDoc.body.style.width = '100vw';
      targetDoc.body.style.display = 'flex';
      targetDoc.body.style.alignItems = 'center';
      targetDoc.body.style.justifyContent = 'center';
    } catch (e) {
      console.error('Error copying styles to PiP window:', e);
    }
  };

  const openDocumentPiP = async () => {
    // If already open and not closed, focus it
    if (isPiPActive && pipWindowRef.current && !pipWindowRef.current.closed) {
      try {
        pipWindowRef.current.focus();
      } catch (e) {
        console.error(e);
      }
      return;
    }

    try {
      // 1. Primary: Official Document Picture-in-Picture API
      // Creates an OS-level always-on-top floating window that stays open when parent minimizes
      if (typeof window !== 'undefined' && 'documentPictureInPicture' in window) {
        const docPiP = (window as any).documentPictureInPicture;
        const win = await docPiP.requestWindow({
          width: 360,
          height: 220,
          disallowReturnToOpener: false,
        });

        copyStylesToWindow(win.document);
        win.document.title = 'FocusFlow • Floating Mini Player';

        pipWindowRef.current = win;
        setPipWindow(win);
        setIsPiPActive(true);

        // Explicitly listen ONLY to user closing the PiP window directly
        win.addEventListener('pagehide', () => {
          pipWindowRef.current = null;
          setPipWindow(null);
          setIsPiPActive(false);
        }, { once: true });

        return;
      }
    } catch (e) {
      console.warn('Document Picture-in-Picture API request not permitted or unsupported, trying fallback:', e);
    }

    // 2. Fallback: Standalone popup window
    try {
      const win = window.open(
        '',
        'FocusFlow_MiniPlayer',
        'width=360,height=220,menubar=no,toolbar=no,location=no,status=no,resizable=yes,alwaysRaised=yes'
      );
      if (win) {
        copyStylesToWindow(win.document);
        win.document.title = 'FocusFlow • Floating Mini Player';
        pipWindowRef.current = win;
        setPipWindow(win);
        setIsPiPActive(true);

        win.addEventListener('pagehide', () => {
          pipWindowRef.current = null;
          setPipWindow(null);
          setIsPiPActive(false);
        }, { once: true });
      }
    } catch (err) {
      console.error('Window.open PiP fallback blocked:', err);
    }
  };

  const closePiP = () => {
    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      try {
        pipWindowRef.current.close();
      } catch (e) {
        console.error(e);
      }
    }
    pipWindowRef.current = null;
    setPipWindow(null);
    setIsPiPActive(false);
  };

  const togglePiP = () => {
    if (isPiPActive) {
      closePiP();
    } else {
      openDocumentPiP();
    }
  };

  // Sync PiP document class/styles whenever theme or dark mode changes in main app
  useEffect(() => {
    if (pipWindow && !pipWindow.closed) {
      try {
        pipWindow.document.documentElement.className = document.documentElement.className;
        pipWindow.document.documentElement.style.cssText = document.documentElement.style.cssText;
        pipWindow.document.documentElement.setAttribute('data-theme', document.documentElement.getAttribute('data-theme') || 'emerald');
      } catch (e) {
        console.error(e);
      }
    }
  }, [pipWindow, settings.theme]);

  // BroadcastChannel for cross-window / background synchronization
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        channel = new BroadcastChannel('focusflow_sync_channel');
        
        channel.onmessage = (event) => {
          const { type } = event.data || {};
          if (type === 'TOGGLE_TIMER') {
            toggleTimer();
          } else if (type === 'RESET_TIMER') {
            resetTimer();
          } else if (type === 'SKIP_TIMER') {
            skipTimer();
          } else if (type === 'REQUEST_STATE') {
            channel?.postMessage({
              type: 'STATE_UPDATE',
              isRunning,
              timeLeft,
              mode,
              activeSubTab,
              selectedCategory,
              taskTitle: activeTask?.title || customSessionTitle,
            });
          }
        };
      }
    } catch (e) {
      console.error('BroadcastChannel initialization error:', e);
    }

    return () => {
      if (channel) {
        channel.close();
      }
    };
  }, [isRunning, timeLeft, mode, activeSubTab, selectedCategory, activeTask, customSessionTitle]);

  // Broadcast state changes whenever timer state updates
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const channel = new BroadcastChannel('focusflow_sync_channel');
        channel.postMessage({
          type: 'STATE_UPDATE',
          isRunning,
          timeLeft,
          mode,
          activeSubTab,
          selectedCategory,
          taskTitle: activeTask?.title || customSessionTitle,
        });
        channel.close();
      }
    } catch (e) {
      // Ignore broadcast errors
    }
  }, [isRunning, timeLeft, mode, activeSubTab, selectedCategory, activeTask, customSessionTitle]);

  const openWatchModeFromMiniPlayer = () => {
    try {
      if (typeof window !== 'undefined') {
        if (window.opener && !window.opener.closed) {
          window.opener.focus();
        } else {
          window.focus();
        }
      }
    } catch (e) {
      console.error('Focusing opener error:', e);
    }

    onNavigateToTab('timer');
    setIsFullScreen(true);
    closePiP();
  };

  const value: TimerContextType = {
    settings,
    categories: categoriesList,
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
    consecutiveSessions,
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
    isPiPAvailable,
    isFloatingMiniPlayerVisible,
    setActiveSubTab,
    setMode,
    setTimeLeft,
    setIsRunning,
    setSelectedCategory,
    setCustomSessionTitle,
    setSessionNotes,
    setIsMuted,
    setDeepWorkPreset,
    setCustomMinutes,
    setIsFullScreen,
    setIsEarlyTerminationModalOpen,
    setIsFloatingMiniPlayerVisible,
    toggleTimer,
    resetTimer,
    skipTimer,
    handleSubTabChange,
    handleDeepWorkPresetChange,
    handleCustomMinutesChange,
    handleSelectCategory,
    handleToggleStopwatch,
    handleResetStopwatch,
    handleSaveStopwatchSession,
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
    openWatchModeFromMiniPlayer,
    formatTime,
    formatStopwatchTime,
    getActiveModeChipLabel,
  };

  return (
    <TimerContext.Provider value={value}>
      {children}

      {/* REACT PORTAL INTO THE DOCUMENT PICTURE-IN-PICTURE / POPUP WINDOW */}
      {pipWindow && pipWindow.document && pipWindow.document.body && createPortal(
        <div className="w-full h-full min-h-[220px] flex items-center justify-center bg-neutral-900 text-white font-sans antialiased p-3 select-none">
          <GlobalMiniPlayer 
            isPiPMode={true}
            onReturnToApp={() => {
              window.focus();
              onNavigateToTab('timer');
            }}
            onExpandToWatchMode={openWatchModeFromMiniPlayer}
            onClosePiP={closePiP}
          />
        </div>,
        pipWindow.document.body
      )}
    </TimerContext.Provider>
  );
}
