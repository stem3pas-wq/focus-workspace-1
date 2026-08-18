import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  History, 
  CheckSquare, 
  Calendar, 
  BarChart3, 
  Settings as SettingsIcon, 
  Sun, 
  Moon, 
  Database, 
  Sparkles,
  Flame,
  Menu,
  X,
  Info,
  User as UserIcon,
  CheckCircle2,
  BookOpen,
  Maximize2,
  Tv,
  LogOut,
  LogIn
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Task, FocusSession, ScheduleEvent, Settings, JournalEntry } from './types';
import { 
  getSettings, 
  saveSettings, 
  getTasks, 
  saveTasks, 
  getSessions, 
  saveSessions, 
  getSchedule, 
  saveSchedule,
  getJournalEntries,
  saveJournalEntries,
  seedDemoData 
} from './utils';
import { initAuth, logoutAuth } from './lib/googleAuth';
import { 
  subscribeToUserJournals, 
  createJournalInFirestore, 
  updateJournalInFirestore, 
  deleteJournalFromFirestore 
} from './services/firestoreJournalService';
import { applyTheme } from './lib/theme';
import { TimerProvider, useTimerContext } from './context/TimerContext';
import { GlobalMiniPlayer } from './components/GlobalMiniPlayer';
import { EarlyTerminationModal } from './components/EarlyTerminationModal';
import { AuthModal } from './components/AuthModal';

// Import tab components
import FocusTimer from './components/FocusTimer';
import HistoryTab from './components/HistoryTab';
import TasksTab from './components/TasksTab';
import ScheduleTab from './components/ScheduleTab';
import ReportsTab from './components/ReportsTab';
import SettingsTab from './components/SettingsTab';
import JournalTab from './components/JournalTab';

type TabID = 'timer' | 'tasks' | 'schedule' | 'reports' | 'history' | 'journal' | 'settings';

