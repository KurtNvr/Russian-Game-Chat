'use client';

import { DiscordLayout } from '@/components/layout/discord-layout';
import { useNotification } from '@/stores/notification-store';
import { useNotificationsWebSocket } from '@/hooks/use-notifications-websocket';
import { useEffect } from 'react';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Инициализация системы уведомлений для всего приложения
  const { initializeNotifications } = useNotification();
  useNotificationsWebSocket();

  useEffect(() => {
    initializeNotifications();
  }, [initializeNotifications]);

  return (
    <DiscordLayout>
      {children}
    </DiscordLayout>
  );
}