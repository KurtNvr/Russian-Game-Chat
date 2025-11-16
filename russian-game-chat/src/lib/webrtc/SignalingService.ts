export interface SignalingMessage {
  type: 'offer' | 'answer' | 'candidate' | 'join' | 'leave' | 'mute' | 'deafen' | 'speaking' |
        'call-offer' | 'call-answer' | 'call-accept' | 'call-reject' | 'call-end' | 'user-status';
  from: string;
  to?: string;
  channelId?: string;
  callId?: string;
  payload?: any;
  timestamp: number;
}

export interface SignalingEvents {
  'message': (message: SignalingMessage) => void;
  'connected': () => void;
  'disconnected': () => void;
  'error': (error: Error) => void;
  // События для приватных звонков
  'incoming-call': (data: { from: string; callId: string; offer: RTCSessionDescriptionInit; callerName?: string }) => void;
  'call-accepted': (data: { from: string; callId: string; answer?: RTCSessionDescriptionInit }) => void;
  'call-rejected': (data: { from: string; callId: string; reason?: string }) => void;
  'call-ended': (data: { from: string; callId: string }) => void;
  'ice-candidate': (data: { from: string; callId: string; candidate: RTCIceCandidateInit }) => void;
  'call-error': (data: { error: string }) => void;
}

