import React, { useState } from 'react';
import { 
  Clock, 
  Sparkles, 
  Mail, 
  Lock, 
  User as UserIcon, 
  ArrowRight, 
  X, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  ChevronLeft, 
  ChevronRight,
  Calendar, 
  CheckSquare, 
  BookOpen, 
  LogIn, 
  UserPlus 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  googleSignIn, 
  emailSignIn, 
  emailSignUp, 
  formatAuthErrorMessage 
} from '../lib/googleAuth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: any) => void;
  initialMode?: 'welcome' | 'email-signin' | 'email-signup' | 'email-verify';
}

export function AuthModal({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'welcome'
}: AuthModalProps) {
  const [viewMode, setViewMode] = useState<'welcome' | 'email-signin' | 'email-signup' | 'email-verify'>(initialMode);
  
  // Email Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Status states
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDismiss = () => {
    localStorage.setItem('authModalDismissed', 'true');
    onClose();
  };

  const handleGoogleAuth = async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const res = await googleSignIn();
      if (res?.user) {
        localStorage.setItem('authModalDismissed', 'true');
        if (onSuccess) onSuccess(res.user);
        onClose();
      }
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError(formatAuthErrorMessage(err));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!email.trim()) {
      setAuthError('Please enter your email address.');
      return;
    }

    if (!password) {
      setAuthError('Please enter your password.');
      return;
    }

    if (viewMode === 'email-signup') {
      if (password.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match. Please verify.');
        return;
      }
    }

    setIsLoading(true);
    try {
      if (viewMode === 'email-signup') {
        const res = await emailSignUp(email, password);
        // Do not sign in automatically. Show verification screen.
        setUnverifiedEmail(email.trim());
        setPassword('');
        setConfirmPassword('');
        setViewMode('email-verify');
      } else {
        const res = await emailSignIn(email, password);
        if (!res.emailVerified) {
          // Block access and show verification screen
          setUnverifiedEmail(email.trim());
          setViewMode('email-verify');
        } else if (res?.user) {
          localStorage.setItem('authModalDismissed', 'true');
          if (onSuccess) onSuccess(res.user);
          onClose();
        }
      }
    } catch (err: any) {
      if (
        err?.code === 'auth/invalid-credential' || 
        err?.code === 'auth/wrong-password' || 
        err?.code === 'auth/user-not-found' ||
        err?.code === 'auth/invalid-login-credentials'
      ) {
        setAuthError('Email or password is incorrect');
      } else if (err?.code === 'auth/email-already-in-use') {
        setAuthError('User already exists. Please sign in');
      } else {
        setAuthError(formatAuthErrorMessage(err));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      id="auth-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-md w-full shadow-2xl overflow-hidden relative"
      >
        {/* Modal Top Bar Close Action */}
        <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
          <button
            id="btn-auth-modal-skip-top"
            onClick={handleDismiss}
            title="Skip for now"
            className="text-xs font-bold text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 px-2.5 py-1 rounded-xl transition-colors cursor-pointer"
          >
            Skip for Now
          </button>
          <button
            id="btn-auth-modal-close"
            onClick={handleDismiss}
            className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Header Graphic */}
        <div className="p-6 pb-2 pt-7 text-center">
          <div className="inline-flex p-3 rounded-2xl bg-[var(--accent-bg-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] mb-3 shadow-xs">
            {viewMode === 'email-verify' ? (
              <Mail className="w-7 h-7 stroke-[2.2px]" />
            ) : (
              <Clock className="w-7 h-7 stroke-[2.2px]" />
            )}
          </div>
          <h2 className="text-xl font-black tracking-tight text-neutral-900 dark:text-white">
            {viewMode === 'welcome' && 'Welcome to Focus Workspace'}
            {viewMode === 'email-signin' && 'Sign In to Your Workspace'}
            {viewMode === 'email-signup' && 'Create Your Account'}
            {viewMode === 'email-verify' && 'Verify Your Email'}
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-xs mx-auto">
            {viewMode === 'welcome' && 'Supercharge your deep work sessions, time blocks, and milestone tracking.'}
            {viewMode === 'email-signin' && 'Access your synced focus history, task targets, and daily logs.'}
            {viewMode === 'email-signup' && 'Get started with a free account to back up your productivity records.'}
            {viewMode === 'email-verify' && 'Check your inbox to verify your email address before signing in.'}
          </p>
        </div>

        {/* Auth Error Banner */}
        {authError && (
          <div className="mx-6 mt-3 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex flex-col gap-2">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span className="font-semibold">{authError}</span>
            </div>
            {authError.includes('Google') && (
              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={isLoading}
                className="mt-1 self-start px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100 font-bold text-[11px] flex items-center gap-1.5 shadow-xs hover:bg-neutral-50 transition-all cursor-pointer"
              >
                <span>Continue with Google</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* VIEW 1: WELCOME & DUAL LOGIN CHOICE */}
        {viewMode === 'welcome' && (
          <div className="p-6 pt-3 flex flex-col gap-4">
            
            {/* Feature Highlights Pills */}
            <div className="grid grid-cols-3 gap-2 my-2">
              <div className="p-2.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-100 dark:border-neutral-800 text-center flex flex-col items-center gap-1">
                <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />
                <span className="text-[10px] font-extrabold text-neutral-700 dark:text-neutral-300">Pomodoro Engine</span>
              </div>
              <div className="p-2.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-100 dark:border-neutral-800 text-center flex flex-col items-center gap-1">
                <Calendar className="w-4 h-4 text-sky-500" />
                <span className="text-[10px] font-extrabold text-neutral-700 dark:text-neutral-300">Google Sync</span>
              </div>
              <div className="p-2.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-100 dark:border-neutral-800 text-center flex flex-col items-center gap-1">
                <BookOpen className="w-4 h-4 text-amber-500" />
                <span className="text-[10px] font-extrabold text-neutral-700 dark:text-neutral-300">Daily Journal</span>
              </div>
            </div>

            {/* Primary Action: Google OAuth Sign In */}
            <button
              id="btn-modal-auth-google"
              onClick={handleGoogleAuth}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-2xl bg-white hover:bg-neutral-50 dark:bg-neutral-800 dark:hover:bg-neutral-750 text-neutral-800 dark:text-neutral-100 font-bold text-xs border border-neutral-300 dark:border-neutral-700 shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
              <span>{isLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 my-0.5">
              <div className="flex-1 h-px bg-neutral-200 dark:bg-neutral-800" />
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">or</span>
              <div className="flex-1 h-px bg-neutral-200 dark:bg-neutral-800" />
            </div>

            {/* Secondary Action: Email & Password */}
            <button
              id="btn-modal-auth-email"
              onClick={() => {
                setAuthError(null);
                setViewMode('email-signin');
              }}
              className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-bold text-xs shadow-sm hover:shadow transition-all cursor-pointer"
            >
              <Mail className="w-4 h-4" />
              <span>Continue with Email</span>
            </button>

            {/* Bottom Guest Mode Action */}
            <div className="pt-2 text-center">
              <button
                id="btn-modal-auth-skip-bottom"
                onClick={handleDismiss}
                className="text-xs font-bold text-neutral-500 hover:text-[var(--accent-primary)] dark:text-neutral-400 dark:hover:text-[var(--accent-primary)] transition-colors cursor-pointer py-1"
              >
                Explore App in Guest Mode →
              </button>
            </div>

          </div>
        )}

        {/* VIEW 2 & 3: EMAIL SIGN-IN & CREATE ACCOUNT FORM */}
        {(viewMode === 'email-signin' || viewMode === 'email-signup') && (
          <div className="p-6 pt-3 flex flex-col gap-4">
            
            {/* Top Back and Mode Switcher */}
            <div className="flex items-center justify-between pb-1">
              <button
                id="btn-auth-back-to-options"
                onClick={() => {
                  setAuthError(null);
                  setViewMode('welcome');
                }}
                className="text-xs font-bold text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-100 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Back
              </button>

              {/* Toggle Sign In / Create Account Tabs */}
              <div className="flex items-center p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-[11px] font-bold">
                <button
                  id="tab-toggle-signin"
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    setViewMode('email-signin');
                  }}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                    viewMode === 'email-signin'
                      ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800'
                  }`}
                >
                  Sign In
                </button>
                <button
                  id="tab-toggle-signup"
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    setViewMode('email-signup');
                  }}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                    viewMode === 'email-signup'
                      ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800'
                  }`}
                >
                  Create Account
                </button>
              </div>
            </div>

            {/* Email Form */}
            <form onSubmit={handleEmailAuthSubmit} className="flex flex-col gap-3">
              
              {/* Email Input */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    id="input-auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="name@example.com (Outlook, Yahoo, custom)"
                    className="w-full text-xs font-semibold bg-neutral-50 dark:bg-neutral-800 pl-9 pr-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] text-neutral-800 dark:text-neutral-100"
                  />
                  <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                </div>
              </div>

              {/* Password Input */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide flex justify-between">
                  <span>Password</span>
                  {viewMode === 'email-signup' && <span className="text-[9px] text-neutral-400">Min 6 characters</span>}
                </label>
                <div className="relative">
                  <input
                    id="input-auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full text-xs font-semibold bg-neutral-50 dark:bg-neutral-800 pl-9 pr-10 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] text-neutral-800 dark:text-neutral-100"
                  />
                  <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password (only for Sign Up) */}
              {viewMode === 'email-signup' && (
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="input-auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-xs font-semibold bg-neutral-50 dark:bg-neutral-800 pl-9 pr-10 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-primary)] text-neutral-800 dark:text-neutral-100"
                    />
                    <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                id="btn-auth-submit"
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-3 px-4 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-bold text-xs shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isLoading ? (
                  <span>Processing...</span>
                ) : viewMode === 'email-signin' ? (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Sign In</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Create Account</span>
                  </>
                )}
              </button>

            </form>

            {/* Quick Switch to Google Login */}
            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
              <button
                id="btn-auth-switch-to-google"
                type="button"
                onClick={handleGoogleAuth}
                disabled={isLoading}
                className="text-xs font-bold text-neutral-600 dark:text-neutral-400 hover:text-[var(--accent-primary)] flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Or use Google Sign-In</span>
                <ArrowRight className="w-3 h-3" />
              </button>

              <button
                id="btn-auth-skip-inner"
                type="button"
                onClick={handleDismiss}
                className="text-xs font-bold text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
              >
                Skip for Now
              </button>
            </div>

          </div>
        )}

        {/* VIEW 4: EMAIL VERIFICATION SCREEN */}
        {viewMode === 'email-verify' && (
          <div className="p-6 pt-3 flex flex-col gap-4 text-center">
            <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 flex flex-col items-center gap-3">
              <div className="p-3 rounded-full bg-[var(--accent-bg-subtle)] text-[var(--accent-primary)]">
                <Mail className="w-6 h-6" />
              </div>
              <p className="text-xs font-medium text-neutral-700 dark:text-neutral-300 leading-relaxed max-w-sm">
                We have sent you a verification email to{' '}
                <span className="font-bold text-neutral-900 dark:text-white">
                  {unverifiedEmail || email || 'your email'}
                </span>
                . Please verify it and log in.
              </p>
            </div>

            {/* Login Button */}
            <button
              id="btn-verification-login"
              type="button"
              onClick={() => {
                setAuthError(null);
                setViewMode('email-signin');
              }}
              className="w-full py-3 px-4 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-bold text-xs shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Login</span>
            </button>

            {/* Back to Options Link */}
            <div className="pt-1 flex items-center justify-center">
              <button
                id="btn-verification-back-to-options"
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setViewMode('welcome');
                }}
                className="text-xs font-bold text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-100 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Back to sign in options
              </button>
            </div>
          </div>
        )}

        {/* Modal Footer Security Guarantee */}
        <div className="p-4 bg-neutral-50 dark:bg-neutral-800/50 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-center gap-2 text-[10px] text-neutral-400">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>Secure authentication with cloud backup & local storage options</span>
        </div>

      </motion.div>
    </div>
  );
}
