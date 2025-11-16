'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ServerSidebar } from './server-sidebar';
import { ChannelSidebar } from './channel-sidebar';
import { ChatArea } from '../chat/chat-area';
import { MembersPanel } from './members-panel';
import { FriendsList } from '../friends/friends-list';
import { apiClient } from '@/lib/api-client';
import { useRouter } from 'next/navigation';
import { NotificationIndicator } from '@/components/notifications/NotificationIndicator';
import { useNotification } from '@/stores/notification-store';
import { useNotificationsWebSocket } from '@/hooks/use-notifications-websocket';
import { VoiceChannelPanel } from '@/components/voice/VoiceChannelPanel';
import { VoiceControls } from '@/components/voice/VoiceControls';
import { useVoiceStore } from '@/stores/voice-store';
import { VoiceInitializer } from '@/components/providers/voice-initializer';
import { CallProvider } from '@/components/providers/call-provider';
import { Headphones, Wifi, WifiOff, Volume2 } from 'lucide-react';

interface DiscordLayoutProps {
  children?: React.ReactNode;
  showFriends?: boolean;
}

export function DiscordLayout({ children, showFriends = false }: DiscordLayoutProps) {
  const [currentChannel, setCurrentChannel] = useState<{
    id: string;
    name: string;
    type: 'text' | 'voice';
  } | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'online' | 'offline'>('online');
  const router = useRouter();

  // Голосовой стор
  const { currentChannel: voiceChannel, connectionState } = useVoiceStore();

  // Инициализация системы уведомлений
  const { initializeNotifications } = useNotification();
  useNotificationsWebSocket();

  useEffect(() => {
    checkAuthentication();
    initializeNotifications();

    // Мониторинг подключения
    const handleOnline = () => setConnectionStatus('online');
    const handleOffline = () => setConnectionStatus('offline');

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const checkAuthentication = async () => {
    try {
      if (apiClient.isAuthenticated()) {
        await apiClient.getCurrentUser();
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
        router.push('/login');
      }
    } catch (error) {
      console.error('Authentication check failed:', error);
      setIsAuthenticated(false);
      router.push('/login');
    }
  };

  // Обработчик выбора канала
  const handleChannelSelect = (channel: { id: string; name: string; type: 'text' | 'voice' }) => {
    setCurrentChannel(channel);

    // Если выбран голосовой канал, автоматически подключаемся
    if (channel.type === 'voice') {
      const { joinChannel } = useVoiceStore.getState();
      joinChannel(channel.id, {
        name: channel.name,
        serverId: 'current'
      }).catch(error => {
        console.error('Failed to join voice channel:', error);
      });
    }
  };

  // Обработчик выхода из голосового канала
  const handleLeaveVoiceChannel = async () => {
    const { leaveChannel } = useVoiceStore.getState();
    await leaveChannel();
    setCurrentChannel(null);
  };

  const getVoiceStatusText = () => {
    if (!voiceChannel) return '';

    switch (connectionState) {
      case 'connected':
        return 'Голосовой 🔊';
      case 'connecting':
        return 'Подключение...';
      case 'disconnected':
        return 'Отключен';
      default:
        return 'Голосовой';
    }
  };

  const getVoiceStatusColor = () => {
    if (!voiceChannel) return 'text-gray-400';

    switch (connectionState) {
      case 'connected':
        return 'text-green-400';
      case 'connecting':
        return 'text-yellow-400';
      case 'disconnected':
        return 'text-red-400';
      default:
        return 'text-gray-400';
    }
  };

  if (isAuthenticated === null) {
    return (
      <div className="flex h-screen bg-gray-900 text-white items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Проверка авторизации...</p>
          <p className="text-gray-400 text-sm mt-2">Инициализация голосовой связи</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // Если передан children, используем его, иначе рендерим стандартный интерфейс
  if (children) {
    return (
      <VoiceInitializer>
        <CallProvider>
          <div className="flex h-screen bg-gray-900 text-white">
            <ServerSidebar />
            {children}
            {/* Панель голосового канала если подключены */}
            {voiceChannel && (
              <VoiceChannelPanel serverId="current" />
            )}
          </div>
        </CallProvider>
      </VoiceInitializer>
    );
  }

  return (
    <VoiceInitializer>
      <CallProvider>
        <div className="flex h-screen bg-gray-900 text-white">
          {/* Панель серверов */}
          <ServerSidebar />

          {/* Панель каналов или друзей */}
          {showFriends ? (
            <FriendsList />
          ) : (
            <ChannelSidebar onChannelSelect={handleChannelSelect} />
          )}

          {/* Основная область чата */}
          <div className="flex-1 flex flex-col">
            {/* Верхняя панель с навигацией и уведомлениями */}
            <div className="h-12 border-b border-gray-700 bg-gray-800 flex items-center justify-between px-4">
              <div className="flex items-center space-x-2">
                {currentChannel && (
                  <>
                    <div className={`w-2 h-2 rounded-full ${
                      currentChannel.type === 'voice' && connectionState === 'connected'
                        ? 'bg-green-500'
                        : currentChannel.type === 'voice'
                        ? 'bg-yellow-500'
                        : 'bg-gray-500'
                    }`}></div>
                    <span className="font-semibold text-white">
                      {currentChannel.name}
                    </span>
                    {currentChannel.type === 'voice' && (
                      <span className={cn(
                        "text-xs bg-gray-700 px-2 py-1 rounded",
                        getVoiceStatusColor()
                      )}>
                        {getVoiceStatusText()}
                      </span>
                    )}
                  </>
                )}
                {showFriends && (
                  <span className="font-semibold text-white">Друзья</span>
                )}
                {!currentChannel && !showFriends && (
                  <span className="font-semibold text-white">Russian Game Chat</span>
                )}
              </div>

              <div className="flex items-center space-x-3">
                {/* Кнопка голосовых настроек */}
                <Link
                  href="/app/voice"
                  className="flex items-center gap-2 px-3 py-1 rounded hover:bg-gray-700 transition-colors text-gray-300 hover:text-white text-sm group"
                >
                  <Headphones className="w-4 h-4" />
                  <span>Настройки звука</span>
                  {voiceChannel && connectionState === 'connected' && (
                    <Volume2 className="w-3 h-3 text-green-400 animate-pulse" />
                  )}
                </Link>

                {/* Индикатор уведомлений */}
                <NotificationIndicator />

                {/* Статус подключения */}
                <div className="flex items-center space-x-2 text-sm text-gray-400">
                  {connectionStatus === 'online' ? (
                    <>
                      <Wifi className="w-4 h-4 text-green-500" />
                      <span>Онлайн</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-4 h-4 text-red-500" />
                      <span>Офлайн</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Основной контент */}
            <div className="flex-1 flex">
              {/* Область чата или голосового канала */}
              <div className="flex-1">
                {currentChannel ? (
                  currentChannel.type === 'text' ? (
                    <ChatArea
                      channelId={currentChannel.id}
                      channelName={currentChannel.name}
                    />
                  ) : (
                    <div className="flex-1 flex flex-col bg-gray-800">
                      {/* Заголовок голосового канала */}
                      <div className="p-6 border-b border-gray-700">
                        <div className="text-center">
                          <div className="text-6xl mb-4">🎧</div>
                          <h2 className="text-2xl font-bold mb-2">{currentChannel.name}</h2>
                          <p className="text-gray-400 mb-4">
                            {connectionState === 'connected'
                              ? 'Вы подключены к голосовому каналу'
                              : connectionState === 'connecting'
                              ? 'Подключение к голосовому каналу...'
                              : 'Голосовой канал'
                            }
                          </p>
                          {connectionState === 'connected' && (
                            <div className="flex justify-center space-x-3">
                              <button
                                onClick={handleLeaveVoiceChannel}
                                className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-lg transition-colors flex items-center space-x-2"
                              >
                                <span>Покинуть канал</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Участники голосового канала */}
                      <div className="flex-1 p-6">
                        <h3 className="text-lg font-semibold mb-4 text-white">
                          Участники в канале
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {/* Здесь будет список участников из voice store */}
                          <div className="bg-gray-700 rounded-lg p-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                                U
                              </div>
                              <div>
                                <div className="text-white font-medium">Вы</div>
                                <div className="text-green-400 text-sm">Говорит</div>
                              </div>
                            </div>
                          </div>

                          {/* Пример других участников */}
                          <div className="bg-gray-700 rounded-lg p-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white font-semibold">
                                U
                              </div>
                              <div>
                                <div className="text-white font-medium">User2</div>
                                <div className="text-gray-400 text-sm">В сети</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                ) : showFriends ? (
                  <div className="flex-1 flex items-center justify-center bg-gray-800">
                    <div className="text-center">
                      <div className="text-6xl mb-4">👋</div>
                      <h2 className="text-2xl font-bold mb-2">Добро пожаловать в друзья!</h2>
                      <p className="text-gray-400">
                        Выберите друга чтобы начать общение
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-center bg-gray-800">
                    <div className="text-center">
                      <div className="text-6xl mb-4">🎮</div>
                      <h2 className="text-2xl font-bold mb-2">Добро пожаловать в Russian Game Chat!</h2>
                      <p className="text-gray-400 mb-4">
                        Выберите канал чтобы начать общение
                      </p>
                      <div className="flex justify-center space-x-3">
                        <Link
                          href="/app/voice"
                          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
                        >
                          <Headphones className="w-4 h-4" />
                          <span>Настроить звук</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Панель участников для текстовых каналов */}
              {currentChannel?.type === 'text' && <MembersPanel />}
            </div>

            {/* Контролы голоса внизу (только для голосовых каналов) */}
            {currentChannel?.type === 'voice' && connectionState === 'connected' && (
              <div className="border-t border-gray-700">
                <VoiceControls />
              </div>
            )}
          </div>

          {/* Панель голосового канала (справа) */}
          {voiceChannel && connectionState === 'connected' && (
            <VoiceChannelPanel serverId="current" />
          )}
        </div>
      </CallProvider>
    </VoiceInitializer>
  );
}

// Вспомогательная функция cn для условных классов
function cn(...classes: (string | undefined | null | boolean)[]): string {
  return classes.filter(Boolean).join(' ');
}