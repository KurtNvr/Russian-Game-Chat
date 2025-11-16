import React, { useEffect, useState } from 'react';
import { useVoiceStore } from '@/stores/voice-store';

export const VoiceConnectionStatus: React.FC = () => {
  const { connectionState, initialize } = useVoiceStore();
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    // Авто-инициализация при монтировании
    const init = async () => {
      try {
        await initialize('dev-user-' + Date.now());
        setInitialized(true);
      } catch (error) {
        console.error('Failed to initialize voice service:', error);
      }
    };

    init();
  }, []);

  const getStatusColor = () => {
    switch (connectionState) {
      case 'connected': return 'bg-green-500';
      case 'connecting': return 'bg-yellow-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="fixed bottom-4 right-4 p-3 bg-white border rounded-lg shadow-lg z-50">
      <div className="flex items-center gap-2">
        <div className={`w-3 h-3 rounded-full ${getStatusColor()}`}></div>
        <span className="text-sm font-medium">
          Voice: {connectionState}
        </span>
      </div>
      {!initialized && (
        <div className="text-xs text-gray-500 mt-1">Initializing...</div>
      )}
    </div>
  );
};