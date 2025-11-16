'use client';

import { useVoiceInitialization } from '@/hooks/useVoiceInitialization';

export function VoiceInitializer({ children }: { children: React.ReactNode }) {
  // Initialize voice service
  useVoiceInitialization();

  return <>{children}</>;
}