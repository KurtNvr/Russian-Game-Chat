export interface VoiceSignalingMessage {
  type: 'join' | 'leave' | 'offer' | 'answer' | 'ice-candidate' |
         'mute' | 'deafen' | 'speaking' | 'user-joined' | 'user-left' |
         'channel-users' | 'error' | 'user-speaking' |
         'video-toggle' | 'audio-call-toggle' |
         'video-call-start' | 'video-call-accept' | 'video-call-end';
  from: string;
  to?: string;
  channelId?: string;
  payload?: any;
  timestamp: number;
  callId?: string;
}

export interface IVoiceSignaling {
  connect(): Promise<void>;
  send(message: VoiceSignalingMessage): void;
  onMessage(callback: (message: VoiceSignalingMessage) => void): void;
  onError(callback: (error: any) => void): void;
  onClose(callback: () => void): void;
  disconnect(): void;
  isReady(): boolean;
}

export class VoiceSignalingAdapter implements IVoiceSignaling {
  private messageCallbacks: ((message: VoiceSignalingMessage) => void)[] = [];
  private errorCallbacks: ((error: any) => void)[] = [];
  private closeCallbacks: (() => void)[] = [];
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private isConnected = false;
  private messageQueue: VoiceSignalingMessage[] = [];
  private connectionPromise: Promise<void> | null = null;

  constructor(private getToken: () => Promise<string>) {}

  async connect(): Promise<void> {
    // Если уже подключены, не переподключаемся
    if (this.isConnected && this.ws?.readyState === WebSocket.OPEN) {
      console.log('🔌 Already connected to voice signaling');
      return;
    }

    // Если уже подключаемся, возвращаем существующий промис
    if (this.connectionPromise) {
      return this.connectionPromise;
    }

    this.connectionPromise = new Promise(async (resolve, reject) => {
      try {
        const token = await this.getToken();

        if (!token) {
          throw new Error('No authentication token available');
        }

        // ИСПРАВЛЕННЫЙ URL - убедимся что он правильный
        const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080';
        // УБИРАЕМ ЛИШНИЕ ПАРАМЕТРЫ ДЛЯ ПРОСТОТЫ
        const url = `${wsUrl}/ws/voice?token=${encodeURIComponent(token)}`;

        console.log('🔌 Connecting to voice signaling:', url);
        this.ws = new WebSocket(url);

        this.ws.onopen = () => {
          console.log('✅ Voice signaling WebSocket connected successfully');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          this.flushMessageQueue();
          resolve();
          this.connectionPromise = null;
        };

        this.ws.onmessage = (event) => {
          try {
            if (!event.data || event.data.trim() === '') {
              console.warn('⚠️ Received empty message, skipping');
              return;
            }

            const message = JSON.parse(event.data);
            console.log('📨 Voice signaling received:', message.type || 'unknown');

            // ПРОСТАЯ ЛОГИКА - обрабатываем все сообщения как голосовые
            const voiceMessage = this.simplifyMessageMapping(message);
            if (voiceMessage) {
              this.messageCallbacks.forEach(callback => callback(voiceMessage));
            }
          } catch (error) {
            console.error('❌ Failed to parse voice signaling message:', error, event.data);
          }
        };

        this.ws.onclose = (event) => {
          console.log('🔌 Voice signaling disconnected:', event.code, event.reason);
          this.isConnected = false;
          this.connectionPromise = null;
          this.closeCallbacks.forEach(callback => callback());

          // Переподключаемся только если это не нормальное закрытие
          if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.handleReconnect();
          }
        };

        this.ws.onerror = (error) => {
          console.error('❌ Voice signaling WebSocket error:', error);
          this.isConnected = false;
          this.connectionPromise = null;
          this.errorCallbacks.forEach(callback => callback(error));
          reject(error);
        };

        // Таймаут подключения - увеличен до 15 секунд
        setTimeout(() => {
          if (!this.isConnected && this.connectionPromise) {
            console.warn('⏰ WebSocket connection timeout');
            this.ws?.close();
            reject(new Error('WebSocket connection timeout'));
            this.connectionPromise = null;
          }
        }, 15000);

      } catch (error) {
        console.error('❌ Failed to connect voice signaling:', error);
        this.connectionPromise = null;
        this.errorCallbacks.forEach(callback => callback(error));
        reject(error);
      }
    });

