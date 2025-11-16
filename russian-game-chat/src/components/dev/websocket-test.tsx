'use client';

import { Button } from '@/components/ui/button';
import { useWebSocket } from '@/hooks/use-websocket';
import { useChatStore } from '@/stores/chat-store';
import { useAuthStore } from '@/stores/auth-store';

export function WebSocketTest() {
  const { sendChatMessage, isConnected, connectionStatus } = useWebSocket();
  const { currentChannel } = useChatStore();
  const { user } = useAuthStore();

  const sendTestMessage = () => {
    if (!currentChannel || !user) return;

    const testMessages = [
      "Привет всем! 👋",
      "Как дела?",
      "Тестируем WebSocket чат 🚀",
      "Сообщение в реальном времени!",
      "Работает отлично! 🎉"
    ];

    const randomMessage = testMessages[Math.floor(Math.random() * testMessages.length)];
    sendChatMessage(currentChannel.id, randomMessage);
  };

  const simulateOtherUser = () => {
    if (!currentChannel) return;

    const demoMessage = {
      id: `demo-${Date.now()}`,
      content: "Это сообщение от другого пользователя! 👤",
      authorId: 'other-user',
      authorName: 'DemoUser',
      channelId: currentChannel.id,
      timestamp: new Date(),
      user: {
        id: 'other-user',
        username: 'DemoUser'
      }
    };

    useChatStore.getState().addMessage(demoMessage);
  };

  return (
    <div className="p-4 border rounded-lg bg-gray-800 border-gray-700">
      <h3 className="font-semibold mb-3 text-white">WebSocket Тест</h3>
      <div className="space-y-3">
        <div className="text-sm">
          Статус: <span className={isConnected ? 'text-green-400' : 'text-red-400'}>
            {connectionStatus}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <Button
            onClick={sendTestMessage}
            disabled={!isConnected || !currentChannel}
            size="sm"
            variant="default"
          >
            Отправить тестовое сообщение
          </Button>

          <Button
            onClick={simulateOtherUser}
            disabled={!currentChannel}
            variant="outline"
            size="sm"
          >
            Симулировать другого пользователя
          </Button>
        </div>

        <div className="text-xs text-gray-400">
          {!isConnected && (
            <p>⚠️ WebSocket отключен. Сообщения сохраняются локально.</p>
          )}
          <p>Откройте вторую вкладку для тестирования real-time!</p>
        </div>
      </div>
    </div>
  );
}