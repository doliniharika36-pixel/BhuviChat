/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { User as UserIcon, Camera, Loader2 } from 'lucide-react';
import { AppScreen, User } from '../types';
import { Button, Card, Avatar } from './UI';
import { uploadMediaToStorage } from '../lib/firebaseServices';
import { UserService } from '../lib/services';

interface EditProfileScreenProps {
  currentUser: User;
  setCurrentUser: React.Dispatch<React.SetStateAction<User>>;
  setScreen: (screen: AppScreen) => void;
  showToast: (message: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
}

export const EditProfileScreen: React.FC<EditProfileScreenProps> = ({
  currentUser,
  setCurrentUser,
  setScreen,
  showToast,
}) => {
  const [editName, setEditName] = useState(currentUser.name);
  const [editUsername, setEditUsername] = useState(currentUser.username);
  const [editBio, setEditBio] = useState(currentUser.bio);
  const [editEmail, setEditEmail] = useState(currentUser.email);
  const [editStatus, setEditStatus] = useState<User['status']>(currentUser.status);
  
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [avatarUrl, setAvatarUrl] = useState(currentUser.avatar);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showToast('Avatar image exceeds 5MB size limit', 'error');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    showToast('Uploading custom avatar profile picture...', 'info');

    uploadMediaToStorage(
      file,
      currentUser.id,
      (progress) => {
        setUploadProgress(Math.round(progress));
      },
      (downloadUrl) => {
        setAvatarUrl(downloadUrl);
        setIsUploading(false);
        showToast('Avatar photo uploaded successfully!', 'success');
      },
      (error) => {
        console.error("Avatar upload error:", error);
        setIsUploading(false);
        showToast('Avatar upload failed. Please try again.', 'error');
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editUsername.trim() || !editEmail.trim()) {
      showToast('Please fill out all required fields', 'error');
      return;
    }

    setIsSaving(true);
    try {
      // Validate unique username
      const cleanUsername = editUsername.toLowerCase().trim().replace(/[^a-z0-9_]/g, '');
      if (cleanUsername !== currentUser.username) {
        const taken = await UserService.isUsernameTaken(cleanUsername);
        if (taken) {
          showToast(`Username @${cleanUsername} is already allocated on the network.`, 'error');
          setIsSaving(false);
          return;
        }
      }

      // Update in Firestore
      await UserService.updateProfile({
        name: editName.trim(),
        username: cleanUsername,
        bio: editBio.trim(),
        email: editEmail.trim(),
        status: editStatus,
        avatar: avatarUrl
      });

      // Update local state
      const updatedUser: User = {
        ...currentUser,
        name: editName.trim(),
        username: cleanUsername,
        bio: editBio.trim(),
        email: editEmail.trim(),
        status: editStatus,
        avatar: avatarUrl
      };
      
      setCurrentUser(updatedUser);
      showToast('Profile committed to network successfully!', 'success');
      setScreen(AppScreen.HOME);
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Error saving user profile settings', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <motion.div
      key="edit-profile"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ type: 'spring', damping: 25, stiffness: 220 }}
      className="flex-1 p-6 md:p-10 max-w-lg mx-auto w-full flex flex-col"
      role="region"
      aria-labelledby="edit-profile-title"
    >
      <div className="flex items-center justify-between mb-8">
        <h2 id="edit-profile-title" className="font-display font-bold text-2xl tracking-tight text-zinc-100 flex items-center gap-2">
          <UserIcon className="h-6 w-6 text-primary-500" aria-hidden="true" />
          Modify User Profile
        </h2>
        <Button 
          id="btn-edit-prof-cancel" 
          variant="secondary" 
          size="sm" 
          onClick={() => setScreen(AppScreen.HOME)}
          disabled={isSaving || isUploading}
        >
          Cancel
        </Button>
      </div>

      <Card variant="glass" className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4.5">
          <div className="flex flex-col items-center gap-3 pb-4">
            <div className="relative group cursor-pointer" onClick={handleAvatarClick}>
              <Avatar src={avatarUrl} name={editName} size="xl" />
              <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-5 w-5 text-white" />
              </div>
              {isUploading && (
                <div className="absolute inset-0 bg-black/80 rounded-full flex flex-col items-center justify-center">
                  <Loader2 className="h-5 w-5 text-primary-400 animate-spin" />
                  <span className="text-[9px] text-zinc-300 font-mono mt-1">{uploadProgress}%</span>
                </div>
              )}
            </div>
            
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              className="hidden" 
            />

            <button
              type="button"
              onClick={handleAvatarClick}
              disabled={isUploading}
              className="text-xs text-primary-400 font-medium hover:underline focus:ring-1 focus:ring-primary-500 rounded px-1 outline-none disabled:opacity-50"
            >
              Upload Custom Photo
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="edit-name" className="block text-[10px] font-semibold text-zinc-400 mb-1.5 font-mono uppercase tracking-wider">Display Name</label>
              <input
                id="edit-name"
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 outline-none focus:border-primary-500"
                disabled={isSaving}
              />
            </div>
            <div>
              <label htmlFor="edit-username" className="block text-[10px] font-semibold text-zinc-400 mb-1.5 font-mono uppercase tracking-wider">Username Handle</label>
              <input
                id="edit-username"
                type="text"
                required
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 outline-none focus:border-primary-500"
                disabled={isSaving}
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-bio" className="block text-[10px] font-semibold text-zinc-400 mb-1.5 font-mono uppercase tracking-wider">Public Biography</label>
            <textarea
              id="edit-bio"
              rows={2}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 outline-none focus:border-primary-500 resize-none"
              disabled={isSaving}
            />
          </div>

          <div>
            <label htmlFor="edit-status" className="block text-[10px] font-semibold text-zinc-400 mb-1.5 font-mono uppercase tracking-wider">Active Custom Status</label>
            <select
              id="edit-status"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as any)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 outline-none focus:border-primary-500"
              disabled={isSaving}
            >
              <option value="online">🟢 Online & Synchronized</option>
              <option value="away">🟡 Away from Terminal</option>
              <option value="busy">🔴 Busy / In Meetings</option>
              <option value="offline">⚪ Invisible mode</option>
            </select>
          </div>

          <div>
            <label htmlFor="edit-email" className="block text-[10px] font-semibold text-zinc-400 mb-1.5 font-mono uppercase tracking-wider">Primary Email Address</label>
            <input
              id="edit-email"
              type="email"
              required
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 outline-none focus:border-primary-500"
              disabled={isSaving}
            />
          </div>

          <Button 
            id="btn-save-profile" 
            type="submit" 
            variant="primary" 
            className="w-full py-3.5 font-semibold mt-4"
            disabled={isSaving || isUploading}
          >
            {isSaving ? 'Saving parameters...' : 'Commit Settings'}
          </Button>
        </form>
      </Card>
    </motion.div>
  );
};
