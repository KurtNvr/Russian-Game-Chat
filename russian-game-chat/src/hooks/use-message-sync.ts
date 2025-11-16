'use client';

import { useEffect } from 'react';
import { messageSyncManager } from '@/lib/message-sync-manager';

export function useMessageSync() {
  useEffect(() => {
    // Инициализация при монтировании
    console.log('🔄 Message sync manager initialized');

    return () => {
      // Очистка при размонтировании (опционально)
      // messageSyncManager.cleanup();
    };
  }, []);
}