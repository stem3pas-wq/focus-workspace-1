import React, { useState } from 'react';
import { 
  BarChart2, 
  PieChart, 
  TrendingUp, 
  AlertTriangle
} from 'lucide-react';
import { FocusSession } from '../types';

interface ReportsTabProps {
  sessions: FocusSession[];
}

export default function ReportsTab({ sessions }: ReportsTabProps) {
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  const completedSessions = sessions.filter(s => s.completed);

  // ==========================================
  // 1. Weekly Progress calculations
  // ==========================================
  const now = new Date();
  const last7DaysData = Array.from({ length: 7 }).map((_, i) => {
    const day = new Date(now.getTime() - (6 - i) * 24 * 60 * 60 * 1000);
    const dayStr = day.toDateString();
    
    // Day label: "Mon", "Tue" etc.
    const label = day.toLocaleDateString(undefined, { weekday: 'short' });
    const fullDateLabel = day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

    // Filter completed sessions for this specific day
    const daySessions = completedSessions.filter(s => new Date(s.startTime).toDateString() === dayStr);
    const totalMinutes = daySessions.reduce((sum, s) => sum + s.durationMinutes, 0);

    return {
      label,
      fullDateLabel,
      minutes: totalMinutes,
      sessionCount: daySessions.length,
    };
  });

  const maxMinutes = Math.max(...last7DaysData.map(d => d.minutes), 60); // min ceiling of 60m for scale

  // ==========================================
  // 2. Category Allocations calculations
  // ==========================================
  const categoriesList = ['Coding', 'Study', 'Work', 'Wellness', 'General'];
  const categoryAllocations = categoriesList.map(cat => {
    const catSessions = completedSessions.filter(s => s.category === cat);
    const minutes = catSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    return {
      name: cat,
      minutes,
      count: catSessions.length,
    };
  }).filter(c => c.minutes > 0);

  const grandTotalMinutes = categoryAllocations.reduce((sum, c) => sum + c.minutes, 0);

  // ==========================================
  // 3. Productivity Metrics
  // ==========================================
  const todayStr = new Date().toDateString();
  const todaySessions = completedSessions.filter(s => new Date(s.startTime).toDateString() === todayStr);
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.durationMinutes, 0);

  // Weekly total minutes
  const weeklyTotalMinutes = last7DaysData.reduce((sum, d) => sum + d.minutes, 0);
  const weeklyAverageMinutes = Math.round(weeklyTotalMinutes / 7);

  // ==========================================
  // 4. Custom Segmented Circle calculations for Donut Chart
  // ==========================================
  // SVG size is 160x160. Radius is 60. Center is 80,80. Circumference is 2 * pi * 60 = 376.99
  const radius = 55;
  const circumference = 2 * Math.PI * radius;
  let accumulatedAngle = -90; // Start at top 12 o'clock

  const colorClassesMap: Record<string, string> = {
    Coding: '#6366f1', // indigo-500
    Study: '#f59e0b',  // amber-500
    Work: '#10b981',   // emerald-500
    Wellness: '#f43f5e', // rose-500
    General: '#737373',  // neutral-500
  };

  const donutSlices = categoryAllocations.map(cat => {
    const pct = grandTotalMinutes > 0 ? cat.minutes / grandTotalMinutes : 0;
    const strokeDashoffset = circumference * (1 - pct);
    const strokeDasharray = `${circumference * pct} ${circumference}`;
    const startAngle = accumulatedAngle;
    accumulatedAngle += pct * 360;

    return {
      name: cat.name,
      pct: Math.round(pct * 100),
      minutes: cat.minutes,
      color: colorClassesMap[cat.name] || '#737373',
      strokeDasharray,
      strokeDashoffset: circumference * -pct, // Accumulate negative offsets
    };
  });

  return (
    <div id="reports-section" className="flex flex-col gap-8">
      
      {/* Bento Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-2xl p-5 shadow-sm">
          <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">Today's Focus</p>
          <h4 className="text-2xl font-bold text-neutral-800 dark:text-neutral-100 mt-1 flex items-baseline gap-1">
            {todayMinutes} <span className="text-xs font-semibold text-neutral-400">mins</span>
          </h4>
          <p className="text-[10px] text-emerald-500 font-bold mt-1.5 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            {todaySessions.length} sessions logged today
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-2xl p-5 shadow-sm">
          <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">Weekly Output</p>
          <h4 className="text-2xl font-bold text-neutral-800 dark:text-neutral-100 mt-1 flex items-baseline gap-1">
            {Math.floor(weeklyTotalMinutes / 60)}h {weeklyTotalMinutes % 60}m
          </h4>
          <p className="text-[10px] text-neutral-400 mt-1.5 font-medium">
            Over the past 7 days
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-2xl p-5 shadow-sm">
          <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">Daily Average</p>
          <h4 className="text-2xl font-bold text-neutral-800 dark:text-neutral-100 mt-1 flex items-baseline gap-1">
            {weeklyAverageMinutes} <span className="text-xs font-semibold text-neutral-400">mins</span>
          </h4>
          <p className="text-[10px] text-neutral-400 mt-1.5 font-medium">
            Target: {grandTotalMinutes > 0 ? 'Consistent progress' : 'No focus sessions'}
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-2xl p-5 shadow-sm">
          <p className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">Focus Efficiency</p>
          <h4 className="text-2xl font-bold text-neutral-800 dark:text-neutral-100 mt-1">
            {sessions.length > 0 ? Math.round((completedSessions.length / sessions.length) * 100) : 100}%
          </h4>
          <p className="text-[10px] text-neutral-400 mt-1.5 font-medium">
            Completion vs cancellation ratio
          </p>
        </div>

      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* CHART 1: Focus Minutes Last 7 Days */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-3xl p-6 shadow-sm flex flex-col h-96">
          <h3 className="font-sans font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 mb-2 text-sm">
            <BarChart2 className="w-4 h-4 text-[var(--accent-primary)]" /> Focus Allocation (Past 7 Days)
          </h3>
          <p className="text-xs text-neutral-400 mb-6">Bar heights map accumulated focus minutes per day. Hover for specifics.</p>
          
          {/* Custom SVG Bar Chart */}
          <div className="flex-1 flex items-end justify-between gap-3 px-2">
            {last7DaysData.map((day, idx) => {
              const barHeightPct = `${(day.minutes / maxMinutes) * 80}%`; // Cap bar height at 80% to leave space for labels
              const isHovered = hoveredBarIndex === idx;

              return (
                <div 
                  key={day.label} 
                  className="flex-1 flex flex-col items-center group relative cursor-pointer"
                  onMouseEnter={() => setHoveredBarIndex(idx)}
                  onMouseLeave={() => setHoveredBarIndex(null)}
                >
                  {/* Tooltip */}
                  {isHovered && (
                    <div className="absolute bottom-full mb-2 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-[10px] font-bold p-2 rounded-lg shadow-md z-10 text-center whitespace-nowrap">
                      <p>{day.fullDateLabel}</p>
                      <p className="text-[var(--accent-primary)] mt-0.5">{day.minutes} mins • {day.sessionCount} sessions</p>
                    </div>
                  )}

                  {/* SVG/CSS Bar */}
                  <div className="w-full bg-neutral-50 dark:bg-neutral-800/40 rounded-t-xl h-48 flex items-end overflow-hidden border border-transparent group-hover:border-neutral-200 dark:group-hover:border-neutral-700">
                    <div 
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        isHovered 
                          ? 'bg-[var(--accent-primary)]' 
                          : 'bg-[var(--accent-primary)]/40 dark:bg-[var(--accent-primary)]/25'
                      }`}
                      style={{ height: barHeightPct }}
                    />
                  </div>

                  {/* Day Label */}
                  <span className="text-xs font-bold text-neutral-600 dark:text-neutral-400 mt-2.5">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* CHART 2: Category Distribution */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-3xl p-6 shadow-sm flex flex-col h-96">
          <h3 className="font-sans font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 mb-2 text-sm">
            <PieChart className="w-4 h-4 text-[var(--accent-primary)]" /> Category Breakdown
          </h3>
          <p className="text-xs text-neutral-400 mb-6">Percentage allocation of focused time blocks by category tags.</p>

          {grandTotalMinutes === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <PieChart className="w-12 h-12 text-neutral-200 dark:text-neutral-700 mb-2" />
              <p className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">No category statistics available</p>
              <p className="text-[10px] text-neutral-400 mt-0.5">Stats will render as soon as a focused session completes.</p>
            </div>
          ) : (
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              
              {/* Donut SVG Ring */}
              <div className="sm:col-span-5 flex justify-center relative">
                <svg width="140" height="140" viewBox="0 0 140 140" className="transform rotate-0">
                  {/* Background Track */}
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="transparent"
                    className="stroke-neutral-50 dark:stroke-neutral-800"
                    strokeWidth="12"
                  />
                  {/* Segment Slices */}
                  {donutSlices.map((slice, i) => {
                    // Cumulative dash offset
                    const previousSlicesSumPct = donutSlices.slice(0, i).reduce((sum, s) => sum + s.pct, 0) / 100;
                    const offset = circumference * -previousSlicesSumPct - (circumference * 0.25); // subtract 0.25 to start at 12 o'clock

                    return (
                      <circle
                        key={slice.name}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth="14"
                        strokeDasharray={slice.strokeDasharray}
                        strokeDashoffset={offset}
                        className="transition-all duration-300 cursor-pointer"
                        onMouseEnter={() => setHoveredSlice(slice.name)}
                        onMouseLeave={() => setHoveredSlice(null)}
                        strokeLinecap={slice.pct > 3 ? 'round' : 'butt'}
                      />
                    );
                  })}
                </svg>

                {/* Inner label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-bold text-neutral-800 dark:text-neutral-100">
                    {grandTotalMinutes}
                  </span>
                  <span className="text-[9px] text-neutral-400 font-bold uppercase">Total Mins</span>
                </div>
              </div>

              {/* Legends list */}
              <div className="sm:col-span-7 flex flex-col gap-2.5">
                {donutSlices.map(slice => {
                  const isHovered = hoveredSlice === slice.name;
                  return (
                    <div 
                      key={slice.name}
                      onMouseEnter={() => setHoveredSlice(slice.name)}
                      onMouseLeave={() => setHoveredSlice(null)}
                      className={`p-2 rounded-xl flex items-center justify-between transition-colors border ${
                        isHovered 
                          ? 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700' 
                          : 'border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: slice.color }} />
                        <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300 truncate">
                          {slice.name}
                        </span>
                      </div>
                      <div className="text-right text-xs">
                        <span className="font-extrabold text-neutral-800 dark:text-neutral-100">{slice.pct}%</span>
                        <span className="text-neutral-400 font-semibold ml-2">({slice.minutes}m)</span>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          )}
        </div>

      </div>

      {/* Interruption & Early Termination Friction Insights */}
      {(() => {
        const interruptedSessions = sessions.filter(s => !s.completed);
        if (interruptedSessions.length === 0) return null;

        const reasonCounts: Record<string, number> = {};
        interruptedSessions.forEach(s => {
          const reason = s.interruptionReason || 'Uncategorized';
          reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
        });

        const sortedReasons = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1]);

        return (
          <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-5 border-b border-neutral-50 dark:border-neutral-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 border border-rose-100 dark:border-rose-900/60">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-sans font-extrabold text-neutral-800 dark:text-neutral-100 text-sm">
                    Early Interruption & Distraction Log
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {interruptedSessions.length} total sessions stopped early. Analyzing causes helps prevent future focus leaks.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-rose-500 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 rounded-lg border border-rose-100 dark:border-rose-900/50">
                {interruptedSessions.length} Interrupted
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sortedReasons.map(([reason, count]) => {
                const pct = Math.round((count / interruptedSessions.length) * 100);
                return (
                  <div 
                    key={reason}
                    className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-100 dark:border-neutral-800 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-neutral-700 dark:text-neutral-200 truncate" title={reason}>
                        {reason}
                      </span>
                      <span className="text-rose-500 font-extrabold text-[11px]">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-700 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-rose-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

    </div>
  );
}
