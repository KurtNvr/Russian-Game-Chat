// src/components/test/voice-channel-test.tsx
'use client';

import { useState } from 'react';
import { useVoiceStore } from '@/stores/voice-store';

export function VoiceChannelTest() {
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [logs, setLogs] = useState<string[]>([]);
  const { joinChannel, leaveChannel, currentChannelId, isConnected } = useVoiceStore();

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const runTest = async () => {
    setTestStatus('testing');
    setLogs([]);

    addLog('Начало тестирования голосовых каналов...');

    try {
      // Тест 1: Подключение к тестовому каналу
      addLog('Подключение к тестовому каналу...');
      await joinChannel('test-channel-1');

      // Ждем установления соединения
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Тест 2: Проверка состояния
      if (currentChannelId === 'test-channel-1') {
        addLog('✅ Успешное подключение к каналу');
      } else {
        throw new Error('Не удалось подключиться к каналу');
      }

      // Тест 3: Отключение
      addLog('Тестирование отключения...');
      await leaveChannel();

      setTestStatus('success');
      addLog('✅ Все тесты пройдены успешно!');

    } catch (error: unknown) {
      setTestStatus('error');

      // Безопасное извлечение сообщения об ошибке
      let errorMessage = 'Неизвестная ошибка';

      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        errorMessage = error;
      } else if (error && typeof error === 'object' && 'message' in error) {
        errorMessage = String((error as any).message);
      }

      addLog(`❌ Ошибка тестирования: ${errorMessage}`);
    }
  };

  return (
    <div className="p-4 border rounded-lg bg-gray-50 dark:bg-gray-900">
      <h3 className="font-semibold mb-2">Тест голосовых каналов</h3>

      <div className="space-y-2 mb-4">
        <button
          onClick={runTest}
          disabled={testStatus === 'testing'}
          className="px-4 py-2 bg-blue-600 text-white rounded disabled:bg-gray-400"
        >
          {testStatus === 'testing' ? 'Тестирование...' : 'Запустить тест'}
        </button>

        <button
          onClick={() => setLogs([])}
          className="px-4 py-2 bg-gray-500 text-white rounded ml-2"
        >
          Очистить логи
        </button>
      </div>

      <div className="h-48 overflow-y-auto bg-black text-green-400 p-2 rounded font-mono text-sm">
        {logs.length === 0 ? (
          <div className="text-gray-500">Логи появятся здесь после запуска теста...</div>
        ) : (
          logs.map((log, index) => (
            <div key={index}>{log}</div>
          ))
        )}
      </div>

      <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        <div>Текущий статус:
          <span className={`ml-2 font-medium ${
            testStatus === 'success' ? 'text-green-600' :
            testStatus === 'error' ? 'text-red-600' :
            testStatus === 'testing' ? 'text-yellow-600' : 'text-gray-600'
          }`}>
            {testStatus === 'idle' && 'Ожидание'}
            {testStatus === 'testing' && 'Тестирование...'}
            {testStatus === 'success' && 'Успешно'}
            {testStatus === 'error' && 'Ошибка'}
          </span>
        </div>
      </div>
    </div>
  );
}