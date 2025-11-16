'use client';

import { useState, useEffect } from 'react';
import { useFriendStore } from '@/stores/friend-store';
import { useNotificationStore } from '@/stores/notification-store';
import { useVoiceChannelStore } from '@/stores/voice-channel-store';

export function AdvancedDashboard() {
  const [activeTab, setActiveTab] = useState<'overview' | 'friends' | 'voice' | 'activity' | 'settings'>('overview');
  const { friends, pendingRequests } = useFriendStore();
  const { audioEnabled, enableAudio, disableAudio, settings, updateSettings } = useNotificationStore();
  const { currentChannel, connectionState } = useVoiceChannelStore();

  const onlineFriends = friends.filter(f => f.status === 'online');
  const idleFriends = friends.filter(f => f.status === 'idle');
  const dndFriends = friends.filter(f => f.status === 'dnd');

  // Статистика сервера
  const [serverStats, setServerStats] = useState({
    onlineUsers: 47,
    activeChannels: 12,
    voiceConnections: 8,
    totalMessages: 1247,
    serverUptime: '99.8%'
  });

  // Активность в реальном времени
  const [recentActivity, setRecentActivity] = useState([
    { id: 1, user: 'Alex', action: 'присоединился к голосовому каналу', time: '2 мин назад', type: 'voice' },
    { id: 2, user: 'Maria', action: 'отправил сообщение в #general', time: '5 мин назад', type: 'message' },
    { id: 3, user: 'Server', action: 'обновление системы завершено', time: '10 мин назад', type: 'system' },
    { id: 4, user: 'John', action: 'добавил нового друга', time: '15 мин назад', type: 'friend' }
  ]);

  const voiceChannels = [
    { id: 1, name: '🎮 Игровой чат', users: 3, capacity: 10 },
    { id: 2, name: '💬 Общий голосовой', users: 5, capacity: 15 },
    { id: 3, name: '🎵 Музыка', users: 0, capacity: 5 },
    { id: 4, name: '📚 Учеба', users: 2, capacity: 8 }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Main Container */}
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">
                Russian Game Chat
              </h1>
              <p className="text-gray-400 flex items-center space-x-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                <span>Система работает стабильно • {serverStats.onlineUsers} пользователей онлайн</span>
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-white font-semibold">User123</div>
                <div className="text-gray-400 text-sm">#0421</div>
              </div>
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                U
              </div>
            </div>
          </div>
        </header>

        {/* Navigation Tabs */}
        <nav className="bg-gray-800 rounded-xl p-1 mb-8 border border-gray-700">
          <div className="flex space-x-1">
            {[
              { id: 'overview', label: 'Обзор', icon: '📊', badge: null },
              { id: 'friends', label: 'Друзья', icon: '👥', badge: pendingRequests.length },
              { id: 'voice', label: 'Голосовые', icon: '🎧', badge: voiceChannels.reduce((acc, ch) => acc + ch.users, 0) },
              { id: 'activity', label: 'Активность', icon: '🔄', badge: null },
              { id: 'settings', label: 'Настройки', icon: '⚙️', badge: null }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                    : 'text-gray-300 hover:text-white hover:bg-gray-700'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                {tab.badge && tab.badge > 0 && (
                  <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full min-w-6 flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </nav>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Left Column - Статистика и друзья */}
          <div className="lg:col-span-2 space-y-6">
            {/* Статистика сервера */}
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                <span className="w-3 h-3 bg-green-500 rounded-full mr-3 animate-pulse"></span>
                Статистика сервера
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Онлайн', value: serverStats.onlineUsers, color: 'text-green-400', icon: '🟢' },
                  { label: 'Каналы', value: serverStats.activeChannels, color: 'text-blue-400', icon: '🔊' },
                  { label: 'Голосовые', value: serverStats.voiceConnections, color: 'text-purple-400', icon: '🎤' },
                  { label: 'Аптайм', value: serverStats.serverUptime, color: 'text-emerald-400', icon: '⚡' }
                ].map((stat, index) => (
                  <div key={index} className="text-center p-4 bg-gray-700/30 rounded-xl hover:bg-gray-700/50 transition-colors">
                    <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
                    <div className="text-gray-400 text-sm flex items-center justify-center space-x-1">
                      <span>{stat.icon}</span>
                      <span>{stat.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Голосовые каналы */}
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-white flex items-center">
                  <span className="w-3 h-3 bg-blue-500 rounded-full mr-3"></span>
                  Голосовые каналы
                </h2>
                <span className="text-gray-400 text-sm">
                  {voiceChannels.reduce((acc, ch) => acc + ch.users, 0)} участников
                </span>
              </div>
              <div className="space-y-3">
                {voiceChannels.map(channel => (
                  <div
                    key={channel.id}
                    className="flex items-center justify-between p-4 bg-gray-700/30 rounded-xl hover:bg-gray-700/50 transition-all duration-200 cursor-pointer group border border-transparent hover:border-blue-500/30"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                        <span className="text-white text-lg">
                          {channel.name.split(' ')[0]}
                        </span>
                      </div>
                      <div>
                        <div className="text-white font-medium">{channel.name}</div>
                        <div className="text-gray-400 text-sm">
                          {channel.users}/{channel.capacity} участников
                        </div>
                      </div>
                    </div>
                    <button className="opacity-0 group-hover:opacity-100 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-all duration-200">
                      Присоединиться
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Друзья и активность */}
          <div className="space-y-6">
            {/* Статус друзей */}
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                <span className="w-3 h-3 bg-purple-500 rounded-full mr-3"></span>
                Друзья
              </h2>

              {/* Онлайн друзья */}
              {onlineFriends.length > 0 && (
                <div className="mb-4">
                  <div className="text-green-400 text-sm font-medium mb-2 flex items-center">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                    В сети ({onlineFriends.length})
                  </div>
                  <div className="space-y-2">
                    {onlineFriends.slice(0, 3).map(friend => (
                      <div key={friend.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-700/50 transition-colors">
                        <div className="flex items-center space-x-3">
                          <div className="relative">
                            <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                              {friend.username[0].toUpperCase()}
                            </div>
                            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-800"></div>
                          </div>
                          <span className="text-white text-sm">{friend.username}</span>
                        </div>
                        <div className="flex space-x-1">
                          <button className="w-6 h-6 bg-gray-600 hover:bg-gray-500 rounded text-xs transition-colors">
                            💬
                          </button>
                          <button className="w-6 h-6 bg-gray-600 hover:bg-blue-500 rounded text-xs transition-colors">
                            📞
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Недавняя активность */}
              <div>
                <div className="text-gray-400 text-sm font-medium mb-2">Недавняя активность</div>
                <div className="space-y-3">
                  {recentActivity.slice(0, 3).map(activity => (
                    <div key={activity.id} className="flex items-start space-x-3 p-2 rounded-lg hover:bg-gray-700/30 transition-colors">
                      <div className={`w-2 h-2 rounded-full mt-2 ${
                        activity.type === 'voice' ? 'bg-blue-500' :
                        activity.type === 'message' ? 'bg-green-500' :
                        activity.type === 'system' ? 'bg-yellow-500' : 'bg-purple-500'
                      }`}></div>
                      <div className="flex-1">
                        <div className="text-white text-sm">
                          <span className="font-medium">{activity.user}</span> {activity.action}
                        </div>
                        <div className="text-gray-500 text-xs">{activity.time}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Быстрые настройки */}
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                <span className="w-3 h-3 bg-yellow-500 rounded-full mr-3"></span>
                Быстрые настройки
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-white font-medium">Звуковые уведомления</div>
                    <div className="text-gray-400 text-sm">Вкл/Выкл звуки чата</div>
                  </div>
                  <button
                    onClick={audioEnabled ? disableAudio : enableAudio}
                    className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors ${
                      audioEnabled
                        ? 'bg-green-500 hover:bg-green-600'
                        : 'bg-gray-600 hover:bg-gray-500'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                        audioEnabled ? 'translate-x-8' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-white font-medium">Темная тема</div>
                    <div className="text-gray-400 text-sm">Системная тема</div>
                  </div>
                  <div className="relative inline-flex h-7 w-14 items-center rounded-full bg-gray-600">
                    <span className="inline-block h-5 w-5 transform rounded-full bg-white translate-x-8" />
                  </div>
                </div>

                <button className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105">
                  Полные настройки
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar - Статус соединения */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-4 border border-gray-700/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  connectionState === 'connected' ? 'bg-green-500 animate-pulse' :
                  connectionState === 'connecting' ? 'bg-yellow-500' :
                  'bg-red-500'
                }`}></div>
                <span className="text-white text-sm">
                  {connectionState === 'connected' ? 'Подключено' :
                   connectionState === 'connecting' ? 'Подключение...' : 'Отключено'}
                </span>
              </div>

              {currentChannel && (
                <div className="flex items-center space-x-2 text-blue-400 text-sm">
                  <span>🎧</span>
                  <span>В канале: {currentChannel}</span>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-3 text-gray-400 text-sm">
              <span>Ping: 24ms</span>
              <span>•</span>
              <span>CPU: 12%</span>
              <span>•</span>
              <span>Память: 64%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}