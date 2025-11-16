import { useEffect } from 'react';
import { useNotificationStore } from '@/stores/notification-store';
import { useWebSocket } from '@/hooks/use-websocket';
import { Notification } from '@/types/notifications';

export const useNotifications = () => {
  const { addNotification, markAsRead, playSound } = useNotificationStore();
  const { lastMessage } = useWebSocket();

  useEffect(() => {
    if (lastMessage?.type === 'notification') {
      const notification: Notification = lastMessage.data;
      addNotification(notification);

      // Воспроизводим звук уведомления
      if (notification.type === 'PRIVATE_MESSAGE') {
        playSound('message');
      } else if (notification.type === 'FRIEND_REQUEST') {
        playSound('friend_request');
      } else if (notification.type === 'VOICE_CALL') {
        playSound('voice_call');
      }
    }
  }, [lastMessage, addNotification, playSound]);

  return {
    markAsRead
  };
};