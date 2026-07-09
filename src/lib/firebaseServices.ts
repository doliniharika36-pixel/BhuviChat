/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  User as FirebaseUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  orderBy, 
  onSnapshot, 
  serverTimestamp,
  deleteDoc,
  limit,
  writeBatch,
  arrayUnion
} from 'firebase/firestore';
import { 
  ref, 
  uploadBytesResumable, 
  getDownloadURL 
} from 'firebase/storage';
import { auth, db, googleProvider, storage } from '../firebase';
import { User, Message, Chat } from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error Info: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper to generate a deterministic 1-to-1 Conversation ID
export function getConversationId(uid1: string, uid2: string): string {
  return uid1 < uid2 ? `${uid1}_${uid2}` : `${uid2}_${uid1}`;
}

// ==========================================
// 1. AUTHENTICATION & PROFILE CREATION SERVICES
// ==========================================

export interface FirestoreUserProfile {
  uid: string;
  displayName: string;
  username: string;
  email: string;
  photoURL: string;
  bio: string;
  status: 'online' | 'offline' | 'away' | 'busy';
  theme: string;
  online: boolean;
  typing: boolean;
  lastSeen: any;
  createdAt: any;
  updatedAt: any;
}

/**
 * Creates or updates the Firestore profile for an authenticated user.
 */
export async function createOrUpdateUserProfile(firebaseUser: FirebaseUser, customUsername?: string): Promise<FirestoreUserProfile> {
  const userRef = doc(db, 'users', firebaseUser.uid);
  const docSnap = await getDoc(userRef);

  const baseUsername = customUsername || firebaseUser.email?.split('@')[0] || `user_${firebaseUser.uid.substring(0, 5)}`;
  // Clean username (lowercase, remove spaces)
  const cleanUsername = baseUsername.toLowerCase().replace(/[^a-z0-9_]/g, '');

  if (!docSnap.exists()) {
    // Check if the username already exists, if so append unique suffix
    let finalUsername = cleanUsername;
    let isUnique = false;
    let attempts = 0;
    while (!isUnique && attempts < 5) {
      const q = query(collection(db, 'users'), where('username', '==', finalUsername));
      const querySnap = await getDocs(q);
      if (querySnap.empty) {
        isUnique = true;
      } else {
        finalUsername = `${cleanUsername}_${Math.floor(1000 + Math.random() * 9000)}`;
        attempts++;
      }
    }

    const newUserProfile: FirestoreUserProfile = {
      uid: firebaseUser.uid,
      displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Bhuvi User',
      username: finalUsername,
      email: firebaseUser.email || '',
      photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${firebaseUser.uid}`,
      bio: 'Hey there! I am using Bhuvi Chat.',
      status: 'online',
      theme: 'dark',
      online: true,
      typing: false,
      lastSeen: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(userRef, newUserProfile);
    return newUserProfile;
  } else {
    // User already exists, update online presence
    const existingData = docSnap.data() as FirestoreUserProfile;
    
    const updateObj: any = {
      online: true,
      status: 'online',
      lastSeen: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    
    // Add defaults for missing fields to satisfy strict security rule requirements
    if (existingData.displayName === undefined) updateObj.displayName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Bhuvi User';
    if (existingData.username === undefined) updateObj.username = firebaseUser.email?.split('@')[0] || `user_${firebaseUser.uid.substring(0, 5)}`;
    if (existingData.email === undefined) updateObj.email = firebaseUser.email || '';
    if (existingData.photoURL === undefined) updateObj.photoURL = firebaseUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${firebaseUser.uid}`;
    if (existingData.bio === undefined) updateObj.bio = 'Hey there! I am using Bhuvi Chat.';
    if (existingData.theme === undefined) updateObj.theme = 'dark';
    if (existingData.typing === undefined) updateObj.typing = false;

    await updateDoc(userRef, updateObj);
    return {
      bio: 'Hey there! I am using Bhuvi Chat.',
      theme: 'dark',
      typing: false,
      ...existingData,
      ...updateObj,
      online: true,
      status: 'online'
    };
  }
}

/**
 * Perform login using Google Auth Provider (uses popup)
 */
export async function loginWithGoogle() {
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (error: any) {
    console.error("Google Auth error:", error);
    throw error;
  }
}

/**
 * Check if username is already taken
 */
export async function isUsernameTaken(username: string, excludeUid?: string): Promise<boolean> {
  const clean = username.toLowerCase().trim();
  const q = query(collection(db, 'users'), where('username', '==', clean));
  const querySnap = await getDocs(q);
  
  if (querySnap.empty) return false;
  if (excludeUid) {
    const matches = querySnap.docs.filter(doc => doc.id !== excludeUid);
    return matches.length > 0;
  }
  return true;
}

/**
 * Update user profile settings in Firestore
 */
export async function updateUserProfile(uid: string, data: Partial<FirestoreUserProfile>) {
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    ...data,
    updatedAt: serverTimestamp()
  });
}

