// src/components/ui/connection-status.tsx
'use client';

import { useVoiceStore } from '@/stores/voice-store';

export function ConnectionStatus() {
  const { isConnected, isConnecting } = useVoiceStore();

  return (
    <div className="flex items-center space-x-2">
      <div className={`w-2 h-2 rounded-full ${
        isConnected ? 'bg-green-500' :
        isConnecting ? 'bg-yellow-500' : 'bg-red-500'
      }`} />
      <span className="text-sm text-gray-400">
        {isConnected ? 'Подключено' :
         isConnecting ? 'Подключение...' : 'Отключено'}
      </span>
    </div>
  );
}