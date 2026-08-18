import React, { useState } from 'react';
import { 
  Calendar, 
  Trash2, 
  Search, 
  Filter, 
  Briefcase, 
  BookOpen, 
  Heart, 
  Flame, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Sparkles,
  Database,
  SlidersHorizontal,
  ChevronRight,
  AlertTriangle,
  AlertCircle,
  Tag
} from 'lucide-react';
import { FocusSession } from '../types';
import { useTimerContext } from '../context/TimerContext';
import { DEFAULT_CATEGORIES } from '../utils';

interface HistoryTabProps {
  sessions: FocusSession[];
  onDeleteSession: (sessionId: string) => void;
  onSeedDemoData: () => void;
  onClearHistory: () => void;
}

export default function HistoryTab({
  sessions,
  onDeleteSession,
  onSeedDemoData,
  onClearHistory
}: HistoryTabProps) {
  const { categories: contextCategories } = useTimerContext();
  const categoriesList = (contextCategories && contextCategories.length > 0)
    ? contextCategories
    : DEFAULT_CATEGORIES;

  // Filters state
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterRange, setFilterRange] = useState<string>('7days'); // '7days', '30days', 'all'
  const [filterStatus, setFilterStatus] = useState<string>('all'); // 'all', 'completed', 'incomplete'

  // Calculate Date Boundaries
  const now = new Date();
  const getMinDate = () => {
    if (filterRange === '7days') return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    if (filterRange === '30days') return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return new Date(0); // Epoch start
  };

  const minDate = getMinDate();

  // Apply filters
  const filteredSessions = sessions.filter(session => {
    const sessionDate = new Date(session.startTime);
    
    // Category Filter
    if (filterCategory !== 'all' && session.category !== filterCategory) return false;
    
    // Range Filter
    if (sessionDate < minDate) return false;

    // Status Filter
    if (filterStatus === 'completed' && !session.completed) return false;
    if (filterStatus === 'incomplete' && session.completed) return false;

    return true;
  }).sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

  // Statistics calculation on filtered set
  const completedSessions = filteredSessions.filter(s => s.completed);
  const totalMinutes = completedSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const successRate = filteredSessions.length > 0 
    ? Math.round((completedSessions.length / filteredSessions.length) * 100) 
    : 100;

  // Group filtered sessions by date for display
  const groupedSessions: Record<string, FocusSession[]> = {};
  filteredSessions.forEach(session => {
    const dateObj = new Date(session.startTime);
    const dateStr = dateObj.toLocaleDateString(undefined, { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    
    // Check if it is "Today" or "Yesterday"
    const todayStr = new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const yesterdayStr = yesterday.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    let finalDateStr = dateStr;
    if (dateStr === todayStr) finalDateStr = 'Today';
    else if (dateStr === yesterdayStr) finalDateStr = 'Yesterday';

    if (!groupedSessions[finalDateStr]) {
      groupedSessions[finalDateStr] = [];
    }
    groupedSessions[finalDateStr].push(session);
  });

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this focus log?')) {
      onDeleteSession(id);
    }
  };

  const handleClearAll = () => {
    if (confirm('CRITICAL: Delete ALL historical focus sessions? This cannot be undone.')) {
      onClearHistory();
    }
  };

  return (
    <div id="history-section" className="flex flex-col gap-6">
      
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-[var(--accent-bg-subtle)] text-[var(--accent-primary)] rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">Total Focus Time</p>
            <h4 className="text-xl font-bold text-neutral-800 dark:text-neutral-100 mt-0.5">
              {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m
            </h4>
            <p className="text-[10px] text-neutral-400 mt-0.5">from {completedSessions.length} completed sessions</p>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-600 rounded-xl">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">Completion Rate</p>
            <h4 className="text-xl font-bold text-neutral-800 dark:text-neutral-100 mt-0.5">{successRate}%</h4>
            <p className="text-[10px] text-neutral-400 mt-0.5">
              {completedSessions.length} succeeded / {filteredSessions.length - completedSessions.length} skipped
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-[var(--accent-bg-subtle)] text-[var(--accent-primary)] rounded-xl">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">Timeline Window</p>
            <h4 className="text-xl font-bold text-neutral-800 dark:text-neutral-100 mt-0.5 capitalize">
              {filterRange === '7days' ? 'Last 7 Days' : filterRange === '30days' ? 'Last 30 Days' : 'Full History'}
            </h4>
            <p className="text-[10px] text-neutral-400 mt-0.5">Filtered list holds {filteredSessions.length} logs</p>
          </div>
        </div>
      </div>

      {/* Control Filters Bar */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300">
          <SlidersHorizontal className="w-4 h-4 text-[var(--accent-primary)]" />
          <span className="text-xs font-bold font-sans">Filter Focus History</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Timeline filter */}
          <div className="flex flex-col gap-1">
            <label className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider">Date Span</label>
            <select
              id="select-filter-range"
              value={filterRange}
              onChange={e => setFilterRange(e.target.value)}
              className="text-xs border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800 p-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] text-neutral-700 dark:text-neutral-300 font-semibold cursor-pointer"
            >
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
              <option value="all">All History</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="flex flex-col gap-1">
            <label className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider">Category</label>
            <select
              id="select-filter-category"
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
              className="text-xs border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800 p-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] text-neutral-700 dark:text-neutral-300 font-semibold cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categoriesList.map(cat => (
                <option key={cat.id || cat.name} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status filter */}
          <div className="flex flex-col gap-1">
            <label className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider">Status</label>
            <select
              id="select-filter-status"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="text-xs border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800 p-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] text-neutral-700 dark:text-neutral-300 font-semibold cursor-pointer"
            >
              <option value="all">All Logs</option>
              <option value="completed">Completed Only</option>
              <option value="incomplete">Incomplete Only</option>
            </select>
          </div>

          {sessions.length > 0 && (
            <div className="flex flex-col gap-1 md:ml-4 self-end">
              <button
                id="btn-clear-history"
                onClick={handleClearAll}
                className="text-xs bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/30 text-rose-600 dark:text-rose-400 font-bold px-3 py-2 rounded-xl border border-rose-100 dark:border-rose-900/40 transition-colors cursor-pointer"
              >
                Clear All Logs
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Sessions Feed */}
      {sessions.length === 0 ? (
        <div className="text-center py-12 px-6 bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-3xl shadow-sm flex flex-col items-center">
          <Calendar className="w-14 h-14 text-neutral-200 dark:text-neutral-700 mb-4" />
          <h4 className="text-lg font-bold text-neutral-800 dark:text-neutral-200">Your focus log is empty</h4>
          <p className="text-sm text-neutral-400 dark:text-neutral-500 mt-1 max-w-sm">
            Focus sessions will be automatically logged here as soon as you finish a timer countdown block.
          </p>
          <div className="flex items-center gap-3 mt-6">
            <button
              id="btn-seed-data-history"
              onClick={onSeedDemoData}
              className="flex items-center gap-2 text-xs bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <Database className="w-4 h-4" /> Seed Sample Focus History
            </button>
          </div>
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="text-center py-12 px-6 bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-3xl shadow-sm">
          <Search className="w-10 h-10 text-neutral-300 dark:text-neutral-700 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-neutral-700 dark:text-neutral-300">No logs found matching your filters</h4>
          <p className="text-xs text-neutral-400 mt-1">Try resetting the filters above or expanding the date window range.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {Object.entries(groupedSessions).map(([date, daySessions]) => (
            <div key={date} className="flex flex-col gap-2.5">
              {/* Day Header */}
              <h3 className="text-xs font-bold text-neutral-500 dark:text-neutral-400 flex items-center gap-2 px-1">
                <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                {date}
              </h3>

              {/* Day's sessions list */}
              <div className="grid grid-cols-1 gap-3">
                {daySessions.map(session => {
                  const matchedCat = categoriesList.find(
                    c => c.name.toLowerCase() === (session.category || '').toLowerCase()
                  );
                  const catColor = matchedCat?.color || '#6366f1';
                  const startTimeStr = new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  const endTimeStr = new Date(session.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                  return (
                    <div 
                      key={session.id} 
                      className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-neutral-200 dark:hover:border-neutral-700 transition-all shadow-sm relative group overflow-hidden"
                    >
                      {/* Left category strip */}
                      <div 
                        className="absolute left-0 top-0 bottom-0 w-1.5"
                        style={{
                          backgroundColor: session.completed ? catColor : '#f43f5e'
                        }} 
                      />

                      {/* Left: Metadata & description */}
                      <div className="flex items-start gap-4 flex-1 min-w-0 pl-1.5">
                        <div 
                          className="p-2.5 rounded-xl border flex-shrink-0"
                          style={{
                            backgroundColor: `${catColor}15`,
                            borderColor: `${catColor}30`,
                            color: catColor
                          }}
                        >
                          <Tag className="w-5 h-5" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span 
                              className="text-xs font-bold px-2 py-0.5 rounded-md text-neutral-800 dark:text-neutral-100"
                              style={{
                                backgroundColor: `${catColor}15`,
                                border: `1px solid ${catColor}30`
                              }}
                            >
                              {session.category || 'General'}
                            </span>
                            
                            {session.taskTitle && (
                              <>
                                <ChevronRight className="w-3 h-3 text-neutral-400" />
                                <span className="text-xs text-neutral-500 dark:text-neutral-400 font-semibold truncate max-w-xs" title={session.taskTitle}>
                                  {session.taskTitle}
                                </span>
                              </>
                            )}

                            {session.interruptionReason && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3 text-rose-500" />
                                {session.interruptionReason}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 text-[10px] text-neutral-400 mt-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{startTimeStr} - {endTimeStr}</span>
                            <span>•</span>
                            <span className="font-semibold">{session.durationMinutes} minutes</span>
                          </div>

                          {session.notes && (
                            <div className="mt-2 text-xs bg-neutral-50 dark:bg-neutral-800/45 p-2 rounded-lg border border-neutral-100 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 italic">
                              "{session.notes}"
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Success Badge & Action */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 pt-3 sm:pt-0 border-neutral-100 dark:border-neutral-800 pl-1.5">
                        {session.completed ? (
                          <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-1 rounded">
                            <CheckCircle className="w-3 h-3 fill-emerald-50 dark:fill-transparent" /> Completed
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-rose-500 bg-rose-50 dark:bg-rose-950/30 px-2 py-1 rounded" title={session.interruptionReason ? `Interrupted: ${session.interruptionReason}` : 'Timer was canceled or interrupted early'}>
                            <AlertCircle className="w-3 h-3 text-rose-500" /> Interrupted / Failed
                          </span>
                        )}

                        <button
                          id={`btn-delete-session-${session.id}`}
                          onClick={() => handleDelete(session.id)}
                          className="p-1.5 text-neutral-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors opacity-100 sm:opacity-0 group-hover:opacity-100"
                          title="Delete log item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
