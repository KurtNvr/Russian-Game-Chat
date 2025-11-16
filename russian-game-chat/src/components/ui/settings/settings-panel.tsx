// src/components/ui/settings/settings-panel.tsx
'use client';

import { useState } from 'react';
import { useNotificationStore } from '@/stores/notification-store';
import { useVoiceStore } from '@/stores/voice-store';
import { Button } from '@/components/ui/button';
import { useNotification } from '@/stores/notification-store';

interface SettingsPanelProps {
  onClose: () => void;
}

export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<'audio' | 'notifications' | 'voice' | 'account'>('audio');

  const {
    audioEnabled,
    settings,
    enableAudio,
    disableAudio,
    updateSettings
  } = useNotificationStore();

  const {
    isMuted,
    isDeafened,
    setMuted,
    setDeafen
  } = useVoiceStore();

  // Используем хелпер для уведомлений
  const { playSound } = useNotification();

  const handleAudioToggle = async () => {
    if (audioEnabled) {
      disableAudio();
    } else {
      await enableAudio();
    }
  };

  const handleNotificationToggle = (key: keyof typeof settings, value: boolean) => {
    updateSettings({ [key]: value });
  };

  // Новая функция для обновления сложных объектов
  const handleDoNotDisturbToggle = (updates: Partial<typeof settings.doNotDisturb>) => {
    updateSettings({
      doNotDisturb: {
        ...settings.doNotDisturb,
        ...updates
      }
    });
  };

  const tabs = [
    { id: 'audio', label: '🔊 Аудио', icon: '🔊' },
    { id: 'notifications', label: '🔔 Уведомления', icon: '🔔' },
    { id: 'voice', label: '🎤 Голос', icon: '🎤' },
    { id: 'account', label: '👤 Аккаунт', icon: '👤' }
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg w-full max-w-4xl h-3/4 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">Настройки</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <div className="w-48 bg-gray-900 p-4 border-r border-gray-700">
            <nav className="space-y-1">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full text-left px-4 py-3 rounded-lg font-medium transition-all duration-200 flex items-center space-x-3 ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'text-gray-300 hover:text-white hover:bg-gray-700'
                  }`}
                >
                  <span className="text-lg">{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 overflow-y-auto">
            {activeTab === 'audio' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-white mb-4">Настройки аудио</h3>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Звуковые уведомления</div>
                      <div className="text-gray-400 text-sm">Включить звуки для уведомлений</div>
                    </div>
                    <button
                      onClick={handleAudioToggle}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        audioEnabled
                          ? 'bg-green-500 hover:bg-green-600'
                          : 'bg-gray-600 hover:bg-gray-500'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                          audioEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Громкость уведомлений</div>
                      <div className="text-gray-400 text-sm">Уровень громкости звуковых уведомлений</div>
                    </div>
                    <div className="w-32">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        defaultValue="80"
                        className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer slider"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Тестовый звук</div>
                      <div className="text-gray-400 text-sm">Проверить звуковую систему</div>
                    </div>
                    <Button
                      onClick={() => playSound('message')}
                      variant="outline"
                      size="sm"
                    >
                      Воспроизвести
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-white mb-4">Настройки уведомлений</h3>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Включить уведомления</div>
                      <div className="text-gray-400 text-sm">Получать все типы уведомлений</div>
                    </div>
                    <button
                      onClick={() => handleNotificationToggle('enabled', !settings.enabled)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        settings.enabled
                          ? 'bg-green-500 hover:bg-green-600'
                          : 'bg-gray-600 hover:bg-gray-500'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                          settings.enabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Десктоп уведомления</div>
                      <div className="text-gray-400 text-sm">Показывать уведомления на рабочем столе</div>
                    </div>
                    <button
                      onClick={() => handleNotificationToggle('desktopEnabled', !settings.desktopEnabled)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        settings.desktopEnabled
                          ? 'bg-green-500 hover:bg-green-600'
                          : 'bg-gray-600 hover:bg-gray-500'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                          settings.desktopEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Push уведомления</div>
                      <div className="text-gray-400 text-sm">Получать push-уведомления в браузере</div>
                    </div>
                    <button
                      onClick={() => handleNotificationToggle('pushEnabled', !settings.pushEnabled)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        settings.pushEnabled
                          ? 'bg-green-500 hover:bg-green-600'
                          : 'bg-gray-600 hover:bg-gray-500'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                          settings.pushEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Режим "Не беспокоить" */}
                  <div className="p-4 bg-gray-700/50 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="text-white font-medium">Режим "Не беспокоить"</div>
                        <div className="text-gray-400 text-sm">Отключить все уведомления</div>
                      </div>
                      <button
                        onClick={() => handleDoNotDisturbToggle({ enabled: !settings.doNotDisturb.enabled })}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          settings.doNotDisturb.enabled
                            ? 'bg-red-500 hover:bg-red-600'
                            : 'bg-gray-600 hover:bg-gray-500'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                            settings.doNotDisturb.enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {settings.doNotDisturb.enabled && (
                      <div className="space-y-3 mt-3 p-3 bg-gray-600/30 rounded">
                        <div className="flex items-center justify-between">
                          <span className="text-gray-300 text-sm">Разрешить упоминания</span>
                          <button
                            onClick={() => handleDoNotDisturbToggle({
                              allowMentions: !settings.doNotDisturb.allowMentions
                            })}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                              settings.doNotDisturb.allowMentions
                                ? 'bg-blue-500 hover:bg-blue-600'
                                : 'bg-gray-500 hover:bg-gray-400'
                            }`}
                          >
                            <span
                              className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform duration-200 ${
                                settings.doNotDisturb.allowMentions ? 'translate-x-5' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-gray-300 text-sm">Разрешить звонки</span>
                          <button
                            onClick={() => handleDoNotDisturbToggle({
                              allowCalls: !settings.doNotDisturb.allowCalls
                            })}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                              settings.doNotDisturb.allowCalls
                                ? 'bg-blue-500 hover:bg-blue-600'
                                : 'bg-gray-500 hover:bg-gray-400'
                            }`}
                          >
                            <span
                              className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform duration-200 ${
                                settings.doNotDisturb.allowCalls ? 'translate-x-5' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'voice' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-white mb-4">Настройки голоса</h3>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Микрофон</div>
                      <div className="text-gray-400 text-sm">Включить/выключить микрофон</div>
                    </div>
                    <button
                      onClick={() => setMuted(!isMuted)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        !isMuted
                          ? 'bg-green-500 hover:bg-green-600'
                          : 'bg-red-500 hover:bg-red-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                          !isMuted ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Режим без звука</div>
                      <div className="text-gray-400 text-sm">Отключить входящий звук</div>
                    </div>
                    <button
                      onClick={() => setDeafen(!isDeafened)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        !isDeafened
                          ? 'bg-green-500 hover:bg-green-600'
                          : 'bg-red-500 hover:bg-red-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                          !isDeafened ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Чувствительность голоса</div>
                      <div className="text-gray-400 text-sm">Настройка активации по голосу</div>
                    </div>
                    <div className="w-32">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        defaultValue="50"
                        className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer slider"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Шумоподавление</div>
                      <div className="text-gray-400 text-sm">Уменьшение фонового шума</div>
                    </div>
                    <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-green-500">
                      <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-6" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'account' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-white mb-4">Настройки аккаунта</h3>

                <div className="space-y-4">
                  <div className="p-4 bg-gray-700/50 rounded-lg">
                    <div className="text-white font-medium mb-2">Внешний вид</div>
                    <div className="flex space-x-3">
                      <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">
                        Темная тема
                      </button>
                      <button className="px-4 py-2 bg-gray-600 text-white rounded-lg text-sm">
                        Светлая тема
                      </button>
                      <button className="px-4 py-2 bg-gray-600 text-white rounded-lg text-sm">
                        Системная
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-gray-700/50 rounded-lg">
                    <div className="text-white font-medium mb-2">Язык</div>
                    <select className="w-full bg-gray-600 border border-gray-500 rounded-lg px-3 py-2 text-white">
                      <option value="ru">Русский</option>
                      <option value="en">English</option>
                    </select>
                  </div>

                  <div className="p-4 bg-gray-700/50 rounded-lg">
                    <div className="text-white font-medium mb-2">Безопасность</div>
                    <div className="space-y-2">
                      <button className="w-full text-left px-3 py-2 bg-gray-600 hover:bg-gray-500 rounded text-white text-sm transition-colors">
                        Сменить пароль
                      </button>
                      <button className="w-full text-left px-3 py-2 bg-gray-600 hover:bg-gray-500 rounded text-white text-sm transition-colors">
                        Двухфакторная аутентификация
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end space-x-3 p-6 border-t border-gray-700">
          <Button variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={onClose}>
            Сохранить изменения
          </Button>
        </div>
      </div>
    </div>
  );
}