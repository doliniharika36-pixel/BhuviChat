/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthProvider';
import { User } from '../types';
import { UserService, PresenceService } from '../lib/services';

interface UserContextType {
  profile: User | null;
  online: boolean;
  lastSeen: string | null;
  refreshProfile: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const [profile, setProfile] = useState<User | null>(null);
  const [online, setOnline] = useState(false);
  const [lastSeen, setLastSeen] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) {
      // Clean up states immediately on logout
      setProfile(null);
      setOnline(false);
      setLastSeen(null);
      return;
    }

    let isSubscribed = true;
    let unsubscribe: (() => void) | null = null;

    const setupProfile = async () => {
      try {
        // Create or load profile document (uses uid as document ID)
        await UserService.getOrCreateProfile(currentUser);
        
        if (!isSubscribed) return;

        // Set up online presence
        await PresenceService.updatePresence(true, 'online');

        if (!isSubscribed) return;

        // Set up real-time listener on the current user's profile document
        const userDocRef = doc(db, 'users', currentUser.uid);
        unsubscribe = onSnapshot(userDocRef, (snap) => {
          if (!isSubscribed) return;
          if (snap.exists()) {
            const u = snap.data();
            setProfile({
              id: u.uid,
              name: u.displayName || 'Bhuvi User',
              username: u.username || 'user',
              avatar: u.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.uid}`,
              status: u.status || 'offline',
              bio: u.bio || '',
              email: u.email || ''
            });
            setOnline(!!u.online);
            setLastSeen(u.lastSeen ? new Date(u.lastSeen.seconds ? u.lastSeen.seconds * 1000 : u.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'offline');
          }
        }, (error) => {
          console.error("User profile snapshot listener error:", error);
        });
      } catch (err) {
        console.error("Error setting up user profile and presence:", err);
      }
    };

    setupProfile();

    return () => {
      isSubscribed = false;
      if (unsubscribe) {
        unsubscribe();
      }
      PresenceService.updatePresence(false, 'offline').catch(err => {
        console.warn("Could not set offline status on cleanup:", err);
      });
      setProfile(null);
      setOnline(false);
      setLastSeen(null);
    };
  }, [currentUser?.uid]);

  const refreshProfile = async () => {
    if (currentUser) {
      const p = await UserService.getProfile(currentUser.uid);
      if (p) setProfile(p);
    }
  };

  return (
    <UserContext.Provider value={{ profile, online, lastSeen, refreshProfile }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
