/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Phone, ArrowLeft, Video } from 'lucide-react';
import { AppScreen, CallLog } from '../types';
import { Button, Card, Avatar } from './UI';

interface CallsScreenProps {
  calls: CallLog[];
  setScreen: (screen: AppScreen) => void;
  handleTriggerCall: (userName: string, avatar: string, type: 'voice' | 'video') => void;
}

export const CallsScreen: React.FC<CallsScreenProps> = ({ calls, setScreen, handleTriggerCall }) => {
  return (
    <motion.div
      key="calls"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ type: 'spring', damping: 25, stiffness: 220 }}
      className="flex-1 p-6 md:p-10 max-w-4xl mx-auto w-full flex flex-col"
      role="region"
      aria-labelledby="calls-title"
    >
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 id="calls-title" className="font-display font-bold text-2xl tracking-tight text-zinc-100 flex items-center gap-2">
            <Phone className="h-6 w-6 text-primary-500" aria-hidden="true" />
            Communication Call Logs
          </h2>
          <p className="text-zinc-400 text-xs mt-1.5">Simulation of active client calling triggers</p>
        </div>
        <Button id="btn-back-home" variant="secondary" size="sm" onClick={() => setScreen(AppScreen.HOME)}>
          <ArrowLeft className="h-3.5 w-3.5 mr-2" />
          Back to Dashboard
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 overflow-y-auto pr-2">
        {calls.length === 0 ? (
          <div className="col-span-full p-12 text-center bg-zinc-900/40 rounded-2xl border border-zinc-800/60">
            <Phone className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
            <h4 className="text-zinc-400 font-medium text-sm">No Calls Found</h4>
            <p className="text-zinc-500 text-xs mt-1">There are no call logs in your communication stream.</p>
          </div>
        ) : (
          calls.map((log) => (
            <Card key={log.id} id={`call-log-${log.id}`} variant="glass" className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar src={log.userAvatar} name={log.userName} />
                <div className="min-w-0">
                  <h4 className="font-semibold text-xs text-zinc-200 truncate">{log.userName}</h4>
                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 mt-1">
                    <span className={log.direction === 'missed' ? 'text-red-400' : 'text-accent-500'}>
                      {log.direction.toUpperCase()}
                    </span>
                    <span>•</span>
                    <span>{log.timestamp}</span>
                  </div>
                  {log.duration && (
                    <span className="text-[9px] text-zinc-500 font-mono mt-1 block">Duration: {log.duration}</span>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleTriggerCall(log.userName, log.userAvatar, log.type)}
                  className="p-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors focus:ring-2 focus:ring-primary-500 outline-none"
                  title={`Simulate ${log.type} call to ${log.userName}`}
                  aria-label={`Simulate ${log.type} call to ${log.userName}`}
                >
                  {log.type === 'video' ? <Video className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
                </button>
              </div>
            </Card>
          ))
        )}
      </div>
    </motion.div>
  );
};
