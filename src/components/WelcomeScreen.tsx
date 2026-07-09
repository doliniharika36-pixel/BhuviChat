/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { AppScreen } from '../types';
import { Button, Card } from './UI';

interface WelcomeScreenProps {
  setScreen: (screen: AppScreen) => void;
  showToast: (message: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ setScreen, showToast }) => {
  return (
    <motion.div
      key="welcome"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-lg mx-auto"
      role="region"
      aria-labelledby="welcome-title"
    >
      <div className="h-16 w-16 bg-gradient-to-tr from-primary-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-xl mb-6 border border-white/5 glow-primary">
        <Sparkles className="h-8 w-8 text-white" aria-hidden="true" />
      </div>
      <h1 id="welcome-title" className="font-display font-bold text-4xl text-zinc-100 tracking-tight leading-tight">
        Welcome to <span className="text-primary-500">Bhuvi Chat</span>
      </h1>
      <p className="text-zinc-400 text-sm mt-4 leading-relaxed max-w-sm">
        Experience a high-performance messaging standard. Secure, lightning fast, and styled beautifully. Ready for production integrations.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4.5 mt-10 w-full text-left">
        <Card variant="glass" className="p-4.5">
          <h3 className="font-semibold text-xs text-primary-400 font-mono tracking-wider uppercase mb-1">UI Engine</h3>
          <p className="text-xs text-zinc-300">Glassmorphism effects, responsive sidebars, custom emoji picker and call simulations.</p>
        </Card>
        <Card variant="glass" className="p-4.5">
          <h3 className="font-semibold text-xs text-accent-500 font-mono tracking-wider uppercase mb-1">AI Partner</h3>
          <p className="text-xs text-zinc-300">Interact with a fully-simulated LLM coding companion that answers complex requests.</p>
        </Card>
      </div>

      <div className="mt-10 w-full flex flex-col gap-3.5">
        <Button id="btn-start" variant="primary" size="lg" className="w-full font-semibold" onClick={() => setScreen(AppScreen.LOGIN)}>
          Get Started
        </Button>
        <Button id="btn-skip" variant="ghost" size="sm" onClick={() => {
          setScreen(AppScreen.HOME);
          showToast('Logged in as Guest Administrator', 'info');
        }}>
          Skip to Main Dashboard
        </Button>
      </div>
    </motion.div>
  );
};
