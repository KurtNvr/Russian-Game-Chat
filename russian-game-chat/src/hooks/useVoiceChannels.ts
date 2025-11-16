'use client';

import { useCallback } from 'react';
import { useVoiceStore } from '@/stores/voice-store';
import { useToast } from '@/components/ui/use-toast';

export const useVoiceChannels = () => {
  const { joinChannel, leaveChannel, currentChannel, connectionState } = useVoiceStore();
  const { toast } = useToast();

  const handleJoinChannel = useCallback(async (channelId: string, channelName: string, serverId: string) => {
    try {
      if (currentChannel?.id === channelId) {
        await leaveChannel();
        toast({
          title: 'Отключение от канала',
          description: `Вы вышли из ${channelName}`,
        });
        return;
      }

      // Выходим из текущего канала если есть
      if (currentChannel) {
        await leaveChannel();
      }

      const channelData = {
        name: channelName,
        serverId: serverId
      };

      await joinChannel(channelId, channelData);

      toast({
        title: 'Подключение к голосовому каналу',
        description: `Вы подключились к ${channelName}`,
      });

    } catch (error) {
      console.error('❌ Voice channel error:', error);
      toast({
        title: 'Ошибка подключения',
        description: error instanceof Error ? error.message : 'Не удалось подключиться к голосовому каналу',
        variant: 'destructive',
      });
    }
  }, [joinChannel, leaveChannel, currentChannel, toast]);

  const handleLeaveChannel = useCallback(async () => {
    try {
      if (currentChannel) {
        await leaveChannel();
        toast({
          title: 'Отключение от канала',
          description: `Вы вышли из ${currentChannel.name}`,
        });
      }
    } catch (error) {
      console.error('❌ Leave channel error:', error);
      toast({
        title: 'Ошибка отключения',
        description: 'Не удалось выйти из голосового канала',
        variant: 'destructive',
      });
    }
  }, [leaveChannel, currentChannel, toast]);

  return {
    handleJoinChannel,
    handleLeaveChannel,
    currentChannel,
    connectionState,
    isConnected: connectionState === 'connected',
    isConnecting: connectionState === 'connecting'
  };
};