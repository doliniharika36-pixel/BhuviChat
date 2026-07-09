/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { collection, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthProvider';
import { Chat, Message, User } from '../types';
import { ChatService, MessageService } from '../lib/services';
import { MOCK_CHATS } from '../data';

interface ChatContextType {
  chats: Chat[];
  currentChat: Chat | null;
  activeChatId: string | null;
  setActiveChatId: (chatId: string | null) => void;
  selectChat: (chatId: string | null) => void;
  messages: Message[];
  dbUsers: User[];
  sendMessage: (text: string, options?: any) => Promise<string | null>;
  addReaction: (messageId: string, emoji: string) => Promise<void>;
  editMessage: (messageId: string, newText: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  deleteMessageForMe: (messageId: string) => Promise<void>;
  toggleStar: (messageId: string, currentlyStarred: boolean) => Promise<void>;
  togglePin: (messageId: string, currentlyPinned: boolean) => Promise<void>;
  toggleFavorite: (chatId: string) => void;
  createDirectConversation: (contact: User) => Promise<string>;
  createGroupConversation: (name: string, members: string[]) => Promise<string>;
  isTyping: string | null;
  setIsTyping: (typing: string | null) => void;
  listeners: { [key: string]: () => void };
  registerListener: (key: string, unsub: () => void) => void;
  clearAllListeners: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  
  // Base state for guest mode and raw Firestore documents
  const [chats, setChats] = useState<Chat[]>(() => MOCK_CHATS);
  const [firestoreChats, setFirestoreChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>('chat_1');
  const [messages, setMessages] = useState<Message[]>([]);
  const [dbUsers, setDbUsers] = useState<User[]>([]);
  const [isTyping, setIsTyping] = useState<string | null>(null);

  // Local state for the AI helper (chat_5)
  const [aiChatMessages, setAiChatMessages] = useState<Message[]>(() => {
    const defaultAi = MOCK_CHATS.find(c => c.id === 'chat_5');
    return defaultAi ? defaultAi.messages : [];
  });

  // Track snapshot listeners to prevent duplicates and leaks
  const listenersRef = useRef<{ [key: string]: () => void }>({});

  const registerListener = useCallback((key: string, unsub: () => void) => {
    if (listenersRef.current[key]) {
      try {
        listenersRef.current[key]();
      } catch (e) {
        console.warn(`Error cleaning up previous listener for ${key}:`, e);
      }
    }
    listenersRef.current[key] = unsub;
  }, []);

  const clearAllListeners = useCallback(() => {
    Object.keys(listenersRef.current).forEach((key) => {
      try {
        listenersRef.current[key]();
      } catch (e) {
        console.error(`Error disposing listener for ${key}:`, e);
      }
    });
    listenersRef.current = {};
  }, []);

  // --- 1. CLEANUP & ISOLATE STATE IMMEDIATELY ON USER BOUNDARY CHANGES ---
  useEffect(() => {
    clearAllListeners();
    setMessages([]);
    setDbUsers([]);
    setIsTyping(null);

    if (!currentUser) {
      // Revert to pristine mock data in guest mode
      setChats(MOCK_CHATS);
      setFirestoreChats([]);
      setActiveChatId('chat_1');
      // Reset AI chat to initial state
      const defaultAi = MOCK_CHATS.find(c => c.id === 'chat_5');
      setAiChatMessages(defaultAi ? defaultAi.messages : []);
    } else {
      // Clear client-side cache and set active chat to null to prevent leaks
      setChats([]);
      setFirestoreChats([]);
      setActiveChatId(null);
    }
  }, [currentUser?.uid]);

  // --- 2. SUBSCRIBE TO THE GLOBAL USERS DIRECTORY ---
  useEffect(() => {
    if (!currentUser) return;

    console.log(`🔍 [Senior Firestore Engineer Diagnostics] Subscribed real-time query on collection 'users' (Database ID: ${db.app.options.projectId}) where document ID != ${currentUser.uid}`);

    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const usersList: User[] = [];
      snapshot.forEach(docSnap => {
        const u = docSnap.data();
        const userId = u.uid || docSnap.id;
        if (userId !== currentUser.uid) {
          usersList.push({
            id: userId,
            name: u.displayName || 'Bhuvi User',
            username: u.username || 'user',
            avatar: u.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${userId}`,
            status: u.status || 'offline',
            bio: u.bio || '',
            email: u.email || '',
            lastSeen: u.lastSeen ? new Date(u.lastSeen.seconds ? u.lastSeen.seconds * 1000 : u.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'offline'
          });
        }
      });
      console.log(`👥 [Senior Firestore Engineer Diagnostics] Retrieved ${usersList.length} other registered users from Firestore 'users' collection at runtime.`);
      setDbUsers(usersList);
    }, (error) => {
      console.error("🔥 Users listing snapshot query error:", error);
    });

    registerListener('users', unsubUsers);

    return () => {
      unsubUsers();
    };
  }, [currentUser?.uid]);

  // --- 3. CONVERSATIONS REAL-TIME SYNC ---
  // Note: Depend ONLY on currentUser?.uid to prevent heavy, redundant re-subscriptions
  useEffect(() => {
    if (!currentUser) return;

    const unsubConvs = ChatService.listenToConversations((mappedChats) => {
      setFirestoreChats(mappedChats);
    });

    registerListener('conversations', unsubConvs);

    return () => {
      unsubConvs();
    };
  }, [currentUser?.uid]);

  // --- 4. STREAM MESSAGES FOR THE ACTIVE CONVERSATION ---
  useEffect(() => {
    if (!activeChatId || !currentUser) {
      setMessages([]);
      return;
    }

    if (activeChatId === 'chat_5') {
      return; // Handled client-side via local state
    }

    const unsubMsgs = MessageService.listenToMessages(activeChatId, (msgs) => {
      setMessages(msgs);
      MessageService.markAsRead(activeChatId);
    });

    registerListener('messages', unsubMsgs);

    return () => {
      unsubMsgs();
    };
  }, [activeChatId, currentUser?.uid]);

  // --- 5. COMPUTE HIGH-FIDELITY DYNAMIC CHATS MATRIX ---
  // This memoizes chats to prevent unnecessary re-renders while performing 
  // on-the-fly user presence and profile enrichment
  const enrichedChats = useMemo(() => {
    if (!currentUser) {
      return chats; // Return mutable guest chats in guest mode
    }

    const aiChatData = MOCK_CHATS.find(c => c.id === 'chat_5')!;
    const aiChatObj: Chat = {
      ...aiChatData,
      messages: aiChatMessages,
      typingUserIds: isTyping === 'Bhuvi AI' ? ['ai'] : [],
    };

    const mapped = firestoreChats.map(c => {
      if (!c.isGroup) {
        const otherMemberId = c.id.split('_').find(id => id !== currentUser.uid);
        const otherUser = dbUsers.find(u => u.id === otherMemberId);
        if (otherUser) {
          return {
            ...c,
            name: otherUser.name,
            avatar: otherUser.avatar,
            status: otherUser.status,
            lastSeen: otherUser.lastSeen || 'Offline'
          };
        }
      }
      return c;
    });

    return [aiChatObj, ...mapped];
  }, [currentUser?.uid, chats, firestoreChats, dbUsers, aiChatMessages, isTyping]);

  const currentChat = useMemo(() => {
    return enrichedChats.find(c => c.id === activeChatId) || null;
  }, [enrichedChats, activeChatId]);

  const currentChatMessages = useMemo(() => {
    if (activeChatId === 'chat_5') {
      return aiChatMessages;
    }
    if (!currentUser) {
      return chats.find(c => c.id === activeChatId)?.messages || [];
    }
    return messages;
  }, [activeChatId, currentUser, aiChatMessages, chats, messages]);

  const selectChat = useCallback((chatId: string | null) => {
    setActiveChatId(chatId);
    if (!currentUser && chatId) {
      setChats(prev => {
        const chat = prev.find(c => c.id === chatId);
        if (!chat || chat.unreadCount === 0) return prev;
        return prev.map(c => c.id === chatId ? { ...c, unreadCount: 0 } : c);
      });
    }
  }, [currentUser]);

  // --- 6. UNIFIED MESSAGING & MUTATION SERVICE HANDLERS ---
  const sendMessage = async (text: string, options?: any): Promise<string | null> => {
    if (!activeChatId) return null;

    if (!currentUser || activeChatId === 'chat_5') {
      const username = currentUser ? (currentUser.email?.split('@')[0] || 'user') : 'guest_admin';
      const senderName = currentUser ? (currentUser.displayName || currentUser.email?.split('@')[0] || 'User') : 'Guest Admin';
      
      const newMessage: Message = {
        id: `msg_${Date.now()}`,
        senderId: 'me',
        senderName,
        text: text || '',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'sent',
        replyToId: options?.replyTo?.id,
        replyToText: options?.replyTo?.text,
        replyToSenderName: options?.replyTo?.senderName,
        mediaType: options?.media?.type,
        mediaUrl: options?.media?.url,
        mediaName: options?.media?.name,
      };

      if (activeChatId === 'chat_5') {
        setAiChatMessages(prev => [...prev, newMessage]);
        setIsTyping('Bhuvi AI');
        
        setTimeout(() => {
          const normalizedText = text.toLowerCase();
          let replyText = "That's great! Let me process that and get back to you shortly. 👍";
          
          if (normalizedText.includes('firebase') || normalizedText.includes('firestore')) {
            replyText = "In Phase 2, we will replace this mock JSON state with the `@google/genai` or server-proxied Firestore listeners!\n\nTo bind dynamic Firestore collections to a React state component:\n\n```typescript\nimport { onSnapshot, collection } from 'firebase/firestore';\n\nuseEffect(() => {\n  const unsub = onSnapshot(collection(db, 'chats'), (snap) => {\n    setChats(snap.docs.map(doc => doc.data()));\n  });\n  return unsub;\n}, []);\n```\nIt's real-time, lightweight, and incredibly robust.";
          } else if (normalizedText.includes('theme') || normalizedText.includes('css') || normalizedText.includes('tailwind')) {
            replyText = "The styling is built using **Tailwind CSS**. We configure responsive prefixes (`sm:`, `md:`, `lg:`) and use fluid layout boundaries like `max-w-7xl mx-auto` to look flawless on both ultra-wide screens and compact touch devices.";
          } else if (normalizedText.includes('hello') || normalizedText.includes('hi')) {
            replyText = "Greetings, Administrator! I am Bhuvi AI, your high-fidelity client-side assistant. I am ready to help you prototype database schemas, layout bindings, or review state parameters. Ask me any technical question!";
          } else {
            replyText = `I received your prompt regarding "${text}". Here is how we can implement this conceptually:\n\n1. **Declare Types**: Add metadata schemas to \`src/types.ts\`.\n2. **State Propagation**: Propagate the reactive hook back to the component matrix.\n3. **Validation**: Run \`npm run lint\` and \`npm run build\` to verify zero syntax boundaries.\n\nWould you like me to draft a mock dataset for this?`;
          }

          const newAiMessage: Message = {
            id: `ai_${Date.now()}`,
            senderId: 'ai',
            senderName: 'Bhuvi AI',
            text: replyText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: 'seen',
          };
          
          setAiChatMessages(prev => [...prev, newAiMessage]);
          setIsTyping(null);
        }, 1500);
      } else {
        setChats(prevChats =>
          prevChats.map(c => {
            if (c.id === activeChatId) {
              return { ...c, messages: [...(c.messages || []), newMessage] };
            }
            return c;
          })
        );

        setTimeout(() => {
          setChats(prev =>
            prev.map(c => {
              if (c.id === activeChatId) {
                return {
                  ...c,
                  messages: (c.messages || []).map(m =>
                    m.id === newMessage.id ? { ...m, status: 'delivered' } : m
                  ),
                };
              }
              return c;
            })
          );
        }, 600);

        setTimeout(() => {
          setChats(prev =>
            prev.map(c => {
              if (c.id === activeChatId) {
                return {
                  ...c,
                  messages: (c.messages || []).map(m =>
                    m.id === newMessage.id ? { ...m, status: 'seen' } : m
                  ),
                };
              }
              return c;
            })
          );

          const targetChat = chats.find(c => c.id === activeChatId);
          if (targetChat) {
            setIsTyping(targetChat.name);
            setTimeout(() => {
              const phrases = [
                "Perfect, let's keep moving forward with that! 🌟",
                "I totally agree. Let's touch base in our next daily standup.",
                "Awesome! Let me look into that and send over my recommendations.",
                "Received! I will verify the specifications and send you the updated files.",
                "Got it. Talk to you very soon!",
              ];
              const replyText = phrases[Math.floor(Math.random() * phrases.length)];
              const newReply: Message = {
                id: `reply_${Date.now()}`,
                senderId: targetChat.id === 'chat_2' ? '3' : targetChat.id.replace('chat_', ''),
                senderName: targetChat.name.split(' ')[0],
                text: replyText,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: 'seen',
              };
              
              setChats(prevChats =>
                prevChats.map(c => {
                  if (c.id === activeChatId) {
                    return {
                      ...c,
                      unreadCount: 0,
                      messages: [...(c.messages || []), newReply],
                    };
                  }
                  return c;
                })
              );
              setIsTyping(null);
            }, 1500);
          }
        }, 1200);
      }

      return newMessage.id;
    }

    const senderName = currentUser.displayName || currentUser.email?.split('@')[0] || 'Me';
    const messageOptions = {
      ...options,
      senderName
    };
    return await MessageService.sendMessage(activeChatId, text, messageOptions);
  };

  const addReaction = async (messageId: string, emoji: string): Promise<void> => {
    if (!activeChatId) return;

    if (!currentUser || activeChatId === 'chat_5') {
      const username = currentUser ? (currentUser.email?.split('@')[0] || 'user') : 'guest_admin';
      
      const updateMsgReactions = (msg: Message) => {
        if (msg.id !== messageId) return msg;
        const currentReactions = msg.reactions || [];
        const existingReaction = currentReactions.find(r => r.emoji === emoji);
        let updatedReactions;
        
        if (existingReaction) {
          if (existingReaction.users.includes(username)) {
            updatedReactions = currentReactions
              .map(r => r.emoji === emoji ? { ...r, count: r.count - 1, users: r.users.filter(u => u !== username) } : r)
              .filter(r => r.count > 0);
          } else {
            updatedReactions = currentReactions.map(r => r.emoji === emoji ? { ...r, count: r.count + 1, users: [...r.users, username] } : r);
          }
        } else {
          updatedReactions = [...currentReactions, { emoji, count: 1, users: [username] }];
        }
        return { ...msg, reactions: updatedReactions };
      };

      if (activeChatId === 'chat_5') {
        setAiChatMessages(prev => prev.map(updateMsgReactions));
      } else {
        setChats(prevChats =>
          prevChats.map(c => c.id === activeChatId ? { ...c, messages: (c.messages || []).map(updateMsgReactions) } : c)
        );
      }
      return;
    }

    await MessageService.toggleReaction(activeChatId, messageId, emoji, currentUser.email?.split('@')[0] || 'user');
  };

  const editMessage = async (messageId: string, newText: string): Promise<void> => {
    if (!activeChatId) return;

    if (!currentUser || activeChatId === 'chat_5') {
      if (activeChatId === 'chat_5') {
        setAiChatMessages(prev => prev.map(m => m.id === messageId ? { ...m, text: newText, isEdited: true } : m));
      } else {
        setChats(prev =>
          prev.map(c => c.id === activeChatId ? {
            ...c,
            messages: (c.messages || []).map(m => m.id === messageId ? { ...m, text: newText, isEdited: true } : m)
          } : c)
        );
      }
      return;
    }

    await MessageService.editMessage(activeChatId, messageId, newText);
  };

  const deleteMessage = async (messageId: string): Promise<void> => {
    if (!activeChatId) return;

    if (!currentUser || activeChatId === 'chat_5') {
      if (activeChatId === 'chat_5') {
        setAiChatMessages(prev => prev.filter(m => m.id !== messageId));
      } else {
        setChats(prev =>
          prev.map(c => c.id === activeChatId ? {
            ...c,
            messages: (c.messages || []).filter(m => m.id !== messageId)
          } : c)
        );
      }
      return;
    }

    await MessageService.deleteMessage(activeChatId, messageId);
  };

  const deleteMessageForMe = async (messageId: string): Promise<void> => {
    if (!activeChatId) return;

    if (!currentUser || activeChatId === 'chat_5') {
      await deleteMessage(messageId);
      return;
    }

    await MessageService.deleteMessageForMe(activeChatId, messageId);
  };

  const toggleStar = async (messageId: string, currentlyStarred: boolean): Promise<void> => {
    if (!activeChatId) return;

    if (!currentUser || activeChatId === 'chat_5') {
      if (activeChatId === 'chat_5') {
        setAiChatMessages(prev => prev.map(m => m.id === messageId ? { ...m, isStarred: !currentlyStarred } : m));
      } else {
        setChats(prev =>
          prev.map(c => c.id === activeChatId ? {
            ...c,
            messages: (c.messages || []).map(m => m.id === messageId ? { ...m, isStarred: !currentlyStarred } : m)
          } : c)
        );
      }
      return;
    }

    await MessageService.toggleStar(activeChatId, messageId, currentlyStarred);
  };

  const togglePin = async (messageId: string, currentlyPinned: boolean): Promise<void> => {
    if (!activeChatId) return;

    if (!currentUser || activeChatId === 'chat_5') {
      if (activeChatId === 'chat_5') {
        setAiChatMessages(prev => prev.map(m => m.id === messageId ? { ...m, isPinned: !currentlyPinned } : m));
      } else {
        setChats(prev =>
          prev.map(c => c.id === activeChatId ? {
            ...c,
            messages: (c.messages || []).map(m => m.id === messageId ? { ...m, isPinned: !currentlyPinned } : m)
          } : c)
        );
      }
      return;
    }

    await MessageService.togglePin(activeChatId, messageId, currentlyPinned);
  };

  const toggleFavorite = (chatId: string) => {
    if (!currentUser) {
      setChats(prev =>
        prev.map(c => c.id === chatId ? { ...c, isFavorite: !c.isFavorite } : c)
      );
      return;
    }

    const convRef = doc(db, 'conversations', chatId);
    const currentlyPinned = !!enrichedChats.find(c => c.id === chatId)?.isPinned;
    updateDoc(convRef, {
      [`pinned.${currentUser.uid}`]: !currentlyPinned
    }).catch(err => console.error("Error toggling pinned/favorite status in Firestore:", err));
  };

  const createDirectConversation = async (contact: User): Promise<string> => {
    if (!currentUser) {
      const newChatId = `chat_${contact.id}`;
      const existing = chats.find(c => c.id === newChatId || c.id === `chat_${contact.id}`);
      if (existing) {
        setActiveChatId(existing.id);
        return existing.id;
      }

      const newChat: Chat = {
        id: newChatId,
        name: contact.name,
        isGroup: false,
        avatar: contact.avatar,
        unreadCount: 0,
        isFavorite: false,
        status: contact.status,
        lastSeen: contact.lastSeen,
        messages: [
          {
            id: `welcome_${Date.now()}`,
            senderId: contact.id,
            senderName: contact.name,
            text: `Hey! I just joined Bhuvi Chat. Let's connect here! 👋`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: 'seen',
          }
        ],
      };

      setChats(prev => [newChat, ...prev]);
      setActiveChatId(newChatId);
      return newChatId;
    }

    const conversationId = await ChatService.getOrCreateDirectConversation(contact);
    setActiveChatId(conversationId);
    return conversationId;
  };

  const createGroupConversation = async (name: string, members: string[]): Promise<string> => {
    if (!currentUser) {
      const newGroupId = `group_${Date.now()}`;
      const newGroup: Chat = {
        id: newGroupId,
        name: name,
        isGroup: true,
        avatar: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=150&auto=format&fit=crop&q=80',
        unreadCount: 0,
        isFavorite: false,
        membersCount: members.length + 1,
        messages: [
          {
            id: `grp_init_${Date.now()}`,
            senderId: 'me',
            senderName: 'Guest Admin',
            text: `Welcome to the "${name}" group! Let's build something epic.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: 'seen',
          }
        ],
      };

      setChats(prev => [newGroup, ...prev]);
      setActiveChatId(newGroupId);
      return newGroupId;
    }

    const conversationId = await ChatService.createGroupConversation(name, members);
    setActiveChatId(conversationId);
    return conversationId;
  };

  return (
    <ChatContext.Provider value={{
      chats: enrichedChats,
      currentChat,
      activeChatId,
      setActiveChatId,
      selectChat,
      messages: currentChatMessages,
      dbUsers,
      sendMessage,
      addReaction,
      editMessage,
      deleteMessage,
      deleteMessageForMe,
      toggleStar,
      togglePin,
      toggleFavorite,
      createDirectConversation,
      createGroupConversation,
      isTyping,
      setIsTyping,
      listeners: listenersRef.current,
      registerListener,
      clearAllListeners
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = (): ChatContextType => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
