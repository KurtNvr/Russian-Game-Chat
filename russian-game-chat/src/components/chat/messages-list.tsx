'use client';

import { useEffect, useRef } from 'react';
import { useChatStore } from '@/stores/chat-store';
import { ScrollArea } from '@/components/ui/scroll-area';

export function MessagesList() {
  const { currentChannel, messages, isLoadingMessages } = useChatStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const channelMessages = currentChannel ? messages[currentChannel.id] || [] : [];

  // Автопрокрутка к новым сообщениям
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    });
  }, [channelMessages]);

  // Преобразуем timestamp в Date объект
  const getMessageDate = (timestamp: any): Date => {
    if (timestamp instanceof Date) {
      return timestamp;
    }
    if (typeof timestamp === 'string') {
      return new Date(timestamp);
    }
    if (typeof timestamp === 'number') {
      return new Date(timestamp);
    }
    return new Date(); // fallback
  };

  const formatTime = (timestamp: any) => {
    const date = getMessageDate(timestamp);
    return date.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (timestamp: any) => {
    const date = getMessageDate(timestamp);
    const now = new Date();

    if (now.toDateString() === date.toDateString()) {
      return 'Сегодня';
    }

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (yesterday.toDateString() === date.toDateString()) {
      return 'Вчера';
    }

    return date.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  // Стабильный ключ для сообщений
  const getStableMessageKey = (message: any) => {
    const timestamp = getMessageDate(message.timestamp);
    return `${message.id}-${timestamp.getTime()}`;
  };

  if (!currentChannel) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        Выберите канал для просмотра сообщений
      </div>
    );
  }

  if (isLoadingMessages) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-gray-400">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Загрузка сообщений...</p>
        </div>
      </div>
    );
  }

  if (channelMessages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-gray-400">
          <div className="w-16 h-16 bg-gray-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="font-semibold text-white mb-1">Нет сообщений</h3>
          <p className="text-sm">Будьте первым, кто напишет в #{currentChannel.name}!</p>
        </div>
      </div>
    );
  }

  return (
    <ScrollArea className="flex-1">
      <div className="p-4 space-y-6">
        {channelMessages.map((message, index) => {
          const currentDate = getMessageDate(message.timestamp);
          const prevDate = index > 0 ? getMessageDate(channelMessages[index - 1].timestamp) : null;

          const showDate = index === 0 ||
            (prevDate && formatDate(prevDate) !== formatDate(currentDate));

          return (
            <div key={getStableMessageKey(message)}>
              {/* Разделитель даты */}
              {showDate && (
                <div className="flex items-center justify-center my-4">
                  <div className="bg-gray-600 px-3 py-1 rounded-full text-xs text-gray-300">
                    {formatDate(currentDate)}
                  </div>
                </div>
              )}

              {/* Сообщение */}
              <div className="flex gap-3 hover:bg-gray-750/50 p-2 rounded-lg transition-colors group">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">
                  {message.authorName?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-white text-sm">
                      {message.authorName}
                    </span>
                    <span className="text-xs text-gray-400">
                      {formatTime(currentDate)}
                    </span>
                    {message.edited && (
                      <span className="text-xs text-gray-500">(изменено)</span>
                    )}
                  </div>
                  <div className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
                    {message.content}
                  </div>

                  {/* Реакции */}
                  {message.reactions && message.reactions.length > 0 && (
                    <div className="flex gap-1 mt-2">
                      {message.reactions.map((reaction, idx) => (
                        <button
                          key={`${message.id}-reaction-${idx}`}
                          className="flex items-center gap-1 bg-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-500 transition-colors"
                        >
                          <span>{reaction.emoji}</span>
                          <span className="text-gray-300">{reaction.users.length}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Действия с сообщением (при наведении) */}
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                  <button className="p-1 text-gray-400 hover:text-white hover:bg-gray-600 rounded text-sm">
                    😊
                  </button>
                  <button className="p-1 text-gray-400 hover:text-white hover:bg-gray-600 rounded text-sm">
                    ⋮
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>
    </ScrollArea>
  );
}