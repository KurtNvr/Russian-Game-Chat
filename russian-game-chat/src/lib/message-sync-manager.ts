'use client';

import { useChatStore } from '@/stores/chat-store';
import { Message } from '@/types/chat';

class MessageSyncManager {
  private static instance: MessageSyncManager;
  private broadcastChannel: BroadcastChannel | null = null;
  private processedMessages = new Set<string>();

  private constructor() {
    if (typeof window !== 'undefined') {
      this.broadcastChannel = new BroadcastChannel('chat_messages_sync');
      this.setupListeners();
    }
  }

  static getInstance(): MessageSyncManager {
    if (!MessageSyncManager.instance) {
      MessageSyncManager.instance = new MessageSyncManager();
    }
    return MessageSyncManager.instance;
  }

  private setupListeners() {
    if (!this.broadcastChannel) return;

    this.broadcastChannel.onmessage = (event) => {
      if (event.data.type === 'NEW_MESSAGE') {
        this.handleIncomingMessage(event.data.message, event.data.source);
      }
    };
  }

  private handleIncomingMessage(message: Message, source: string) {
    if (this.processedMessages.has(message.id)) {
      return;
    }

    this.processedMessages.add(message.id);

    if (this.processedMessages.size > 1000) {
      const array = Array.from(this.processedMessages);
      this.processedMessages = new Set(array.slice(-500));
    }

    const store = useChatStore.getState();
    const currentMessages = store.messages[message.channelId] || [];

    const existsInStore = currentMessages.some(msg => msg.id === message.id);
    if (!existsInStore) {
      store.addMessage(message);
    }

    if (this.broadcastChannel && source !== 'broadcast') {
      this.broadcastChannel.postMessage({
        type: 'NEW_MESSAGE',
        message: message,
        source: 'broadcast'
      });
    }
  }

  sendMessage(message: Message, source: 'self' | 'websocket' = 'self') {
    this.processedMessages.add(message.id);

    const store = useChatStore.getState();
    const currentMessages = store.messages[message.channelId] || [];
    const existsInStore = currentMessages.some(msg => msg.id === message.id);

    if (!existsInStore) {
      store.addMessage(message);
    }

    if (this.broadcastChannel && source === 'self') {
      this.broadcastChannel.postMessage({
        type: 'NEW_MESSAGE',
        message: message,
        source: 'broadcast'
      });
    }
  }

  cleanup() {
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
    }
    this.processedMessages.clear();
  }
}

export const messageSyncManager = MessageSyncManager.getInstance();