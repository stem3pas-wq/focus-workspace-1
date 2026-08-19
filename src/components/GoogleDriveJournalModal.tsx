import React, { useState, useEffect } from 'react';
import {
  Cloud,
  Folder,
  FileText,
  RefreshCw,
  Sparkles,
  Check,
  AlertCircle,
  ExternalLink,
  Download,
  Upload,
  Settings as SettingsIcon,
  Shield,
  Clock,
  Tag,
  CheckCircle2,
  X,
  FileCode,
  Layers,
  ArrowRight,
  Eye,
  Plus,
  BookOpen
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { JournalEntry, DriveJournalConfig, DriveJournalFile, DriveFileFormat, DriveSyncFrequency, DriveAccessScope } from '../types';
import {
  getDriveJournalConfig,
  saveDriveJournalConfig,
  listDriveJournalFiles,
  fetchDriveFileContent,
  saveEntryToGoogleDrive,
  appendEntryToDriveLogFile,
  syncAndIngestDriveEntries,
  generateAIJournalSummary,
  saveAISummaryToGoogleDrive,
  getCachedDriveIndex,
  getCachedDriveEntries,
  DriveAISummaryResult,
  DEFAULT_DRIVE_CONFIG
} from '../services/googleDriveApi';
import { googleSignIn, getAccessToken } from '../lib/googleAuth';

interface GoogleDriveJournalModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: JournalEntry[];
  onImportEntries: (imported: JournalEntry[]) => void;
  onSaveCurrentEntryToDrive?: (entry: JournalEntry) => void;
}

type ModalTab = 'settings' | 'files' | 'ai_summary' | 'sync_actions';

