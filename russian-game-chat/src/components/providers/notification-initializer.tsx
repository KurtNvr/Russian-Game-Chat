'use client';

import { useEffect } from 'react';
import { useNotification } from '@/stores/notification-store';
import { useNotificationsWebSocket } from '@/hooks/use-notifications-websocket';

interface NotificationInitializerProps {
  children: React.ReactNode;
}

export function NotificationInitializer({ children }: NotificationInitializerProps) {
  const { initializeNotifications } = useNotification();

  // Инициализируем WebSocket для уведомлений
  useNotificationsWebSocket();

  useEffect(() => {
    // Инициализируем систему уведомлений при загрузке приложения
    initializeNotifications();

    // Также инициализируем при фокусе окна (на случай, если пользователь вернулся)
    const handleFocus = () => {
      initializeNotifications();
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [initializeNotifications]);

  return <>{children}</>;
}