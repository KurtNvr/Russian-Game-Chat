'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useVoiceStore } from '@/stores/voice-store';
import { useNotificationStore } from '@/stores/notification-store';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Volume2, VolumeX, Mic, MicOff, Headphones, Settings } from 'lucide-react';

interface Channel {
  id: string;
  name: string;
  type: 'text' | 'voice';
}

interface Server {
  id: string;
  name: string;
  channels: Channel[];
}

// Mock данные для серверов и каналов с правильными типами
const mockServers: Server[] = [
  {
    id: '1',
    name: 'Игровой сервер',
    channels: [
      { id: 'text-1', name: 'общий', type: 'text' as const },
      { id: 'text-2', name: 'игры', type: 'text' as const },
      { id: 'voice-1', name: 'Голосовой канал 1', type: 'voice' as const },
      { id: 'voice-2', name: 'Голосовой канал 2', type: 'voice' as const }
    ]
  },
  {
    id: '2',
    name: 'Разработка',
    channels: [
      { id: 'text-3', name: 'обсуждение', type: 'text' as const },
      { id: 'voice-3', name: 'Голосовой канал 3', type: 'voice' as const }
    ]
  },
  {
    id: '3',
    name: 'Музыка',
    channels: [
      { id: 'text-4', name: 'чат', type: 'text' as const },
      { id: 'voice-4', name: 'Слушаем музыку', type: 'voice' as const }
    ]
  }
];

