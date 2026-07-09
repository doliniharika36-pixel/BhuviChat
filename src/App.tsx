/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MessageSquare,
  Users,
  Phone,
  Settings,
  Bell,
  User as UserIcon,
  Search,
  Plus,
  Send,
  Smile,
  Paperclip,
  Camera,
  Mic,
  MoreVertical,
  Video,
  ArrowLeft,
  ChevronRight,
  Shield,
  HelpCircle,
  Info,
  LogOut,
  Moon,
  Volume2,
  Lock,
  Eye,
  Database,
  CloudLightning,
  AlertOctagon,
  RefreshCw,
  Sparkles,
  ExternalLink,
  Edit2,
  Trash2,
  UserPlus,
  Heart,
  X,
  Check,
  Pin,
  VolumeX
} from 'lucide-react';

import { AppScreen, User, Chat, Message, CallLog, NotificationItem, UserSettings } from './types';
import { CURRENT_USER, MOCK_USERS, MOCK_CHATS, MOCK_CALL_LOGS, MOCK_NOTIFICATIONS, DEFAULT_SETTINGS } from './data';
import { Button, Card, Avatar, Badge, SearchBar, SkeletonLoader, Dropdown, Tooltip, ToastContainer, ToastInfo, Modal, Drawer } from './components/UI';
import { ChatBubble } from './components/ChatBubble';
import { WelcomeScreen } from './components/WelcomeScreen';
import { LoginScreen } from './components/LoginScreen';
import { CallsScreen } from './components/CallsScreen';
import { NotificationsScreen } from './components/NotificationsScreen';
import { EditProfileScreen } from './components/EditProfileScreen';
import { SettingsScreen } from './components/SettingsScreen';

// Services, Hooks, and Providers

import { useAuth } from './providers/AuthProvider';
import { useUser } from './providers/UserProvider';
import { useChat } from './providers/ChatProvider';
import { ChatService, UserService, MessageService } from './lib/services';

