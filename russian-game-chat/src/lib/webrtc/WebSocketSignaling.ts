import { IVoiceSignaling, VoiceSignalingMessage } from './VoiceSignalingAdapter';

export class WebSocketSignaling implements IVoiceSignaling {
  private callbacks: ((message: VoiceSignalingMessage) => void)[] = [];
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private errorCallbacks: ((error: any) => void)[] = [];
  private closeCallbacks: (() => void)[] = [];

  constructor(private wsUrl: string) {}

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.wsUrl);

        this.ws.onopen = () => {
          this.reconnectAttempts = 0;
          console.log('✅ WebSocket signaling connected');
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message: VoiceSignalingMessage = JSON.parse(event.data);
            console.log('📨 WebSocket signaling received:', message.type);
            this.callbacks.forEach(callback => callback(message));
          } catch (error) {
            console.error('❌ Failed to parse signaling message:', error);
          }
        };

        this.ws.onclose = () => {
          console.log('🔌 WebSocket signaling disconnected');
          this.closeCallbacks.forEach(callback => callback());
          this.handleReconnect();
        };

        this.ws.onerror = (error) => {
          console.error('❌ WebSocket signaling error:', error);
          this.errorCallbacks.forEach(callback => callback(error));
          reject(error);
        };

      } catch (error) {
        console.error('❌ Failed to connect WebSocket signaling:', error);
        this.errorCallbacks.forEach(callback => callback(error));
        reject(error);
      }
    });
  }

  send(message: VoiceSignalingMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
      console.log('📤 WebSocket signaling sent:', message.type);
    } else {
      console.warn('🚫 WebSocket not connected, cannot send message:', message.type);
    }
  }

  onMessage(callback: (message: VoiceSignalingMessage) => void): void {
    this.callbacks.push(callback);
  }

  onError(callback: (error: any) => void): void {
    this.errorCallbacks.push(callback);
  }

  onClose(callback: () => void): void {
    this.closeCallbacks.push(callback);
  }

  disconnect(): void {
    console.log('🔌 Disconnecting WebSocket signaling...');
    this.ws?.close();
    this.ws = null;
    this.callbacks = [];
    this.errorCallbacks = [];
    this.closeCallbacks = [];
  }

  isReady(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * this.reconnectAttempts, 10000);

      console.log(`🔄 Attempting to reconnect in ${delay}ms... (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

      setTimeout(() => {
        this.connect().catch(error => {
          console.error('❌ Reconnection failed:', error);
          this.errorCallbacks.forEach(callback => callback(error));
        });
      }, delay);
    } else {
      console.error('🚫 Max reconnection attempts reached');

      this.callbacks.forEach(callback => callback({
        type: 'error',
        from: 'system',
        channelId: '',
        payload: { error: 'Failed to connect to signaling server' },
        timestamp: Date.now()
      }));
    }
  }
}