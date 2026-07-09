/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import appletConfig from '../firebase-applet-config.json';

// In sandboxed environments, we can gracefully load configurations from the JSON or environment variables.
const env = (import.meta as any).env || {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || appletConfig.apiKey,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || appletConfig.authDomain,
  projectId: env.VITE_FIREBASE_PROJECT_ID || appletConfig.projectId,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || appletConfig.storageBucket,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || appletConfig.messagingSenderId,
  appId: env.VITE_FIREBASE_APP_ID || appletConfig.appId
};

// Initialize Firebase App
export const app = initializeApp(firebaseConfig);

const databaseId = appletConfig.firestoreDatabaseId || undefined;

// Log the actual Firebase configuration being used at runtime
console.group('🔥 Firebase Active Runtime Configuration Diagnostics');
console.log('app.options.projectId:', app.options.projectId);
console.log('app.options.authDomain:', app.options.authDomain);
console.log('app.options.storageBucket:', app.options.storageBucket);
console.log('firestoreDatabaseId:', databaseId);
console.groupEnd();

// Initialize Firebase Authentication
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Initialize Cloud Firestore with custom databaseId if present, otherwise default
export const db = databaseId ? getFirestore(app, databaseId) : getFirestore(app);

// Initialize Firebase Storage
export const storage = getStorage(app);