function AppContent({
  activeTab,
  setActiveTab,
  darkMode,
  toggleDarkMode,
  authUser,
  settings,
  tasks,
  sessions,
  schedule,
  journalEntries,
  activeTaskId,
  handleAddTask,
  handleUpdateTask,
  handleDeleteTask,
  handleUpdateTaskPomodoro,
  handleSetActiveTask,
  handleClearActiveTask,
  handleSessionComplete,
  handleDeleteSession,
  handleClearHistory,
  handleAddEvent,
  handleUpdateEvent,
  handleDeleteEvent,
  handleAddJournalEntry,
  handleUpdateJournalEntry,
  handleDeleteJournalEntry,
  handleImportJournalEntries,
  handleUpdateSettings,
  handleSeedDemoData,
  handleClearAllData,
  handleLogout,
  handleOpenAuth
}: {
  activeTab: TabID;
  setActiveTab: (tab: TabID) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  authUser: any;
  settings: Settings;
  tasks: Task[];
  sessions: FocusSession[];
  schedule: ScheduleEvent[];
  journalEntries: JournalEntry[];
  activeTaskId: string | null;
  handleAddTask: (newTaskData: Omit<Task, 'id' | 'createdAt'>) => void;
  handleUpdateTask: (updatedTask: Task) => void;
  handleDeleteTask: (taskId: string) => void;
  handleUpdateTaskPomodoro: (taskId: string, increment: boolean) => void;
  handleSetActiveTask: (taskId: string) => void;
  handleClearActiveTask: () => void;
  handleSessionComplete: (session: FocusSession) => void;
  handleDeleteSession: (sessionId: string) => void;
  handleClearHistory: () => void;
  handleAddEvent: (event: Omit<ScheduleEvent, 'id'>) => void;
  handleUpdateEvent: (event: ScheduleEvent) => void;
  handleDeleteEvent: (eventId: string) => void;
  handleAddJournalEntry: (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  handleUpdateJournalEntry: (entry: JournalEntry) => void;
  handleDeleteJournalEntry: (id: string) => void;
  handleImportJournalEntries: (entries: JournalEntry[]) => void;
  handleUpdateSettings: (newSettings: Settings) => void;
  handleSeedDemoData: () => void;
  handleClearAllData: () => void;
  handleLogout: () => void;
  handleOpenAuth: () => void;
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isFloatingDismissed, setIsFloatingDismissed] = useState(false);

  const { 
    isRunning, 
    isPiPActive,
    isEarlyTerminationModalOpen,
    activeSubTab,
    timeLeft,
    totalDuration,
    deepWorkPreset,
    customMinutes,
    activeTask,
    handleCancelEarlyTerminationAndResume,
    handleSubmitEarlyTermination
  } = useTimerContext();

  // Reset floating dismissed state if timer starts
  useEffect(() => {
    if (isRunning) {
      setIsFloatingDismissed(false);
    }
  }, [isRunning]);

  const NAV_ITEMS = [
    { id: 'timer', label: 'Focus Timer', icon: Clock },
    { id: 'tasks', label: 'Tasks Board', icon: CheckSquare },
    { id: 'schedule', label: 'Daily Planner', icon: Calendar },
    { id: 'reports', label: 'Productivity Reports', icon: BarChart3 },
    { id: 'history', label: 'Session History', icon: History },
    { id: 'journal', label: 'Journal & Logs', icon: BookOpen },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ] as const;

  const showFloatingMiniPlayer = 
    activeTab !== 'timer' && 
    settings.floatingMiniPlayerEnabled && 
    !isFloatingDismissed &&
    !isPiPActive;

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 font-sans text-neutral-800 dark:text-neutral-100 transition-colors duration-300 flex flex-col md:flex-row relative">
      
      {/* 1. DESKTOP SIDEBAR */}
      <aside className="hidden md:flex md:w-64 flex-col border-r border-neutral-150 dark:border-neutral-900 bg-white dark:bg-neutral-900 p-6 flex-shrink-0">
        {/* Workspace Brand Title */}
        <div className="flex items-center gap-2.5 px-2 py-4 mb-6 border-b border-neutral-100 dark:border-neutral-800">
          <div className="p-2 rounded-xl text-white bg-[var(--accent-primary)] shadow-sm transition-colors">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-sans font-black text-sm tracking-tight text-neutral-800 dark:text-neutral-100">
              Focus Workspace
            </h1>
            <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider mt-0.5">
              Efficiency Engine
            </p>
          </div>
        </div>

        {/* Sidebar Nav Buttons */}
        <nav className="flex-1 flex flex-col gap-1.5">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                id={`sidebar-nav-${item.id}`}
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`group flex items-center gap-3.5 px-4 py-3 rounded-2xl text-xs font-bold tracking-wide transition-all ${
                  isActive 
                    ? 'text-[var(--accent-primary)] bg-[var(--accent-bg-subtle)] border border-[var(--accent-border)] shadow-xs'
                    : 'text-neutral-500 hover:text-[var(--accent-primary)] hover:bg-[var(--accent-bg-subtle)] dark:text-neutral-400 dark:hover:text-[var(--accent-primary)] dark:hover:bg-[var(--accent-bg-subtle)] border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-[var(--accent-primary)] stroke-[2.5px]' : 'text-neutral-400 group-hover:text-[var(--accent-primary)] dark:text-neutral-500'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Bottom Footer Controls */}
        <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 flex flex-col gap-3">
          {authUser ? (
            <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {authUser.photoURL ? (
                  <img src={authUser.photoURL} alt="User" className="w-6 h-6 rounded-full border border-neutral-200 object-cover shrink-0" />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-[var(--accent-primary)] text-white font-black text-[10px] flex items-center justify-center shrink-0 shadow-xs">
                    {(authUser.displayName?.[0] || authUser.email?.[0] || 'U').toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold text-neutral-800 dark:text-neutral-200 truncate">
                    {authUser.displayName || authUser.email?.split('@')[0] || 'My Workspace'}
                  </p>
                  <p className="text-[9px] text-neutral-400 truncate">
                    {authUser.email}
                  </p>
                </div>
              </div>
              <button
                id="btn-sidebar-logout"
                onClick={handleLogout}
                title="Sign Out"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              id="btn-sidebar-signin"
              onClick={handleOpenAuth}
              className="w-full py-2 px-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In
            </button>
          )}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                id="btn-toggle-theme"
                onClick={toggleDarkMode}
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 hover:text-[var(--accent-primary)] dark:hover:text-[var(--accent-primary)] transition-colors border border-neutral-150 dark:border-neutral-800 cursor-pointer"
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-[var(--accent-primary)]" />}
              </button>
            </div>
            
            <div className="text-[9px] text-neutral-400 font-semibold uppercase tracking-wider">
              v1.2.0 Stable
            </div>
          </div>
        </div>
      </aside>

      {/* 2. MOBILE TOP NAVIGATION HEADER & DRAWER */}
      <header className="md:hidden flex items-center justify-between p-4 bg-white dark:bg-neutral-900 border-b border-neutral-150 dark:border-neutral-900 relative z-30">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg text-white bg-[var(--accent-primary)] transition-colors">
            <Clock className="w-4 h-4" />
          </div>
          <span className="font-sans font-black text-xs tracking-tight text-neutral-800 dark:text-neutral-100">
            Focus Workspace
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-mobile-darkmode-toggle"
            onClick={toggleDarkMode}
            className="p-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 border border-neutral-150 dark:border-neutral-800 cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-[var(--accent-primary)]" />}
          </button>
          <button
            id="btn-mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 border border-neutral-150 dark:border-neutral-800 cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
          </button>
        </div>

        {/* Mobile Scrolling Tab Selector on top of feed */}
        <div className="absolute top-full left-0 right-0 bg-white dark:bg-neutral-900 border-b border-neutral-150 dark:border-neutral-900 overflow-x-auto flex px-4 py-2 gap-2 whitespace-nowrap scrollbar-none z-20">
          {NAV_ITEMS.map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                id={`mobile-scrolling-nav-${item.id}`}
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer ${
                  isActive
                    ? 'text-[var(--accent-primary)] bg-[var(--accent-bg-subtle)] border-[var(--accent-border)]'
                    : 'bg-white hover:bg-neutral-50 border-neutral-150 text-neutral-500 dark:bg-neutral-900 dark:border-neutral-800 hover:text-[var(--accent-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Mobile Drawer Menu Layer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden fixed top-[100px] left-0 right-0 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 z-50 p-6 flex flex-col gap-3 shadow-xl"
          >
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  id={`mobile-drawer-nav-${item.id}`}
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`group flex items-center gap-3.5 px-4 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                    isActive 
                      ? 'text-[var(--accent-primary)] bg-[var(--accent-bg-subtle)] border border-[var(--accent-border)]'
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-[var(--accent-primary)] hover:bg-[var(--accent-bg-subtle)]'
                  }`}
                >
                  <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-[var(--accent-primary)]' : 'text-neutral-400 group-hover:text-[var(--accent-primary)]'}`} />
                  {item.label}
                </button>
              );
            })}

            {/* Mobile Drawer Auth Row */}
            <div className="pt-3 mt-1 border-t border-neutral-100 dark:border-neutral-800">
              {authUser ? (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200 truncate">
                      {authUser.displayName || authUser.email?.split('@')[0] || 'User'}
                    </p>
                    <p className="text-[10px] text-neutral-400 truncate">{authUser.email}</p>
                  </div>
                  <button
                    id="btn-mobile-drawer-logout"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="py-1.5 px-2.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                </div>
              ) : (
                <button
                  id="btn-mobile-drawer-signin"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handleOpenAuth();
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" /> Sign In / Sign Up
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. MAIN APP WORKSPACE CONTAINER */}
      <main className="flex-1 p-4 md:p-8 pt-16 md:pt-8 overflow-y-auto max-w-7xl mx-auto w-full">
        
        {/* Dynamic Section Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="font-sans font-black text-2xl tracking-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
              {NAV_ITEMS.find(n => n.id === activeTab)?.label}
            </h2>
            <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">
              {activeTab === 'timer' && 'Commit focus hours, play soft relaxing synthesizers, and complete milestones.'}
              {activeTab === 'tasks' && 'Draft your daily goals, set Pomodoro session targets, and review status.'}
              {activeTab === 'schedule' && 'Organize your schedule with a structured daily timetable or plan milestones across the monthly calendar.'}
              {activeTab === 'reports' && 'Inspect your daily minutes, weekly trends, and neurological habit insights.'}
              {activeTab === 'history' && 'Audit past time block logs, completion ratios, and personal session observations.'}
              {activeTab === 'journal' && 'Private rich-text digital diary, zero-knowledge Google Drive backup, and automated failed session logs.'}
              {activeTab === 'settings' && 'Personalize timers, auto-start options, ambient sounds, and core system theme.'}
            </p>
          </div>

          {/* Quick Active Task header shortcut */}
          {activeTab !== 'timer' && activeTaskId && (
            <div className="p-3 bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-2xl shadow-sm flex items-center gap-3 text-xs max-w-xs">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-primary)] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--accent-primary)]"></span>
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wide">Target task active</p>
                <p className="font-bold text-neutral-700 dark:text-neutral-300 truncate mt-0.5">
                  {tasks.find(t => t.id === activeTaskId)?.title}
                </p>
              </div>
              <button
                id="btn-header-switch-to-timer"
                onClick={() => setActiveTab('timer')}
                className="text-[10px] font-extrabold uppercase py-1 px-2.5 text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] rounded-lg transition-colors shadow-xs cursor-pointer"
              >
                Go to Timer
              </button>
            </div>
          )}
        </div>

        {/* Active Workspace View Switcher with animations */}
        <div className="min-h-[450px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.18 }}
            >
              {activeTab === 'timer' && (
                <FocusTimer
                  settings={settings}
                  tasks={tasks}
                  activeTaskId={activeTaskId}
                  onSessionComplete={handleSessionComplete}
                  onUpdateTaskPomodoro={handleUpdateTaskPomodoro}
                  onClearActiveTask={handleClearActiveTask}
                />
              )}

              {activeTab === 'tasks' && (
                <TasksTab
                  tasks={tasks}
                  activeTaskId={activeTaskId}
                  onAddTask={handleAddTask}
                  onUpdateTask={handleUpdateTask}
                  onDeleteTask={handleDeleteTask}
                  onSetActiveTask={handleSetActiveTask}
                  onClearActiveTask={handleClearActiveTask}
                />
              )}

              {activeTab === 'schedule' && (
                <ScheduleTab
                  schedule={schedule}
                  tasks={tasks}
                  onAddEvent={handleAddEvent}
                  onUpdateEvent={handleUpdateEvent}
                  onDeleteEvent={handleDeleteEvent}
                  onDeleteTask={handleDeleteTask}
                  onUpdateTask={handleUpdateTask}
                />
              )}

              {activeTab === 'reports' && (
                <ReportsTab
                  sessions={sessions}
                />
              )}

              {activeTab === 'history' && (
                <HistoryTab
                  sessions={sessions}
                  onDeleteSession={handleDeleteSession}
                  onSeedDemoData={handleSeedDemoData}
                  onClearHistory={handleClearHistory}
                />
              )}

              {activeTab === 'journal' && (
                <JournalTab
                  entries={journalEntries}
                  sessions={sessions}
                  onAddEntry={handleAddJournalEntry}
                  onUpdateEntry={handleUpdateJournalEntry}
                  onDeleteEntry={handleDeleteJournalEntry}
                  onImportEntries={handleImportJournalEntries}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsTab
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  onSeedDemoData={handleSeedDemoData}
                  onClearAllData={handleClearAllData}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

      </main>

      {/* Persistent Global Floating Mini-Player across non-timer tabs */}
      <AnimatePresence>
        {showFloatingMiniPlayer && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 24, stiffness: 280 }}
            className="fixed bottom-6 right-6 z-40 max-w-sm w-full shadow-2xl"
          >
            <GlobalMiniPlayer
              onReturnToApp={() => setActiveTab('timer')}
              onDismissFloating={() => setIsFloatingDismissed(true)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Early Termination Interception Feedback Modal */}
      <EarlyTerminationModal
        isOpen={isEarlyTerminationModalOpen}
        timerModeLabel={
          activeSubTab === 'pomodoro'
            ? `Pomodoro Focus (${settings.focusDuration}m)`
            : activeSubTab === 'deep'
              ? `Deep Work (${deepWorkPreset}m)`
              : `Custom Focus (${customMinutes}m)`
        }
        elapsedMinutes={Math.max(1, Math.round((totalDuration - timeLeft) / 60))}
        remainingMinutes={Math.max(0, Math.ceil(timeLeft / 60))}
        activeTaskTitle={activeTask?.title}
        onCancelAndResume={handleCancelEarlyTerminationAndResume}
        onSubmitAndEnd={handleSubmitEarlyTermination}
      />

    </div>
  );
}

