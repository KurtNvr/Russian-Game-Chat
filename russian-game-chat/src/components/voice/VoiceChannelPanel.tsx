'use client';

import React from 'react';
import { VoiceChannelList } from './VoiceChannelList';
import { VoiceParticipants } from './VoiceParticipants';
import { VoiceControls } from './VoiceControls';
import { useVoiceStore } from '@/stores/voice-store';
import { Headphones, Users } from 'lucide-react';

interface VoiceChannelPanelProps {
  serverId: string;
}

// Mock данные для голосовых каналов
const mockVoiceChannels = [
  {
    id: 'voice-1',
    name: 'Общий голосовой',
    description: 'Основной голосовой канал',
    serverId: '1',
    userLimit: 10,
    participantCount: 3,
    createdAt: new Date().toISOString()
  },
  {
    id: 'voice-2',
    name: 'Музыка',
    description: 'Слушаем музыку вместе',
    serverId: '1',
    userLimit: 5,
    participantCount: 1,
    createdAt: new Date().toISOString()
  },
  {
    id: 'voice-3',
    name: 'Игровой',
    description: 'Для игровых сессий',
    serverId: '1',
    userLimit: 8,
    participantCount: 0,
    createdAt: new Date().toISOString()
  }
];

export const VoiceChannelPanel: React.FC<VoiceChannelPanelProps> = ({ serverId }) => {
  const { currentChannel, connectionState, participants } = useVoiceStore();

  const channels = mockVoiceChannels.filter(channel => channel.serverId === serverId);

  const getPanelTitle = () => {
    if (currentChannel) {
      return currentChannel.name;
    }
    return 'Голосовые каналы';
  };

  const getPanelSubtitle = () => {
    if (currentChannel) {
      return `${participants.length} участников • ${
        connectionState === 'connected' ? 'Подключен' :
        connectionState === 'connecting' ? 'Подключение...' :
        connectionState === 'disconnected' ? 'Отключен' :
        connectionState
      }`;
    }
    return `${channels.length} каналов доступно`;
  };

  return (
    <div className="w-80 bg-gray-800 border-l border-gray-700 flex flex-col">
      {/* Заголовок панели */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center space-x-2">
          {currentChannel ? (
            <Headphones className="w-5 h-5 text-green-500" />
          ) : (
            <Users className="w-5 h-5 text-gray-400" />
          )}
          <div>
            <h3 className="text-white font-semibold text-lg">
              {getPanelTitle()}
            </h3>
            <p className="text-sm text-gray-400 mt-1">
              {getPanelSubtitle()}
            </p>
          </div>
        </div>
      </div>

      {/* Контент панели */}
      <div className="flex-1 overflow-y-auto">
        {currentChannel ? (
          <VoiceParticipants />
        ) : (
          <div className="p-4">
            <VoiceChannelList
              channels={channels}
              serverId={serverId}
            />

            {/* Подсказка для пользователя */}
            <div className="mt-6 p-3 bg-gray-700 rounded-lg">
              <h4 className="text-white text-sm font-semibold mb-2">
                💡 Как использовать голосовые каналы
              </h4>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• Нажмите на голосовой канал для подключения</li>
                <li>• Используйте кнопки для управления микрофоном</li>
                <li>• Видите кто говорит по индикаторам активности</li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Элементы управления голосом */}
      <VoiceControls />
    </div>
  );
};