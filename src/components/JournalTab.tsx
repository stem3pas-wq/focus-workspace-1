import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  BookOpen,
  AlertTriangle,
  Search,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  Clock,
  Tag,
  Smile,
  Frown,
  Meh,
  Zap,
  BatteryCharging,
  Flame,
  Cloud,
  CloudUpload,
  CloudDownload,
  ShieldCheck,
  Lock,
  Download,
  Upload,
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  Minus,
  Sparkles,
  CheckCircle2,
  X,
  ChevronRight,
  Filter,
  Eye,
  FileText,
  RefreshCw,
  Target,
  ArrowRight,
  AlignLeft,
  Check,
  Smartphone,
  Coffee,
  MessageCircle,
  HelpCircle,
  Palette,
  Columns,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { JournalEntry, JournalMood, FocusSession } from '../types';
import { 
  syncJournalToGoogleDrive, 
  fetchJournalFromGoogleDrive, 
  DriveSyncResult,
  saveEntryToGoogleDrive,
  exportJournalEntryToGoogleDrive,
  exportAllJournalsToGoogleDrive,
  syncAndIngestDriveEntries,
  getDriveJournalConfig
} from '../services/googleDriveApi';
import { GoogleDriveJournalModal } from './GoogleDriveJournalModal';
import { getAccessToken, googleSignIn } from '../lib/googleAuth';

