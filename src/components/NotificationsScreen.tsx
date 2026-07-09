/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Bell, ArrowLeft, X } from 'lucide-react';
import { AppScreen, NotificationItem } from '../types';
import { Button, Card, Badge } from './UI';

interface NotificationsScreenProps {
  notifications: NotificationItem[];
  setNotifications: React.Dispatch<React.SetStateAction<NotificationItem[]>>;
  setScreen: (screen: AppScreen) => void;
  showToast: (message: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({
  notifications,
  setNotifications,
  setScreen,
  showToast,
}) => {
  return (
    <motion.div
      key="notifications"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ type: 'spring', damping: 25, stiffness: 220 }}
      className="flex-1 p-6 md:p-10 max-w-2xl mx-auto w-full flex flex-col"
      role="region"
      aria-labelledby="notif-title"
    >
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 id="notif-title" className="font-display font-bold text-2xl tracking-tight text-zinc-100 flex items-center gap-2">
            <Bell className="h-6 w-6 text-primary-500" aria-hidden="true" />
            Terminal Security & Notifications
          </h2>
          <p className="text-zinc-400 text-xs mt-1.5">Recent system events, security alerts, and logins</p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button id="btn-clear-notif" variant="ghost" size="sm" onClick={() => {
            setNotifications([]);
            showToast('Cleared all notifications', 'success');
          }}>
            Wipe All
          </Button>
          <Button id="btn-notif-home" variant="secondary" size="sm" onClick={() => setScreen(AppScreen.HOME)}>
            <ArrowLeft className="h-3.5 w-3.5 mr-2" />
            Home
          </Button>
        </div>
      </div>

      <div className="space-y-4 overflow-y-auto pr-2">
        {notifications.length === 0 ? (
          <div className="p-12 text-center bg-zinc-900/40 rounded-2xl border border-zinc-800/60">
            <Bell className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
            <h4 className="text-zinc-400 font-medium text-sm">All Caught Up</h4>
            <p className="text-zinc-500 text-xs mt-1">There are no new notifications or alerts pending review.</p>
          </div>
        ) : (
          notifications.map((notif) => (
            <Card
              key={notif.id}
              id={`notif-card-${notif.id}`}
              variant="glass"
              className={`p-4.5 border-l-[3px] ${
                notif.type === 'security' ? 'border-red-500' : 'border-primary-500'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-xs text-zinc-100">{notif.title}</h4>
                    {!notif.read && <Badge variant="accent">NEW</Badge>}
                  </div>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{notif.description}</p>
                  <span className="text-[10px] text-zinc-500 font-mono mt-2 block">{notif.timestamp}</span>
                </div>
                
                <button
                  onClick={() => {
                    setNotifications((prev) => prev.filter((n) => n.id !== notif.id));
                    showToast('Alert cleared', 'success');
                  }}
                  className="text-zinc-500 hover:text-zinc-300 p-1 rounded hover:bg-zinc-800/50 transition-colors focus:ring-1 focus:ring-primary-500 outline-none"
                  aria-label="Clear notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))
        )}
      </div>
    </motion.div>
  );
};