export default function App() {
  // Navigation & Menu States
  const [activeTab, setActiveTab] = useState<TabID>('timer');
  const [darkMode, setDarkMode] = useState(false);

  // Core Database States
  const [settings, setSettings] = useState<Settings>(getSettings());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [schedule, setSchedule] = useState<ScheduleEvent[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<any>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  // Initialize Auth listener & First-Launch check
  useEffect(() => {
    let authListenerFired = false;
    const unsub = initAuth(
      (user) => {
        authListenerFired = true;
        setAuthUser(user);
        setIsAuthModalOpen(false);
      },
      () => {
        authListenerFired = true;
        setAuthUser(null);
        const isDismissed = localStorage.getItem('authModalDismissed') === 'true';
        if (!isDismissed) {
          setIsAuthModalOpen(true);
        }
      }
    );

    // Guard timer in case Firebase auth takes a moment to resolve
    const timer = setTimeout(() => {
      if (!authListenerFired) {
        const isDismissed = localStorage.getItem('authModalDismissed') === 'true';
        if (!isDismissed && !authUser) {
          setIsAuthModalOpen(true);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  // Real-time Firestore journals synchronization when authenticated
  useEffect(() => {
    if (!authUser?.uid) return;

    const unsubscribe = subscribeToUserJournals(
      authUser.uid,
      (firestoreEntries) => {
        if (firestoreEntries && firestoreEntries.length > 0) {
          setJournalEntries(firestoreEntries);
          saveJournalEntries(firestoreEntries);
        }
      },
      (err) => {
        console.warn('[Firestore Subscription Notice]:', err);
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [authUser?.uid]);

  // First Load - Initialize database states from LocalStorage or seed defaults if fresh
  useEffect(() => {
    const loadedTasks = getTasks();
    const loadedSessions = getSessions();
    const loadedSchedule = getSchedule();
    const loadedJournals = getJournalEntries();
    const savedActiveTaskId = localStorage.getItem('focus_active_task_id');

    if (loadedTasks.length === 0 && loadedSessions.length === 0 && loadedSchedule.length === 0 && loadedJournals.length === 0) {
      seedDemoData();
      setTasks(getTasks());
      setSessions(getSessions());
      setSchedule(getSchedule());
      setJournalEntries(getJournalEntries());
    } else {
      setTasks(loadedTasks);
      setSessions(loadedSessions);
      setSchedule(loadedSchedule);
      setJournalEntries(loadedJournals);
    }

    if (savedActiveTaskId) {
      setActiveTaskId(savedActiveTaskId);
    }

    // Check system preference dark mode
    const isDark = localStorage.getItem('focus_dark_mode') === 'true' || 
                   (!('focus_dark_mode' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    setDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Sync theme palette whenever settings.theme or darkMode changes
  useEffect(() => {
    applyTheme(settings.theme, darkMode);
  }, [settings.theme, darkMode]);

  // Sync dark mode class on HTML document
  const toggleDarkMode = () => {
    const nextMode = !darkMode;
    setDarkMode(nextMode);
    localStorage.setItem('focus_dark_mode', String(nextMode));
    if (nextMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // ==========================================
  // Task Handlers
  // ==========================================
  const handleAddTask = (newTaskData: Omit<Task, 'id' | 'createdAt'>) => {
    const newTask: Task = {
      ...newTaskData,
      id: `task-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setTasks(prev => {
      const nextTasks = [newTask, ...prev];
      saveTasks(nextTasks);
      return nextTasks;
    });
  };

  const handleUpdateTask = (updatedTask: Task) => {
    setTasks(prev => {
      const nextTasks = prev.map(t => t.id === updatedTask.id ? updatedTask : t);
      saveTasks(nextTasks);
      return nextTasks;
    });
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks(prev => {
      const nextTasks = prev.filter(t => t.id !== taskId && t.googleTaskId !== taskId);
      saveTasks(nextTasks);
      return nextTasks;
    });
    if (activeTaskId === taskId) {
      handleClearActiveTask();
    }
  };

  const handleUpdateTaskPomodoro = (taskId: string, increment: boolean) => {
    setTasks(prev => {
      const nextTasks = prev.map(t => {
        if (t.id === taskId) {
          let count = t.completedPomodoros + (increment ? 1 : -1);
          count = Math.max(0, count);
          
          let status = t.status;
          if (count >= t.estimatedPomodoros && t.status !== 'completed') {
            status = 'completed';
          } else if (count < t.estimatedPomodoros && t.status === 'completed') {
            status = 'in_progress';
          }

          return {
            ...t,
            completedPomodoros: count,
            status,
          };
        }
        return t;
      });
      saveTasks(nextTasks);
      return nextTasks;
    });
  };

  const handleSetActiveTask = (taskId: string) => {
    setActiveTaskId(taskId);
    localStorage.setItem('focus_active_task_id', taskId);
  };

  const handleClearActiveTask = () => {
    setActiveTaskId(null);
    localStorage.removeItem('focus_active_task_id');
  };

  // ==========================================
  // Session Handlers
  // ==========================================
  const handleSessionComplete = (newSession: FocusSession) => {
    setSessions(prev => {
      const nextSessions = [newSession, ...prev];
      saveSessions(nextSessions);
      return nextSessions;
    });
  };

  const handleDeleteSession = (sessionId: string) => {
    setSessions(prev => {
      const nextSessions = prev.filter(s => s.id !== sessionId);
      saveSessions(nextSessions);
      return nextSessions;
    });
  };

  const handleClearHistory = () => {
    setSessions([]);
    saveSessions([]);
  };

  // ==========================================
  // Schedule Event Handlers
  // ==========================================
  const handleAddEvent = (eventData: Omit<ScheduleEvent, 'id'>) => {
    const newEvent: ScheduleEvent = {
      ...eventData,
      id: `evt-${Date.now()}`,
    };
    setSchedule(prev => {
      const nextEvents = [...prev, newEvent];
      saveSchedule(nextEvents);
      return nextEvents;
    });
  };

  const handleUpdateEvent = (updatedEvent: ScheduleEvent) => {
    setSchedule(prev => {
      const nextEvents = prev.map(e => e.id === updatedEvent.id ? updatedEvent : e);
      saveSchedule(nextEvents);
      return nextEvents;
    });
  };

  const handleDeleteEvent = (eventId: string) => {
    setSchedule(prev => {
      const nextEvents = prev.filter(e => e.id !== eventId && e.googleEventId !== eventId);
      saveSchedule(nextEvents);
      return nextEvents;
    });
  };

  // ==========================================
  // Journal Entry Handlers (Firestore & Local)
  // ==========================================
  const handleAddJournalEntry = async (entryData: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (authUser?.uid) {
      try {
        const created = await createJournalInFirestore(entryData, authUser.uid);
        setJournalEntries(prev => [created, ...prev.filter(e => e.id !== created.id)]);
        return;
      } catch (err) {
        console.warn('[Firestore Add Journal Error, falling back to local]:', err);
      }
    }

    const newEntry: JournalEntry = {
      ...entryData,
      id: `journal-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setJournalEntries(prev => {
      const nextEntries = [newEntry, ...prev];
      saveJournalEntries(nextEntries);
      return nextEntries;
    });
  };

  const handleUpdateJournalEntry = async (updatedEntry: JournalEntry) => {
    if (authUser?.uid) {
      try {
        await updateJournalInFirestore(updatedEntry, authUser.uid);
      } catch (err) {
        console.warn('[Firestore Update Journal Error]:', err);
      }
    }

    setJournalEntries(prev => {
      const nextEntries = prev.map(entry => 
        entry.id === updatedEntry.id 
          ? { ...updatedEntry, updatedAt: new Date().toISOString() } 
          : entry
      );
      saveJournalEntries(nextEntries);
      return nextEntries;
    });
  };

  const handleDeleteJournalEntry = async (id: string) => {
    if (authUser?.uid) {
      try {
        await deleteJournalFromFirestore(id, authUser.uid);
      } catch (err) {
        console.warn('[Firestore Delete Journal Error]:', err);
      }
    }

    setJournalEntries(prev => {
      const nextEntries = prev.filter(e => e.id !== id);
      saveJournalEntries(nextEntries);
      return nextEntries;
    });
  };

  const handleImportJournalEntries = (entries: JournalEntry[]) => {
    setJournalEntries(entries);
    saveJournalEntries(entries);
  };

  // ==========================================
  // Settings & Global Handlers
  // ==========================================
  const handleUpdateSettings = (newSettings: Settings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const handleSeedDemoData = () => {
    seedDemoData();
    setTasks(getTasks());
    setSessions(getSessions());
    setSchedule(getSchedule());
    setJournalEntries(getJournalEntries());
    setSettings(getSettings());
  };

  const handleClearAllData = () => {
    localStorage.clear();
    setTasks([]);
    setSessions([]);
    setSchedule([]);
    setJournalEntries([]);
    setActiveTaskId(null);
    setSettings(getSettings());
  };

  const handleLogout = async () => {
    try {
      await logoutAuth();
    } catch (err) {
      console.error('Logout error:', err);
    }
    setAuthUser(null);
    localStorage.removeItem('authModalDismissed');
    setIsAuthModalOpen(true);
  };

  const handleOpenAuth = () => {
    setIsAuthModalOpen(true);
  };

  return (
    <TimerProvider
      settings={settings}
      tasks={tasks}
      activeTaskId={activeTaskId}
      activeTab={activeTab}
      onNavigateToTab={setActiveTab}
      onSessionComplete={handleSessionComplete}
      onUpdateTaskPomodoro={handleUpdateTaskPomodoro}
      onClearActiveTask={handleClearActiveTask}
    >
      <AppContent
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        authUser={authUser}
        settings={settings}
        tasks={tasks}
        sessions={sessions}
        schedule={schedule}
        journalEntries={journalEntries}
        activeTaskId={activeTaskId}
        handleAddTask={handleAddTask}
        handleUpdateTask={handleUpdateTask}
        handleDeleteTask={handleDeleteTask}
        handleUpdateTaskPomodoro={handleUpdateTaskPomodoro}
        handleSetActiveTask={handleSetActiveTask}
        handleClearActiveTask={handleClearActiveTask}
        handleSessionComplete={handleSessionComplete}
        handleDeleteSession={handleDeleteSession}
        handleClearHistory={handleClearHistory}
        handleAddEvent={handleAddEvent}
        handleUpdateEvent={handleUpdateEvent}
        handleDeleteEvent={handleDeleteEvent}
        handleAddJournalEntry={handleAddJournalEntry}
        handleUpdateJournalEntry={handleUpdateJournalEntry}
        handleDeleteJournalEntry={handleDeleteJournalEntry}
        handleImportJournalEntries={handleImportJournalEntries}
        handleUpdateSettings={handleUpdateSettings}
        handleSeedDemoData={handleSeedDemoData}
        handleClearAllData={handleClearAllData}
        handleLogout={handleLogout}
        handleOpenAuth={handleOpenAuth}
      />

      {/* First-Launch Welcome / Auth Modal Overlay */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={(user) => {
          setAuthUser(user);
          setActiveTab('timer');
          setIsAuthModalOpen(false);
        }}
      />
    </TimerProvider>
  );
}
