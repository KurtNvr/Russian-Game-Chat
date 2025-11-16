import { useVoiceStore } from '@/stores/voice-store';
import { useNotificationStore } from '@/stores/notification-store';

export interface WebSocketMessage {
  type: string;
  data?: any;
  channelId?: string;
  userId?: string;
  timestamp?: number;
}

export class WebSocketService {
  private static instance: WebSocketService;
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private messageCallbacks: ((message: WebSocketMessage) => void)[] = [];
  private isConnected = false;
  private url: string;

  private constructor(url: string = 'ws://localhost:3001') {
    this.url = url;
  }

  public static getInstance(url?: string): WebSocketService {
    if (!WebSocketService.instance) {
      WebSocketService.instance = new WebSocketService(url);
    }
    return WebSocketService.instance;
  }

  public async connect(token?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // Закрываем существующее соединение если есть
        if (this.ws) {
          this.ws.close();
        }

        const wsUrl = token ? `${this.url}?token=${token}` : this.url;
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          console.log('✅ WebSocket connected');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message: WebSocketMessage = JSON.parse(event.data);
            console.log('📨 WebSocket received:', message.type);
            this.handleMessage(message);
          } catch (error) {
            console.error('❌ Failed to parse WebSocket message:', error);
          }
        };

        this.ws.onclose = (event) => {
          console.log('🔌 WebSocket disconnected:', event.code, event.reason);
          this.isConnected = false;
          this.handleReconnect();
        };

        this.ws.onerror = (error) => {
          console.error('❌ WebSocket error:', error);
          this.isConnected = false;
          reject(error);
        };

      } catch (error) {
        console.error('❌ Failed to connect WebSocket:', error);
        reject(error);
      }
    });
  }

  public send(message: WebSocketMessage): void {
    if (!this.isConnected || this.ws?.readyState !== WebSocket.OPEN) {
      console.warn('🚫 WebSocket not connected, cannot send message:', message.type);
      return;
    }

    try {
      this.ws.send(JSON.stringify(message));
      console.log('📤 WebSocket sent:', message.type);
    } catch (error) {
      console.error('❌ Failed to send WebSocket message:', error);
    }
  }

  public onMessage(callback: (message: WebSocketMessage) => void): void {
    this.messageCallbacks.push(callback);
  }

  public disconnect(): void {
    console.log('🔌 Disconnecting WebSocket...');

    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }

    this.isConnected = false;
    this.ws?.close(1000, 'Normal closure');
    this.ws = null;
    this.messageCallbacks = [];
  }

  public isReady(): boolean {
    return this.isConnected && this.ws?.readyState === WebSocket.OPEN;
  }

  public getConnectionState(): string {
    if (!this.ws) return 'disconnected';
    switch (this.ws.readyState) {
      case WebSocket.CONNECTING:
        return 'connecting';
      case WebSocket.OPEN:
        return 'connected';
      case WebSocket.CLOSING:
        return 'closing';
      case WebSocket.CLOSED:
        return 'disconnected';
      default:
        return 'unknown';
    }
  }

  private handleMessage(message: WebSocketMessage): void {
    // Вызываем зарегистрированные колбэки
    this.messageCallbacks.forEach(callback => callback(message));

    // Обрабатываем системные события
    switch (message.type) {
      case 'VOICE_USER_JOINED':
      case 'VOICE_USER_LEFT':
      case 'VOICE_USER_MUTED':
      case 'VOICE_USER_DEAFENED':
      case 'VOICE_USER_SPEAKING':
        this.handleVoiceEvent(message);
        break;

      case 'NOTIFICATION':
      case 'FRIEND_REQUEST':
      case 'MESSAGE':
        this.handleNotificationEvent(message);
        break;

      case 'USER_STATUS_UPDATED':
        this.handleUserStatusEvent(message);
        break;

      case 'TYPING_START':
      case 'TYPING_STOP':
        this.handleTypingEvent(message);
        break;

      case 'VOICE_SIGNALING':
        this.handleVoiceSignaling(message);
        break;

      case 'VIDEO_CALL_INITIATED':
      case 'VIDEO_CALL_ACCEPTED':
      case 'VIDEO_CALL_ENDED':
        this.handleVideoCallEvent(message);
        break;

      case 'ERROR':
        console.error('❌ WebSocket error message:', message.data?.error);
        break;

      case 'PONG':
        // Обработка пинга
        break;

      default:
        console.log('📨 Unhandled WebSocket message type:', message.type);
    }
  }

  private handleVoiceEvent(data: WebSocketMessage): void {
    try {
      const voiceStore = useVoiceStore.getState();

      switch (data.type) {
        case 'VOICE_USER_JOINED':
          console.log('👤 User joined voice channel:', data.data?.userId);
          // Обновляем список участников через voice store
          if (data.data?.userId && data.data?.username) {
            // Здесь можно добавить логику для обновления участников
          }
          break;

        case 'VOICE_USER_LEFT':
          console.log('👤 User left voice channel:', data.data?.userId);
          // Удаляем участника через voice store
          if (data.data?.userId) {
            voiceStore.handleStreamRemoved(data.data.userId);
          }
          break;

        case 'VOICE_USER_MUTED':
          console.log('🔇 User muted:', data.data?.userId, data.data?.muted);
          // Обновляем статус микрофона пользователя
          if (data.data?.userId) {
            voiceStore.updateParticipantStatus(data.data.userId, {
              isMuted: data.data.muted
            });
          }
          break;

        case 'VOICE_USER_DEAFENED':
          console.log('🔈 User deafened:', data.data?.userId, data.data?.deafened);
          // Обновляем статус звука пользователя
          if (data.data?.userId) {
            voiceStore.updateParticipantStatus(data.data.userId, {
              isDeafened: data.data.deafened
            });
          }
          break;

        case 'VOICE_USER_SPEAKING':
          console.log('🎤 User speaking:', data.data?.userId, data.data?.speaking);
          // Обновляем статус речи пользователя
          if (data.data?.userId) {
            voiceStore.updateParticipantStatus(data.data.userId, {
              isSpeaking: data.data.speaking
            });
          }
          break;

        default:
          console.warn('❌ Unknown voice event type:', data.type);
      }
    } catch (error) {
      console.error('❌ Error handling voice event:', error);
    }
  }

  private handleVoiceSignaling(data: WebSocketMessage): void {
    try {
      const voiceStore = useVoiceStore.getState();

      if (data.data?.signal && data.data?.from) {
        console.log('📡 Handling voice signaling:', data.data.signal.type, 'from:', data.data.from);

        // Передаем сигнальное сообщение в voice store
        voiceStore.handleSignalingMessage(data.data.signal, data.data.from);
      }
    } catch (error) {
      console.error('❌ Error handling voice signaling:', error);
    }
  }

  private handleVideoCallEvent(data: WebSocketMessage): void {
    try {
      const voiceStore = useVoiceStore.getState();

      switch (data.type) {
        case 'VIDEO_CALL_INITIATED':
          console.log('📹 Video call initiated:', data.data?.callId);
          // Здесь можно показать интерфейс принятия видеозвонка
          useNotificationStore.getState().addNotification({
            type: 'video_call',
            title: 'Входящий видеозвонок',
            message: `Пользователь звонит вам`,
            data: {
              callId: data.data?.callId,
              from: data.data?.from,
              hasVideo: data.data?.hasVideo
            }
          });
          break;

        case 'VIDEO_CALL_ACCEPTED':
          console.log('📹 Video call accepted:', data.data?.callId);
          // Обновляем статус видеозвонка
          break;

        case 'VIDEO_CALL_ENDED':
          console.log('📹 Video call ended:', data.data?.callId);
          // Завершаем видеозвонок
          if (voiceStore.activeVideoCall?.id === data.data?.callId) {
            voiceStore.endVideoCall();
          }
          break;

        default:
          console.warn('❌ Unknown video call event type:', data.type);
      }
    } catch (error) {
      console.error('❌ Error handling video call event:', error);
    }
  }

  private handleNotificationEvent(data: WebSocketMessage): void {
    try {
      // Добавляем уведомление через notification store
      if (data.data?.notification) {
        useNotificationStore.getState().addNotification(data.data.notification);
        console.log('🔔 Notification received:', data.data.notification.type);
      }
    } catch (error) {
      console.error('❌ Error handling notification event:', error);
    }
  }

  private handleUserStatusEvent(data: WebSocketMessage): void {
    try {
      console.log('🟢 User status updated:', data.data?.userId, data.data?.status);
      // Здесь можно обновить статус пользователя в UI
      // Например, через другое store или контекст
    } catch (error) {
      console.error('❌ Error handling user status event:', error);
    }
  }

  private handleTypingEvent(data: WebSocketMessage): void {
    try {
      if (data.type === 'TYPING_START') {
        console.log('⌨️ User started typing:', data.data?.userId, 'in channel:', data.data?.channelId);
      } else if (data.type === 'TYPING_STOP') {
        console.log('⌨️ User stopped typing:', data.data?.userId, 'in channel:', data.data?.channelId);
      }
    } catch (error) {
      console.error('❌ Error handling typing event:', error);
    }
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * this.reconnectAttempts, 10000);

      console.log(`🔄 Attempting to reconnect in ${delay}ms... (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

      this.reconnectTimeout = setTimeout(() => {
        this.connect().catch(error => {
          console.error('❌ Reconnection failed:', error);
        });
      }, delay);
    } else {
      console.error('🚫 Max reconnection attempts reached');

      // Уведомляем об ошибке подключения
      this.messageCallbacks.forEach(callback => callback({
        type: 'ERROR',
        data: { error: 'Failed to connect to WebSocket server' },
        timestamp: Date.now()
      }));
    }
  }

  // Вспомогательные методы для отправки конкретных типов сообщений
  public subscribeToChannel(channelId: string): void {
    this.send({
      type: 'SUBSCRIBE_CHANNEL',
      data: { channelId },
      timestamp: Date.now()
    });
  }

  public unsubscribeFromChannel(channelId: string): void {
    this.send({
      type: 'UNSUBSCRIBE_CHANNEL',
      data: { channelId },
      timestamp: Date.now()
    });
  }

  public startTyping(channelId: string): void {
    this.send({
      type: 'TYPING_START',
      data: { channelId },
      timestamp: Date.now()
    });
  }

  public stopTyping(channelId: string): void {
    this.send({
      type: 'TYPING_STOP',
      data: { channelId },
      timestamp: Date.now()
    });
  }

  public updateUserStatus(status: string, customStatus?: string): void {
    this.send({
      type: 'UPDATE_USER_STATUS',
      data: { status, customStatus },
      timestamp: Date.now()
    });
  }

  public sendVoiceSignal(to: string, channelId: string, signal: any): void {
    this.send({
      type: 'VOICE_SIGNALING',
      data: { to, channelId, signal },
      timestamp: Date.now()
    });
  }

  public initiateVideoCall(toUserId: string, hasVideo: boolean = true): void {
    this.send({
      type: 'VIDEO_CALL_INITIATE',
      data: {
        to: toUserId,
        callId: `call-${Date.now()}`,
        hasVideo
      },
      timestamp: Date.now()
    });
  }

  public acceptVideoCall(callId: string): void {
    this.send({
      type: 'VIDEO_CALL_ACCEPT',
      data: { callId },
      timestamp: Date.now()
    });
  }

  public endVideoCall(callId: string): void {
    this.send({
      type: 'VIDEO_CALL_END',
      data: { callId },
      timestamp: Date.now()
    });
  }
}

// Создаем глобальный экземпляр для использования в приложении
export const webSocketService = WebSocketService.getInstance();