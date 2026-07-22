/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import HomeView from './components/HomeView';
import DiaryView from './components/DiaryView';
import AdminPanel from './components/AdminPanel';

type ViewState = 'home' | 'diary' | 'admin';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewState>('home');
  const [magicKey, setMagicKey] = useState('');

  // Check for saved key on startup
  useEffect(() => {
    const saved = localStorage.getItem('riddle_diary_key');
    if (saved) {
      setMagicKey(saved);
    }
  }, []);

  const handleEnterDiary = (key: string) => {
    setMagicKey(key);
    setCurrentView('diary');
  };

  const handleExitDiary = () => {
    setCurrentView('home');
  };

  return (
    <div className="min-h-screen bg-[#121214] overflow-x-hidden selection:bg-[#8c6d48]/40 selection:text-white">
      <AnimatePresence mode="wait">
        {currentView === 'home' && (
          <motion.div
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <HomeView
              onEnterDiary={handleEnterDiary}
              onOpenAdmin={() => setCurrentView('admin')}
              savedKey={magicKey}
            />
          </motion.div>
        )}

        {currentView === 'diary' && (
          <motion.div
            key="diary"
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
          >
            <DiaryView
              magicKey={magicKey}
              onExit={handleExitDiary}
            />
          </motion.div>
        )}

        {currentView === 'admin' && (
          <motion.div
            key="admin"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <AdminPanel
              onClose={() => setCurrentView('home')}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
