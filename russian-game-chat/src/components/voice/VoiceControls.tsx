'use client';

import React from 'react';
import { Mic, MicOff, Volume2, VolumeX, PhoneOff, Settings } from 'lucide-react';
import { useVoiceStore } from '@/stores/voice-store';

export const VoiceControls: React.FC = () => {
  const {
    currentChannel,
    connectionState,
    isMuted,
    isDeafened,
    toggleMute,
    toggleDeafen,
    leaveChannel
  } = useVoiceStore();

  const isConnected = connectionState === 'connected';

  if (!currentChannel || !isConnected) {
    return null;
  }

  return (
    <div className="bg-gray-800 border-t border-gray-700 p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
            <span className="text-xs font-bold text-white">U</span>
          </div>
          <div className="text-sm">
            <div className="font-medium text-white">{currentChannel.name}</div>
            <div className="text-xs text-gray-400 capitalize">
              {isDeafened ? 'deafened' : isMuted ? 'muted' : 'connected'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Mute/Unmute */}
          <button
            onClick={toggleMute}
            className={`p-2 rounded transition-colors ${
              isMuted 
                ? 'bg-red-500 text-white hover:bg-red-600' 
                : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
            }`}
          >
            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Deafen/Undeafen */}
          <button
            onClick={toggleDeafen}
            className={`p-2 rounded transition-colors ${
              isDeafened 
                ? 'bg-red-500 text-white hover:bg-red-600' 
                : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
            }`}
          >
            {isDeafened ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Settings */}
          <button
            className="p-2 rounded bg-gray-600 text-gray-300 hover:bg-gray-500 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Leave call */}
          <button
            onClick={leaveChannel}
            className="p-2 rounded bg-red-500 text-white hover:bg-red-600 transition-colors"
          >
            <PhoneOff className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};