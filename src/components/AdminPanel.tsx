/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Key, ShieldCheck, Trash2, KeyRound, Plus, LogOut, ArrowLeft, Lock, User, FileText, Check } from 'lucide-react';
import { KeyInfo } from '../types';

interface AdminPanelProps {
  onClose: () => void;
}

export default function AdminPanel({ onClose }: AdminPanelProps) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('magic_riddle');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Key management state
  const [keysList, setKeysList] = useState<KeyInfo[]>([]);
  const [newDesc, setNewDesc] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Check login on load
  useEffect(() => {
    const savedToken = localStorage.getItem('riddle_admin_token');
    if (savedToken) {
      setIsLoggedIn(true);
      fetchKeysList(savedToken);
    }
  }, []);

  const fetchKeysList = async (token: string) => {
    try {
      const response = await fetch('/api/keys/list', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setKeysList(data);
      } else {
        // Token might have expired
        handleLogout();
      }
    } catch (e) {
      console.error('Failed to fetch keys:', e);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoggingIn(true);

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      
      const data = await response.json();
      if (response.ok && data.token) {
        localStorage.setItem('riddle_admin_token', data.token);
        setIsLoggedIn(true);
        fetchKeysList(data.token);
      } else {
        setErrorMsg(data.error || '登录失败：身份验证不通过');
      }
    } catch (err) {
      setErrorMsg('无法建立魔法连接，后台无响应');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('riddle_admin_token');
    setIsLoggedIn(false);
    setKeysList([]);
  };

  const handleGenerateKey = async () => {
    const token = localStorage.getItem('riddle_admin_token');
    if (!token) return;

    setIsGenerating(true);
    try {
      const response = await fetch('/api/keys/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ description: newDesc.trim() || '快捷生成的魔法日记本钥匙' })
      });

      if (response.ok) {
        const data = await response.json();
        setKeysList(prev => [...prev, data]);
        setNewDesc('');
      } else {
        alert('生成钥匙失败，请尝试重新登录');
      }
    } catch (e) {
      alert('网络连接错误，无法生成密钥');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeleteKey = async (keyToDelete: string) => {
    const token = localStorage.getItem('riddle_admin_token');
    if (!token) return;

    if (!confirm(`确定要永远销毁钥匙 [${keyToDelete}] 吗？一旦销毁，持有它的哈利波特将无法再次打开日记本。`)) {
      return;
    }

    try {
      const response = await fetch('/api/keys/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ key: keyToDelete })
      });

      if (response.ok) {
        setKeysList(prev => prev.filter(k => k.key !== keyToDelete));
      } else {
        alert('销毁密钥失败');
      }
    } catch (e) {
      alert('网络错误');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#110c0a] text-[#f7ebd0] relative px-4 py-8 flex flex-col items-center justify-center font-sans">
      {/* Background patterns */}
      <div className="absolute inset-0 bg-[radial-gradient(#2d1c15_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none"></div>

      <AnimatePresence mode="wait">
        {!isLoggedIn ? (
          // --- LOGIN INTERFACE ---
          <motion.div 
            key="login"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md bg-[#1a120e] border border-[#4a3525] rounded-xl p-8 shadow-2xl relative"
          >
            <button 
              onClick={onClose}
              className="absolute top-4 left-4 text-[#8c745c] hover:text-[#f7ebd0] flex items-center gap-1 text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> 返回主页
            </button>

            <div className="text-center mt-6 mb-8">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#2d1b13] border border-[#8c6d48] text-[#d4af37] mb-3">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold font-cinzel text-transparent bg-clip-text bg-gradient-to-r from-[#e3c285] to-[#f7ebd0]">
                魔法日记本后台登录
              </h2>
              <p className="text-xs text-[#8c745c] mt-1">管理系统密钥以分发进入权限</p>
            </div>

            {errorMsg && (
              <div className="bg-[#2b1616] border border-[#a84444] text-[#f2a1a1] p-3 rounded-lg text-xs mb-6 text-center">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#8c745c] mb-1.5 uppercase tracking-wider">
                  账号 Username
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8c745c]" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-[#130d0a] border border-[#4a3525] focus:border-[#8c6d48] text-[#f7ebd0] rounded-lg pl-10 pr-4 py-2.5 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8c745c] mb-1.5 uppercase tracking-wider">
                  密码 Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8c745c]" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#130d0a] border border-[#4a3525] focus:border-[#8c6d48] text-[#f7ebd0] rounded-lg pl-10 pr-4 py-2.5 text-sm focus:outline-none"
                  />
                </div>
              </div>

              {/* Quick Credentials Info Box for testing */}
              <div className="bg-[#211612] border border-[#4a3525] rounded-lg p-3 text-xs text-[#bfa48a] leading-relaxed">
                <span className="font-semibold text-[#d4af37]">🔑 魔法管理员账号提示：</span>
                <p className="mt-1">
                  为了方便快捷管理，预设账号为：
                  <span className="text-[#f7ebd0] font-mono bg-black/40 px-1.5 py-0.5 rounded ml-1">admin</span>
                  ，密码为：
                  <span className="text-[#f7ebd0] font-mono bg-black/40 px-1.5 py-0.5 rounded ml-1">magic_riddle</span>
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3 bg-[#8c6d48] hover:bg-[#a8875e] text-[#130d0a] font-bold text-sm rounded-lg transition duration-200 cursor-pointer"
              >
                {isLoggingIn ? '正在读取记忆魔法...' : '登录魔法后台'}
              </button>
            </form>
          </motion.div>
        ) : (
          // --- ADMIN CONSOLE ---
          <motion.div 
            key="console"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="w-full max-w-3xl bg-[#1a120e] border border-[#4a3525] rounded-xl p-6 md:p-8 shadow-2xl"
          >
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#4a3525] mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#3d271d] border border-[#8c6d48] flex items-center justify-center text-[#d4af37]">
                  <ShieldCheck className="w-5.5 h-5.5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold font-cinzel text-[#f7ebd0] tracking-wide">
                    魔法钥匙（Key）管理后台
                  </h2>
                  <p className="text-xs text-[#8c745c]">在这里可以生成和作废进入日记本的魔法指令</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={onClose}
                  className="px-3.5 py-1.5 bg-[#2a1d17] border border-[#4a3525] text-xs hover:text-white rounded-lg transition"
                >
                  返回主页
                </button>
                <button
                  onClick={handleLogout}
                  className="px-3.5 py-1.5 bg-red-950/30 border border-red-900/50 text-xs text-red-300 hover:bg-red-950/60 rounded-lg transition flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  退出登录
                </button>
              </div>
            </div>

            {/* Main Area divided into: Key Generator Form and Key list */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
              
              {/* Left Column: Generate form */}
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-[#241913] border border-[#4a3525] rounded-xl p-5">
                  <h3 className="text-sm font-bold text-[#f7ebd0] mb-3 flex items-center gap-1.5 pb-2 border-b border-[#3d2c20]">
                    <Plus className="w-4 h-4 text-[#d4af37]" />
                    第一步：生成随机Key值
                  </h3>
                  
                  <div className="space-y-4 text-xs">
                    <div>
                      <label className="block text-[#8c745c] mb-1.5 font-semibold">
                        分配说明 (Key Description)
                      </label>
                      <input
                        type="text"
                        placeholder="例如: 赠予哈利·波特、测试密钥"
                        value={newDesc}
                        onChange={(e) => setNewDesc(e.target.value)}
                        className="w-full bg-[#130d0a] border border-[#4a3525] focus:border-[#8c6d48] text-[#f7ebd0] rounded-lg px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>

                    <button
                      onClick={handleGenerateKey}
                      disabled={isGenerating}
                      className="w-full py-2.5 bg-[#8c6d48] hover:bg-[#a8875e] text-[#130d0a] font-bold text-xs rounded-lg transition duration-200 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      {isGenerating ? '正在凝聚魔法...' : '生成随机 Key'}
                    </button>
                  </div>
                </div>

                <div className="bg-[#191411] border border-[#30221a] rounded-xl p-5 text-xs text-[#8c745c] leading-relaxed">
                  <h4 className="font-semibold text-[#caa783] mb-1.5">🔑 使用说明：</h4>
                  <p>
                    1. 随机生成的Key格式类似于 <code className="text-[#f7ebd0]">RIDDLE-ABCD-EFGH</code>。<br/>
                    2. 复制Key并发放给测试人员，输入此Key即可直接进入神奇日记本页面。<br/>
                    3. 当用户使用魔法Key进入时，系统会自动调取您后台关联的Gemini大模型为您服务。
                  </p>
                </div>
              </div>

              {/* Right Column: Key list */}
              <div className="lg:col-span-3">
                <div className="bg-[#140d0b] border border-[#4a3525] rounded-xl p-5 min-h-[300px] flex flex-col">
                  <h3 className="text-sm font-bold text-[#f7ebd0] mb-3 flex items-center gap-1.5 pb-2 border-b border-[#3d2c20]">
                    <Key className="w-4 h-4 text-[#d4af37]" />
                    魔法钥匙保管箱 ({keysList.length})
                  </h3>

                  {keysList.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center text-[#8c745c] py-12">
                      <FileText className="w-8 h-8 opacity-40 mb-2" />
                      <p className="text-xs">魔法钥匙库空空如也</p>
                      <p className="text-[10px] mt-1">请在左侧指定描述并点击生成</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                      {keysList.map((keyInfo) => (
                        <div 
                          key={keyInfo.key}
                          className="bg-[#211611] hover:bg-[#281b15] border border-[#3d2c20] hover:border-[#8c6d48] rounded-lg p-3 flex items-center justify-between gap-4 transition duration-200"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm font-bold text-[#e3c285] select-all">
                                {keyInfo.key}
                              </span>
                              <button
                                onClick={() => copyToClipboard(keyInfo.key)}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-semibold transition ${
                                  copiedKey === keyInfo.key 
                                    ? 'bg-[#2e523c] text-[#a1f2c2]' 
                                    : 'bg-[#3d271c] hover:bg-[#523526] text-[#caa783] hover:text-white'
                                }`}
                              >
                                {copiedKey === keyInfo.key ? '已复制' : '复制'}
                              </button>
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-[10px] text-[#8c745c]">
                              <span className="truncate max-w-[150px] text-[#bda084]" title={keyInfo.description}>
                                🏷️ {keyInfo.description}
                              </span>
                              <span>•</span>
                              <span>
                                {new Date(keyInfo.createdAt).toLocaleString()}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => handleDeleteKey(keyInfo.key)}
                            title="作废并销毁密钥"
                            className="p-1.5 bg-[#2b1616] hover:bg-red-900 border border-red-950 hover:border-red-600 text-red-400 hover:text-white rounded transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
