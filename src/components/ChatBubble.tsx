/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Check, 
  CheckCheck, 
  Smile, 
  CornerUpLeft, 
  FileText, 
  Image as ImageIcon, 
  Play, 
  Pause,
  Download,
  Flame,
  ThumbsUp,
  Heart,
  Sparkles,
  MoreVertical,
  Trash2,
  Edit3,
  Copy,
  Forward,
  Pin,
  Star
} from 'lucide-react';
import { Message, MessageReaction } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface ChatBubbleProps {
  message: Message;
  isMe: boolean;
  onReply: (msg: Message) => void;
  onReact: (msgId: string, emoji: string) => void;
  onEdit?: (msgId: string, newText: string) => void;
  onDeleteForMe?: (msgId: string) => void;
  onDeleteForEveryone?: (msgId: string) => void;
  onForward?: (msg: Message) => void;
  onPin?: (msg: Message) => void;
  onStar?: (msgId: string) => void;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  isMe,
  onReply,
  onReact,
  onEdit,
  onDeleteForMe,
  onDeleteForEveryone,
  onForward,
  onPin,
  onStar
}) => {
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.text || '');
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(30);

  const emojis = ['👍', '❤️', '😂', '😮', '😢', '🔥', '🎉'];

  const getStatusIcon = () => {
    switch (message.status) {
      case 'sent':
        return <Check className="h-3 w-3 text-zinc-500" />;
      case 'delivered':
        return <CheckCheck className="h-3 w-3 text-zinc-500" />;
      case 'seen':
        return <CheckCheck className="h-3 w-3 text-emerald-400" />;
      default:
        return null;
    }
  };

  const handleAudioToggle = () => {
    setIsAudioPlaying(!isAudioPlaying);
    if (!isAudioPlaying) {
      const interval = setInterval(() => {
        setAudioProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsAudioPlaying(false);
            return 0;
          }
          return prev + 5;
        });
      }, 400);
    }
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(message.text || '');
    setShowDropdown(false);
    // Visual feedback is handled via parent trigger or simple toast simulation
  };

  const handleSaveEdit = () => {
    if (editText.trim() && onEdit) {
      onEdit(message.id, editText);
      setIsEditing(false);
    }
  };

  // Generate mock audio wave bars
  const waveBars = [
    12, 24, 18, 32, 40, 28, 14, 20, 36, 44, 
    26, 18, 30, 38, 22, 12, 24, 32, 16, 28,
    42, 20, 14, 30, 36, 18, 24, 40, 12, 18
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', damping: 25, stiffness: 320 }}
      className={`flex flex-col mb-4 max-w-full ${isMe ? 'items-end' : 'items-start'}`}
    >
      {/* Sender name for group chats */}
      {!isMe && (
        <span className="text-[10px] font-bold text-zinc-500 mb-1 ml-1.5 font-mono uppercase tracking-wider">
          {message.senderName}
        </span>
      )}

      {/* Bubble Wrapper */}
      <div className="relative group max-w-[85%] md:max-w-[70%] select-none">
        
        {/* Reply To Preview Banner within bubble */}
        {message.replyToText && (
          <div className={`text-xs p-2.5 pb-3 -mb-2 rounded-t-2xl bg-zinc-950/40 border-t border-x border-zinc-800/50 flex flex-col gap-0.5 text-left border-l-2 ${
            isMe ? 'border-l-primary-500' : 'border-l-indigo-500'
          }`}>
            <span className={`font-bold text-[10px] font-mono uppercase tracking-wider ${
              isMe ? 'text-primary-400' : 'text-indigo-400'
            }`}>
              {message.replyToSenderName || 'User'}
            </span>
            <p className="line-clamp-1 text-zinc-400 text-[11px] leading-relaxed italic">
              "{message.replyToText}"
            </p>
          </div>
        )}

        {/* Bubble main box */}
        <div
          className={`relative px-4 py-3 shadow-lg transition-all duration-300 ${
            isMe
              ? `${message.replyToText ? 'rounded-b-2xl rounded-tl-2xl' : 'rounded-2xl rounded-tr-xs'} bg-gradient-to-br from-primary-600/95 to-indigo-600/95 hover:from-primary-600 hover:to-indigo-600 text-white border border-primary-500/10 shadow-primary-950/10`
              : `${message.replyToText ? 'rounded-b-2xl rounded-tr-2xl' : 'rounded-2xl rounded-tl-xs'} bg-zinc-900 border border-zinc-800/80 hover:bg-zinc-850/90 text-zinc-100 shadow-black/10`
          }`}
        >
          {/* Status Badges Header inside bubble if pinned/starred */}
          <div className="absolute top-2 right-2 flex items-center gap-1">
            {message.isPinned && (
              <Pin className="h-3 w-3 text-amber-400 fill-current rotate-45 shrink-0" />
            )}
            {message.isStarred && (
              <Star className="h-3 w-3 text-yellow-400 fill-current shrink-0" />
            )}
          </div>

          {/* MEDIA ATTACHMENTS */}
          
          {/* Image media */}
          {message.mediaType === 'image' && message.mediaUrl && (
            <div className="mb-2.5 rounded-xl overflow-hidden border border-black/20 bg-zinc-950 relative group/media">
              <img
                src={message.mediaUrl}
                alt={message.mediaName || 'Media'}
                referrerPolicy="no-referrer"
                className="w-full max-h-64 object-cover cursor-zoom-in group-hover/media:scale-[1.03] transition-all duration-300"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/media:opacity-100 transition-all duration-200 flex items-center justify-center gap-2">
                <button className="p-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-all">
                  <Download className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Document attachment */}
          {message.mediaType === 'document' && (
            <div className="flex items-center gap-3.5 p-3 mb-2.5 rounded-xl bg-black/30 text-xs border border-zinc-800/80 hover:border-zinc-700/80 transition-all">
              <div className="h-10 w-10 rounded-lg bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-primary-400 shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1 text-left">
                <p className="font-semibold text-zinc-100 truncate text-[12px]">{message.mediaName}</p>
                <p className="text-[10px] text-zinc-500 font-mono mt-0.5">SPEC_DRAFT • PDF • 1.4 MB</p>
              </div>
              <button className="h-8 w-8 rounded-full hover:bg-zinc-800/80 text-zinc-400 hover:text-white flex items-center justify-center transition-colors">
                <Download className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Audio voice note player */}
          {message.mediaType === 'audio' && (
            <div className="flex items-center gap-3.5 p-3 mb-2 rounded-xl bg-black/30 border border-zinc-800/80 text-xs min-w-[240px] md:min-w-[270px]">
              {/* Play/Pause Button */}
              <button 
                onClick={handleAudioToggle}
                className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-all duration-200 shadow-md ${
                  isMe 
                    ? 'bg-white text-zinc-950 hover:bg-zinc-100' 
                    : 'bg-primary-500 text-white hover:bg-primary-400'
                }`}
              >
                {isAudioPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current ml-0.5" />
                )}
              </button>

              {/* simulated track soundwave bars */}
              <div className="flex-1 flex flex-col justify-center min-w-0">
                <div className="flex items-end gap-[2px] h-6 w-full overflow-hidden mb-1 justify-between">
                  {waveBars.map((barHeight, index) => {
                    // Highlight bar based on fake seek progress
                    const isPassed = (index / waveBars.length) * 100 <= audioProgress;
                    return (
                      <span 
                        key={index} 
                        className={`rounded-full flex-1 transition-all ${
                          isPassed 
                            ? isMe ? 'bg-zinc-200' : 'bg-primary-400' 
                            : 'bg-zinc-800'
                        }`}
                        style={{ height: `${barHeight}%` }}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>{isAudioPlaying ? `0:${Math.floor((audioProgress/100) * 14).toString().padStart(2, '0')}` : '0:00'}</span>
                  <span className="flex items-center gap-0.5">0:14 • Secure Link</span>
                </div>
              </div>
            </div>
          )}

          {/* Text main content or inline editor */}
          {isEditing ? (
            <div className="flex flex-col gap-2 min-w-[200px]">
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-lg p-2 text-xs focus:outline-none focus:border-primary-500 resize-none h-16"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-750 text-[10px] text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-2 py-1 rounded bg-primary-500 hover:bg-primary-400 text-[10px] text-white font-bold transition-colors"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            message.text && (
              <p className="text-xs md:text-sm leading-relaxed whitespace-pre-line tracking-wide text-left break-words">
                {message.text}
              </p>
            )
          )}

          {/* Timestamp footer with tick markers and edited state */}
          <div className={`flex items-center justify-end gap-1.5 mt-2 text-[9px] font-medium font-mono ${
            isMe ? 'text-zinc-300/85' : 'text-zinc-500'
          }`}>
            {message.isEdited && <span className="opacity-70 italic">(edited)</span>}
            <span>{message.timestamp}</span>
            {isMe && <span className="shrink-0">{getStatusIcon()}</span>}
          </div>

        </div>

        {/* Hover Controls panel - WhatsApp/Discord style floating bubble */}
        <div
          className={`absolute top-1/2 -translate-y-1/2 flex items-center gap-1 bg-[#121214] border border-zinc-800/80 shadow-2xl rounded-xl p-1 opacity-0 group-hover:opacity-100 transition-all duration-200 z-20 scale-95 group-hover:scale-100 ${
            isMe ? 'right-full mr-3.5 flex-row-reverse' : 'left-full ml-3.5'
          }`}
        >
          <Tooltip content="Quick Reply">
            <button
              onClick={() => onReply(message)}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/60 transition-colors"
            >
              <CornerUpLeft className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
          
          <button
            onClick={() => setShowReactionPicker(!showReactionPicker)}
            className={`p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/60 transition-colors relative ${
              showReactionPicker ? 'bg-zinc-800 text-zinc-200' : ''
            }`}
          >
            <Smile className="h-3.5 w-3.5" />
          </button>

          {/* More options dropdown trigger */}
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className={`p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/60 transition-colors relative ${
              showDropdown ? 'bg-zinc-800 text-zinc-200' : ''
            }`}
          >
            <MoreVertical className="h-3.5 w-3.5" />
          </button>

          {/* Quick React bubble bar popup */}
          <AnimatePresence>
            {showReactionPicker && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 5 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 5 }}
                className={`absolute bottom-full mb-2 bg-[#121214] border border-zinc-800/90 p-1.5 rounded-2xl shadow-2xl flex items-center gap-1.5 z-50 ${
                  isMe ? 'right-0' : 'left-0'
                }`}
              >
                {emojis.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => {
                      onReact(message.id, emoji);
                      setShowReactionPicker(false);
                    }}
                    className="p-1 text-base hover:scale-130 active:scale-90 transition-all duration-150"
                  >
                    {emoji}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Expanded dropdown list for copy, forward, edit, star, pin, and delete */}
          <AnimatePresence>
            {showDropdown && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -5 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -5 }}
                className={`absolute top-full mt-2 bg-zinc-950 border border-zinc-800/90 py-1 rounded-xl shadow-2xl flex flex-col min-w-[150px] z-50 overflow-hidden ${
                  isMe ? 'right-0 text-right' : 'left-0 text-left'
                }`}
              >
                <button
                  onClick={handleCopyText}
                  className="flex items-center gap-2 px-3 py-2 text-zinc-400 hover:text-white hover:bg-zinc-900 text-left text-xs transition-colors"
                >
                  <Copy className="h-3.5 w-3.5 text-zinc-500" />
                  <span>Copy Text</span>
                </button>

                {onForward && (
                  <button
                    onClick={() => {
                      onForward(message);
                      setShowDropdown(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-zinc-400 hover:text-white hover:bg-zinc-900 text-left text-xs transition-colors"
                  >
                    <Forward className="h-3.5 w-3.5 text-zinc-500" />
                    <span>Forward</span>
                  </button>
                )}

                {onStar && (
                  <button
                    onClick={() => {
                      onStar(message.id);
                      setShowDropdown(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-zinc-400 hover:text-white hover:bg-zinc-900 text-left text-xs transition-colors"
                  >
                    <Star className={`h-3.5 w-3.5 ${message.isStarred ? 'text-yellow-400 fill-current' : 'text-zinc-500'}`} />
                    <span>{message.isStarred ? 'Unstar' : 'Star'}</span>
                  </button>
                )}

                {onPin && (
                  <button
                    onClick={() => {
                      onPin(message);
                      setShowDropdown(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-zinc-400 hover:text-white hover:bg-zinc-900 text-left text-xs transition-colors"
                  >
                    <Pin className={`h-3.5 w-3.5 rotate-45 ${message.isPinned ? 'text-amber-400 fill-current' : 'text-zinc-500'}`} />
                    <span>{message.isPinned ? 'Unpin' : 'Pin'}</span>
                  </button>
                )}

                {isMe && onEdit && message.text && (
                  <button
                    onClick={() => {
                      setIsEditing(true);
                      setShowDropdown(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-zinc-400 hover:text-white hover:bg-zinc-900 text-left text-xs transition-colors"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-zinc-500" />
                    <span>Edit</span>
                  </button>
                )}

                {onDeleteForMe && (
                  <button
                    onClick={() => {
                      onDeleteForMe(message.id);
                      setShowDropdown(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-zinc-400 hover:text-red-400 hover:bg-zinc-900 text-left text-xs transition-colors border-t border-zinc-900/60"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-zinc-500" />
                    <span>Delete for Me</span>
                  </button>
                )}

                {isMe && onDeleteForEveryone && (
                  <button
                    onClick={() => {
                      onDeleteForEveryone(message.id);
                      setShowDropdown(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-red-500 hover:text-red-400 hover:bg-zinc-900 text-left text-xs transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    <span>Delete for Everyone</span>
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* Render selected reactions capsule layout */}
      {message.reactions && message.reactions.length > 0 && (
        <div className={`flex flex-wrap gap-1 mt-1.5 shrink-0 ${
          isMe ? 'justify-end pr-1.5' : 'justify-start pl-1.5'
        }`}>
          {message.reactions.map((react, i) => (
            <button
              key={i}
              onClick={() => onReact(message.id, react.emoji)}
              className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-zinc-900/95 border border-zinc-800 text-[10px] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850 transition-all duration-200 shadow-sm"
              title={`Reacted by: ${react.users.join(', ')}`}
            >
              <span>{react.emoji}</span>
              {react.count > 1 && <span className="font-mono font-bold text-[9px] text-zinc-500">{react.count}</span>}
            </button>
          ))}
        </div>
      )}

    </motion.div>
  );
};

// Internal Tiny Tooltip Helper to prevent build failure if Tooltip component is not loaded
const Tooltip: React.FC<{ content: string; children: React.ReactNode }> = ({ content, children }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div 
      className="relative flex items-center justify-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span className="absolute bottom-full mb-2 bg-zinc-950 border border-zinc-800 text-zinc-300 px-2 py-1 rounded text-[9px] whitespace-nowrap z-50 shadow-2xl font-mono tracking-wider">
          {content}
        </span>
      )}
    </div>
  );
};
