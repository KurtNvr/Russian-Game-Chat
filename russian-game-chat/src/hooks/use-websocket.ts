'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { useChatStore } from '@/stores/chat-store';
import { errorHandler } from '@/lib/error-handler';
import { ERROR_CODES } from '@/types/errors';
import { Message } from '@/types/chat';
import { FileAttachment } from '@/types/files';
import { useFriendsStore } from '@/stores/friends-store';
import { useDirectMessagesStore } from '@/stores/direct-messages-store';
import { useVoiceStore } from '@/stores/voice-store';
import { useNotificationStore } from '@/stores/notification-store';
import { messageSyncManager } from '@/lib/message-sync-manager';

interface WebSocketMessage {
  type: string;
  data: any;
}

interface UseWebSocketReturn {
  sendMessage: (message: any) => void;
  sendChatMessage: (channelId: string, content: string, attachments?: FileAttachment[]) => void;
  subscribeToChannel: (channelId: string) => void;
  unsubscribeFromChannel: (channelId: string) => void;
  sendTypingStart: (channelId: string) => void;
  sendTypingStop: (channelId: string) => void;
  isConnected: boolean;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
  socket: WebSocket | null;
  // Voice methods
  sendVoiceMessage: (message: any) => void;
  initializeVoiceSignaling: () => void;
}

