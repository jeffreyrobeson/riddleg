/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  vanished?: boolean;
}

export interface AIConfig {
  provider: string;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export interface KeyInfo {
  key: string;
  createdAt: string;
  description: string;
}
