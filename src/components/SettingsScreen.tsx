/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Settings,
  Shield,
  HelpCircle,
  Info,
  ArrowLeft,
  Moon,
  Lock,
  MessageSquare,
  X,
  Check
} from 'lucide-react';
import { AppScreen, UserSettings } from '../types';
import { Button, Card } from './UI';

interface SettingsScreenProps {
  screen: AppScreen.SETTINGS | AppScreen.PRIVACY | AppScreen.HELP | AppScreen.ABOUT;
  settings: UserSettings;
  setSettings: React.Dispatch<React.SetStateAction<UserSettings>>;
  setScreen: (screen: AppScreen) => void;
  showToast: (message: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  screen,
  settings,
  setSettings,
  setScreen,
  showToast,
}) => {
  // Support ticket state
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketDesc.trim()) {
      showToast('Please fill in both subject and description', 'warning');
      return;
    }
    showToast('Support ticket successfully submitted!', 'success');
    setTicketSubject('');
    setTicketDesc('');
  };

  const menuItems = [
    { s: AppScreen.SETTINGS, label: 'Appearance Settings', icon: <Moon className="h-4 w-4" /> },
    { s: AppScreen.PRIVACY, label: 'Privacy & Security', icon: <Shield className="h-4 w-4" /> },
    { s: AppScreen.HELP, label: 'Help Accordions', icon: <HelpCircle className="h-4 w-4" /> },
    { s: AppScreen.ABOUT, label: 'About App', icon: <Info className="h-4 w-4" /> }
  ];

  // Render Left Navigation Sidebar
  const renderSidebar = () => (
    <div className="space-y-1.5 md:col-span-1">
      {menuItems.map((item) => (
        <button
          key={item.s}
          onClick={() => setScreen(item.s)}
          className={`w-full flex items-center gap-3.5 px-4 py-3 text-xs font-semibold rounded-xl transition-all outline-none focus:ring-2 focus:ring-primary-500 ${
            screen === item.s
              ? 'bg-primary-500 text-white shadow-md'
              : 'bg-zinc-900/50 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  );

  // Render different sub-screens
  const renderContent = () => {
    switch (screen) {
      case AppScreen.SETTINGS:
        return (
          <Card variant="glass" className="p-6 space-y-6">
            <h3 className="font-display font-semibold text-sm text-zinc-100 pb-2 border-b border-zinc-800/60">
              Appearance Settings
            </h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-zinc-200">Predefined Visual Preset</h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Apply visual filter presets across containers</p>
                </div>
                <select
                  value={settings.theme}
                  aria-label="Predefined Visual Preset"
                  onChange={(e) => {
                    setSettings((prev) => ({ ...prev, theme: e.target.value as any }));
                    showToast(`Theme changed to ${e.target.value}`, 'success');
                  }}
                  className="bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 py-1.5 px-3 outline-none focus:border-primary-500"
                >
                  <option value="dark">Deep Cosmic Slate</option>
                  <option value="glass">Interactive Glassmorphism</option>
                  <option value="light">High Contrast Indigo</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-zinc-200">Primary Language</h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Console translation binding</p>
                </div>
                <select
                  value={settings.language}
                  aria-label="Primary Language"
                  onChange={(e) => {
                    setSettings((prev) => ({ ...prev, language: e.target.value as any }));
                    showToast(`Language set to ${e.target.value}`, 'success');
                  }}
                  className="bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 py-1.5 px-3 outline-none focus:border-primary-500"
                >
                  <option value="English">English</option>
                  <option value="Spanish">Spanish</option>
                  <option value="Hindi">Hindi</option>
                  <option value="German">German</option>
                </select>
              </div>

              <div className="pt-3 border-t border-zinc-800/40">
                <h4 className="text-xs font-semibold text-zinc-200 mb-3">Notification Options</h4>
                <div className="space-y-3">
                  <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
                    <span>Enable sound on incoming alerts</span>
                    <input
                      type="checkbox"
                      checked={settings.notificationSound}
                      onChange={(e) => setSettings((prev) => ({ ...prev, notificationSound: e.target.checked }))}
                      className="rounded border-zinc-800 text-primary-500 bg-zinc-950 focus:ring-0"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
                    <span>Show notification when user goes offline</span>
                    <input
                      type="checkbox"
                      checked={settings.showOfflineNotifications}
                      onChange={(e) => setSettings((prev) => ({ ...prev, showOfflineNotifications: e.target.checked }))}
                      className="rounded border-zinc-800 text-primary-500 bg-zinc-950 focus:ring-0"
                    />
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-800/40">
                <h4 className="text-xs font-semibold text-zinc-200 mb-3">Storage & Downloads</h4>
                <div className="space-y-3">
                  <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
                    <span>Auto-download image media files</span>
                    <input
                      type="checkbox"
                      checked={settings.storageAutoDownloadMedia}
                      onChange={(e) => setSettings((prev) => ({ ...prev, storageAutoDownloadMedia: e.target.checked }))}
                      className="rounded border-zinc-800 text-primary-500 bg-zinc-950 focus:ring-0"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
                    <span>Auto-download PDF documents</span>
                    <input
                      type="checkbox"
                      checked={settings.storageAutoDownloadDocs}
                      onChange={(e) => setSettings((prev) => ({ ...prev, storageAutoDownloadDocs: e.target.checked }))}
                      className="rounded border-zinc-800 text-primary-500 bg-zinc-950 focus:ring-0"
                    />
                  </label>
                </div>
              </div>

            </div>
          </Card>
        );

      case AppScreen.PRIVACY:
        return (
          <Card variant="glass" className="p-6 space-y-6">
            <h3 className="font-display font-semibold text-sm text-zinc-100 pb-2 border-b border-zinc-800/60 flex items-center gap-2">
              <Lock className="h-4.5 w-4.5 text-accent-500" aria-hidden="true" />
              Privacy Controls
            </h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-zinc-200">Visible Last Seen Ticker</h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Control who can monitor online presence status</p>
                </div>
                <select
                  value={settings.privacyLastSeen}
                  aria-label="Visible Last Seen Ticker"
                  onChange={(e) => {
                    setSettings((prev) => ({ ...prev, privacyLastSeen: e.target.value as any }));
                    showToast(`Last seen visibility updated`, 'success');
                  }}
                  className="bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 py-1.5 px-3 outline-none focus:border-primary-500"
                >
                  <option value="everyone">Everyone</option>
                  <option value="contacts">My Contacts Only</option>
                  <option value="nobody">Nobody</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-zinc-200">Visible Profile Photo</h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">Control photo visibility on public nodes</p>
                </div>
                <select
                  value={settings.privacyProfilePhoto}
                  aria-label="Visible Profile Photo"
                  onChange={(e) => {
                    setSettings((prev) => ({ ...prev, privacyProfilePhoto: e.target.value as any }));
                    showToast(`Profile photo visibility updated`, 'success');
                  }}
                  className="bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 py-1.5 px-3 outline-none focus:border-primary-500"
                >
                  <option value="everyone">Everyone</option>
                  <option value="contacts">Contacts Only</option>
                  <option value="nobody">Nobody</option>
                </select>
              </div>

              <div className="pt-3 border-t border-zinc-800/40">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-200">Message Read Receipts</h4>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Enables seen blue ticks for conversation logs</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.privacyReadReceipts}
                    aria-label="Message Read Receipts"
                    onChange={(e) => {
                      setSettings((prev) => ({ ...prev, privacyReadReceipts: e.target.checked }));
                      showToast(`Read receipts toggled`, 'success');
                    }}
                    className="rounded border-zinc-800 text-primary-500 bg-zinc-950 focus:ring-0"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-800/60">
                <h4 className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                  <Shield className="h-4 w-4 text-primary-400" aria-hidden="true" />
                  Cryptographic Verification
                </h4>
                <p className="text-[10px] text-zinc-400 mt-1.5 leading-relaxed">
                  Bhuvi Chat uses peer-to-peer simulated authentication tokens in Phase 1. All private logs are locally stored and never transmitted to external APIs or network relays.
                </p>
              </div>
            </div>
          </Card>
        );

      case AppScreen.HELP:
        return (
          <div className="space-y-4">
            <Card variant="glass" className="p-6">
              <h3 className="font-semibold text-sm text-zinc-200 pb-2 border-b border-zinc-800/60 mb-4">
                Frequently Asked Questions
              </h3>

              <div className="space-y-3.5">
                {[
                  {
                    q: 'How secure is Bhuvi Chat?',
                    a: 'All logs and status updates are executed using React and browser Local State in Phase 1, strictly bypassing external transmission. End-to-end simulation parameters are ready for Firestore listeners.'
                  },
                  {
                    q: 'How do I initiate a live voice/video conference?',
                    a: 'Open any conversation and click the voice or video camera icon in the top header panel. This loads the simulated active conference room overlay.'
                  },
                  {
                    q: 'How can I trigger the Bhuvi AI companion?',
                    a: 'Select "AI Chat" on the sidebar tab, and type any question regarding design, database rules, or coding structures. The AI responds instantly with simulated contextual answers.'
                  },
                  {
                    q: 'Are custom uploads supported?',
                    a: 'Yes, click the attachment or camera icon inside any active compose bar to trigger high-fidelity PDF spreadsheets, whiteboard images, or voice memos.'
                  }
                ].map((faq, i) => (
                  <details key={i} className="group border-b border-zinc-800/40 pb-3">
                    <summary className="flex items-center justify-between cursor-pointer text-xs font-semibold text-zinc-200 hover:text-primary-400 transition-colors list-none">
                      <span>{faq.q}</span>
                      <span className="text-zinc-500 transition-transform group-open:rotate-90">▶</span>
                    </summary>
                    <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                      {faq.a}
                    </p>
                  </details>
                ))}
              </div>
            </Card>

            <Card variant="solid" className="p-6">
              <h4 className="text-xs font-semibold text-zinc-200 mb-3">Submit Support Ticket</h4>
              <form onSubmit={handleTicketSubmit} className="space-y-3">
                <input
                  type="text"
                  required
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  placeholder="Your issue subject"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-zinc-100 outline-none focus:border-primary-500"
                />
                <textarea
                  required
                  rows={2}
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  placeholder="Please describe what you encountered..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-zinc-100 outline-none focus:border-primary-500 resize-none"
                />
                <Button id="btn-submit-ticket" type="submit" variant="primary" className="w-full py-2 text-xs">
                  Submit Ticket
                </Button>
              </form>
            </Card>
          </div>
        );

      case AppScreen.ABOUT:
        return (
          <Card variant="glass" className="p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 h-32 w-32 bg-primary-500/5 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-center gap-4.5 pb-6 border-b border-zinc-800/60 mb-6">
              <div className="h-14 w-14 bg-gradient-to-tr from-primary-500 to-indigo-600 rounded-2xl flex items-center justify-center glow-primary border border-white/5 shadow-xl">
                <MessageSquare className="h-7 w-7 text-white" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display font-semibold text-lg text-zinc-100 tracking-tight">Bhuvi Chat</h3>
                <p className="text-zinc-500 text-xs font-mono mt-0.5">Version 1.0.0 (Phase 1 Build)</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs pb-3 border-b border-zinc-900/50">
                <span className="text-zinc-400">Target Environment</span>
                <span className="font-mono text-zinc-200 font-semibold">Cloud Run Sandbox</span>
              </div>
              <div className="flex items-center justify-between text-xs pb-3 border-b border-zinc-900/50">
                <span className="text-zinc-400">Primary Core System</span>
                <span className="font-mono text-zinc-200 font-semibold">React 19 & Vite 6</span>
              </div>
              <div className="flex items-center justify-between text-xs pb-3 border-b border-zinc-900/50">
                <span className="text-zinc-400">Styling Framework</span>
                <span className="font-mono text-zinc-200 font-semibold">Tailwind CSS v4</span>
              </div>
              <div className="flex items-center justify-between text-xs pb-3 border-b border-zinc-900/50">
                <span className="text-zinc-400">State Architecture</span>
                <span className="font-mono text-zinc-200 font-semibold">Local State Proxies</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">License Verification</span>
                <span className="font-mono text-accent-500 font-bold">APPROVED (Apache-2.0)</span>
              </div>
            </div>

            <div className="mt-8 p-4 rounded-xl bg-zinc-950/80 border border-zinc-800/60 text-center">
              <p className="text-[10px] text-zinc-400 leading-relaxed">
                Developed exclusively for Phase 1 prototype preview. All interface endpoints conform to client-side standard models, ready for live Firebase Authentication hooks.
              </p>
            </div>
          </Card>
        );

      default:
        return null;
    }
  };

  const getScreenTitle = () => {
    switch (screen) {
      case AppScreen.SETTINGS:
        return { title: 'Control Console', desc: 'Manage appearance parameters and security rules', icon: <Settings className="h-6 w-6 text-primary-500" /> };
      case AppScreen.PRIVACY:
        return { title: 'Privacy & Cryptographic Rules', desc: 'Secure terminal protocols and profile filters', icon: <Shield className="h-6 w-6 text-primary-500" /> };
      case AppScreen.HELP:
        return { title: 'Help & Knowledge Node', desc: 'Answers to common deployment and architectural questions', icon: <HelpCircle className="h-6 w-6 text-primary-500" /> };
      case AppScreen.ABOUT:
        return { title: 'About Bhuvi Node', desc: 'Version logs, engine details, and developer credits', icon: <Info className="h-6 w-6 text-primary-500" /> };
    }
  };

  const currentTitleInfo = getScreenTitle();

  return (
    <motion.div
      key={screen}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ type: 'spring', damping: 25, stiffness: 220 }}
      className="flex-1 p-6 md:p-10 max-w-2xl mx-auto w-full flex flex-col"
      role="region"
      aria-labelledby="settings-main-title"
    >
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 id="settings-main-title" className="font-display font-bold text-2xl tracking-tight text-zinc-100 flex items-center gap-2">
            {currentTitleInfo.icon}
            {currentTitleInfo.title}
          </h2>
          <p className="text-zinc-400 text-xs mt-1.5">{currentTitleInfo.desc}</p>
        </div>
        <Button id="btn-set-back" variant="secondary" size="sm" onClick={() => setScreen(AppScreen.HOME)}>
          <ArrowLeft className="h-3.5 w-3.5 mr-2" />
          Dashboard
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {renderSidebar()}
        <div className="md:col-span-2">
          {renderContent()}
        </div>
      </div>
    </motion.div>
  );
};
