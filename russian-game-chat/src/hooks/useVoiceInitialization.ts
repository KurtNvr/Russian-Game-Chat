'use client'

import { useEffect } from 'react';
import { useVoiceStore } from '@/stores/voice-store';
import { useAuthStore } from '@/stores/auth-store';

export const useVoiceInitialization = () => {
  const { initialize, destroy } = useVoiceStore();
  const { user } = useAuthStore();

  useEffect(() => {
    if (user && user.id) {
      console.log('🎧 Initializing voice service for user:', user.id);
      initialize(user.id).catch(error => {
        console.error('❌ Failed to initialize voice service:', error);
      });
    }

    return () => {
      console.log('🗑️ Cleaning up voice service');
      destroy();
    };
  }, [user, initialize, destroy]);
}