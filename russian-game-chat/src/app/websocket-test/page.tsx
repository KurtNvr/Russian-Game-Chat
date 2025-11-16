'use client';

import { WebSocketTest } from '@/components/dev/websocket-test';
import { ChatArea } from '@/components/chat/chat-area';
import { useChatStore } from '@/stores/chat-store';
import { useEffect } from 'react';

const testChannels = [
  { id: 'test-1', name: 'test-channel', type: 'text' as const, position: 1 },
];

export default function WebSocketTestPage() {
  const { setCurrentChannel, setChannels } = useChatStore();

  useEffect(() => {
    setChannels(testChannels);
    setCurrentChannel(testChannels[0]);
  }, [setCurrentChannel, setChannels]);

  return (
    <div className="min-h-screen bg-gray-900 p-4">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <ChatArea />
        </div>
        <div>
          <WebSocketTest />
        </div>
      </div>
    </div>
  );
}