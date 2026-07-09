/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum AppScreen {
  SPLASH = 'SPLASH',
  WELCOME = 'WELCOME',
  LOGIN = 'LOGIN',
  HOME = 'HOME',
  CHAT_DETAIL = 'CHAT_DETAIL',
  NEW_CHAT = 'NEW_CHAT',
  AI_CHAT = 'AI_CHAT',
  GROUPS = 'GROUPS',
  CALLS = 'CALLS',
  NOTIFICATIONS = 'NOTIFICATIONS',
  PROFILE = 'PROFILE',
  EDIT_PROFILE = 'EDIT_PROFILE',
  SETTINGS = 'SETTINGS',
  PRIVACY = 'PRIVACY',
  HELP = 'HELP',
  ABOUT = 'ABOUT',
  ERROR_PAGE = 'ERROR_PAGE',
}

export interface User {
  id: string;
  name: string;
  username: string;
  avatar: string;
  status: 'online' | 'offline' | 'away' | 'busy';
  lastSeen?: string;
  bio: string;
  email: string;
  phone?: string;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  users: string[]; // usernames
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  status: 'sent' | 'delivered' | 'seen';
  reactions?: MessageReaction[];
  replyToId?: string;
  replyToText?: string;
  replyToSenderName?: string;
  mediaType?: 'image' | 'video' | 'audio' | 'document';
  mediaUrl?: string;
  mediaName?: string;
  isEdited?: boolean;
  isPinned?: boolean;
  isStarred?: boolean;
  deletedForUsers?: string[];
}

export interface Chat {
  id: string;
  name: string;
  isGroup: boolean;
  avatar: string;
  unreadCount: number;
  isFavorite: boolean;
  messages: Message[];
  status?: 'online' | 'offline' | 'away' | 'busy';
  lastSeen?: string;
  membersCount?: number;
  typingUserIds?: string[];
  isPinned?: boolean;
  isMuted?: boolean;
}

export interface CallLog {
  id: string;
  userName: string;
  userAvatar: string;
  type: 'voice' | 'video';
  direction: 'incoming' | 'outgoing' | 'missed';
  timestamp: string;
  duration?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  type: 'message' | 'group' | 'system' | 'call' | 'security';
}

export interface UserSettings {
  theme: 'dark' | 'light' | 'glass';
  language: 'English' | 'Spanish' | 'Hindi' | 'German' | 'French';
  notificationSound: boolean;
  showOfflineNotifications: boolean;
  privacyLastSeen: 'everyone' | 'contacts' | 'nobody';
  privacyProfilePhoto: 'everyone' | 'contacts' | 'nobody';
  privacyReadReceipts: boolean;
  storageAutoDownloadMedia: boolean;
  storageAutoDownloadDocs: boolean;
}
