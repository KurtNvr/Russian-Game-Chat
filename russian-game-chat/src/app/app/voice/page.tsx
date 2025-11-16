'use client';

import { useState } from 'react';
import { AudioSettings } from '@/components/voice/AudioSettings';
import { VoiceTestPanel } from '@/components/voice/VoiceTestPanel';
import { WebRTCStatus } from '@/components/voice/WebRTCStatus';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, Mic, TestTube, Headphones, Volume2 } from 'lucide-react';

export default function VoicePage() {
  const [activeTab, setActiveTab] = useState('settings');

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white mb-2">
          Голосовые настройки
        </h1>
        <p className="text-gray-400">
          Управление аудиоустройствами и настройками голосовой связи
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Настройки
          </TabsTrigger>
          <TabsTrigger value="devices" className="flex items-center gap-2">
            <Mic className="w-4 h-4" />
            Устройства
          </TabsTrigger>
          <TabsTrigger value="test" className="flex items-center gap-2">
            <TestTube className="w-4 h-4" />
            Тестирование
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Основные настройки звука */}
            <AudioSettings />

            {/* Статус соединения */}
            <Card>
              <CardHeader>
                <CardTitle>Статус соединения</CardTitle>
                <CardDescription>
                  Информация о WebRTC подключении
                </CardDescription>
              </CardHeader>
              <CardContent>
                <WebRTCStatus />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="devices">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Информация об устройствах ввода */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mic className="w-5 h-5" />
                  Устройства ввода
                </CardTitle>
                <CardDescription>
                  Микрофоны и источники звука
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 bg-gray-700 rounded-lg">
                    <h4 className="font-semibold text-white mb-2">Доступные микрофоны</h4>
                    <p className="text-sm text-gray-300">
                      Выберите микрофон в настройках для тестирования
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-xs text-green-400">Автоопределение</span>
                    </div>
                  </div>

                  <div className="text-sm text-gray-400 space-y-1">
                    <p>• Автоматическое определение устройств</p>
                    <p>• Поддержка USB-микрофонов</p>
                    <p>• Системные настройки приоритета</p>
                    <p>• Тестирование в реальном времени</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Информация об устройствах вывода */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Headphones className="w-5 h-5" />
                  Устройства вывода
                </CardTitle>
                <CardDescription>
                  Динамики и наушники
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 bg-gray-700 rounded-lg">
                    <h4 className="font-semibold text-white mb-2">Доступные динамики</h4>
                    <p className="text-sm text-gray-300">
                      Выберите устройство вывода в настройках
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-xs text-green-400">Автоопределение</span>
                    </div>
                  </div>

                  <div className="text-sm text-gray-400 space-y-1">
                    <p>• Поддержка Bluetooth-наушников</p>
                    <p>• Многоканальный звук</p>
                    <p>• Индивидуальные настройки громкости</p>
                    <p>• Тест звука доступен</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Дополнительная информация */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Volume2 className="w-5 h-5" />
                  Оптимизация звука
                </CardTitle>
                <CardDescription>
                  Рекомендации для лучшего качества связи
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-white">Для микрофона</h4>
                    <ul className="text-gray-400 space-y-1">
                      <li>• Используйте внешний микрофон</li>
                      <li>• Включите подавление шума</li>
                      <li>• Настройте оптимальную громкость</li>
                      <li>• Проверьте расстояние до микрофона</li>
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold text-white">Для наушников</h4>
                    <ul className="text-gray-400 space-y-1">
                      <li>• Используйте наушники с шумоподавлением</li>
                      <li>• Проверьте баланс громкости</li>
                      <li>• Отключите эхоподавление если есть эхо</li>
                      <li>• Тестируйте в тихом помещении</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="test">
          <VoiceTestPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}