/**
 * Track user presence
 */
export async function updateUserPresence(uid: string, online: boolean, status?: 'online' | 'offline' | 'away' | 'busy') {
  try {
    const userRef = doc(db, 'users', uid);
    const updates: any = {
      online,
      lastSeen: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    if (status) {
      updates.status = status;
    } else if (!online) {
      updates.status = 'offline';
    }
    await updateDoc(userRef, updates);
  } catch (err) {
    console.error("Error updating presence:", err);
  }
}

// ==========================================
// 2. SEARCH & CONVERSATION SERVICES
// ==========================================

/**
 * Search users by display name, username, or email in Firestore
 */
export async function searchUsersInFirestore(searchQuery: string, currentUid: string): Promise<FirestoreUserProfile[]> {
  const queryClean = searchQuery.toLowerCase().trim();
  if (!queryClean) return [];

  const usersCol = collection(db, 'users');
  const resultsMap = new Map<string, FirestoreUserProfile>();

  // Query by exact match or prefix for username
  const q1 = query(
    usersCol, 
    where('username', '>=', queryClean), 
    where('username', '<=', queryClean + '\uf8ff'),
    limit(20)
  );
  
  // Query by exact match or prefix for displayName (capitalized or exact)
  const q2 = query(
    usersCol,
    where('displayName', '>=', searchQuery),
    where('displayName', '<=', searchQuery + '\uf8ff'),
    limit(20)
  );

  const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);

  snap1.forEach(doc => {
    const user = doc.data() as FirestoreUserProfile;
    if (user.uid !== currentUid) {
      resultsMap.set(user.uid, user);
    }
  });

  snap2.forEach(doc => {
    const user = doc.data() as FirestoreUserProfile;
    if (user.uid !== currentUid) {
      resultsMap.set(user.uid, user);
    }
  });

  // Check email exact match if searchQuery contains @
  if (queryClean.includes('@')) {
    const q3 = query(usersCol, where('email', '==', queryClean), limit(5));
    const snap3 = await getDocs(q3);
    snap3.forEach(doc => {
      const user = doc.data() as FirestoreUserProfile;
      if (user.uid !== currentUid) {
        resultsMap.set(user.uid, user);
      }
    });
  }

  return Array.from(resultsMap.values());
}

/**
 * Start a conversation between current user and recipient
 * Returns the conversation/chat ID
 */
export async function getOrCreateDirectConversation(currentUid: string, recipientUser: FirestoreUserProfile): Promise<string> {
  const conversationId = getConversationId(currentUid, recipientUser.uid);
  const convRef = doc(db, 'conversations', conversationId);
  const convSnap = await getDoc(convRef);

  if (!convSnap.exists()) {
    // Create new direct conversation document
    await setDoc(convRef, {
      id: conversationId,
      isGroup: false,
      members: [currentUid, recipientUser.uid],
      typing: {
        [currentUid]: false,
        [recipientUser.uid]: false
      },
      lastMessage: null,
      updatedAt: serverTimestamp(),
      pinned: {
        [currentUid]: false,
        [recipientUser.uid]: false
      },
      muted: {
        [currentUid]: false,
        [recipientUser.uid]: false
      },
      unreadCounts: {
        [currentUid]: 0,
        [recipientUser.uid]: 0
      }
    });
  }

  return conversationId;
}

/**
 * Creates a Group Conversation
 */
