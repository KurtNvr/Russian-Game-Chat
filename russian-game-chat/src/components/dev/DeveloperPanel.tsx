// src/components/dev/DeveloperPanel.tsx
'use client';

import { useState } from 'react';
import { SystemTest } from '@/components/test/SystemTest';
import { VoiceChannelTest } from '@/components/test/voice-channel-test'; // Исправленный импорт
import { useVoiceStore } from '@/stores/voice-store';
import { useNotificationStore } from '@/stores/notification-store';

export function DeveloperPanel() {
  const [activeTab, setActiveTab] = useState<'tests' | 'voice' | 'performance' | 'debug'>('tests');
  const { connectionState, currentChannelId, isConnected } = useVoiceStore();
  const { audioEnabled, settings } = useNotificationStore();

  return (
    <div className="fixed bottom-4 left-4 z-50">
      <details className="bg-gray-800 rounded-lg shadow-xl border border-gray-700 w-96 transition-all duration-200">
        <summary className="p-4 text-white cursor-pointer font-medium hover:bg-gray-750 rounded-lg transition-colors flex items-center justify-between group">
          <div className="flex items-center space-x-3">
            <span className="text-lg">🔧</span>
            <span className="font-semibold">Панель разработчика</span>
          </div>
          <div className="text-gray-400 group-hover:text-white transition-colors transform group-open:rotate-180">
            ▼
          </div>
        </summary>

        <div className="border-t border-gray-700">
          {/* Навигация по вкладкам */}
          <div className="flex border-b border-gray-700">
            <button
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('tests');
              }}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${
                activeTab === 'tests'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:text-white hover:bg-gray-750'
              }`}
            >
              🧪 Тесты
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('voice');
              }}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${
                activeTab === 'voice'
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-300 hover:text-white hover:bg-gray-750'
              }`}
            >
              🎧 Голос
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('debug');
              }}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${
                activeTab === 'debug'
                  ? 'bg-green-600 text-white'
                  : 'text-gray-300 hover:text-white hover:bg-gray-750'
              }`}
            >
              🐛 Отладка
            </button>
          </div>

          {/* Контент вкладок */}
          <div className="max-h-96 overflow-y-auto">
            {activeTab === 'tests' && (
              <div className="p-4">
                <SystemTest />
              </div>
            )}

            {activeTab === 'voice' && (
              <div className="p-4 space-y-4">
                <div className="bg-gray-750 rounded-lg p-4">
                  <h4 className="text-white font-semibold mb-3">🎤 Тест голосовых каналов</h4>
                  <VoiceChannelTest />
                </div>

                <div className="bg-gray-750 rounded-lg p-4">
                  <h4 className="text-white font-semibold mb-3">📊 Статус голосовой системы</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-300">Состояние:</span>
                      <span className={`font-medium ${
                        connectionState === 'connected' ? 'text-green-400' :
                        connectionState === 'connecting' ? 'text-yellow-400' :
                        'text-red-400'
                      }`}>
                        {connectionState}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Канал:</span>
                      <span className="text-blue-400">{currentChannelId || 'Не выбран'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Подключен:</span>
                      <span className={isConnected ? 'text-green-400' : 'text-red-400'}>
                        {isConnected ? 'Да' : 'Нет'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'debug' && (
              <div className="p-4 space-y-4">
                <div className="bg-gray-750 rounded-lg p-4">
                  <h4 className="text-white font-semibold mb-3">🎯 Быстрые действия</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        console.log('🔔 Тестовое уведомление отправлено');
                        if ('Notification' in window && Notification.permission === 'granted') {
                          new Notification('Тест уведомления', {
                            body: 'Ручной тест уведомления',
                            icon: '/favicon.ico'
                          });
                        }
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-3 rounded text-sm transition-colors"
                    >
                      📢 Тест уведомления
                    </button>

                    <button
                      onClick={() => {
                        const { audioEnabled, enableAudio, disableAudio } = useNotificationStore.getState();
                        if (audioEnabled) {
                          disableAudio();
                        } else {
                          enableAudio();
                        }
                      }}
                      className="bg-green-600 hover:bg-green-700 text-white py-2 px-3 rounded text-sm transition-colors"
                    >
                      {audioEnabled ? '🔇 Выкл звук' : '🔊 Вкл звук'}
                    </button>

                    <button
                      onClick={() => {
                        const { joinChannel } = useVoiceStore.getState();
                        joinChannel('test-channel-' + Date.now());
                      }}
                      className="bg-purple-600 hover:bg-purple-700 text-white py-2 px-3 rounded text-sm transition-colors"
                    >
                      🎧 Присоединиться
                    </button>

                    <button
                      onClick={() => {
                        const { leaveChannel } = useVoiceStore.getState();
                        leaveChannel();
                      }}
                      className="bg-red-600 hover:bg-red-700 text-white py-2 px-3 rounded text-sm transition-colors"
                    >
                      🚪 Покинуть канал
                    </button>
                  </div>
                </div>

                <div className="bg-gray-750 rounded-lg p-4">
                  <h4 className="text-white font-semibold mb-3">📝 Логи системы</h4>
                  <div className="bg-black rounded p-3 h-32 overflow-y-auto text-xs font-mono">
                    <div className="text-green-400 space-y-1">
                      <div>🟢 Система инициализирована</div>
                      <div>🔗 Голос: {connectionState}</div>
                      <div>🔊 Аудио: {audioEnabled ? 'Включено' : 'Выключено'}</div>
                      <div>🎧 Канал: {currentChannelId || 'Нет'}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </details>
    </div>
  );
}