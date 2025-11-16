'use client';

import { useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { callNotificationService } from '@/lib/webrtc/CallNotificationService';

export const useCallNotifications = () => {
  const { toast } = useToast();

  useEffect(() => {
    // Инициализируем toast в сервисе
    callNotificationService.initializeToast(toast);
  }, [toast]);

  return callNotificationService;
};