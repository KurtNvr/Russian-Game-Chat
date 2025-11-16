'use client';

import React from 'react';
import { VoiceParticipant } from '@/types/voice';
import { useVoiceStore } from '@/stores/voice-store';
import { Mic, MicOff, Volume2, VolumeX, User } from 'lucide-react';

export const VoiceParticipants: React.FC = () => {
  const { participants, currentChannel } = useVoiceStore();

  // Mock данные если participants пустые
  const displayParticipants = participants.length > 0 ? participants : [
    {
      userId: 'user-1',
      username: 'User1',
      isMuted: false,
      isDeafened: false,
      isSpeaking: true,
      joinedAt: new Date().toISOString()
    },
    {
      userId: 'user-2',
      username: 'User2',
      isMuted: true,
      isDeafened: false,
      isSpeaking: false,
      joinedAt: new Date().toISOString()
    },
    {
      userId: 'user-3',
      username: 'User3',
      isMuted: false,
      isDeafened: true,
      isSpeaking: false,
      joinedAt: new Date().toISOString()
    }
  ];

  if (displayParticipants.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">
        <User className="w-12 h-12 mx-auto mb-2 text-gray-400" />
        <div className="text-sm">Участников нет</div>
        <div className="text-xs mt-1">Присоединитесь первым!</div>
      </div>
    );
  }

  return (
    <div className="space-y-2 p-3">
      <h4 className="text-sm font-semibold text-gray-400 px-2">
        Участники ({displayParticipants.length})
      </h4>
      <div className="space-y-1">
        {displayParticipants.map((participant) => (
          <div
            key={participant.userId}
            className={`flex items-center gap-3 p-2 rounded-md transition-all ${
              participant.isSpeaking
                ? 'bg-green-500/20 border border-green-500/30'
                : 'hover:bg-gray-700'
            }`}
          >
            <div className="relative">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                participant.isSpeaking ? 'bg-green-500' : 'bg-blue-500'
              }`}>
                <span className="text-xs font-bold text-white">
                  {participant.username?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
              {participant.isSpeaking && (
                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-800 animate-pulse" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-white truncate">
                {participant.username}
              </div>
              <div className="text-xs text-gray-400 flex items-center space-x-2">
                <span>{participant.isSpeaking ? 'Говорит' : 'В сети'}</span>
                {participant.isDeafened && (
                  <span className="text-orange-400">• Оглушен</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              {participant.isMuted ? (
                <MicOff className="w-4 h-4 text-red-500" title="Микрофон выключен" />
              ) : (
                <Mic className="w-4 h-4 text-green-500" title="Микрофон включен" />
              )}

              {participant.isDeafened && (
                <VolumeX className="w-4 h-4 text-orange-500" title="Пользователь оглушен" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};