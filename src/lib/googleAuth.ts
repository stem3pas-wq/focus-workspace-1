import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut
} from 'firebase/auth';
import { app, auth, firebaseConfig } from './firebase';

export { app, auth, firebaseConfig };

export let analytics: any = null;

const provider = new GoogleAuthProvider();
// Scopes for workspace features, focusing on restricted drive.file scope
provider.addScope('https://www.googleapis.com/auth/drive.file');
provider.addScope('https://www.googleapis.com/auth/tasks');
provider.addScope('https://www.googleapis.com/auth/calendar.events');
provider.addScope('https://www.googleapis.com/auth/userinfo.email');
provider.addScope('https://www.googleapis.com/auth/userinfo.profile');
provider.setCustomParameters({
  prompt: 'select_account',
  access_type: 'offline',
});

let activeSignInPromise: Promise<{ user: User; accessToken: string } | null> | null = null;
let cachedAccessToken: string | null = typeof window !== 'undefined' ? localStorage.getItem('google_access_token') : null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      // If user signed in with email and is NOT verified, sign out and block access
      if (!user.emailVerified && !isGoogleUser(user)) {
        await signOut(auth);
        cachedAccessToken = null;
        if (typeof window !== 'undefined') localStorage.removeItem('google_access_token');
        if (onAuthFailure) onAuthFailure();
        return;
      }
      const token = cachedAccessToken || (typeof window !== 'undefined' ? localStorage.getItem('google_access_token') : null) || '';
      if (onAuthSuccess) onAuthSuccess(user, token);
    } else {
      cachedAccessToken = null;
      if (typeof window !== 'undefined') localStorage.removeItem('google_access_token');
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  if (activeSignInPromise) {
    return activeSignInPromise;
  }

  activeSignInPromise = (async () => {
    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (!credential?.accessToken) {
        throw new Error('Failed to get Google access token');
      }

      cachedAccessToken = credential.accessToken;
      if (typeof window !== 'undefined') {
        localStorage.setItem('google_access_token', cachedAccessToken);
      }
      return { user: result.user, accessToken: cachedAccessToken };
    } catch (error: any) {
      const code = error?.code || '';
      const msg = error?.message || '';

      // User closed popup or another popup superseded it
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        msg.includes('Pending promise was never set') ||
        msg.includes('INTERNAL ASSERTION FAILED')
      ) {
        console.info('[Google Auth] Sign-in cancelled or closed.');
        return null;
      }

      // Browser popup blocked
      if (code === 'auth/popup-blocked') {
        console.warn('[Google Auth] Sign-in popup was blocked by the browser. Please allow popups.');
        return null;
      }

      console.error('Google Sign-in error:', error);
      throw error;
    } finally {
      activeSignInPromise = null;
    }
  })();

  return activeSignInPromise;
};

export const emailSignIn = async (
  email: string, 
  password: string
): Promise<{ user: User; emailVerified: boolean }> => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const user = userCredential.user;
    if (!user.emailVerified) {
      // Send verification email again if not verified and sign out to block access
      try {
        await sendEmailVerification(user);
      } catch (e) {
        console.warn('Could not send verification email on sign in:', e);
      }
      await signOut(auth);
      return { user, emailVerified: false };
    }
    return { user, emailVerified: true };
  } catch (error: any) {
    if (error?.code !== 'auth/operation-not-allowed') {
      console.error('Email sign-in error:', error);
    }
    throw error;
  }
};

export const emailSignUp = async (
  email: string, 
  password: string
): Promise<{ user: User; emailVerified: boolean }> => {
  try {
    // Authenticate users only - do NOT save user profile data
    const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const user = userCredential.user;
    // Send verification email
    try {
      await sendEmailVerification(user);
    } catch (verifErr) {
      console.warn('Verification email error on signup:', verifErr);
    }
    // Do not sign them in automatically
    await signOut(auth);
    return { user, emailVerified: false };
  } catch (error: any) {
    if (error?.code !== 'auth/operation-not-allowed') {
      console.error('Email sign-up error:', error);
    }
    throw error;
  }
};

export const resendVerificationEmailForCredentials = async (
  email: string, 
  password: string
): Promise<boolean> => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (!userCredential.user.emailVerified) {
      await sendEmailVerification(userCredential.user);
    }
    await signOut(auth);
    return true;
  } catch (e) {
    console.error('Resend verification error:', e);
    return false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken || localStorage.getItem('google_access_token');
};

export const logoutGoogle = async () => {
  await signOut(auth);
  cachedAccessToken = null;
  localStorage.removeItem('google_access_token');
};

export const logoutAuth = logoutGoogle;

export const isGoogleUser = (user: User | null): boolean => {
  if (!user) return false;
  return user.providerData.some(p => p.providerId === 'google.com');
};

export const formatAuthErrorMessage = (error: any): string => {
  if (!error) return 'An unexpected error occurred. Please try again.';
  const code = error.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-login-credentials':
      return 'Email or password is incorrect';
    case 'auth/email-already-in-use':
      return 'User already exists. Please sign in';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completion.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled.';
    case 'auth/network-request-failed':
      return 'Network connection issue. Please check your internet connection.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Access is temporarily disabled. Please try again later.';
    case 'auth/operation-not-allowed':
      return 'Email & Password authentication is not enabled for this project. Please continue with Google Sign-In.';
    default:
      return error.message || 'Authentication failed. Please verify your details.';
  }
};