    return this.connectionPromise;
  }

  // УПРОЩЕННАЯ ЛОГИКА МАППИНГА СООБЩЕНИЙ
  private simplifyMessageMapping(serverMessage: any): VoiceSignalingMessage | null {
    try {
      // Базовые поля
      const type = serverMessage.type?.toLowerCase() || 'unknown';
      const from = serverMessage.from || serverMessage.userId || 'server';

      // Создаем базовое сообщение
      const baseMessage = {
        type: type as any,
        from: from,
        channelId: serverMessage.channelId || serverMessage.data?.channelId,
        to: serverMessage.to || serverMessage.data?.to,
        payload: serverMessage.data || serverMessage.payload || {},
        timestamp: serverMessage.timestamp || Date.now(),
        callId: serverMessage.callId || serverMessage.data?.callId
      };

      console.log('🎯 Mapped voice message:', baseMessage.type);
      return baseMessage;

    } catch (error) {
      console.error('❌ Error in simple message mapping:', error, serverMessage);
      return null;
    }
  }

  // УПРОЩЕННАЯ ОТПРАВКА СООБЩЕНИЙ
  send(message: VoiceSignalingMessage): void {
    if (!message.timestamp) {
      message.timestamp = Date.now();
    }

    // Если не подключены, просто игнорируем сообщение вместо очереди
    if (!this.isConnected || this.ws?.readyState !== WebSocket.OPEN) {
      console.warn('🚫 WebSocket not connected, ignoring message:', message.type);
      return;
    }

    try {
      // ПРОСТОЙ ФОРМАТ - отправляем как есть
      const messageToSend = {
        type: message.type,
        from: message.from,
        to: message.to,
        channelId: message.channelId,
        payload: message.payload,
        timestamp: message.timestamp,
        callId: message.callId
      };

      this.ws.send(JSON.stringify(messageToSend));
      console.log('📤 Voice signaling sent:', message.type);

    } catch (error) {
      console.error('❌ Failed to send signaling message:', error);
    }
  }

  onMessage(callback: (message: VoiceSignalingMessage) => void): void {
    this.messageCallbacks.push(callback);
  }

  onError(callback: (error: any) => void): void {
    this.errorCallbacks.push(callback);
  }

  onClose(callback: () => void): void {
    this.closeCallbacks.push(callback);
  }

  disconnect(): void {
    console.log('🔌 Disconnecting voice signaling...');

    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.connectionPromise = null;

    if (this.ws) {
      this.ws.close(1000, 'Normal closure');
      this.ws = null;
    }

    this.messageQueue = [];
  }

  isReady(): boolean {
    return this.isConnected && this.ws?.readyState === WebSocket.OPEN;
  }

  private flushMessageQueue(): void {
    console.log(`🔄 Flushing ${this.messageQueue.length} queued messages`);
    const messagesToSend = [...this.messageQueue];
    this.messageQueue = [];

    messagesToSend.forEach(message => {
      this.send(message);
    });
  }

  // Обработка типов сообщений
  private isVoiceMessageType(type: string): boolean {
    return type.includes('VOICE_') ||
           type.includes('call-') ||
           ['offer', 'answer', 'ice-candidate', 'user-joined', 'user-left'].includes(type);
  }

  private mapSignalingToServerMessage(message: VoiceSignalingMessage): any {
    const baseMessage = {
      timestamp: message.timestamp,
      from: message.from,
      messageType: 'VOICE_SIGNALING'
    };

    // Для приватных звонков используем прямой формат
    if (message.type.startsWith('call-')) {
      return {
        type: message.type.toUpperCase().replace(/-/g, '_'),
        from: message.from,
        to: message.to,
        callId: message.callId,
        payload: message.payload,
        timestamp: message.timestamp
      };
    }

    switch (message.type) {
      case 'join':
        return {
          ...baseMessage,
          type: 'VOICE_JOIN',
          data: {
            channelId: message.channelId
          }
        };

      case 'leave':
        return {
          ...baseMessage,
          type: 'VOICE_LEAVE',
          data: {
            channelId: message.channelId
          }
        };

      case 'mute':
        return {
          ...baseMessage,
          type: 'VOICE_MUTE',
          data: {
            channelId: message.channelId,
            muted: message.payload?.muted
          }
        };

      case 'deafen':
        return {
          ...baseMessage,
          type: 'VOICE_DEAFEN',
          data: {
            channelId: message.channelId,
            deafened: message.payload?.deafened
          }
        };

      case 'speaking':
        return {
          ...baseMessage,
          type: 'VOICE_SPEAKING',
          data: {
            channelId: message.channelId,
            speaking: message.payload?.speaking
          }
        };

      case 'user-speaking':
        return {
          ...baseMessage,
          type: 'VOICE_USER_SPEAKING',
          data: {
            channelId: message.channelId,
            speaking: message.payload?.speaking
          }
        };

      case 'video-toggle':
        return {
          ...baseMessage,
          type: 'VOICE_VIDEO_TOGGLE',
          data: {
            channelId: message.channelId,
            videoEnabled: message.payload?.videoEnabled
          }
        };

      case 'audio-call-toggle':
        return {
          ...baseMessage,
          type: 'VOICE_AUDIO_CALL_TOGGLE',
          data: {
            channelId: message.channelId,
            audioEnabled: message.payload?.audioEnabled
          }
        };

      case 'video-call-start':
        return {
          ...baseMessage,
          type: 'VOICE_VIDEO_CALL_START',
          data: {
            to: message.to,
            channelId: message.channelId,
            hasVideo: message.payload?.hasVideo
          }
        };

      case 'video-call-accept':
        return {
          ...baseMessage,
          type: 'VOICE_VIDEO_CALL_ACCEPT',
          data: {
            callId: message.payload?.callId,
            channelId: message.channelId
          }
        };

      case 'video-call-end':
        return {
          ...baseMessage,
          type: 'VOICE_VIDEO_CALL_END',
          data: {
            channelId: message.channelId
          }
        };

      case 'offer':
        return {
          ...baseMessage,
          type: 'VOICE_SIGNALING_OFFER',
          data: {
            to: message.to,
            channelId: message.channelId,
            sdp: message.payload?.sdp
          }
        };

      case 'answer':
        return {
          ...baseMessage,
          type: 'VOICE_SIGNALING_ANSWER',
          data: {
            to: message.to,
            channelId: message.channelId,
            sdp: message.payload?.sdp
          }
        };

      case 'ice-candidate':
        return {
          ...baseMessage,
          type: 'VOICE_SIGNALING_ICE_CANDIDATE',
          data: {
            to: message.to,
            channelId: message.channelId,
            candidate: message.payload?.candidate
          }
        };

      default:
        console.warn('❌ Unknown message type for server mapping:', message.type);
        return {
            ...baseMessage,
            type: `VOICE_${message.type.toUpperCase()}`,
            data: message.payload
            };
    }
  }

  private mapServerMessageToSignaling(serverMessage: any): VoiceSignalingMessage | null {
    try {
      // Проверяем что это голосовое сообщение
      if (!serverMessage.type || !this.isVoiceMessageType(serverMessage.type)) {
        return null;
      }

      const baseMessage = {
        from: serverMessage.from || serverMessage.data?.userId || 'server',
        channelId: serverMessage.data?.channelId,
        timestamp: serverMessage.timestamp || Date.now()
      };

      const type = serverMessage.type.toLowerCase().replace(/_/g, '-');

      return {
              ...baseMessage,
              type: type as any,
              to: serverMessage.data?.to,
              payload: serverMessage.data || serverMessage.payload
            };

      switch (serverMessage.type) {
        case 'VOICE_USER_JOINED':
          return {
            ...baseMessage,
            type: 'user-joined'
          };

        case 'VOICE_USER_LEFT':
          return {
            ...baseMessage,
            type: 'user-left'
          };

        case 'VOICE_USER_MUTED':
          return {
            ...baseMessage,
            type: 'mute',
            payload: {
              muted: serverMessage.data?.muted,
              userId: serverMessage.data?.userId
            }
          };

        case 'VOICE_USER_DEAFENED':
          return {
            ...baseMessage,
            type: 'deafen',
            payload: {
              deafened: serverMessage.data?.deafened,
              userId: serverMessage.data?.userId
            }
          };

        case 'VOICE_USER_SPEAKING':
          return {
            ...baseMessage,
            type: 'user-speaking',
            payload: {
              speaking: serverMessage.data?.speaking,
              userId: serverMessage.data?.userId
            }
          };

        case 'VOICE_VIDEO_TOGGLE':
          return {
            ...baseMessage,
            type: 'video-toggle',
            payload: {
              videoEnabled: serverMessage.data?.videoEnabled,
              userId: serverMessage.data?.userId
            }
          };

        case 'VOICE_AUDIO_CALL_TOGGLE':
          return {
            ...baseMessage,
            type: 'audio-call-toggle',
            payload: {
              audioEnabled: serverMessage.data?.audioEnabled,
              userId: serverMessage.data?.userId
            }
          };

        case 'VOICE_VIDEO_CALL_START':
          return {
            ...baseMessage,
            type: 'video-call-start',
            to: serverMessage.data?.to,
            payload: {
              hasVideo: serverMessage.data?.hasVideo,
              callId: serverMessage.data?.callId
            }
          };

        case 'VOICE_VIDEO_CALL_ACCEPT':
          return {
            ...baseMessage,
            type: 'video-call-accept',
            payload: {
              callId: serverMessage.data?.callId
            }
          };

        case 'VOICE_VIDEO_CALL_END':
          return {
            ...baseMessage,
            type: 'video-call-end'
          };

        case 'VOICE_CHANNEL_USERS':
          return {
            ...baseMessage,
            type: 'channel-users',
            payload: {
              participants: serverMessage.data?.participants || []
            }
          };

        case 'VOICE_SIGNALING_OFFER':
          return {
            ...baseMessage,
            type: 'offer',
            to: serverMessage.data?.to,
            payload: {
              sdp: serverMessage.data?.sdp
            }
          };

        case 'VOICE_SIGNALING_ANSWER':
          return {
            ...baseMessage,
            type: 'answer',
            to: serverMessage.data?.to,
            payload: {
              sdp: serverMessage.data?.sdp
            }
          };

        case 'VOICE_SIGNALING_ICE_CANDIDATE':
          return {
            ...baseMessage,
            type: 'ice-candidate',
            to: serverMessage.data?.to,
            payload: {
              candidate: serverMessage.data?.candidate
            }
          };

        case 'VOICE_ERROR':
          return {
            ...baseMessage,
            type: 'error',
            payload: {
              error: serverMessage.data?.error || 'Unknown voice error'
            }
          };

        default:
          console.warn('❌ Unhandled server message type:', serverMessage.type);
          return null;
      }
    } catch (error) {
      console.error('❌ Error mapping server message to signaling:', error, serverMessage);
      return null;
    }
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('🚫 Max reconnection attempts reached');
      this.errorCallbacks.forEach(callback =>
        callback(new Error('Max reconnection attempts reached'))
      );
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(1000 * this.reconnectAttempts, 30000);

    console.log(`🔄 Attempting to reconnect in ${delay}ms... (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    this.reconnectTimeout = setTimeout(() => {
      this.connect().catch(error => {
        console.error('❌ Reconnection failed:', error);
      });
    }, delay);
  }

  // Метод для принудительного переподключения
  async reconnect(): Promise<void> {
    this.disconnect();
    await this.connect();
  }

  // Получить статус подключения
  getConnectionStatus(): { connected: boolean; attempts: number } {
    return {
      connected: this.isConnected,
      attempts: this.reconnectAttempts
    };
  }
}