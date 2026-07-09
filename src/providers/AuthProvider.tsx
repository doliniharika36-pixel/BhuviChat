/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { AuthService } from '../lib/services';

interface AuthContextType {
  currentUser: FirebaseUser | null;
  loading: boolean;
  login: (provider: 'google' | 'email', email?: string, password?: string) => Promise<FirebaseUser>;
  logout: () => Promise<void>;
  onAuthStateChanged: (callback: (user: FirebaseUser | null) => void) => () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen to Firebase Auth changes as the single source of truth
    const unsubscribe = AuthService.onAuthStateChanged((user) => {
      setCurrentUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (provider: 'google' | 'email', email?: string, password?: string): Promise<FirebaseUser> => {
    setLoading(true);
    try {
      if (provider === 'google') {
        return await AuthService.loginWithGoogle();
      } else {
        if (!email || !password) throw new Error("Email and password are required.");
        return await AuthService.loginWithEmail(email, password);
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setLoading(true);
    try {
      await AuthService.logout();
    } finally {
      setCurrentUser(null);
      setLoading(false);
    }
  };

  const onAuthStateChanged = (callback: (user: FirebaseUser | null) => void) => {
    return AuthService.onAuthStateChanged(callback);
  };

  return (
    <AuthContext.Provider value={{ currentUser, loading, login, logout, onAuthStateChanged }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