export function ServerSidebar({ serverId }: { serverId?: string }) {
  const [selectedServer, setSelectedServer] = useState<Server>(mockServers[0]);
  const { currentChannel, connectionState, joinChannel, leaveChannel, isMuted, isDeafened } = useVoiceStore();

  const handleVoiceChannelClick = async (channelId: string, channelName: string) => {
    try {
      if (currentChannel?.id === channelId) {
        // Выходим из канала
        await leaveChannel();
      } else {
        // Входим в канал
        const channelData = {
          name: channelName,
          serverId: selectedServer.id
        };
        await joinChannel(channelId, channelData);
      }
    } catch (error) {
      console.error('❌ Voice channel error:', error);

      // Показываем уведомление об ошибке
      const notificationStore = useNotificationStore.getState();
      if ('addNotification' in notificationStore) {
        (notificationStore as any).addNotification({
          type: 'error',
          title: 'Ошибка голосового канала',
          message: error instanceof Error ? error.message : 'Неизвестная ошибка',
          duration: 5000
        });
      }
    }
  };

  const getChannelIcon = (channel: Channel, isActive: boolean) => {
    if (channel.type === 'text') {
      return <span className="mr-1 text-gray-400">#</span>;
    } else {
      // Для голосовых каналов показываем статус подключения
      if (isActive) {
        return connectionState === 'connected' ? (
          <Volume2 className="w-4 h-4 text-green-500" />
        ) : connectionState === 'connecting' ? (
          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        ) : (
          <Volume2 className="w-4 h-4 text-gray-400" />
        );
      }
      return <Volume2 className="w-4 h-4 text-gray-400" />;
    }
  };

  const getConnectionStatusText = () => {
    if (!currentChannel) return 'Online';

    switch (connectionState) {
      case 'connected':
        return `В ${currentChannel.name}`;
      case 'connecting':
        return 'Подключение...';
      case 'disconnected':
        return 'Отключен';
      default:
        return 'Online';
    }
  };

  const getConnectionStatusColor = () => {
    if (!currentChannel) return 'text-green-400';

    switch (connectionState) {
      case 'connected':
        return 'text-green-400';
      case 'connecting':
        return 'text-yellow-400';
      case 'disconnected':
        return 'text-red-400';
      default:
        return 'text-green-400';
    }
  };

  return (
    <div className="flex h-full bg-gray-900 text-white">
      {/* Боковая панель серверов */}
      <div className="w-16 bg-gray-900 py-3 flex flex-col items-center space-y-4">
        {mockServers.map((server) => (
          <button
            key={server.id}
            onClick={() => setSelectedServer(server)}
            className={cn(
              "w-12 h-12 rounded-full bg-gray-700 flex items-center justify-center text-white font-semibold hover:bg-indigo-600 transition-all duration-200",
              selectedServer.id === server.id && "bg-indigo-600 rounded-2xl"
            )}
            title={server.name}
          >
            {server.name.charAt(0)}
          </button>
        ))}

        {/* Разделитель */}
        <div className="w-8 h-0.5 bg-gray-700 rounded"></div>

        {/* Кнопка голосовых настроек */}
        <Link
          href="/app/voice"
          className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white hover:bg-blue-700 transition-all duration-200 hover:rounded-2xl"
          title="Голосовые настройки"
        >
          <Headphones className="w-6 h-6" />
        </Link>
      </div>

      {/* Панель каналов выбранного сервера */}
      <div className="w-60 bg-gray-800 flex flex-col">
        <div className="p-4 border-b border-gray-700">
          <h2 className="text-white font-semibold text-lg">{selectedServer.name}</h2>
          <p className="text-gray-400 text-sm mt-1">
            {selectedServer.channels.length} каналов
          </p>
        </div>

        <div className="flex-1 p-2 space-y-1 overflow-y-auto">
          {/* Текстовые каналы */}
          <div className="mt-4">
            <h3 className="text-gray-400 text-xs font-semibold px-2 mb-2 uppercase">
              Текстовые каналы
            </h3>
            {selectedServer.channels
              .filter(channel => channel.type === 'text')
              .map((channel) => (
                <div
                  key={channel.id}
                  className="px-2 py-1 text-gray-300 hover:bg-gray-700 rounded cursor-pointer flex items-center transition-colors"
                >
                  <span className="mr-1">#</span>
                  {channel.name}
                </div>
              ))}
          </div>

          {/* Голосовые каналы */}
          <div className="mt-4">
            <h3 className="text-gray-400 text-xs font-semibold px-2 mb-2 uppercase">
              Голосовые каналы
            </h3>
            {selectedServer.channels
              .filter(channel => channel.type === 'voice')
              .map((channel) => {
                const isActive = currentChannel?.id === channel.id;
                return (
                  <Button
                    key={channel.id}
                    variant="ghost"
                    className={cn(
                      "w-full justify-start px-2 py-1 text-gray-300 hover:bg-gray-700 rounded cursor-pointer flex items-center mb-1 transition-colors",
                      isActive && "bg-indigo-600 hover:bg-indigo-700 text-white"
                    )}
                    onClick={() => handleVoiceChannelClick(channel.id, channel.name)}
                    disabled={connectionState === 'connecting'}
                  >
                    {getChannelIcon(channel, isActive)}
                    <span className="ml-1 flex-1 text-left truncate">{channel.name}</span>

                    {/* Индикаторы статуса */}
                    {isActive && (
                      <div className="flex items-center ml-2 space-x-1">
                        {isMuted && <MicOff className="w-3 h-3 text-red-400" title="Микрофон выключен" />}
                        {isDeafened && <VolumeX className="w-3 h-3 text-orange-400" title="Звук выключен" />}
                        <span className={cn(
                          "w-2 h-2 rounded-full",
                          connectionState === 'connected' ? 'bg-green-400' :
                          connectionState === 'connecting' ? 'bg-yellow-400 animate-pulse' :
                          'bg-gray-400'
                        )} />
                      </div>
                    )}
                  </Button>
                );
              })}
          </div>
        </div>

        {/* Панель пользователя с настройками */}
        <div className="p-2 bg-gray-900 border-t border-gray-700 space-y-2">
          {/* Основная панель пользователя */}
          <div className="flex items-center space-x-2 p-2 rounded hover:bg-gray-800 cursor-pointer transition-colors">
            <div className="relative">
              <div className="w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                U
              </div>
              {currentChannel && connectionState === 'connected' && (
                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-900" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-sm font-medium truncate">
                TestUser
              </div>
              <div className={cn("text-xs", getConnectionStatusColor())}>
                {getConnectionStatusText()}
              </div>
            </div>

            {/* Быстрые контролы голоса */}
            {currentChannel && (
              <div className="flex space-x-1">
                <button
                  onClick={() => useVoiceStore.getState().toggleMute()}
                  className={cn(
                    "p-1 rounded text-xs transition-colors",
                    isMuted ? "bg-red-500 text-white hover:bg-red-600" : "bg-gray-600 text-gray-300 hover:bg-gray-500"
                  )}
                  title={isMuted ? 'Включить микрофон' : 'Выключить микрофон'}
                >
                  <Mic className="w-3 h-3" />
                </button>
                <button
                  onClick={() => useVoiceStore.getState().toggleDeafen()}
                  className={cn(
                    "p-1 rounded text-xs transition-colors",
                    isDeafened ? "bg-red-500 text-white hover:bg-red-600" : "bg-gray-600 text-gray-300 hover:bg-gray-500"
                  )}
                  title={isDeafened ? 'Включить звук' : 'Выключить звук'}
                >
                  <VolumeX className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {/* Кнопка голосовых настроек */}
          <Link
            href="/app/voice"
            className="flex items-center gap-2 p-2 rounded hover:bg-gray-800 transition-colors text-gray-300 hover:text-white text-sm group"
          >
            <div className="flex items-center gap-2 flex-1">
              <Headphones className="w-4 h-4" />
              <span>Голосовые настройки</span>
            </div>
            <Settings className="w-3 h-3 text-gray-500 group-hover:text-gray-400" />
          </Link>
        </div>
      </div>
    </div>
  );
}