interface JournalTabProps {
  entries: JournalEntry[];
  sessions: FocusSession[];
  onAddEntry: (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (id: string) => void;
  onImportEntries?: (imported: JournalEntry[]) => void;
}

type SubTab = 'personal' | 'failed_sessions';

const MOODS: { id: JournalMood; label: string; emoji: string; color: string; activeColor: string }[] = [
  { id: 'focused', label: 'In the Zone', emoji: '⚡', color: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900/60', activeColor: 'bg-indigo-600 text-white border-indigo-600' },
  { id: 'great', label: 'Great Flow', emoji: '✨', color: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60', activeColor: 'bg-emerald-600 text-white border-emerald-600' },
  { id: 'good', label: 'Steady', emoji: '🌱', color: 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-900/60', activeColor: 'bg-teal-600 text-white border-teal-600' },
  { id: 'neutral', label: 'Reflective', emoji: '😳', color: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60', activeColor: 'bg-amber-600 text-white border-amber-600' },
  { id: 'tired', label: 'Fatigued', emoji: '😴', color: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700', activeColor: 'bg-slate-700 text-white border-slate-700' },
  { id: 'stressed', label: 'Distracted', emoji: '🌪️', color: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60', activeColor: 'bg-rose-600 text-white border-rose-600' },
];

const QUICK_TAG_CHIPS = ['#ideas', '#reflection', '#vent', '#win', '#energy', '#focus', '#habit'];

export const TEXT_COLORS = [
  { label: 'Black', hex: '#000000', border: 'border-stone-400' },
  { label: 'Slate', hex: '#334155', border: 'border-slate-500' },
  { label: 'Crimson', hex: '#DC2626', border: 'border-red-500' },
  { label: 'Royal Blue', hex: '#2563EB', border: 'border-blue-500' },
  { label: 'Emerald', hex: '#059669', border: 'border-emerald-500' },
  { label: 'Amber', hex: '#D97706', border: 'border-amber-500' },
  { label: 'Purple', hex: '#7C3AED', border: 'border-purple-500' },
  { label: 'Rose', hex: '#E11D48', border: 'border-rose-500' },
  { label: 'Indigo', hex: '#4F46E5', border: 'border-indigo-500' },
  { label: 'Teal', hex: '#0D9488', border: 'border-teal-500' },
];

const TEMPLATES = [
  {
    name: 'Morning Intentions',
    html: `<h3>🌅 Morning Intentions</h3><ul><li><strong>Top 3 Priorities for Today:</strong>&nbsp;</li><li><strong>Mindset Goal:</strong>&nbsp;</li><li><strong>Distraction Prevention:</strong>&nbsp;</li></ul><p><br></p>`,
    content: `### 🌅 Morning Intentions\n* **Top 3 Priorities for Today:** \n* **Mindset Goal:** \n* **Distraction Prevention:** `,
  },
  {
    name: 'Deep Work Review',
    html: `<h3>🧠 Deep Work Review</h3><ul><li><strong>What went well in today's focus session?</strong>&nbsp;</li><li><strong>Primary distraction faced:</strong>&nbsp;</li><li><strong>Next action item:</strong>&nbsp;</li></ul><p><br></p>`,
    content: `### 🧠 Deep Work Review\n* **What went well in today's focus session?** \n* **Primary distraction faced:** \n* **Next action item:** `,
  },
  {
    name: 'Evening Wind-Down',
    html: `<h3>🌙 Evening Wind-Down</h3><ul><li><strong>What am I grateful for today?</strong>&nbsp;</li><li><strong>What can I improve tomorrow?</strong>&nbsp;</li><li><strong>Tomorrow's Setup:</strong>&nbsp;</li></ul><p><br></p>`,
    content: `### 🌙 Evening Wind-Down\n* **What am I grateful for today?** \n* **What can I improve tomorrow?** \n* **Tomorrow's Setup:** `,
  },
];

// Helper to strip all HTML tags and markdown symbols for clean word count and preview snippets
export function stripHtmlToPlainText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/[#*`_~>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Convert dynamic mixed Markdown & HTML into structured, valid visual HTML
export function parseRichContentToHtml(raw: string): string {
  if (!raw || !raw.trim()) return '';

  const input = raw.trim();
  const lines = input.split(/\r?\n/);
  const result: string[] = [];
  let inList = false;
  let inQuote = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Line is already an HTML block tag
    if (
      /^\s*<(h[1-6]|blockquote|ul|ol|li|p|div)[\s>]/i.test(trimmed) ||
      /^\s*<\/(h[1-6]|blockquote|ul|ol|li|p|div)>/i.test(trimmed)
    ) {
      if (inList && !/^\s*<li/i.test(trimmed)) {
        result.push('</ul>');
        inList = false;
      }
      if (inQuote && !/^\s*<(blockquote|p)/i.test(trimmed)) {
        result.push('</blockquote>');
        inQuote = false;
      }
      result.push(convertInlineElements(line));
      continue;
    }

    // Markdown Heading 3: ### Heading
    if (/^\s*###\s+(.+)$/.test(line)) {
      if (inList) { result.push('</ul>'); inList = false; }
      if (inQuote) { result.push('</blockquote>'); inQuote = false; }
      const text = line.replace(/^\s*###\s+/, '');
      result.push(`<h3>${convertInlineElements(text)}</h3>`);
      continue;
    }

    // Markdown Heading 2: ## Heading
    if (/^\s*##\s+(.+)$/.test(line)) {
      if (inList) { result.push('</ul>'); inList = false; }
      if (inQuote) { result.push('</blockquote>'); inQuote = false; }
      const text = line.replace(/^\s*##\s+/, '');
      result.push(`<h2>${convertInlineElements(text)}</h2>`);
      continue;
    }

    // Markdown Heading 1: # Heading
    if (/^\s*#\s+(.+)$/.test(line)) {
      if (inList) { result.push('</ul>'); inList = false; }
      if (inQuote) { result.push('</blockquote>'); inQuote = false; }
      const text = line.replace(/^\s*#\s+/, '');
      result.push(`<h1>${convertInlineElements(text)}</h1>`);
      continue;
    }

    // Markdown Blockquote: > Quote
    if (/^\s*>\s*(.+)$/.test(line)) {
      if (inList) { result.push('</ul>'); inList = false; }
      const text = line.replace(/^\s*>\s*/, '');
      if (!inQuote) {
        result.push(`<blockquote><p>${convertInlineElements(text)}</p>`);
        inQuote = true;
      } else {
        result.push(`<p>${convertInlineElements(text)}</p>`);
      }
      continue;
    } else if (inQuote) {
      result.push('</blockquote>');
      inQuote = false;
    }

    // Markdown Bullet list: * Item or - Item
    if (/^\s*[-*+]\s+(.+)$/.test(line)) {
      if (inQuote) { result.push('</blockquote>'); inQuote = false; }
      const text = line.replace(/^\s*[-*+]\s+/, '');
      if (!inList) {
        result.push(`<ul><li>${convertInlineElements(text)}</li>`);
        inList = true;
      } else {
        result.push(`<li>${convertInlineElements(text)}</li>`);
      }
      continue;
    } else if (inList) {
      result.push('</ul>');
      inList = false;
    }

    // Blank line
    if (!trimmed) {
      result.push('<p><br></p>');
      continue;
    }

    // Standard paragraph line
    result.push(`<p>${convertInlineElements(line)}</p>`);
  }

  if (inList) result.push('</ul>');
  if (inQuote) result.push('</blockquote>');

  return result.join('');
}

function convertInlineElements(str: string): string {
  // Convert Markdown bold (**text** or __text__) to <strong>text</strong>
  let out = str
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>');

  // Convert Markdown italic (*text* or _text_) to <em>text</em>
  out = out
    .replace(/(^|[^\*])\*([^\*]+)\*([^\*]|$)/g, '$1<em>$2</em>$3')
    .replace(/(^|[^_])_([^_]+)_([^_]|$)/g, '$1<em>$2</em>$3');

  // Convert Markdown strikethrough (~~text~~) to <del>text</del>
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  return out;
}

export default function JournalTab({
  entries,
  sessions,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onImportEntries,
}: JournalTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('personal');

  // Personal Journal states
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(entries[0]?.id || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMoodFilter, setSelectedMoodFilter] = useState<string>('all');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('all');
  const [isEditing, setIsEditing] = useState(false);
  const [showRuledLines, setShowRuledLines] = useState(true);
  const [editorViewMode, setEditorViewMode] = useState<'write' | 'split' | 'preview'>('split');

  // Form State for editor
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [mood, setMood] = useState<JournalMood>('focused');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const editorRef = useRef<HTMLDivElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);

  // Live real-time statistics
  const liveWordCount = useMemo(() => {
    const plain = stripHtmlToPlainText(content);
    return plain ? plain.split(/\s+/).filter(Boolean).length : 0;
  }, [content]);

  const liveCharCount = useMemo(() => {
    return stripHtmlToPlainText(content).length;
  }, [content]);

  const liveReadTime = useMemo(() => {
    return Math.max(1, Math.ceil(liveWordCount / 200));
  }, [liveWordCount]);

  // Unsaved changes tracking
  const initialDraftRef = useRef<{ title: string; content: string; date: string; mood: JournalMood; tags: string[] }>({
    title: '',
    content: '',
    date: new Date().toISOString().split('T')[0],
    mood: 'focused',
    tags: [],
  });

  // Save Success Notification Toast
  const [saveToastMsg, setSaveToastMsg] = useState<string | null>(null);

  // Text color picker state
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [activeTextColor, setActiveTextColor] = useState<string>('#DC2626');
  const colorPickerRef = useRef<HTMLDivElement>(null);

  // Privacy & Cloud Sync Popover states
  const [showPrivacyPopover, setShowPrivacyPopover] = useState(false);
  const [showSyncPopover, setShowSyncPopover] = useState(false);
  const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  // Google Drive Direct Export States
  const [isExportingDriveId, setIsExportingDriveId] = useState<string | null>(null);
  const [exportDriveSuccessId, setExportDriveSuccessId] = useState<string | null>(null);
  const [exportDriveFormat, setExportDriveFormat] = useState<'markdown' | 'txt' | 'json' | 'doc'>('markdown');
  const [isBatchExporting, setIsBatchExporting] = useState(false);

  // Google Drive Single Entry Export Handler
  const handleExportEntryToDrive = async (entry: JournalEntry, format: 'markdown' | 'txt' | 'json' | 'doc' = exportDriveFormat) => {
    let token = await getAccessToken();
    if (!token) {
      const authRes = await googleSignIn();
      token = authRes?.accessToken || null;
      if (!token) {
        return;
      }
    }

    setIsExportingDriveId(entry.id);
    try {
      const res = await exportJournalEntryToGoogleDrive(entry, format, 'My Journal Backups');
      if (res.success) {
        setExportDriveSuccessId(entry.id);
        const updatedEntry: JournalEntry = {
          ...entry,
          syncedToDrive: true,
          driveFileId: res.fileId,
          lastSyncedAt: res.updatedAt || new Date().toISOString(),
        };
        onUpdateEntry(updatedEntry);
        setSaveToastMsg(`Uploaded to Google Drive as .${format === 'doc' ? 'gdoc' : format === 'markdown' ? 'md' : format}! 🚀`);
        setTimeout(() => setExportDriveSuccessId(null), 4000);
      } else {
        alert(res.error || 'Failed to export entry to Google Drive. Please check your Google account connection.');
      }
    } catch (err: any) {
      console.error('Drive export error:', err);
      alert(err.message || 'Error uploading to Google Drive.');
    } finally {
      setIsExportingDriveId(null);
    }
  };

  // Batch Export All Journals to Google Drive
  const handleBatchExportAllToDrive = async () => {
    if (entries.length === 0) {
      alert('No journal entries to export.');
      return;
    }

    let token = await getAccessToken();
    if (!token) {
      const authRes = await googleSignIn();
      token = authRes?.accessToken || null;
      if (!token) {
        return;
      }
    }

    setIsBatchExporting(true);
    try {
      const res = await exportAllJournalsToGoogleDrive(entries, exportDriveFormat, 'My Journal Backups');
      if (res.success) {
        setSaveToastMsg(`Exported ${res.exportedCount} / ${res.totalCount} entries to Google Drive! ☁️`);
      } else {
        alert(res.error || 'Failed to export entries to Google Drive.');
      }
    } catch (err: any) {
      alert(err.message || 'Error batch exporting to Google Drive.');
    } finally {
      setIsBatchExporting(false);
    }
  };

  // Auto-query Google Drive folder on initial load if configured and token is present
  useEffect(() => {
    const config = getDriveJournalConfig();
    const token = typeof window !== 'undefined' ? localStorage.getItem('google_access_token') : null;
    if (config.autoSyncOnOpen && token) {
      syncAndIngestDriveEntries().then(res => {
        if (res.success && res.entries && res.entries.length > 0 && onImportEntries) {
          onImportEntries(res.entries);
        }
      }).catch(err => {
        console.warn('[JournalTab] Drive auto-query notice:', err);
      });
    }
  }, []);

  // Failed Sessions Log state
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('all');
  const [failedSearchQuery, setFailedSearchQuery] = useState('');
  const [selectedReasonChip, setSelectedReasonChip] = useState<string>('all');

  // Currently viewed entry
  const activeEntry = useMemo(() => {
    return entries.find(e => e.id === selectedEntryId) || null;
  }, [entries, selectedEntryId]);

  // Synchronize contentEditable editor DOM with content state on edit start or entry switch
  useEffect(() => {
    if (isEditing && editorRef.current) {
      const parsedHtml = parseRichContentToHtml(content);
      if (editorRef.current.innerHTML !== parsedHtml && !editorRef.current.contains(document.activeElement)) {
        editorRef.current.innerHTML = parsedHtml;
      }
    }
  }, [isEditing, selectedEntryId]);

  // Helper for formatting date display "DD-MM-YYYY"
  const formatDateDisplay = (isoDate: string) => {
    if (!isoDate) return '';
    const parts = isoDate.split('-');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return isoDate;
  };

  // Filtered Personal Journal entries
  const filteredEntries = useMemo(() => {
    return entries.filter(e => {
      const matchesSearch = 
        !searchQuery.trim() ||
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.content.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesMood = selectedMoodFilter === 'all' || e.mood === selectedMoodFilter;
      const matchesTag = selectedTagFilter === 'all' || (e.tags && e.tags.includes(selectedTagFilter));

      return matchesSearch && matchesMood && matchesTag;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [entries, searchQuery, selectedMoodFilter, selectedTagFilter]);

  // Failed Sessions List
  const failedSessions = useMemo(() => {
    return sessions
      .filter(s => !s.completed || s.status === 'interrupted' || s.status === 'failed')
      .filter(s => {
        const sessionDateStr = s.startTime.split('T')[0];
        const matchesDate = selectedDateFilter === 'all' || sessionDateStr === selectedDateFilter;

        const matchesSearch = 
          !failedSearchQuery.trim() ||
          (s.interruptionReason && s.interruptionReason.toLowerCase().includes(failedSearchQuery.toLowerCase())) ||
          (s.notes && s.notes.toLowerCase().includes(failedSearchQuery.toLowerCase())) ||
          (s.taskTitle && s.taskTitle.toLowerCase().includes(failedSearchQuery.toLowerCase()));

        const matchesReason = 
          selectedReasonChip === 'all' || 
          (s.interruptionReason && s.interruptionReason.toLowerCase().includes(selectedReasonChip.toLowerCase()));

        return matchesDate && matchesSearch && matchesReason;
      })
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  }, [sessions, selectedDateFilter, failedSearchQuery, selectedReasonChip]);

  // Past 7 Days for mini calendar strip
  const pastDays = useMemo(() => {
    const days: { dateStr: string; label: string; count: number }[] = [];
    const now = new Date();
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = d.toISOString().split('T')[0];
      const count = sessions.filter(s => (!s.completed || s.status === 'interrupted') && s.startTime.startsWith(dateStr)).length;
      
      let label = i === 0 ? 'Today' : i === 1 ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'short', month: 'numeric', day: 'numeric' });
      days.push({ dateStr, label, count });
    }
    return days;
  }, [sessions]);

  // Start new entry
  const handleStartNewEntry = () => {
    const today = new Date().toISOString().split('T')[0];
    setSelectedEntryId(null);
    setTitle('');
    setContent('');
    setDate(today);
    setMood('focused');
    setTags(['reflection']);
    setTagInput('');
    initialDraftRef.current = {
      title: '',
      content: '',
      date: today,
      mood: 'focused',
      tags: ['reflection'],
    };
    setIsEditing(true);
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.innerHTML = '';
        editorRef.current.focus();
      }
    }, 50);
  };

  // Open edit mode
  const handleStartEdit = (entry: JournalEntry) => {
    setSelectedEntryId(entry.id);
    setTitle(entry.title);
    const parsed = parseRichContentToHtml(entry.content);
    setContent(parsed);
    setDate(entry.date);
    setMood(entry.mood || 'focused');
    setTags(entry.tags || []);
    setTagInput('');
    initialDraftRef.current = {
      title: entry.title,
      content: parsed,
      date: entry.date,
      mood: entry.mood || 'focused',
      tags: entry.tags || [],
    };
    setIsEditing(true);
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.innerHTML = parsed;
        editorRef.current.focus();
      }
    }, 50);
  };

  // Cancel edit with dirty-check confirmation
  const handleCancelEdit = () => {
    const isDirty = 
      title !== initialDraftRef.current.title ||
      content !== initialDraftRef.current.content ||
      date !== initialDraftRef.current.date ||
      mood !== initialDraftRef.current.mood;

    if (isDirty) {
      if (!window.confirm('Discard unsaved changes in this journal reflection?')) {
        return;
      }
    }
    setIsEditing(false);
  };

  // Save entry
  const handleSaveEntry = () => {
    const finalHtml = editorRef.current ? editorRef.current.innerHTML : content;
    const plainText = stripHtmlToPlainText(finalHtml);

    if (!title.trim() && !plainText) {
      alert('Please enter a note title or reflection body before saving.');
      return;
    }

    const wordCount = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
    const finalTitle = title.trim() || `Reflection • ${formatDateDisplay(date)}`;

    if (selectedEntryId && entries.some(e => e.id === selectedEntryId)) {
      const existing = entries.find(e => e.id === selectedEntryId)!;
      const updated: JournalEntry = {
        ...existing,
        title: finalTitle,
        content: finalHtml,
        date,
        mood,
        tags,
        wordCount,
        updatedAt: new Date().toISOString(),
      };
      onUpdateEntry(updated);
      setSelectedEntryId(updated.id);

      // Auto-save to Google Drive if configured
      const driveConfig = getDriveJournalConfig();
      if (driveConfig.autoSaveFinalized && driveConfig.accessScope === 'read_write') {
        saveEntryToGoogleDrive(updated).catch(err => {
          console.warn('[Auto-Save to Drive Notice]:', err);
        });
      }
    } else {
      const newEntryId = `entry_${Date.now()}`;
      const newEntryData = {
        title: finalTitle,
        content: finalHtml,
        date,
        mood,
        tags,
        wordCount,
      };
      onAddEntry(newEntryData);

      // Auto-save to Google Drive if configured
      const driveConfig = getDriveJournalConfig();
      if (driveConfig.autoSaveFinalized && driveConfig.accessScope === 'read_write') {
        saveEntryToGoogleDrive({
          ...newEntryData,
          id: newEntryId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }).catch(err => {
          console.warn('[Auto-Save to Drive Notice]:', err);
        });
      }
    }

    setSaveToastMsg('Reflection saved successfully! ✨');
    setTimeout(() => setSaveToastMsg(null), 3500);
    setIsEditing(false);
  };

  // Live Rich Text Editor Commands: Bold, Italic, Heading 3, Bullet List, Blockquote
  const handleBold = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand('bold', false);
    setContent(editorRef.current.innerHTML);
  };

  const handleItalic = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand('italic', false);
    setContent(editorRef.current.innerHTML);
  };

  const handleHeading3 = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand('formatBlock', false, '<h3>');
    setContent(editorRef.current.innerHTML);
  };

