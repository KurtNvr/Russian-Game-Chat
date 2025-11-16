// 'use client';
//
// import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
// import { appService } from '@/services/app-service';
//
// // Временные интерфейсы
// interface User {
//   id: string;
//   username: string;
//   email: string;
//   status: string;
//   avatarUrl?: string;
//   createdAt: string;
// }
//
// interface Server {
//   id: string;
//   name: string;
//   description?: string;
//   owner: User;
//   channels: any[];
//   members: User[];
//   createdAt: string;
//   iconUrl?: string;
// }
//
// interface Channel {
//   id: string;
//   name: string;
//   type: 'TEXT' | 'VOICE';
//   serverId: string;
//   position: number;
//   createdAt: string;
// }
//
// interface ChatMessage {
//   id: string;
//   content: string;
//   userId: string;
//   username: string;
//   channelId: string;
//   timestamp: string;
//   type: string;
// }
//
// interface AppContextType {
//   user: User | null;
//   servers: Server[];
//   currentServer: Server | null;
//   currentChannel: Channel | null;
//   messages: ChatMessage[];
//   isLoading: boolean;
//   error: string | null;
//   isBackendAvailable: boolean;
//
//   // Действия
//   login: (username: string, password: string) => Promise<void>;
//   logout: () => Promise<void>;
//   setCurrentServer: (serverId: string) => Promise<void>;
//   setCurrentChannel: (channelId: string) => Promise<void>;
//   sendMessage: (content: string) => Promise<void>;
//   initializeApp: () => Promise<void>;
//   clearError: () => void;
// }
//
// const AppContext = createContext<AppContextType | undefined>(undefined);
//
// export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
//   const [user, setUser] = useState<User | null>(null);
//   const [servers, setServers] = useState<Server[]>([]);
//   const [currentServer, setCurrentServerState] = useState<Server | null>(null);
//   const [currentChannel, setCurrentChannelState] = useState<Channel | null>(null);
//   const [messages, setMessages] = useState<ChatMessage[]>([]);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const [isBackendAvailable, setIsBackendAvailable] = useState<boolean>(true);
//
//   const clearError = () => setError(null);
//
//   const initializeApp = async () => {
//     try {
//       setIsLoading(true);
//       setError(null);
//
//       console.log('🔄 Initializing application...');
//       const { user, servers } = await appService.initialize();
//
//       setUser(user);
//       setServers(servers);
//       setIsBackendAvailable(true);
//
//       if (user) {
//         console.log('✅ User authenticated:', user.username);
//       } else {
//         console.log('🔐 User not authenticated');
//       }
//
//       // Автоматически выбираем первый сервер и канал
//       if (servers.length > 0) {
//         await setCurrentServer(servers[0].id);
//       }
//     } catch (err: any) {
//       console.error('❌ Initialization error:', err);
//
//       if (err.message.includes('Не удалось подключиться к серверу')) {
//         setError('Бэкенд недоступен. Убедитесь, что Spring Boot приложение запущено на localhost:8080');
//         setIsBackendAvailable(false);
//       } else {
//         setError(err.message || 'Failed to initialize application');
//       }
//     } finally {
//       setIsLoading(false);
//     }
//   };
//
//   const login = async (username: string, password: string) => {
//     try {
//       setIsLoading(true);
//       setError(null);
//       await appService.login(username, password);
//       await initializeApp();
//     } catch (err: any) {
//       console.error('❌ Login failed:', err);
//       setError(err.message || 'Login failed');
//       throw err;
//     } finally {
//       setIsLoading(false);
//     }
//   };
//
//   const logout = async () => {
//     try {
//       await appService.logout();
//       setUser(null);
//       setServers([]);
//       setCurrentServerState(null);
//       setCurrentChannelState(null);
//       setMessages([]);
//     } catch (err: any) {
//       console.error('❌ Logout error:', err);
//       setError(err.message || 'Logout failed');
//     }
//   };
//
//   const setCurrentServer = async (serverId: string) => {
//     try {
//       await appService.setCurrentServer(serverId);
//       const server = appService.getCurrentServer();
//       setCurrentServerState(server);
//       setCurrentChannelState(null);
//       setMessages([]);
//     } catch (err: any) {
//       console.error('❌ Server switch error:', err);
//       setError(err.message || 'Failed to switch server');
//     }
//   };
//
//   const setCurrentChannel = async (channelId: string) => {
//     try {
//       await appService.setCurrentChannel(channelId);
//       const channel = appService.getCurrentChannel();
//       setCurrentChannelState(channel);
//
//       // Загружаем сообщения канала
//       if (channel) {
//         const channelMessages = await appService.getChannelMessages(channelId);
//         setMessages(channelMessages);
//       }
//     } catch (err: any) {
//       console.error('❌ Channel switch error:', err);
//       setError(err.message || 'Failed to switch channel');
//     }
//   };
//
//   const sendMessage = async (content: string) => {
//     try {
//       const newMessage = await appService.sendMessage(content);
//       setMessages(prev => [...prev, newMessage]);
//     } catch (err: any) {
//       console.error('❌ Send message error:', err);
//       setError(err.message || 'Failed to send message');
//     }
//   };
//
//   useEffect(() => {
//     initializeApp();
//   }, []);
//
//   const value: AppContextType = {
//     user,
//     servers,
//     currentServer,
//     currentChannel,
//     messages,
//     isLoading,
//     error,
//     isBackendAvailable,
//     login,
//     logout,
//     setCurrentServer,
//     setCurrentChannel,
//     sendMessage,
//     initializeApp,
//     clearError,
//   };
//
//   return (
//     <AppContext.Provider value={value}>
//       {children}
//     </AppContext.Provider>
//   );
// };
//
// export const useApp = () => {
//   const context = useContext(AppContext);
//   if (context === undefined) {
//     throw new Error('useApp must be used within an AppProvider');
//   }
//   return context;
// };

// contexts/app-context.tsx - УПРОЩЕННАЯ ВЕРСИЯ

'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { apiClient } from '@/lib/api-client'

interface AppContextType {
  user: any
  servers: any[]
  currentServer: any
  isLoading: boolean
  setCurrentServer: (server: any) => void
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null)
  const [servers, setServers] = useState<any[]>([])
  const [currentServer, setCurrentServer] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    initializeApp()
  }, [])

  const initializeApp = async () => {
    try {
      console.log('🔄 Initializing app...')

      // Проверяем аутентификацию
      try {
        const userData = await apiClient.getCurrentUser()
        setUser(userData)
        console.log('✅ User authenticated:', userData?.username)
      } catch (error) {
        console.log('🔐 User not authenticated')
        setIsLoading(false)
        return
      }

      // Загружаем серверы если пользователь аутентифицирован
      if (apiClient.isAuthenticated()) {
        const serversData = await apiClient.getServers()
        setServers(serversData)

        if (serversData.length > 0) {
          setCurrentServer(serversData[0])
        }
      }

    } catch (error) {
      console.error('❌ App initialization failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const value: AppContextType = {
    user,
    servers,
    currentServer,
    isLoading,
    setCurrentServer
  }

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}