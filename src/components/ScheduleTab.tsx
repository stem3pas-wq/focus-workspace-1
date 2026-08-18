import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Plus, 
  Trash2, 
  Clock, 
  Sparkles, 
  Flame, 
  Dumbbell, 
  Moon, 
  Compass, 
  Heart,
  ChevronRight,
  ChevronLeft,
  Edit2,
  CalendarDays,
  MapPin,
  BookOpen,
  CheckCircle2,
  Layers,
  RefreshCw,
  LogOut,
  User,
  AlertCircle,
  ListTodo,
  CheckSquare,
  Square,
  Check,
  Star
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ScheduleEvent, Task } from '../types';
import { googleSignIn, initAuth, logoutGoogle, getAccessToken } from '../lib/googleAuth';
import { googleCalendarApi, GoogleCalendarEvent } from '../lib/googleCalendarService';
import { googleTasksApi } from '../lib/googleTasksService';

interface ScheduleTabProps {
  schedule: ScheduleEvent[];
  tasks?: Task[];
  onAddEvent: (event: Omit<ScheduleEvent, 'id'>) => void;
  onUpdateEvent: (event: ScheduleEvent) => void;
  onDeleteEvent: (eventId: string) => void;
  onDeleteTask?: (taskId: string) => void;
  onUpdateTask?: (task: Task) => void;
}

