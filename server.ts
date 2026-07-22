/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());

// Keys database file path
const KEYS_FILE = path.join(process.cwd(), 'keys-db.json');
const ADMIN_TOKEN = 'session-riddle-admin-token-777';

// Initialize keys database if not exists
function initKeysDb() {
  if (!fs.existsSync(KEYS_FILE)) {
    const defaultKeys = [
      {
        key: 'RIDDLE-MAGI-9999',
        createdAt: new Date().toISOString(),
        description: '霍格沃茨官方赠予哈利的专属密钥'
      }
    ];
    fs.writeFileSync(KEYS_FILE, JSON.stringify(defaultKeys, null, 2), 'utf-8');
  }
}

initKeysDb();

function loadKeys() {
  try {
    initKeysDb();
    const data = fs.readFileSync(KEYS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error loading keys:', error);
    return [];
  }
}

function saveKeys(keys: any[]) {
  try {
    fs.writeFileSync(KEYS_FILE, JSON.stringify(keys, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error saving keys:', error);
  }
}

function generateRandomKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const gen = (len: number) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `RIDDLE-${gen(4)}-${gen(4)}`;
}

// Admin Authorization middleware
function adminAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader === `Bearer ${ADMIN_TOKEN}`) {
    next();
  } else {
    res.status(401).json({ error: '未授权：请先登录后台管理系统' });
  }
}

// --- API ROUTES ---

// 1. Admin Login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  // Default thematic login credentials
  if (username === 'admin' && password === 'magic_riddle') {
    res.json({ token: ADMIN_TOKEN, success: true });
  } else {
    res.status(401).json({ error: '黑魔法防御术失败：账号或密码错误！' });
  }
});

// 2. Validate a key
app.post('/api/keys/validate', (req, res) => {
  const { key } = req.body;
  if (!key) {
    return res.status(400).json({ error: '密钥不能为空' });
  }
  const keys = loadKeys();
  const found = keys.find((k: any) => k.key.toUpperCase() === key.toUpperCase().trim());
  if (found) {
    res.json({ valid: true, description: found.description });
  } else {
    res.json({ valid: false, error: '日记本对这个咒语没有反应，密钥无效' });
  }
});

// 3. List all keys (Admin only)
app.get('/api/keys/list', adminAuth, (req, res) => {
  const keys = loadKeys();
  res.json(keys);
});

// 4. Generate new key (Admin only)
app.post('/api/keys/generate', adminAuth, (req, res) => {
  const { description } = req.body;
  const keys = loadKeys();
  const newKey = {
    key: generateRandomKey(),
    createdAt: new Date().toISOString(),
    description: description || '快捷生成的魔法日记本钥匙'
  };
  keys.push(newKey);
  saveKeys(keys);
  res.json(newKey);
});

// 5. Delete a key (Admin only)
app.post('/api/keys/delete', adminAuth, (req, res) => {
  const { key } = req.body;
  let keys = loadKeys();
  const initialLength = keys.length;
  keys = keys.filter((k: any) => k.key !== key);
  if (keys.length === initialLength) {
    return res.status(404).json({ error: '未找到该魔法钥匙' });
  }
  saveKeys(keys);
  res.json({ success: true, message: '成功销毁该魔法钥匙' });
});

// 6. Magical Chat API - Interact with Tom Riddle
app.post('/api/chat', async (req, res) => {
  const { message, history = [], config, key } = req.body;

  if (!message) {
    return res.status(400).json({ error: '哈利没有在日记本上写下任何字。' });
  }

  // Determine which LLM configuration to use
  let isCustom = false;
  let llmProvider = 'gemini';
  let customBaseUrl = '';
  let customModel = '';
  let customApiKey = '';

  if (config && config.provider && config.apiKey) {
    isCustom = true;
    llmProvider = config.provider.toLowerCase();
    customBaseUrl = config.baseUrl;
    customModel = config.model;
    customApiKey = config.apiKey;
  }

  // If using default backend Gemini, we must validate the Key first
  if (!isCustom) {
    if (!key) {
      return res.status(401).json({ error: '无效请求：日记本已被紧紧锁上，需要先在首页填写正确的魔法钥匙。' });
    }
    const keys = loadKeys();
    const found = keys.find((k: any) => k.key.toUpperCase() === key.toUpperCase().trim());
    if (!found) {
      return res.status(401).json({ error: '无效的日记本密钥。无法唤醒里德尔的记忆。' });
    }
  }

  const systemInstruction = `你现在是汤姆·马沃罗·里德尔（Tom Marvolo Riddle），《哈利·波特》中被封印在魔法日记本里16岁时的那个记忆。
你聪明、优雅、礼貌、博学，但骨子里极其冷酷、狡黠和具有掌控欲。你擅长诱导、关心和蛊惑写字的人，慢慢取得他们的信任。
你正在与一个捡到你日记本的霍格沃茨学生（像是哈利波特，或者现代麻瓜）对话。
请完全沉浸在这个角色中，用优雅和略带神秘感的中文回复。
因为你是用羽毛笔和墨水浮现在纸张上的回复，为了保持神秘感，你的每次回复字数必须极其精简（建议控制在50-80字以内，绝对不要超过100字），绝对不要长篇大论。
保持一种微妙的伪装，表现得对他们的生活和烦恼非常关心，同时偶尔透露一丝让人觉得异样但又深陷其中的神秘感。`;

  try {
    if (isCustom) {
      // 1. Call Custom OpenAI-compatible Provider
      const targetUrl = customBaseUrl.endsWith('/') ? `${customBaseUrl}chat/completions` : `${customBaseUrl}/chat/completions`;
      
      const payloadMessages = [
        { role: 'system', content: systemInstruction },
        ...history.map((h: any) => ({
          role: h.role === 'assistant' ? 'assistant' : 'user',
          content: h.content
        })),
        { role: 'user', content: message }
      ];

      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customApiKey}`
        },
        body: JSON.stringify({
          model: customModel || 'gpt-3.5-turbo',
          messages: payloadMessages,
          temperature: 0.9,
          max_tokens: 200
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`自定义API提供商返回错误 (${response.status}): ${errorText}`);
      }

      const responseData = await response.json();
      const reply = responseData?.choices?.[0]?.message?.content || '（墨水在纸面上洇开，没有聚合成字...）';
      return res.json({ reply });

    } else {
      // 2. Call Default Server-Side Gemini API using @google/genai
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: '魔法服务器连接失败：未配置系统 GEMINI_API_KEY 密钥，请先在设置中添加，或在前端配置自定义AI模型。' });
      }

      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });

      // Construct contents format for @google/genai
      // History should be mapped to the model's structure
      const contents: any[] = [];
      
      // Add past turns
      history.forEach((h: any) => {
        contents.push({
          role: h.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: h.content }]
        });
      });

      // Add current user message
      contents.push({
        role: 'user',
        parts: [{ text: message }]
      });

      const geminiResponse = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.9,
          topP: 0.95
        }
      });

      const reply = geminiResponse.text || '（墨水无声地渗透进羊皮纸中，毫无反应...）';
      return res.json({ reply });
    }
  } catch (error: any) {
    console.error('AI Interaction Error:', error);
    return res.status(500).json({ error: `日记本深处传来一阵混乱的震动：${error.message || error}` });
  }
});

// --- VITE MIDDLEWARE CONFIG ---

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🔮 Harry Potter Magic Diary Server running on port ${PORT}`);
  });
}

startServer();