export const GoogleDriveJournalModal: React.FC<GoogleDriveJournalModalProps> = ({
  isOpen,
  onClose,
  entries,
  onImportEntries,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('files');
  const [config, setConfig] = useState<DriveJournalConfig>(getDriveJournalConfig());
  const [driveFiles, setDriveFiles] = useState<DriveJournalFile[]>(getCachedDriveIndex());
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  
  // File Preview Modal State
  const [previewFile, setPreviewFile] = useState<{ name: string; content: string; fileId: string } | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // AI Summary State
  const [aiSummary, setAiSummary] = useState<DriveAISummaryResult | null>(null);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isSavingSummaryToDrive, setIsSavingSummaryToDrive] = useState(false);

  // Load config & files when opened
  useEffect(() => {
    if (isOpen) {
      const currentConfig = getDriveJournalConfig();
      setConfig(currentConfig);
      refreshFileList();
      
      // Precompute AI summary if entries exist
      if (entries.length > 0) {
        setAiSummary(generateAIJournalSummary(entries));
      }
    }
  }, [isOpen, entries]);

  const showStatus = (type: 'success' | 'error' | 'info', text: string, duration = 4000) => {
    setStatusMessage({ type, text });
    if (duration > 0) {
      setTimeout(() => setStatusMessage(null), duration);
    }
  };

  const refreshFileList = async () => {
    const token = await getAccessToken();
    if (!token) {
      // If not authenticated with Google Drive, keep cached index without popping errors
      return;
    }
    setIsLoadingFiles(true);
    try {
      const res = await listDriveJournalFiles();
      if (res.success && res.files) {
        setDriveFiles(res.files);
      } else if (res.error && res.error !== 'Google Drive is not connected.') {
        showStatus('error', res.error);
      }
    } catch (err: any) {
      showStatus('error', err.message || 'Failed to list Google Drive files');
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleSaveConfig = () => {
    saveDriveJournalConfig(config);
    showStatus('success', 'Google Drive Journal configuration saved!');
  };

  const handleSyncAndIngest = async () => {
    setIsSyncing(true);
    showStatus('info', 'Connecting to Google Drive & indexing entries...', 0);
    try {
      let token = await getAccessToken();
      if (!token) {
        const authRes = await googleSignIn();
        token = authRes?.accessToken || null;
        if (!token) {
          showStatus('error', 'Google Drive connection required.');
          setIsSyncing(false);
          return;
        }
      }
      const res = await syncAndIngestDriveEntries();
      if (res.success && res.entries.length > 0) {
        onImportEntries(res.entries);
        showStatus('success', `Successfully indexed & synced ${res.entries.length} entries from Google Drive!`);
        refreshFileList();
      } else if (res.success) {
        showStatus('info', 'Google Drive folder checked. No new journal entries found.');
        refreshFileList();
      } else {
        showStatus('error', res.error || 'Failed to ingest entries.');
      }
    } catch (err: any) {
      showStatus('error', err.message || 'Error communicating with Google Drive.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportAllToDrive = async () => {
    if (config.accessScope === 'read_only') {
      showStatus('error', 'Drive is set to Read-Only mode. Switch to Read/Write under Settings to save.');
      return;
    }

    setIsSyncing(true);
    showStatus('info', `Exporting ${entries.length} journal entries to Google Drive...`, 0);
    let successCount = 0;
    try {
      let token = await getAccessToken();
      if (!token) {
        const authRes = await googleSignIn();
        token = authRes?.accessToken || null;
        if (!token) {
          showStatus('error', 'Google Drive connection required.');
          setIsSyncing(false);
          return;
        }
      }
      for (const entry of entries) {
        const res = await saveEntryToGoogleDrive(entry, config);
        if (res.success) successCount++;
      }
      showStatus('success', `Exported ${successCount} entries to Google Drive folder "${config.folderPath}"!`);
      refreshFileList();
    } catch (err: any) {
      showStatus('error', err.message || 'Failed to export entries to Google Drive.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAppendToConsolidatedLog = async () => {
    if (config.accessScope === 'read_only') {
      showStatus('error', 'Drive is set to Read-Only mode. Switch to Read/Write under Settings to save.');
      return;
    }

    if (entries.length === 0) {
      showStatus('error', 'No entries to append.');
      return;
    }

    setIsSyncing(true);
    showStatus('info', 'Appending entries to consolidated Google Drive log...', 0);
    try {
      const latestEntry = entries[0];
      const res = await appendEntryToDriveLogFile(latestEntry);
      if (res.success) {
        showStatus('success', 'Appended entry to daily_journal_logs.md in Google Drive!');
        refreshFileList();
      } else {
        showStatus('error', res.error || 'Failed to append entry.');
      }
    } catch (err: any) {
      showStatus('error', err.message || 'Error appending log to Google Drive.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePreviewFile = async (file: DriveJournalFile) => {
    setIsLoadingPreview(true);
    try {
      const content = await fetchDriveFileContent(file.id, file.mimeType);
      setPreviewFile({ name: file.name, content, fileId: file.id });
    } catch (err: any) {
      showStatus('error', err.message || 'Failed to preview file from Google Drive.');
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleImportSingleFile = (fileName: string, content: string, fileId: string) => {
    const entry: JournalEntry = {
      id: fileId || `drive_${Date.now()}`,
      title: fileName.replace(/\.(md|txt|json)$/i, ''),
      content: content,
      date: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      mood: 'focused',
      tags: ['#drive_import'],
      syncedToDrive: true,
      driveFileId: fileId,
    };
    onImportEntries([entry]);
    setPreviewFile(null);
    showStatus('success', `Imported "${entry.title}" into your journal!`);
  };

  const handleGenerateAISummary = () => {
    setIsGeneratingAI(true);
    setTimeout(() => {
      const summary = generateAIJournalSummary(entries);
      setAiSummary(summary);
      setIsGeneratingAI(false);
      showStatus('success', 'AI Journal Executive Summary generated!');
    }, 600);
  };

  const handleSaveAISummaryToDrive = async () => {
    if (!aiSummary) return;
    if (config.accessScope === 'read_only') {
      showStatus('error', 'Drive is set to Read-Only mode. Switch to Read/Write under Settings to save.');
      return;
    }

    setIsSavingSummaryToDrive(true);
    try {
      const res = await saveAISummaryToGoogleDrive(aiSummary);
      if (res.success) {
        showStatus('success', 'Saved AI Executive Summary to your Google Drive folder!');
        refreshFileList();
      } else {
        showStatus('error', res.error || 'Failed to save AI summary.');
      }
    } catch (err: any) {
      showStatus('error', err.message || 'Error saving summary to Google Drive.');
    } finally {
      setIsSavingSummaryToDrive(false);
    }
  };

  const handleReauthenticate = async () => {
    try {
      const res = await googleSignIn();
      if (res?.accessToken) {
        showStatus('success', 'Google Drive authorization refreshed successfully!');
        refreshFileList();
      }
    } catch (err: any) {
      showStatus('error', err.message || 'Failed to re-authenticate.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-stone-900 border border-amber-900/40 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-stone-100">
        
        {/* TOP MODAL HEADER */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-stone-800 bg-stone-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400">
              <Cloud className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-stone-100">Google Drive Journal Integration</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  AI Studios
                </span>
              </div>
              <p className="text-xs text-stone-400 mt-0.5">
                Target Folder: <span className="font-mono text-amber-300/90">{config.folderPath}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleReauthenticate}
              className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Refresh Google OAuth connection"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Re-auth</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* STATUS BANNER */}
        <AnimatePresence>
          {statusMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className={`px-6 py-2.5 text-xs font-medium flex items-center gap-2 border-b ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800/60'
                  : statusMessage.type === 'error'
                  ? 'bg-rose-950/80 text-rose-300 border-rose-800/60'
                  : 'bg-amber-950/80 text-amber-300 border-amber-800/60'
              }`}
            >
              {statusMessage.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              {statusMessage.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
              {statusMessage.type === 'info' && <RefreshCw className="w-4 h-4 text-amber-400 animate-spin shrink-0" />}
              <span className="flex-1">{statusMessage.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* NAVIGATION TABS */}
        <div className="flex items-center gap-1 px-6 pt-3 border-b border-stone-800 bg-stone-950/30">
          <button
            onClick={() => setActiveTab('files')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer border-b-2 ${
              activeTab === 'files'
                ? 'border-amber-400 text-amber-300 bg-stone-800/60'
                : 'border-transparent text-stone-400 hover:text-stone-200 hover:bg-stone-800/30'
            }`}
          >
            <Folder className="w-3.5 h-3.5" />
            <span>Drive Files</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-stone-800 font-mono">
              {driveFiles.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('ai_summary')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer border-b-2 ${
              activeTab === 'ai_summary'
                ? 'border-amber-400 text-amber-300 bg-stone-800/60'
                : 'border-transparent text-stone-400 hover:text-stone-200 hover:bg-stone-800/30'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>AI Summarizer & Insights</span>
          </button>

          <button
            onClick={() => setActiveTab('sync_actions')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer border-b-2 ${
              activeTab === 'sync_actions'
                ? 'border-amber-400 text-amber-300 bg-stone-800/60'
                : 'border-transparent text-stone-400 hover:text-stone-200 hover:bg-stone-800/30'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Sync & Export Actions</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer border-b-2 ${
              activeTab === 'settings'
                ? 'border-amber-400 text-amber-300 bg-stone-800/60'
                : 'border-transparent text-stone-400 hover:text-stone-200 hover:bg-stone-800/30'
            }`}
          >
            <SettingsIcon className="w-3.5 h-3.5" />
            <span>Parameters & Config</span>
          </button>
        </div>

        {/* MODAL BODY (SCROLLABLE) */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* TAB 1: DRIVE FILES INDEX */}
          {activeTab === 'files' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-stone-950/60 border border-stone-800">
                <div>
                  <h3 className="text-sm font-bold text-stone-200 flex items-center gap-2">
                    <Folder className="w-4 h-4 text-amber-400" />
                    Target Folder: {config.folderPath}
                  </h3>
                  <p className="text-xs text-stone-400 mt-0.5">
                    Indexed {driveFiles.length} journal files in your personal Google Drive container.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={refreshFileList}
                    disabled={isLoadingFiles}
                    className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                    <span>Refresh Index</span>
                  </button>

                  <button
                    onClick={handleSyncAndIngest}
                    disabled={isSyncing}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Ingest to Journal</span>
                  </button>
                </div>
              </div>

              {/* FILE LIST */}
              {isLoadingFiles ? (
                <div className="py-12 flex flex-col items-center justify-center text-stone-400 gap-3">
                  <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
                  <p className="text-xs font-medium">Scanning Google Drive directory...</p>
                </div>
              ) : driveFiles.length === 0 ? (
                <div className="py-12 px-6 rounded-2xl border border-dashed border-stone-800 text-center flex flex-col items-center justify-center gap-3">
                  <div className="p-3 rounded-full bg-stone-800 text-stone-400">
                    <Folder className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-stone-300">No journal files indexed yet</p>
                    <p className="text-xs text-stone-500 mt-1 max-w-sm">
                      Export your journal entries or sync from Google Drive to index files under <span className="font-mono text-amber-400/80">{config.folderPath}</span>.
                    </p>
                  </div>
                  <button
                    onClick={handleExportAllToDrive}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-md mt-2"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Export {entries.length} Current Entries to Drive</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {driveFiles.map(file => (
                    <div
                      key={file.id}
                      className="p-4 rounded-2xl bg-stone-950/50 border border-stone-800 hover:border-amber-500/40 transition-all flex flex-col justify-between gap-3 group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 shrink-0 mt-0.5">
                            {file.name.endsWith('.json') ? (
                              <FileCode className="w-4 h-4" />
                            ) : (
                              <FileText className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-stone-200 group-hover:text-amber-300 transition-colors line-clamp-1">
                              {file.name}
                            </h4>
                            <div className="flex items-center gap-2 text-[10px] text-stone-400 mt-1 font-mono">
                              <span>{file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString() : 'N/A'}</span>
                              {file.size && <span>• {file.size}</span>}
                            </div>
                          </div>
                        </div>

                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-stone-500 hover:text-amber-400 p-1 transition-colors"
                            title="Open in Google Drive"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-900">
                        <button
                          onClick={() => handlePreviewFile(file)}
                          disabled={isLoadingPreview}
                          className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-[11px] font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Preview</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: AI SUMMARIZER & INSIGHTS */}
          {activeTab === 'ai_summary' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-amber-950/30 border border-amber-500/30">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-stone-100">AI Studios Executive Journal Insights</h3>
                    <p className="text-xs text-stone-400 mt-0.5">
                      Synthesizes productivity trajectory, recurring friction, and mood momentum.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleGenerateAISummary}
                    disabled={isGeneratingAI}
                    className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingAI ? 'animate-spin' : ''}`} />
                    <span>Regenerate Analysis</span>
                  </button>

                  <button
                    onClick={handleSaveAISummaryToDrive}
                    disabled={isSavingSummaryToDrive || !aiSummary}
                    className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSummaryToDrive ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>Save to Drive</span>
                  </button>
                </div>
              </div>

              {aiSummary && (
                <div className="space-y-4">
                  {/* Executive Summary Card */}
                  <div className="p-5 rounded-2xl bg-stone-950/60 border border-stone-800 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                      <BookOpen className="w-4 h-4" />
                      <span>EXECUTIVE SUMMARY</span>
                    </div>
                    <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
                      {aiSummary.summary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Behavioral Insights */}
                    <div className="p-5 rounded-2xl bg-stone-950/60 border border-stone-800 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                        <Sparkles className="w-4 h-4" />
                        <span>KEY BEHAVIORAL INSIGHTS</span>
                      </div>
                      <ul className="space-y-2">
                        {aiSummary.keyInsights.map((insight, idx) => (
                          <li key={idx} className="text-xs text-stone-300 flex items-start gap-2 leading-relaxed">
                            <span className="text-emerald-400 font-bold">•</span>
                            <span>{insight}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Action Items */}
                    <div className="p-5 rounded-2xl bg-stone-950/60 border border-stone-800 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>RECOMMENDED ACTIONS</span>
                      </div>
                      <ul className="space-y-2">
                        {aiSummary.actionItems.map((action, idx) => (
                          <li key={idx} className="text-xs text-stone-300 flex items-start gap-2 leading-relaxed">
                            <span className="text-amber-400 font-bold">✓</span>
                            <span>{action}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Mood & Energy Trajectory */}
                  <div className="p-4 rounded-2xl bg-stone-950/40 border border-stone-800 flex items-center justify-between text-xs">
                    <span className="text-stone-400">Mood & Mindset Trajectory:</span>
                    <span className="font-bold text-amber-300">{aiSummary.moodTrends}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SYNC & EXPORT ACTIONS */}
          {activeTab === 'sync_actions' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Action 1: Export Full Archive */}
                <div className="p-5 rounded-2xl bg-stone-950/60 border border-stone-800 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5 text-amber-400 font-bold text-sm mb-1.5">
                      <Upload className="w-4 h-4" />
                      <h4>Export All Entries as Markdown</h4>
                    </div>
                    <p className="text-xs text-stone-400 leading-relaxed">
                      Saves each of your {entries.length} journal logs as separate formatted <span className="font-mono text-stone-300">.md</span> files inside <span className="font-mono text-amber-300/80">{config.folderPath}</span>.
                    </p>
                  </div>
                  <button
                    onClick={handleExportAllToDrive}
                    disabled={isSyncing || config.accessScope === 'read_only'}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSyncing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    <span>Save {entries.length} Entries to Drive</span>
                  </button>
                </div>

                {/* Action 2: Ingest from Drive */}
                <div className="p-5 rounded-2xl bg-stone-950/60 border border-stone-800 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5 text-emerald-400 font-bold text-sm mb-1.5">
                      <Download className="w-4 h-4" />
                      <h4>Sync & Ingest from Drive</h4>
                    </div>
                    <p className="text-xs text-stone-400 leading-relaxed">
                      Reads and parses all plain text, Markdown, or Docs in your target Google Drive folder, indexing them directly into AI Studios.
                    </p>
                  </div>
                  <button
                    onClick={handleSyncAndIngest}
                    disabled={isSyncing}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSyncing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    <span>Ingest & Sync Entries</span>
                  </button>
                </div>

                {/* Action 3: Append to Consolidated Log */}
                <div className="p-5 rounded-2xl bg-stone-950/60 border border-stone-800 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5 text-blue-400 font-bold text-sm mb-1.5">
                      <Layers className="w-4 h-4" />
                      <h4>Append to Daily Log File</h4>
                    </div>
                    <p className="text-xs text-stone-400 leading-relaxed">
                      Appends your latest reflection to a single consolidated <span className="font-mono text-stone-300">daily_journal_logs.md</span> file in Drive.
                    </p>
                  </div>
                  <button
                    onClick={handleAppendToConsolidatedLog}
                    disabled={isSyncing || config.accessScope === 'read_only'}
                    className="w-full py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4 text-blue-400" />
                    <span>Append to Consolidated Log</span>
                  </button>
                </div>

                {/* Action 4: Save AI Summary to Drive */}
                <div className="p-5 rounded-2xl bg-stone-950/60 border border-stone-800 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5 text-purple-400 font-bold text-sm mb-1.5">
                      <Sparkles className="w-4 h-4" />
                      <h4>Export AI Executive Summary</h4>
                    </div>
                    <p className="text-xs text-stone-400 leading-relaxed">
                      Publishes a structured report with insights, mood analysis, and next steps directly to Google Drive.
                    </p>
                  </div>
                  <button
                    onClick={handleSaveAISummaryToDrive}
                    disabled={isSavingSummaryToDrive || config.accessScope === 'read_only'}
                    className="w-full py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-700 border border-purple-500/30 text-purple-300 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    <span>Export Summary Report</span>
                  </button>
                </div>

              </div>
            </div>
          )}

          {/* TAB 4: PARAMETERS & CONFIG (PHASE 1) */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                {/* Parameter 1: DRIVE_FOLDER_PATH */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
                    <Folder className="w-3.5 h-3.5 text-amber-400" />
                    <span>[DRIVE_FOLDER_PATH]</span>
                  </label>
                  <input
                    type="text"
                    value={config.folderPath}
                    onChange={e => setConfig({ ...config, folderPath: e.target.value })}
                    placeholder="My Drive/AI_Studios/Journal_Logs"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-950 border border-stone-800 text-stone-100 text-xs font-mono focus:outline-none focus:border-amber-500"
                  />
                  <p className="text-[11px] text-stone-500">
                    Target directory in Google Drive. Subfolders will be created automatically.
                  </p>
                </div>

                {/* Parameter 2: FILE_FORMAT */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    <span>[FILE_FORMAT]</span>
                  </label>
                  <select
                    value={config.fileFormat}
                    onChange={e => setConfig({ ...config, fileFormat: e.target.value as DriveFileFormat })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-950 border border-stone-800 text-stone-100 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    <option value="markdown">Markdown (.markdown / .md)</option>
                    <option value="txt">Plain Text (.txt)</option>
                    <option value="doc">Google Docs (Native Document)</option>
                    <option value="json">JSON Backup Container (.json)</option>
                  </select>
                  <p className="text-[11px] text-stone-500">
                    Preferred formatting for individual journal entries.
                  </p>
                </div>

                {/* Parameter 3: SYNC_FREQUENCY */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>[SYNC_FREQUENCY]</span>
                  </label>
                  <select
                    value={config.syncFrequency}
                    onChange={e => setConfig({ ...config, syncFrequency: e.target.value as DriveSyncFrequency })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-950 border border-stone-800 text-stone-100 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    <option value="realtime">Real-time (Auto-save on edit / finalize)</option>
                    <option value="daily">Daily Batch Sync</option>
                    <option value="ondemand">On-Demand Manual Sync</option>
                  </select>
                  <p className="text-[11px] text-stone-500">
                    Automated background persistence schedule.
                  </p>
                </div>

                {/* Parameter 4: ACCESS_SCOPE */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-amber-400" />
                    <span>[ACCESS_SCOPE]</span>
                  </label>
                  <select
                    value={config.accessScope}
                    onChange={e => setConfig({ ...config, accessScope: e.target.value as DriveAccessScope })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-950 border border-stone-800 text-stone-100 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    <option value="read_write">Read / Write (Create & update entries directly)</option>
                    <option value="read_only">Read-Only (Analysis & indexing only)</option>
                  </select>
                  <p className="text-[11px] text-stone-500">
                    Permissions level requested for Google Drive operations.
                  </p>
                </div>

              </div>

              {/* Toggles */}
              <div className="p-4 rounded-2xl bg-stone-950/60 border border-stone-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="text-xs font-bold text-stone-200">Auto-Query On Journal Open</h5>
                    <p className="text-[11px] text-stone-400">Automatically sync with Drive folder whenever Journal section opens</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.autoSyncOnOpen}
                    onChange={e => setConfig({ ...config, autoSyncOnOpen: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-stone-900">
                  <div>
                    <h5 className="text-xs font-bold text-stone-200">Auto-Save Finalized Entries</h5>
                    <p className="text-[11px] text-stone-400">Automatically save formatted file to Google Drive upon saving an entry</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.autoSaveFinalized}
                    onChange={e => setConfig({ ...config, autoSaveFinalized: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleSaveConfig}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-2 shadow-md cursor-pointer transition-all"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Configuration</span>
                </button>
              </div>
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-stone-800 bg-stone-950/80 text-xs text-stone-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Google Drive API v3 Connected</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>

      {/* PREVIEW SINGLE FILE MODAL */}
      {previewFile && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-2xl max-h-[80vh] bg-stone-900 border border-stone-700 rounded-3xl p-6 flex flex-col gap-4 text-stone-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-sm text-stone-200">{previewFile.name}</h3>
              </div>
              <button
                onClick={() => setPreviewFile(null)}
                className="p-1 rounded-lg text-stone-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 rounded-xl bg-stone-950 font-mono text-xs text-stone-300 whitespace-pre-wrap leading-relaxed border border-stone-800">
              {previewFile.content}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-stone-500">File ID: {previewFile.fileId}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPreviewFile(null)}
                  className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleImportSingleFile(previewFile.name, previewFile.content, previewFile.fileId)}
                  className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Import into Journal</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
