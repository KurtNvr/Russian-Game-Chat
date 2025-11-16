'use client';

import React from 'react';
import { useVoiceStore } from '@/stores/voice-store';
import { Volume2, VolumeX, Users } from 'lucide-react';

interface ChannelSidebarProps {
  serverId: string;
}

// Mock данные для голосовых каналов
const mockVoiceChannels = [
  {
    id: 'voice-1',
    name: 'Общий голосовой',
    participantCount: 3,
    userLimit: 10
  },
  {
    id: 'voice-2',
    name: 'Музыка',
    participantCount: 1,
    userLimit: 5
  },
  {
    id: 'voice-3',
    name: 'Игровой',
    participantCount: 0,
    userLimit: 8
  }
];

export const ChannelSidebar: React.FC<ChannelSidebarProps> = ({ serverId }) => {
  const { currentChannel, joinChannel, leaveChannel, connectionState } = useVoiceStore();

  const handleVoiceChannelClick = async (channelId: string, channelName: string) => {
    try {
      if (currentChannel?.id === channelId) {
        // Если уже в этом канале - выходим
        await leaveChannel();
      } else {
        // Подключаемся к каналу
        const channelData = {
          name: channelName,
          serverId: serverId
        };
        await joinChannel(channelId, channelData);
      }
    } catch (error) {
      console.error('❌ Voice channel error:', error);
    }
  };

  const getConnectionStatus = (channelId: string) => {
    if (currentChannel?.id === channelId) {
      return connectionState === 'connected' ? 'connected' :
             connectionState === 'connecting' ? 'connecting' : 'disconnected';
    }
    return 'disconnected';
  };

  return (
    <div className="w-60 bg-gray-750 border-r border-gray-700 flex flex-col">
      {/* Заголовок сервера */}
      <div className="p-4 border-b border-gray-700">
        <h3 className="text-white font-semibold">Сервер {serverId}</h3>
      </div>

      {/* Список каналов */}
      <div className="flex-1 p-2 overflow-y-auto space-y-4">
        {/* Текстовые каналы */}
        <div>
          <h4 className="text-gray-400 text-xs font-semibold px-2 mb-2 uppercase">
            Текстовые каналы
          </h4>
          <div className="space-y-1">
            <div className="px-2 py-1 text-gray-300 hover:bg-gray-700 rounded cursor-pointer">
              # общий
            </div>
            <div className="px-2 py-1 text-gray-300 hover:bg-gray-700 rounded cursor-pointer">
              # игры
            </div>
            <div className="px-2 py-1 text-gray-300 hover:bg-gray-700 rounded cursor-pointer">
              # музыка
            </div>
            <div className="px-2 py-1 text-gray-300 hover:bg-gray-700 rounded cursor-pointer">
              # помощь
            </div>
          </div>
        </div>

        {/* Голосовые каналы */}
        <div>
          <h4 className="text-gray-400 text-xs font-semibold px-2 mb-2 uppercase">
            Голосовые каналы
          </h4>
          <div className="space-y-1">
            {mockVoiceChannels.map((channel) => {
              const status = getConnectionStatus(channel.id);
              const isActive = status === 'connected' || status === 'connecting';

              return (
                <div
                  key={channel.id}
                  onClick={() => handleVoiceChannelClick(channel.id, channel.name)}
                  className={`px-2 py-1 rounded cursor-pointer flex items-center justify-between group ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    {status === 'connecting' ? (
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Volume2 className={`w-4 h-4 ${
                        isActive ? 'text-white' : 'text-gray-400'
                      }`} />
                    )}
                    <span className="text-sm">{channel.name}</span>
                  </div>

                  <div className="flex items-center space-x-1 text-xs text-gray-400">
                    <Users className="w-3 h-3" />
                    <span>{channel.participantCount}/{channel.userLimit}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Панель пользователя */}
      <div className="p-3 border-t border-gray-700">
        <div className="flex items-center space-x-2 p-2 rounded hover:bg-gray-700">
          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-xs text-white">
            U
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium text-white">Username</div>
            <div className="text-xs text-gray-400">
              {currentChannel ? `В ${currentChannel.name}` : 'Online'}
            </div>
          </div>
          {currentChannel && (
            <div className="flex space-x-1">
              <button
                onClick={() => useVoiceStore.getState().toggleMute()}
                className="p-1 rounded bg-gray-600 hover:bg-gray-500 text-gray-300"
              >
                <VolumeX className="w-4 h-4" />
              </button>
              <button
                onClick={() => useVoiceStore.getState().leaveChannel()}
                className="p-1 rounded bg-red-500 hover:bg-red-600 text-white"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};