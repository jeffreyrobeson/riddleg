/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Key, Sparkles, Settings, ShieldAlert, LogIn, Trash2, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { AIConfig } from '../types';

interface HomeViewProps {
  onEnterDiary: (key: string) => void;
  onOpenAdmin: () => void;
  savedKey: string;
}

export default function HomeView({ onEnterDiary, onOpenAdmin, savedKey }: HomeViewProps) {
  const [key, setKey] = useState(savedKey);
  const [errorMsg, setErrorMsg] = useState('');
  const [isValidating, setIsValidating] = useState(false);

  // AI Configuration State
  const [provider, setProvider] = useState('OpenAI-Compatible');
  const [baseUrl, setBaseUrl] = useState('https://api.openai.com/v1');
  const [model, setModel] = useState('gpt-3.5-turbo');
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isConfigSaved, setIsConfigSaved] = useState(false);

  // Load configuration on mount
  useEffect(() => {
    const savedConfig = localStorage.getItem('riddle_ai_config');
    if (savedConfig) {
      try {
        const config: AIConfig = JSON.parse(savedConfig);
        setProvider(config.provider || 'OpenAI-Compatible');
        setBaseUrl(config.baseUrl || '');
        setModel(config.model || '');
        setApiKey(config.apiKey || '');
        setIsConfigSaved(true);
      } catch (e) {
        console.error('Failed to parse saved config', e);
      }
    }
  }, []);

  const handleSaveConfig = () => {
    if (!apiKey) {
      setErrorMsg('API密钥（API Key）不能为空');
      return;
    }
    const config: AIConfig = { provider, baseUrl, model, apiKey };
    localStorage.setItem('riddle_ai_config', JSON.stringify(config));
    setIsConfigSaved(true);
    setErrorMsg('');
  };

  const handleClearConfig = () => {
    localStorage.removeItem('riddle_ai_config');
    setProvider('OpenAI-Compatible');
    setBaseUrl('https://api.openai.com/v1');
    setModel('gpt-3.5-turbo');
    setApiKey('');
    setIsConfigSaved(false);
    setErrorMsg('');
  };

  const handleEnter = async () => {
    setErrorMsg('');
    
    // If custom config is saved, we don't strictly require a system key
    if (isConfigSaved) {
      onEnterDiary(key); // Enter directly
      return;
    }

    if (!key.trim()) {
      setErrorMsg('日记本紧紧闭合着。你需要输入一个正确的魔法钥匙才能将其唤醒。');
      return;
    }

    setIsValidating(true);
    try {
      const response = await fetch('/api/keys/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: key.trim() })
      });
      const data = await response.json();
      if (data.valid) {
        // Save key to local storage for convenience
        localStorage.setItem('riddle_diary_key', key.trim());
        onEnterDiary(key.trim());
      } else {
        setErrorMsg(data.error || '魔法验证失败，这似乎不是一把正确的日记本钥匙。');
      }
    } catch (e) {
      setErrorMsg('连接霍格沃茨服务器失败。请检查网络。');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#2d1e17] flex items-center justify-center p-4 md:p-8 overflow-y-auto font-serif selection:bg-[#3e2723]/30">
      
      {/* Immersive Book Container */}
      <div className="relative w-full max-w-5xl min-h-[650px] bg-[#f4ecd8] border-[12px] md:border-[16px] border-[#3e2723] rounded shadow-2xl flex flex-col md:flex-row shadow-[inset_0_0_100px_rgba(0,0,0,0.15)] overflow-hidden">
        
        {/* LEFT PAGE: The Narrative & Context */}
        <div className="w-full md:w-1/2 p-6 md:p-12 border-b md:border-b-0 md:border-r border-[#d4c8a8] flex flex-col justify-between">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-[#1a1a1a] leading-tight mb-4 border-b-2 border-[#1a1a1a] pb-3 font-cinzel tracking-wider">
              哈利波特的神奇日记本
            </h1>
            
            <div className="space-y-4 text-[#3e2723] italic leading-relaxed opacity-90 text-sm md:text-base">
              <p>
                “小哈利波特在汤姆里德尔的笔记上写字，停笔等一会儿，刚写下去的字会慢慢消失。”
              </p>
              <p>
                “一行新的手写体从纸面上浮出来，像是另一头的汤姆里德尔给哈利的回信。”
              </p>
            </div>
          </div>

          {/* Admin Access Section */}
          <div className="mt-8 pt-6 border-t border-[#d4c8a8]">
            <h3 className="text-xs uppercase tracking-widest text-[#8b4513] font-bold mb-3">
              后台入口 / Admin Access
            </h3>
            <p className="text-xs text-[#5c4635] leading-relaxed mb-4">
              如果您是魔法管理员，请前往管理后台生成、查看或销毁分发的日记本密钥（Key）。
            </p>
            <button
              onClick={onOpenAdmin}
              className="px-4 py-2 bg-[#3e2723] text-[#f4ecd8] hover:bg-black text-[11px] font-bold uppercase rounded tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              管理后台登录 &rarr;
            </button>
          </div>
        </div>

        {/* RIGHT PAGE: Interaction & Config */}
        <div className="w-full md:w-1/2 p-6 md:p-12 flex flex-col justify-between bg-[#fdf6e3] bg-[radial-gradient(circle_at_center,_transparent_0%,_rgba(0,0,0,0.02)_100%)] relative">
          
          {/* Key Entry & Entry Button */}
          <div className="flex-1 flex flex-col justify-center items-center text-center py-6">
            <div className="w-full max-w-xs mb-6">
              <label className="block text-xs uppercase tracking-[0.15em] text-[#8b4513] mb-2 font-bold flex items-center justify-center gap-1.5">
                <Key className="w-3.5 h-3.5" />
                请输入日记本密钥 (Key)
              </label>
              
              <input
                type="text"
                placeholder={isConfigSaved ? "已启用自定义AI（可选填）" : "例如: RIDDLE-MAGI-9999"}
                value={key}
                onChange={(e) => setKey(e.target.value)}
                className="w-full bg-transparent border-2 border-[#c0b283] rounded px-4 py-2.5 text-center text-lg text-[#1a1a1a] focus:outline-none focus:border-[#3e2723] placeholder:italic placeholder:opacity-30 placeholder:text-xs"
              />

              {errorMsg && (
                <div className="mt-2 text-xs text-red-800 bg-red-100/60 border border-red-200 rounded px-2 py-1.5 text-left flex items-start gap-1.5 animate-pulse">
                  <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>

            <button
              id="enter-diary-btn"
              disabled={isValidating}
              onClick={handleEnter}
              className="px-8 py-3.5 bg-[#1a472a] text-white rounded shadow-lg hover:bg-[#0e2918] transition-all flex flex-col items-center group cursor-pointer disabled:opacity-50"
            >
              {isValidating ? (
                <>
                  <span className="text-lg tracking-widest flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    正在吟唱咒语...
                  </span>
                </>
              ) : (
                <>
                  <span className="text-lg tracking-widest font-bold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                    进入神奇的日记本
                  </span>
                  <span className="text-[9px] opacity-65 mt-1 uppercase tracking-widest">
                    Enter Tom Riddle's Diary
                  </span>
                </>
              )}
            </button>
          </div>

          {/* AI Configuration Panel */}
          <div className="p-5 bg-[#efe4c9] border-t-4 border-[#3e2723] rounded-t-md shadow-inner">
            <h3 className="text-xs font-bold text-[#3e2723] mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-amber-700" /> 配置AI模型 / AI CONFIGURATION</span>
              {isConfigSaved && <span className="text-[10px] text-[#1a472a] font-semibold">● 已保存</span>}
            </h3>

            <div className="space-y-2.5 text-xs">
              {/* Provider Selection */}
              <div className="flex gap-2">
                <div className="w-1/2">
                  <label className="block text-[10px] text-[#8b4513] mb-0.5">提供商 Provider</label>
                  <select
                    value={provider}
                    onChange={(e) => {
                      setProvider(e.target.value);
                      if (e.target.value === 'Gemini') {
                        setBaseUrl('');
                        setModel('gemini-3.6-flash');
                      } else if (e.target.value === 'DeepSeek') {
                        setBaseUrl('https://api.deepseek.com/v1');
                        setModel('deepseek-chat');
                      } else {
                        setBaseUrl('https://api.openai.com/v1');
                        setModel('gpt-3.5-turbo');
                      }
                    }}
                    className="w-full bg-white/70 border border-[#d4c8a8] rounded px-2 py-1 text-xs focus:outline-none"
                  >
                    <option value="OpenAI-Compatible">OpenAI 兼容</option>
                    <option value="DeepSeek">DeepSeek 官方</option>
                    <option value="Gemini">Gemini (自备Key)</option>
                  </select>
                </div>

                <div className="w-1/2">
                  <label className="block text-[10px] text-[#8b4513] mb-0.5">模型 MODEL</label>
                  <input
                    type="text"
                    placeholder="如 gpt-3.5-turbo"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full bg-white/70 border border-[#d4c8a8] rounded px-2 py-1 text-xs focus:outline-none text-[#1a1a1a]"
                  />
                </div>
              </div>

              {/* Base URL */}
              {provider !== 'Gemini' && (
                <div>
                  <label className="block text-[10px] text-[#8b4513] mb-0.5">接口地址 BASE_URL</label>
                  <input
                    type="text"
                    placeholder="如 https://api.openai.com/v1"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    className="w-full bg-white/70 border border-[#d4c8a8] rounded px-2 py-1 text-xs focus:outline-none text-[#1a1a1a]"
                  />
                </div>
              )}

              {/* API Key */}
              <div>
                <label className="block text-[10px] text-[#8b4513] mb-0.5">密钥 API_KEY</label>
                <div className="relative">
                  <input
                    type={showApiKey ? "text" : "password"}
                    placeholder="请输入服务商密钥"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full bg-white/70 border border-[#d4c8a8] rounded pl-2 pr-8 py-1 text-xs focus:outline-none text-[#1a1a1a]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8b4513] hover:text-black"
                  >
                    {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Config Actions */}
              <div className="flex justify-end gap-2 pt-1">
                {isConfigSaved && (
                  <button
                    onClick={handleClearConfig}
                    className="px-2.5 py-1 border border-red-800 text-red-800 text-[10px] rounded uppercase font-bold hover:bg-red-800 hover:text-white transition-colors cursor-pointer"
                  >
                    清除配置
                  </button>
                )}
                <button
                  onClick={handleSaveConfig}
                  className="px-3 py-1 bg-[#3e2723] text-[#f4ecd8] text-[10px] rounded uppercase font-bold hover:bg-black transition-colors cursor-pointer"
                >
                  保存配置
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Center Fold Spine */}
        <div className="absolute left-1/2 top-0 bottom-0 w-[2px] bg-black opacity-10 -translate-x-1/2 hidden md:block"></div>
        <div className="absolute left-1/2 top-0 bottom-0 w-[40px] bg-gradient-to-r from-transparent via-black/5 to-transparent -translate-x-1/2 pointer-events-none hidden md:block"></div>
      </div>

    </div>
  );
}
