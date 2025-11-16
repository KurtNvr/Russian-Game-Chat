'use client';

import { useEffect } from 'react';
import { messageSyncManager } from '@/lib/message-sync-manager';

export function MessageSyncInitializer({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    // Просто инициализируем менеджер при монтировании
    console.log('🔄 Message sync manager initialized');

    return () => {
      // При необходимости можно очистить
      // messageSyncManager.cleanup();
    };
  }, []);

  return <>{children}</>;
}