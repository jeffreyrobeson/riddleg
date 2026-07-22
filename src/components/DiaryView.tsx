/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, RefreshCw, LogOut, Sparkles, Book, History, Feather, AlertTriangle, ChevronRight, HelpCircle } from 'lucide-react';
import { ChatMessage, AIConfig } from '../types';

interface DiaryViewProps {
  magicKey: string;
  onExit: () => void;
}

export default function DiaryView({ magicKey, onExit }: DiaryViewProps) {
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [status, setStatus] = useState<'idle' | 'waiting' | 'vanishing' | 'riddle-thinking' | 'riddle-replying'>('idle');
  
  // Conversation states
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [currentRiddleReply, setCurrentRiddleReply] = useState('');
  const [displayedRiddleText, setDisplayedRiddleText] = useState('');
  const [vanishedUserText, setVanishedUserText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Refs for timers
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const riddleTextIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load chat history from localStorage on mount
  useEffect(() => {
    const savedChat = localStorage.getItem('riddle_chat_history');
    if (savedChat) {
      try {
        setHistory(JSON.parse(savedChat));
      } catch (e) {
        console.error('Failed to parse chat history', e);
      }
    }
  }, []);

  // Save chat history when it changes
  const saveChatHistory = (newHistory: ChatMessage[]) => {
    setHistory(newHistory);
    localStorage.setItem('riddle_chat_history', JSON.stringify(newHistory));
  };

  const handleClearHistory = () => {
    if (confirm('确定要清除你和汤姆·里德尔的所有文字契约（对话历史）吗？这无法恢复。')) {
      saveChatHistory([]);
      setInputText('');
      setDisplayedRiddleText('');
      setCurrentRiddleReply('');
      setVanishedUserText('');
      setStatus('idle');
      setErrorMsg('');
    }
  };

  // Watch input text to trigger "停笔等一会儿，字会慢慢消失"
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (status !== 'idle' && status !== 'waiting') return;
    
    const val = e.target.value;
    setInputText(val);
    setStatus('waiting');
    setErrorMsg('');

    // Clear existing timer
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }

    // Set a new timer: 2.2 seconds of inactivity triggers the vanishing effect
    typingTimerRef.current = setTimeout(() => {
      if (val.trim()) {
        triggerVanishing(val.trim());
      } else {
        setStatus('idle');
      }
    }, 2200);
  };

  // Trigger the text vanishing effect
  const triggerVanishing = (textToVanish: string) => {
    setStatus('vanishing');
    setVanishedUserText(textToVanish);
    setInputText(''); // Clear input box so they can't edit it anymore

    // Wait for the vanishing animation to finish (2 seconds) before invoking Tom Riddle
    setTimeout(() => {
      fetchTomRiddleReply(textToVanish);
    }, 2000);
  };

  // Fetch Tom Riddle's reply from Express server
  const fetchTomRiddleReply = async (userText: string) => {
    setStatus('riddle-thinking');
    
    // Get custom AI config if it exists
    let config: AIConfig | undefined;
    const savedConfig = localStorage.getItem('riddle_ai_config');
    if (savedConfig) {
      try {
        config = JSON.parse(savedConfig);
      } catch (e) {
        console.error(e);
      }
    }

    // Prepare chat history in the format the backend expects
    // limit to last 8 turns to avoid token inflation
    const formattedHistory = history.slice(-8).map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          history: formattedHistory,
          config: config,
          key: magicKey
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || '魔法连接在伏地魔的低语中中断了...');
      }

      const data = await response.json();
      const reply = data.reply || '（墨水无声地晕染开，里德尔保持了沉默...）';
      
      // Start the reply emergence animation
      animateRiddleReply(userText, reply);

    } catch (e: any) {
      setErrorMsg(e.message || '魔法召唤失败：无法与笔记本那一头建立思想链接。');
      // Revert to idle so they can write again
      setStatus('idle');
    }
  };

  // Animate Riddle's reply "一行新的手写体从纸面上浮出来"
  const animateRiddleReply = (userText: string, replyText: string) => {
    setStatus('riddle-replying');
    setCurrentRiddleReply(replyText);
    setDisplayedRiddleText('');

    let index = 0;
    if (riddleTextIntervalRef.current) {
      clearInterval(riddleTextIntervalRef.current);
    }

    // Emergence character by character (typewriter + fade)
    riddleTextIntervalRef.current = setInterval(() => {
      if (index < replyText.length) {
        setDisplayedRiddleText(prev => prev + replyText.charAt(index));
        index++;
      } else {
        // Animation finished
        clearInterval(riddleTextIntervalRef.current!);
        
        // Add to permanent chat history
        const newUserMsg: ChatMessage = {
          id: `user-${Date.now()}`,
          role: 'user',
          content: userText,
          timestamp: Date.now()
        };
        const newAssistantMsg: ChatMessage = {
          id: `riddle-${Date.now() + 1}`,
          role: 'assistant',
          content: replyText,
          timestamp: Date.now() + 1
        };

        const updatedHistory = [...history, newUserMsg, newAssistantMsg];
        saveChatHistory(updatedHistory);
      }
    }, 90); // 90ms per character for an organic hand-writing vibe
  };

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (riddleTextIntervalRef.current) clearInterval(riddleTextIntervalRef.current);
    };
  }, []);

  // Continue writing: clear current view and unlock
  const handleContinue = () => {
    setVanishedUserText('');
    setDisplayedRiddleText('');
    setCurrentRiddleReply('');
    setStatus('idle');
  };

  // Scroll history to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#100b08] via-[#1d1410] to-[#0c0806] text-[#eceae4] p-4 md:p-8 flex flex-col relative select-none font-sans">
      
      {/* Top action bar */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between mb-6 z-10">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#d4af37]" />
          <span className="font-cinzel text-sm font-bold tracking-widest text-[#e3c285]">
            汤姆·里德尔的神秘日记 (Active Diary)
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleClearHistory}
            disabled={history.length === 0}
            className="px-3 py-1.5 bg-red-950/20 hover:bg-red-950/50 text-red-300 border border-red-900/40 hover:border-red-800 disabled:opacity-40 text-xs rounded transition duration-200 cursor-pointer flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            清除对话记忆
          </button>
          
          <button
            onClick={onExit}
            className="px-3 py-1.5 bg-[#2a1d17] hover:bg-[#3d2a20] text-[#caa783] hover:text-[#f7ebd0] border border-[#4a3525] text-xs rounded transition duration-200 cursor-pointer flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            阖上日记本
          </button>
        </div>
      </div>

      {/* Main double-page book layout */}
      <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch relative z-10 mb-6">
        
        {/* --- LEFT PAGE: MEMORY ECHOES (HISTORICAL LOG) --- */}
        <div className="lg:col-span-4 bg-[#1a120e] border border-[#3d2b1f] rounded-2xl p-5 shadow-2xl flex flex-col max-h-[750px]">
          <h3 className="text-sm font-bold font-cinzel text-[#e3c285] pb-3 border-b border-[#302117] flex items-center gap-2 mb-4">
            <History className="w-4 h-4 text-[#d4af37]" />
            墨水回响 (Riddle's Memories)
          </h3>

          {/* Historical chat feed */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-4 mb-4 custom-scrollbar">
            {history.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-[#8c745c] px-4 py-12">
                <Feather className="w-8 h-8 opacity-30 mb-2 animate-bounce" />
                <p className="text-xs">羊皮纸里悄无声息...</p>
                <p className="text-[10px] opacity-75 mt-1">在右侧书写你的心声，里德尔会把它们刻入记忆深处。</p>
              </div>
            ) : (
              history.map((msg, idx) => (
                <div 
                  key={msg.id || idx}
                  className={`p-3 rounded-lg border text-xs leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-[#2b201a]/60 border-[#523d30]/50 text-[#edd3bd]' 
                      : 'bg-[#18261e]/40 border-[#2d4737]/40 text-[#b9dfc9]'
                  }`}
                >
                  <div className="flex items-center justify-between opacity-60 text-[9px] mb-1 font-mono">
                    <span className="font-semibold">
                      {msg.role === 'user' ? '✒️ 哈利波特' : '🐍 汤姆·里德尔'}
                    </span>
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {/* Styled beautifully for Chinese/English cursive fonts in history */}
                  <p className={`whitespace-pre-line text-sm ${msg.role === 'assistant' ? 'font-zhi-mang text-[#acd6be]' : 'font-serif text-[#caa783]'}`}>
                    {msg.content}
                  </p>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          <div className="bg-[#241913] border border-[#3d2b1f] p-3 rounded-lg text-[11px] text-[#8c745c] leading-normal font-serif">
            <p className="text-[#caa783] font-semibold flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
              记忆回溯说明：
            </p>
            由于汤姆里德尔的日记本具有“字迹隐匿”的魔力，右侧写字的羊皮纸每次对话后都会消失变白。在这里您可以回溯查看彼此交易过的所有墨水契约。
          </div>
        </div>

        {/* --- RIGHT PAGE: THE MAGIC DIARY WRITING SHEET --- */}
        <div className="lg:col-span-8 bg-[#f5ebd0] text-[#1e1a17] rounded-2xl shadow-[0_25px_60px_rgba(0,0,0,0.9)] border-4 border-[#302117] flex flex-col overflow-hidden relative">
          
          {/* Authentic Book Center Seam Lines/Shadows */}
          <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-black/20 to-transparent pointer-events-none z-10"></div>
          
          {/* Notebook Paper Lines Background */}
          <div className="absolute inset-0 opacity-[0.06] bg-[linear-gradient(rgba(0,0,0,0.15)_1px,transparent_1px)] [background-size:100%_28px] pointer-events-none mt-12"></div>

          {/* Paper Top Margin bar */}
          <div className="bg-[#eddcb7] px-6 py-3 border-b border-[#dfcfab] flex items-center justify-between text-xs text-[#5c4a3d] font-cinzel font-bold">
            <span className="flex items-center gap-1">
              <Feather className="w-3.5 h-3.5 text-[#8c6d48]" />
              TOM MARVOLO RIDDLE'S DIARY
            </span>
            <span className="text-[10px] tracking-wider opacity-80">
              {status === 'idle' ? '✒️ 点击下方纸面开始写字...' : '✨ 魔法正在交织...'}
            </span>
          </div>

          {/* Paper Content Canvas */}
          <div className="flex-1 p-8 md:p-12 overflow-y-auto flex flex-col justify-center relative min-h-[350px]">
            
            {/* 1. IDLE / WAITING MODE: Interactive Writing Area */}
            {(status === 'idle' || status === 'waiting') && (
              <div className="w-full h-full flex flex-col flex-1">
                {inputText === '' && (
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none w-full px-8 text-stone-500/60 select-none">
                    <p className="font-zhi-mang text-3xl md:text-4xl text-[#3d2d22]/40 leading-relaxed mb-2">
                      “哈利，是你吗？在纸上写点什么吧...”
                    </p>
                    <p className="font-serif text-xs italic tracking-wider">
                      用你的键盘在日记本上留下墨迹，停笔 2 秒后墨水将缓缓隐去。
                    </p>
                  </div>
                )}
                
                <textarea
                  id="diary-ink-textarea"
                  value={inputText}
                  onChange={handleInputChange}
                  placeholder=""
                  disabled={status === 'vanishing'}
                  className="w-full flex-1 bg-transparent border-none resize-none focus:outline-none text-xl md:text-2xl leading-[1.75] font-serif text-[#2e2621] placeholder-stone-400 select-text z-20"
                  style={{
                    fontFamily: 'Zhi Mang Xing, Caveat, Georgia, serif',
                    minHeight: '280px'
                  }}
                  autoFocus
                />

                {status === 'waiting' && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute bottom-4 right-4 text-xs text-amber-900/60 font-serif flex items-center gap-1.5 animate-pulse"
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-800 animate-ping"></span>
                    停笔后墨水将在 2 秒内渗入纸张...
                  </motion.div>
                )}
              </div>
            )}

            {/* 2. VANISHING MODE: User's Text Dissolving / Sinking in */}
            {status === 'vanishing' && (
              <div className="w-full flex-1 flex flex-col items-center justify-center text-center py-8">
                <motion.p 
                  initial={{ opacity: 1, filter: 'blur(0px)' }}
                  animate={{ opacity: 0, filter: 'blur(8px)', scale: 0.98 }}
                  transition={{ duration: 1.8, ease: 'easeOut' }}
                  className="text-2xl md:text-3xl font-zhi-mang text-[#231b15]/80 leading-relaxed whitespace-pre-wrap select-none px-6"
                  style={{ fontFamily: 'Zhi Mang Xing, Caveat, Georgia, serif' }}
                >
                  {vanishedUserText}
                </motion.p>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.7 }}
                  transition={{ delay: 1 }}
                  className="absolute bottom-6 text-xs text-[#5c4a3d] italic flex items-center gap-1 font-serif select-none"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#c29653]" />
                  墨迹正在悄悄隐退，渗透进羊皮纸深处...
                </motion.div>
              </div>
            )}

            {/* 3. THINKING MODE: Invoking Riddle, ink swirling */}
            {status === 'riddle-thinking' && (
              <div className="w-full flex-1 flex flex-col items-center justify-center text-center py-8 select-none">
                <div className="relative w-16 h-16 mb-4">
                  <div className="absolute inset-0 rounded-full border-2 border-[#8c6d48]/20"></div>
                  <div className="absolute inset-0 rounded-full border-2 border-t-[#36241b] animate-spin"></div>
                  <Feather className="w-6 h-6 text-[#5c4a3d] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-bounce" />
                </div>
                <h4 className="text-lg font-bold font-cinzel text-[#3a281e] tracking-wider">
                  里德尔正在读取记忆...
                </h4>
                <p className="text-xs text-[#6e5847] font-serif mt-1 max-w-xs leading-relaxed">
                  思想跨越了五十年的岁月尘埃，他的记忆正在慢慢浮现...
                </p>
              </div>
            )}

            {/* 4. REPLYING / COMPLETED MODE: Tom Riddle's Answer emerging */}
            {(status === 'riddle-replying') && (
              <div className="w-full flex-1 flex flex-col justify-between py-6">
                
                {/* Riddle's Emerging Ink Handwriting */}
                <div className="flex-1 flex flex-col justify-center">
                  <p 
                    className="text-2xl md:text-3xl leading-[1.8] text-[#0f2e1c] font-zhi-mang font-medium whitespace-pre-wrap select-all px-4"
                    style={{ 
                      fontFamily: 'Zhi Mang Xing, Ma Shan Zheng, Great Vibes, cursive',
                      textShadow: '0 0 1px rgba(15,46,28,0.1)'
                    }}
                  >
                    {displayedRiddleText}
                    {displayedRiddleText.length < currentRiddleReply.length && (
                      <span className="inline-block w-2.5 h-6 bg-[#0f2e1c]/70 ml-1 animate-pulse"></span>
                    )}
                  </p>
                </div>

                {/* Show continue button once response animation ends */}
                {displayedRiddleText.length === currentRiddleReply.length && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="mt-8 pt-4 border-t border-[#dfcfab] flex justify-center"
                  >
                    <button
                      onClick={handleContinue}
                      className="px-6 py-3 bg-[#3d2a20] hover:bg-[#52382b] text-[#eddcb7] hover:text-white rounded-lg text-sm font-serif font-semibold tracking-wider transition-all shadow-md flex items-center gap-1 cursor-pointer"
                    >
                      点击在日记本上继续写字
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}
              </div>
            )}

          </div>

          {/* Paper Bottom Border and decoration */}
          <div className="bg-[#eddcb7] px-6 py-2.5 border-t border-[#dfcfab] flex items-center justify-between text-[10px] text-[#6e5847] font-serif select-none">
            <span className="flex items-center gap-1 text-[#8c6d48]">
              🛡️ 暗黑记忆防护系统 · 禁忌魔器
            </span>
            <span>已加载 Hogwarts 魔法通道</span>
          </div>

        </div>

      </div>

      {/* Error alert toast */}
      <AnimatePresence>
        {errorMsg && (
          <div className="fixed bottom-6 right-6 z-50 max-w-sm bg-red-950/90 border border-red-800 text-red-200 p-4 rounded-xl shadow-2xl backdrop-blur-md flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
            <div className="text-xs">
              <h5 className="font-bold mb-1">黑魔法反噬 (Error)</h5>
              <p className="leading-relaxed">{errorMsg}</p>
              <button 
                onClick={() => setErrorMsg('')}
                className="mt-2 text-red-400 hover:text-white font-semibold underline"
              >
                我知道了
              </button>
            </div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
