'use client';

import { useEffect } from 'react';
import { useNotificationStore } from '@/stores/notification-store';

export function AudioEnabler() {
  const { initializeAudio } = useNotificationStore();

  useEffect(() => {
    initializeAudio();
  }, [initializeAudio]);

  return null;
}