export class SignalingService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private eventListeners: { [K in keyof SignalingEvents]: SignalingEvents[K][] } = {
    'message': [],
    'connected': [],
    'disconnected': [],
    'error': [],
    'incoming-call': [],
    'call-accepted': [],
    'call-rejected': [],
    'call-ended': [],
    'ice-candidate': [],
    'call-error': []
  };

  constructor(private url: string) {}

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // Используем правильный URL для WebSocket
        const connectUrl = this.url;

        console.log('🔌 Connecting to signaling service:', connectUrl);
        this.ws = new WebSocket(connectUrl);

        this.ws.onopen = () => {
          console.log('✅ WebRTC signaling connected');
          this.reconnectAttempts = 0;
          this.emit('connected');
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            // Добавляем проверку на пустые сообщения
            if (!event.data || event.data.trim() === '') {
              console.warn('⚠️ Received empty message, skipping');
              return;
            }

            const message: SignalingMessage = JSON.parse(event.data);
            console.log('📨 Signaling service received:', message.type);
            this.emit('message', message);
            this.handleCallMessages(message);
          } catch (error) {
            console.error('❌ Failed to parse signaling message:', error, event.data);
            this.emit('error', new Error('Failed to parse signaling message'));
          }
        };

        this.ws.onclose = (event) => {
          console.log('🔌 WebRTC signaling disconnected:', event.code, event.reason);
          this.emit('disconnected');
          this.handleReconnect();
        };

        this.ws.onerror = (error) => {
          console.error('❌ WebRTC signaling error:', error);
          this.emit('error', new Error('WebSocket connection failed'));
          reject(error);
        };

        // Таймаут подключения
        setTimeout(() => {
          if (this.ws?.readyState !== WebSocket.OPEN) {
            reject(new Error('WebSocket connection timeout'));
          }
        }, 10000);

      } catch (error) {
        console.error('❌ Failed to connect signaling service:', error);
        reject(error);
      }
    });
  }

  send(message: SignalingMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(message));
        console.log('📤 Signaling service sent:', message.type);
      } catch (error) {
        console.error('❌ Failed to send signaling message:', error);
        this.emit('error', error as Error);
      }
    } else {
      console.warn('🚫 WebSocket not connected, cannot send message:', message.type);
      this.emit('error', new Error('WebSocket not connected'));
    }
  }

  // ========== МЕТОДЫ ДЛЯ ГОЛОСОВЫХ КАНАЛОВ ==========

  sendOffer(to: string, channelId: string, offer: RTCSessionDescriptionInit): void {
    this.send({
      type: 'offer',
      from: this.getCurrentUserId(),
      to,
      channelId,
      payload: { sdp: offer },
      timestamp: Date.now()
    });
  }

  sendAnswer(to: string, channelId: string, answer: RTCSessionDescriptionInit): void {
    this.send({
      type: 'answer',
      from: this.getCurrentUserId(),
      to,
      channelId,
      payload: { sdp: answer },
      timestamp: Date.now()
    });
  }

  sendIceCandidate(to: string, channelId: string, candidate: RTCIceCandidate): void {
    this.send({
      type: 'candidate',
      from: this.getCurrentUserId(),
      to,
      channelId,
      payload: { candidate: candidate.toJSON() },
      timestamp: Date.now()
    });
  }

  sendJoin(channelId: string): void {
    this.send({
      type: 'join',
      from: this.getCurrentUserId(),
      channelId,
      timestamp: Date.now()
    });
  }

  sendLeave(channelId: string): void {
    this.send({
      type: 'leave',
      from: this.getCurrentUserId(),
      channelId,
      timestamp: Date.now()
    });
  }

  sendUserStatus(channelId: string, muted: boolean, deafened: boolean, speaking: boolean): void {
    this.send({
      type: 'user-status',
      from: this.getCurrentUserId(),
      channelId,
      payload: { muted, deafened, speaking },
      timestamp: Date.now()
    });
  }

  // ========== МЕТОДЫ ДЛЯ ПРИВАТНЫХ ЗВОНКОВ ==========

  sendCallOffer(data: {
    targetUserId: string;
    offer: RTCSessionDescriptionInit;
    callId: string;
  }): void {
    this.send({
      type: 'call-offer',
      from: this.getCurrentUserId(),
      to: data.targetUserId,
      callId: data.callId,
      payload: { sdp: data.offer },
      timestamp: Date.now()
    });
  }

  sendCallAnswer(data: {
    targetUserId: string;
    answer: RTCSessionDescriptionInit;
    callId: string;
  }): void {
    this.send({
      type: 'call-answer',
      from: this.getCurrentUserId(),
      to: data.targetUserId,
      callId: data.callId,
      payload: { sdp: data.answer },
      timestamp: Date.now()
    });
  }

  sendCallAccept(data: {
    targetUserId: string;
    callId: string;
  }): void {
    this.send({
      type: 'call-accept',
      from: this.getCurrentUserId(),
      to: data.targetUserId,
      callId: data.callId,
      timestamp: Date.now()
    });
  }

  sendCallReject(data: {
    targetUserId: string;
    callId: string;
    reason?: string;
  }): void {
    this.send({
      type: 'call-reject',
      from: this.getCurrentUserId(),
      to: data.targetUserId,
      callId: data.callId,
      payload: { reason: data.reason },
      timestamp: Date.now()
    });
  }

  sendCallEnd(data: {
    targetUserId: string;
    callId: string;
  }): void {
    this.send({
      type: 'call-end',
      from: this.getCurrentUserId(),
      to: data.targetUserId,
      callId: data.callId,
      timestamp: Date.now()
    });
  }

  sendIceCandidateCall(data: {
    targetUserId: string;
    candidate: RTCIceCandidateInit;
    callId: string;
  }): void {
    this.send({
      type: 'ice-candidate',
      from: this.getCurrentUserId(),
      to: data.targetUserId,
      callId: data.callId,
      payload: { candidate: data.candidate },
      timestamp: Date.now()
    });
  }

  // ========== ОБРАБОТКА ВХОДЯЩИХ СООБЩЕНИЙ ==========

  private handleCallMessages(message: SignalingMessage): void {
    switch (message.type) {
      case 'call-offer':
        this.emit('incoming-call', {
          from: message.from,
          callId: message.callId!,
          offer: message.payload?.sdp,
          callerName: message.payload?.callerName
        });
        break;

      case 'call-answer':
        this.emit('call-accepted', {
          from: message.from,
          callId: message.callId!,
          answer: message.payload?.sdp
        });
        break;

      case 'call-accept':
        this.emit('call-accepted', {
          from: message.from,
          callId: message.callId!
        });
        break;

      case 'call-reject':
        this.emit('call-rejected', {
          from: message.from,
          callId: message.callId!,
          reason: message.payload?.reason
        });
        break;

      case 'call-end':
        this.emit('call-ended', {
          from: message.from,
          callId: message.callId!
        });
        break;

      case 'ice-candidate':
        if (message.callId) {
          this.emit('ice-candidate', {
            from: message.from,
            callId: message.callId,
            candidate: message.payload?.candidate
          });
        }
        break;

      case 'error':
        if (message.payload?.error) {
          this.emit('call-error', { error: message.payload.error });
        }
        break;
    }
  }

  // ========== СЛУЖЕБНЫЕ МЕТОДЫ ==========

  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);

      console.log(`🔄 Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);

      this.reconnectTimeout = setTimeout(() => {
        this.connect().catch(error => {
          console.error('❌ Reconnection failed:', error);
        });
      }, delay);
    } else {
      console.error('🚫 Max reconnection attempts reached');
      this.emit('error', new Error('Max reconnection attempts reached'));
    }
  }

  private getCurrentUserId(): string {
    // Получаем ID пользователя из auth store или localStorage
    if (typeof window !== 'undefined') {
      try {
        const authData = localStorage.getItem('auth-storage');
        if (authData) {
          const parsed = JSON.parse(authData);
          return parsed.state?.user?.id || parsed.state?.user?.username || 'unknown-user';
        }
      } catch (e) {
        console.error('❌ Failed to parse auth data:', e);
      }
    }
    return 'unknown-user';
  }

  // ========== УПРАВЛЕНИЕ ПОДПИСКАМИ НА СОБЫТИЯ ==========

  on<K extends keyof SignalingEvents>(event: K, listener: SignalingEvents[K]): void {
    this.eventListeners[event].push(listener);
  }

  off<K extends keyof SignalingEvents>(event: K, listener: SignalingEvents[K]): void {
    this.eventListeners[event] = this.eventListeners[event].filter(l => l !== listener);
  }

  private emit<K extends keyof SignalingEvents>(event: K, ...args: Parameters<SignalingEvents[K]>): void {
    this.eventListeners[event].forEach(listener => {
      try {
        (listener as Function)(...args);
      } catch (error) {
        console.error(`❌ Error in signaling event listener for ${event}:`, error);
      }
    });
  }

  // ========== УПРАВЛЕНИЕ СОЕДИНЕНИЕМ ==========

  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.ws) {
      this.ws.close(1000, 'Normal closure');
      this.ws = null;
    }
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  getConnectionState(): string {
    if (!this.ws) return 'DISCONNECTED';

    switch (this.ws.readyState) {
      case WebSocket.CONNECTING:
        return 'CONNECTING';
      case WebSocket.OPEN:
        return 'CONNECTED';
      case WebSocket.CLOSING:
        return 'CLOSING';
      case WebSocket.CLOSED:
        return 'DISCONNECTED';
      default:
        return 'UNKNOWN';
    }
  }

  // ========== УТИЛИТЫ ДЛЯ ЗВОНКОВ ==========

  /**
   * Проверяет, является ли сообщение связанным с приватным звонком
   */
  isCallMessage(message: SignalingMessage): boolean {
    return [
      'call-offer', 'call-answer', 'call-accept', 'call-reject', 'call-end'
    ].includes(message.type) || (message.type === 'ice-candidate' && !!message.callId);
  }

  /**
   * Проверяет, является ли сообщение связанным с голосовым каналом
   */
  isChannelMessage(message: SignalingMessage): boolean {
    return [
      'offer', 'answer', 'candidate', 'join', 'leave', 'mute', 'deafen', 'speaking', 'user-status'
    ].includes(message.type) && !!message.channelId;
  }
}

// Создаем глобальный экземпляр с URL WebSocket
export const signalingService = new SignalingService(
  process.env.NEXT_PUBLIC_WS_URL ? `${process.env.NEXT_PUBLIC_WS_URL}/ws` : 'ws://localhost:8080/ws'
);