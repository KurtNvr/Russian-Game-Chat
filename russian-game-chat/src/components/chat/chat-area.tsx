'use client';

import { useState, useRef, useEffect } from 'react';
import { useWebSocketSync } from '@/hooks/use-websocket-sync';
import { useChatStore } from '@/stores/chat-store';
import { useAuthStore } from '@/stores/auth-store';
import { ConnectionStatus } from '@/components/ui/connection-status';
import { MessagesList } from './messages-list';
import { MessageInput } from './message-input';
import { TypingIndicator } from './typing-indicator';

export function ChatArea() {
  const {
    isConnected,
    connectionStatus,
    sendTypingStart,
    sendTypingStop,
    subscribeToChannel,
    unsubscribeFromChannel
  } = useWebSocketSync();

  const {
    currentChannel,
    messages,
    typingUsers,
    setTypingUser,
    getTypingUsers
  } = useChatStore();

  const { user } = useAuthStore();

  const [localTyping, setLocalTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Подписка/отписка от канала при изменении
  useEffect(() => {
    if (currentChannel && isConnected) {
      subscribeToChannel(currentChannel.id);
      console.log(`✅ Subscribed to channel: ${currentChannel.id}`);
    }

    return () => {
      if (currentChannel && isConnected) {
        unsubscribeFromChannel(currentChannel.id);
        console.log(`✅ Unsubscribed from channel: ${currentChannel.id}`);
      }
    };
  }, [currentChannel, isConnected, subscribeToChannel, unsubscribeFromChannel]);

  // Обработка индикатора печатания
  const handleTypingStart = () => {
    if (!currentChannel || !user || localTyping) return;

    setLocalTyping(true);
    setTypingUser(user.id, user.username, true);
    sendTypingStart(currentChannel.id);

    // Сбрасываем предыдущий таймер
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Устанавливаем таймер для автоматической остановки
    typingTimeoutRef.current = setTimeout(() => {
      handleTypingStop();
    }, 3000);
  };

  const handleTypingStop = () => {
    if (!currentChannel || !user || !localTyping) return;

    setLocalTyping(false);
    setTypingUser(user.id, user.username, false);
    sendTypingStop(currentChannel.id);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  // Очистка при размонтировании
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (localTyping && currentChannel && user) {
        handleTypingStop();
      }
    };
  }, [currentChannel, user]);

  if (!currentChannel) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-700">
        <div className="text-center text-gray-400">
          <div className="w-16 h-16 bg-gray-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <p>Выберите канал для начала общения</p>
        </div>
      </div>
    );
  }

  const channelMessages = messages[currentChannel.id] || [];
  const currentTypingUsers = getTypingUsers(currentChannel.id);

  return (
    <div className="flex-1 flex flex-col bg-gray-700">
      {/* Статус подключения */}
      <div className="px-4 py-2 border-b border-gray-600 bg-gray-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-gray-400">#</span>
            <h2 className="font-semibold text-white">{currentChannel.name}</h2>
          </div>
          <ConnectionStatus
            status={connectionStatus}
            isConnected={isConnected}
          />
        </div>

        {/* Информация о канале */}
        <div className="flex items-center space-x-4 mt-1 text-xs text-gray-400">
          <span>{channelMessages.length} сообщений</span>
          <span>•</span>
          <span>Текстовый канал</span>
        </div>
      </div>

      {/* Область сообщений */}
      <div className="flex-1 flex flex-col">
        {/* Список сообщений */}
        <div className="flex-1 overflow-hidden">
          <MessagesList />
        </div>

        {/* Индикатор печатания */}
        {currentTypingUsers.length > 0 && (
          <div className="px-4 py-2 border-t border-gray-600 bg-gray-750">
            <TypingIndicator users={currentTypingUsers} />
          </div>
        )}
      </div>

      {/* Поле ввода сообщения */}
      <div className="border-t border-gray-600 bg-gray-800">
        <MessageInput
          onTypingStart={handleTypingStart}
          onTypingStop={handleTypingStop}
          disabled={!isConnected}
        />
      </div>
    </div>
  );
}