export async function createGroupConversation(creatorUid: string, name: string, memberUids: string[], avatarUrl?: string): Promise<string> {
  const newGroupRef = doc(collection(db, 'conversations'));
  const allMembers = Array.from(new Set([creatorUid, ...memberUids]));
  
  const typingMap: Record<string, boolean> = {};
  const pinnedMap: Record<string, boolean> = {};
  const mutedMap: Record<string, boolean> = {};
  const unreadCountsMap: Record<string, number> = {};

  allMembers.forEach(uid => {
    typingMap[uid] = false;
    pinnedMap[uid] = false;
    mutedMap[uid] = false;
    unreadCountsMap[uid] = 0;
  });

  const groupData = {
    id: newGroupRef.id,
    isGroup: true,
    name: name,
    avatar: avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(name)}`,
    members: allMembers,
    typing: typingMap,
    lastMessage: {
      id: 'system-init',
      senderId: 'system',
      senderName: 'System',
      text: `Group "${name}" was created by the terminal admin.`,
      timestamp: new Date().toISOString(),
      status: 'seen'
    },
    updatedAt: serverTimestamp(),
    pinned: pinnedMap,
    muted: mutedMap,
    unreadCounts: unreadCountsMap,
    creatorUid
  };

  await setDoc(newGroupRef, groupData);
  return newGroupRef.id;
}

// ==========================================
// 3. MESSAGING SERVICES
// ==========================================

/**
 * Send a message to a conversation
 */
export async function sendMessageToConversation(
  conversationId: string, 
  sender: { id: string; name: string },
  text: string, 
  options?: {
    replyTo?: { id: string; text: string; senderName: string };
    media?: { type: 'image' | 'video' | 'audio' | 'document'; url: string; name: string };
  }
) {
  const messagesCol = collection(db, 'conversations', conversationId, 'messages');
  
  const newMessageData: any = {
    senderId: sender.id,
    senderName: sender.name,
    text: text || '',
    timestamp: new Date().toISOString(),
    status: 'sent',
    reactions: []
  };

  if (options?.replyTo) {
    newMessageData.replyToId = options.replyTo.id;
    newMessageData.replyToText = options.replyTo.text;
    newMessageData.replyToSenderName = options.replyTo.senderName;
  }

  if (options?.media) {
    newMessageData.mediaType = options.media.type;
    newMessageData.mediaUrl = options.media.url;
    newMessageData.mediaName = options.media.name;
  }

  // Write new message to subcollection
  const msgDocRef = await addDoc(messagesCol, newMessageData);

  // Update conversation's lastMessage, unread count increments for other members, and update time
  const convRef = doc(db, 'conversations', conversationId);
  const convSnap = await getDoc(convRef);
  if (convSnap.exists()) {
    const convData = convSnap.data();
    const members: string[] = convData.members || [];
    const currentUnreads = convData.unreadCounts || {};

    const updatedUnreads = { ...currentUnreads };
    members.forEach(memberId => {
      if (memberId !== sender.id) {
        updatedUnreads[memberId] = (updatedUnreads[memberId] || 0) + 1;
      }
    });

    await updateDoc(convRef, {
      lastMessage: {
        id: msgDocRef.id,
        ...newMessageData
      },
      unreadCounts: updatedUnreads,
      updatedAt: serverTimestamp()
    });
  }

  return msgDocRef.id;
}

/**
 * Mark a conversation's messages as seen
 */
export async function markConversationAsRead(conversationId: string, userUid: string) {
  const convRef = doc(db, 'conversations', conversationId);
  const convSnap = await getDoc(convRef);
  if (!convSnap.exists()) return;

  const convData = convSnap.data();
  const unreadCounts = convData.unreadCounts || {};
  if (unreadCounts[userUid] === 0) return;

  // Clear unreads for user
  const updatedUnreads = { ...unreadCounts, [userUid]: 0 };
  await updateDoc(convRef, {
    unreadCounts: updatedUnreads
  });

  // Also query messages that are not sent by user but not yet 'seen' and update them to 'seen'
  const msgsCol = collection(db, 'conversations', conversationId, 'messages');
  const qUnseen = query(msgsCol, where('senderId', '!=', userUid), limit(100));
  const snap = await getDocs(qUnseen);
  
  if (!snap.empty) {
    const batch = writeBatch(db);
    snap.docs.forEach(d => {
      if (d.data().status !== 'seen') {
        batch.update(d.ref, { status: 'seen' });
      }
    });
    await batch.commit();
  }
}

/**
 * Update active typing status for a user in a conversation
 */
export async function updateTypingStatus(conversationId: string, userUid: string, typing: boolean) {
  try {
    const convRef = doc(db, 'conversations', conversationId);
    await updateDoc(convRef, {
      [`typing.${userUid}`]: typing
    });
  } catch (err) {
    // Avoid console spam in development
  }
}

/**
 * Delete a message
 */
export async function deleteMessageFromFirestore(conversationId: string, messageId: string) {
  const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
  await deleteDoc(msgRef);

  // Check if conversation's lastMessage matches deleted message
  const convRef = doc(db, 'conversations', conversationId);
  const convSnap = await getDoc(convRef);
  if (convSnap.exists() && convSnap.data().lastMessage?.id === messageId) {
    // Find the previous message
    const msgsCol = collection(db, 'conversations', conversationId, 'messages');
    const qPrev = query(msgsCol, orderBy('timestamp', 'desc'), limit(1));
    const prevSnap = await getDocs(qPrev);
    
    if (!prevSnap.empty) {
      const prevMsg = prevSnap.docs[0].data();
      await updateDoc(convRef, {
        lastMessage: {
          id: prevSnap.docs[0].id,
          ...prevMsg
        }
      });
    } else {
      await updateDoc(convRef, {
        lastMessage: null
      });
    }
  }
}

/**
 * Edit a message
 */
export async function editMessageInFirestore(conversationId: string, messageId: string, newText: string) {
  const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
  await updateDoc(msgRef, {
    text: newText,
    isEdited: true
  });

  // If matches lastMessage, update conversation
  const convRef = doc(db, 'conversations', conversationId);
  const convSnap = await getDoc(convRef);
  if (convSnap.exists() && convSnap.data().lastMessage?.id === messageId) {
    await updateDoc(convRef, {
      'lastMessage.text': newText,
      'lastMessage.isEdited': true
    });
  }
}

/**
 * Toggle reaction on a message
 */
export async function toggleMessageReaction(conversationId: string, messageId: string, emoji: string, username: string) {
  const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
  const msgSnap = await getDoc(msgRef);
  if (!msgSnap.exists()) return;

  const msgData = msgSnap.data();
  const reactions: any[] = msgData.reactions || [];
  
  let reactionIndex = reactions.findIndex(r => r.emoji === emoji);
  let updatedReactions = [...reactions];

  if (reactionIndex > -1) {
    const rx = reactions[reactionIndex];
    let users = rx.users || [];
    if (users.includes(username)) {
      // Remove reaction
      users = users.filter((u: string) => u !== username);
      if (users.length === 0) {
        updatedReactions.splice(reactionIndex, 1);
      } else {
        updatedReactions[reactionIndex] = {
          ...rx,
          users,
          count: users.length
        };
      }
    } else {
      // Add user to reaction
      users.push(username);
      updatedReactions[reactionIndex] = {
        ...rx,
        users,
        count: users.length
      };
    }
  } else {
    // New reaction completely
    updatedReactions.push({
      emoji,
      count: 1,
      users: [username]
    });
  }

  await updateDoc(msgRef, {
    reactions: updatedReactions
  });
}

/**
 * Toggle Star status on a message
 */
export async function toggleMessageStarInFirestore(conversationId: string, messageId: string, currentlyStarred: boolean) {
  const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
  await updateDoc(msgRef, {
    isStarred: !currentlyStarred
  });
}

/**
 * Toggle Pin status on a message
 */
export async function toggleMessagePinInFirestore(conversationId: string, messageId: string, currentlyPinned: boolean) {
  const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
  await updateDoc(msgRef, {
    isPinned: !currentlyPinned
  });
}

/**
 * Hide message for a specific user ("Delete for me")
 */
export async function deleteMessageForMeInFirestore(conversationId: string, messageId: string, userId: string) {
  const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
  await updateDoc(msgRef, {
    deletedForUsers: arrayUnion(userId)
  });
}

// ==========================================
// 4. FILE & MEDIA UPLOAD SERVICES
// ==========================================

/**
 * Upload a media file with progress tracking
 */
export function uploadMediaToStorage(
  file: File, 
  uid: string, 
  onProgress: (progress: number) => void,
  onComplete: (downloadUrl: string) => void,
  onError: (error: any) => void
) {
  // Safe naming with timestamp prefix to prevent cache/duplicate collisions
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
  const fileRef = ref(storage, `users/${uid}/media/${safeName}`);
  
  const uploadTask = uploadBytesResumable(fileRef, file);

  uploadTask.on('state_changed', 
    (snapshot) => {
      const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
      onProgress(progress);
    }, 
    (error) => {
      console.error("Storage upload failure:", error);
      onError(error);
    }, 
    async () => {
      try {
        const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
        onComplete(downloadUrl);
      } catch (err) {
        onError(err);
      }
    }
  );

  return uploadTask;
}
