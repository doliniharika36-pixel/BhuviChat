/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  signInWithPopup, 
  signOut as fbSignOut, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  User as FirebaseUser,
  onAuthStateChanged as fbOnAuthStateChanged
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  query, 
  collection, 
  where, 
  getDocs, 
  limit, 
  serverTimestamp,
  orderBy,
  onSnapshot,
  addDoc,
  writeBatch,
  deleteDoc,
  arrayUnion
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { User, Message, Chat } from '../types';
import { OperationType, handleFirestoreError } from './firebaseServices';

// ==========================================
// 1. PRESENCE SERVICE
// ==========================================
export const PresenceService = {
  updatePresence: async (online: boolean, status?: 'online' | 'offline' | 'away' | 'busy'): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) return;
    
    try {
      const userRef = doc(db, 'users', currentUid);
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
};

// ==========================================
// 2. AUTH SERVICE
// ==========================================
export const AuthService = {
  loginWithGoogle: async (): Promise<FirebaseUser> => {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  },

  loginWithEmail: async (email: string, password: string): Promise<FirebaseUser> => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return result.user;
  },

  registerWithEmail: async (email: string, password: string): Promise<FirebaseUser> => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    return result.user;
  },

  logout: async (): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (currentUid) {
      try {
        await PresenceService.updatePresence(false, 'offline');
      } catch (err) {
        console.warn("Could not set offline status on logout:", err);
      }
    }
    await fbSignOut(auth);
  },

  onAuthStateChanged: (callback: (user: FirebaseUser | null) => void) => {
    return fbOnAuthStateChanged(auth, callback);
  }
};

