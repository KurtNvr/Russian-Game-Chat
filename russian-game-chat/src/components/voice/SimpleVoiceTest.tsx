import React, { useEffect, useState } from 'react';
import { useVoiceStore } from '@/stores/voice-store';

export const SimpleVoiceTest: React.FC = () => {
  const [status, setStatus] = useState<string>('idle');
  const [messages, setMessages] = useState<string[]>([]);
  const [userId] = useState(() => `test-user-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`);
  const [debugInfo, setDebugInfo] = useState<any>({});

  const {
    initialize,
    joinChannel,
    leaveChannel,
    connectionState,
    currentChannel,
    participants,
    voiceService
  } = useVoiceStore();

  useEffect(() => {
    // Авто-инициализация
    const initVoice = async () => {
      try {
        setStatus('initializing');
        addMessage('🎧 Initializing voice service...');
        addMessage(`User ID: ${userId}`);

        // Добавляем отладочную информацию
        setDebugInfo(prev => ({
          ...prev,
          userId,
          timestamp: new Date().toISOString(),
          backendUrl: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080'
        }));

        await initialize(userId);
        setStatus('initialized');
        addMessage('✅ Voice service initialized successfully');

        setDebugInfo(prev => ({
          ...prev,
          initialized: true,
          voiceService: !!voiceService
        }));

      } catch (error) {
        setStatus('error');
        const errorMessage = getErrorMessage(error);
        addMessage(`❌ Failed to initialize voice service: ${errorMessage}`);

        setDebugInfo(prev => ({
          ...prev,
          error: errorMessage,
          stack: error instanceof Error ? error.stack : undefined
        }));

        console.error('Voice initialization error:', error);
      }
    };

    // Задержка для уверенности что store готов
    setTimeout(initVoice, 100);
  }, [userId]);

  const getErrorMessage = (error: any): string => {
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    if (error?.message) {
      return error.message;
    }
    return 'Unknown error - check browser console for details';
  };

  const addMessage = (message: string) => {
    console.log(`[VoiceTest] ${message}`);
    setMessages(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const handleJoin = async () => {
    try {
      setStatus('joining');
      addMessage('🔌 Connecting to voice channel...');

      await joinChannel('test-channel-1', {
        name: 'Test Voice Channel',
        serverId: 'test-server'
      });

      setStatus('joined');
      addMessage('✅ Successfully joined voice channel!');
      addMessage('Channel: test-channel-1');

    } catch (error) {
      setStatus('error');
      const errorMessage = getErrorMessage(error);
      addMessage(`❌ Failed to join channel: ${errorMessage}`);
      console.error('Join channel error:', error);
    }
  };

  const handleLeave = async () => {
    try {
      setStatus('leaving');
      addMessage('🔌 Leaving voice channel...');

      await leaveChannel();

      setStatus('left');
      addMessage('✅ Left voice channel');

    } catch (error) {
      setStatus('error');
      const errorMessage = getErrorMessage(error);
      addMessage(`❌ Error leaving channel: ${errorMessage}`);
    }
  };

  const handleReconnect = async () => {
    try {
      setStatus('reconnecting');
      addMessage('🔄 Attempting to reconnect...');

      // Переинициализация
      await initialize(userId);

      setStatus('initialized');
      addMessage('✅ Reconnected successfully');

    } catch (error) {
      setStatus('error');
      const errorMessage = getErrorMessage(error);
      addMessage(`❌ Reconnection failed: ${errorMessage}`);
    }
  };

  const handleDebugInfo = () => {
    addMessage('🔍 Debug information:');
    addMessage(`- Backend URL: ${debugInfo.backendUrl}`);
    addMessage(`- User ID: ${debugInfo.userId}`);
    addMessage(`- Voice Service: ${debugInfo.voiceService ? 'Available' : 'Not available'}`);
    addMessage(`- Initialized: ${debugInfo.initialized ? 'Yes' : 'No'}`);
    addMessage(`- Connection State: ${connectionState}`);

    if (debugInfo.error) {
      addMessage(`- Last Error: ${debugInfo.error}`);
    }
  };

  const testWebSocketConnection = async () => {
    try {
      addMessage('🧪 Testing WebSocket connection directly...');

      const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080';
      const testUrl = `${wsUrl}/ws/voice?token=test-token-${Date.now()}`;

      addMessage(`Connecting to: ${testUrl}`);

      // Прямой тест WebSocket
      const ws = new WebSocket(testUrl);

      ws.onopen = () => {
        addMessage('✅ WebSocket connection successful!');
        ws.close();
      };

      ws.onerror = (error) => {
        addMessage('❌ WebSocket connection failed');
        console.error('WebSocket test error:', error);
      };

      ws.onclose = (event) => {
        addMessage(`WebSocket closed: ${event.code} - ${event.reason}`);
      };

      // Таймаут
      setTimeout(() => {
        if (ws.readyState === WebSocket.CONNECTING) {
          addMessage('⏰ WebSocket connection timeout');
          ws.close();
        }
      }, 5000);

    } catch (error) {
      addMessage(`❌ WebSocket test error: ${getErrorMessage(error)}`);
    }
  };

  const getButtonClass = (isActive: boolean) => {
    const base = "px-4 py-2 rounded font-medium transition-colors text-sm";
    return isActive
      ? `${base} bg-green-500 hover:bg-green-600 text-white`
      : `${base} bg-gray-300 text-gray-600 cursor-not-allowed`;
  };

  const getStatusColor = () => {
    switch (status) {
      case 'joined': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      case 'joining':
      case 'leaving':
      case 'reconnecting':
      case 'initializing': return 'bg-yellow-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <div className="p-6 border-2 border-gray-300 rounded-lg bg-white shadow-sm max-w-2xl">
      <h3 className="text-xl font-bold mb-4 text-gray-800">🎧 Voice Connection Test</h3>

      {/* Статус и управление */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${getStatusColor()}`}></div>
            <span className="font-semibold">Status: {status}</span>
          </div>
          <span className="text-sm text-gray-600">
            Connection: <strong>{connectionState}</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleJoin}
            disabled={!['initialized', 'left'].includes(status)}
            className={getButtonClass(['initialized', 'left'].includes(status))}
          >
            Join Channel
          </button>

          <button
            onClick={handleLeave}
            disabled={status !== 'joined'}
            className={getButtonClass(status === 'joined')}
          >
            Leave Channel
          </button>

          <button
            onClick={handleReconnect}
            disabled={status === 'initializing'}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:text-gray-600 text-sm"
          >
            Reconnect
          </button>

          <button
            onClick={handleDebugInfo}
            className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 text-sm"
          >
            Debug Info
          </button>

          <button
            onClick={testWebSocketConnection}
            className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 text-sm"
          >
            Test WS
          </button>
        </div>
      </div>

      {/* Информация о канале */}
      {currentChannel && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
          <h4 className="font-semibold text-green-800">Current Channel:</h4>
          <p className="text-sm text-green-700">
            {currentChannel.name} (ID: {currentChannel.id})
          </p>
          <p className="text-xs text-green-600">
            Participants: {participants.length}
          </p>
        </div>
      )}

      {/* Лог сообщений */}
      <div className="border rounded bg-gray-900 text-gray-100">
        <div className="p-2 border-b bg-gray-800 flex justify-between items-center">
          <span className="font-mono text-sm">Connection Log</span>
          <button
            onClick={() => setMessages([])}
            className="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded"
          >
            Clear
          </button>
        </div>
        <div className="h-48 overflow-y-auto p-3 font-mono text-sm">
          {messages.length === 0 ? (
            <div className="text-gray-500 text-center py-8">No messages yet...</div>
          ) : (
            messages.map((msg, index) => (
              <div
                key={index}
                className={`mb-1 ${
                  msg.includes('✅') ? 'text-green-400' :
                  msg.includes('❌') ? 'text-red-400' :
                  msg.includes('⚠️') ? 'text-yellow-400' :
                  msg.includes('🔍') ? 'text-purple-400' :
                  msg.includes('🧪') ? 'text-orange-400' :
                  'text-gray-300'
                }`}
              >
                {msg}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Участники */}
      {participants.length > 0 && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
          <h4 className="font-semibold text-blue-800 mb-2">Participants ({participants.length}):</h4>
          <div className="space-y-1">
            {participants.map(participant => (
              <div key={participant.userId} className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>{participant.username || participant.userId}</span>
                {participant.isSpeaking && (
                  <span className="text-xs bg-green-500 text-white px-1 rounded">Speaking</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Отладочная информация */}
      {debugInfo.error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded">
          <h4 className="font-semibold text-red-800 mb-2">Last Error:</h4>
          <p className="text-sm text-red-700 font-mono">{debugInfo.error}</p>
          {debugInfo.stack && (
            <details className="mt-2">
              <summary className="text-xs text-red-600 cursor-pointer">Stack trace</summary>
              <pre className="text-xs text-red-600 mt-1 whitespace-pre-wrap">{debugInfo.stack}</pre>
            </details>
          )}
        </div>
      )}
    </div>
  );
};