'use client';

import { useState, useEffect } from 'react';
import { useVoiceChannelStore } from '@/stores/voice-channel-store';
import { useNotificationStore } from '@/stores/notification-store';

export function InteractiveVoiceTest() {
  const [step, setStep] = useState(0);
  const [isTesting, setIsTesting] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  // Безопасное использование store с проверкой доступных методов
  const voiceChannelStore = useVoiceChannelStore();
  const notificationStore = useNotificationStore();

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

  // Проверяем доступные методы в notification store
  const audioEnabled = 'audioEnabled' in notificationStore
    ? (notificationStore as any).audioEnabled
    : false;

  const addLog = (message: string, type: 'info' | 'success' | 'error' = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
    setLogs(prev => [...prev, `${timestamp} ${icon} ${message}`]);
  };

  // Функция для добавления уведомлений (использует доступные методы)
  const addTestNotification = (title: string, message: string, type: string = 'info') => {
    // Пробуем разные доступные методы уведомлений
    const notificationMethods = [
      'addNotification',
      'addExtendedNotification',
      'showNotification'
    ];

    for (const method of notificationMethods) {
      if (method in notificationStore) {
        try {
          (notificationStore as any)[method]({
            type: type,
            title: title,
            message: message,
            duration: 3000
          });
          break;
        } catch (error) {
          console.warn(`Method ${method} failed:`, error);
        }
      }
    }
  };

  const testSteps = [
    {
      name: 'Инициализация теста',
      action: async () => {
        addLog('Начинаем тестирование голосовых каналов...');
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    },
    {
      name: 'Подключение к тестовому каналу',
      action: async () => {
        addLog('Попытка подключения к каналу "test-voice-1"...');
        await joinChannel('test-voice-1');
        await new Promise(resolve => setTimeout(resolve, 2000));

        if (currentChannel === 'test-voice-1') {
          addLog('Успешно подключились к голосовому каналу', 'success');
          addTestNotification('Тест подключения', 'Успешное подключение к каналу', 'success');
        } else {
          throw new Error('Не удалось подключиться к каналу');
        }
      }
    },
    {
      name: 'Проверка статуса соединения',
      action: async () => {
        addLog(`Проверяем статус соединения: ${connectionState}`);
        await new Promise(resolve => setTimeout(resolve, 1000));

        if (connectionState === 'connected') {
          addLog('WebSocket соединение активно', 'success');
        } else {
          addLog('Проблемы с WebSocket соединением', 'error');
        }
      }
    },
    {
      name: 'Симуляция голосовой активности',
      action: async () => {
        addLog('Симулируем голосовую активность...');

        // Симуляция входящих уведомлений
        const activities = [
          { type: 'info', message: 'User1 присоединился к каналу' },
          { type: 'info', message: 'User1 начал говорить' },
          { type: 'info', message: 'User1 перестал говорить' },
          { type: 'info', message: 'User2 присоединился к каналу' },
        ];

        for (const activity of activities) {
          await new Promise(resolve => setTimeout(resolve, 800));
          addTestNotification('Тест активности', activity.message, activity.type);
          addLog(`Событие: ${activity.message}`);
        }

        addLog('Симуляция активности завершена', 'success');
      }
    },
    {
      name: 'Отключение от канала',
      action: async () => {
        addLog('Отключаемся от голосового канала...');
        await leaveChannel();
        await new Promise(resolve => setTimeout(resolve, 1000));

        if (currentChannel === null) {
          addLog('Успешно отключились от канала', 'success');
          addTestNotification('Тест отключения', 'Успешное отключение от канала', 'info');
        } else {
          throw new Error('Не удалось отключиться от канала');
        }
      }
    },
    {
      name: 'Проверка звуковых уведомлений',
      action: async () => {
        if (!audioEnabled) {
          addLog('Звуковые уведомления отключены - пропускаем тест', 'info');
          return;
        }

        addLog('Тестируем звуковые уведомления...');

        // Проверяем доступность метода playNotificationSound
        if ('playNotificationSound' in notificationStore) {
          const soundTypes = ['message', 'success', 'error', 'voice_connected'];

          for (const soundType of soundTypes) {
            await new Promise(resolve => setTimeout(resolve, 500));
            addLog(`Воспроизводим звук: ${soundType}`);
            try {
              (notificationStore as any).playNotificationSound(soundType);
            } catch (error) {
              addLog(`Ошибка воспроизведения звука ${soundType}`, 'error');
            }
          }

          addLog('Тест звуковых уведомлений завершен', 'success');
        } else {
          addLog('Метод playNotificationSound недоступен', 'info');
        }
      }
    }
  ];

  const runNextStep = async () => {
    if (step >= testSteps.length) return;

    setIsTesting(true);
    const currentStep = testSteps[step];

    try {
      addLog(`Шаг ${step + 1}/${testSteps.length}: ${currentStep.name}`);
      await currentStep.action();
      setStep(prev => prev + 1);
    } catch (error: any) {
      addLog(`Ошибка на шаге ${step + 1}: ${error.message}`, 'error');
    } finally {
      setIsTesting(false);
    }
  };

  const runAllSteps = async () => {
    setIsTesting(true);
    setLogs([]);
    setStep(0);

    for (let i = 0; i < testSteps.length; i++) {
      const currentStep = testSteps[i];

      try {
        addLog(`Шаг ${i + 1}/${testSteps.length}: ${currentStep.name}`);
        await currentStep.action();
        setStep(i + 1);
      } catch (error: any) {
        addLog(`Ошибка на шаге ${i + 1}: ${error.message}`, 'error');
        break;
      }

      await new Promise(resolve => setTimeout(resolve, 500));
    }

    setIsTesting(false);
    addLog('Тестирование завершено!', 'success');
  };

  const resetTest = () => {
    setStep(0);
    setLogs([]);
    leaveChannel();
  };

  const progress = (step / testSteps.length) * 100;

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      <h3 className="text-xl font-bold text-white mb-4">Интерактивный тест голосовых каналов</h3>

      {/* Прогресс бар */}
      <div className="mb-6">
        <div className="flex justify-between text-sm text-gray-400 mb-2">
          <span>Прогресс тестирования</span>
          <span>{step}/{testSteps.length} шагов</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-3">
          <div
            className="bg-gradient-to-r from-blue-500 to-green-500 h-3 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      {/* Кнопки управления */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={runNextStep}
          disabled={isTesting || step >= testSteps.length}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-4 py-2 rounded transition-colors flex items-center space-x-2"
        >
          <span>⏭️</span>
          <span>Следующий шаг</span>
        </button>

        <button
          onClick={runAllSteps}
          disabled={isTesting}
          className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-4 py-2 rounded transition-colors flex items-center space-x-2"
        >
          <span>🚀</span>
          <span>Запустить все</span>
        </button>

        <button
          onClick={resetTest}
          className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded transition-colors flex items-center space-x-2"
        >
          <span>🔄</span>
          <span>Сбросить</span>
        </button>
      </div>

      {/* Текущий статус */}
      <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
        <div className="bg-gray-700 p-3 rounded">
          <div className="text-gray-400">Текущий канал</div>
          <div className="text-white font-medium">{currentChannel || 'Не подключен'}</div>
        </div>
        <div className="bg-gray-700 p-3 rounded">
          <div className="text-gray-400">Статус соединения</div>
          <div className={`font-medium ${
            connectionState === 'connected' ? 'text-green-400' :
            connectionState === 'connecting' ? 'text-yellow-400' :
            'text-red-400'
          }`}>
            {connectionState || 'Неизвестно'}
          </div>
        </div>
      </div>

      {/* Логи тестирования */}
      <div className="bg-black rounded p-4 h-64 overflow-y-auto custom-scrollbar">
        <div className="font-mono text-sm space-y-2">
          {logs.length === 0 ? (
            <div className="text-gray-500 text-center py-8">
              Логи тестирования появятся здесь...
            </div>
          ) : (
            logs.map((log, index) => (
              <div key={index} className="border-b border-gray-800 pb-2 last:border-b-0">
                {log}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Следующий шаг */}
      {step < testSteps.length && (
        <div className="mt-4 p-3 bg-blue-500/20 rounded border border-blue-500/30">
          <div className="text-blue-300 text-sm">
            <strong>Следующий шаг:</strong> {testSteps[step].name}
          </div>
        </div>
      )}

      {step >= testSteps.length && logs.length > 0 && (
        <div className="mt-4 p-3 bg-green-500/20 rounded border border-green-500/30">
          <div className="text-green-300 text-sm font-medium">
            ✅ Все тесты завершены успешно!
          </div>
        </div>
      )}
    </div>
  );
}