// ==========================================
// 3. USER SERVICE
// ==========================================
export const UserService = {
  getProfile: async (uid: string): Promise<User | null> => {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: data.uid,
      name: data.displayName,
      username: data.username,
      avatar: data.photoURL,
      status: data.status,
      bio: data.bio || '',
      email: data.email || ''
    };
  },

  getOrCreateProfile: async (firebaseUser: FirebaseUser, customUsername?: string): Promise<User> => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const docSnap = await getDoc(userRef);

    const baseUsername = customUsername || firebaseUser.email?.split('@')[0] || `user_${firebaseUser.uid.substring(0, 5)}`;
    const cleanUsername = baseUsername.toLowerCase().replace(/[^a-z0-9_]/g, '');

    if (!docSnap.exists()) {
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

      const newUserProfile = {
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Bhuvi User',
        username: finalUsername,
        email: firebaseUser.email || '',
        photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${firebaseUser.uid}`,
        bio: 'Hey there! I am using Bhuvi Chat.',
        status: 'online' as const,
        theme: 'dark',
        online: true,
        typing: false,
        lastSeen: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await setDoc(userRef, newUserProfile);
      return {
        id: newUserProfile.uid,
        name: newUserProfile.displayName,
        username: newUserProfile.username,
        avatar: newUserProfile.photoURL,
        status: newUserProfile.status,
        bio: newUserProfile.bio,
        email: newUserProfile.email
      };
    } else {
      const existingData = docSnap.data();
      const updateObj: any = {
        online: true,
        status: 'online',
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      
      if (existingData.displayName === undefined) updateObj.displayName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Bhuvi User';
      if (existingData.username === undefined) updateObj.username = firebaseUser.email?.split('@')[0] || `user_${firebaseUser.uid.substring(0, 5)}`;
      if (existingData.email === undefined) updateObj.email = firebaseUser.email || '';
      if (existingData.photoURL === undefined) updateObj.photoURL = firebaseUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${firebaseUser.uid}`;
      if (existingData.bio === undefined) updateObj.bio = 'Hey there! I am using Bhuvi Chat.';
      if (existingData.theme === undefined) updateObj.theme = 'dark';
      if (existingData.typing === undefined) updateObj.typing = false;

      await updateDoc(userRef, updateObj);
      return {
        id: firebaseUser.uid,
        name: updateObj.displayName || existingData.displayName,
        username: updateObj.username || existingData.username,
        avatar: updateObj.photoURL || existingData.photoURL,
        status: 'online',
        bio: updateObj.bio || existingData.bio || '',
        email: updateObj.email || existingData.email || ''
      };
    }
  },

  updateProfile: async (data: Partial<User>): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) throw new Error("Unauthenticated: auth.currentUser is null.");
    const userRef = doc(db, 'users', currentUid);
    
    const updateObj: any = {
      updatedAt: serverTimestamp()
    };
    if (data.name !== undefined) updateObj.displayName = data.name;
    if (data.username !== undefined) updateObj.username = data.username;
    if (data.avatar !== undefined) updateObj.photoURL = data.avatar;
    if (data.bio !== undefined) updateObj.bio = data.bio;
    if (data.status !== undefined) updateObj.status = data.status;
    if (data.email !== undefined) updateObj.email = data.email;

    await updateDoc(userRef, updateObj);
  },

  isUsernameTaken: async (username: string): Promise<boolean> => {
    const currentUid = auth.currentUser?.uid;
    const clean = username.toLowerCase().trim();
    const q = query(collection(db, 'users'), where('username', '==', clean));
    const querySnap = await getDocs(q);
    
    if (querySnap.empty) return false;
    if (currentUid) {
      const matches = querySnap.docs.filter(doc => doc.id !== currentUid);
      return matches.length > 0;
    }
    return true;
  },

  searchUsers: async (searchQuery: string): Promise<User[]> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) throw new Error("Unauthenticated: auth.currentUser is null.");

    const queryClean = searchQuery.toLowerCase().trim();
    if (!queryClean) return [];

    const usersCol = collection(db, 'users');
    const resultsMap = new Map<string, User>();

    const q1 = query(
      usersCol, 
      where('username', '>=', queryClean), 
      where('username', '<=', queryClean + '\uf8ff'),
      limit(20)
    );
    
    const q2 = query(
      usersCol,
      where('displayName', '>=', searchQuery),
      where('displayName', '<=', searchQuery + '\uf8ff'),
      limit(20)
    );

    const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);

    const mapSnap = (snap: any) => {
      snap.forEach((docSnap: any) => {
        const u = docSnap.data();
        if (u.uid !== currentUid) {
          resultsMap.set(u.uid, {
            id: u.uid,
            name: u.displayName || 'Bhuvi User',
            username: u.username || 'user',
            avatar: u.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.uid}`,
            status: u.status || 'offline',
            bio: u.bio || '',
            email: u.email || ''
          });
        }
      });
    };

    mapSnap(snap1);
    mapSnap(snap2);

    if (queryClean.includes('@')) {
      const q3 = query(usersCol, where('email', '==', queryClean), limit(5));
      const snap3 = await getDocs(q3);
      mapSnap(snap3);
    }

    return Array.from(resultsMap.values());
  }
};

// ==========================================
// 4. CHAT SERVICE
// ==========================================
export const ChatService = {
  getOrCreateDirectConversation: async (recipientUser: User): Promise<string> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) throw new Error("Unauthenticated: auth.currentUser is null.");

    const conversationId = [currentUid, recipientUser.id].sort().join("_");
    const convRef = doc(db, 'conversations', conversationId);
    const convSnap = await getDoc(convRef);

    if (!convSnap.exists()) {
      await setDoc(convRef, {
        id: conversationId,
        isGroup: false,
        members: [currentUid, recipientUser.id],
        typing: {
          [currentUid]: false,
          [recipientUser.id]: false
        },
        lastMessage: null,
        updatedAt: serverTimestamp(),
        pinned: {
          [currentUid]: false,
          [recipientUser.id]: false
        },
        muted: {
          [currentUid]: false,
          [recipientUser.id]: false
        },
        unreadCounts: {
          [currentUid]: 0,
          [recipientUser.id]: 0
        }
      });
    }

    return conversationId;
  },

  createGroupConversation: async (name: string, memberUids: string[], avatarUrl?: string): Promise<string> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) throw new Error("Unauthenticated: auth.currentUser is null.");

    const newGroupRef = doc(collection(db, 'conversations'));
    const allMembers = Array.from(new Set([currentUid, ...memberUids]));
    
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
      creatorUid: currentUid
    };

    await setDoc(newGroupRef, groupData);
    return newGroupRef.id;
  },

  listenToConversations: (onChatsUpdate: (chats: Chat[]) => void, onError?: (err: any) => void) => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) {
      if (onError) onError(new Error("Unauthenticated."));
      return () => {};
    }

    const convsQuery = query(
      collection(db, 'conversations'),
      where('members', 'array-contains', currentUid)
    );

    return onSnapshot(convsQuery, (snapshot) => {
      const mappedChats: Chat[] = [];
      
      snapshot.forEach((docSnap) => {
        const cData = docSnap.data();
        mappedChats.push({
          id: cData.id,
          name: cData.name || '',
          isGroup: !!cData.isGroup,
          avatar: cData.avatar || '',
          unreadCount: cData.unreadCounts?.[currentUid] || 0,
          isFavorite: !!cData.pinned?.[currentUid],
          isPinned: !!cData.pinned?.[currentUid],
          isMuted: !!cData.muted?.[currentUid],
          messages: cData.lastMessage ? [{
            id: cData.lastMessage.id || `msg_${Date.now()}`,
            senderId: cData.lastMessage.senderId === currentUid ? 'me' : cData.lastMessage.senderId,
            senderName: cData.lastMessage.senderName,
            text: cData.lastMessage.text || '',
            timestamp: cData.lastMessage.timestamp ? new Date(cData.lastMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
            status: cData.lastMessage.status || 'sent',
            mediaType: cData.lastMessage.mediaType,
            mediaName: cData.lastMessage.mediaName,
            mediaUrl: cData.lastMessage.mediaUrl
          }] : [],
          membersCount: cData.members?.length || 2,
          typingUserIds: Object.keys(cData.typing || {}).filter(uid => uid !== currentUid && cData.typing[uid]),
          status: 'offline',
          lastSeen: 'offline'
        });
      });

      onChatsUpdate(mappedChats);
    }, (error) => {
      console.error("Conversations listening error:", error);
      handleFirestoreError(error, OperationType.LIST, 'conversations');
      if (onError) onError(error);
    });
  },

  updateTypingStatus: async (conversationId: string, typing: boolean): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) return;
    try {
      const convRef = doc(db, 'conversations', conversationId);
      await updateDoc(convRef, {
        [`typing.${currentUid}`]: typing
      });
    } catch (err) {
      // Avoid console spam
    }
  }
};

// ==========================================
// 5. MESSAGE SERVICE
// ==========================================
export const MessageService = {
  sendMessage: async (
    conversationId: string, 
    text: string, 
    options?: {
      replyTo?: { id: string; text: string; senderName: string };
      media?: { type: 'image' | 'video' | 'audio' | 'document'; url: string; name: string };
      senderName?: string;
    }
  ): Promise<string> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) throw new Error("Unauthenticated: auth.currentUser is null.");

    const messagesCol = collection(db, 'conversations', conversationId, 'messages');
    const senderName = options?.senderName || auth.currentUser?.displayName || auth.currentUser?.email?.split('@')[0] || 'Me';

    const newMessageData: any = {
      senderId: currentUid,
      senderName: senderName,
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

    const msgDocRef = await addDoc(messagesCol, newMessageData);

    const convRef = doc(db, 'conversations', conversationId);
    const convSnap = await getDoc(convRef);
    if (convSnap.exists()) {
      const convData = convSnap.data();
      const members: string[] = convData.members || [];
      const currentUnreads = convData.unreadCounts || {};

      const updatedUnreads = { ...currentUnreads };
      members.forEach(memberId => {
        if (memberId !== currentUid) {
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
  },

  listenToMessages: (
    conversationId: string, 
    onMessagesUpdate: (messages: Message[]) => void, 
    onError?: (err: any) => void
  ) => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) {
      if (onError) onError(new Error("Unauthenticated."));
      return () => {};
    }

    const messagesCol = collection(db, 'conversations', conversationId, 'messages');
    const msgsQuery = query(messagesCol, orderBy('timestamp', 'asc'));

    return onSnapshot(msgsQuery, (snapshot) => {
      const msgsList: Message[] = [];
      snapshot.forEach(docSnap => {
        const m = docSnap.data();
        msgsList.push({
          id: docSnap.id,
          senderId: m.senderId === currentUid ? 'me' : m.senderId,
          senderName: m.senderName,
          text: m.text,
          timestamp: m.timestamp ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
          status: m.status || 'sent',
          replyToId: m.replyToId,
          replyToText: m.replyToText,
          replyToSenderName: m.replyToSenderName,
          mediaType: m.mediaType,
          mediaUrl: m.mediaUrl,
          mediaName: m.mediaName,
          reactions: m.reactions,
          isEdited: m.isEdited,
          isPinned: m.isPinned,
          isStarred: m.isStarred,
          deletedForUsers: m.deletedForUsers
        });
      });

      onMessagesUpdate(msgsList);
    }, (error) => {
      console.error("Messages list error:", error);
      handleFirestoreError(error, OperationType.LIST, `conversations/${conversationId}/messages`);
      if (onError) onError(error);
    });
  },

  markAsRead: async (conversationId: string): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) return;

    const convRef = doc(db, 'conversations', conversationId);
    const convSnap = await getDoc(convRef);
    if (!convSnap.exists()) return;

    const convData = convSnap.data();
    const unreadCounts = convData.unreadCounts || {};
    if (unreadCounts[currentUid] === 0) return;

    const updatedUnreads = { ...unreadCounts, [currentUid]: 0 };
    await updateDoc(convRef, {
      unreadCounts: updatedUnreads
    });

    const msgsCol = collection(db, 'conversations', conversationId, 'messages');
    const qUnseen = query(msgsCol, where('senderId', '!=', currentUid), limit(100));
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
  },

  deleteMessage: async (conversationId: string, messageId: string): Promise<void> => {
    const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
    await deleteDoc(msgRef);

    const convRef = doc(db, 'conversations', conversationId);
    const convSnap = await getDoc(convRef);
    if (convSnap.exists() && convSnap.data().lastMessage?.id === messageId) {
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
  },

  editMessage: async (conversationId: string, messageId: string, newText: string): Promise<void> => {
    const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
    await updateDoc(msgRef, {
      text: newText,
      isEdited: true
    });

    const convRef = doc(db, 'conversations', conversationId);
    const convSnap = await getDoc(convRef);
    if (convSnap.exists() && convSnap.data().lastMessage?.id === messageId) {
      await updateDoc(convRef, {
        'lastMessage.text': newText,
        'lastMessage.isEdited': true
      });
    }
  },

  toggleReaction: async (conversationId: string, messageId: string, emoji: string, username: string): Promise<void> => {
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
        users.push(username);
        updatedReactions[reactionIndex] = {
          ...rx,
          users,
          count: users.length
        };
      }
    } else {
      updatedReactions.push({
        emoji,
        count: 1,
        users: [username]
      });
    }

    await updateDoc(msgRef, {
      reactions: updatedReactions
    });
  },

  toggleStar: async (conversationId: string, messageId: string, currentlyStarred: boolean): Promise<void> => {
    const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
    await updateDoc(msgRef, {
      isStarred: !currentlyStarred
    });
  },

  togglePin: async (conversationId: string, messageId: string, currentlyPinned: boolean): Promise<void> => {
    const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
    await updateDoc(msgRef, {
      isPinned: !currentlyPinned
    });
  },

  deleteMessageForMe: async (conversationId: string, messageId: string): Promise<void> => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) throw new Error("Unauthenticated: auth.currentUser is null.");

    const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
    await updateDoc(msgRef, {
      deletedForUsers: arrayUnion(currentUid)
    });
  }
};
