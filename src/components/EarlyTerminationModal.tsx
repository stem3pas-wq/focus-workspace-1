import React, { useState, useEffect, useRef } from 'react';
import { 
  AlertTriangle, 
  Play, 
  Square, 
  X, 
  Clock, 
  Check,
  Sparkles,
  Zap,
  Smartphone,
  Flame,
  Coffee,
  MessageCircle,
  CheckCircle2,
  Brain
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface QuickReason {
  id: string;
  label: string;
  emoji: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
  activeClass: string;
}

export const QUICK_TERMINATION_REASONS: QuickReason[] = [
  {
    id: 'lost_focus',
    label: 'Lost Focus',
    emoji: '🎯',
    icon: Brain,
    colorClass: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900/60',
    activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/30'
  },
  {
    id: 'distraction',
    label: 'Distraction (Social Media)',
    emoji: '📱',
    icon: Smartphone,
    colorClass: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60',
    activeClass: 'bg-amber-600 text-white border-amber-600 shadow-md shadow-amber-600/30'
  },
  {
    id: 'urgent_task',
    label: 'Urgent Task',
    emoji: '⚡',
    icon: Zap,
    colorClass: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60',
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-600/30'
  },
  {
    id: 'fatigue',
    label: 'Fatigue / Needed Break',
    emoji: '😴',
    icon: Coffee,
    colorClass: 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-900/60',
    activeClass: 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/30'
  },
  {
    id: 'call_person',
    label: 'Phone Call / Person',
    emoji: '💬',
    icon: MessageCircle,
    colorClass: 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900/60',
    activeClass: 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/30'
  },
  {
    id: 'completed_early',
    label: 'Finished Goal Early',
    emoji: '🏁',
    icon: CheckCircle2,
    colorClass: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60',
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/30'
  }
];

interface EarlyTerminationModalProps {
  isOpen: boolean;
  timerModeLabel: string;
  elapsedMinutes: number;
  remainingMinutes: number;
  activeTaskTitle?: string;
  onCancelAndResume: () => void;
  onSubmitAndEnd: (reason: string, details?: string) => void;
}

export const EarlyTerminationModal: React.FC<EarlyTerminationModalProps> = ({
  isOpen,
  timerModeLabel,
  elapsedMinutes,
  remainingMinutes,
  activeTaskTitle,
  onCancelAndResume,
  onSubmitAndEnd,
}) => {
  const [selectedReasonId, setSelectedReasonId] = useState<string | null>(null);
  const [oneLineNote, setOneLineNote] = useState<string>('');
  const noteInputRef = useRef<HTMLInputElement | null>(null);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedReasonId(null);
      setOneLineNote('');
    }
  }, [isOpen]);

  // Esc key resumes countdown
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onCancelAndResume();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancelAndResume]);

  if (!isOpen) return null;

  const selectedObj = QUICK_TERMINATION_REASONS.find(r => r.id === selectedReasonId);
  const canSubmit = selectedReasonId !== null || oneLineNote.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    const reasonLabel = selectedObj 
      ? `${selectedObj.emoji} ${selectedObj.label}` 
      : 'Early Interruption';
    
    onSubmitAndEnd(reasonLabel, oneLineNote.trim() || undefined);
  };

  const handleSelectReason = (id: string) => {
    if (selectedReasonId === id) {
      setSelectedReasonId(null);
    } else {
      setSelectedReasonId(id);
    }
  };

  const totalMinutes = elapsedMinutes + remainingMinutes || 25;
  const progressPercent = Math.min(100, Math.round((elapsedMinutes / totalMinutes) * 100));

  return (
    <AnimatePresence>
      <div 
        id="early-termination-interception-modal"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onCancelAndResume();
          }
        }}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 16 }}
          transition={{ type: 'spring', damping: 26, stiffness: 360 }}
          className="relative w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200/90 dark:border-neutral-800 rounded-[28px] shadow-2xl overflow-hidden text-neutral-900 dark:text-neutral-100 flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          
          {/* Top Tonal Accent Bar */}
          <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-500" />

          {/* Modal Header */}
          <div className="p-6 pb-2 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <h3 className="font-sans font-black text-xl text-neutral-900 dark:text-white tracking-tight">
                  Pause & Reflect
                </h3>
              </div>
              <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mt-1">
                Why are you stopping early?
              </p>
            </div>

            <button
              id="btn-close-early-termination-modal"
              type="button"
              onClick={onCancelAndResume}
              className="p-2 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              title="Resume session"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Visual Mini Progress Bar */}
          <div className="px-6 py-2">
            <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-medium">
                <Clock className="w-3.5 h-3.5 text-neutral-400" />
                <span>{timerModeLabel}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">{elapsedMinutes}m completed</span>
                <span className="text-neutral-300 dark:text-neutral-600">•</span>
                <span className="text-neutral-400 font-mono">{remainingMinutes}m left</span>
              </div>
            </div>

            {/* Split Comparison Progress Bar */}
            <div className="w-full h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden mt-2">
              <div 
                className="h-full bg-gradient-to-r from-emerald-500 to-amber-500 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Quick-Reason Chips (Single Select) */}
          <form onSubmit={handleSubmit} className="p-6 pt-3 space-y-4">
            
            <div className="flex flex-wrap gap-2">
              {QUICK_TERMINATION_REASONS.map(reason => {
                const isSelected = selectedReasonId === reason.id;
                return (
                  <button
                    key={reason.id}
                    type="button"
                    onClick={() => handleSelectReason(reason.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 select-none active:scale-95 cursor-pointer ${
                      isSelected
                        ? reason.activeClass
                        : `${reason.colorClass} hover:opacity-90`
                    }`}
                  >
                    <span>{reason.emoji}</span>
                    <span>{reason.label}</span>
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                );
              })}
            </div>

            {/* 1-Line Sleek Note Field */}
            <div>
              <input
                ref={noteInputRef}
                id="early-termination-notes-input"
                type="text"
                maxLength={120}
                value={oneLineNote}
                onChange={(e) => setOneLineNote(e.target.value)}
                placeholder="Add a quick thought... (Optional)"
                className="w-full px-4 py-2.5 text-xs font-medium rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700/80 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
              />
            </div>

            {/* Action Buttons (Material You Pill Buttons) */}
            <div className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5">
              
              {/* Secondary: Resume Focus Session */}
              <button
                id="btn-resume-session"
                type="button"
                onClick={onCancelAndResume}
                className="w-full sm:w-auto px-5 py-3 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 text-xs font-extrabold transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Resume Focus Session</span>
              </button>

              {/* Primary: Log & End Session */}
              <button
                id="btn-submit-end-session"
                type="submit"
                disabled={!canSubmit}
                className={`w-full sm:w-auto px-6 py-3 rounded-full text-xs font-black transition-all flex items-center justify-center gap-2 shadow-sm ${
                  canSubmit
                    ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/25 active:scale-95 cursor-pointer'
                    : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-600 cursor-not-allowed'
                }`}
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Log & End Session</span>
              </button>

            </div>

          </form>

        </motion.div>
      </div>
    </AnimatePresence>
  );
};
