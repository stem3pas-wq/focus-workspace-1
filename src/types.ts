export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in_progress' | 'completed';

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  estimatedPomodoros: number;
  completedPomodoros: number;
  status: TaskStatus;
  createdAt: string;
  starred?: boolean;
  isStarred?: boolean;
  dueDate?: string;
  googleTaskId?: string;
  listId?: string;
}

export interface FocusSession {
  id: string;
  startTime: string; // ISO String
  endTime: string; // ISO String
  durationMinutes: number;
  category: string;
  taskId?: string;
  taskTitle?: string;
  completed: boolean;
  notes?: string;
  interruptionReason?: string;
  status?: 'completed' | 'interrupted' | 'failed';
  timerType?: 'pomodoro' | 'deep' | 'custom' | 'stopwatch';
  targetMinutes?: number;
}

export type JournalMood = 'great' | 'good' | 'neutral' | 'tired' | 'stressed' | 'focused';

export type DriveFileFormat = 'markdown' | 'txt' | 'doc' | 'json';
export type DriveSyncFrequency = 'realtime' | 'daily' | 'ondemand';
export type DriveAccessScope = 'read_write' | 'read_only';

export interface DriveJournalConfig {
  folderPath: string; // e.g. "My Drive/AI_Studios/Journal_Logs"
  fileFormat: DriveFileFormat;
  syncFrequency: DriveSyncFrequency;
  accessScope: DriveAccessScope;
  autoSyncOnOpen: boolean;
  autoSaveFinalized: boolean;
  folderId?: string;
  lastSyncedAt?: string;
}

export interface DriveJournalFile {
  id: string;
  name: string;
  mimeType: string;
  createdTime?: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
  iconLink?: string;
  parsedEntry?: JournalEntry;
}

export interface JournalEntry {
  id: string;
  userId?: string;
  title: string;
  content: string; // HTML or Markdown formatted content
  date: string; // "YYYY-MM-DD"
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  mood?: JournalMood;
  tags?: string[];
  wordCount?: number;
  syncedToDrive?: boolean;
  driveFileId?: string;
  lastSyncedAt?: string;
}

export interface FirestoreJournalDoc {
  userId: string;
  title: string;
  content: string;
  createdAt: any; // Firestore Timestamp
  updatedAt: any; // Firestore Timestamp
  syncedToDrive: boolean;
  driveFileId?: string | null;
  date?: string;
  mood?: string;
  tags?: string[];
  wordCount?: number;
}

export interface ScheduleEvent {
  id: string;
  title: string;
  startTime: string; // "HH:MM" 24-hour
  endTime: string; // "HH:MM" 24-hour
  category: string; // "Work" | "Study" | "Exercise" | "Wellness" | "Personal" | "Leisure" | "Sleep"
  notes?: string;
  date?: string; // "YYYY-MM-DD"
}

export interface CategoryOption {
  id: string;
  name: string;
  color: string;
  icon?: string;
}

export interface Settings {
  focusDuration: number; // in minutes
  shortBreak: number; // in minutes
  longBreak: number; // in minutes
  longBreakInterval: number; // how many focus sessions before a long break
  dailyTarget: number; // target number of focus sessions
  ambientSound: 'none' | 'rain' | 'whitenoise' | 'brownnoise' | 'forest';
  ambientVolume: number; // 0.0 to 1.0
  alarmSound: 'chime' | 'bowl' | 'digital' | 'gong' | 'harp';
  alarmVolume: number; // 0.0 to 1.0
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  theme: 'neutral' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate';
  autoPiPOnTabLeave?: boolean;
  autoClosePiPOnFocus?: boolean;
  floatingMiniPlayerEnabled?: boolean;
  earlyTerminationPromptEnabled?: boolean;
  watchModeShowSeconds?: boolean;
  watchModeAutoOpenOnStart?: boolean;
  categories?: CategoryOption[];
}

export interface ProductivityStats {
  todaySessions: number;
  todayMinutes: number;
  weekSessions: number;
  weekMinutes: number;
  streakDays: number;
  completionRate: number; // percentage
}
