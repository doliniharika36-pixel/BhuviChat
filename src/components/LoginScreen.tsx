/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, Mail, Key, Sparkles, AlertTriangle } from 'lucide-react';
import { AppScreen, User } from '../types';
import { Button, Card } from './UI';
import { useAuth } from '../providers/AuthProvider';
import { AuthService } from '../lib/services';
import { auth } from '../firebase';

interface LoginScreenProps {
  currentUser: User;
  setScreen: (screen: AppScreen) => void;
  showToast: (message: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
  onLoginSuccess: (user: User) => void;
  externalError?: any;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ currentUser, setScreen, showToast, onLoginSuccess, externalError }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState<{ code: string; message: string; resolution?: string } | null>(null);
  const [isInIframe] = useState(() => {
    try {
      return window.self !== window.top;
    } catch (e) {
      return true; // Cross-origin access blocked indicates running inside a sandboxed iframe
    }
  });

  // Handle external redirect authentication errors on mount
  React.useEffect(() => {
    if (externalError) {
      handleFirebaseAuthError(externalError);
    }
  }, [externalError]);

  const handleFirebaseAuthError = (error: any) => {
    const code = error?.code || 'auth/unknown';
    const originalMessage = error?.message || String(error);
    const customDataStr = error?.customData ? JSON.stringify(error.customData) : '';
    const projectId = auth.app.options.projectId || 'bhuvichat-9125b';

    console.group('🔥 Senior Firebase Engineer Diagnostics: Authentication Failure');
    console.error('Error Code:', code);
    console.error('Original Message:', originalMessage);
    console.error('Custom Data / Internal Context:', error?.customData);
    console.error('Full Error Object Structure:', error);
    if (error?.stack) {
      console.error('Stack Trace:', error.stack);
    }
    console.groupEnd();

    let message = 'An unexpected authentication error occurred.';
    let resolution = 'Please check the browser developer console (F12) for deep technical diagnostics and full stack traces.';

    // Check for Google OAuth 403 access_denied / Test User limits (highly common in GCP "Testing" state)
    const isGoogle403Error = 
      code === 'auth/access-denied' || 
      originalMessage.toLowerCase().includes('403') || 
      originalMessage.toLowerCase().includes('access_denied') || 
      originalMessage.toLowerCase().includes('developer') || 
      originalMessage.toLowerCase().includes('test user') ||
      customDataStr.toLowerCase().includes('403') ||
      customDataStr.toLowerCase().includes('access_denied');

    if (isGoogle403Error) {
      message = 'Google Sign-In Blocked (Error 403: access_denied)';
      resolution = `The Google account was blocked because your Google Cloud / Firebase project's OAuth Consent Screen is in "Testing" mode. Google security policies restrict access exclusively to designated "Test Users" when in this state.

To enable multi-user testing and resolve this:
1. Open the Google Cloud Console: https://console.cloud.google.com/apis/credentials/consent
2. Ensure you are signed in to the GCP account managing the Firebase project '${projectId}'.
3. Scroll down to the "Test users" section.
4. Click the "+ ADD USERS" button.
5. Register the email address of the second Google account you wish to test with.
6. Alternatively, click "PUBLISH APP" to promote the consent screen to Production (this allows all Google accounts, though users will see an unverified app screen during testing, which is safe to bypass).`;
    } else {
      switch (code) {
        case 'auth/unauthorized-domain':
          message = `Unauthorized Domain: '${window.location.hostname}' is not authorized to run this authentication flow in your Firebase project.`;
          resolution = `To fix this:\n1. Open the Firebase Console for your project '${projectId}'.\n2. Navigate to Build > Authentication > Settings tab.\n3. Scroll down to 'Authorized domains' and click 'Add domain'.\n4. Add: '${window.location.hostname}' and save.\n5. If testing on a preview/shared link, add that exact preview/shared domain too.\n6. Refresh Bhuvi Chat and try logging in again.`;
          break;
        case 'auth/operation-not-allowed':
          message = 'Operation Not Allowed: Google Sign-In is disabled for this Firebase project.';
          resolution = `To fix this:\n1. Open the Firebase Console for your project '${projectId}'.\n2. Navigate to Build > Authentication > Sign-in method.\n3. Click 'Add new provider' and select 'Google'.\n4. Enable 'Google', configure your project support email, and click Save.\n5. Refresh the page and try logging in again.`;
          break;
        case 'auth/configuration-not-found':
          message = 'Configuration Not Found: Google Auth credentials or clientId is missing or misconfigured.';
          resolution = `To fix this:\n1. Ensure that your Google Cloud Console has OAuth Consent configured.\n2. Ensure your Firebase project's Google Sign-In provider configuration matches your web app credentials.`;
          break;
        case 'auth/invalid-api-key':
          message = 'Invalid API Key: The specified Firebase API Key is invalid or restricted.';
          resolution = `To fix this:\n1. Verify your apiKey in 'src/firebase.ts' matches your Firebase project's Web API Key.\n2. Make sure your API Key does not have domain restrictions that block requests from '${window.location.hostname}' in GCP Credentials Console.`;
          break;
        case 'auth/redirect-cancelled-by-user':
          message = 'Redirect Cancelled: The Google Sign-In redirect operation was cancelled by the user.';
          resolution = 'To fix this: Click the Google Sign-In button again and authorize with your Google account to log in.';
          break;
        case 'auth/popup-closed-by-user':
          message = 'Popup Closed: The Google login window was closed before finishing authentication.';
          resolution = 'To fix this: Click the Google Sign-In button again and leave the window open until the authorization flow completes.';
          break;
        case 'auth/network-request-failed':
          message = 'Network Request Failed: Unable to establish a connection with Firebase Auth servers.';
          resolution = 'To fix this: Please check your internet connection and verify that your browser, adblocker, or firewall is not blocking Firebase auth endpoints.';
          break;
        case 'auth/internal-error':
          message = `Internal Error: An internal error occurred during authentication (${originalMessage}).`;
          resolution = 'This usually indicates a mismatch in Google OAuth client configuration, blocked third-party storage/cookies, or a test-user block. Check the developer console for additional network errors or setup logs.';
          break;
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
          message = 'Invalid credentials or unregistered account.';
          resolution = `This is a unified security response indicating either an incorrect password or an unregistered account.\n\nTo resolve this:\n1. If you are a first-time user, please click the "Register New Account" link below to create a new profile.\n2. If you have already registered, please verify that your email address and password access code are spelled correctly and try again.\n3. Alternatively, you can use the "Launch Guest View" bypass link below to explore Bhuvi Chat instantly in guest mode.`;
          break;
        case 'auth/email-already-in-use':
          message = 'Email Already Registered: This email address is already registered on Bhuvi Network.';
          resolution = 'The email node is occupied. Please click "Switch to Login" below or choose a different email address.';
          break;
        case 'auth/weak-password':
          message = 'Weak Password: The provided password access code is too short or insecure.';
          resolution = 'Security guidelines require password access codes to be at least 6 characters in length.';
          break;
        case 'auth/invalid-email':
          message = 'Invalid Email: The provided email format is incorrect.';
          resolution = 'Please enter a valid standard email address (e.g., admin@bhuvi.chat).';
          break;
      }
    }

    setAuthError({ code, message, resolution });
    showToast(`${message} [Code: ${code}]`, 'error');
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      showToast('Opening Google Authorization node...', 'info');
      await login('google');
    } catch (error: any) {
      handleFirebaseAuthError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setIsSubmitting(true);
    setAuthError(null);

    try {
      if (authMode === 'login') {
        showToast('Verifying terminal credentials...', 'info');
        await login('email', email, password);
      } else {
        showToast('Provisioning new terminal node...', 'info');
        await AuthService.registerWithEmail(email, password);
      }
    } catch (error: any) {
      handleFirebaseAuthError(error);
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      key="login"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="flex-1 flex items-center justify-center p-6"
    >
      <Card variant="glass" className="w-full max-w-md p-8 relative overflow-hidden border border-zinc-800/80">
        <div className="absolute top-0 right-0 h-24 w-24 bg-primary-500/10 rounded-full blur-xl pointer-events-none" />
        
        <div className="text-center mb-6">
          <div className="h-14 w-14 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <Lock className="h-6 w-6 text-primary-400 animate-pulse" aria-hidden="true" />
          </div>
          <h2 className="font-display font-semibold text-2xl text-zinc-100 tracking-tight">Secure Authentication</h2>
          <p className="text-xs text-zinc-500 mt-1.5">Enter credentials to synchronize with Bhuvi Cloud nodes</p>
        </div>

        {/* Google Single Sign-On Button */}
        <div className="mb-6">
          <button
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-3 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-200 hover:text-white px-4 py-3 rounded-xl text-xs font-semibold transition-all shadow-md active:scale-[0.98] disabled:opacity-50"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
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
            {isInIframe ? "Continue with Google (Opens in New Tab)" : "Continue with Google"}
          </button>
          
          {isInIframe && (
            <div className="mt-3 text-center bg-zinc-950/40 border border-zinc-900 p-2.5 rounded-lg">
              <p className="text-[10px] text-zinc-500 leading-relaxed">
                <Sparkles className="h-3 w-3 text-primary-400 inline shrink-0 mr-1.5 align-middle" />
                <span>Google Sign-In requires top-level navigation.</span>
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-400 hover:text-primary-300 font-bold underline underline-offset-2 transition-colors ml-1.5 inline-block"
                >
                  Open in New Tab ↗
                </a>
              </p>
            </div>
          )}
        </div>

        {/* Actionable Auth Error Diagnostics Banner */}
        {authError && (
          <div className="mb-6 p-4 bg-red-950/25 border border-red-900/50 rounded-xl text-left relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-mono bg-red-900/40 text-red-300 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-semibold inline-block">
                  {authError.code}
                </span>
                <p className="text-zinc-200 text-xs leading-relaxed font-medium">
                  {authError.message}
                </p>
                {authError.resolution && (
                  <div className="mt-3 pt-2.5 border-t border-zinc-800/80">
                    <span className="text-[10px] font-bold text-red-400 font-mono uppercase tracking-widest block mb-1">
                      Engineered Diagnostics Solution:
                    </span>
                    <p className="text-zinc-400 text-[11px] leading-relaxed whitespace-pre-line font-normal font-sans">
                      {authError.resolution}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="relative flex py-2 items-center mb-5">
          <div className="flex-grow border-t border-zinc-800/60"></div>
          <span className="flex-shrink mx-4 text-[10px] font-mono text-zinc-500 uppercase tracking-widest">or email terminal</span>
          <div className="flex-grow border-t border-zinc-800/60"></div>
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-4">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1.5 font-mono uppercase tracking-wider flex items-center gap-1.5">
              <Mail className="h-3 w-3" /> Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-zinc-950/80 hover:bg-zinc-950 border border-zinc-800/80 focus:border-primary-500 rounded-xl px-4 py-3 text-xs text-zinc-100 placeholder-zinc-600 outline-none transition-all"
              placeholder="admin@bhuvi.chat"
              disabled={isSubmitting}
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1.5 font-mono uppercase tracking-wider flex items-center gap-1.5">
              <Key className="h-3 w-3" /> Password Access Code
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full bg-zinc-950/80 hover:bg-zinc-950 border border-zinc-800/80 focus:border-primary-500 rounded-xl px-4 py-3 text-xs text-zinc-100 placeholder-zinc-600 outline-none transition-all"
              disabled={isSubmitting}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] pt-1">
            <button
              type="button"
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
              className="text-primary-400 font-medium hover:underline flex items-center gap-1"
            >
              <Sparkles className="h-3 w-3" />
              {authMode === 'login' ? 'Register New Account' : 'Switch to Login'}
            </button>
            <span className="text-[10px] text-zinc-500 font-mono">Firebase Node</span>
          </div>

          <Button 
            id="btn-login-submit" 
            type="submit" 
            variant="primary" 
            className="w-full py-3.5 mt-2 font-semibold"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Authenticating...' : authMode === 'login' ? 'Unlock Dashboard' : 'Provision Profile'}
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-zinc-800/50 text-center">
          <p className="text-xs text-zinc-500">
            Want to bypass authentication?{' '}
            <button
              onClick={() => {
                setScreen(AppScreen.HOME);
                showToast('Offline Guest Mode Active', 'info');
              }}
              className="text-primary-400 font-medium hover:underline"
            >
              Launch Guest View
            </button>
          </p>
        </div>
      </Card>
    </motion.div>
  );
};
