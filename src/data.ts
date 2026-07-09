/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User, Chat, CallLog, NotificationItem, UserSettings } from './types';

export const CURRENT_USER: User = {
  id: 'me',
  name: 'Bhuvi Admin',
  username: 'bhuvi_admin',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  status: 'online',
  bio: 'Building Bhuvi Chat with premium design and smooth interactions. 💻✨',
  email: 'doliniharika36@gmail.com',
  phone: '+1 (555) 019-2834',
};

export const MOCK_USERS: User[] = [
  {
    id: '1',
    name: 'Alice Johnson',
    username: 'alice_j',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    status: 'online',
    bio: 'Product Designer | Minimalist | Coffee Lover ☕',
    email: 'alice@bhuvi.chat',
  },
  {
    id: '2',
    name: 'Bob Smith',
    username: 'bob_s',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    status: 'offline',
    lastSeen: '10m ago',
    bio: 'Software engineer who loves solving complex problems. ⚡',
    email: 'bob@bhuvi.chat',
  },
  {
    id: '3',
    name: 'Charlie Brown',
    username: 'charlie_b',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    status: 'away',
    bio: 'On a hike. Back in a couple of hours! 🏔️',
    email: 'charlie@bhuvi.chat',
  },
  {
    id: '4',
    name: 'Eva Martinez',
    username: 'eva_m',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80',
    status: 'online',
    bio: 'Creative director and illustration artist. 🎨🎨',
    email: 'eva@bhuvi.chat',
  },
  {
    id: '5',
    name: 'Daniel Kim',
    username: 'daniel_k',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    status: 'busy',
    bio: 'In meetings all day. Please text instead of call.',
    email: 'daniel@bhuvi.chat',
  },
  {
    id: 'ai',
    name: 'Bhuvi AI',
    username: 'bhuvi_ai',
    avatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
    status: 'online',
    bio: 'Your personal AI assistant powered by advanced LLMs.',
    email: 'ai@bhuvi.chat',
  }
];

export const MOCK_CHATS: Chat[] = [
  {
    id: 'chat_1',
    name: 'Alice Johnson',
    isGroup: false,
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    unreadCount: 2,
    isFavorite: true,
    isPinned: true,
    isMuted: false,
    status: 'online',
    messages: [
      {
        id: 'm1',
        senderId: '1',
        senderName: 'Alice Johnson',
        text: 'Hey there! Did you get a chance to look at the new wireframes for Bhuvi Chat?',
        timestamp: '10:30 AM',
        status: 'seen',
      },
      {
        id: 'm2',
        senderId: 'me',
        senderName: 'Bhuvi Admin',
        text: 'Yes! They look incredibly sleek. I love the dark glassmorphic design!',
        timestamp: '10:32 AM',
        status: 'seen',
      },
      {
        id: 'm3',
        senderId: '1',
        senderName: 'Alice Johnson',
        text: 'Awesome! I also prepared some cool high-resolution mockups.',
        timestamp: '10:34 AM',
        status: 'seen',
        mediaType: 'image',
        mediaUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=80',
        mediaName: 'bhuvi_preview.png',
      },
      {
        id: 'm4',
        senderId: '1',
        senderName: 'Alice Johnson',
        text: 'Can we schedule a quick call to go over the final specs this afternoon?',
        timestamp: '10:35 AM',
        status: 'delivered',
        reactions: [
          { emoji: '👍', count: 1, users: ['bhuvi_admin'] }
        ]
      },
      {
        id: 'm5',
        senderId: '1',
        senderName: 'Alice Johnson',
        text: 'I can also send over the PDF specification document if that is easier.',
        timestamp: '10:36 AM',
        status: 'delivered',
      }
    ],
  },
  {
    id: 'chat_2',
    name: 'Design Pioneers',
    isGroup: true,
    avatar: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=150&auto=format&fit=crop&q=80',
    unreadCount: 0,
    isFavorite: true,
    isPinned: false,
    isMuted: true,
    membersCount: 8,
    messages: [
      {
        id: 'm10',
        senderId: '3',
        senderName: 'Charlie Brown',
        text: 'Hey everyone, check out this amazing layout I found!',
        timestamp: 'Yesterday',
        status: 'seen',
      },
      {
        id: 'm11',
        senderId: '4',
        senderName: 'Eva Martinez',
        text: 'Wow Charlie, the grid system there is perfect. Very clean.',
        timestamp: 'Yesterday',
        status: 'seen',
        reactions: [
          { emoji: '🔥', count: 2, users: ['charlie_b', 'alice_j'] }
        ]
      },
      {
        id: 'm12',
        senderId: 'me',
        senderName: 'Bhuvi Admin',
        text: 'Let\'s adapt a similar grid for our user settings dashboard. It will look amazing.',
        timestamp: 'Yesterday',
        status: 'seen',
        replyToId: 'm11',
        replyToText: 'Wow Charlie, the grid system there is perfect. Very clean.',
        replyToSenderName: 'Eva Martinez'
      }
    ]
  },
  {
    id: 'chat_3',
    name: 'Bob Smith',
    isGroup: false,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    unreadCount: 0,
    isFavorite: false,
    isPinned: false,
    isMuted: true,
    status: 'offline',
    lastSeen: '10m ago',
    messages: [
      {
        id: 'm20',
        senderId: 'me',
        senderName: 'Bhuvi Admin',
        text: 'Hey Bob, did we fix that memory leak in the WebSocket connector?',
        timestamp: 'Monday',
        status: 'seen',
      },
      {
        id: 'm21',
        senderId: '2',
        senderName: 'Bob Smith',
        text: 'Yes, just pushed the fix to master. The cleanup hook is now being correctly triggered on component unmount.',
        timestamp: 'Monday',
        status: 'seen',
        reactions: [
          { emoji: '🎉', count: 1, users: ['bhuvi_admin'] }
        ]
      },
      {
        id: 'm22',
        senderId: '2',
        senderName: 'Bob Smith',
        text: 'Here is the benchmark sheet comparing the active connections before and after.',
        timestamp: 'Monday',
        status: 'seen',
        mediaType: 'document',
        mediaName: 'socket_performance_report.xlsx',
      }
    ]
  },
  {
    id: 'chat_4',
    name: 'Eva Martinez',
    isGroup: false,
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80',
    unreadCount: 0,
    isFavorite: false,
    isPinned: false,
    isMuted: false,
    status: 'online',
    messages: [
      {
        id: 'm30',
        senderId: '4',
        senderName: 'Eva Martinez',
        text: 'Hi there! Just wanted to share the latest illustrations for the onboarding pages.',
        timestamp: 'Monday',
        status: 'seen',
      },
      {
        id: 'm31',
        senderId: 'me',
        senderName: 'Bhuvi Admin',
        text: 'Awesome, can\'t wait to integrate them in the React codebase.',
        timestamp: 'Monday',
        status: 'seen',
      }
    ]
  },
  {
    id: 'chat_5',
    name: 'Bhuvi AI',
    isGroup: false,
    avatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
    unreadCount: 0,
    isFavorite: true,
    isPinned: true,
    isMuted: false,
    status: 'online',
    messages: [
      {
        id: 'ai1',
        senderId: 'ai',
        senderName: 'Bhuvi AI',
        text: 'Hello! I am Bhuvi AI, your intelligent coding and design assistant. Ask me anything about layout structures, tailwind styles, or database design!',
        timestamp: '2 hours ago',
        status: 'seen',
      },
      {
        id: 'ai2',
        senderId: 'me',
        senderName: 'Bhuvi Admin',
        text: 'How can I create a beautiful backdrop blur card in Tailwind CSS?',
        timestamp: '2 hours ago',
        status: 'seen',
      },
      {
        id: 'ai3',
        senderId: 'ai',
        senderName: 'Bhuvi AI',
        text: 'To create a premium backdrop blur card (glassmorphism), you can combine several Tailwind utility classes:\n\n```html\n<div class="bg-zinc-900/75 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-xl">\n  <h3 class="text-white font-medium">Bhuvi Card</h3>\n  <p class="text-zinc-400 text-sm mt-1">Stunning glass effect.</p>\n</div>\n```\n\nThis uses a semi-transparent dark background, blur filters, and a subtle light border to catch highlight glows.',
        timestamp: '2 hours ago',
        status: 'seen',
      }
    ]
  }
];

