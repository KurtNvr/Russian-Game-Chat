'use client';

import React from 'react';
import { VoiceChannel } from '@/types/voice';
import { Volume2, Users, Loader2 } from 'lucide-react';

interface VoiceChannelCardProps {
  channel: VoiceChannel;
  isActive: boolean;
  isConnecting: boolean;
  onJoin: () => void;
}

export const VoiceChannelCard: React.FC<VoiceChannelCardProps> = ({
  channel,
  isActive,
  isConnecting,
  onJoin
}) => {
  const isFull = channel.userLimit && channel.participantCount >= channel.userLimit;

  return (
    <button
      onClick={onJoin}
      disabled={isFull || isConnecting}
      className={`w-full flex items-center gap-3 p-2 rounded-md text-sm transition-colors group ${
        isActive
          ? 'bg-brand-500 text-white'
          : isFull
          ? 'text-gray-500 cursor-not-allowed'
          : 'text-gray-300 hover:bg-gray-700 hover:text-white cursor-pointer'
      }`}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {isConnecting ? (
          <Loader2 className="w-4 h-4 flex-shrink-0 animate-spin" />
        ) : (
          <Volume2 className="w-4 h-4 flex-shrink-0" />
        )}
        
        <div className="flex-1 min-w-0 text-left">
          <div className="font-medium truncate">{channel.name}</div>
          {channel.description && (
            <div className="text-xs text-gray-400 truncate">{channel.description}</div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 text-xs text-gray-400 flex-shrink-0">
        <Users className="w-3 h-3" />
        <span>
          {channel.participantCount}
          {channel.userLimit && `/${channel.userLimit}`}
        </span>
      </div>
    </button>
  );
};