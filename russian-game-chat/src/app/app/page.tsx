'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { useChatStore } from '@/stores/chat-store';
import { useAuthStore } from '@/stores/auth-store';
import { ChatArea } from '@/components/chat/chat-area';
import { WebSocketTest } from '@/components/dev/websocket-test';

// Демо-данные для каналов (на случай если API недоступно)
const DEMO_CHANNELS = [
  { id: '1', name: 'general', type: 'text' as const, position: 1 },
  { id: '2', name: 'gaming', type: 'text' as const, position: 2 },
  { id: '3', name: 'music', type: 'voice' as const, position: 3 },
];

interface Server {
  id: string;
  name: string;
  description?: string;
  owner?: any;
  channels?: any[];
  members?: any[];
  createdAt?: string;
  isPublic?: boolean;
}

interface Channel {
  id: string;
  name: string;
  type: 'text' | 'voice';
  position: number;
  serverId?: string;
}

export default function AppPage() {
  const [user, setUser] = useState<any>(null);
  const [servers, setServers] = useState<Server[]>([]);
  const [currentServer, setCurrentServer] = useState<Server | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiStatus, setApiStatus] = useState<'loading' | 'success' | 'demo' | 'error'>('loading');

  const router = useRouter();
  const { user: storeUser, isAuthenticated } = useAuthStore();
  const {
    currentChannel,
    setCurrentChannel,
    setChannels: setStoreChannels,
    loadChannelHistory
  } = useChatStore();

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      console.log('🔄 Loading initial data...');
      setIsLoading(true);
      setApiStatus('loading');

      // Используем пользователя из store или загружаем
      let userData;
      if (storeUser && isAuthenticated) {
        userData = storeUser;
        setUser(storeUser);
      } else {
        try {
          userData = await apiClient.getCurrentUser();
          setUser(userData);
        } catch (userError) {
          console.error('❌ Failed to get current user:', userError);
          // Если пользователь не аутентифицирован, редиректим на логин
          router.push('/login');
          return;
        }
      }

      console.log('👤 User loaded:', userData);

      // Загружаем серверы с улучшенной обработкой ошибок
      await loadServers(userData);

    } catch (error) {
      console.error('❌ Critical error loading initial data:', error);
      setApiStatus('error');
      // Если произошла критическая ошибка, показываем демо-режим
      await loadDemoData();
    } finally {
      setIsLoading(false);
    }
  };

  const loadServers = async (userData: any) => {
    try {
      console.log('🔄 Loading servers from API...');

      const serversData = await apiClient.getServers();
      console.log('✅ Servers loaded:', serversData);

      if (serversData && serversData.length > 0) {
        setServers(serversData);
        setApiStatus('success');

        const firstServer = serversData[0];
        setCurrentServer(firstServer);
        await loadChannels(firstServer.id);
      } else {
        // Если серверов нет, создаем демо-сервер
        console.log('🔧 No servers found, creating demo server');
        await loadDemoData();
      }

    } catch (error) {
      console.error('❌ Failed to load servers:', error);
      setApiStatus('demo');
      await loadDemoData();
    }
  };

  const loadDemoData = async () => {
    try {
      console.log('🎮 Loading demo data...');

      const userData = await apiClient.getCurrentUser().catch(() => ({
        id: '1',
        username: 'DemoUser',
        email: 'demo@example.com',
        roles: ['USER']
      }));

      const demoServer: Server = {
        id: '1',
        name: 'Russian Gaming Community',
        description: 'Главное русскоязычное игровое сообщество',
        owner: userData,
        channels: DEMO_CHANNELS,
        members: [userData],
        createdAt: new Date().toISOString(),
        isPublic: true
      };

      setServers([demoServer]);
      setCurrentServer(demoServer);
      setChannels(DEMO_CHANNELS);
      setStoreChannels(DEMO_CHANNELS);

      if (DEMO_CHANNELS.length > 0) {
        setCurrentChannel(DEMO_CHANNELS[0]);
        // Загружаем демо-историю сообщений
        setTimeout(() => {
          loadChannelHistory(DEMO_CHANNELS[0].id);
        }, 100);
      }

      setApiStatus('demo');
      console.log('✅ Demo data loaded successfully');

    } catch (error) {
      console.error('❌ Failed to load demo data:', error);
      setApiStatus('error');
    }
  };

  const loadChannels = async (serverId: string) => {
    try {
      console.log(`🔄 Loading channels for server ${serverId}...`);

      const channelsData = await apiClient.getChannels(serverId);
      console.log(`✅ Channels loaded:`, channelsData.length);

      setChannels(channelsData);
      setStoreChannels(channelsData);

      if (channelsData.length > 0) {
        const firstChannel = channelsData[0];
        setCurrentChannel(firstChannel);

        // Загружаем историю сообщений для выбранного канала
        setTimeout(() => {
          loadChannelHistory(firstChannel.id);
        }, 100);
      }
    } catch (error) {
      console.error(`❌ Failed to load channels for server ${serverId}:`, error);
      // Используем демо-каналы при ошибке
      setChannels(DEMO_CHANNELS);
      setStoreChannels(DEMO_CHANNELS);

      if (DEMO_CHANNELS.length > 0) {
        setCurrentChannel(DEMO_CHANNELS[0]);
        setTimeout(() => {
          loadChannelHistory(DEMO_CHANNELS[0].id);
        }, 100);
      }
    }
  };

  const handleServerSelect = async (server: Server) => {
    setCurrentServer(server);
    setCurrentChannel(null);
    await loadChannels(server.id);
  };

  const handleChannelSelect = (channel: Channel) => {
    setCurrentChannel(channel);
    // Загружаем историю сообщений при выборе канала
    setTimeout(() => {
      loadChannelHistory(channel.id);
    }, 50);
  };

  const handleLogout = async () => {
    try {
      await apiClient.logout();
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
      // Все равно редиректим на логин
      router.push('/login');
    }
  };

  const getTextChannels = () => {
    return channels.filter(channel => channel.type === 'text');
  };

  const getVoiceChannels = () => {
    return channels.filter(channel => channel.type === 'voice');
  };

  const getStatusBadge = () => {
    switch (apiStatus) {
      case 'success':
        return <span className="text-xs text-green-400">✓ Режим API</span>;
      case 'demo':
        return <span className="text-xs text-yellow-400">🎮 Демо-режим</span>;
      case 'error':
        return <span className="text-xs text-red-400">⚠️ Ошибка</span>;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white">Загрузка Russian Game Chat...</p>
          <p className="text-gray-400 text-sm mt-2">Инициализация WebRTC и голосовых каналов</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-900 text-white">
      {/* Сайдбар серверов */}
      <div className="w-16 bg-gray-900 border-r border-gray-700 flex flex-col items-center py-3 space-y-2">
        {servers.map(server => (
          <button
            key={server.id}
            onClick={() => handleServerSelect(server)}
            className={`w-12 h-12 rounded-full flex items-center justify-center font-semibold text-sm transition-all ${
              currentServer?.id === server.id
                ? 'bg-blue-500 text-white rounded-2xl'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:rounded-2xl'
            }`}
            title={server.name}
          >
            {server.name.split(' ').map(word => word[0]).join('').toUpperCase().substring(0, 3)}
          </button>
        ))}

        {/* Кнопка добавления сервера */}
        <button
          className="w-12 h-12 rounded-full bg-gray-700 text-gray-300 hover:bg-green-600 hover:text-white flex items-center justify-center transition-all"
          title="Добавить сервер"
          onClick={() => alert('Функция добавления сервера будет доступна в следующем обновлении!')}
        >
          <span className="text-xl">+</span>
        </button>
      </div>

      {/* Сайдбар каналов */}
      {currentServer && (
        <div className="w-60 bg-gray-800 flex flex-col">
          <div className="p-4 border-b border-gray-700">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-white truncate">{currentServer.name}</h2>
              {getStatusBadge()}
            </div>
            <p className="text-xs text-gray-400 truncate mt-1">
              {currentServer.description || 'Добро пожаловать!'}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {/* Текстовые каналы */}
            <div className="mb-4">
              <div className="flex items-center justify-between px-2 mb-2">
                <h3 className="text-xs font-semibold text-gray-400 uppercase">
                  Текстовые каналы
                </h3>
              </div>
              {getTextChannels().map((channel) => (
                <button
                  key={channel.id}
                  onClick={() => handleChannelSelect(channel)}
                  className={`w-full text-left px-2 py-1 rounded text-sm mb-1 transition-colors flex items-center space-x-1 ${
                    currentChannel?.id === channel.id
                      ? 'bg-gray-700 text-white'
                      : 'text-gray-400 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  <span>#</span>
                  <span className="flex-1 truncate">{channel.name}</span>
                </button>
              ))}
            </div>

            {/* Голосовые каналы */}
            <div className="mb-4">
              <div className="flex items-center justify-between px-2 mb-2">
                <h3 className="text-xs font-semibold text-gray-400 uppercase">
                  Голосовые каналы
                </h3>
              </div>
              {getVoiceChannels().map((channel) => (
                <button
                  key={channel.id}
                  onClick={() => {
                    // Временно отключаем голосовые каналы
                    alert('🎤 Голосовые каналы будут доступны в следующем обновлении!');
                  }}
                  className="w-full text-left px-2 py-1 rounded text-sm mb-1 transition-colors text-gray-400 hover:bg-gray-700 hover:text-white flex items-center space-x-1"
                >
                  <span>🔊</span>
                  <span className="flex-1 truncate">{channel.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Панель пользователя */}
          <div className="p-2 border-t border-gray-700 bg-gray-800">
            <div className="flex items-center justify-between p-2 rounded hover:bg-gray-700 transition-colors">
              <div className="flex items-center space-x-2 min-w-0">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {user?.username?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {user?.username || 'User'}
                  </p>
                  <p className="text-xs text-gray-400 truncate">
                    #{user?.id || '0000'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="text-gray-400 hover:text-white p-1 rounded hover:bg-gray-600 transition-colors flex-shrink-0"
                title="Выйти"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Основная область чата */}
      <div className="flex-1 flex flex-col">
        {currentChannel ? (
          <>
            {/* Заголовок канала */}
            <div className="h-12 border-b border-gray-700 px-4 flex items-center justify-between bg-gray-800">
              <div className="flex items-center space-x-2">
                <span className="text-gray-400">#</span>
                <h3 className="font-semibold text-white">{currentChannel.name}</h3>
                {apiStatus === 'demo' && (
                  <span className="text-xs bg-yellow-500/20 text-yellow-300 px-2 py-1 rounded">Демо</span>
                )}
              </div>
              <div className="flex items-center space-x-4">
                <button className="text-gray-400 hover:text-white transition-colors" title="Участники">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Область сообщений с ChatArea */}
            <ChatArea />

            {/* Тестовый компонент WebSocket (только в разработке) */}
            {process.env.NODE_ENV === 'development' && (
              <div className="p-4 border-t border-gray-700 bg-gray-800">
                <WebSocketTest />
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-700">
            <div className="text-center">
              <div className="w-24 h-24 bg-gray-600 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-gray-500">
                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Выберите канал</h3>
              <p className="text-gray-400 mb-4">Выберите текстовый канал чтобы начать общение</p>
              {servers.length === 0 && (
                <div className="inline-flex items-center px-4 py-2 rounded-lg bg-yellow-500/20 border border-yellow-500/50">
                  <span className="text-yellow-300 text-sm">Загрузка серверов...</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}