export const MOCK_CALL_LOGS: CallLog[] = [
  {
    id: 'call_1',
    userName: 'Alice Johnson',
    userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    type: 'video',
    direction: 'incoming',
    timestamp: 'Today, 11:15 AM',
    duration: '14m 23s',
  },
  {
    id: 'call_2',
    userName: 'Bob Smith',
    userAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    type: 'voice',
    direction: 'outgoing',
    timestamp: 'Today, 9:30 AM',
    duration: '4m 12s',
  },
  {
    id: 'call_3',
    userName: 'Eva Martinez',
    userAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80',
    type: 'video',
    direction: 'missed',
    timestamp: 'Yesterday, 6:45 PM',
  },
  {
    id: 'call_4',
    userName: 'Daniel Kim',
    userAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    type: 'voice',
    direction: 'incoming',
    timestamp: 'June 30, 2:10 PM',
    duration: '22m 05s',
  }
];

export const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n_1',
    title: 'New Sign-in Detected',
    description: 'Your Bhuvi Chat account was signed in on Chrome / macOS from IP 192.168.1.45.',
    timestamp: '5m ago',
    read: false,
    type: 'security',
  },
  {
    id: 'n_2',
    title: 'Missed Call',
    description: 'You missed a video call from Eva Martinez.',
    timestamp: 'Yesterday',
    read: true,
    type: 'call',
  },
  {
    id: 'n_3',
    title: 'Group Invitation Accepted',
    description: 'Daniel Kim accepted your invitation to join "Bhuvi Hackers".',
    timestamp: '3 days ago',
    read: true,
    type: 'group',
  },
  {
    id: 'n_4',
    title: 'System Maintenance',
    description: 'Bhuvi systems will undergo a brief scheduled upgrade on Sunday at 2:00 AM UTC.',
    timestamp: '4 days ago',
    read: true,
    type: 'system',
  }
];

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  language: 'English',
  notificationSound: true,
  showOfflineNotifications: false,
  privacyLastSeen: 'everyone',
  privacyProfilePhoto: 'contacts',
  privacyReadReceipts: true,
  storageAutoDownloadMedia: true,
  storageAutoDownloadDocs: false,
};
