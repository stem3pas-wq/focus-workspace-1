import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  Play, 
  Sparkles,
  ChevronDown,
  ChevronRight,
  Circle,
  CheckCircle2,
  Star,
  Calendar,
  RefreshCw,
  ListTodo,
  LogOut,
  User,
  AlertCircle,
  X,
  CornerDownRight,
  Clock,
  Filter,
  CheckCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Task, TaskPriority, TaskStatus } from '../types';
import { googleSignIn, initAuth, logoutGoogle, getAccessToken } from '../lib/googleAuth';
import { googleTasksApi, GoogleTaskList, GoogleTask } from '../lib/googleTasksService';

interface TasksTabProps {
  tasks: Task[];
  activeTaskId: string | null;
  onAddTask: (task: Omit<Task, 'id' | 'createdAt'>) => void;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onSetActiveTask: (taskId: string) => void;
  onClearActiveTask: () => void;
}

export default function TasksTab({
  tasks,
  activeTaskId,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onSetActiveTask,
  onClearActiveTask
}: TasksTabProps) {
  // Google Tasks Auth & Sync State
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Google Tasks Remote Data
  const [googleLists, setGoogleLists] = useState<GoogleTaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('@default');
  const [googleTasks, setGoogleTasks] = useState<GoogleTask[]>([]);

  // UI Views & Filters
  const [activeView, setActiveView] = useState<'my_tasks' | 'starred' | 'all'>('my_tasks');
  const [showCompleted, setShowCompleted] = useState<boolean>(true);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Quick Add State
  const [quickTitle, setQuickTitle] = useState('');
  const [quickNotes, setQuickNotes] = useState('');
  const [quickDueDate, setQuickDueDate] = useState('');
  const [quickStarred, setQuickStarred] = useState(false);
  const [isQuickAddExpanded, setIsQuickAddExpanded] = useState(false);

  // Edit Task State
  const [editingTask, setEditingTask] = useState<GoogleTask | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editDueDate, setEditDueDate] = useState('');

  // Delete Confirmation Modal State (Mandatory for Workspace destructive actions)
  const [deleteModalTask, setDeleteModalTask] = useState<{ id: string; title: string } | null>(null);
  const [showClearCompletedConfirm, setShowClearCompletedConfirm] = useState(false);

  // New List Modal State
  const [isNewListOpen, setIsNewListOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');

  // Initialize Auth on component mount
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setUserEmail(user.email);
        setUserName(user.displayName);
        setUserPhoto(user.photoURL);
        setIsConnected(true);
        loadGoogleData(token);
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

  // Fetch Google Tasks lists and tasks
  const loadGoogleData = async (token?: string) => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      const accessToken = token || (await getAccessToken());
      if (!accessToken) {
        setIsConnected(false);
        setIsSyncing(false);
        return;
      }

      const lists = await googleTasksApi.getTaskLists(accessToken);
      setGoogleLists(lists);

      let currentListId = selectedListId;
      if (currentListId === '@default' && lists.length > 0) {
        currentListId = lists[0].id;
        setSelectedListId(currentListId);
      }

      if (currentListId) {
        const fetchedTasks = await googleTasksApi.getTasks(accessToken, currentListId);
        setGoogleTasks(fetchedTasks);
      }
    } catch (err: any) {
      console.error('Failed to load Google Tasks:', err);
      setSyncError(err.message || 'Failed to sync with Google Tasks');
    } finally {
      setIsSyncing(false);
    }
  };

  // Handle Google Sign In
  const handleGoogleConnect = async () => {
    setIsLoading(true);
    setSyncError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUserEmail(result.user.email);
        setUserName(result.user.displayName);
        setUserPhoto(result.user.photoURL);
        setIsConnected(true);
        await loadGoogleData(result.accessToken);
      }
    } catch (err: any) {
      console.error('Google Sign in error:', err);
      setSyncError(err.message || 'Failed to connect Google account');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleDisconnect = async () => {
    await logoutGoogle();
    setIsConnected(false);
    setUserEmail(null);
    setGoogleTasks([]);
    setGoogleLists([]);
  };

  // Handle Quick Add Task
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;

    if (isConnected) {
      setIsSyncing(true);
      try {
        const token = await getAccessToken();
        if (token) {
          const newTask = await googleTasksApi.createTask(token, selectedListId, {
            title: quickTitle.trim(),
            notes: quickNotes.trim() || undefined,
            due: quickDueDate ? new Date(quickDueDate).toISOString() : undefined,
          });

          if (quickStarred) {
            // Store locally as starred
            newTask.starred = true;
            newTask.isStarred = true;
          }

          setGoogleTasks(prev => [newTask, ...prev]);

          // Also update local parent state so focus timer can use it
          onAddTask({
            title: quickTitle.trim(),
            description: quickNotes.trim(),
            priority: quickStarred ? 'high' : 'medium',
            estimatedPomodoros: 2,
            completedPomodoros: 0,
            status: 'todo',
            starred: quickStarred,
            isStarred: quickStarred,
            dueDate: quickDueDate,
            googleTaskId: newTask.id,
            listId: selectedListId,
          });
        }
      } catch (err: any) {
        setSyncError('Could not save to Google Tasks. ' + err.message);
      } finally {
        setIsSyncing(false);
      }
    } else {
      // Offline / Local task creation fallback
      onAddTask({
        title: quickTitle.trim(),
        description: quickNotes.trim(),
        priority: quickStarred ? 'high' : 'medium',
        estimatedPomodoros: 2,
        completedPomodoros: 0,
        status: 'todo',
        starred: quickStarred,
        isStarred: quickStarred,
        dueDate: quickDueDate,
      });
    }

    // Reset Form
    setQuickTitle('');
    setQuickNotes('');
    setQuickDueDate('');
    setQuickStarred(false);
    setIsQuickAddExpanded(false);
  };

  // Toggle Task Completion
  const handleToggleComplete = async (gTask: GoogleTask) => {
    const isCompleted = gTask.status === 'completed';
    const newStatus = isCompleted ? 'needsAction' : 'completed';

    // Optimistic UI update
    setGoogleTasks(prev =>
      prev.map(t =>
        t.id === gTask.id
          ? {
              ...t,
              status: newStatus,
              completed: newStatus === 'completed' ? new Date().toISOString() : undefined,
            }
          : t
      )
    );

    if (isConnected) {
      try {
        const token = await getAccessToken();
        if (token) {
          await googleTasksApi.updateTask(token, selectedListId, gTask.id, {
            status: newStatus,
          });
        }
      } catch (err: any) {
        console.error('Error updating task in Google Tasks:', err);
        setSyncError('Failed to update Google Task status');
        // Rollback
        loadGoogleData();
      }
    }

    // Sync to local tasks if matches
    const matchingLocal = tasks.find(t => t.id === gTask.id || t.googleTaskId === gTask.id || t.title === gTask.title);
    if (matchingLocal) {
      onUpdateTask({
        ...matchingLocal,
        status: newStatus === 'completed' ? 'completed' : 'todo',
      });
    }
  };

  // Toggle Star
  const handleToggleStar = async (taskId: string) => {
    setGoogleTasks(prev =>
      prev.map(t => {
        if (t.id === taskId) {
          const nextVal = !(t.isStarred ?? t.starred);
          return { ...t, starred: nextVal, isStarred: nextVal };
        }
        return t;
      })
    );
    const matchingLocal = tasks.find(t => t.id === taskId || t.googleTaskId === taskId);
    if (matchingLocal) {
      const nextVal = !(matchingLocal.isStarred ?? matchingLocal.starred);
      onUpdateTask({
        ...matchingLocal,
        starred: nextVal,
        isStarred: nextVal,
        priority: nextVal ? 'high' : 'medium',
      });
    }
  };

  // Perform Task Delete (Triggered after confirmation modal)
  const confirmDeleteTask = async () => {
    if (!deleteModalTask) return;
    const { id, title } = deleteModalTask;

    // Optimistic remove from googleTasks state
    setGoogleTasks(prev => prev.filter(t => t.id !== id));
    setDeleteModalTask(null);

    // Sync to parent local tasks state
    const localMatch = tasks.find(t => t.id === id || t.googleTaskId === id || t.title === title);
    const targetLocalId = localMatch ? localMatch.id : id;

    onDeleteTask(targetLocalId);
    if (activeTaskId === targetLocalId || activeTaskId === id) {
      onClearActiveTask();
    }

    if (isConnected) {
      try {
        const token = await getAccessToken();
        if (token) {
          await googleTasksApi.deleteTask(token, selectedListId, id);
        }
      } catch (err: any) {
        console.error('Error deleting task:', err);
        setSyncError('Failed to delete task from Google Tasks');
        loadGoogleData();
      }
    }
  };

  // Clear Completed Tasks
  const confirmClearCompleted = async () => {
    setShowClearCompletedConfirm(false);

    // Optimistic remove from googleTasks state
    setGoogleTasks(prev => prev.filter(t => t.status !== 'completed'));

    // Remove all completed local tasks from parent state
    const completedTasks = tasks.filter(t => t.status === 'completed');
    completedTasks.forEach(t => {
      onDeleteTask(t.id);
      if (activeTaskId === t.id) {
        onClearActiveTask();
      }
    });

    if (isConnected) {
      try {
        const token = await getAccessToken();
        if (token) {
          await googleTasksApi.clearCompletedTasks(token, selectedListId);
        }
      } catch (err: any) {
        console.error('Error clearing completed tasks:', err);
        setSyncError('Failed to clear completed tasks');
        loadGoogleData();
      }
    }
  };

  // Create New Task List in Google Tasks
  const handleCreateNewList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;

    if (isConnected) {
      try {
        const token = await getAccessToken();
        if (token) {
          const newList = await googleTasksApi.createTaskList(token, newListTitle.trim());
          setGoogleLists(prev => [...prev, newList]);
          setSelectedListId(newList.id);
          setGoogleTasks([]);
        }
      } catch (err: any) {
        setSyncError('Failed to create new list in Google Tasks');
      }
    }
    setNewListTitle('');
    setIsNewListOpen(false);
  };

  // Helper to check if task is starred
  const isTaskStarred = (task: { isStarred?: boolean; starred?: boolean }) => {
    return task.isStarred === true || task.starred === true;
  };

  // Filter Tasks for rendering based on active TASK LISTS tab
  const activeTasksList = isConnected
    ? googleTasks.filter(t => {
        if (activeView === 'starred') {
          return isTaskStarred(t) && t.status !== 'completed';
        }
        return t.status !== 'completed';
      })
    : tasks
        .filter(t => {
          if (activeView === 'starred') {
            return isTaskStarred(t) && t.status !== 'completed';
          }
          return t.status !== 'completed';
        })
        .map(t => ({
          id: t.id,
          title: t.title,
          notes: t.description,
          status: (t.status === 'completed' ? 'completed' : 'needsAction') as 'needsAction' | 'completed',
          starred: isTaskStarred(t),
          isStarred: isTaskStarred(t),
          due: t.dueDate,
        }));

  const completedTasksList = isConnected
    ? googleTasks.filter(t => {
        if (activeView === 'starred') {
          return isTaskStarred(t) && t.status === 'completed';
        }
        return t.status === 'completed';
      })
    : tasks
        .filter(t => {
          if (activeView === 'starred') {
            return isTaskStarred(t) && t.status === 'completed';
          }
          return t.status === 'completed';
        })
        .map(t => ({
          id: t.id,
          title: t.title,
          notes: t.description,
          status: 'completed' as const,
          starred: isTaskStarred(t),
          isStarred: isTaskStarred(t),
          due: t.dueDate,
        }));

  const activeListObj = googleLists.find(l => l.id === selectedListId) || {
    id: '@default',
    title: 'My Tasks',
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6 font-sans">
      
      {/* GOOGLE TASKS BRANDED HEADER BAR */}
      <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200/70 dark:border-neutral-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        
        <div className="flex items-center gap-3">
          {/* Google Tasks Logo Icon */}
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
            <Check className="w-6 h-6 stroke-[3]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 font-sans">
                Google Tasks
              </h2>
              {isConnected && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800/40">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                  Connected
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {isConnected 
                ? `Synced with Google account: ${userEmail || 'stempas57@gmail.com'}`
                : 'Connect to sync your tasks directly across Google Workspace'}
            </p>
          </div>
        </div>

        {/* ACCOUNT STATUS & ACTIONS */}
        <div className="flex items-center gap-3 self-end sm:self-center">
          {isConnected ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => loadGoogleData()}
                disabled={isSyncing}
                title="Sync Google Tasks"
                className="p-2.5 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-blue-600' : ''}`} />
              </button>

              <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200/60 dark:border-neutral-700/50">
                {userPhoto ? (
                  <img src={userPhoto} alt="Google Avatar" className="w-6 h-6 rounded-full" />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {(userName || userEmail || 'G')[0].toUpperCase()}
                  </div>
                )}
                <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 max-w-[120px] truncate">
                  {userName || userEmail}
                </span>
                <button
                  onClick={handleGoogleDisconnect}
                  title="Disconnect Google account"
                  className="text-neutral-400 hover:text-red-500 transition-colors ml-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            /* OFFICIAL "SIGN IN WITH GOOGLE" BUTTON */
            <button
              onClick={handleGoogleConnect}
              disabled={isLoading}
              className="gsi-material-button inline-flex items-center gap-2 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-750 text-neutral-700 dark:text-neutral-200 px-4 py-2 rounded-2xl text-xs font-medium shadow-sm transition-all"
            >
              <svg className="w-4 h-4" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
              <span>{isLoading ? 'Connecting...' : 'Connect Google Tasks'}</span>
            </button>
          )}
        </div>
      </div>

      {/* SYNC ERROR BANNER */}
      {syncError && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-4 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>{syncError}</span>
          </div>
          <button onClick={() => setSyncError(null)} className="text-amber-600 hover:text-amber-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MAIN GOOGLE TASKS CONTAINER */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        
        {/* LEFT NAV / LIST SELECTOR */}
        <div className="md:col-span-4 flex flex-col gap-4">
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/70 dark:border-neutral-800 shadow-sm">
            <div className="flex items-center justify-between mb-4 px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">Task Lists</span>
              {isConnected && (
                <button
                  onClick={() => setIsNewListOpen(true)}
                  className="p-1 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors text-xs font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>List</span>
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1">
              {/* STARRED VIEW TAB */}
              <button
                id="task-list-starred"
                onClick={() => {
                  setActiveView('starred');
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-medium transition-all ${
                  activeView === 'starred'
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold shadow-xs'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <Star className={`w-4 h-4 ${activeView === 'starred' ? 'fill-amber-400 text-amber-400' : 'text-neutral-400'}`} />
                <span className="flex-1 text-left">Starred</span>
                <span className="text-[10px] font-mono opacity-60">
                  {isConnected 
                    ? googleTasks.filter(t => isTaskStarred(t)).length 
                    : tasks.filter(t => isTaskStarred(t)).length}
                </span>
              </button>

              {/* LISTS FROM GOOGLE TASKS */}
              {isConnected && googleLists.length > 0 ? (
                googleLists.map(list => (
                  <button
                    key={list.id}
                    id={`task-list-${list.id}`}
                    onClick={() => {
                      setSelectedListId(list.id);
                      setActiveView('my_tasks');
                      const token = getAccessToken();
                      token.then(t => t && loadGoogleData(t));
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-medium transition-all ${
                      selectedListId === list.id && activeView === 'my_tasks'
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold shadow-xs'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <ListTodo className="w-4 h-4 text-blue-600" />
                    <span className="flex-1 text-left truncate">{list.title}</span>
                  </button>
                ))
              ) : (
                <button
                  id="task-list-my-tasks"
                  onClick={() => setActiveView('my_tasks')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-medium transition-all ${
                    activeView === 'my_tasks'
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold shadow-xs'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  <ListTodo className="w-4 h-4 text-blue-600" />
                  <span className="flex-1 text-left">My Tasks</span>
                  <span className="text-[10px] font-mono opacity-60">
                    {isConnected ? googleTasks.length : tasks.length}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* CONNECT PROMO OR STATS */}
          {!isConnected && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50/50 dark:from-neutral-900 dark:to-blue-950/30 rounded-3xl p-5 border border-blue-100 dark:border-blue-900/40">
              <h4 className="text-xs font-bold text-blue-900 dark:text-blue-200 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-600" />
                Google Workspace Sync
              </h4>
              <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mb-3 leading-relaxed">
                Connect your account to access your official Google Tasks inside this app and sync across Gmail, Google Calendar, and Android/iOS.
              </p>
              <button
                onClick={handleGoogleConnect}
                className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-medium transition-colors shadow-sm"
              >
                Sign in with Google
              </button>
            </div>
          )}
        </div>

        {/* RIGHT: TASK BOARD & GOOGLE TASKS LIST */}
        <div className="md:col-span-8 flex flex-col gap-4">
          
          {/* TOP BAR / QUICK ADD TASK (+ Add a task) */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-4 border border-neutral-200/70 dark:border-neutral-800 shadow-sm">
            <form onSubmit={handleCreateTask} className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsQuickAddExpanded(!isQuickAddExpanded)}
                  className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-full transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
                <input
                  type="text"
                  value={quickTitle}
                  onChange={e => {
                    setQuickTitle(e.target.value);
                    if (!isQuickAddExpanded) setIsQuickAddExpanded(true);
                  }}
                  onFocus={() => setIsQuickAddExpanded(true)}
                  placeholder="Add a task"
                  className="flex-1 text-sm bg-transparent border-none outline-none text-neutral-800 dark:text-neutral-100 placeholder-neutral-400 font-medium"
                />
                {quickTitle.trim() && (
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-full shadow-sm transition-colors"
                  >
                    Save
                  </button>
                )}
              </div>

              {/* EXPANDED TASK DETAILS OPTIONS */}
              <AnimatePresence>
                {isQuickAddExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden flex flex-col gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800"
                  >
                    <textarea
                      value={quickNotes}
                      onChange={e => setQuickNotes(e.target.value)}
                      placeholder="Add details / notes"
                      rows={2}
                      className="w-full text-xs p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700/80 outline-none focus:ring-1 focus:ring-blue-500 text-neutral-800 dark:text-neutral-200 resize-none"
                    />

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        {/* Due Date Input */}
                        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full text-xs text-neutral-600 dark:text-neutral-300">
                          <Calendar className="w-3.5 h-3.5 text-blue-600" />
                          <input
                            type="date"
                            value={quickDueDate}
                            onChange={e => setQuickDueDate(e.target.value)}
                            className="bg-transparent outline-none text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer"
                          />
                        </div>

                        {/* Star Toggle */}
                        <button
                          type="button"
                          onClick={() => setQuickStarred(!quickStarred)}
                          className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                            quickStarred
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${quickStarred ? 'fill-amber-400 text-amber-400' : ''}`} />
                          <span>Starred</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsQuickAddExpanded(false);
                            setQuickTitle('');
                          }}
                          className="px-3 py-1.5 text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={!quickTitle.trim()}
                          className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded-full transition-colors shadow-sm"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>

          {/* ACTIVE TASKS BOARD */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-5 border border-neutral-200/70 dark:border-neutral-800 shadow-sm flex flex-col gap-2 min-h-[350px]">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">
                {activeView === 'starred' ? 'Starred Tasks' : activeListObj.title}
              </h3>
              <span className="text-xs font-medium text-neutral-400">
                {activeTasksList.length} {activeView === 'starred' ? 'starred' : 'active'}
              </span>
            </div>

            {/* TASK ITEMS LIST */}
            {activeTasksList.length === 0 ? (
              <div className="flex flex-col items-center justify-center my-auto py-12 text-center">
                <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center mb-3">
                  {activeView === 'starred' ? (
                    <Star className="w-6 h-6 text-amber-400 fill-amber-400" />
                  ) : (
                    <CheckCheck className="w-6 h-6" />
                  )}
                </div>
                <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                  {activeView === 'starred' ? 'No starred tasks' : 'All tasks completed'}
                </p>
                <p className="text-xs text-neutral-400 mt-1 max-w-xs">
                  {activeView === 'starred'
                    ? 'Star tasks by clicking the star icon to highlight them here.'
                    : 'Nice work! Add a new task above to stay productive.'}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 mt-2">
                {activeTasksList.map(task => {
                  const isStarred = task.starred;
                  const hasDueDate = Boolean(task.due);

                  return (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="group flex items-start gap-3 p-3 rounded-2xl hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors border border-transparent hover:border-neutral-200/60 dark:hover:border-neutral-700/50"
                    >
                      {/* CHECKBOX (Google Tasks Blue Circle) */}
                      <button
                        onClick={() => handleToggleComplete(task as GoogleTask)}
                        className="mt-0.5 text-neutral-400 hover:text-blue-600 transition-colors flex-shrink-0"
                      >
                        <Circle className="w-5 h-5 stroke-[1.8] text-neutral-400 hover:text-blue-600" />
                      </button>

                      {/* TASK CONTENT */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100 leading-snug">
                          {task.title}
                        </p>
                        {task.notes && (
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-0.5">
                            {task.notes}
                          </p>
                        )}
                        {hasDueDate && (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 mt-1.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800/40">
                            <Calendar className="w-3 h-3" />
                            <span>{new Date(task.due!).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                          </div>
                        )}
                      </div>

                      {/* ACTIONS */}
                      <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                        {/* Star Button */}
                        <button
                          onClick={() => handleToggleStar(task.id)}
                          className="p-1.5 text-neutral-400 hover:text-amber-400 transition-colors rounded-lg"
                        >
                          <Star className={`w-4 h-4 ${isStarred ? 'fill-amber-400 text-amber-400' : ''}`} />
                        </button>

                        {/* Focus Pomodoro Trigger */}
                        <button
                          onClick={() => {
                            const localMatch = tasks.find(t => t.id === task.id || t.googleTaskId === task.id || t.title === task.title);
                            if (localMatch) {
                              onSetActiveTask(localMatch.id);
                            } else {
                              onAddTask({
                                title: task.title,
                                description: task.notes || '',
                                priority: isStarred ? 'high' : 'medium',
                                estimatedPomodoros: 2,
                                completedPomodoros: 0,
                                status: 'todo',
                                starred: isStarred,
                                isStarred: isStarred,
                                googleTaskId: task.id,
                              });
                            }
                          }}
                          title="Set as active focus task"
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors"
                        >
                          <Play className="w-4 h-4" />
                        </button>

                        {/* Delete Button (Triggers confirmation dialog) */}
                        <button
                          onClick={() => setDeleteModalTask({ id: task.id, title: task.title })}
                          title="Delete task from Google Tasks"
                          className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* COMPLETED TASKS ACCORDION */}
            {completedTasksList.length > 0 && (
              <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div className="flex items-center justify-between mb-2">
                  <button
                    onClick={() => setShowCompleted(!showCompleted)}
                    className="flex items-center gap-2 text-xs font-semibold text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors"
                  >
                    {showCompleted ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    <span>Completed ({completedTasksList.length})</span>
                  </button>

                  <button
                    onClick={() => setShowClearCompletedConfirm(true)}
                    className="text-[11px] font-medium text-neutral-400 hover:text-red-500 transition-colors"
                  >
                    Clear completed
                  </button>
                </div>

                {showCompleted && (
                  <div className="flex flex-col gap-1.5 mt-2">
                    {completedTasksList.map(task => (
                      <div
                        key={task.id}
                        className="flex items-center gap-3 p-2.5 rounded-2xl bg-neutral-50/60 dark:bg-neutral-800/30 opacity-70 hover:opacity-100 transition-opacity"
                      >
                        <button
                          onClick={() => handleToggleComplete(task as GoogleTask)}
                          className="text-blue-600 transition-colors flex-shrink-0"
                        >
                          <CheckCircle2 className="w-5 h-5 fill-blue-600 text-white" />
                        </button>
                        <span className="flex-1 text-xs text-neutral-500 dark:text-neutral-400 line-through">
                          {task.title}
                        </span>
                        <button
                          onClick={() => setDeleteModalTask({ id: task.id, title: task.title })}
                          className="text-neutral-400 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>

      {/* MANDATORY CONFIRMATION MODAL FOR DESTRUCTIVE TASK DELETION */}
      <AnimatePresence>
        {deleteModalTask && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 max-w-sm w-full shadow-xl"
            >
              <div className="w-10 h-10 rounded-2xl bg-red-100 dark:bg-red-950/50 text-red-600 flex items-center justify-center mb-4">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 mb-1">
                Delete Task?
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-5 leading-relaxed">
                Are you sure you want to delete <strong className="text-neutral-800 dark:text-neutral-200">"{deleteModalTask.title}"</strong>? This will permanently remove it from Google Tasks.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => setDeleteModalTask(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteTask}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors shadow-sm"
                >
                  Delete Task
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MANDATORY CONFIRMATION MODAL FOR CLEARING ALL COMPLETED */}
      <AnimatePresence>
        {showClearCompletedConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 max-w-sm w-full shadow-xl"
            >
              <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center mb-4">
                <AlertCircle className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 mb-1">
                Clear Completed Tasks?
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-5 leading-relaxed">
                This will remove all finished tasks from Google Tasks for this list. This action cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => setShowClearCompletedConfirm(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmClearCompleted}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 transition-colors shadow-sm"
                >
                  Clear All
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* NEW LIST MODAL */}
      <AnimatePresence>
        {isNewListOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 max-w-sm w-full shadow-xl"
            >
              <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 mb-3">
                Create New List
              </h3>
              <form onSubmit={handleCreateNewList} className="flex flex-col gap-4">
                <input
                  type="text"
                  required
                  value={newListTitle}
                  onChange={e => setNewListTitle(e.target.value)}
                  placeholder="e.g. Work Projects"
                  className="text-xs bg-neutral-50 dark:bg-neutral-800 p-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 outline-none focus:ring-1 focus:ring-blue-500 text-neutral-800 dark:text-neutral-100"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNewListOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                  >
                    Create List
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
