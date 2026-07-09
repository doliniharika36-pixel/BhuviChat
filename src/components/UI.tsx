/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, X, Check, AlertCircle, Info } from 'lucide-react';

// --- BUTTON COMPONENT ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'danger' | 'ghost' | 'glass';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  id: string;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  id,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:pointer-events-none hover:scale-[1.02] active:scale-[0.96] hover:shadow-xl active:brightness-95';
  
  const variants = {
    primary: 'bg-primary-500 hover:bg-primary-600 text-white shadow-lg shadow-primary-500/15 hover:shadow-primary-500/25',
    secondary: 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700/50 hover:border-zinc-600',
    accent: 'bg-accent-500 hover:bg-accent-600 text-zinc-950 shadow-lg shadow-accent-500/10 font-semibold hover:shadow-accent-500/20',
    danger: 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/15 hover:shadow-red-500/25',
    ghost: 'hover:bg-zinc-800/60 text-zinc-400 hover:text-zinc-100',
    glass: 'glassmorphism hover:bg-zinc-800/80 text-zinc-200 border border-white/10'
  };

  const sizes = {
    sm: 'px-3.5 py-1.5 text-xs',
    md: 'px-4.5 py-2.5 text-sm',
    lg: 'px-6 py-3.5 text-base',
    icon: 'h-10 w-10 p-2.5 rounded-xl'
  };

  return (
    <button
      id={id}
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

// --- CARD COMPONENT ---
interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'glass' | 'solid' | 'bordered';
  onClick?: () => void;
  id?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  variant = 'glass',
  onClick,
  id
}) => {
  const baseStyles = 'rounded-2xl transition-all duration-355 ease-[cubic-bezier(0.16,1,0.3,1)]';
  const variants = {
    glass: 'glassmorphism shadow-xl hover:shadow-2xl',
    solid: 'bg-zinc-900 border border-zinc-800 shadow-md',
    bordered: 'bg-transparent border border-zinc-800/80 hover:border-zinc-700/80'
  };

  return (
    <div
      id={id}
      onClick={onClick}
      className={`${baseStyles} ${variants[variant]} ${onClick ? 'cursor-pointer hover:scale-[1.015] active:scale-[0.985] hover:border-zinc-700/60' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

// --- AVATAR COMPONENT ---
interface AvatarProps {
  src?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: 'online' | 'offline' | 'away' | 'busy';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  status,
  className = ''
}) => {
  const sizes = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-8 w-8 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-20 w-20 text-2xl font-bold'
  };

  const statusSizes = {
    xs: 'h-1.5 w-1.5 border-[1px]',
    sm: 'h-2 w-2 border-[1.5px]',
    md: 'h-3 w-3 border-[2px]',
    lg: 'h-3.5 w-3.5 border-[2px]',
    xl: 'h-5 w-5 border-[3px]'
  };

  const statusColors = {
    online: 'bg-accent-500',
    offline: 'bg-zinc-500',
    away: 'bg-amber-500',
    busy: 'bg-red-500'
  };

  const initials = name
    ? name
         .split(' ')
         .map((n) => n[0])
         .slice(0, 2)
         .join('')
         .toUpperCase()
    : 'U';

  return (
    <div className={`relative inline-block flex-shrink-0 transition-transform duration-300 hover:scale-105 active:scale-95 ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name || 'Avatar'}
          referrerPolicy="no-referrer"
          className={`${sizes[size]} rounded-full object-cover border border-white/5 shadow-md`}
        />
      ) : (
        <div className={`${sizes[size]} rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-400 flex items-center justify-center font-semibold shadow-inner`}>
          {initials}
        </div>
      )}
      {status && (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-zinc-950 ${statusColors[status]} ${statusSizes[size]} shadow-sm`}
        />
      )}
    </div>
  );
};

// --- BADGE COMPONENT ---
interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'accent' | 'zinc' | 'danger';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'primary',
  className = ''
}) => {
  const variants = {
    primary: 'bg-primary-500/15 text-primary-400 border border-primary-500/20',
    accent: 'bg-accent-500/15 text-accent-500 border border-accent-500/25',
    zinc: 'bg-zinc-800 text-zinc-300 border border-zinc-700/50',
    danger: 'bg-red-500/15 text-red-400 border border-red-500/20'
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium tracking-wide transition-all duration-300 hover:brightness-110 ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

// --- SEARCH BAR COMPONENT ---
interface SearchBarProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  className = ''
}) => {
  return (
    <div className={`relative w-full transition-transform duration-300 focus-within:scale-[1.01] ${className}`}>
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 transition-colors duration-250" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-zinc-900/50 hover:bg-zinc-900/80 focus:bg-zinc-900 border border-zinc-800/80 focus:border-primary-500/50 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 transition-all outline-none duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-350 transition-colors"
        >
          <X className="h-4 w-4 animate-premium-scale-in" />
        </button>
      )}
    </div>
  );
};

// --- SKELETON LOADER ---
interface SkeletonLoaderProps {
  type?: 'avatar' | 'line' | 'rect';
  count?: number;
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  type = 'line',
  count = 1,
  className = ''
}) => {
  const elements = Array.from({ length: count });

  const getStyle = () => {
    switch (type) {
      case 'avatar':
        return 'h-11 w-11 rounded-full skeleton-shimmer';
      case 'rect':
        return 'h-24 w-full rounded-xl skeleton-shimmer';
      default:
        return 'h-4 w-full rounded skeleton-shimmer';
    }
  };

  return (
    <div className="space-y-2.5 w-full">
      {elements.map((_, i) => (
        <div key={i} className={`${getStyle()} ${className}`} />
      ))}
    </div>
  );
};

// --- DROPDOWN COMPONENT ---
interface DropdownItem {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
  danger?: boolean;
}

interface DropdownProps {
  trigger: React.ReactNode;
  items: DropdownItem[];
  align?: 'left' | 'right';
  className?: string;
}

export const Dropdown: React.FC<DropdownProps> = ({
  trigger,
  items,
  align = 'right',
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleClose = () => setIsOpen(false);
    document.addEventListener('click', handleClose);
    return () => document.removeEventListener('click', handleClose);
  }, [isOpen]);

  return (
    <div className={`relative inline-block ${className}`}>
      <div onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }} className="cursor-pointer">
        {trigger}
      </div>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -5 }}
            transition={{ type: 'spring', damping: 20, stiffness: 350 }}
            className={`absolute z-50 mt-2 w-48 rounded-xl bg-zinc-900 border border-zinc-800/90 p-1.5 shadow-2xl ${
              align === 'right' ? 'right-0' : 'left-0'
            }`}
          >
            {items.map((item, index) => (
              <button
                key={index}
                onClick={(e) => {
                  e.stopPropagation();
                  item.onClick();
                  setIsOpen(false);
                }}
                className={`flex w-full items-center gap-3.5 px-3 py-2 text-xs font-medium rounded-lg transition-all duration-200 hover:translate-x-1 ${
                  item.danger
                    ? 'text-red-400 hover:bg-red-500/10'
                    : 'text-zinc-300 hover:bg-zinc-800 text-left'
                }`}
              >
                {item.icon && <span className="h-3.5 w-3.5 text-zinc-400 flex-shrink-0">{item.icon}</span>}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- TOOLTIP COMPONENT ---
interface TooltipProps {
  content: string;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = 'top'
}) => {
  const [visible, setVisible] = useState(false);

  const posStyles = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2'
  };

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: position === 'top' ? 4 : position === 'bottom' ? -4 : 0, x: position === 'left' ? 4 : position === 'right' ? -4 : 0 }}
            animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute z-50 pointer-events-none bg-zinc-950 border border-zinc-800 text-zinc-200 text-[10px] font-medium tracking-wide py-1 px-2.5 rounded-lg whitespace-nowrap shadow-xl ${posStyles[position]}`}
          >
            {content}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- TOAST NOTIFICATION COMPONENT ---
export interface ToastInfo {
  id: string;
  message: string;
  type?: 'success' | 'error' | 'info';
}

interface ToastContainerProps {
  toasts: ToastInfo[];
  onRemove: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onRemove }) => {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3.5 max-w-sm w-full">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92, y: -10, transition: { duration: 0.2, ease: [0.7, 0, 0.84, 0] } }}
            transition={{ type: 'spring', damping: 22, stiffness: 280 }}
            className="flex items-center gap-3.5 p-4 rounded-xl bg-zinc-900/95 border border-zinc-800/90 shadow-2xl w-full text-zinc-100 backdrop-blur-md glow-primary"
          >
            {toast.type === 'success' && <Check className="h-5 w-5 text-accent-500 shrink-0 animate-premium-bounce-in" />}
            {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-red-500 shrink-0 animate-premium-bounce-in" />}
            {toast.type === 'info' && <Info className="h-5 w-5 text-primary-500 shrink-0 animate-premium-bounce-in" />}
            <span className="text-xs font-medium flex-1 text-left">{toast.message}</span>
            <button
              onClick={() => onRemove(toast.id)}
              className="text-zinc-500 hover:text-zinc-300 p-1 rounded-lg hover:bg-zinc-800/50 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

// --- MODAL / DIALOG COMPONENT ---
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  id: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  id
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/80 backdrop-blur-sm"
          />
          <motion.div
            id={id}
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 24 }}
            transition={{ type: 'spring', damping: 25, stiffness: 240 }}
            className="relative w-full max-w-md bg-zinc-900 border border-zinc-800/80 rounded-2xl p-6 shadow-2xl overflow-hidden z-10"
          >
            <div className="flex items-center justify-between mb-4.5">
              {title && <h3 className="font-display font-medium text-lg text-zinc-100">{title}</h3>}
              <button
                onClick={onClose}
                className="text-zinc-500 hover:text-zinc-300 p-1 rounded-lg hover:bg-zinc-800/50 transition-all active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

// --- DIALOG COMPONENT (Modal variant) ---
export const Dialog = Modal;

// --- DRAWER COMPONENT ---
interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  position?: 'right' | 'left';
  id: string;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  children,
  position = 'right',
  id
}) => {
  const isRight = position === 'right';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/70 backdrop-blur-xs"
          />
          <div className={`fixed inset-y-0 ${isRight ? 'right-0' : 'left-0'} flex max-w-full`}>
            <motion.div
              id={id}
              initial={{ x: isRight ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRight ? '100%' : '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              className="w-screen max-w-sm bg-zinc-900 border-l border-zinc-800/80 shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between p-5 border-b border-zinc-800/50">
                {title && <h3 className="font-display font-medium text-lg text-zinc-100">{title}</h3>}
                <button
                  onClick={onClose}
                  className="text-zinc-400 hover:text-zinc-100 p-1.5 rounded-lg hover:bg-zinc-800/60 transition-all active:scale-95"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                {children}
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
