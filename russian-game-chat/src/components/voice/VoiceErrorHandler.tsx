'use client'

import { useEffect } from 'react';
import { useVoiceStore } from '@/stores/voice-store';
import { useToast } from '@/components/ui/use-toast';

export const VoiceErrorHandler: React.FC = () => {
  const { error, clearError } = useVoiceStore();
  const { toast } = useToast();

  useEffect(() => {
    if (error) {
      toast({
        title: "Ошибка голосового соединения",
        description: error.message,
        variant: "destructive",
        duration: 5000,
      });

      // Автоматически очищаем ошибку через 5 секунд
      const timer = setTimeout(clearError, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, toast, clearError]);

  return null;
};