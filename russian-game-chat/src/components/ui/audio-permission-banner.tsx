'use client';

import { useState, useEffect } from 'react';
import { useNotificationStore } from '@/stores/notification-store';

export function AudioPermissionBanner() {
  const { audioEnabled, enableAudio, hasUserInteraction } = useNotificationStore();
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if (!audioEnabled && !hasUserInteraction) {
      const timer = setTimeout(() => {
        setShowBanner(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [audioEnabled, hasUserInteraction]);

  const handleEnableAudio = async () => {
    await enableAudio();
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg max-w-sm z-50 border border-blue-400">
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0 pt-0.5">
          <Volume2Icon />
        </div>
        <div className="flex-1">
          <h4 className="font-semibold mb-1">Разрешить звуковые уведомления?</h4>
          <p className="text-sm text-blue-100 mb-3">
            Чтобы получать звуковые оповещения о сообщениях и звонках
          </p>
          <div className="flex space-x-2">
            <button
              onClick={handleEnableAudio}
              className="bg-white text-blue-600 px-3 py-2 rounded text-sm font-medium hover:bg-blue-50 transition-colors flex-1"
            >
              Разрешить звуки
            </button>
            <button
              onClick={() => setShowBanner(false)}
              className="bg-transparent border border-white/30 px-3 py-2 rounded text-sm font-medium hover:bg-white/10 transition-colors"
            >
              Позже
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Volume2Icon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="4" height="12" x="2" y="6" rx="1" />
      <path d="M7 9v6" />
      <path d="M15 8.6a5 5 0 0 1 0 6.8" />
      <path d="M18 6.6a9 9 0 0 1 0 10.8" />
    </svg>
  );
}