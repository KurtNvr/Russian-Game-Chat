'use client';

import { useEffect } from 'react';
import { useWebSocket } from './use-websocket';
import { useChatStore } from '@/stores/chat-store';

export function useWebSocketSync() {
  const {
    isConnected,
    connectionStatus,
    subscribeToChannel,
    unsubscribeFromChannel,
    sendTypingStart,
    sendTypingStop
  } = useWebSocket();

  const { currentChannel } = useChatStore();

  // Тихая подписка/отписка - без лишних логов
  useEffect(() => {
    if (currentChannel && isConnected) {
      subscribeToChannel(currentChannel.id);
    }

    return () => {
      if (currentChannel && isConnected) {
        unsubscribeFromChannel(currentChannel.id);
      }
    };
  }, [currentChannel, isConnected, subscribeToChannel, unsubscribeFromChannel]);

  // Заглушки для отключенного состояния
  const silentSubscribe = isConnected ? subscribeToChannel : () => {};
  const silentUnsubscribe = isConnected ? unsubscribeFromChannel : () => {};
  const silentTypingStart = isConnected ? sendTypingStart : () => {};
  const silentTypingStop = isConnected ? sendTypingStop : () => {};

  return {
    isConnected,
    connectionStatus,
    subscribeToChannel: silentSubscribe,
    unsubscribeFromChannel: silentUnsubscribe,
    sendTypingStart: silentTypingStart,
    sendTypingStop: silentTypingStop
  };
}