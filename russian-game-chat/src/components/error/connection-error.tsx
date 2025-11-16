// components/error/connection-error.tsx
'use client';

import { Button } from '@/components/ui/button';
import { RefreshCw, Server } from 'lucide-react';

interface ConnectionErrorProps {
  onRetry?: () => void;
}

export function ConnectionError({ onRetry }: ConnectionErrorProps) {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-gray-800 rounded-xl p-8 max-w-md w-full text-center">
        <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
          <Server className="w-8 h-8 text-white" />
        </div>

        <h2 className="text-2xl font-bold text-white mb-4">
          Бэкенд недоступен
        </h2>

        <p className="text-gray-400 mb-6">
          Не удалось подключиться к серверу. Убедитесь, что Spring Boot приложение запущено на localhost:8080
        </p>

        <div className="space-y-3 text-sm text-gray-500 text-left bg-gray-700/50 p-4 rounded-lg mb-6">
          <p>Чтобы запустить бэкенд:</p>
          <ol className="list-decimal list-inside space-y-1">
            <li>Откройте терминал в папке Spring Boot проекта</li>
            <li>Выполните команду: <code className="bg-gray-600 px-1 rounded">./mvnw spring-boot:run</code></li>
            <li>Дождитесь сообщения "Started DiscordappApplication"</li>
          </ol>
        </div>

        {onRetry && (
          <Button
            onClick={onRetry}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Попробовать снова
          </Button>
        )}
      </div>
    </div>
  );
}