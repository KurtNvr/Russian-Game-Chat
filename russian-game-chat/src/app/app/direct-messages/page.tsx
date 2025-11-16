'use client';

import { useState, useEffect } from 'react';
import { ConversationsList } from '@/components/direct-messages/conversations-list';
import { DirectChat } from '@/components/direct-messages/direct-chat';
import { useDirectMessagesStore } from '@/stores/direct-messages-store';
import { useDirectMessagesWebSocket } from '@/hooks/use-direct-messages-websocket';

export default function DirectMessagesPage() {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const { loadConversations } = useDirectMessagesStore();

  // Инициализация WebSocket для приватных сообщений
  useDirectMessagesWebSocket();

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const handleSelectConversation = (userId: string) => {
    setSelectedUserId(userId);
  };

  return (
    <div className="flex-1 flex">
      <ConversationsList
        onSelectConversation={handleSelectConversation}
        selectedUserId={selectedUserId}
      />
      {selectedUserId ? (
        <DirectChat userId={selectedUserId} />
      ) : (
        <div className="flex-1 flex items-center justify-center bg-gray-700">
          <div className="text-center text-gray-400">
            <div className="w-24 h-24 mx-auto mb-4 bg-gray-600 rounded-full flex items-center justify-center">
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-2">Выберите беседу</h3>
            <p>Начните общение с другом</p>
          </div>
        </div>
      )}
    </div>
  );
}