  const handleBulletList = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand('insertUnorderedList', false);
    setContent(editorRef.current.innerHTML);
  };

  const handleBlockquote = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand('formatBlock', false, '<blockquote>');
    setContent(editorRef.current.innerHTML);
  };

  // Apply selected text color dynamically as visual colored text
  const applyTextColor = (colorHex: string) => {
    setActiveTextColor(colorHex);
    setIsColorPickerOpen(false);
    if (!editorRef.current) return;
    editorRef.current.focus();

    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0 && !selection.isCollapsed) {
      document.execCommand('styleWithCSS', false, 'true');
      document.execCommand('foreColor', false, colorHex);
    } else if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const span = document.createElement('span');
      span.style.color = colorHex;
      span.innerHTML = '&#8203;'; // zero-width space
      range.insertNode(span);
      range.setStart(span, 1);
      range.setEnd(span, 1);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    setContent(editorRef.current.innerHTML);
  };

  // Insert guided starter template into visual editor
  const insertTemplateAtCursor = (templateHtml: string) => {
    if (!editorRef.current) {
      const next = content ? `${content}<br>${templateHtml}` : templateHtml;
      setContent(next);
      return;
    }
    editorRef.current.focus();
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = templateHtml;
      const fragment = document.createDocumentFragment();
      let child;
      while ((child = tempDiv.firstChild)) {
        fragment.appendChild(child);
      }
      range.deleteContents();
      range.insertNode(fragment);
    } else {
      editorRef.current.innerHTML += templateHtml;
    }
    setContent(editorRef.current.innerHTML);
  };

  // Click outside color picker listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (colorPickerRef.current && !colorPickerRef.current.contains(e.target as Node)) {
        setIsColorPickerOpen(false);
      }
    };
    if (isColorPickerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isColorPickerOpen]);

  // Toggle quick tag chip
  const toggleQuickTag = (tagVal: string) => {
    const clean = tagVal.replace(/^#/, '');
    if (tags.includes(clean)) {
      setTags(tags.filter(t => t !== clean));
    } else {
      setTags([...tags, clean]);
    }
  };

  // Formatted content viewer for reflections with high contrast and retained inline colors
  const renderRichContent = (raw: string, placeholderMsg?: string) => {
    if (!raw || !raw.trim()) {
      return (
        <p className="italic text-stone-500 text-xs sm:text-sm">
          {placeholderMsg || 'Start typing in your journal to see your live reflection rendered here in real time...'}
        </p>
      );
    }

    const html = parseRichContentToHtml(raw);

    return (
      <div
        className="journal-rendered-content space-y-2 font-sans text-black text-neutral-900 text-sm leading-relaxed"
        style={{ color: '#000000' }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  };

  // Google Drive Cloud Sync
  const handleSyncToDrive = async () => {
    setIsSyncing(true);
    setSyncStatusMsg('Syncing to your Google Drive...');
    try {
      const res: DriveSyncResult = await syncJournalToGoogleDrive(entries);
      if (res.success) {
        setSyncStatusMsg(`Backed up ${entries.length} entries to Google Drive!`);
        setTimeout(() => setSyncStatusMsg(null), 4000);
      } else {
        setSyncStatusMsg(res.error || 'Failed to sync with Google Drive.');
      }
    } catch (err: any) {
      setSyncStatusMsg(err.message || 'Error communicating with Google Drive.');
    } finally {
      setIsSyncing(false);
    }
  };

  // Google Drive Cloud Restore
  const handleRestoreFromDrive = async () => {
    setIsSyncing(true);
    setSyncStatusMsg('Restoring entries from Google Drive...');
    try {
      const res = await fetchJournalFromGoogleDrive();
      if (res.success && res.entries && res.entries.length > 0) {
        if (onImportEntries) {
          onImportEntries(res.entries);
        }
        setSyncStatusMsg(`Restored ${res.entries.length} entries successfully!`);
        setTimeout(() => setSyncStatusMsg(null), 4000);
      } else {
        setSyncStatusMsg(res.error || 'No backup found in Google Drive.');
      }
    } catch (err: any) {
      setSyncStatusMsg(err.message || 'Failed to restore backup.');
    } finally {
      setIsSyncing(false);
    }
  };

  // Convert failed session into a journal reflection
  const handleReflectOnFailedSession = (session: FocusSession) => {
    setActiveSubTab('personal');
    setSelectedEntryId(null);
    const dateStr = new Date(session.startTime).toISOString().split('T')[0];
    const initialTitle = `Focus Reflection • ${new Date(session.startTime).toLocaleDateString()}`;
    setTitle(initialTitle);
    setDate(dateStr);
    setMood('stressed');
    const initialTags = ['interruption', session.category || 'focus'];
    setTags(initialTags);
    
    const target = session.targetMinutes || 25;
    const elapsed = session.durationMinutes;
    const reason = session.interruptionReason || 'Early Stop';
    const notes = session.notes ? session.notes.replace(/\[Interrupted:[^\]]+\]\s*/g, '') : '';

    const initialContent = `<h3>🛑 Session Interruption Analysis</h3><ul><li><strong>Session:</strong> ${session.timerType ? session.timerType.toUpperCase() : 'Focus'} (${target}m target • ${elapsed}m completed)</li><li><strong>Reason:</strong> ${reason}</li>${notes ? `<li><strong>Thought:</strong> "${notes}"</li>` : ''}</ul><h3>💡 What will I do differently next sprint?</h3><ul><li>&nbsp;</li></ul><p><br></p>`;

    setContent(initialContent);
    initialDraftRef.current = {
      title: initialTitle,
      content: initialContent,
      date: dateStr,
      mood: 'stressed',
      tags: initialTags,
    };

    setIsEditing(true);
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.innerHTML = initialContent;
        editorRef.current.focus();
      }
    }, 50);
  };

  return (
    <div className="relative flex flex-col gap-6 w-full max-w-7xl mx-auto pb-20">
      
      {/* ========================================================================= */}
      {/* 1. TACTILE LEATHER HARDOVER CONTAINER FRAME                                */}
      {/* ========================================================================= */}
      <div className="relative rounded-[32px] p-2.5 sm:p-4 md:p-5 transition-all duration-300 leather-frame-light dark:leather-frame-dark">
        
        {/* Subtle Outer Saddle Stitching Border */}
        <div className="relative rounded-[28px] saddle-stitch dark:saddle-stitch-dark p-3 sm:p-5 md:p-6 bg-stone-900/40 backdrop-blur-sm flex flex-col gap-6">

          {/* TOP HEADER: Bookmark Ribbon Tabs & Compact ADHD-Friendly Chips */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-amber-900/30 dark:border-stone-800 pb-4">
            
            {/* Interactive Bookmark Ribbon / Material You Pill Tabs */}
            <div className="flex items-center gap-2">
              
              {/* Subtab 1: Personal Journal */}
              <button
                id="subtab-personal-journal"
                onClick={() => setActiveSubTab('personal')}
                className={`relative px-5 py-2.5 rounded-full text-xs font-black transition-all flex items-center gap-2 cursor-pointer shadow-sm active:scale-95 ${
                  activeSubTab === 'personal'
                    ? 'bg-amber-100 text-stone-950 dark:bg-stone-100 dark:text-stone-950 shadow-md ring-2 ring-amber-400/40'
                    : 'bg-stone-800/80 text-stone-300 hover:text-white hover:bg-stone-700/80'
                }`}
              >
                <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-700" />
                <span>Personal Journal</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/10 dark:bg-black/15 font-bold">
                  {entries.length}
                </span>

                {/* Tactile Bookmark Ribbon Indicator */}
                {activeSubTab === 'personal' && (
                  <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-4 h-3 bg-amber-500 rounded-b-sm shadow-sm" />
                )}
              </button>

              {/* Subtab 2: Failed Sessions Log */}
              <button
                id="subtab-failed-sessions"
                onClick={() => setActiveSubTab('failed_sessions')}
                className={`relative px-5 py-2.5 rounded-full text-xs font-black transition-all flex items-center gap-2 cursor-pointer shadow-sm active:scale-95 ${
                  activeSubTab === 'failed_sessions'
                    ? 'bg-rose-100 text-stone-950 dark:bg-stone-100 dark:text-stone-950 shadow-md ring-2 ring-rose-400/40'
                    : 'bg-stone-800/80 text-stone-300 hover:text-white hover:bg-stone-700/80'
                }`}
              >
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <span>Interrupted Sessions</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold">
                  {sessions.filter(s => !s.completed || s.status === 'interrupted').length}
                </span>

                {/* Tactile Bookmark Ribbon Indicator */}
                {activeSubTab === 'failed_sessions' && (
                  <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-4 h-3 bg-rose-500 rounded-b-sm shadow-sm" />
                )}
              </button>

            </div>

            {/* Right: Low Cognitive Load Popover Chips (Zero-Knowledge & Cloud Sync) */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              
              {/* Compact Zero-Knowledge Badge Popover */}
              <div className="relative">
                <button
                  id="chip-private-zero-knowledge"
                  type="button"
                  onClick={() => setShowPrivacyPopover(!showPrivacyPopover)}
                  className="px-3 py-1.5 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/60 text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Client-Side Privacy Guarantee"
                >
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Private & Local</span>
                </button>

                {showPrivacyPopover && (
                  <div className="absolute right-0 top-full mt-2 w-72 p-4 rounded-2xl bg-stone-900 border border-emerald-500/40 text-stone-200 shadow-2xl z-30 animate-in fade-in zoom-in-95 duration-150">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-800 text-xs font-black text-emerald-400">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Zero-Knowledge Storage</span>
                      </div>
                      <button onClick={() => setShowPrivacyPopover(false)} className="text-stone-400 hover:text-white">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] text-stone-300 leading-relaxed mt-2">
                      Your thoughts and diary entries are stored exclusively in your browser sandbox and your personal Google Drive container. Zero server tracking.
                    </p>
                  </div>
                )}
              </div>

              {/* Cloud Sync & Google Drive Manager Button */}
              <div className="flex items-center gap-2">
                <button
                  id="btn-backup-all-drive"
                  type="button"
                  onClick={handleBatchExportAllToDrive}
                  disabled={isBatchExporting || entries.length === 0}
                  className="px-3.5 py-1.5 rounded-full bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm disabled:opacity-50"
                  title="Export all journal entries to Google Drive"
                >
                  {isBatchExporting ? (
                    <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                  ) : (
                    <CloudUpload className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span>{isBatchExporting ? 'Exporting...' : 'Backup All to Drive'}</span>
                </button>

                <button
                  id="chip-sync-google-drive"
                  type="button"
                  onClick={() => setIsDriveModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm hover:scale-102 active:scale-98"
                  title="Open Google Drive Journal Integration & AI Summarizer"
                >
                  <Cloud className="w-3.5 h-3.5 text-amber-400" />
                  <span>Google Drive Sync</span>
                  <Sparkles className="w-3 h-3 text-amber-400" />
                </button>
              </div>

            </div>

          </div>

          {/* Sync Status Feedback Toast */}
          {syncStatusMsg && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center justify-between"
            >
              <span>{syncStatusMsg}</span>
              <button onClick={() => setSyncStatusMsg(null)} className="p-1 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}

          {/* Save Success Notification Toast */}
          {saveToastMsg && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="px-4 py-2.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs font-black flex items-center justify-between shadow-lg"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>{saveToastMsg}</span>
              </div>
              <button onClick={() => setSaveToastMsg(null)} className="p-1 text-emerald-300 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}

          {/* ========================================================================= */}
          {/* SUB-TAB 1: PERSONAL JOURNAL (Warm Textured Open Diary Notebook Canvas)     */}
          {/* ========================================================================= */}
          {activeSubTab === 'personal' && (
            <motion.div
              key="personal-journal-view"
              initial={{ opacity: 0, rotateY: 3 }}
              animate={{ opacity: 1, rotateY: 0 }}
              exit={{ opacity: 0, rotateY: -3 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
            >
              
              {/* LEFT COLUMN: Diary Entries Drawer (4 cols) */}
              <div className="lg:col-span-4 rounded-3xl bg-stone-900/70 border border-stone-800 p-4 flex flex-col gap-3.5 max-h-[640px]">
                
                {/* Search Bar & Ruled Line Toggle */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="input-journal-search"
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Search thoughts, tags..."
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-full bg-stone-800/80 border border-stone-700/80 text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowRuledLines(!showRuledLines)}
                    className={`p-2 rounded-full border transition-all cursor-pointer ${
                      showRuledLines 
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' 
                        : 'bg-stone-800 text-stone-400 border-stone-700'
                    }`}
                    title="Toggle Notebook Ruled Lines"
                  >
                    <AlignLeft className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Mood Filter Tap Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    onClick={() => setSelectedMoodFilter('all')}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 transition-all ${
                      selectedMoodFilter === 'all'
                        ? 'bg-stone-200 text-stone-950'
                        : 'bg-stone-800 text-stone-400 hover:text-white'
                    }`}
                  >
                    All Moods
                  </button>
                  {MOODS.map(m => (
                    <button
                      key={m.id}
                      onClick={() => setSelectedMoodFilter(m.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 transition-all flex items-center gap-1 ${
                        selectedMoodFilter === m.id
                          ? m.activeColor
                          : 'bg-stone-800 text-stone-400 hover:text-white'
                      }`}
                    >
                      <span>{m.emoji}</span>
                      <span>{m.label}</span>
                    </button>
                  ))}
                </div>

                {/* Entries Scroll List */}
                <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1 max-h-[480px]">
                  {filteredEntries.length === 0 ? (
                    <div className="text-center py-12 px-4 text-stone-400">
                      <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-30 text-amber-500" />
                      <p className="text-xs font-bold">No entries found.</p>
                      <button
                        onClick={handleStartNewEntry}
                        className="mt-3 px-4 py-1.5 bg-amber-500 text-stone-950 font-black rounded-full text-xs shadow-sm hover:bg-amber-400 transition-all"
                      >
                        Write First Entry
                      </button>
                    </div>
                  ) : (
                    filteredEntries.map(entry => {
                      const isSelected = !isEditing && selectedEntryId === entry.id;
                      const moodObj = MOODS.find(m => m.id === entry.mood);

                      return (
                        <div
                          key={entry.id}
                          onClick={() => {
                            setSelectedEntryId(entry.id);
                            setIsEditing(false);
                          }}
                          className={`p-3.5 rounded-2xl border transition-all cursor-pointer text-left ${
                            isSelected
                              ? 'bg-stone-800 border-amber-500/60 shadow-md ring-1 ring-amber-500/40 text-stone-100'
                              : 'bg-stone-900/60 hover:bg-stone-800/60 border-stone-800 text-stone-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono text-stone-400">
                                {entry.date}
                              </span>
                              {entry.syncedToDrive && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[9px] font-bold" title="Backed up to Google Drive">
                                  <Cloud className="w-2.5 h-2.5 text-emerald-400" />
                                  <span>Drive</span>
                                </span>
                              )}
                            </div>
                            {moodObj && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-800/90 border border-stone-700 text-stone-300">
                                {moodObj.emoji} {moodObj.label}
                              </span>
                            )}
                          </div>

                          <h4 className="font-sans font-bold text-xs text-stone-100 mt-1 line-clamp-1">
                            {entry.title}
                          </h4>

                          <p className="text-[11px] text-stone-400 line-clamp-2 mt-1">
                            {stripHtmlToPlainText(entry.content)}
                          </p>

                          {entry.tags && entry.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {entry.tags.map(t => (
                                <span
                                  key={t}
                                  className="text-[9px] font-bold text-amber-300/80 bg-amber-950/40 px-1.5 py-0.5 rounded"
                                >
                                  #{t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

              </div>

              {/* RIGHT COLUMN: Open Diary Page Writing Canvas (8 cols) */}
              <div 
                id="journal-notebook-sheet"
                style={{ color: '#000000' }}
                className={`lg:col-span-8 rounded-3xl p-5 sm:p-7 shadow-xl min-h-[580px] flex flex-col justify-between border border-amber-900/20 transition-all ${
                  showRuledLines ? 'notebook-ruled-light' : 'bg-[#FAF7F0]'
                }`}
              >
                
                {isEditing ? (
                  /* --- EDITING / COMPOSING NOTEBOOK CANVAS --- */
                  <div className="flex flex-col gap-4 flex-1">
                    
                    {/* Header Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-300 dark:border-stone-800">
                      
                      {/* Date & Mood Selector Chips */}
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Interactive Clickable Date Picker Pill */}
                        <div className="relative flex items-center">
                          <button
                            id="btn-journal-date-picker"
                            type="button"
                            onClick={() => {
                              if (dateInputRef.current) {
                                if ('showPicker' in HTMLInputElement.prototype) {
                                  try {
                                    dateInputRef.current.showPicker();
                                  } catch {
                                    dateInputRef.current.focus();
                                  }
                                } else {
                                  dateInputRef.current.focus();
                                }
                              }
                            }}
                            className="px-3 py-1 text-xs font-bold rounded-full bg-white/80 dark:bg-stone-800/80 hover:bg-white dark:hover:bg-stone-700 border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 flex items-center gap-1.5 cursor-pointer shadow-sm transition-all active:scale-95"
                            title="Click to change date (allows back-dating & forward-dating)"
                          >
                            <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            <span>{formatDateDisplay(date)}</span>
                            <span className="text-[11px]">📅</span>
                          </button>
                          <input
                            ref={dateInputRef}
                            id="input-journal-date-native"
                            type="date"
                            value={date}
                            onChange={e => setDate(e.target.value)}
                            className="sr-only opacity-0 absolute pointer-events-none"
                            tabIndex={-1}
                          />
                        </div>

                        {/* Mood & Reaction Emoji Pill Selector */}
                        <div className="flex items-center gap-1">
                          {MOODS.map(m => {
                            const isSelected = mood === m.id;
                            return (
                              <button
                                key={m.id}
                                id={`mood-pill-${m.id}`}
                                type="button"
                                onClick={() => setMood(m.id)}
                                className={`p-1.5 rounded-full text-xs transition-all cursor-pointer ${
                                  isSelected 
                                    ? 'bg-amber-500 text-white scale-110 shadow-md ring-2 ring-amber-400/50' 
                                    : 'bg-white/60 dark:bg-stone-800/60 text-stone-600 dark:text-stone-300 hover:scale-105 hover:bg-white/90 dark:hover:bg-stone-700'
                                }`}
                                title={`${m.label} (${m.emoji})`}
                              >
                                <span>{m.emoji}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* View Mode Segmented Controls & Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Editor Mode Selector: Write | Split (Live Output) | Preview */}
                        <div className="flex items-center bg-stone-200/80 dark:bg-stone-800/80 p-0.5 rounded-full border border-stone-300 dark:border-stone-700 text-[11px] font-bold">
                          <button
                            type="button"
                            id="btn-mode-write"
                            onClick={() => setEditorViewMode('write')}
                            className={`px-2.5 py-1 rounded-full transition-all flex items-center gap-1 cursor-pointer ${
                              editorViewMode === 'write'
                                ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 shadow-sm'
                                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                            }`}
                            title="Focus on writing with live preview below"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Write</span>
                          </button>
                          <button
                            type="button"
                            id="btn-mode-split"
                            onClick={() => setEditorViewMode('split')}
                            className={`px-2.5 py-1 rounded-full transition-all flex items-center gap-1 cursor-pointer ${
                              editorViewMode === 'split'
                                ? 'bg-amber-500 text-white shadow-sm'
                                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                            }`}
                            title="Side-by-side Editor and Live Visible Output"
                          >
                            <Columns className="w-3 h-3" />
                            <span>Split View</span>
                          </button>
                          <button
                            type="button"
                            id="btn-mode-preview"
                            onClick={() => setEditorViewMode('preview')}
                            className={`px-2.5 py-1 rounded-full transition-all flex items-center gap-1 cursor-pointer ${
                              editorViewMode === 'preview'
                                ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 shadow-sm'
                                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                            }`}
                            title="Full live rendered reflection output"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Preview</span>
                          </button>
                        </div>

                        <button
                          id="btn-cancel-journal-entry"
                          type="button"
                          onClick={handleCancelEdit}
                          className="px-3 py-1.5 rounded-full text-xs font-bold text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-white transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          id="btn-save-journal-entry"
                          type="button"
                          onClick={handleSaveEntry}
                          className="px-4 py-1.5 rounded-full text-xs font-black bg-amber-600 hover:bg-amber-700 text-white shadow-md active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span>Save Reflection</span>
                        </button>
                      </div>

                    </div>

                    {/* MAIN EDITOR CONTENT BODY BASED ON VIEW MODE */}
                    {editorViewMode === 'preview' ? (
                      /* --- FULL PREVIEW MODE --- */
                      <div className="flex flex-col gap-4 p-5 rounded-2xl bg-white/90 dark:bg-stone-900/90 border border-stone-200 dark:border-stone-800 shadow-sm flex-1">
                        <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                              Live Rendered Reflection
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-mono text-stone-500 dark:text-stone-400">
                            <span>{liveWordCount} words</span>
                            <span>•</span>
                            <span>{liveCharCount} chars</span>
                            <span>•</span>
                            <span>{liveReadTime}m read</span>
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center gap-2 text-xs font-bold text-stone-500 dark:text-stone-400">
                            <span>{formatDateDisplay(date)}</span>
                            {mood && (() => {
                              const mObj = MOODS.find(m => m.id === mood);
                              return mObj ? (
                                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold flex items-center gap-1">
                                  <span>{mObj.emoji}</span>
                                  <span>{mObj.label}</span>
                                </span>
                              ) : null;
                            })()}
                          </div>
                          <h2 id="journal-preview-title" style={{ color: '#000000' }} className="journal-view-title text-xl sm:text-2xl font-black text-black text-neutral-900 mt-1.5 tracking-tight">
                            {title.trim() ? title : <span className="text-stone-500 italic font-normal">Untitled Reflection</span>}
                          </h2>
                        </div>

                        <div className="flex-1 py-3 border-y border-stone-100 dark:border-stone-800/80">
                          {renderRichContent(content)}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                          <div className="flex flex-wrap gap-1">
                            {tags.map(t => (
                              <span key={t} className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                                #{t}
                              </span>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setEditorViewMode('split')}
                            className="text-xs font-bold text-amber-600 hover:text-amber-700 dark:text-amber-400 flex items-center gap-1 cursor-pointer"
                          >
                            <Columns className="w-3.5 h-3.5" /> Switch to Split View
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* --- WRITE & SPLIT MODES --- */
                      <div className={`grid gap-5 flex-1 items-stretch ${editorViewMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
                        
                        {/* LEFT PANE: Notebook Input & Toolbar */}
                        <div className="flex flex-col gap-3.5 flex-1">
                          
                          {/* Title Input */}
                          <div className="relative">
                            <input
                              id="input-journal-title"
                              type="text"
                              value={title}
                              onChange={e => setTitle(e.target.value)}
                              placeholder="Title your thought or reflection..."
                              style={{ color: '#000000' }}
                              className="journal-editor-title w-full bg-transparent text-lg sm:text-xl font-black text-black text-neutral-900 placeholder-stone-500 focus:outline-none tracking-tight pb-1 border-b border-stone-300 focus:border-amber-500 transition-all"
                            />
                          </div>

                          {/* Rich Text Formatting Toolbar & Guided Templates */}
                          <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-2xl bg-white/90 border border-stone-300 text-stone-800 text-xs shadow-sm">
                            
                            {/* Left: Rich Text Controls */}
                            <div className="flex items-center gap-1 flex-wrap">
                              {/* B: Bold formatting */}
                              <button
                                id="btn-format-bold"
                                type="button"
                                onClick={handleBold}
                                className="p-1.5 rounded-lg hover:bg-stone-200 font-black cursor-pointer transition-colors text-black"
                                title="Bold (B)"
                              >
                                <Bold className="w-3.5 h-3.5" />
                              </button>
                              
                              {/* I: Italic formatting */}
                              <button
                                id="btn-format-italic"
                                type="button"
                                onClick={handleItalic}
                                className="p-1.5 rounded-lg hover:bg-stone-200 cursor-pointer transition-colors text-black"
                                title="Italic (I)"
                              >
                                <Italic className="w-3.5 h-3.5" />
                              </button>
                              
                              {/* H3: Heading 3 */}
                              <button
                                id="btn-format-h3"
                                type="button"
                                onClick={handleHeading3}
                                className="p-1.5 rounded-lg hover:bg-stone-200 cursor-pointer transition-colors text-black"
                                title="Heading 3 (H3)"
                              >
                                <Heading3 className="w-3.5 h-3.5" />
                              </button>
                              
                              {/* ≡: Bullet List */}
                              <button
                                id="btn-format-bullet-list"
                                type="button"
                                onClick={handleBulletList}
                                className="p-1.5 rounded-lg hover:bg-stone-200 cursor-pointer transition-colors text-black"
                                title="Bulleted List (≡)"
                              >
                                <List className="w-3.5 h-3.5" />
                              </button>
                              
                              {/* ❞: Blockquote */}
                              <button
                                id="btn-format-quote"
                                type="button"
                                onClick={handleBlockquote}
                                className="p-1.5 rounded-lg hover:bg-stone-200 cursor-pointer transition-colors text-black"
                                title="Blockquote (❞)"
                              >
                                <Quote className="w-3.5 h-3.5" />
                              </button>

                              {/* Text Color Picker Control */}
                              <div className="relative" ref={colorPickerRef}>
                                <button
                                  id="btn-format-text-color"
                                  type="button"
                                  onClick={() => setIsColorPickerOpen(prev => !prev)}
                                  className={`p-1.5 rounded-lg hover:bg-stone-200 cursor-pointer transition-colors flex flex-col items-center justify-center relative ${
                                    isColorPickerOpen ? 'bg-stone-200' : ''
                                  }`}
                                  title="Text Color"
                                >
                                  <span className="font-serif font-black text-xs leading-none text-black">A</span>
                                  <span 
                                    className="w-3 h-0.5 mt-0.5 rounded-full" 
                                    style={{ backgroundColor: activeTextColor }} 
                                  />
                                </button>

                                {/* Color Popover Palette */}
                                <AnimatePresence>
                                  {isColorPickerOpen && (
                                    <motion.div
                                      initial={{ opacity: 0, scale: 0.95, y: -4 }}
                                      animate={{ opacity: 1, scale: 1, y: 0 }}
                                      exit={{ opacity: 0, scale: 0.95, y: -4 }}
                                      transition={{ duration: 0.12 }}
                                      className="absolute left-0 top-full mt-1.5 z-40 p-2.5 bg-white rounded-2xl shadow-xl border border-stone-200 w-44"
                                    >
                                      <div className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-2 px-0.5 flex items-center justify-between">
                                        <span>Text Color</span>
                                        <span className="font-mono text-[9px] lowercase opacity-75">{activeTextColor}</span>
                                      </div>

                                      <div className="grid grid-cols-5 gap-1.5">
                                        {TEXT_COLORS.map(c => {
                                          const isSelected = activeTextColor.toLowerCase() === c.hex.toLowerCase();
                                          return (
                                            <button
                                              key={c.hex}
                                              id={`btn-color-swatch-${c.label.toLowerCase().replace(/\s+/g, '-')}`}
                                              type="button"
                                              onClick={() => applyTextColor(c.hex)}
                                              className={`w-6 h-6 rounded-full transition-transform cursor-pointer relative flex items-center justify-center hover:scale-110 shadow-sm border ${c.border} ${
                                                isSelected ? 'ring-2 ring-offset-1 ring-amber-500 scale-110' : ''
                                              }`}
                                              style={{ backgroundColor: c.hex }}
                                              title={`${c.label} (${c.hex})`}
                                            >
                                              {isSelected && (
                                                <Check className="w-3 h-3 text-white drop-shadow-sm stroke-[3]" />
                                              )}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            </div>

                            {/* Right: Guided Template Prompts */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-bold text-stone-600 dark:text-stone-300 uppercase tracking-wider hidden sm:inline-block mr-0.5">Templates:</span>
                              {TEMPLATES.map(t => (
                                <button
                                  key={t.name}
                                  id={`btn-template-${t.name.toLowerCase().replace(/\s+/g, '-')}`}
                                  type="button"
                                  onClick={() => insertTemplateAtCursor(t.html)}
                                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-500/10 text-amber-900 hover:bg-amber-500/20 active:scale-95 border border-amber-500/20 transition-all cursor-pointer inline-flex items-center"
                                  title={`Insert ${t.name} template prompt`}
                                >
                                  +{t.name}
                                </button>
                              ))}
                            </div>

                          </div>

                          {/* Live Visual ContentEditable Editor Surface */}
                          <div className="relative flex-1 flex flex-col min-h-[260px]">
                            <div
                              ref={editorRef}
                              id="editor-journal-content"
                              contentEditable={true}
                              onInput={() => setContent(editorRef.current?.innerHTML || '')}
                              data-placeholder="Write freely. Thoughts, reflections, frustrations, insights..."
                              style={{ color: '#000000' }}
                              className="journal-editor-surface w-full flex-1 min-h-[260px] bg-transparent text-black text-neutral-900 text-sm leading-relaxed focus:outline-none resize-none font-sans overflow-y-auto"
                            />
                          </div>

                          {/* Quick Tag Tap Chips */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-stone-300">
                            <span className="text-[11px] font-bold text-stone-500 mr-1">Tags:</span>
                            {QUICK_TAG_CHIPS.map(chip => {
                              const isIncluded = tags.includes(chip.replace('#', ''));
                              return (
                                <button
                                  key={chip}
                                  type="button"
                                  onClick={() => toggleQuickTag(chip)}
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                                    isIncluded
                                      ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                                      : 'bg-white/80 border-stone-300 text-stone-700 hover:bg-white'
                                  }`}
                                >
                                  {chip}
                                </button>
                              );
                            })}
                          </div>

                        </div>

                        {/* RIGHT / SECONDARY PANE: Real-Time Visible Output Display */}
                        <div className="flex flex-col rounded-2xl bg-white/95 p-4 sm:p-5 border border-amber-900/15 shadow-md backdrop-blur-sm">
                          
                          {/* Live Output Banner & Stats */}
                          <div className="flex items-center justify-between pb-3 mb-3 border-b border-stone-200">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50" />
                              <span className="text-xs font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                                <span>Live Output</span>
                                <span className="text-[10px] font-normal text-stone-500 lowercase">(real-time)</span>
                              </span>
                            </div>

                            <div className="flex items-center gap-2 text-[10px] font-mono text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md">
                              <span>⚡ {liveWordCount} words</span>
                              <span>•</span>
                              <span>{liveCharCount} chars</span>
                            </div>
                          </div>

                          {/* Live Rendered Header */}
                          <div className="pb-2">
                            <div className="flex items-center gap-2 text-xs font-bold text-stone-500">
                              <span>{formatDateDisplay(date)}</span>
                              {mood && (() => {
                                const mObj = MOODS.find(m => m.id === mood);
                                return mObj ? (
                                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-800 text-[10px] font-extrabold flex items-center gap-1">
                                    <span>{mObj.emoji}</span>
                                    <span>{mObj.label}</span>
                                  </span>
                                ) : null;
                              })()}
                            </div>

                            <h3 id="journal-split-preview-title" style={{ color: '#000000' }} className="journal-view-title text-lg sm:text-xl font-black text-black text-neutral-900 mt-1 tracking-tight">
                              {title.trim() ? title : <span className="text-stone-500 italic font-normal text-base">Untitled Reflection</span>}
                            </h3>
                          </div>

                          {/* Live Rendered Reflection Content */}
                          <div id="journal-split-preview-content" style={{ color: '#000000' }} className="journal-rendered-content flex-1 py-3 text-black text-neutral-900 text-sm leading-relaxed overflow-y-auto max-h-[380px] pr-1">
                            {renderRichContent(content, 'Your reflection will render here with full formatting, colors, and styling as you type...')}
                          </div>

                          {/* Active Tags Preview */}
                          {tags.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1 pt-2.5 mt-2 border-t border-stone-200">
                              {tags.map(t => (
                                <span key={t} className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-800 text-[10px] font-bold">
                                  #{t}
                                </span>
                              ))}
                            </div>
                          )}

                        </div>

                      </div>
                    )}

                  </div>
                ) : activeEntry ? (
                  /* --- VIEW ENTRY CANVAS --- */
                  <div className="flex flex-col gap-4 flex-1">
                    
                    {/* View Entry Header */}
                    <div className="flex items-start justify-between gap-4 pb-3 border-b border-stone-300 dark:border-stone-800">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-stone-500 dark:text-stone-400">
                          <span>{activeEntry.date}</span>
                          {activeEntry.mood && (() => {
                            const mObj = MOODS.find(m => m.id === activeEntry.mood);
                            return mObj ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-stone-800/80 border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-[10px] font-extrabold flex items-center gap-1">
                                <span>{mObj.emoji}</span>
                                <span>{mObj.label}</span>
                              </span>
                            ) : null;
                          })()}
                        </div>

                        <h2 id="journal-saved-view-title" style={{ color: '#000000' }} className="journal-view-title text-xl sm:text-2xl font-black text-black text-neutral-900 mt-1.5 tracking-tight">
                          {activeEntry.title}
                        </h2>
                      </div>

                      {/* Action Pills: Upload to Drive, Edit, Delete */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Format selector pill */}
                        <div className="flex items-center bg-white/80 dark:bg-stone-800/80 rounded-full border border-stone-300 dark:border-stone-700 p-0.5 shadow-sm">
                          {(['markdown', 'txt', 'json', 'doc'] as const).map(fmt => (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() => setExportDriveFormat(fmt)}
                              className={`px-2 py-0.5 text-[10px] font-bold rounded-full transition-all cursor-pointer ${
                                exportDriveFormat === fmt
                                  ? 'bg-amber-500 text-white shadow-xs'
                                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                              }`}
                              title={`Export format: ${fmt === 'doc' ? 'Google Doc' : `.${fmt}`}`}
                            >
                              {fmt === 'doc' ? 'Doc' : fmt.toUpperCase()}
                            </button>
                          ))}
                        </div>

                        {/* Upload to Google Drive Button */}
                        <button
                          id="btn-upload-to-drive"
                          type="button"
                          onClick={() => handleExportEntryToDrive(activeEntry, exportDriveFormat)}
                          disabled={isExportingDriveId === activeEntry.id}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                            activeEntry.syncedToDrive
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-amber-600 hover:bg-amber-700 text-white active:scale-95'
                          } ${isExportingDriveId === activeEntry.id ? 'opacity-70 cursor-wait' : ''}`}
                          title="Upload / Export this entry to Google Drive"
                        >
                          {isExportingDriveId === activeEntry.id ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : activeEntry.syncedToDrive ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Update on Drive</span>
                            </>
                          ) : (
                            <>
                              <CloudUpload className="w-3.5 h-3.5" />
                              <span>Upload to Drive</span>
                            </>
                          )}
                        </button>

                        <button
                          id="btn-edit-journal-entry"
                          onClick={() => handleStartEdit(activeEntry)}
                          className="px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-stone-800/80 hover:bg-white dark:hover:bg-stone-700 border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-100 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>Edit</span>
                        </button>

                        <button
                          id="btn-delete-journal-entry"
                          onClick={() => {
                            if (confirm(`Delete reflection "${activeEntry.title}"?`)) {
                              onDeleteEntry(activeEntry.id);
                            }
                          }}
                          className="p-2 rounded-full text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Delete entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Entry Body */}
                    <div id="journal-saved-view-content" style={{ color: '#000000' }} className="journal-rendered-content flex-1 text-black text-neutral-900 text-sm leading-relaxed font-sans py-2 overflow-y-auto">
                      {renderRichContent(activeEntry.content)}
                    </div>

                    {/* Footer Tags & Stats */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-300 dark:border-stone-800 text-[11px] text-stone-500">
                      <div className="flex flex-wrap gap-1">
                        {activeEntry.tags?.map(t => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-800 text-[10px] font-bold"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                      <span className="font-mono text-stone-600">{activeEntry.wordCount || 0} words</span>
                    </div>

                  </div>
                ) : (
                  /* --- EMPTY SELECTION STATE --- */
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-stone-400">
                    <BookOpen className="w-12 h-12 text-amber-500/40 mb-3" />
                    <h3 className="font-black text-sm text-stone-800 dark:text-stone-200">
                      No Entry Selected
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 max-w-xs">
                      Pick a past entry from the drawer or tap below to record a fresh thought.
                    </p>
                    <button
                      onClick={handleStartNewEntry}
                      className="mt-4 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-full text-xs font-black shadow-md flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Write New Entry
                    </button>
                  </div>
                )}

              </div>

            </motion.div>
          )}

          {/* ========================================================================= */}
          {/* SUB-TAB 2: INTERRUPTED / FAILED SESSIONS LOG (Visual Timeline & Chips)     */}
          {/* ========================================================================= */}
          {activeSubTab === 'failed_sessions' && (
            <motion.div
              key="failed-sessions-view"
              initial={{ opacity: 0, rotateY: -3 }}
              animate={{ opacity: 1, rotateY: 0 }}
              exit={{ opacity: 0, rotateY: 3 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-5"
            >
              
              {/* Mini Calendar Strip (Date Jump Chips) */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                <button
                  onClick={() => setSelectedDateFilter('all')}
                  className={`px-4 py-2 rounded-full text-xs font-black transition-all shrink-0 cursor-pointer ${
                    selectedDateFilter === 'all'
                      ? 'bg-rose-500 text-white shadow-md'
                      : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                  }`}
                >
                  All Dates ({sessions.filter(s => !s.completed || s.status === 'interrupted').length})
                </button>

                {pastDays.map(d => (
                  <button
                    key={d.dateStr}
                    onClick={() => setSelectedDateFilter(d.dateStr)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                      selectedDateFilter === d.dateStr
                        ? 'bg-rose-500 text-white shadow-md'
                        : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    <span>{d.label}</span>
                    {d.count > 0 && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-rose-950 text-rose-300 font-extrabold">
                        {d.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Filter Chips & Quick Search */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-stone-900/60 border border-stone-800">
                
                {/* Search */}
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="input-failed-sessions-search"
                    type="text"
                    value={failedSearchQuery}
                    onChange={e => setFailedSearchQuery(e.target.value)}
                    placeholder="Search failure notes or tasks..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-full bg-stone-800 border border-stone-700 text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>

                {/* Reason Tap Filter Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                  {['all', 'Lost Focus', 'Distraction', 'Urgent Task', 'Fatigue'].map(r => (
                    <button
                      key={r}
                      onClick={() => setSelectedReasonChip(r)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 transition-all cursor-pointer ${
                        selectedReasonChip === r
                          ? 'bg-rose-600 text-white'
                          : 'bg-stone-800 text-stone-400 hover:text-white'
                      }`}
                    >
                      {r === 'all' ? 'All Reasons' : r}
                    </button>
                  ))}
                </div>

              </div>

              {/* Interrupted Sessions Timeline Feed */}
              <div className="flex flex-col gap-3">
                {failedSessions.length === 0 ? (
                  <div className="p-12 rounded-3xl bg-stone-900/40 border border-stone-800 text-center">
                    <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2 opacity-80" />
                    <h4 className="text-sm font-black text-stone-200">No Interrupted Sessions Found</h4>
                    <p className="text-xs text-stone-400 mt-0.5">
                      Clean focus momentum! No early terminations recorded for this filter.
                    </p>
                  </div>
                ) : (
                  failedSessions.map((session, idx) => {
                    const targetMins = session.targetMinutes || 25;
                    const actualMins = session.durationMinutes || 1;
                    const progressPct = Math.min(100, Math.round((actualMins / targetMins) * 100));

                    const dateObj = new Date(session.startTime);
                    const timeLabel = dateObj.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
                    const dateLabel = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

                    const timerTypeLabel = session.timerType === 'deep' ? 'Deep Work' : session.timerType === 'custom' ? 'Custom' : 'Pomodoro';

                    return (
                      <motion.div
                        key={session.id || idx}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 sm:p-5 rounded-3xl bg-stone-900/80 border border-stone-800 hover:border-rose-500/40 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md"
                      >
                        {/* Left: Metadata & Stamped Diary Note */}
                        <div className="flex-1 flex flex-col gap-2">
                          
                          {/* Header: Date, Time & Timer Type */}
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono text-stone-400 font-bold">
                              {dateLabel} • {timeLabel}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-stone-800 text-stone-300 text-[10px] font-black uppercase">
                              {timerTypeLabel}
                            </span>
                            {session.category && (
                              <span className="px-2 py-0.5 rounded-full bg-indigo-950/60 text-indigo-300 text-[10px] font-bold">
                                {session.category}
                              </span>
                            )}
                            {session.taskTitle && (
                              <span className="text-[10px] text-stone-400 truncate max-w-xs">
                                Task: <strong className="text-stone-200">{session.taskTitle}</strong>
                              </span>
                            )}
                          </div>

                          {/* Failure Reason Tag & Thought */}
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-black flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>{session.interruptionReason || 'Early Termination'}</span>
                            </span>

                            {session.notes && (
                              <p className="text-xs text-stone-300 italic">
                                "{session.notes.replace(/\[Interrupted:[^\]]+\]\s*/g, '')}"
                              </p>
                            )}
                          </div>

                        </div>

                        {/* Right: Visual Duration Comparison Bar & Reflect Action */}
                        <div className="flex items-center justify-between md:justify-end gap-5 border-t md:border-t-0 pt-3 md:pt-0 border-stone-800/80 min-w-[260px]">
                          
                          {/* Visual Metric Split Progress Bar */}
                          <div className="flex-1 max-w-[160px]">
                            <div className="flex items-center justify-between text-[11px] font-mono font-bold text-stone-400 mb-1">
                              <span className="text-rose-400">{actualMins}m actual</span>
                              <span>{targetMins}m target</span>
                            </div>
                            <div className="w-full h-2 bg-stone-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-rose-500 to-amber-500 rounded-full"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                          </div>

                          {/* Reflect in Diary Button */}
                          <button
                            onClick={() => handleReflectOnFailedSession(session)}
                            className="px-3.5 py-2 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                            title="Turn this interrupted session into a reflection note"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Reflect</span>
                          </button>

                        </div>

                      </motion.div>
                    );
                  })
                )}
              </div>

            </motion.div>
          )}

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 2. MATERIAL YOU FLOATING ACTION BUTTON (FAB) FOR + QUICK NOTE / NEW ENTRY  */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {activeSubTab === 'personal' && (
          <motion.button
            key="fab-new-journal-entry"
            id="fab-new-journal-entry"
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            transition={{ duration: 0.18 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={handleStartNewEntry}
            className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-40 p-4 sm:px-6 sm:py-3.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-stone-950 font-black text-xs sm:text-sm shadow-2xl shadow-amber-500/40 border border-amber-300/40 flex items-center gap-2.5 cursor-pointer backdrop-blur-md"
            title="Compose a quick reflection"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span className="hidden sm:inline">New Reflection</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* GOOGLE DRIVE JOURNAL INTEGRATION MODAL & AI SUMMARIZER */}
      <GoogleDriveJournalModal
        isOpen={isDriveModalOpen}
        onClose={() => setIsDriveModalOpen(false)}
        entries={entries}
        onImportEntries={imported => {
          if (onImportEntries) {
            onImportEntries(imported);
          }
        }}
      />

    </div>
  );
}