export function useWebSocket(): UseWebSocketReturn {
  const socketRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');

  const { user } = useAuthStore();
  const { addMessage, currentChannel } = useChatStore();
  const { initialize: initializeVoice } = useVoiceStore();
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const RECONNECT_INTERVALS = [1000, 2000, 5000, 10000, 30000];

  const connect = useCallback(() => {
    // ВРЕМЕННО: Fallback режим для демонстрации без реального WebSocket сервера
    if (process.env.NODE_ENV === 'development' && !process.env.NEXT_PUBLIC_FORCE_WS) {
      console.log('🔧 WebSocket: Fallback mode for demo');
      setTimeout(() => {
        setIsConnected(true);
        setConnectionStatus('connected');
        console.log('✅ WebSocket: Connected in fallback mode');
      }, 500);
      return;
    }

    if (!user) return;

    const token = localStorage.getItem('token');
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080/ws';

    console.log('🔗 Connecting to WebSocket:', wsUrl);
    setConnectionStatus('connecting');

    try {
      const socket = new WebSocket(`${wsUrl}?token=${token}`);
      socketRef.current = socket;

      socket.onopen = () => {
        console.log('✅ WebSocket connected to Spring server');
        setIsConnected(true);
        setConnectionStatus('connected');
        reconnectAttempts.current = 0;

        // Инициализируем голосовую сигнализацию
        initializeVoiceSignaling();

        // Подписываемся на канал если он выбран
        if (currentChannel) {
          subscribeToChannel(currentChannel.id);
        }
      };

      socket.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          handleWebSocketMessage(message);
        } catch (error) {
          console.error('❌ WebSocket message parsing error:', error);
          errorHandler.handleError(error, 'WebSocket message parsing');
        }
      };

      socket.onclose = (event) => {
        console.log('🔌 WebSocket disconnected:', event.code, event.reason);
        setIsConnected(false);
        setConnectionStatus('disconnected');

        // Очищаем предыдущий таймаут
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
        }

        // Пытаемся переподключиться с экспоненциальной задержкой
        if (reconnectAttempts.current < maxReconnectAttempts) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
          reconnectAttempts.current++;

          reconnectTimeoutRef.current = setTimeout(() => {
            console.log(`🔄 Attempting reconnect (${reconnectAttempts.current}/${maxReconnectAttempts})`);
            if (user) connect();
          }, delay);
        } else {
          setConnectionStatus('error');
          errorHandler.handleError(
            new Error('Не удалось подключиться к серверу'),
            ERROR_CODES.WS_CONNECTION_FAILED
          );
        }
      };

      socket.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        setConnectionStatus('error');
        errorHandler.handleError(error, 'WebSocket connection');
      };
    } catch (error) {
      console.error('❌ WebSocket initialization error:', error);
      errorHandler.handleError(error, 'WebSocket initialization');
      setConnectionStatus('error');
    }
  }, [user, currentChannel]);

  const handleWebSocketMessage = (message: WebSocketMessage) => {
    try {
      console.log('📨 WebSocket message:', message.type, message.data);

      switch (message.type) {
        case 'CHAT_MESSAGE':
        case 'NEW_MESSAGE':
          console.log('💬 New message received from server:', message.data);

          const receivedMessage: Message = {
            id: message.data.id || `server-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
            content: message.data.content,
            authorId: message.data.authorId,
            authorName: message.data.authorName || message.data.author?.username || 'Unknown',
            channelId: message.data.channelId,
            timestamp: new Date(message.data.timestamp),
            edited: message.data.edited || false,
            attachments: message.data.attachments || [],
            user: message.data.author || {
              id: message.data.authorId,
              username: message.data.authorName || 'Unknown'
            }
          };

          // Используем менеджер синхронизации
          messageSyncManager.sendMessage(receivedMessage, 'websocket');
          break;

        case 'MESSAGE_DELETED':
          console.log('🗑️ Message deleted:', message.data.messageId);
          useChatStore.getState().deleteMessage(message.data.messageId);
          break;

        case 'MESSAGE_UPDATED':
          console.log('✏️ Message updated:', message.data);
          if (message.data.messageId && message.data.content) {
            useChatStore.getState().editMessage(message.data.messageId, message.data.content);
          }
          break;

        case 'FILE_UPLOADED':
          console.log('📁 File uploaded:', message.data);
          // Обработка загруженного файла
          if (message.data.messageId && message.data.file) {
            const { updateMessageAttachments } = useChatStore.getState();
            updateMessageAttachments(message.data.messageId, [message.data.file]);
          }
          break;

        case 'FILE_DELETED':
          console.log('🗑️ File deleted:', message.data);
          if (message.data.messageId && message.data.fileId) {
            const { removeMessageAttachment } = useChatStore.getState();
            removeMessageAttachment(message.data.messageId, message.data.fileId);
          }
          break;

        case 'TYPING_START':
          console.log('⌨️ Typing start:', message.data);
          if (message.data.userId && message.data.userName) {
            useChatStore.getState().setTypingUser(
              message.data.userId,
              message.data.userName,
              true
            );
          }
          break;

        case 'TYPING_STOP':
          console.log('💤 Typing stop:', message.data);
          if (message.data.userId) {
            useChatStore.getState().setTypingUser(
              message.data.userId,
              message.data.userName || 'Unknown',
              false
            );
          }
          break;

        case 'USER_JOINED':
          console.log('👤 User joined:', message.data);
          useNotificationStore.getState().addNotification({
            type: 'user_joined',
            title: 'Новый участник',
            message: `${message.data.userName} присоединился к каналу`,
            data: message.data
          });
          break;

        case 'USER_LEFT':
          console.log('👤 User left:', message.data);
          useNotificationStore.getState().addNotification({
            type: 'user_left',
            title: 'Участник вышел',
            message: `${message.data.userName} покинул канал`,
            data: message.data
          });
          break;

        case 'USER_STATUS_UPDATED':
          console.log('🟢 User status updated:', message.data);
          useFriendsStore.getState().updateUserStatus(message.data);
          break;

        case 'FRIEND_REQUEST_RECEIVED':
          console.log('👥 New friend request received:', message.data);
          useFriendsStore.getState().addFriendRequest(message.data);
          break;

        case 'FRIEND_REQUEST_ACCEPTED':
          console.log('✅ Friend request accepted:', message.data);
          useFriendsStore.getState().removeFriendRequest(message.data.requestId);
          useFriendsStore.getState().addFriendship(message.data.friendship);
          break;

        case 'FRIEND_REMOVED':
          console.log('🗑️ Friend removed:', message.data);
          useFriendsStore.getState().removeFriendship(message.data.friendId);
          break;

        case 'USER_STATUS_CHANGED':
          console.log('🟢 User status changed:', message.data);
          useFriendsStore.getState().updateUserStatus(message.data);
          // Также обновляем статус в friendships
          const { friendships } = useFriendsStore.getState();
          const updatedFriendships = friendships.map(f =>
            f.user.id === message.data.userId
              ? { ...f, online: message.data.status === 'online' }
              : f
          );
          useFriendsStore.getState().friendships = updatedFriendships;
          break;

        // ========== ГОЛОСОВЫЕ СООБЩЕНИЯ ==========
        case 'VOICE_CONNECTED':
          console.log('✅ Voice signaling connected');
          useNotificationStore.getState().addNotification({
            type: 'voice_connected',
            title: 'Голосовая связь',
            message: 'Сигнальный сервер подключен'
          });
          break;

        case 'VOICE_ERROR':
          const errorMessage = message.data?.error || message.data;
          console.error('❌ Voice error:', errorMessage);
          if (errorMessage !== 'Unknown message type') {
            useNotificationStore.getState().addNotification({
              type: 'voice_error',
              title: 'Ошибка голосовой связи',
              message: errorMessage || 'Произошла ошибка голосового соединения'
            });
          }
          break;

        case 'VOICE_USER_JOINED':
          console.log('👤 User joined voice channel:', message.data);
          useVoiceStore.getState().handleParticipantsChanged?.(message.data.participants || []);
          break;

        case 'VOICE_USER_LEFT':
          console.log('👤 User left voice channel:', message.data);
          useVoiceStore.getState().handleStreamRemoved?.(message.data.userId);
          break;

        case 'CHANNEL_SUBSCRIBED':
          console.log('✅ Successfully subscribed to channel:', message.data.channelId);
          break;

        case 'CHANNEL_UNSUBSCRIBED':
          console.log('✅ Successfully unsubscribed from channel:', message.data.channelId);
          break;

        case 'ERROR':
          console.error('❌ WebSocket server error:', message.data);
          errorHandler.handleError(message.data, 'WebSocket server error');
          break;

        default:
          console.warn('⚠️ Unknown WebSocket message type:', message.type, message.data);
      }
    } catch (error) {
      console.error('❌ WebSocket message handling error:', error);
      errorHandler.handleError(error, 'WebSocket message handling');
    }
  };

  // ========== ОСНОВНЫЕ МЕТОДЫ ДЛЯ ЧАТА ==========

  const sendChatMessage = useCallback((channelId: string, content: string, attachments: FileAttachment[] = []) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      try {
        const message = {
          type: 'SEND_MESSAGE',
          data: {
            channelId,
            content,
            attachments,
            timestamp: new Date().toISOString()
          }
        };
        socketRef.current.send(JSON.stringify(message));
        console.log('📤 Sent chat message to server:', channelId, content, `with ${attachments.length} attachments`);
      } catch (error) {
        errorHandler.handleError(error, 'WebSocket send chat message');
      }
    } else {
      console.log('🔧 WebSocket not connected, using local sync');

      // Создаем локальное сообщение
      const localMessage: Message = {
        id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        content,
        authorId: user?.id || 'current-user',
        authorName: user?.username || 'Вы',
        channelId,
        timestamp: new Date(),
        attachments: attachments.length > 0 ? attachments : undefined,
        user: {
          id: user?.id || 'current-user',
          username: user?.username || 'Вы'
        }
      };

      // Используем менеджер синхронизации
      messageSyncManager.sendMessage(localMessage, 'self');
    }
  }, [user]);

  const sendMessage = useCallback((message: any) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      try {
        socketRef.current.send(JSON.stringify(message));
        console.log('📤 Sent raw message:', message.type);
      } catch (error) {
        errorHandler.handleError(error, 'WebSocket send message');
      }
    } else {
      errorHandler.handleError(
        new Error('WebSocket is not connected'),
        ERROR_CODES.WS_DISCONNECTED
      );
    }
  }, []);

  const subscribeToChannel = useCallback((channelId: string) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      try {
        const message = {
          type: 'SUBSCRIBE_CHANNEL',
          data: { channelId }
        };
        socketRef.current.send(JSON.stringify(message));
        console.log(`✅ Subscribed to channel: ${channelId}`);
      } catch (error) {
        errorHandler.handleError(error, 'WebSocket subscribe to channel');
      }
    } else {
      // Тихий режим
    }
  }, []);

  const unsubscribeFromChannel = useCallback((channelId: string) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      try {
        const message = {
          type: 'UNSUBSCRIBE_CHANNEL',
          data: { channelId }
        };
        socketRef.current.send(JSON.stringify(message));
        console.log(`✅ Unsubscribed from channel: ${channelId}`);
      } catch (error) {
        errorHandler.handleError(error, 'WebSocket unsubscribe from channel');
      }
    } else {
      // Тихий режим
    }
  }, []);

  const sendTypingStart = useCallback((channelId: string) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      try {
        const message = {
          type: 'TYPING_START',
          data: { channelId }
        };
        socketRef.current.send(JSON.stringify(message));
      } catch (error) {
        errorHandler.handleError(error, 'WebSocket send typing start');
      }
    }
  }, []);

  const sendTypingStop = useCallback((channelId: string) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      try {
        const message = {
          type: 'TYPING_STOP',
          data: { channelId }
        };
        socketRef.current.send(JSON.stringify(message));
      } catch (error) {
        errorHandler.handleError(error, 'WebSocket send typing stop');
      }
    }
  }, []);

  // ========== ГОЛОСОВАЯ СИГНАЛИЗАЦИЯ ==========

  const handleVoiceSignaling = (data: any) => {
    const { signal, from, to, channelId } = data;
    const voiceService = useVoiceStore.getState().voiceService;

    if (voiceService && signal) {
      console.log('📡 Processing signaling message:', signal.type, 'from:', from);

      const voiceStore = useVoiceStore.getState();
      if (typeof voiceStore.handleSignalingMessage === 'function') {
        voiceStore.handleSignalingMessage(signal, from);
      } else {
        console.log('📡 Voice signaling received but no handler available');
      }
    }
  };

  const sendVoiceMessage = useCallback((message: any) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      try {
        const voiceMessage = {
          type: 'VOICE_SIGNALING',
          data: message
        };
        socketRef.current.send(JSON.stringify(voiceMessage));
        console.log('📡 Sent voice message:', message.type);
      } catch (error) {
        errorHandler.handleError(error, 'WebSocket send voice message');
      }
    } else {
      console.warn('WebSocket not connected, cannot send voice message');
    }
  }, []);

  const initializeVoiceSignaling = useCallback(() => {
    const websocketService = {
      send: sendVoiceMessage,
      onMessage: (callback: (message: any) => void) => {
        // Обработчик будет вызываться из handleWebSocketMessage
      }
    };

    useVoiceStore.getState().initialize?.(websocketService);
    console.log('🎧 Voice signaling initialized');
  }, [sendVoiceMessage]);

  // ========== EFFECTS ==========

  useEffect(() => {
    if (user) {
      connect();
    } else {
      // Если пользователь вышел, закрываем соединение
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      setIsConnected(false);
      setConnectionStatus('disconnected');
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [user, connect]);

  useEffect(() => {
    if (isConnected && currentChannel) {
      subscribeToChannel(currentChannel.id);
    }
  }, [isConnected, currentChannel, subscribeToChannel]);

  return {
    sendMessage,
    sendChatMessage,
    subscribeToChannel,
    unsubscribeFromChannel,
    sendTypingStart,
    sendTypingStop,
    sendVoiceMessage,
    initializeVoiceSignaling,
    isConnected,
    connectionStatus,
    socket: socketRef.current
  };
}