// src/components/ui/audio-permission.tsx
"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useNotificationStore } from '@/stores/notification-store';

export function AudioPermissionRequest() {
  const [showPrompt, setShowPrompt] = useState(false);
  const { initializeAudio, audioEnabled } = useNotificationStore();

  useEffect(() => {
    // Проверяем, нужно ли запрашивать разрешение
    const checkAudioPermission = async () => {
      try {
        // Пытаемся воспроизвести тестовый звук
        const audio = new Audio();
        audio.volume = 0;
        await audio.play();

        // Если успешно, инициализируем аудио систему
        initializeAudio();
      } catch (error) {
        // Если autoplay заблокирован, показываем промпт
        setShowPrompt(true);
      }
    };

    if (!audioEnabled) {
      checkAudioPermission();
    }
  }, [audioEnabled, initializeAudio]);

  const handleAllowAudio = async () => {
    try {
      // Создаем интерактивное событие для разблокировки autoplay
      const audio = new Audio('/sounds/test-sound.mp3');
      audio.volume = 0.1;
      await audio.play();

      // Инициализируем аудио систему
      initializeAudio();
      setShowPrompt(false);
    } catch (error) {
      console.error('Failed to enable audio:', error);
      // Можно показать инструкцию для ручного разрешения
    }
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-gray-800 p-6 rounded-lg max-w-md">
        <h3 className="text-lg font-semibold mb-2">Разрешить звуковые уведомления?</h3>
        <p className="text-gray-300 mb-4">
          Для работы звуковых уведомлений необходимо ваше разрешение
        </p>
        <div className="flex gap-3">
          <Button onClick={handleAllowAudio} variant="default">
            Разрешить
          </Button>
          <Button onClick={() => setShowPrompt(false)} variant="outline">
            Позже
          </Button>
        </div>
      </div>
    </div>
  );
}