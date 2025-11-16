// src/components/test/SystemTest.tsx
'use client';

import { useState } from 'react';
import { useNotification } from '@/stores/notification-store';
import { useVoiceStore } from '@/stores/voice-store';

export function SystemTest() {
  const [testResults, setTestResults] = useState<Array<{ test: string; status: 'pending' | 'running' | 'passed' | 'failed'; message: string }>>([]);
  const [isTesting, setIsTesting] = useState(false);

  const { notify, playSound, requestAudioPermission, isAudioEnabled } = useNotification();
  const { joinChannel, leaveChannel, connectionState } = useVoiceStore();

  const tests = [
    {
      name: 'Audio System',
      run: async () => {
        try {
          const success = await requestAudioPermission();
          return success ? '✅ Аудио система работает' : '❌ Нет разрешения на аудио';
        } catch (error) {
          return `❌ Ошибка аудио системы: ${error}`;
        }
      }
    },
    {
      name: 'Notifications',
      run: async () => {
        try {
          playSound('message');
          notify({
            type: 'message',
            title: 'Тест уведомлений',
            message: 'Проверка системы уведомлений'
          });
          return '✅ Система уведомлений работает';
        } catch (error) {
          return `❌ Ошибка уведомлений: ${error}`;
        }
      }
    },
    {
      name: 'Voice Channels',
      run: async () => {
        try {
          await joinChannel('test-channel');
          await new Promise(resolve => setTimeout(resolve, 1000));
          await leaveChannel();
          return '✅ Голосовые каналы работают';
        } catch (error) {
          return `❌ Ошибка голосовых каналов: ${error}`;
        }
      }
    }
  ];

  const runAllTests = async () => {
    setIsTesting(true);
    setTestResults(tests.map(test => ({ test: test.name, status: 'pending', message: 'Ожидание...' })));

    for (let i = 0; i < tests.length; i++) {
      setTestResults(prev => prev.map((item, index) =>
        index === i ? { ...item, status: 'running', message: 'Выполняется...' } : item
      ));

      try {
        const result = await tests[i].run();
        setTestResults(prev => prev.map((item, index) =>
          index === i ? { ...item, status: 'passed', message: result } : item
        ));
      } catch (error) {
        setTestResults(prev => prev.map((item, index) =>
          index === i ? { ...item, status: 'failed', message: `Ошибка: ${error}` } : item
        ));
      }

      await new Promise(resolve => setTimeout(resolve, 500));
    }

    setIsTesting(false);
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
      <h3 className="text-white font-semibold mb-3">🧪 Тестирование системы</h3>

      <button
        onClick={runAllTests}
        disabled={isTesting}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white py-2 px-4 rounded transition-colors mb-4"
      >
        {isTesting ? 'Тестирование...' : 'Запустить все тесты'}
      </button>

      <div className="space-y-2">
        {testResults.map((result, index) => (
          <div key={index} className="flex items-center justify-between p-2 bg-gray-700/50 rounded">
            <span className="text-white text-sm">{result.test}</span>
            <div className="flex items-center space-x-2">
              <span className={`text-xs ${
                result.status === 'passed' ? 'text-green-400' :
                result.status === 'failed' ? 'text-red-400' :
                result.status === 'running' ? 'text-yellow-400' : 'text-gray-400'
              }`}>
                {result.status === 'passed' ? '✅' :
                 result.status === 'failed' ? '❌' :
                 result.status === 'running' ? '🔄' : '⏳'}
              </span>
              <span className="text-gray-300 text-xs">{result.message}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 p-3 bg-gray-700/30 rounded">
        <div className="text-white text-sm mb-2">Текущий статус:</div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="text-gray-300">Аудио: <span className={isAudioEnabled ? 'text-green-400' : 'text-red-400'}>{isAudioEnabled ? 'Включено' : 'Выключено'}</span></div>
          <div className="text-gray-300">Голос: <span className={connectionState === 'connected' ? 'text-green-400' : 'text-yellow-400'}>{connectionState}</span></div>
        </div>
      </div>
    </div>
  );
}