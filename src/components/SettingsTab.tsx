import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Clock, 
  Sparkles, 
  Volume2, 
  Trash2, 
  Database, 
  Check, 
  Sliders, 
  Play, 
  VolumeX,
  Compass,
  User,
  LogOut,
  ShieldCheck,
  CheckCircle2,
  Bell,
  Maximize2,
  Tag,
  Plus,
  X,
  AlertCircle,
  RotateCcw,
  Edit2,
  Palette,
  Mail,
  Key
} from 'lucide-react';
import { Settings, CategoryOption } from '../types';
import { DEFAULT_SETTINGS, DEFAULT_CATEGORIES, audioSynth } from '../utils';
import { googleSignIn, initAuth, logoutGoogle, isGoogleUser } from '../lib/googleAuth';
import { THEME_LIST } from '../lib/theme';
import { AuthModal } from './AuthModal';

interface SettingsTabProps {
  settings: Settings;
  onUpdateSettings: (settings: Settings) => void;
  onSeedDemoData?: () => void;
  onClearAllData: () => void;
}

export default function SettingsTab({
  settings,
  onUpdateSettings,
  onClearAllData
}: SettingsTabProps) {
  // Auth State
  const [authUser, setAuthUser] = useState<any>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'welcome' | 'email-signin' | 'email-signup'>('welcome');

  // New Category Input State
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#059669');
  const [isAddingCategory, setIsAddingCategory] = useState(false);

  // Editing Category State
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatColor, setEditCatColor] = useState('#059669');

  // Confirm Reset Modal State
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setAuthUser(user);
      },
      () => {
        setAuthUser(null);
      }
    );
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  const handleSignInGoogle = async () => {
    setIsSigningIn(true);
    try {
      const res = await googleSignIn();
      if (res) setAuthUser(res.user);
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
        console.warn('Sign in notice:', err);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleOpenEmailAuth = (mode: 'email-signin' | 'email-signup' = 'email-signin') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleSignOut = async () => {
    await logoutGoogle();
    setAuthUser(null);
    localStorage.removeItem('authModalDismissed');
    setIsAuthModalOpen(true);
  };

  const handleChange = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    onUpdateSettings({
      ...settings,
      [key]: value,
    });
  };

  // Test ambient sound directly in settings
  const handleTestAmbient = (soundType: typeof settings.ambientSound) => {
    if (soundType === 'none') {
      audioSynth.stopAmbient();
      handleChange('ambientSound', 'none');
    } else {
      handleChange('ambientSound', soundType);
      audioSynth.playAmbient(soundType, settings.ambientVolume);
    }
  };

  const handleTestAmbientVolume = (vol: number) => {
    handleChange('ambientVolume', vol);
    audioSynth.setVolume(vol);
  };

  const handleTestAlarmVolume = (vol: number) => {
    handleChange('alarmVolume', vol);
  };

  const handleTestAlarm = () => {
    audioSynth.playAlarm(settings.alarmSound || 'chime', settings.alarmVolume ?? 0.8);
  };

  const handleResetToDefaults = () => {
    if (confirm('Reset timer and flow settings to default standard?')) {
      onUpdateSettings({
        ...DEFAULT_SETTINGS,
        theme: settings.theme, // keep theme preference
      });
      audioSynth.stopAmbient();
    }
  };

  // Category Management Handlers
  const categoriesList: CategoryOption[] = settings.categories && settings.categories.length > 0
    ? settings.categories
    : DEFAULT_CATEGORIES;

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const newCategory: CategoryOption = {
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      color: newCatColor,
    };

    const updated = [...categoriesList, newCategory];
    handleChange('categories', updated);
    setNewCatName('');
    setIsAddingCategory(false);
  };

  const handleStartEditCategory = (cat: CategoryOption) => {
    setEditingCatId(cat.id);
    setEditCatName(cat.name);
    setEditCatColor(cat.color);
    setIsAddingCategory(false);
  };

  const handleSaveEditCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCatId || !editCatName.trim()) return;

    const updated = categoriesList.map(cat => 
      cat.id === editingCatId 
        ? { ...cat, name: editCatName.trim(), color: editCatColor }
        : cat
    );
    handleChange('categories', updated);
    setEditingCatId(null);
    setEditCatName('');
  };

  const handleCancelEditCategory = () => {
    setEditingCatId(null);
    setEditCatName('');
  };

  const handleDeleteCategory = (id: string) => {
    if (categoriesList.length <= 1) {
      alert('You must have at least one category.');
      return;
    }
    const updated = categoriesList.filter(c => c.id !== id);
    handleChange('categories', updated);
    if (editingCatId === id) {
      setEditingCatId(null);
    }
  };

  const handleResetCategoriesToDefault = () => {
    if (confirm('Reset all categories back to the standard default presets?')) {
      handleChange('categories', DEFAULT_CATEGORIES);
      setEditingCatId(null);
      setIsAddingCategory(false);
    }
  };

  return (
    <div id="settings-section" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-12">
      
      {/* LEFT: Core Preferences, Durations, Audio & Categories */}
      <div className="lg:col-span-8 flex flex-col gap-6">
        
        {/* Panel 0: Account & Cloud Sync */}
        <div id="panel-settings-account" className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-4 border-b border-neutral-100 dark:border-neutral-800 pb-4">
            <h3 className="font-sans font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 text-xs">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
              Account & Cloud Sync
            </h3>

            {authUser && (
              <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-[var(--accent-bg-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-[var(--accent-primary)]" /> Connected
              </span>
            )}
          </div>

          {authUser ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200/70 dark:border-neutral-800">
              <div className="flex items-center gap-3">
                {authUser.photoURL ? (
                  <img src={authUser.photoURL} alt="Avatar" className="w-11 h-11 rounded-full border border-neutral-200 object-cover" />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center font-black text-sm shadow-xs">
                    {(authUser.displayName?.[0] || authUser.email?.[0] || 'U').toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-extrabold text-xs text-neutral-800 dark:text-neutral-100">
                      {authUser.displayName || authUser.email?.split('@')[0] || 'Authenticated User'}
                    </h4>
                    <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-neutral-200/80 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300">
                      {isGoogleUser(authUser) ? 'Google Account' : 'Email Account'}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {authUser.email}
                  </p>
                  
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {isGoogleUser(authUser) ? (
                      <>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-[var(--accent-bg-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                          ✓ Google Calendar Sync
                        </span>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-900">
                          ✓ Google Tasks Sync
                        </span>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                          ✓ Google Drive Backup
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-[var(--accent-bg-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                          ✓ Cloud Account Active
                        </span>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
                          ✓ Focus History & Tasks Synced
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  id="btn-settings-account-logout"
                  onClick={handleSignOut}
                  className="px-3.5 py-2 rounded-xl bg-neutral-200 hover:bg-neutral-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-800 dark:text-neutral-200 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 p-5 rounded-2xl bg-[var(--accent-bg-subtle)] border border-[var(--accent-border)]">
              <div>
                <h4 className="font-bold text-xs text-neutral-800 dark:text-neutral-100">
                  Connect Your Account
                </h4>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Sign in with Google OAuth or standard email to synchronize your schedule, daily tasks, focus timer history, and private journals.
                </p>
              </div>

              {/* Dual Auth Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  id="btn-settings-google-login"
                  onClick={handleSignInGoogle}
                  disabled={isSigningIn}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-white hover:bg-neutral-50 dark:bg-neutral-800 dark:hover:bg-neutral-750 text-neutral-800 dark:text-neutral-100 text-xs font-bold transition-all shadow-xs border border-neutral-300 dark:border-neutral-700 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>{isSigningIn ? 'Connecting...' : 'Sign in with Google'}</span>
                </button>

                <button
                  id="btn-settings-email-login"
                  onClick={() => handleOpenEmailAuth('email-signin')}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Sign in with Email</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Panel 1: Focus Durations */}
        <div id="panel-settings-durations" className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 shadow-sm">
          <h3 className="font-sans font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 mb-6 border-b border-neutral-100 dark:border-neutral-800 pb-4 text-xs">
            <Clock className="w-4 h-4 text-[var(--accent-primary)]" /> Focus Cycle Durations (Minutes)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide flex justify-between">
                <span>Focus Duration</span>
                <span className="font-extrabold text-[var(--accent-primary)]">{settings.focusDuration}m</span>
              </label>
              <input
                id="input-focus-dur"
                type="number"
                min="1"
                max="180"
                value={settings.focusDuration}
                onChange={e => handleChange('focusDuration', Math.max(1, parseInt(e.target.value) || 25))}
                className="text-xs font-semibold bg-neutral-50 dark:bg-neutral-800 p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] text-neutral-800 dark:text-neutral-100"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide flex justify-between">
                <span>Short Break</span>
                <span className="font-extrabold text-[var(--accent-primary)]">{settings.shortBreak}m</span>
              </label>
              <input
                id="input-short-break-dur"
                type="number"
                min="1"
                max="60"
                value={settings.shortBreak}
                onChange={e => handleChange('shortBreak', Math.max(1, parseInt(e.target.value) || 5))}
                className="text-xs font-semibold bg-neutral-50 dark:bg-neutral-800 p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] text-neutral-800 dark:text-neutral-100"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide flex justify-between">
                <span>Long Break</span>
                <span className="font-extrabold text-[var(--accent-primary)]">{settings.longBreak}m</span>
              </label>
              <input
                id="input-long-break-dur"
                type="number"
                min="1"
                max="120"
                value={settings.longBreak}
                onChange={e => handleChange('longBreak', Math.max(1, parseInt(e.target.value) || 15))}
                className="text-xs font-semibold bg-neutral-50 dark:bg-neutral-800 p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] text-neutral-800 dark:text-neutral-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6 pt-6 border-t border-neutral-100 dark:border-neutral-800">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide flex justify-between">
                <span>Long Break Interval</span>
                <span className="font-extrabold text-[var(--accent-primary)]">{settings.longBreakInterval} sessions</span>
              </label>
              <select
                id="select-long-break-interval"
                value={settings.longBreakInterval}
                onChange={e => handleChange('longBreakInterval', parseInt(e.target.value))}
                className="text-xs font-semibold bg-neutral-50 dark:bg-neutral-800 p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] text-neutral-700 dark:text-neutral-300"
              >
                <option value={2}>Every 2 focus sessions</option>
                <option value={3}>Every 3 focus sessions</option>
                <option value={4}>Every 4 focus sessions (Default)</option>
                <option value={5}>Every 5 focus sessions</option>
                <option value={6}>Every 6 focus sessions</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide flex justify-between">
                <span>Daily Target Goal</span>
                <span className="font-extrabold text-[var(--accent-primary)]">{settings.dailyTarget} sessions</span>
              </label>
              <input
                id="input-daily-target"
                type="number"
                min="1"
                max="24"
                value={settings.dailyTarget}
                onChange={e => handleChange('dailyTarget', Math.max(1, parseInt(e.target.value) || 4))}
                className="text-xs font-semibold bg-neutral-50 dark:bg-neutral-800 p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] text-neutral-800 dark:text-neutral-100"
              />
            </div>
          </div>
        </div>

        {/* Panel 2: Automation & Session Preferences */}
        <div id="panel-settings-automation" className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 shadow-sm">
          <h3 className="font-sans font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 mb-6 border-b border-neutral-100 dark:border-neutral-800 pb-4 text-xs">
            <Sliders className="w-4 h-4 text-[var(--accent-primary)]" /> Automation & Flow Controls
          </h3>

          <div className="flex flex-col gap-3.5">
            {/* Early Termination Interception Prompt */}
            <label className="flex items-center justify-between cursor-pointer p-3 rounded-2xl bg-neutral-50/70 hover:bg-neutral-50 dark:bg-neutral-800/40 dark:hover:bg-neutral-800 transition-colors border border-neutral-150 dark:border-neutral-800">
              <div className="flex flex-col pr-4">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-100">Interruption Reflection Prompt</span>
                <span className="text-[10px] text-neutral-400 mt-0.5">Prompts for a quick reason and reflection log whenever a focus session is ended early.</span>
              </div>
              <div className="relative flex-shrink-0">
                <input
                  id="toggle-early-termination-prompt"
                  type="checkbox"
                  checked={settings.earlyTerminationPromptEnabled ?? true}
                  onChange={e => handleChange('earlyTerminationPromptEnabled', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-neutral-200 dark:bg-neutral-700 rounded-full peer peer-focus:ring-2 peer-focus:ring-[var(--accent-ring)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-[var(--accent-primary)]"></div>
              </div>
            </label>

            {/* Auto Start Breaks */}
            <label className="flex items-center justify-between cursor-pointer p-3 rounded-2xl bg-neutral-50/70 hover:bg-neutral-50 dark:bg-neutral-800/40 dark:hover:bg-neutral-800 transition-colors border border-neutral-150 dark:border-neutral-800">
              <div className="flex flex-col pr-4">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-100">Auto-start Break Cycles</span>
                <span className="text-[10px] text-neutral-400 mt-0.5">Automatically begins the break countdown as soon as a focus block completes.</span>
              </div>
              <div className="relative flex-shrink-0">
                <input
                  id="toggle-auto-breaks"
                  type="checkbox"
                  checked={settings.autoStartBreaks}
                  onChange={e => handleChange('autoStartBreaks', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-neutral-200 dark:bg-neutral-700 rounded-full peer peer-focus:ring-2 peer-focus:ring-[var(--accent-ring)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-[var(--accent-primary)]"></div>
              </div>
            </label>

            {/* Auto Start Focus */}
            <label className="flex items-center justify-between cursor-pointer p-3 rounded-2xl bg-neutral-50/70 hover:bg-neutral-50 dark:bg-neutral-800/40 dark:hover:bg-neutral-800 transition-colors border border-neutral-150 dark:border-neutral-800">
              <div className="flex flex-col pr-4">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-100">Auto-start Focus Cycles</span>
                <span className="text-[10px] text-neutral-400 mt-0.5">Begins the next focus timer automatically when a break ends.</span>
              </div>
              <div className="relative flex-shrink-0">
                <input
                  id="toggle-auto-focus"
                  type="checkbox"
                  checked={settings.autoStartFocus}
                  onChange={e => handleChange('autoStartFocus', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-neutral-200 dark:bg-neutral-700 rounded-full peer peer-focus:ring-2 peer-focus:ring-[var(--accent-ring)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-[var(--accent-primary)]"></div>
              </div>
            </label>

            {/* Auto Picture-in-Picture on Tab Leave */}
            <label className="flex items-center justify-between cursor-pointer p-3 rounded-2xl bg-neutral-50/70 hover:bg-neutral-50 dark:bg-neutral-800/40 dark:hover:bg-neutral-800 transition-colors border border-neutral-150 dark:border-neutral-800">
              <div className="flex flex-col pr-4">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-100">Picture-in-Picture on Tab Switch</span>
                <span className="text-[10px] text-neutral-400 mt-0.5">Pops open an independent, persistent floating OS mini-window when you switch tabs or minimize the window during an active timer.</span>
              </div>
              <div className="relative flex-shrink-0">
                <input
                  id="toggle-auto-pip"
                  type="checkbox"
                  checked={settings.autoPiPOnTabLeave ?? true}
                  onChange={e => handleChange('autoPiPOnTabLeave', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-neutral-200 dark:bg-neutral-700 rounded-full peer peer-focus:ring-2 peer-focus:ring-[var(--accent-ring)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-[var(--accent-primary)]"></div>
              </div>
            </label>

            {/* Floating Mini-Player Across Tabs */}
            <label className="flex items-center justify-between cursor-pointer p-3 rounded-2xl bg-neutral-50/70 hover:bg-neutral-50 dark:bg-neutral-800/40 dark:hover:bg-neutral-800 transition-colors border border-neutral-150 dark:border-neutral-800">
              <div className="flex flex-col pr-4">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-100">In-App Floating Widget</span>
                <span className="text-[10px] text-neutral-400 mt-0.5">Shows a compact floating control widget in the corner of the app when viewing other tabs during a session.</span>
              </div>
              <div className="relative flex-shrink-0">
                <input
                  id="toggle-floating-mini-player"
                  type="checkbox"
                  checked={settings.floatingMiniPlayerEnabled ?? true}
                  onChange={e => handleChange('floatingMiniPlayerEnabled', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-neutral-200 dark:bg-neutral-700 rounded-full peer peer-focus:ring-2 peer-focus:ring-[var(--accent-ring)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-[var(--accent-primary)]"></div>
              </div>
            </label>
          </div>
        </div>

        {/* Panel 3: Watch Mode & Immersive Experience */}
        <div id="panel-settings-watch-mode" className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 shadow-sm">
          <h3 className="font-sans font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 mb-4 border-b border-neutral-100 dark:border-neutral-800 pb-4 text-xs">
            <Maximize2 className="w-4 h-4 text-[var(--accent-primary)]" /> Immersive Watch Mode
          </h3>

          <div className="flex flex-col gap-3.5">
            {/* Auto enter watch mode on start */}
            <label className="flex items-center justify-between cursor-pointer p-3 rounded-2xl bg-neutral-50/70 hover:bg-neutral-50 dark:bg-neutral-800/40 dark:hover:bg-neutral-800 transition-colors border border-neutral-150 dark:border-neutral-800">
              <div className="flex flex-col pr-4">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-100">Auto-enter Watch Mode on Start</span>
                <span className="text-[10px] text-neutral-400 mt-0.5">Automatically expands the full-screen immersive watch view whenever you start a timer.</span>
              </div>
              <div className="relative flex-shrink-0">
                <input
                  id="toggle-watch-mode-auto-open"
                  type="checkbox"
                  checked={settings.watchModeAutoOpenOnStart ?? false}
                  onChange={e => handleChange('watchModeAutoOpenOnStart', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-neutral-200 dark:bg-neutral-700 rounded-full peer peer-focus:ring-2 peer-focus:ring-[var(--accent-ring)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-[var(--accent-primary)]"></div>
              </div>
            </label>
          </div>
        </div>

        {/* Panel 4: Audio, Alarm Tones & Ambient Soundscapes */}
        <div id="panel-settings-audio" className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 shadow-sm">
          <h3 className="font-sans font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 mb-2 border-b border-neutral-100 dark:border-neutral-800 pb-4 text-xs">
            <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" /> Audio & Sound Profiles
          </h3>
          <p className="text-[10px] text-neutral-400 mb-6">Customize completion alarm tones and gentle background focus sounds.</p>

          <div className="flex flex-col gap-6">
            
            {/* 1. Alarm Sound Selector */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Completion Alarm Sound
                </label>
                <button
                  id="btn-test-alarm-tone"
                  onClick={handleTestAlarm}
                  className="text-[11px] bg-[var(--accent-bg-subtle)] hover:bg-[var(--accent-primary)] hover:text-white text-[var(--accent-primary)] font-bold px-3 py-1 rounded-lg transition-colors border border-[var(--accent-border)] cursor-pointer"
                >
                  ▶ Test Sound
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {([
                  { id: 'chime', label: 'Zen Chime' },
                  { id: 'bowl', label: 'Singing Bowl' },
                  { id: 'digital', label: 'Digital Beep' },
                  { id: 'gong', label: 'Temple Gong' },
                  { id: 'harp', label: 'Harmonic Harp' },
                ] as const).map(alarm => (
                  <button
                    id={`btn-alarm-select-${alarm.id}`}
                    key={alarm.id}
                    onClick={() => {
                      handleChange('alarmSound', alarm.id);
                      audioSynth.playAlarm(alarm.id, settings.alarmVolume ?? 0.8);
                    }}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all text-center flex flex-col items-center gap-1 cursor-pointer ${
                      (settings.alarmSound || 'chime') === alarm.id
                        ? 'bg-[var(--accent-bg-subtle)] border-[var(--accent-primary)] text-[var(--accent-primary)] ring-1 ring-[var(--accent-ring)]'
                        : 'bg-neutral-50 hover:bg-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-750 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    <span className="truncate">{alarm.label}</span>
                  </button>
                ))}
              </div>

              {/* Alarm Volume Slider */}
              <div className="mt-4 p-3.5 bg-neutral-50 dark:bg-neutral-800/40 rounded-2xl border border-neutral-200/60 dark:border-neutral-800">
                <div className="flex items-center justify-between text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-2">
                  <span>Alarm Volume</span>
                  <span className="text-[var(--accent-primary)] font-bold">{Math.round((settings.alarmVolume ?? 0.8) * 100)}%</span>
                </div>
                <div className="flex items-center gap-3">
                  <VolumeX className="w-4 h-4 text-neutral-400" />
                  <input
                    id="input-alarm-vol"
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={settings.alarmVolume ?? 0.8}
                    onChange={e => handleTestAlarmVolume(parseFloat(e.target.value))}
                    className="flex-1 accent-[var(--accent-primary)] cursor-pointer h-1.5 bg-neutral-200 dark:bg-neutral-700 rounded-lg appearance-none"
                  />
                  <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
                </div>
              </div>
            </div>

            {/* 2. Ambient Soundscape Selector */}
            <div className="pt-5 border-t border-neutral-100 dark:border-neutral-800">
              <label className="text-xs font-bold text-neutral-800 dark:text-neutral-200 mb-2.5 block">
                Background Ambient Sound
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {([
                  { id: 'none', label: 'Silent' },
                  { id: 'rain', label: 'Rainstorm' },
                  { id: 'whitenoise', label: 'White Noise' },
                  { id: 'brownnoise', label: 'Brown Noise' },
                  { id: 'forest', label: 'Forest Birds' }
                ] as const).map(sound => (
                  <button
                    id={`btn-sound-select-${sound.id}`}
                    key={sound.id}
                    onClick={() => handleTestAmbient(sound.id)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all text-center flex flex-col items-center gap-1 cursor-pointer ${
                      settings.ambientSound === sound.id
                        ? 'bg-[var(--accent-bg-subtle)] border-[var(--accent-primary)] text-[var(--accent-primary)] ring-1 ring-[var(--accent-ring)]'
                        : 'bg-neutral-50 hover:bg-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-750 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    <span className="truncate">{sound.label}</span>
                  </button>
                ))}
              </div>

              {/* Ambient Volume slider */}
              {settings.ambientSound !== 'none' && (
                <div className="p-3.5 bg-neutral-50 dark:bg-neutral-800/40 rounded-2xl border border-neutral-200/60 dark:border-neutral-800 mt-3.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-2">
                    <span>Ambient Background Volume</span>
                    <span className="text-[var(--accent-primary)] font-bold">{Math.round(settings.ambientVolume * 100)}%</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <VolumeX className="w-4 h-4 text-neutral-400" />
                    <input
                      id="input-ambient-vol"
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={settings.ambientVolume}
                      onChange={e => handleTestAmbientVolume(parseFloat(e.target.value))}
                      className="flex-1 accent-[var(--accent-primary)] cursor-pointer h-1.5 bg-neutral-200 dark:bg-neutral-700 rounded-lg appearance-none"
                    />
                    <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Panel 5: Student Categories Management */}
        <div id="panel-settings-categories" className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-neutral-100 dark:border-neutral-800 pb-4">
            <div>
              <h3 className="font-sans font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 text-xs">
                <Tag className="w-4 h-4 text-[var(--accent-primary)]" /> Focus Categories
              </h3>
              <p className="text-[10px] text-neutral-400 mt-0.5">Custom category presets synchronize across Focus Timer, History, Reports, and Planner.</p>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                id="btn-reset-categories-defaults"
                type="button"
                onClick={handleResetCategoriesToDefault}
                className="text-[11px] text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200 font-bold px-2.5 py-1.5 rounded-xl transition-colors border border-neutral-200 dark:border-neutral-800 flex items-center gap-1 cursor-pointer"
                title="Reset Categories to Defaults"
              >
                <RotateCcw className="w-3 h-3" /> Defaults
              </button>
              <button
                id="btn-add-category-toggle"
                onClick={() => {
                  setIsAddingCategory(!isAddingCategory);
                  setEditingCatId(null);
                }}
                className="text-xs bg-[var(--accent-bg-subtle)] hover:bg-[var(--accent-primary)] hover:text-white text-[var(--accent-primary)] font-bold px-3 py-1.5 rounded-xl transition-colors border border-[var(--accent-border)] flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Category
              </button>
            </div>
          </div>

          {/* Add Category Form Drawer */}
          {isAddingCategory && (
            <form onSubmit={handleAddCategory} className="mb-4 p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 flex flex-col sm:flex-row items-center gap-3 animate-in fade-in">
              <input
                id="input-new-category-name"
                type="text"
                value={newCatName}
                onChange={e => setNewCatName(e.target.value)}
                placeholder="Category name (e.g. Mathematics, Thesis)"
                className="flex-1 text-xs font-semibold bg-white dark:bg-neutral-900 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
                autoFocus
              />
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  id="input-new-category-color"
                  type="color"
                  value={newCatColor}
                  onChange={e => setNewCatColor(e.target.value)}
                  className="w-9 h-9 p-0.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 cursor-pointer"
                  title="Choose Category Color"
                />
                <button
                  type="submit"
                  className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingCategory(false)}
                  className="p-2 rounded-xl bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 text-xs font-bold cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* Edit Category Inline Modal / Form */}
          {editingCatId && (
            <form onSubmit={handleSaveEditCategory} className="mb-4 p-4 rounded-2xl bg-[var(--accent-bg-subtle)] border border-[var(--accent-border)] flex flex-col sm:flex-row items-center gap-3 animate-in fade-in">
              <div className="flex-1 w-full">
                <label className="text-[10px] font-bold text-neutral-500 dark:text-neutral-400 mb-1 block">
                  Edit Category Name
                </label>
                <input
                  id="input-edit-category-name"
                  type="text"
                  value={editCatName}
                  onChange={e => setEditCatName(e.target.value)}
                  placeholder="Category name"
                  className="w-full text-xs font-semibold bg-white dark:bg-neutral-900 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
                  autoFocus
                />
              </div>
              <div className="flex items-end gap-2 w-full sm:w-auto">
                <div>
                  <label className="text-[10px] font-bold text-neutral-500 dark:text-neutral-400 mb-1 block">
                    Color
                  </label>
                  <input
                    id="input-edit-category-color"
                    type="color"
                    value={editCatColor}
                    onChange={e => setEditCatColor(e.target.value)}
                    className="w-9 h-9 p-0.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 cursor-pointer"
                    title="Edit Category Color"
                  />
                </div>
                <button
                  type="submit"
                  className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  Update
                </button>
                <button
                  type="button"
                  onClick={handleCancelEditCategory}
                  className="p-2 rounded-xl bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 text-xs font-bold cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* Category Chips List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {categoriesList.map(cat => {
              const isEditing = editingCatId === cat.id;
              return (
                <div 
                  key={cat.id} 
                  className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                    isEditing 
                      ? 'bg-[var(--accent-bg-subtle)] border-[var(--accent-primary)] ring-1 ring-[var(--accent-ring)]'
                      : 'bg-neutral-50/80 hover:bg-neutral-50 dark:bg-neutral-800/40 dark:hover:bg-neutral-800/70 border-neutral-200/80 dark:border-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <span 
                      className="w-3.5 h-3.5 rounded-full flex-shrink-0 shadow-xs ring-1 ring-black/10" 
                      style={{ backgroundColor: cat.color }} 
                    />
                    <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 truncate">
                      {cat.name}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEditCategory(cat)}
                      title={`Edit ${cat.name}`}
                      className="p-1.5 text-neutral-400 hover:text-[var(--accent-primary)] rounded-lg hover:bg-neutral-200/60 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {categoriesList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        title={`Remove ${cat.name}`}
                        className="p-1.5 text-neutral-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* RIGHT: Visual Theme Accent & Account/Data Management */}
      <div className="lg:col-span-4 flex flex-col gap-6">
        
        {/* Color Accent Theme Selector */}
        <div id="panel-settings-theme-accent" className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 shadow-sm">
          <h3 className="font-sans font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2 mb-2 text-xs">
            <Compass className="w-4 h-4 text-[var(--accent-primary)]" /> Color Accent Theme
          </h3>
          <p className="text-[10px] text-neutral-400 mb-4">Choose a vibrant accent palette applied across buttons, indicators, and charts.</p>

          <div className="flex flex-col gap-2">
            {THEME_LIST.map(theme => {
              const isSelected = settings.theme === theme.id;
              return (
                <button
                  id={`btn-theme-select-${theme.id}`}
                  key={theme.id}
                  onClick={() => handleChange('theme', theme.id)}
                  className={`w-full p-3 rounded-2xl border text-xs font-bold transition-all text-left flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent-bg-subtle)] border-[var(--accent-primary)] ring-2 ring-[var(--accent-ring)]'
                      : 'bg-white hover:bg-neutral-50 dark:bg-neutral-900 dark:hover:bg-neutral-800 border-neutral-200/80 dark:border-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-4 h-4 rounded-full shadow-xs ring-1 ring-black/10" 
                      style={{ backgroundColor: theme.dotColor }} 
                    />
                    <span className={isSelected ? 'text-[var(--accent-primary)] font-black' : 'text-neutral-700 dark:text-neutral-300'}>
                      {theme.label}
                    </span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-[var(--accent-primary)] stroke-[2.5px]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Data & Preferences Management */}
        <div id="panel-settings-data-management" className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 shadow-sm flex flex-col gap-4">
          <h3 className="font-sans font-bold text-neutral-800 dark:text-neutral-200 text-xs flex items-center gap-2 border-b border-neutral-100 dark:border-neutral-800 pb-3">
            <Database className="w-4 h-4 text-[var(--accent-primary)]" /> Preferences & Data
          </h3>
          
          <p className="text-[10px] text-neutral-400 leading-relaxed">
            Manage your local focus sessions, tasks, schedules, and application preferences.
          </p>

          <div className="flex flex-col gap-2.5 mt-1">
            <button
              id="btn-settings-reset-defaults"
              onClick={handleResetToDefaults}
              className="w-full flex items-center justify-center gap-2 text-xs bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-750 text-neutral-700 dark:text-neutral-200 font-bold py-2.5 px-4 rounded-xl transition-colors border border-neutral-200 dark:border-neutral-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Preferences to Default
            </button>

            <button
              id="btn-settings-clear-all"
              onClick={() => setConfirmClearOpen(true)}
              className="w-full flex items-center justify-center gap-2 text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold py-2.5 px-4 rounded-xl transition-colors border border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear All User Data
            </button>
          </div>
        </div>

      </div>

      {/* Confirmation Modal for Clearing Data */}
      {confirmClearOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <div className="p-2 bg-rose-100 dark:bg-rose-950/50 rounded-xl">
                <AlertCircle className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-neutral-900 dark:text-white">Clear All Local Data?</h4>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed mb-5">
              This will erase all recorded focus sessions, daily tasks, journal entries, and planner events from your browser. This action cannot be undone.
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setConfirmClearOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setConfirmClearOpen(false);
                  onClearAllData();
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                Yes, Clear All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal for Email / Google Sign In */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authModalMode}
        onSuccess={(user) => {
          setAuthUser(user);
        }}
      />

    </div>
  );
}
