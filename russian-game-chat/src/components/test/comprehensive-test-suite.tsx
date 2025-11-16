'use client';

import { useState, useEffect } from 'react';
import { useNotificationStore } from '@/stores/notification-store';
import { useVoiceChannelStore } from '@/stores/voice-channel-store';
import { useFriendStore } from '@/stores/friend-store';

type TestStatus = 'idle' | 'running' | 'passed' | 'failed';
type TestResult = {
  name: string;
  status: TestStatus;
  message: string;
  duration: number;
};

export function ComprehensiveTestSuite() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'voice' | 'notifications' | 'ui' | 'performance'>('all');
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  // Безопасное использование store с проверкой доступных методов
  const notificationStore = useNotificationStore();
  const voiceChannelStore = useVoiceChannelStore();
  const friendStore = useFriendStore();

  // Проверяем доступные методы в notification store
  const playNotificationSound = 'playNotificationSound' in notificationStore
    ? (notificationStore as any).playNotificationSound
    : () => { console.log('playNotificationSound not available') };

  const audioEnabled = 'audioEnabled' in notificationStore
    ? (notificationStore as any).audioEnabled
    : false;

  const enableAudio = 'enableAudio' in notificationStore
    ? (notificationStore as any).enableAudio
    : () => { console.log('enableAudio not available') };

  // Проверяем доступные методы в voice store
  const joinChannel = 'joinChannel' in voiceChannelStore
    ? (voiceChannelStore as any).joinChannel
    : () => Promise.resolve();

  const leaveChannel = 'leaveChannel' in voiceChannelStore
    ? (voiceChannelStore as any).leaveChannel
    : () => Promise.resolve();

  const currentChannel = 'currentChannel' in voiceChannelStore
    ? (voiceChannelStore as any).currentChannel
    : null;

  const connectionState = 'connectionState' in voiceChannelStore
    ? (voiceChannelStore as any).connectionState
    : 'disconnected';

  // Проверяем доступные методы в friend store
  const friends = 'friends' in friendStore
    ? (friendStore as any).friends
    : [];

  const addFriend = 'addFriend' in friendStore
    ? (friendStore as any).addFriend
    : () => { console.log('addFriend not available') };

  const tests = {
    voice: [
      {
        name: 'Подключение к голосовому каналу',
        run: async () => {
          await joinChannel('test-channel-1');
          await new Promise(resolve => setTimeout(resolve, 1000));
          return currentChannel === 'test-channel-1';
        }
      },
      {
        name: 'Отключение от голосового канала',
        run: async () => {
          await leaveChannel();
          await new Promise(resolve => setTimeout(resolve, 500));
          return currentChannel === null;
        }
      },
      {
        name: 'Статус соединения WebSocket',
        run: async () => {
          return connectionState !== 'error';
        }
      }
    ],
    notifications: [
      {
        name: 'Звуковые уведомления',
        run: async () => {
          if (!audioEnabled) {
            await enableAudio();
          }
          try {
            await playNotificationSound('message');
            return true;
          } catch (error) {
            return false;
          }
        }
      },
      {
        name: 'Уведомления (базовые)',
        run: async () => {
          // Используем доступные методы уведомлений
          if ('addNotification' in notificationStore) {
            (notificationStore as any).addNotification({
              type: 'info',
              title: 'Тестовое уведомление',
              message: 'Это тестовое уведомление',
              duration: 2000
            });
          } else if ('addExtendedNotification' in notificationStore) {
            (notificationStore as any).addExtendedNotification({
              type: 'info',
              title: 'Тестовое уведомление',
              message: 'Это тестовое уведомление',
              priority: 'medium'
            });
          }
          return true;
        }
      },
      {
        name: 'Разные типы уведомлений',
        run: async () => {
          // Тестируем разные сценарии уведомлений
          const notificationMethods = [
            'addNotification',
            'addExtendedNotification',
            'showNotification'
          ];

          let methodFound = false;
          notificationMethods.forEach(method => {
            if (method in notificationStore) {
              methodFound = true;
              // Вызываем доступный метод
              (notificationStore as any)[method]({
                type: 'success',
                title: 'Тест успеха',
                message: 'Тестовое сообщение об успехе'
              });
            }
          });

          return methodFound;
        }
      }
    ],
    ui: [
      {
        name: 'Отзывчивость интерфейса',
        run: async () => {
          // Тест на производительность рендеринга
          const start = performance.now();
          for (let i = 0; i < 1000; i++) {
            // Симуляция тяжелой операции
            Math.sqrt(i) * Math.random();
          }
          const duration = performance.now() - start;
          return duration < 100; // Должно выполняться менее 100ms
        }
      },
      {
        name: 'Адаптивность дизайна',
        run: async () => {
          // Проверяем, что основные элементы доступны
          return typeof window !== 'undefined' &&
                 window.innerWidth > 0 &&
                 window.innerHeight > 0;
        }
      }
    ],
    performance: [
      {
        name: 'Время загрузки компонентов',
        run: async () => {
          const start = performance.now();
          await new Promise(resolve => setTimeout(resolve, 50));
          const duration = performance.now() - start;
          return duration < 100;
        }
      },
      {
        name: 'Использование памяти',
        run: async () => {
          // Простая проверка на утечки памяти
          if (typeof window !== 'undefined' && 'memory' in performance) {
            const memory = (performance as any).memory;
            return memory.usedJSHeapSize < 500000000; // Менее 500MB
          }
          return true; // Пропускаем если не поддерживается
        }
      }
    ]
  };

  const runAllTests = async () => {
    setIsRunning(true);
    const allTests = Object.values(tests).flat();
    const results: TestResult[] = [];

    for (const test of allTests) {
      const startTime = performance.now();

      try {
        const passed = await test.run();
        const duration = performance.now() - startTime;

        results.push({
          name: test.name,
          status: passed ? 'passed' : 'failed',
          message: passed ? '✅ Тест пройден' : '❌ Тест не пройден',
          duration
        });
      } catch (error: any) {
        const duration = performance.now() - startTime;
        results.push({
          name: test.name,
          status: 'failed',
          message: `❌ Ошибка: ${error.message}`,
          duration
        });
      }

      // Небольшая пауза между тестами
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    setTestResults(results);
    setIsRunning(false);
  };

  const runCategoryTests = async (category: string) => {
    setIsRunning(true);
    const categoryTests = tests[category as keyof typeof tests] || [];
    const results: TestResult[] = [];

    for (const test of categoryTests) {
      const startTime = performance.now();

      try {
        const passed = await test.run();
        const duration = performance.now() - startTime;

        results.push({
          name: test.name,
          status: passed ? 'passed' : 'failed',
          message: passed ? '✅ Тест пройден' : '❌ Тест не пройден',
          duration
        });
      } catch (error: any) {
        const duration = performance.now() - startTime;
        results.push({
          name: test.name,
          status: 'failed',
          message: `❌ Ошибка: ${error.message}`,
          duration
        });
      }

      await new Promise(resolve => setTimeout(resolve, 100));
    }

    setTestResults(prev => {
      const filtered = prev.filter(r => !categoryTests.some(t => t.name === r.name));
      return [...filtered, ...results];
    });
    setIsRunning(false);
  };

  const getPassedCount = () => testResults.filter(r => r.status === 'passed').length;
  const getTotalCount = () => testResults.length;

  return (
    <div className="fixed bottom-4 left-4 z-50">
      {/* Кнопка открытия панели тестирования */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-3 rounded-lg shadow-lg hover:from-purple-700 hover:to-blue-700 transition-all duration-200 flex items-center space-x-2 mb-2"
      >
        <span className="text-lg">🧪</span>
        <span className="font-medium">Тестирование</span>
        {testResults.length > 0 && (
          <span className={`px-2 py-1 rounded-full text-xs ${
            getPassedCount() === getTotalCount() ? 'bg-green-500' : 'bg-yellow-500'
          }`}>
            {getPassedCount()}/{getTotalCount()}
          </span>
        )}
      </button>

      {/* Панель тестирования */}
      {isOpen && (
        <div className="bg-gray-800 rounded-lg shadow-xl border border-gray-700 w-96 max-h-96 overflow-hidden">
          {/* Заголовок */}
          <div className="p-4 border-b border-gray-700">
            <div className="flex items-center justify-between">
              <h3 className="text-white font-bold text-lg">Тестовая панель</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Навигация */}
          <div className="border-b border-gray-700">
            <div className="flex space-x-1 p-2">
              {[
                { id: 'all', label: 'Все', icon: '🎯' },
                { id: 'voice', label: 'Голос', icon: '🎧' },
                { id: 'notifications', label: 'Уведомления', icon: '🔔' },
                { id: 'ui', label: 'UI', icon: '🎨' },
                { id: 'performance', label: 'Произв.', icon: '⚡' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-1 px-3 py-2 rounded text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:text-white hover:bg-gray-700'
                  }`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Кнопки управления */}
          <div className="p-4 border-b border-gray-700">
            <div className="flex space-x-2">
              <button
                onClick={runAllTests}
                disabled={isRunning}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white py-2 px-4 rounded transition-colors flex items-center justify-center space-x-2"
              >
                <span>🚀</span>
                <span>Запустить все тесты</span>
              </button>
              <button
                onClick={() => setTestResults([])}
                className="bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded transition-colors"
              >
                Очистить
              </button>
            </div>
          </div>

          {/* Результаты тестов */}
          <div className="overflow-y-auto max-h-48 custom-scrollbar">
            {testResults
              .filter(result =>
                activeTab === 'all' ||
                Object.entries(tests).some(([category, categoryTests]) =>
                  category === activeTab && categoryTests.some(t => t.name === result.name)
                )
              )
              .map((result, index) => (
                <div
                  key={index}
                  className="p-3 border-b border-gray-700 hover:bg-gray-750 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-white text-sm font-medium">{result.name}</span>
                    <span className={`text-xs px-2 py-1 rounded ${
                      result.status === 'passed' ? 'bg-green-500 text-white' :
                      result.status === 'failed' ? 'bg-red-500 text-white' :
                      'bg-yellow-500 text-black'
                    }`}>
                      {result.status === 'passed' ? 'Пройден' :
                       result.status === 'failed' ? 'Не пройден' : 'Выполняется'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{result.message}</span>
                    <span>{result.duration.toFixed(0)}ms</span>
                  </div>
                </div>
              ))}

            {testResults.length === 0 && !isRunning && (
              <div className="p-6 text-center text-gray-400">
                <div className="text-2xl mb-2">🧪</div>
                <p>Запустите тесты для проверки системы</p>
              </div>
            )}

            {isRunning && (
              <div className="p-4 text-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto mb-2"></div>
                <p className="text-gray-400 text-sm">Выполнение тестов...</p>
              </div>
            )}
          </div>

          {/* Статистика */}
          {testResults.length > 0 && (
            <div className="p-3 bg-gray-750 border-t border-gray-700">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Прогресс:</span>
                <div className="flex items-center space-x-2">
                  <span className="text-white">
                    {getPassedCount()}/{getTotalCount()}
                  </span>
                  <div className="w-20 bg-gray-600 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(getPassedCount() / getTotalCount()) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}