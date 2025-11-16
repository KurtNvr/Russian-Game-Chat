'use client';

import { useNotificationStore } from '@/stores/notification-store';
import { useCallback } from 'react';

export function useVoiceNotifications() {
  const addNotification = useNotificationStore(state => state.addNotification);

  const connected = useCallback((channelName: string) => {
    addNotification({
      type: 'voice_connected',
      title: 'Голосовой канал',
      message: `Подключен к ${channelName}`,
      data: {
        channelName,
        sound: 'voice_join'
      },
      duration: 3000
    });
  }, [addNotification]);

  const disconnected = useCallback((channelName: string) => {
    addNotification({
      type: 'voice_disconnected',
      title: 'Голосовой канал',
      message: `Отключен от ${channelName}`,
      data: {
        channelName,
        sound: 'voice_leave'
      },
      duration: 3000
    });
  }, [addNotification]);

  const userJoined = useCallback((username: string, channelName?: string) => {
    addNotification({
      type: 'voice_user_joined',
      title: 'Новый участник',
      message: channelName
        ? `${username} присоединился к ${channelName}`
        : `${username} присоединился к каналу`,
      data: {
        username,
        channelName,
        sound: 'user_join'
      },
      duration: 2000
    });
  }, [addNotification]);

  const userLeft = useCallback((username: string, channelName?: string) => {
    addNotification({
      type: 'voice_user_left',
      title: 'Участник вышел',
      message: channelName
        ? `${username} покинул ${channelName}`
        : `${username} покинул канал`,
      data: {
        username,
        channelName,
        sound: 'user_leave'
      },
      duration: 2000
    });
  }, [addNotification]);

  const muted = useCallback((muted: boolean) => {
    addNotification({
      type: muted ? 'voice_muted' : 'voice_unmuted',
      title: 'Микрофон',
      message: muted ? 'Микрофон выключен' : 'Микрофон включен',
      data: {
        sound: muted ? 'mic_mute' : 'mic_unmute'
      },
      duration: 1500
    });
  }, [addNotification]);

  const deafened = useCallback((deafened: boolean) => {
    addNotification({
      type: deafened ? 'voice_deafened' : 'voice_undeafened',
      title: 'Звук',
      message: deafened ? 'Звук выключен' : 'Звук включен',
      data: {
        sound: deafened ? 'sound_off' : 'sound_on'
      },
      duration: 1500
    });
  }, [addNotification]);

  const error = useCallback((message: string, errorCode?: string) => {
    addNotification({
      type: 'voice_error',
      title: 'Ошибка голосового канала',
      message: message,
      data: {
        errorCode,
        sound: 'error'
      },
      duration: 5000
    });
  }, [addNotification]);

  const speakingStart = useCallback((username: string) => {
    // Для начала речи используем короткое уведомление без звука
    addNotification({
      type: 'voice_speaking_start',
      title: 'Говорит',
      message: `${username} начал говорить`,
      data: {
        username,
        sound: null // Без звука чтобы не мешать
      },
      duration: 1000
    });
  }, [addNotification]);

  const speakingStop = useCallback((username: string) => {
    // Для окончания речи уведомление не показываем
    // или показываем очень кратковременно
  }, [addNotification]);

  const connectionStateChanged = useCallback((state: string, channelName?: string) => {
    const stateMessages: Record<string, string> = {
      connecting: 'Подключение к голосовому каналу...',
      connected: `Подключен к ${channelName || 'голосовому каналу'}`,
      disconnected: 'Отключен от голосового канала',
      disconnecting: 'Отключение от голосового канала...',
      error: 'Ошибка подключения к голосовому каналу'
    };

    addNotification({
      type: `voice_${state}`,
      title: 'Голосовое соединение',
      message: stateMessages[state] || `Состояние: ${state}`,
      data: {
        state,
        channelName,
        sound: state === 'connected' ? 'voice_connected' :
               state === 'error' ? 'error' : null
      },
      duration: state === 'connected' ? 3000 : 4000
    });
  }, [addNotification]);

  const callIncoming = useCallback((from: string, callType: 'voice' | 'video' = 'voice') => {
    addNotification({
      type: 'call_incoming',
      title: `Входящий ${callType === 'video' ? 'видео' : 'голосовой'} звонок`,
      message: `${from} звонит вам`,
      data: {
        from,
        callType,
        sound: 'call_incoming',
        actions: ['accept', 'reject']
      },
      duration: 30000 // Долгое уведомление для звонка
    });
  }, [addNotification]);

  const callAccepted = useCallback((username: string) => {
    addNotification({
      type: 'call_accepted',
      title: 'Звонок принят',
      message: `${username} принял ваш звонок`,
      data: {
        username,
        sound: 'call_accepted'
      },
      duration: 3000
    });
  }, [addNotification]);

  const callRejected = useCallback((username: string, reason?: string) => {
    addNotification({
      type: 'call_rejected',
      title: 'Звонок отклонен',
      message: reason
        ? `${username} отклонил ваш звонок: ${reason}`
        : `${username} отклонил ваш звонок`,
      data: {
        username,
        reason,
        sound: 'call_rejected'
      },
      duration: 4000
    });
  }, [addNotification]);

  const callEnded = useCallback((duration?: number) => {
    const durationText = duration
      ? `Продолжительность: ${Math.floor(duration / 60000)}:${Math.floor((duration % 60000) / 1000).toString().padStart(2, '0')}`
      : '';

    addNotification({
      type: 'call_ended',
      title: 'Звонок завершен',
      message: durationText,
      data: {
        duration,
        sound: 'call_ended'
      },
      duration: 3000
    });
  }, [addNotification]);

  return {
    // Основные уведомления голосовых каналов
    connected,
    disconnected,
    userJoined,
    userLeft,
    muted,
    deafened,
    error,
    speakingStart,
    speakingStop,
    connectionStateChanged,

    // Уведомления приватных звонков
    callIncoming,
    callAccepted,
    callRejected,
    callEnded,

    // Комплексные уведомления
    voiceChannelJoined: (channelName: string, participants: string[]) => {
      connected(channelName);
      if (participants.length > 0) {
        setTimeout(() => {
          addNotification({
            type: 'voice_participants_info',
            title: 'Участники в канале',
            message: `В канале ${participants.length} участник(ов)`,
            data: { participants },
            duration: 2000
          });
        }, 1000);
      }
    },

    voiceChannelLeft: (channelName: string) => {
      disconnected(channelName);
    },

    // Быстрые уведомления (без звука)
    quickMuteToggle: (muted: boolean) => {
      // Краткое уведомление без звука для частых действий
      addNotification({
        type: muted ? 'quick_muted' : 'quick_unmuted',
        title: muted ? '🔇 Мут' : '🎤 Включен',
        message: '',
        data: { sound: null },
        duration: 800
      });
    },

    quickDeafenToggle: (deafened: boolean) => {
      addNotification({
        type: deafened ? 'quick_deafened' : 'quick_undeafened',
        title: deafened ? '🔇 Глухой режим' : '🔊 Слышно',
        message: '',
        data: { sound: null },
        duration: 800
      });
    }
  };
}