export default function App() {
  // --- REFACTOR: SINGLE SOURCE OF TRUTH CONTEXT INJECTION ---
  const { currentUser: fbUser, loading: authLoading, logout: authLogout } = useAuth();
  const { profile } = useUser();
  const { 
    chats: ctxChats, 
    messages: ctxMessages, 
    activeChatId: ctxActiveChatId, 
    selectChat, 
    dbUsers: ctxDbUsers,
    sendMessage: ctxSendMessage,
    addReaction: ctxAddReaction,
    editMessage: ctxEditMessage,
    deleteMessage: ctxDeleteMessage,
    deleteMessageForMe: ctxDeleteMessageForMe,
    toggleStar: ctxToggleStar,
    togglePin: ctxTogglePin,
    toggleFavorite: ctxToggleFavorite,
    createDirectConversation: ctxCreateDirectConversation,
    createGroupConversation: ctxCreateGroupConversation,
    isTyping: ctxIsTyping,
    setIsTyping: ctxSetIsTyping
  } = useChat();

  // --- CORE APPLICATION STATES ---
  const [screen, setScreen] = useState<AppScreen>(AppScreen.SPLASH);
  const screenRef = useRef<AppScreen>(screen);
  
  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  const [currentUser, setCurrentUser] = useState<User>(CURRENT_USER);
  const [chats, setChats] = useState<Chat[]>(MOCK_CHATS);
  const [calls, setCalls] = useState<CallLog[]>(MOCK_CALL_LOGS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(MOCK_NOTIFICATIONS);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [redirectError, setRedirectError] = useState<any>(null);
  
  // --- NAVIGATION & INTERACTIVE STATES ---
  const activeChatId = ctxActiveChatId;
  const setActiveChatId = selectChat;

  const [searchQuery, setSearchQuery] = useState('');
  const [newChatSearch, setNewChatSearch] = useState('');
  const [replyingToMessage, setReplyingToMessage] = useState<Message | null>(null);
  const [chatInputText, setChatInputText] = useState('');
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chats' | 'favorites' | 'groups' | 'ai'>('chats');
  const [isChatSearching, setIsChatSearching] = useState(false);
  const [chatSearchText, setChatSearchText] = useState('');
  const [forwardingMessage, setForwardingMessage] = useState<Message | null>(null);
  
  // --- MODALS & DRAWERS ---
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [isNewGroupModalOpen, setIsNewGroupModalOpen] = useState(false);
  const [isProfileDrawerOpen, setIsProfileDrawerOpen] = useState(false);
  
  // --- SYSTEM STATES ---
  const [toasts, setToasts] = useState<ToastInfo[]>([]);
  const [isLoadingSkeletons, setIsLoadingSkeletons] = useState(false);
  const [isOfflineError, setIsOfflineError] = useState(false);
  
  const isTyping = ctxIsTyping;
  const setIsTyping = ctxSetIsTyping;
  
  // --- REAL-TIME USERS FROM FIRESTORE ---
  const dbUsers = ctxDbUsers;

  // --- FILE ATTACHMENT REFS ---
  const chatFileInputRef = useRef<HTMLInputElement>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // --- TYPING STATUS SYNC DEBOUNCER REF ---
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // --- GROUP CREATION FORM ---
  const [groupName, setGroupName] = useState('');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  
  // --- CALL SIMULATOR STATE ---
  const [activeCall, setActiveCall] = useState<{
    userName: string;
    avatar: string;
    type: 'voice' | 'video';
    status: 'ringing' | 'connected';
  } | null>(null);
  const [callDuration, setCallDuration] = useState(0);
  const callTimerRef = useRef<NodeJS.Timeout | null>(null);

  // --- AUTO SCROLL REF ---
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // --- TOAST TRIGGER HELPER ---
  const showToast = (message: string, type: ToastInfo['type'] = 'success') => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // 1. Synchronize current user profile and handle navigation
  useEffect(() => {
    if (fbUser && profile) {
      setCurrentUser(profile);
      setIsLoadingSkeletons(false);
      
      const previousScreen = screenRef.current;
      setScreen(AppScreen.HOME);
      
      if (previousScreen === AppScreen.LOGIN) {
        showToast(`Logged in successfully as @${profile.username}`, 'success');
      } else if (previousScreen === AppScreen.SPLASH) {
        showToast(`Secure connection restored as @${profile.username}`, 'success');
      }
    } else if (!authLoading && !fbUser) {
      if (screenRef.current !== AppScreen.SPLASH && screenRef.current !== AppScreen.WELCOME && screenRef.current !== AppScreen.LOGIN) {
        setScreen(AppScreen.WELCOME);
      }
      setCurrentUser(CURRENT_USER);
    }
  }, [fbUser?.uid, profile, authLoading]);

  // 2. Synchronize active conversations from the ChatProvider
  useEffect(() => {
    setChats(ctxChats);
  }, [ctxChats]);

  // 6. Typing status synchronization handler
  useEffect(() => {
    if (!activeChatId || activeChatId === 'chat_5' || !fbUser) return;

    if (chatInputText.trim().length > 0) {
      ChatService.updateTypingStatus(activeChatId, true);
      
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        ChatService.updateTypingStatus(activeChatId, false);
      }, 2000);
    } else {
      ChatService.updateTypingStatus(activeChatId, false);
    }

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [chatInputText, activeChatId, fbUser]);

  // --- SPLASH SCREEN TRANSITION ---
  useEffect(() => {
    if (screen === AppScreen.SPLASH) {
      const timer = setTimeout(() => {
        if (redirectError) {
          setScreen(AppScreen.LOGIN);
        } else {
          setScreen(AppScreen.WELCOME);
        }
      }, 2200);
      return () => clearTimeout(timer);
    }
  }, [screen, redirectError]);

  // --- CALL LOG TIMER ---
  useEffect(() => {
    if (activeCall && activeCall.status === 'connected') {
      callTimerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
      setCallDuration(0);
    }
    return () => {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
    };
  }, [activeCall]);

  // --- AUTO SCROLL TO BOTTOM ---
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chats, isTyping, activeChatId]);

  const activeChat = chats.find((c) => c.id === activeChatId);

  // --- SIMULATED INCOMING REPLY ENGINE ---


  // --- SEND MESSAGE TRIGGER ---
  const handleSendMessage = async () => {
    if (!chatInputText.trim() || !activeChatId) return;

    const textSent = chatInputText;
    setChatInputText('');
    
    try {
      const options: any = {};
      if (replyingToMessage) {
        options.replyTo = {
          id: replyingToMessage.id,
          text: replyingToMessage.text,
          senderName: replyingToMessage.senderName
        };
      }
      setReplyingToMessage(null);

      await ctxSendMessage(textSent, options);
    } catch (err: any) {
      console.error(err);
      showToast('Could not sync message to cloud nodes.', 'error');
    }
  };

  // --- MESSAGE REACTION HANDLER ---
  const handleAddReaction = async (messageId: string, emoji: string) => {
    if (!activeChatId) return;
    try {
      await ctxAddReaction(messageId, emoji);
    } catch (err) {
      console.error("Failed to toggle reaction:", err);
    }
  };

  // --- EDIT MESSAGE HANDLER ---
  const handleEditMessage = async (messageId: string, newText: string) => {
    if (!activeChatId) return;
    try {
      await ctxEditMessage(messageId, newText);
      showToast('Message edited.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Could not edit message.', 'error');
    }
  };

  // --- DELETE FOR ME HANDLER ---
  const handleDeleteForMe = async (messageId: string) => {
    if (!activeChatId) return;
    try {
      await ctxDeleteMessageForMe(messageId);
      showToast('Message deleted for you.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Could not delete message.', 'error');
    }
  };

  // --- DELETE FOR EVERYONE HANDLER ---
  const handleDeleteForEveryone = async (messageId: string) => {
    if (!activeChatId) return;
    try {
      await ctxDeleteMessage(messageId);
      showToast('Message deleted for everyone.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Could not delete message for everyone.', 'error');
    }
  };

  // --- STAR MESSAGE HANDLER ---
  const handleStarMessage = async (messageId: string) => {
    if (!activeChatId) return;
    const currentChat = chats.find(c => c.id === activeChatId);
    const msg = currentChat?.messages.find(m => m.id === messageId);
    const currentlyStarred = !!msg?.isStarred;
    try {
      await ctxToggleStar(messageId, currentlyStarred);
      showToast(!currentlyStarred ? 'Message starred.' : 'Message unstarred.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Could not toggle star.', 'error');
    }
  };

  // --- PIN MESSAGE HANDLER ---
  const handlePinMessage = async (message: Message) => {
    if (!activeChatId) return;
    const currentlyPinned = !!message.isPinned;
    try {
      await ctxTogglePin(message.id, currentlyPinned);
      showToast(!currentlyPinned ? 'Message pinned.' : 'Message unpinned.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Could not toggle pin.', 'error');
    }
  };

  // --- FORWARD MESSAGE HANDLER ---
  const handleForwardMessage = async (targetChatId: string) => {
    if (!forwardingMessage) return;

    const textToForward = forwardingMessage.text;
    const isFirebaseUser = currentUser && currentUser.id !== 'guest_admin';

    try {
      if (!isFirebaseUser || targetChatId === 'chat_5') {
        const newMsg: Message = {
          id: `msg_${Date.now()}`,
          senderId: 'me',
          senderName: currentUser?.name || 'Me',
          text: textToForward,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: 'sent',
        };
        setChats((prev) =>
          prev.map((c) => {
            if (c.id === targetChatId) {
              return { ...c, messages: [...c.messages, newMsg] };
            }
            return c;
          })
        );
        showToast('Message forwarded successfully.', 'success');
      } else {
        await MessageService.sendMessage(targetChatId, textToForward);
        showToast('Message forwarded successfully.', 'success');
      }
    } catch (err) {
      console.error(err);
      showToast('Could not forward message.', 'error');
    } finally {
      setForwardingMessage(null);
    }
  };

  // --- START NEW CHAT CONVERSATION ---
  const handleStartNewChat = async (contact: User) => {
    setIsNewChatModalOpen(false);
    
    try {
      setIsLoadingSkeletons(true);
      await ctxCreateDirectConversation(contact);
      showToast(`Connected to secure tunnel with ${contact.name}`, 'success');
      setScreen(AppScreen.HOME);
    } catch (err) {
      console.error(err);
      showToast('Could not initialize direct conversation.', 'error');
    } finally {
      setIsLoadingSkeletons(false);
    }
  };

  // --- CREATE NEW GROUP CHAT ---
  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      showToast('Please enter a group name', 'error');
      return;
    }

    try {
      setIsLoadingSkeletons(true);
      await ctxCreateGroupConversation(groupName, selectedGroupMembers);
      setIsNewGroupModalOpen(false);
      setGroupName('');
      setSelectedGroupMembers([]);
      showToast(`Secure group chat "${groupName}" initialized`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to instantiate secure group.', 'error');
    } finally {
      setIsLoadingSkeletons(false);
    }
  };

  // --- TOGGLE FAVORITE STATUS ---
  const handleToggleFavorite = (chatId: string) => {
    try {
      ctxToggleFavorite(chatId);
      const chatObj = chats.find((c) => c.id === chatId);
      showToast(
        chatObj?.isPinned || chatObj?.isFavorite ? 'Removed from favorites' : 'Added to favorites',
        'success'
      );
    } catch (err) {
      console.error(err);
    }
  };

  // --- INITIATE SIMULATED CALL ---
  const handleTriggerCall = (userName: string, avatar: string, type: 'voice' | 'video') => {
    setActiveCall({
      userName,
      avatar,
      type,
      status: 'ringing',
    });

    // Simulate answer after 2.5 seconds
    setTimeout(() => {
      setActiveCall((prev) => (prev ? { ...prev, status: 'connected' } : null));
    }, 2500);
  };

  // --- TRIGGER RECONNECTION ---
  const handleTriggerReconnection = () => {
    setIsLoadingSkeletons(true);
    setTimeout(() => {
      setIsLoadingSkeletons(false);
      setIsOfflineError(false);
      showToast('Reconnected to Bhuvi Node', 'success');
    }, 1500);
  };

  // --- SIGN OUT TERMINAL ACCOUNT ---
  const handleLogout = async () => {
    try {
      await authLogout();
      
      // Reset all React state on logout to guarantee absolute isolation
      setScreen(AppScreen.WELCOME);
      setCurrentUser(CURRENT_USER);
      setChats(MOCK_CHATS);
      setActiveChatId('chat_1');
      setNotifications(MOCK_NOTIFICATIONS);
      setCalls(MOCK_CALL_LOGS);
      setChatInputText('');
      setReplyingToMessage(null);
      setIsEmojiPickerOpen(false);
      setActiveTab('chats');
      setIsChatSearching(false);
      setChatSearchText('');
      setGroupName('');
      setSelectedGroupMembers([]);
      setIsNewChatModalOpen(false);
      setIsNewGroupModalOpen(false);
      setIsProfileDrawerOpen(false);
      
      showToast('Securely disconnected terminal session.', 'info');
    } catch (err) {
      console.error("Sign out error:", err);
      showToast('Session disconnection failed.', 'error');
    }
  };

  // --- RENDER DYNAMIC FORMATTING FOR CALL DURATION ---
  const formatCallDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // --- FILTERS CHATS LIST ---
  const filteredChats = chats.filter((chat) => {
    const matchesSearch = chat.name.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (activeTab === 'favorites') return chat.isFavorite;
    if (activeTab === 'groups') return chat.isGroup;
    if (activeTab === 'ai') return chat.id === 'chat_5';
    return true; // standard chats list
  });

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans relative overflow-hidden flex flex-col selection:bg-primary-500/30 selection:text-primary-200">
      
      {/* Background ambient lighting effects */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-primary-500/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-accent-500/5 blur-[120px] pointer-events-none" />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* SIMULATED FULL SCREEN CALL UI OVERLAY */}
      <AnimatePresence>
        {activeCall && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-zinc-950 flex flex-col justify-between p-8 md:p-12"
          >
            {/* Background Image Blur */}
            <div
              className="absolute inset-0 bg-cover bg-center opacity-10 blur-3xl pointer-events-none"
              style={{ backgroundImage: `url(${activeCall.avatar})` }}
            />

            {/* Header */}
            <div className="flex items-center justify-between z-10">
              <Badge variant="accent" className="flex items-center gap-1.5 px-3 py-1 animate-pulse">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />
                SIMULATED {activeCall.type.toUpperCase()} CALL
              </Badge>
              <span className="text-zinc-400 text-xs font-mono tracking-wider">SECURE END-TO-END</span>
            </div>

            {/* Avatar & Call State */}
            <div className="flex flex-col items-center justify-center flex-1 py-10 z-10">
              <div className="relative">
                {activeCall.status === 'ringing' && (
                  <span className="absolute inset-[-15px] rounded-full border border-primary-500/30 animate-ping" />
                )}
                <Avatar src={activeCall.avatar} name={activeCall.userName} size="xl" />
              </div>
              <h2 className="font-display font-semibold text-2xl text-zinc-100 mt-6 tracking-tight">
                {activeCall.userName}
              </h2>
              <p className="text-zinc-400 text-sm mt-1.5 font-medium">
                {activeCall.status === 'ringing' ? 'Ringing...' : 'Connected'}
              </p>
              {activeCall.status === 'connected' && (
                <span className="text-accent-500 font-mono text-sm mt-3 animate-pulse">
                  {formatCallDuration(callDuration)}
                </span>
              )}

              {/* Video call preview container */}
              {activeCall.type === 'video' && activeCall.status === 'connected' && (
                <div className="mt-8 w-72 h-44 rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative bg-zinc-900 group">
                  <img
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80"
                    alt="Self camera preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-3 left-3 bg-zinc-950/80 px-2.5 py-1 rounded-lg text-[10px] text-zinc-300 backdrop-blur-md">
                    Self Camera (Active)
                  </span>
                </div>
              )}
            </div>

            {/* Call Controls */}
            <div className="flex items-center justify-center gap-6.5 z-10">
              <button className="h-14 w-14 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center justify-center transition-colors active:scale-95 shadow-xl">
                <Mic className="h-5 w-5" />
              </button>
              <button
                onClick={() => setActiveCall(null)}
                className="h-14 w-14 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-colors active:scale-95 shadow-xl shadow-red-500/20"
              >
                <Phone className="h-5 w-5 rotate-[135deg]" />
              </button>
              <button className="h-14 w-14 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center justify-center transition-colors active:scale-95 shadow-xl">
                <Volume2 className="h-5 w-5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DEVELOPER CHEAT PANEL SLIDEOUT (Allows viewing every single screen) */}
      <div className="bg-zinc-900 border-b border-zinc-800/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs z-40 glassmorphism-light">
        <div className="flex items-center gap-2">
          <Badge variant="primary" className="font-mono text-[9px]">DEV PLAYGROUND</Badge>
          <span className="text-zinc-300 font-medium font-display">Bhuvi Chat Screen Inspector:</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { s: AppScreen.SPLASH, label: '1. Splash' },
            { s: AppScreen.WELCOME, label: '2. Welcome' },
            { s: AppScreen.LOGIN, label: '3. Login (UI)' },
            { s: AppScreen.HOME, label: '4. Home / Chats' },
            { s: AppScreen.CHAT_DETAIL, label: '5. Chat Detail' },
            { s: AppScreen.AI_CHAT, label: '7. AI Chat' },
            { s: AppScreen.GROUPS, label: '8. Groups' },
            { s: AppScreen.CALLS, label: '9. Calls' },
            { s: AppScreen.NOTIFICATIONS, label: '10. Notifications' },
            { s: AppScreen.PROFILE, label: '11. Profile' },
            { s: AppScreen.EDIT_PROFILE, label: '12. Edit Profile' },
            { s: AppScreen.SETTINGS, label: '13. Settings' },
            { s: AppScreen.PRIVACY, label: '14. Privacy' },
            { s: AppScreen.HELP, label: '15. Help / FAQs' },
            { s: AppScreen.ABOUT, label: '16. About' }
          ].map((item) => (
            <button
              key={item.s}
              onClick={() => {
                if (item.s === AppScreen.AI_CHAT) {
                  // Preselect AI chat
                  setActiveChatId('chat_5');
                  setScreen(AppScreen.HOME);
                  setActiveTab('ai');
                } else if (item.s === AppScreen.CHAT_DETAIL) {
                  // Preselect Alice
                  setActiveChatId('chat_1');
                  setScreen(AppScreen.CHAT_DETAIL);
                } else if (item.s === AppScreen.GROUPS) {
                  setScreen(AppScreen.HOME);
                  setActiveTab('groups');
                } else {
                  setScreen(item.s);
                }
              }}
              className={`px-2 py-1 rounded-md font-mono text-[10px] transition-all ${
                screen === item.s || (item.s === AppScreen.AI_CHAT && activeTab === 'ai' && screen === AppScreen.HOME) || (item.s === AppScreen.GROUPS && activeTab === 'groups' && screen === AppScreen.HOME)
                  ? 'bg-primary-500 text-white font-semibold'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            onClick={() => {
              setChats([]);
              showToast('Simulated empty list', 'info');
            }}
            className="px-2 py-1 bg-zinc-800 hover:bg-red-500/15 text-red-400 border border-red-500/10 rounded-md font-mono text-[10px] transition-colors"
            title="Wipe chats to preview Empty States"
          >
            17. Empty State
          </button>
          <button
            onClick={() => {
              setIsLoadingSkeletons(true);
              setTimeout(() => setIsLoadingSkeletons(false), 2000);
            }}
            className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-amber-400 rounded-md font-mono text-[10px] transition-colors"
          >
            18. Simulate Skeleton
          </button>
          <button
            onClick={() => setIsOfflineError(true)}
            className="px-2 py-1 bg-zinc-800 hover:bg-red-500 text-white rounded-md font-mono text-[10px] transition-colors"
          >
            19. Error Page
          </button>
        </div>
      </div>

      {/* MAIN LAYOUT GATEWAY */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* SKELETON LOADER PREVIEW TRIGGERED FROM PLAYGROUND */}
        {isLoadingSkeletons ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 max-w-lg mx-auto space-y-6">
            <h3 className="text-lg font-display font-medium text-zinc-400">Loading Bhuvi Services...</h3>
            <div className="w-full space-y-4">
              <div className="flex items-center gap-3">
                <SkeletonLoader type="avatar" />
                <div className="flex-1">
                  <SkeletonLoader count={1} className="w-1/3 h-5 mb-2" />
                  <SkeletonLoader count={1} className="w-full h-3" />
                </div>
              </div>
              <SkeletonLoader type="rect" className="h-32" />
              <SkeletonLoader count={3} />
            </div>
          </div>
        ) : isOfflineError ? (
          /* 19. ERROR PAGES SCREEN */
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
            <div className="h-16 w-16 bg-red-500/10 text-red-500 border border-red-500/20 rounded-2xl flex items-center justify-center mb-6 shadow-xl animate-pulse">
              <AlertOctagon className="h-8 w-8" />
            </div>
            <h2 className="font-display font-semibold text-2xl text-zinc-100 tracking-tight">
              Connection Boundary Restriced
            </h2>
            <p className="text-zinc-400 text-sm mt-3 leading-relaxed">
              Bhuvi Chat lost connection to the backend node. This error occurs when sandbox network boundaries are reached or client offline status is active.
            </p>
            <div className="mt-8 flex items-center gap-3.5 w-full">
              <Button id="err-retry" variant="primary" className="flex-1" onClick={handleTriggerReconnection}>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin-reverse" />
                Attempt Reconnection
              </Button>
              <Button id="err-dismiss" variant="secondary" onClick={() => setIsOfflineError(false)}>
                Dismiss
              </Button>
            </div>
            <p className="text-[10px] text-zinc-500 mt-6 font-mono">NODE_ERROR_SOCKET_TIMEOUT (3000)</p>
          </div>
        ) : (
          /* REGULAR SCREENS STACK */
          <AnimatePresence mode="wait">
            {screen === AppScreen.SPLASH && (
              /* 1. SPLASH SCREEN */
              <motion.div
                key="splash"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center bg-zinc-950 p-6"
              >
                <div className="relative flex flex-col items-center">
                  {/* Floating Glowing Sphere */}
                  <div className="absolute h-36 w-36 bg-primary-500/30 rounded-full blur-2xl animate-pulse" />
                  <div className="h-20 w-20 bg-gradient-to-tr from-primary-500 to-indigo-600 rounded-3xl flex items-center justify-center shadow-2xl relative z-10 border border-white/10 glow-primary mb-6">
                    <MessageSquare className="h-10 w-10 text-white" />
                  </div>
                  <h1 className="font-display font-bold text-3xl tracking-tight text-white z-10">
                    BHUVI CHAT
                  </h1>
                  <p className="text-zinc-500 text-xs font-mono tracking-widest mt-2 z-10 uppercase">
                    Premium Communication
                  </p>
                  <div className="mt-12 flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="h-1.5 w-1.5 rounded-full bg-primary-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="h-1.5 w-1.5 rounded-full bg-primary-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </motion.div>
            )}

            {screen === AppScreen.WELCOME && (
              <WelcomeScreen setScreen={setScreen} showToast={showToast} />
            )}

            {screen === AppScreen.LOGIN && (
              <LoginScreen 
                currentUser={currentUser} 
                setScreen={setScreen} 
                showToast={showToast} 
                onLoginSuccess={(user) => setCurrentUser(user)} 
                externalError={redirectError}
              />
            )}

            {screen === AppScreen.HOME && (
              /* 4. HOME / CHAT LIST & VIEWPORT CONTAINER */
              <motion.div
                key="home"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex h-full overflow-hidden"
              >
                {/* LEFT NAVIGATION RAIL (Narrow icon sidebar) */}
                <div className="w-[76px] border-r border-zinc-800/60 bg-[#09090B] flex flex-col items-center py-6 justify-between flex-shrink-0 z-10">
                  {/* Top: App Brand & Navigation Items */}
                  <div className="flex flex-col items-center gap-8 w-full">
                    <div className="w-11 h-11 bg-primary-500 rounded-2xl flex items-center justify-center shadow-lg shadow-primary-500/20 hover:scale-105 active:scale-95 transition-all duration-300">
                      <span className="font-display font-bold text-lg text-white">B</span>
                    </div>
                    
                    <nav className="flex flex-col gap-3.5 w-full px-2">
                      <Tooltip content="All Messages" position="right">
                        <motion.button
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => {
                            setActiveTab('chats');
                            setScreen(AppScreen.HOME);
                          }}
                          className={`p-3 rounded-xl transition-all duration-200 flex items-center justify-center w-full relative group ${
                            activeTab === 'chats' && screen === AppScreen.HOME
                              ? 'bg-primary-500/10 text-primary-400 font-semibold'
                              : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/60'
                          }`}
                        >
                          <MessageSquare className="h-5 w-5" />
                          {activeTab === 'chats' && screen === AppScreen.HOME && (
                            <span className="absolute left-0 top-1/4 h-1/2 w-1 bg-primary-500 rounded-r-full" />
                          )}
                        </motion.button>
                      </Tooltip>

                      <Tooltip content="Favorites" position="right">
                        <motion.button
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => {
                            setActiveTab('favorites');
                            setScreen(AppScreen.HOME);
                          }}
                          className={`p-3 rounded-xl transition-all duration-200 flex items-center justify-center w-full relative group ${
                            activeTab === 'favorites' && screen === AppScreen.HOME
                              ? 'bg-primary-500/10 text-primary-400'
                              : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/60'
                          }`}
                        >
                          <Heart className="h-5 w-5" />
                          {activeTab === 'favorites' && screen === AppScreen.HOME && (
                            <span className="absolute left-0 top-1/4 h-1/2 w-1 bg-primary-500 rounded-r-full" />
                          )}
                        </motion.button>
                      </Tooltip>

                      <Tooltip content="Group Streams" position="right">
                        <motion.button
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => {
                            setActiveTab('groups');
                            setScreen(AppScreen.HOME);
                          }}
                          className={`p-3 rounded-xl transition-all duration-200 flex items-center justify-center w-full relative group ${
                            activeTab === 'groups' && screen === AppScreen.HOME
                              ? 'bg-primary-500/10 text-primary-400'
                              : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/60'
                          }`}
                        >
                          <Users className="h-5 w-5" />
                          {activeTab === 'groups' && screen === AppScreen.HOME && (
                            <span className="absolute left-0 top-1/4 h-1/2 w-1 bg-primary-500 rounded-r-full" />
                          )}
                        </motion.button>
                      </Tooltip>

                      <Tooltip content="Bhuvi AI Assistant" position="right">
                        <motion.button
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => {
                            setActiveTab('ai');
                            setActiveChatId('chat_5'); // Preselect Bhuvi AI
                            setScreen(AppScreen.HOME);
                          }}
                          className={`p-3 rounded-xl transition-all duration-200 flex items-center justify-center w-full relative group ${
                            activeTab === 'ai' && screen === AppScreen.HOME
                              ? 'bg-primary-500/10 text-primary-400'
                              : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/60'
                          }`}
                        >
                          <Sparkles className="h-5 w-5 text-amber-400" />
                          {activeTab === 'ai' && screen === AppScreen.HOME && (
                            <span className="absolute left-0 top-1/4 h-1/2 w-1 bg-primary-500 rounded-r-full" />
                          )}
                        </motion.button>
                      </Tooltip>
                      
                      <div className="h-[1px] bg-zinc-800/40 mx-2.5 my-1.5" />
                      
                      <Tooltip content="Call History" position="right">
                        <motion.button
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => setScreen(AppScreen.CALLS)}
                          className={`p-3 rounded-xl transition-all duration-200 flex items-center justify-center w-full group ${
                            screen === AppScreen.CALLS
                              ? 'bg-primary-500/10 text-primary-400'
                              : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/60'
                          }`}
                        >
                          <Phone className="h-5 w-5" />
                        </motion.button>
                      </Tooltip>

                      <Tooltip content="Terminal Security Alerts" position="right">
                        <motion.button
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => setScreen(AppScreen.NOTIFICATIONS)}
                          className={`p-3 rounded-xl transition-all duration-200 flex items-center justify-center w-full relative group ${
                            screen === AppScreen.NOTIFICATIONS
                              ? 'bg-primary-500/10 text-primary-400'
                              : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/60'
                          }`}
                        >
                          <Bell className="h-5 w-5" />
                          {notifications.some(n => !n.read) && (
                            <span className="absolute top-2.5 right-2.5 h-2 w-2 bg-red-500 rounded-full animate-pulse" />
                          )}
                        </motion.button>
                      </Tooltip>
                    </nav>
                  </div>

                  {/* Bottom: Settings Shortcut & User Profile Trigger */}
                  <div className="flex flex-col items-center gap-4.5 w-full px-2">
                    <Tooltip content="Terminal Settings" position="right">
                      <motion.button
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => setScreen(AppScreen.SETTINGS)}
                        className={`p-3 rounded-xl transition-all duration-200 flex items-center justify-center w-full group ${
                          screen === AppScreen.SETTINGS
                            ? 'bg-primary-500/10 text-primary-400'
                            : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/60'
                        }`}
                      >
                        <Settings className="h-5 w-5" />
                      </motion.button>
                    </Tooltip>
                    
                    <div className="h-[1px] bg-zinc-800/40 mx-2.5 w-1/2" />

                    <Tooltip content={`Logged in as: ${currentUser.name}`} position="right">
                      <motion.button 
                        whileHover={{ scale: 1.06 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => setIsProfileDrawerOpen(true)}
                        className="relative p-0.5 rounded-full border-2 border-primary-500/30 hover:border-primary-500 transition-all duration-300"
                      >
                        <Avatar src={currentUser.avatar} name={currentUser.name} status={currentUser.status} size="sm" />
                      </motion.button>
                    </Tooltip>
                  </div>
                </div>

                {/* SIDEBAR LIST PANEL (Deep Elegant Layout) */}
                <div className="w-[324px] border-r border-zinc-800/80 flex flex-col bg-[#0b0b0e] flex-shrink-0">
                  
                  {/* Current Section Name & Action Triggers */}
                  <div className="p-5 pb-3 flex items-center justify-between">
                    <div>
                      <h1 className="font-display font-bold text-xl tracking-tight text-zinc-100">
                        {activeTab === 'chats' && 'Messages'}
                        {activeTab === 'favorites' && 'Starred Chats'}
                        {activeTab === 'groups' && 'Group Streams'}
                        {activeTab === 'ai' && 'AI Assistant'}
                      </h1>
                      <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider mt-0.5">
                        {filteredChats.length} dynamic log{filteredChats.length !== 1 ? 's' : ''}
                      </p>
                    </div>

                    <Tooltip content="New Conversation">
                      <button
                        onClick={() => setIsNewChatModalOpen(true)}
                        className="p-2.5 bg-primary-500/10 hover:bg-primary-500/20 text-primary-400 rounded-xl transition-all duration-200 active:scale-95"
                      >
                        <Plus className="h-4.5 w-4.5" />
                      </button>
                    </Tooltip>
                  </div>

                  {/* Elegant Search Bar */}
                  <div className="px-4.5 py-2.5">
                    <SearchBar 
                      value={searchQuery} 
                      onChange={setSearchQuery} 
                      placeholder={
                        activeTab === 'groups' 
                          ? "Search groups..." 
                          : activeTab === 'favorites'
                            ? "Search starred..."
                            : "Search conversation..."
                      } 
                    />
                  </div>

                  {/* Context Header */}
                  <div className="px-5 py-1.5 flex gap-1.5 bg-zinc-900/10 border-b border-zinc-800/20 text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-mono">
                    Recent channels
                  </div>

                  {/* Chats List Area */}
                  <div className="flex-1 overflow-y-auto divide-y divide-zinc-900/40">
                    {filteredChats.length === 0 ? (
                      /* 17. EMPTY STATES - NO CHATS MATCH */
                      <div className="flex flex-col items-center justify-center p-8 text-center h-full">
                        <div className="h-12 w-12 rounded-2xl bg-zinc-900/60 border border-zinc-800/40 flex items-center justify-center mb-3 text-zinc-600">
                          <MessageSquare className="h-6 w-6" />
                        </div>
                        <h5 className="text-xs font-semibold text-zinc-300">No Channels Found</h5>
                        <p className="text-[10px] text-zinc-500 mt-1 max-w-[180px] leading-relaxed">
                          Try searching for another user or start a new conversation.
                        </p>
                      </div>
                    ) : (
                      filteredChats.map((chat) => {
                        const lastMsg = chat.messages[chat.messages.length - 1];
                        const isSelected = activeChatId === chat.id;
                        const isTypingActive = isTyping === chat.name || (chat.id === 'chat_5' && isTyping === 'Bhuvi AI');
                        
                        return (
                          <motion.div
                            key={chat.id}
                            initial={{ opacity: 0, y: 12, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 320 }}
                            whileHover={{ scale: 1.015 }}
                            whileTap={{ scale: 0.985 }}
                            onClick={() => {
                              setActiveChatId(chat.id);
                              // Mark as read
                              setChats((prev) =>
                                prev.map((c) => (c.id === chat.id ? { ...c, unreadCount: 0 } : c))
                              );
                            }}
                            className={`flex items-start gap-3.5 p-3.5 mx-2 my-1.5 rounded-xl cursor-pointer transition-all duration-300 relative group overflow-hidden ${
                              isSelected
                                ? 'bg-primary-500/10 border border-primary-500/20 shadow-lg shadow-primary-500/5'
                                : 'bg-transparent border border-transparent hover:bg-zinc-900/40 hover:border-zinc-800/40'
                            }`}
                          >
                            {/* Pinned background light highlight */}
                            {chat.isPinned && (
                              <span className="absolute top-0 right-0 w-8 h-8 bg-primary-500/5 rounded-bl-full pointer-events-none" />
                            )}

                            {/* Avatar Component with Online/Away/Busy status overlay */}
                            <div className="relative">
                              <Avatar src={chat.avatar} name={chat.name} size="md" status={chat.status as any} />
                            </div>
                            
                            {/* Card Details */}
                            <div className="min-w-0 flex-1">
                              {/* Row 1: Username & Timestamp */}
                              <div className="flex items-center justify-between gap-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <h4 className={`font-semibold text-xs truncate transition-colors duration-200 ${
                                    isSelected ? 'text-primary-400 font-bold' : 'text-zinc-200 group-hover:text-zinc-100'
                                  }`}>
                                    {chat.name}
                                  </h4>
                                  
                                  {chat.isPinned && (
                                    <Tooltip content="Pinned Chat">
                                      <Pin className="h-3 w-3 text-primary-400 rotate-45 shrink-0" />
                                    </Tooltip>
                                  )}

                                  {chat.isMuted && (
                                    <Tooltip content="Notifications Muted">
                                      <VolumeX className="h-3 w-3 text-zinc-500 shrink-0" />
                                    </Tooltip>
                                  )}
                                </div>
                                <span className="text-[9px] text-zinc-500 font-mono shrink-0 font-medium">
                                  {lastMsg ? lastMsg.timestamp : ''}
                                </span>
                              </div>
                              
                              {/* Row 2: Message/Typing Indicator & Unread Badge */}
                              <div className="mt-1 flex items-center justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  {isTypingActive ? (
                                    <div className="flex items-center gap-1.5 text-[11px] text-accent-500 font-medium font-sans">
                                      <span className="w-1 h-1 bg-accent-500 rounded-full animate-premium-typing" style={{ animationDelay: '0ms' }} />
                                      <span className="w-1 h-1 bg-accent-500 rounded-full animate-premium-typing" style={{ animationDelay: '200ms' }} />
                                      <span className="w-1 h-1 bg-accent-500 rounded-full animate-premium-typing" style={{ animationDelay: '400ms' }} />
                                      <span>typing...</span>
                                    </div>
                                  ) : (
                                    <p className="text-xs text-zinc-400 truncate leading-normal font-sans">
                                      {lastMsg ? lastMsg.text : 'No messages yet'}
                                    </p>
                                  )}
                                </div>

                                {/* Unread Badge */}
                                {chat.unreadCount > 0 && (
                                  <span className="h-4.5 min-w-[18px] px-1 bg-primary-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center shrink-0 shadow-lg shadow-primary-500/25 animate-pulse">
                                    {chat.unreadCount}
                                  </span>
                                )}
                              </div>

                              {/* Row 3: Tags / Metadata badges */}
                              <div className="flex items-center gap-1 mt-2 flex-wrap">
                                {chat.isGroup && (
                                  <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[8px] font-bold text-zinc-400 uppercase tracking-wider font-mono">
                                    Group
                                  </span>
                                )}
                                {chat.id === 'chat_5' && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-[8px] font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-0.5">
                                    <Sparkles className="h-2 w-2" /> AI Assistant
                                  </span>
                                )}
                                {chat.isFavorite && (
                                  <span className="px-1.5 py-0.5 rounded bg-pink-500/10 border border-pink-500/25 text-[8px] font-bold text-pink-400 uppercase tracking-wider font-mono flex items-center gap-0.5">
                                    ★ Starred
                                  </span>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* 5. INDIVIDUAL CHAT VIEWPORT */}
                <div className="flex-1 flex flex-col bg-zinc-900/35 relative overflow-hidden">
                  {activeChat ? (
                    <>
                      {/* Chat Header */}
                      <div className="px-5 py-3.5 border-b border-zinc-800/80 bg-zinc-950/80 flex items-center justify-between z-10 backdrop-blur-md sticky top-0">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="relative">
                            <Avatar src={activeChat.avatar} name={activeChat.name} status={activeChat.status as any} size="md" />
                            {activeChat.status === 'online' && (
                              <span className="absolute inset-0 rounded-full border border-emerald-500/25 animate-ping pointer-events-none" />
                            )}
                          </div>
                          
                          <div className="min-w-0 text-left">
                            <h3 className="font-display font-bold text-sm text-zinc-100 truncate flex items-center gap-1.5 leading-none">
                              {activeChat.name}
                              {activeChat.isGroup && (
                                <span className="text-[9px] font-mono bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-zinc-500 font-medium">
                                  {activeChat.membersCount} ACTIVE
                                </span>
                              )}
                            </h3>
                            
                            <div className="flex items-center gap-1.5 mt-1">
                              {isTyping === activeChat.name || (activeChat.id === 'chat_5' && isTyping === 'Bhuvi AI') ? (
                                <span className="text-[11px] font-medium text-emerald-400 animate-pulse flex items-center gap-1">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                                  typing...
                                </span>
                              ) : activeChat.id === 'chat_5' ? (
                                <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider font-mono flex items-center gap-1">
                                  <Sparkles className="h-3 w-3 text-amber-400 animate-pulse" /> AI AGENT SECURED
                                </span>
                              ) : activeChat.status === 'online' ? (
                                <span className="text-[11px] font-medium text-emerald-500 flex items-center gap-1">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                  Online
                                </span>
                              ) : activeChat.status === 'away' ? (
                                <span className="text-[11px] font-medium text-amber-500 flex items-center gap-1">
                                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                  Away
                                </span>
                              ) : activeChat.status === 'busy' ? (
                                <span className="text-[11px] font-medium text-rose-500 flex items-center gap-1">
                                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                                  Do Not Disturb
                                </span>
                              ) : (
                                <span className="text-[11px] text-zinc-500 font-mono">
                                  {activeChat.lastSeen || 'offline'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Action controls */}
                        <div className="flex items-center gap-1 md:gap-2">
                          <Tooltip content="Search message logs">
                            <button
                              onClick={() => {
                                setIsChatSearching(!isChatSearching);
                                if (isChatSearching) setChatSearchText('');
                              }}
                              className={`p-2 rounded-xl transition-all duration-200 active:scale-95 ${
                                isChatSearching 
                                  ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30' 
                                  : 'hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-transparent'
                              }`}
                            >
                              <Search className="h-4.5 w-4.5" />
                            </button>
                          </Tooltip>

                          <Tooltip content="Voice Call">
                            <button
                              onClick={() => handleTriggerCall(activeChat.name, activeChat.avatar, 'voice')}
                              className="p-2 rounded-xl hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-all duration-200 active:scale-95 border border-transparent"
                            >
                              <Phone className="h-4.5 w-4.5" />
                            </button>
                          </Tooltip>

                          <Tooltip content="Video Call">
                            <button
                              onClick={() => handleTriggerCall(activeChat.name, activeChat.avatar, 'video')}
                              className="p-2 rounded-xl hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-all duration-200 active:scale-95 border border-transparent"
                            >
                              <Video className="h-4.5 w-4.5" />
                            </button>
                          </Tooltip>
                          
                          <Dropdown
                            align="right"
                            trigger={
                              <button className="p-2 rounded-xl hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-all duration-200 active:scale-95">
                                <MoreVertical className="h-4.5 w-4.5" />
                              </button>
                            }
                            items={[
                              {
                                label: activeChat.isFavorite ? 'Remove Favorite' : 'Mark Favorite',
                                onClick: () => handleToggleFavorite(activeChat.id),
                                icon: <Heart className="h-3.5 w-3.5" />,
                              },
                              {
                                label: 'Clear History',
                                onClick: () => {
                                  setChats((prev) =>
                                    prev.map((c) => (c.id === activeChat.id ? { ...c, messages: [] } : c))
                                  );
                                  showToast('Cleared chat log', 'success');
                                },
                                icon: <Trash2 className="h-3.5 w-3.5 text-red-400" />,
                                danger: true,
                              }
                            ]}
                          />
                        </div>
                      </div>

                      {/* Sliding In-Thread Chat Search Panel */}
                      <AnimatePresence>
                        {isChatSearching && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="bg-zinc-950/90 border-b border-zinc-800/60 px-5 py-3 flex items-center justify-between gap-3 z-10 backdrop-blur-md"
                          >
                            <div className="relative flex-1 text-left">
                              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                              <input
                                type="text"
                                autoFocus
                                value={chatSearchText}
                                onChange={(e) => setChatSearchText(e.target.value)}
                                placeholder="Filter messages in this conversation..."
                                className="w-full bg-zinc-900/60 border border-zinc-800 focus:border-primary-500/50 rounded-xl pl-9.5 pr-4 py-2 text-xs text-zinc-200 outline-none transition-all placeholder:text-zinc-500"
                              />
                            </div>
                            <button
                              onClick={() => {
                                setIsChatSearching(false);
                                setChatSearchText('');
                              }}
                              className="text-xs font-semibold text-zinc-400 hover:text-zinc-200 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800/50 rounded-xl transition-all"
                            >
                              Cancel
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Messages Area - Styled with soft visual dots pattern */}
                      <div className="flex-1 overflow-y-auto p-5 space-y-4.5 relative">
                        {/* Elegant dot pattern background */}
                        <div className="absolute inset-0 bg-[radial-gradient(#1f1f23_1px,transparent_1px)] [background-size:16px_16px] opacity-[0.18] pointer-events-none" />

                        {(() => {
                          const messagesToRender = (isChatSearching && chatSearchText.trim()
                            ? (ctxMessages || []).filter(m => m.text.toLowerCase().includes(chatSearchText.toLowerCase()))
                            : (ctxMessages || []))
                            .filter(m => !m.deletedForUsers || !m.deletedForUsers.includes(currentUser?.id || 'me'));
                          
                          if (messagesToRender.length === 0) {
                            return (
                              <div className="h-full flex flex-col items-center justify-center p-8 text-center max-w-sm mx-auto relative z-10">
                                <div className="h-12 w-12 rounded-2xl bg-zinc-900 border border-zinc-850 flex items-center justify-center text-zinc-600 mb-4 shadow-xl">
                                  <MessageSquare className="h-5 w-5" />
                                </div>
                                <h4 className="text-sm font-semibold text-zinc-300">
                                  {isChatSearching && chatSearchText.trim() ? 'No Matching Messages' : 'No Records Yet'}
                                </h4>
                                <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">
                                  {isChatSearching && chatSearchText.trim() 
                                    ? `We couldn't find any messages containing "${chatSearchText}" in this stream.` 
                                    : 'This channel has been safely synchronized. Drop a message below to begin chatting.'}
                                </p>
                              </div>
                            );
                          }

                          return messagesToRender.map((message) => (
                            <ChatBubble
                              key={message.id}
                              message={message}
                              isMe={message.senderId === 'me'}
                              onReply={(msg) => setReplyingToMessage(msg)}
                              onReact={(msgId, emoji) => handleAddReaction(msgId, emoji)}
                              onEdit={handleEditMessage}
                              onDeleteForMe={handleDeleteForMe}
                              onDeleteForEveryone={handleDeleteForEveryone}
                              onForward={(msg) => setForwardingMessage(msg)}
                              onPin={handlePinMessage}
                              onStar={handleStarMessage}
                            />
                          ));
                        })()}

                        {/* Typing Indicator Bubble */}
                        {isTyping && (isTyping === activeChat.name || (activeChat.id === 'chat_5' && isTyping === 'Bhuvi AI')) && (
                          <div className="flex items-start gap-3.5 relative z-10 animate-premium-scale-in">
                            <Avatar src={activeChat.avatar} size="xs" />
                            <div className="bg-zinc-900 border border-zinc-800/80 py-2.5 px-4.5 rounded-2xl rounded-tl-none shadow-md">
                              <div className="flex items-center gap-1.5 py-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-zinc-500 animate-premium-typing" style={{ animationDelay: '0ms' }} />
                                <span className="h-1.5 w-1.5 rounded-full bg-zinc-500 animate-premium-typing" style={{ animationDelay: '200ms' }} />
                                <span className="h-1.5 w-1.5 rounded-full bg-zinc-500 animate-premium-typing" style={{ animationDelay: '400ms' }} />
                              </div>
                            </div>
                          </div>
                        )}
                        <div ref={messagesEndRef} />
                      </div>

                      {/* Replying Preview Banner with slide up effect */}
                      <AnimatePresence>
                        {replyingToMessage && (
                          <motion.div 
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: 20, opacity: 0 }}
                            className="mx-5 p-3 bg-zinc-900/90 border border-zinc-800/80 border-b-0 rounded-t-2xl flex items-center justify-between gap-3 shrink-0 backdrop-blur-md"
                          >
                            <div className="border-l-[3px] border-primary-500 pl-3.5 min-w-0 text-left">
                              <p className="text-[10px] font-bold text-primary-400 font-mono uppercase tracking-wider block mb-0.5">
                                Replying to {replyingToMessage.senderName}
                              </p>
                              <p className="text-xs text-zinc-300 truncate italic">"{replyingToMessage.text}"</p>
                            </div>
                            <button
                              onClick={() => setReplyingToMessage(null)}
                              className="text-zinc-500 hover:text-zinc-300 p-1.5 rounded-lg hover:bg-zinc-800/50 transition-colors"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Message Input Composer - Telegram / WhatsApp Inspired Clean glass container */}
                      <div className="p-4 bg-zinc-950/80 border-t border-zinc-800/60 flex flex-col md:flex-row items-center gap-3 z-10 backdrop-blur-md">
                        <div className="flex items-center gap-1 shrink-0 w-full md:w-auto justify-between md:justify-start">
                          <div className="flex items-center gap-1">
                            {/* File Attachment Action */}
                            <Tooltip content="Attach File Document">
                              <button
                                onClick={() => {
                                  const mockDoc: Message = {
                                    id: `file_${Date.now()}`,
                                    senderId: 'me',
                                    senderName: currentUser.name,
                                    text: '',
                                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                                    status: 'sent',
                                    mediaType: 'document',
                                    mediaName: 'specification_draft.pdf',
                                  };
                                  setChats((prev) =>
                                    prev.map((c) =>
                                      c.id === activeChatId ? { ...c, messages: [...c.messages, mockDoc] } : c
                                    )
                                  );
                                  showToast('Document attached successfully', 'success');
                                }}
                                className="p-2.5 rounded-xl hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-colors border border-transparent active:scale-95"
                              >
                                <Paperclip className="h-4.5 w-4.5" />
                              </button>
                            </Tooltip>
                            
                            {/* Camera Action */}
                            <Tooltip content="Camera Snap mock">
                              <button
                                onClick={() => {
                                  const mockImg: Message = {
                                    id: `img_${Date.now()}`,
                                    senderId: 'me',
                                    senderName: currentUser.name,
                                    text: 'Just captured this mockup sketch! Check it out.',
                                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                                    status: 'sent',
                                    mediaType: 'image',
                                    mediaUrl: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=400&auto=format&fit=crop&q=80',
                                    mediaName: 'whiteboard_sketch.png',
                                  };
                                  setChats((prev) =>
                                    prev.map((c) =>
                                      c.id === activeChatId ? { ...c, messages: [...c.messages, mockImg] } : c
                                    )
                                  );
                                  showToast('Image snapshot attached', 'success');
                                }}
                                className="p-2.5 rounded-xl hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-colors border border-transparent active:scale-95"
                              >
                                <Camera className="h-4.5 w-4.5" />
                              </button>
                            </Tooltip>

                            {/* Voice Note Action */}
                            <Tooltip content="Send voice message note">
                              <button
                                onClick={() => {
                                  const mockAud: Message = {
                                    id: `aud_${Date.now()}`,
                                    senderId: 'me',
                                    senderName: currentUser.name,
                                    text: '',
                                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                                    status: 'sent',
                                    mediaType: 'audio',
                                    mediaName: 'voice_note.m4a',
                                  };
                                  setChats((prev) =>
                                    prev.map((c) =>
                                      c.id === activeChatId ? { ...c, messages: [...c.messages, mockAud] } : c
                                    )
                                  );
                                  showToast('Voice note recorded', 'success');
                                }}
                                className="p-2.5 rounded-xl hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-colors border border-transparent active:scale-95"
                              >
                                <Mic className="h-4.5 w-4.5 text-accent-500 animate-pulse" />
                              </button>
                            </Tooltip>
                          </div>

                          {/* Smiley Emoji button inside container trigger on compact screens */}
                          <button
                            onClick={() => setIsEmojiPickerOpen(!isEmojiPickerOpen)}
                            className="p-2.5 rounded-xl hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 md:hidden transition-colors"
                          >
                            <Smile className="h-4.5 w-4.5 text-amber-400" />
                          </button>
                        </div>

                        {/* Input bar */}
                        <div className="relative flex-1 w-full">
                          <input
                            type="text"
                            value={chatInputText}
                            onChange={(e) => setChatInputText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                            placeholder={
                              activeChat.id === 'chat_5'
                                ? 'Ask Bhuvi AI helper anything...'
                                : 'Type a secure message...'
                            }
                            className="w-full bg-zinc-900 border border-zinc-800/80 focus:border-primary-500 rounded-xl pl-4 pr-11 py-3 text-xs md:text-sm text-zinc-100 placeholder-zinc-500 transition-all outline-none"
                          />
                          <button
                            onClick={() => setIsEmojiPickerOpen(!isEmojiPickerOpen)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 hidden md:block"
                          >
                            <Smile className="h-4.5 w-4.5 hover:scale-110 transition-transform text-amber-400/90" />
                          </button>

                          {/* Quick Emoji input picker popup */}
                          <AnimatePresence>
                            {isEmojiPickerOpen && (
                              <motion.div 
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 15 }}
                                className="absolute bottom-full right-0 mb-3 bg-[#121214] border border-zinc-800/95 p-3 rounded-2xl shadow-2xl flex gap-2 z-40"
                              >
                                {['😊', '🚀', '⭐', '🔥', '💻', '💡', '💯', '🎨', '🎉', '👍', '❤️'].map((emoji) => (
                                  <button
                                    key={emoji}
                                    onClick={() => {
                                      setChatInputText((prev) => prev + emoji);
                                      setIsEmojiPickerOpen(false);
                                    }}
                                    className="text-lg hover:scale-130 active:scale-95 transition-all duration-150"
                                  >
                                    {emoji}
                                  </button>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Send Action Button */}
                        <button
                          id="btn-send-message"
                          onClick={handleSendMessage}
                          disabled={!chatInputText.trim()}
                          className={`shrink-0 rounded-xl px-5 h-[44px] w-full md:w-auto font-medium text-xs flex items-center justify-center gap-2 transition-all duration-250 active:scale-95 ${
                            chatInputText.trim() 
                              ? 'bg-gradient-to-r from-primary-500 to-indigo-600 hover:from-primary-400 hover:to-indigo-500 text-white shadow-lg shadow-primary-500/10' 
                              : 'bg-zinc-900 text-zinc-600 cursor-not-allowed border border-zinc-800/60'
                          }`}
                        >
                          <Send className="h-4 w-4 shrink-0" />
                          <span className="md:hidden">Send Secure Message</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    /* 17. EMPTY STATE - NO ACTIVE CHAT SELECTED */
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto">
                      <div className="relative mb-6">
                        <div className="absolute inset-0 bg-primary-500/10 rounded-3xl blur-xl animate-pulse" />
                        <div className="relative h-16 w-16 rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-850 flex items-center justify-center text-primary-400 shadow-2xl">
                          <MessageSquare className="h-8 w-8" />
                        </div>
                      </div>
                      
                      <h3 className="font-display font-bold text-xl tracking-tight text-zinc-100">Welcome to Bhuvi Chat</h3>
                      <p className="text-xs text-zinc-400 mt-2.5 max-w-sm leading-relaxed">
                        Select a communication stream from the menu stream list on the left, or engage with your personal secure AI Companion.
                      </p>
                      
                      <div className="mt-8 flex flex-col sm:flex-row gap-3.5 w-full">
                        <button
                          onClick={() => {
                            setActiveTab('ai');
                            setActiveChatId('chat_5');
                          }}
                          className="flex-1 py-3 px-4 rounded-xl bg-primary-500 text-white font-medium text-xs hover:bg-primary-400 transition-all duration-200 flex items-center justify-center gap-1.5 shadow-lg shadow-primary-500/15"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                          Launch AI Assistant
                        </button>
                        <button
                          onClick={() => setIsNewChatModalOpen(true)}
                          className="flex-1 py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 font-medium text-xs transition-all duration-200 flex items-center justify-center gap-1.5"
                        >
                          <Plus className="h-3.5 w-3.5 text-zinc-400" />
                          New Connection
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {screen === AppScreen.CALLS && (
              <CallsScreen
                calls={calls}
                setScreen={setScreen}
                handleTriggerCall={handleTriggerCall}
              />
            )}

            {screen === AppScreen.NOTIFICATIONS && (
              <NotificationsScreen
                notifications={notifications}
                setNotifications={setNotifications}
                setScreen={setScreen}
                showToast={showToast}
              />
            )}

            {screen === AppScreen.EDIT_PROFILE && (
              <EditProfileScreen
                currentUser={currentUser}
                setCurrentUser={setCurrentUser}
                setScreen={setScreen}
                showToast={showToast}
              />
            )}

            {(screen === AppScreen.SETTINGS ||
              screen === AppScreen.PRIVACY ||
              screen === AppScreen.HELP ||
              screen === AppScreen.ABOUT) && (
              <SettingsScreen
                screen={screen}
                settings={settings}
                setSettings={setSettings}
                setScreen={setScreen}
                showToast={showToast}
              />
            )}

          </AnimatePresence>
        )}

      </div>

      {/* --- REUSABLE CONTACT SELECTION MODAL (NEW CHAT) --- */}
      <Modal
        id="modal-new-chat"
        isOpen={isNewChatModalOpen}
        onClose={() => setIsNewChatModalOpen(false)}
        title="Start Communication Stream"
      >
        <div className="space-y-4">
          <SearchBar value={newChatSearch} onChange={setNewChatSearch} placeholder="Search contacts by username..." />
          
          <div className="max-h-60 overflow-y-auto divide-y divide-zinc-800/50 pr-1">
            {(fbUser ? dbUsers : MOCK_USERS).filter((u) => {
              if (u.id === 'ai') return false;
              const searchLower = newChatSearch.toLowerCase().trim();
              if (!searchLower) return true;
              return (
                u.name.toLowerCase().includes(searchLower) ||
                u.username.toLowerCase().includes(searchLower) ||
                (u.email && u.email.toLowerCase().includes(searchLower)) ||
                u.id.toLowerCase().includes(searchLower)
              );
            }).map((contact) => (
              <div
                key={contact.id}
                onClick={() => handleStartNewChat(contact)}
                className="flex items-center justify-between py-3 cursor-pointer group hover:bg-zinc-800/30 px-2 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Avatar src={contact.avatar} name={contact.name} status={contact.status} size="sm" />
                  <div className="text-left">
                    <h5 className="font-semibold text-xs text-zinc-200 group-hover:text-primary-400 transition-colors">
                      {contact.name}
                    </h5>
                    <span className="text-[9px] text-zinc-500 font-mono">@{contact.username}</span>
                  </div>
                </div>
                <UserPlus className="h-4 w-4 text-zinc-500 group-hover:text-primary-400 transition-colors" />
              </div>
            ))}
          </div>

          <div className="flex gap-2.5 pt-2">
            <Button
              id="btn-create-group-trigger"
              variant="secondary"
              className="flex-1 text-xs"
              onClick={() => {
                setIsNewChatModalOpen(false);
                setIsNewGroupModalOpen(true);
              }}
            >
              <Users className="h-3.5 w-3.5 mr-2" />
              Create Group Conversation
            </Button>
          </div>
        </div>
      </Modal>

      {/* --- REUSABLE GROUP CREATION MODAL --- */}
      <Modal
        id="modal-new-group"
        isOpen={isNewGroupModalOpen}
        onClose={() => setIsNewGroupModalOpen(false)}
        title="Assemble Group Channel"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1.5 font-mono uppercase tracking-wider">Group Subject Name</label>
            <input
              type="text"
              required
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 outline-none focus:border-primary-500"
              placeholder="e.g. Bhuvi Developers"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1.5 font-mono uppercase tracking-wider">Select Initial Members</label>
            <div className="max-h-40 overflow-y-auto divide-y divide-zinc-800/40 pr-1 border border-zinc-800 rounded-xl p-2 bg-zinc-950/40">
              {(fbUser ? dbUsers : MOCK_USERS).filter((u) => u.id !== 'ai').map((user) => {
                const isSelected = selectedGroupMembers.includes(user.id);
                return (
                  <div
                    key={user.id}
                    onClick={() => {
                      if (isSelected) {
                        setSelectedGroupMembers((prev) => prev.filter((id) => id !== user.id));
                      } else {
                        setSelectedGroupMembers((prev) => [...prev, user.id]);
                      }
                    }}
                    className="flex items-center justify-between py-2.5 px-1.5 cursor-pointer hover:bg-zinc-850 rounded-lg transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar src={user.avatar} name={user.name} size="xs" />
                      <span className="text-xs text-zinc-300">{user.name}</span>
                    </div>
                    <div className={`h-4 w-4 rounded border flex items-center justify-center ${
                      isSelected ? 'bg-primary-500 border-primary-500 text-white' : 'border-zinc-700'
                    }`}>
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <Button id="btn-group-confirm" variant="primary" className="flex-1 py-3" onClick={handleCreateGroup}>
              Establish Channel
            </Button>
            <Button id="btn-group-cancel" variant="secondary" onClick={() => setIsNewGroupModalOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* --- FORWARD MESSAGE MODAL --- */}
      <Modal
        id="modal-forward"
        isOpen={!!forwardingMessage}
        onClose={() => setForwardingMessage(null)}
        title="Forward Message"
      >
        <div className="space-y-4">
          <p className="text-xs text-zinc-500 font-mono italic p-3 bg-zinc-950 rounded-lg border border-zinc-900 truncate">
            "{forwardingMessage?.text}"
          </p>
          <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
            {chats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => handleForwardMessage(chat.id)}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-zinc-900/60 hover:bg-zinc-800/80 border border-zinc-800/80 hover:border-zinc-700 transition-all text-left"
              >
                <div className="flex items-center gap-3">
                  <Avatar src={chat.avatar} size="xs" />
                  <span className="text-xs font-semibold text-zinc-100">{chat.name}</span>
                </div>
                <span className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider bg-zinc-950 px-2 py-0.5 rounded-md border border-zinc-900">
                  Select
                </span>
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* --- REUSABLE DRAWER (PROFILE PREVIEW) --- */}
      <Drawer
        id="drawer-profile"
        isOpen={isProfileDrawerOpen}
        onClose={() => setIsProfileDrawerOpen(false)}
        title="Admin Configuration Profile"
      >
        <div className="flex flex-col items-center text-center space-y-6">
          <Avatar src={currentUser.avatar} name={currentUser.name} status={currentUser.status} size="xl" />
          
          <div className="w-full">
            <h3 className="font-display font-bold text-xl text-zinc-100">{currentUser.name}</h3>
            <span className="text-xs text-zinc-500 font-mono mt-1 block">@{currentUser.username}</span>
          </div>

          <div className="w-full text-left p-4 rounded-xl bg-zinc-950 border border-zinc-800/80">
            <h5 className="text-[10px] font-semibold text-zinc-400 mb-1 font-mono uppercase tracking-wider">Public Biography</h5>
            <p className="text-xs text-zinc-300 leading-relaxed">{currentUser.bio}</p>
          </div>

          <div className="w-full text-left space-y-3.5 pt-2">
            <div className="flex justify-between items-center text-xs pb-2 border-b border-zinc-800/40">
              <span className="text-zinc-500">Active status:</span>
              <Badge variant="accent">🟢 Online</Badge>
            </div>
            <div className="flex justify-between items-center text-xs pb-2 border-b border-zinc-800/40">
              <span className="text-zinc-500">Secure Email:</span>
              <span className="font-mono text-zinc-300">{currentUser.email}</span>
            </div>
            {currentUser.phone && (
              <div className="flex justify-between items-center text-xs pb-2 border-b border-zinc-800/40">
                <span className="text-zinc-500">Phone Terminal:</span>
                <span className="font-mono text-zinc-300">{currentUser.phone}</span>
              </div>
            )}
          </div>

          <div className="w-full flex flex-col gap-2.5 pt-4">
            <div className="flex gap-2.5 w-full">
              <Button
                id="btn-drawer-edit"
                variant="primary"
                className="flex-1 text-xs py-2.5"
                onClick={() => {
                  setIsProfileDrawerOpen(false);
                  setScreen(AppScreen.EDIT_PROFILE);
                }}
              >
                <Edit2 className="h-3.5 w-3.5 mr-2" />
                Edit Credentials
              </Button>
              <Button
                id="btn-drawer-close"
                variant="secondary"
                className="flex-1 text-xs py-2.5"
                onClick={() => setIsProfileDrawerOpen(false)}
              >
                Close Drawer
              </Button>
            </div>
            <Button
              id="btn-drawer-signout"
              variant="secondary"
              className="w-full text-xs text-rose-400 border-rose-500/10 hover:bg-rose-500/10 hover:border-rose-500/30 py-2.5"
              onClick={() => {
                setIsProfileDrawerOpen(false);
                handleLogout();
              }}
            >
              <LogOut className="h-3.5 w-3.5 mr-2" />
              Sign Out Terminal Session
            </Button>
          </div>
        </div>
      </Drawer>

    </div>
  );
}