const CATEGORY_STYLES: Record<string, { bg: string; text: string; border: string; badgeBg: string; badgeText: string; icon: any }> = {
  Work: { 
    bg: 'bg-white dark:bg-neutral-900', 
    text: 'text-neutral-800 dark:text-neutral-100', 
    border: 'border-orange-100 dark:border-neutral-800', 
    badgeBg: 'bg-orange-100/80 dark:bg-orange-950/40', 
    badgeText: 'text-orange-900 dark:text-orange-300',
    icon: Flame 
  },
  Study: { 
    bg: 'bg-white dark:bg-neutral-900', 
    text: 'text-neutral-800 dark:text-neutral-100', 
    border: 'border-sky-100 dark:border-neutral-800', 
    badgeBg: 'bg-sky-100/80 dark:bg-sky-950/40', 
    badgeText: 'text-sky-900 dark:text-sky-300',
    icon: Compass 
  },
  Exercise: { 
    bg: 'bg-white dark:bg-neutral-900', 
    text: 'text-neutral-800 dark:text-neutral-100', 
    border: 'border-rose-100 dark:border-neutral-800', 
    badgeBg: 'bg-rose-100/80 dark:bg-rose-950/40', 
    badgeText: 'text-rose-900 dark:text-rose-300',
    icon: Dumbbell 
  },
  Wellness: { 
    bg: 'bg-white dark:bg-neutral-900', 
    text: 'text-neutral-800 dark:text-neutral-100', 
    border: 'border-teal-100 dark:border-neutral-800', 
    badgeBg: 'bg-teal-100/80 dark:bg-teal-950/40', 
    badgeText: 'text-teal-900 dark:text-teal-300',
    icon: Heart 
  },
  Personal: { 
    bg: 'bg-white dark:bg-neutral-900', 
    text: 'text-neutral-800 dark:text-neutral-100', 
    border: 'border-amber-100 dark:border-neutral-800', 
    badgeBg: 'bg-amber-100/80 dark:bg-amber-950/40', 
    badgeText: 'text-amber-900 dark:text-amber-300',
    icon: BookOpen 
  },
  Leisure: { 
    bg: 'bg-white dark:bg-neutral-900', 
    text: 'text-neutral-800 dark:text-neutral-100', 
    border: 'border-indigo-100 dark:border-neutral-800', 
    badgeBg: 'bg-indigo-100/80 dark:bg-indigo-950/40', 
    badgeText: 'text-indigo-900 dark:text-indigo-300',
    icon: Compass 
  },
  Sleep: { 
    bg: 'bg-white dark:bg-neutral-900', 
    text: 'text-neutral-800 dark:text-neutral-100', 
    border: 'border-purple-100 dark:border-neutral-800', 
    badgeBg: 'bg-purple-100/80 dark:bg-purple-950/40', 
    badgeText: 'text-purple-900 dark:text-purple-300',
    icon: Moon 
  },
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ScheduleTab({
  schedule,
  tasks = [],
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
  onDeleteTask,
  onUpdateTask
}: ScheduleTabProps) {
  const [plannerSubTab, setPlannerSubTab] = useState<'daily' | 'monthly'>('daily');

  // Task Action Handlers inside Planner
  const handleToggleTaskStatus = (task: Task) => {
    if (onUpdateTask) {
      const nextStatus = task.status === 'completed' ? 'in_progress' : 'completed';
      onUpdateTask({
        ...task,
        status: nextStatus,
      });
    }
  };

  const handleDeleteTaskInSchedule = (task: Task, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    // 1. Immediately delete from parent tasks state & sync to localStorage
    if (onDeleteTask) {
      onDeleteTask(task.id);
      if (task.googleTaskId) {
        onDeleteTask(task.googleTaskId);
      }
    }

    // 2. Delete from Google Tasks API asynchronously without blocking UI or throwing
    if (isConnected) {
      getAccessToken()
        .then(async (token) => {
          if (token) {
            const lists = await googleTasksApi.getTaskLists(token);
            if (lists.length > 0) {
              const defaultListId = lists[0].id;
              await googleTasksApi.deleteTask(token, defaultListId, task.googleTaskId || task.id);
            }
          }
        })
        .catch((err) => {
          console.error('Google Tasks API deletion (handled gracefully):', err);
        });
    }
  };

  // Google Calendar Integration State
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [gEvents, setGEvents] = useState<GoogleCalendarEvent[]>([]);

  // Local tracking of deleted event IDs for instant UI feedback
  const [deletedEventIds, setDeletedEventIds] = useState<Set<string>>(new Set());
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ScheduleEvent | null>(null);
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState('Work');
  const [notes, setNotes] = useState('');

  // Horizontal Date Bar State
  const today = new Date();
  const formatTodayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const [selectedDateStr, setSelectedDateStr] = useState<string>(formatTodayISO);

  // Initialize Auth
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setUserEmail(user.email);
        setUserName(user.displayName);
        setUserPhoto(user.photoURL);
        setIsConnected(true);
        loadCalendarEvents(token);
      },
      () => {
        setIsConnected(false);
        setUserEmail(null);
      }
    );
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  const loadCalendarEvents = async (token?: string) => {
    setIsSyncing(true);
    setCalendarError(null);
    try {
      const accessToken = token || (await getAccessToken());
      if (!accessToken) {
        setIsConnected(false);
        setIsSyncing(false);
        return;
      }
      const events = await googleCalendarApi.getEvents(accessToken);
      setGEvents(events);
    } catch (err: any) {
      console.error('Google Calendar error:', err);
      setCalendarError(err.message || 'Failed to sync Google Calendar');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleConnectGoogle = async () => {
    setIsSyncing(true);
    setCalendarError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUserEmail(result.user.email);
        setUserName(result.user.displayName);
        setUserPhoto(result.user.photoURL);
        setIsConnected(true);
        await loadCalendarEvents(result.accessToken);
      }
    } catch (err: any) {
      setCalendarError(err.message || 'Failed to connect Google Account');
    } finally {
      setIsSyncing(false);
    }
  };

  // Generate a week strip around today
  const dateStripDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - 2 + i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return {
      dateObj: d,
      dateStr,
      dayNum: d.getDate(),
      monthShort: d.toLocaleDateString(undefined, { month: 'short' }),
      weekdayShort: d.toLocaleDateString(undefined, { weekday: 'short' })
    };
  });

  // Monthly Planner State
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [isMonthlyFormOpen, setIsMonthlyFormOpen] = useState(false);

  // Monthly Event Form Fields
  const [mTitle, setMTitle] = useState('');
  const [mStartTime, setMStartTime] = useState('09:00');
  const [mEndTime, setMEndTime] = useState('10:00');
  const [mCategory, setMCategory] = useState('Work');
  const [mNotes, setMNotes] = useState('');

  // Convert Google Calendar events to local ScheduleEvent format for display
  const mappedGoogleEvents: ScheduleEvent[] = gEvents.map(ge => {
    let dateStr = selectedDateStr;
    let startStr = '09:00';
    let endStr = '10:00';

    if (ge.start?.dateTime) {
      const d = new Date(ge.start.dateTime);
      dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      startStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } else if (ge.start?.date) {
      dateStr = ge.start.date;
    }

    if (ge.end?.dateTime) {
      const d = new Date(ge.end.dateTime);
      endStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }

    return {
      id: `gcal-${ge.id}`,
      title: ge.summary || 'Untitled Event',
      startTime: startStr,
      endTime: endStr,
      category: 'Work',
      notes: ge.description || ge.location || 'Google Calendar Event',
      date: dateStr,
    };
  });

  const rawCombinedEvents = [...schedule, ...mappedGoogleEvents];

  const allCombinedEvents = rawCombinedEvents.filter(e => {
    if (deletedEventIds.has(e.id)) return false;
    const rawId = e.id.startsWith('gcal-') ? e.id.replace('gcal-', '') : e.id;
    if (deletedEventIds.has(rawId) || deletedEventIds.has(`gcal-${rawId}`)) return false;
    if (deletedEventIds.has(`${e.title}_${e.date || selectedDateStr}`)) return false;
    return true;
  });

  // Sorting Daily Events
  const sortedDailyEvents = allCombinedEvents
    .filter(e => !e.date || e.date === selectedDateStr)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Helper 12-hour format
  const format12Hour = (time24: string) => {
    if (!time24) return '';
    const [h, m] = time24.split(':');
    const hours = parseInt(h, 10);
    const suffix = hours >= 12 ? 'pm' : 'am';
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${m} ${suffix}`;
  };

  const handleDailySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startTime || !endTime) return;

    if (startTime >= endTime) {
      alert('End time must be later than start time.');
      return;
    }

    const targetDate = editingEvent?.date || selectedDateStr;

    if (editingEvent) {
      onUpdateEvent({
        id: editingEvent.id,
        title: title.trim(),
        startTime,
        endTime,
        category,
        notes: notes.trim() || undefined,
        date: targetDate,
      });
      setEditingEvent(null);
    } else {
      onAddEvent({
        title: title.trim(),
        startTime,
        endTime,
        category,
        notes: notes.trim() || undefined,
        date: targetDate,
      });

      // Sync to Google Calendar if connected
      if (isConnected) {
        try {
          const token = await getAccessToken();
          if (token) {
            const startIso = new Date(`${targetDate}T${startTime}:00`).toISOString();
            const endIso = new Date(`${targetDate}T${endTime}:00`).toISOString();
            await googleCalendarApi.createEvent(token, {
              summary: title.trim(),
              description: notes.trim() || `Category: ${category}`,
              startDateTime: startIso,
              endDateTime: endIso,
            });
            loadCalendarEvents(token);
          }
        } catch (err) {
          console.error('Error syncing to Google Calendar:', err);
        }
      }
    }

    // Reset Form
    setTitle('');
    setStartTime('09:00');
    setEndTime('10:00');
    setCategory('Work');
    setNotes('');
    setIsFormOpen(false);
  };

  const handleMonthlySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim() || !mStartTime || !mEndTime) return;

    if (mStartTime >= mEndTime) {
      alert('End time must be later than start time.');
      return;
    }

    onAddEvent({
      title: mTitle.trim(),
      startTime: mStartTime,
      endTime: mEndTime,
      category: mCategory,
      notes: mNotes.trim() || undefined,
      date: selectedDateStr,
    });

    if (isConnected) {
      try {
        const token = await getAccessToken();
        if (token) {
          const startIso = new Date(`${selectedDateStr}T${mStartTime}:00`).toISOString();
          const endIso = new Date(`${selectedDateStr}T${mEndTime}:00`).toISOString();
          await googleCalendarApi.createEvent(token, {
            summary: mTitle.trim(),
            description: mNotes.trim() || `Category: ${mCategory}`,
            startDateTime: startIso,
            endDateTime: endIso,
          });
          loadCalendarEvents(token);
        }
      } catch (err) {
        console.error('Error syncing monthly event to Google Calendar:', err);
      }
    }

    setMTitle('');
    setMStartTime('09:00');
    setMEndTime('10:00');
    setMCategory('Work');
    setMNotes('');
    setIsMonthlyFormOpen(false);
  };

  const handleEdit = (event: ScheduleEvent) => {
    setEditingEvent(event);
    setTitle(event.title);
    setStartTime(event.startTime);
    setEndTime(event.endTime);
    setCategory(event.category);
    setNotes(event.notes || '');
    setIsFormOpen(true);
  };

  const handleDelete = (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const eventToDelete = allCombinedEvents.find(e => e.id === id);
    const isGcal = id.startsWith('gcal-');
    const rawGcalId = isGcal ? id.replace('gcal-', '') : id;

    // 1. Mark as deleted locally in state for immediate UI reactivity & smooth exit animation
    setDeletedEventIds(prev => {
      const next = new Set(prev);
      next.add(id);
      next.add(rawGcalId);
      next.add(`gcal-${rawGcalId}`);
      if (eventToDelete) {
        next.add(`${eventToDelete.title}_${eventToDelete.date || selectedDateStr}`);
      }
      return next;
    });

    // 2. Optimistically remove from gEvents state
    setGEvents(prev => prev.filter(ge => {
      if (ge.id === rawGcalId || `gcal-${ge.id}` === id) return false;
      if (eventToDelete && ge.summary === eventToDelete.title) return false;
      return true;
    }));

    // 3. Remove from local schedule state in parent (synchronously persists to localStorage)
    onDeleteEvent(id);
    if (rawGcalId !== id) {
      onDeleteEvent(rawGcalId);
    }

    // Also remove from task list if this event corresponds to a task
    if (onDeleteTask) {
      const matchingTask = tasks.find(t => t.id === id || t.googleTaskId === id || (eventToDelete && t.title === eventToDelete.title));
      if (matchingTask) {
        onDeleteTask(matchingTask.id);
      }
    }

    if (editingEvent?.id === id || (editingEvent && editingEvent.id === rawGcalId)) {
      setEditingEvent(null);
      setIsFormOpen(false);
    }

    // 4. Delete from Google Calendar API if connected (non-blocking, handled gracefully)
    if (isConnected) {
      getAccessToken()
        .then(async (token) => {
          if (token) {
            const targetGcalId = isGcal ? rawGcalId : gEvents.find(ge => ge.summary === eventToDelete?.title)?.id;
            if (targetGcalId) {
              await googleCalendarApi.deleteEvent(token, targetGcalId);
            }
          }
        })
        .catch((err) => {
          console.error('Google Calendar deletion error (handled gracefully):', err);
        });
    }
  };

  // Calendar Calculation Functions
  const currentYear = calendarDate.getFullYear();
  const currentMonth = calendarDate.getMonth();

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();

  const handlePrevMonth = () => {
    setCalendarDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setCalendarDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const handleGoToToday = () => {
    setCalendarDate(new Date());
    setSelectedDateStr(formatTodayISO);
  };

  // Filter events for selected date in monthly view
  const eventsForSelectedDate = allCombinedEvents.filter(e => e.date === selectedDateStr);

  return (
    <div id="planner-section" className="flex flex-col gap-6 max-w-6xl mx-auto w-full">

      {/* Google Calendar Sync Bar */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-3.5 px-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-neutral-800 dark:text-neutral-100">Google Calendar Integration</span>
              {isConnected && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Active Sync
                </span>
              )}
            </div>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              {isConnected 
                ? `Connected to ${userEmail || 'Google Account'} • Syncing live calendar events`
                : 'Connect your Google Account to sync planner events directly with Google Calendar'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {isConnected ? (
            <button
              id="btn-sync-gcal"
              onClick={() => loadCalendarEvents()}
              disabled={isSyncing}
              className="px-3.5 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-bold flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Sync Calendar'}
            </button>
          ) : (
            <button
              id="btn-connect-gcal"
              onClick={handleConnectGoogle}
              disabled={isSyncing}
              className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Calendar className="w-3.5 h-3.5" />
              {isSyncing ? 'Connecting...' : 'Connect Google Calendar'}
            </button>
          )}
        </div>
      </div>

      {/* Subtabs Selector Bar */}
      <div className="w-full flex p-1.5 bg-neutral-100/80 dark:bg-neutral-900 rounded-2xl border border-neutral-200/60 dark:border-neutral-800 shadow-sm max-w-sm mx-auto">
        <button
          id="tab-daily-planner"
          onClick={() => setPlannerSubTab('daily')}
          className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            plannerSubTab === 'daily'
              ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-sm font-black'
              : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
          }`}
        >
          <Clock className="w-4 h-4 text-orange-500" />
          Daily Planner
        </button>

        <button
          id="tab-monthly-planner"
          onClick={() => setPlannerSubTab('monthly')}
          className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            plannerSubTab === 'monthly'
              ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-sm font-black'
              : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
          }`}
        >
          <CalendarDays className="w-4 h-4 text-indigo-500" />
          Monthly Planner
        </button>
      </div>

      {/* SUBTAB 1: DAILY PLANNER (Warm, organic blush pastel style inspired by prompt image) */}
      {plannerSubTab === 'daily' && (
        <div className="flex flex-col gap-6">

          {/* Organic Warm Header Banner & Date Strip */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-50/90 via-rose-50/50 to-amber-50/30 dark:from-neutral-900 dark:via-neutral-900/90 dark:to-neutral-900 border border-orange-100/80 dark:border-neutral-800 p-6 sm:p-8 shadow-sm">
            
            {/* Background organic decorative wave */}
            <div className="absolute top-0 right-0 -mr-12 -mt-12 w-64 h-64 rounded-full bg-gradient-to-br from-orange-200/40 via-rose-200/30 to-transparent blur-2xl pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              
              <div>
                <span className="text-[10px] font-black tracking-widest text-orange-600/80 uppercase">
                  Schedule Overview
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-neutral-100 tracking-tight flex items-center gap-2">
                  DAILY PLAN
                </h2>
                <div className="w-12 h-1 bg-orange-400/80 rounded-full mt-1" />
              </div>

              {/* Add New Task Trigger */}
              <button
                id="btn-toggle-add-schedule"
                onClick={() => {
                  setIsFormOpen(!isFormOpen);
                  setEditingEvent(null);
                  setTitle('');
                  setStartTime('09:00');
                  setEndTime('10:00');
                  setCategory('Work');
                  setNotes('');
                }}
                className="px-5 py-2.5 rounded-2xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-100 text-xs font-bold transition-all shadow-sm flex items-center gap-2 self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                {isFormOpen ? 'Close Builder' : 'Add New Task'}
              </button>

            </div>

            {/* Horizontal Date Selector Strip (Inspired by May 25, 27, 28... in image) */}
            <div className="relative z-10 mt-6 pt-4 border-t border-orange-200/40 dark:border-neutral-800">
              <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto pb-1 scrollbar-none">
                
                {/* Active Date Indicator Label */}
                <div className="flex items-baseline gap-1.5 pr-2 border-r border-orange-200/60 dark:border-neutral-800 flex-shrink-0">
                  <span className="text-lg font-black text-neutral-900 dark:text-neutral-100">
                    {new Date(`${selectedDateStr}T00:00:00`).toLocaleDateString(undefined, { month: 'short' })}
                  </span>
                  <span className="text-xl font-black text-orange-600">
                    {new Date(`${selectedDateStr}T00:00:00`).getDate()}
                  </span>
                </div>

                {dateStripDays.map((d) => {
                  const isSelected = d.dateStr === selectedDateStr;
                  const dayTasks = tasks.filter(t => t.dueDate === d.dateStr || (!t.dueDate && d.dateStr === formatTodayISO));
                  return (
                    <button
                      key={d.dateStr}
                      onClick={() => setSelectedDateStr(d.dateStr)}
                      className={`flex flex-col items-center justify-center px-3.5 py-2 rounded-2xl text-xs transition-all flex-shrink-0 relative ${
                        isSelected
                          ? 'bg-blue-600 text-white font-black shadow-md shadow-blue-500/20 scale-105'
                          : 'bg-white/70 hover:bg-white dark:bg-neutral-800/60 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 font-bold border border-blue-100/50 dark:border-neutral-800'
                      }`}
                    >
                      <span className="text-[10px] opacity-80 uppercase font-bold">{d.weekdayShort}</span>
                      <span className="text-sm font-black">{d.dayNum}</span>
                      {dayTasks.length > 0 && (
                        <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${isSelected ? 'bg-white' : 'bg-blue-600'}`} />
                      )}
                    </button>
                  );
                })}

              </div>
            </div>

          </div>

          {/* Form Modal / Inline Block Drawer */}
          <AnimatePresence>
            {isFormOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-white dark:bg-neutral-900 border border-orange-100 dark:border-neutral-800 rounded-3xl p-6 shadow-sm"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 text-sm">
                    <Sparkles className="w-4 h-4 text-orange-500" />
                    {editingEvent ? 'Edit Task Block' : 'Schedule New Block'}
                  </h3>
                  <button
                    onClick={() => setIsFormOpen(false)}
                    className="text-xs text-neutral-400 hover:text-neutral-600 font-bold"
                  >
                    Cancel
                  </button>
                </div>

                <form onSubmit={handleDailySubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">Task Title</label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="e.g. Daily Yoga Class or Physics Study"
                      className="text-xs bg-neutral-50 dark:bg-neutral-800 p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-orange-500"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">Start Time</label>
                    <input
                      type="time"
                      required
                      value={startTime}
                      onChange={e => setStartTime(e.target.value)}
                      className="text-xs bg-neutral-50 dark:bg-neutral-800 p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">End Time</label>
                    <input
                      type="time"
                      required
                      value={endTime}
                      onChange={e => setEndTime(e.target.value)}
                      className="text-xs bg-neutral-50 dark:bg-neutral-800 p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">Category</label>
                    <select
                      value={category}
                      onChange={e => setCategory(e.target.value)}
                      className="text-xs bg-neutral-50 dark:bg-neutral-800 p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100 font-bold"
                    >
                      {Object.keys(CATEGORY_STYLES).map(catName => (
                        <option key={catName} value={catName}>{catName}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">Location / Subtitle / Notes</label>
                    <input
                      type="text"
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="e.g. Met Driveway, Venice Beach or Room 102"
                      className="text-xs bg-neutral-50 dark:bg-neutral-800 p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-orange-500"
                    />
                  </div>

                  <div className="flex items-end sm:col-span-1">
                    <button
                      type="submit"
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-4 rounded-2xl text-xs transition-colors shadow-sm"
                    >
                      {editingEvent ? 'Save Changes' : 'Add Block'}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* TWO COLUMN Inspired Layout: Left Routine Cards Grid, Right Study Plan Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT COLUMN: Routine & Scheduled Event Cards Grid */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-neutral-900 dark:text-neutral-100 tracking-tight">
                    MY SCHEDULED TASKS
                  </h3>
                  <p className="text-xs text-neutral-400">Card grid matching your daily plan</p>
                </div>
                <span className="text-[10px] font-black px-3 py-1 rounded-full bg-orange-100 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300">
                  {sortedDailyEvents.length} Tasks
                </span>
              </div>

              {/* Grid of Task Cards inspired by image layout */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <AnimatePresence mode="popLayout">
                  {sortedDailyEvents.map((event) => {
                    const style = CATEGORY_STYLES[event.category] || CATEGORY_STYLES.Personal;

                    return (
                      <motion.div
                        key={event.id}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800/80 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all relative flex flex-col justify-between min-h-[160px] group"
                      >
                        {/* Vertical side tag inspired by image */}
                        <div className="absolute top-5 -left-1 w-1.5 h-10 rounded-r-full bg-orange-400/80 dark:bg-orange-500" />

                        {/* Top Row: Time Pill Badge */}
                        <div className="flex items-center justify-between pl-2">
                          <span className={`text-[11px] font-black px-3 py-1 rounded-full ${style.badgeBg} ${style.badgeText} tracking-tight`}>
                            {format12Hour(event.startTime)}
                          </span>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleEdit(event); }}
                              title="Edit schedule block"
                              className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(event.id, e); }}
                              title="Delete schedule block"
                              className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Card Title & Notes/Location */}
                        <div className="pl-2 my-3">
                          <h4 className="text-sm font-black text-neutral-900 dark:text-neutral-100 leading-snug">
                            {event.title}
                          </h4>
                          {event.notes && (
                            <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 mt-1 line-clamp-2">
                              {event.notes}
                            </p>
                          )}
                        </div>

                        {/* Bottom Metadata */}
                        <div className="pl-2 flex items-center justify-between text-[10px] text-neutral-400 border-t border-neutral-50 dark:border-neutral-800/60 pt-2.5">
                          <span className="font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3 text-orange-400" />
                            {format12Hour(event.endTime)}
                          </span>
                          <span className="font-bold uppercase tracking-wider text-neutral-500">
                            {event.category}
                          </span>
                        </div>

                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                {/* Add New Task Placeholder Card (matching the image dashed card "Add New Task") */}
                <button
                  onClick={() => {
                    setIsFormOpen(true);
                    setEditingEvent(null);
                  }}
                  className="bg-neutral-50/60 hover:bg-neutral-100/80 dark:bg-neutral-800/30 dark:hover:bg-neutral-800/60 border-2 border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl p-5 flex flex-col items-center justify-center gap-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-all min-h-[160px]"
                >
                  <div className="p-3 rounded-2xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-sm">
                    <Plus className="w-5 h-5 text-orange-500" />
                  </div>
                  <span className="text-xs font-bold">Add New Task</span>
                </button>

              </div>

            </div>

            {/* RIGHT COLUMN: GOOGLE TASKS CONNECTED WIDGET */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              
              {/* DAY TO-DO LIST / GOOGLE TASKS CONNECTED WIDGET */}
              <div className="bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/50 dark:from-neutral-900 dark:via-neutral-900 dark:to-indigo-950/30 border border-indigo-100/80 dark:border-indigo-900/40 rounded-3xl p-5 shadow-sm flex flex-col gap-3">
                <div className="flex items-center justify-between pb-2 border-b border-indigo-100 dark:border-indigo-900/50">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-indigo-600 text-white">
                      <ListTodo className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-neutral-900 dark:text-neutral-100">
                        Google Tasks Ecosystem
                      </h4>
                      <p className="text-[10px] text-neutral-500">Connected to Google Calendar & email</p>
                    </div>
                  </div>
                  {isConnected && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      ✓ Connected
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                  {tasks.filter(t => t.dueDate === selectedDateStr || (!t.dueDate && selectedDateStr === formatTodayISO)).length === 0 ? (
                    <p className="text-xs text-neutral-400 italic py-3 text-center">
                      No active tasks for this day. Add a task on the Tasks tab!
                    </p>
                  ) : (
                    tasks.filter(t => t.dueDate === selectedDateStr || (!t.dueDate && selectedDateStr === formatTodayISO)).map(task => (
                      <div key={task.id} className="p-2.5 rounded-2xl bg-white dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700/60 flex items-center justify-between gap-2 shadow-2xs group">
                        <div 
                          className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer" 
                          onClick={() => handleToggleTaskStatus(task)}
                          title="Click to toggle status"
                        >
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleToggleTaskStatus(task); }}
                            className="shrink-0 focus:outline-none"
                            title={task.status === 'completed' ? 'Mark in progress' : 'Mark completed'}
                          >
                            <span className={`w-2.5 h-2.5 rounded-full block transition-colors ${task.status === 'completed' ? 'bg-emerald-500 ring-2 ring-emerald-500/20' : 'bg-indigo-600 hover:bg-indigo-500'}`} />
                          </button>
                          <span className={`text-xs font-bold truncate ${task.status === 'completed' ? 'line-through text-neutral-400' : 'text-neutral-800 dark:text-neutral-100'}`}>
                            {task.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {task.starred && <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />}
                          <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDeleteTaskInSchedule(task, e); }}
                            className="p-1 rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all opacity-80 group-hover:opacity-100"
                            title="Delete task from planner"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* SUBTAB 2: MONTHLY PLANNER */}
      {plannerSubTab === 'monthly' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Calendar Grid Display */}
          <div className="lg:col-span-8 bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-3xl p-6 shadow-sm flex flex-col gap-6">
            
            {/* Header / Month Navigation */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 dark:border-neutral-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-sans font-black text-lg text-neutral-800 dark:text-neutral-100">
                    {MONTH_NAMES[currentMonth]} {currentYear}
                  </h3>
                  <p className="text-xs text-neutral-400">Monthly schedule overview & calendar interface</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleGoToToday}
                  className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 text-xs font-bold transition-all"
                >
                  Today
                </button>
                <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl">
                  <button
                    onClick={handlePrevMonth}
                    title="Previous Month"
                    className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleNextMonth}
                    title="Next Month"
                    className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Days of Week Row */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {DAYS_OF_WEEK.map((day) => (
                <div key={day} className="text-[11px] font-black uppercase text-neutral-400 py-1">
                  {day}
                </div>
              ))}
            </div>

            {/* Monthly Calendar Grid */}
            <div className="grid grid-cols-7 gap-1.5">
              {/* Empty leading offset cells */}
              {Array.from({ length: firstDayIndex }).map((_, idx) => (
                <div key={`offset-${idx}`} className="h-20 sm:h-24 rounded-2xl bg-neutral-50/50 dark:bg-neutral-800/10 border border-transparent" />
              ))}

              {/* Day Cells */}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                
                const isToday = dateStr === formatTodayISO;
                const isSelected = dateStr === selectedDateStr;

                // Find events on this date
                const dayEvents = allCombinedEvents.filter(e => e.date === dateStr);

                // Find tasks on this date (or active tasks for today)
                const dayTasksForCell = tasks.filter(t => 
                  t.dueDate === dateStr || (!t.dueDate && dateStr === formatTodayISO)
                );
                const completedTasksCount = dayTasksForCell.filter(t => t.status === 'completed').length;

                return (
                  <button
                    key={dateStr}
                    onClick={() => setSelectedDateStr(dateStr)}
                    className={`min-h-[105px] sm:min-h-[115px] p-2 rounded-2xl border text-left flex flex-col justify-between transition-all relative overflow-hidden group ${
                      isSelected
                        ? 'bg-blue-500/10 border-blue-500 ring-2 ring-blue-500/30'
                        : isToday
                        ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800'
                        : 'bg-neutral-50/80 hover:bg-neutral-100 dark:bg-neutral-800/40 dark:hover:bg-neutral-800 border-neutral-100 dark:border-neutral-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className={`text-xs font-black ${
                        isToday
                          ? 'w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-sm'
                          : isSelected
                          ? 'text-blue-600 dark:text-blue-400 font-extrabold'
                          : 'text-neutral-700 dark:text-neutral-300'
                      }`}>
                        {dayNum}
                      </span>

                      {dayEvents.length > 0 && (
                        <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                          {dayEvents.length} events
                        </span>
                      )}
                    </div>

                    {/* Event & To-Do List Visual Overlay Stack */}
                    <div className="flex flex-col gap-1 w-full overflow-hidden mt-1">
                      {/* TO-DO LIST VISUAL OVERLAY OVER EACH DAY */}
                      {dayTasksForCell.length > 0 && (
                        <div className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-lg bg-indigo-100/90 dark:bg-indigo-950/80 text-indigo-900 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-800/80 truncate flex items-center justify-between gap-1 shadow-2xs">
                          <div className="flex items-center gap-1 min-w-0 truncate">
                            <ListTodo className="w-2.5 h-2.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            <span className="truncate">{dayTasksForCell[0].title}</span>
                          </div>
                          <span className="text-[8px] font-black shrink-0 px-1 py-0.2 rounded bg-indigo-200/60 dark:bg-indigo-900/60 text-indigo-900 dark:text-indigo-100">
                            {completedTasksCount}/{dayTasksForCell.length}
                          </span>
                        </div>
                      )}

                      {/* Event Preview Pills */}
                      {dayEvents.slice(0, 2).map((evt) => {
                        const style = CATEGORY_STYLES[evt.category] || CATEGORY_STYLES.Personal;
                        return (
                          <div
                            key={evt.id}
                            className={`text-[9px] font-bold truncate px-1.5 py-0.5 rounded ${style.badgeBg} ${style.badgeText}`}
                          >
                            {evt.title}
                          </div>
                        );
                      })}
                      {dayEvents.length > 2 && (
                        <span className="text-[8px] font-bold text-neutral-400 pl-0.5">
                          +{dayEvents.length - 2} more events
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

          </div>

          {/* Selected Day Details & Add Event Form */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Selected Date Header */}
            <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3 border-b border-neutral-100 dark:border-neutral-800 pb-3">
                <div>
                  <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wide">
                    Selected Date
                  </span>
                  <h4 className="text-sm font-black text-neutral-800 dark:text-neutral-100">
                    {new Date(`${selectedDateStr}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                  </h4>
                </div>

                <button
                  onClick={() => setIsMonthlyFormOpen(!isMonthlyFormOpen)}
                  className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Event
                </button>
              </div>

              {/* Monthly Event Form */}
              {isMonthlyFormOpen && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  onSubmit={handleMonthlySubmit}
                  className="space-y-3 pt-2 mb-4 border-b border-neutral-100 dark:border-neutral-800 pb-4"
                >
                  <input
                    type="text"
                    required
                    placeholder="Event Title (e.g. Physics Class)"
                    value={mTitle}
                    onChange={e => setMTitle(e.target.value)}
                    className="w-full text-xs bg-neutral-50 dark:bg-neutral-800 p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100 focus:outline-none"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="time"
                      required
                      value={mStartTime}
                      onChange={e => setMStartTime(e.target.value)}
                      className="text-xs bg-neutral-50 dark:bg-neutral-800 p-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100"
                    />
                    <input
                      type="time"
                      required
                      value={mEndTime}
                      onChange={e => setMEndTime(e.target.value)}
                      className="text-xs bg-neutral-50 dark:bg-neutral-800 p-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100"
                    />
                  </div>

                  <select
                    value={mCategory}
                    onChange={e => setMCategory(e.target.value)}
                    className="w-full text-xs bg-neutral-50 dark:bg-neutral-800 p-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100 font-semibold"
                  >
                    {Object.keys(CATEGORY_STYLES).map(catName => (
                      <option key={catName} value={catName}>{catName}</option>
                    ))}
                  </select>

                  <textarea
                    placeholder="Notes or room location..."
                    value={mNotes}
                    onChange={e => setMNotes(e.target.value)}
                    rows={2}
                    className="w-full text-xs bg-neutral-50 dark:bg-neutral-800 p-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100 focus:outline-none"
                  />

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 rounded-xl text-xs"
                    >
                      Add Event
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsMonthlyFormOpen(false)}
                      className="px-3 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 font-bold py-2 rounded-xl text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.form>
              )}

              {/* Day Events List */}
              <div className="space-y-3">
                <span className="text-[10px] font-black uppercase text-neutral-400 tracking-wider block">
                  Scheduled Events ({eventsForSelectedDate.length})
                </span>

                {eventsForSelectedDate.length === 0 ? (
                  <p className="text-xs text-neutral-400 italic py-4 text-center">
                    No events scheduled for this date. Click "+ Event" above to create one.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {eventsForSelectedDate.map(evt => {
                      const style = CATEGORY_STYLES[evt.category] || CATEGORY_STYLES.Personal;

                      return (
                        <div
                          key={evt.id}
                          className={`p-3 rounded-2xl border flex items-start justify-between gap-3 ${style.bg} ${style.border}`}
                        >
                          <div className="min-w-0">
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${style.badgeBg} ${style.badgeText} inline-block mb-1`}>
                              {format12Hour(evt.startTime)}
                            </span>
                            <h5 className="text-xs font-bold text-neutral-800 dark:text-neutral-100 truncate">
                              {evt.title}
                            </h5>
                            {evt.notes && (
                              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                                {evt.notes}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(evt.id, e); }}
                            className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                            title="Delete Event"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Day To-Do List Section */}
              <div className="space-y-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider flex items-center gap-1.5">
                    <ListTodo className="w-3.5 h-3.5" />
                    Day To-Do List ({tasks.filter(t => t.dueDate === selectedDateStr || (!t.dueDate && selectedDateStr === formatTodayISO)).length})
                  </span>
                </div>

                {tasks.filter(t => t.dueDate === selectedDateStr || (!t.dueDate && selectedDateStr === formatTodayISO)).length === 0 ? (
                  <p className="text-xs text-neutral-400 italic py-2 text-center">
                    No tasks assigned to this date.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {tasks.filter(t => t.dueDate === selectedDateStr || (!t.dueDate && selectedDateStr === formatTodayISO)).map(t => (
                      <div key={t.id} className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2.5 group">
                        <div 
                          className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
                          onClick={() => handleToggleTaskStatus(t)}
                          title="Click to toggle status"
                        >
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleToggleTaskStatus(t); }}
                            className="shrink-0 focus:outline-none"
                            title={t.status === 'completed' ? 'Mark in progress' : 'Mark completed'}
                          >
                            <span className={`w-2 h-2 rounded-full block ${t.status === 'completed' ? 'bg-emerald-500 ring-2 ring-emerald-500/20' : 'bg-indigo-500 hover:bg-indigo-400'}`} />
                          </button>
                          <span className={`text-xs font-semibold flex-1 truncate ${t.status === 'completed' ? 'line-through text-neutral-400' : 'text-neutral-800 dark:text-neutral-200'}`}>
                            {t.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {t.starred && <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />}
                          <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDeleteTaskInSchedule(t, e); }}
                            className="p-1 rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all opacity-80 group-hover:opacity-100"
                            title="Delete task from planner"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
