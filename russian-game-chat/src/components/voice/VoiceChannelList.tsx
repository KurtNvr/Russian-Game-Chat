'use client';

import React from 'react';
import { VoiceChannel } from '@/types/voice';
import { VoiceChannelCard } from './VoiceChannelCard';
import { useVoiceStore } from '@/stores/voice-store';

interface VoiceChannelListProps {
  channels: VoiceChannel[];
  serverId: string;
}

export const VoiceChannelList: React.FC<VoiceChannelListProps> = ({
  channels,
  serverId
}) => {
  const { joinChannel, currentChannel, connectionState } = useVoiceStore();

  const handleJoinChannel = async (channelId: string) => {
    if (currentChannel?.id === channelId) {
      // Already in this channel, do nothing or show controls
      return;
    }

    try {
      await joinChannel(channelId);
    } catch (error) {
      console.error('Failed to join voice channel:', error);
    }
  };

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide px-2">
        Голосовые каналы
      </h3>
      <div className="space-y-1">
        {channels.map((channel) => (
          <VoiceChannelCard
            key={channel.id}
            channel={channel}
            isActive={currentChannel?.id === channel.id}
            isConnecting={connectionState === 'connecting' && currentChannel?.id === channel.id}
            onJoin={() => handleJoinChannel(channel.id)}
          />
        ))}

        {channels.length === 0 && (
          <div className="px-2 py-3 text-center text-gray-500 text-sm">
            Нет голосовых каналов
          </div>
        )}
      </div>
    </div>
  );
};