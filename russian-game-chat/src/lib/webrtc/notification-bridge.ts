export class NotificationBridge {
  private static instance: NotificationBridge;
  private callbacks: Map<string, Function[]> = new Map();

  private constructor() {}

  public static getInstance(): NotificationBridge {
    if (!NotificationBridge.instance) {
      NotificationBridge.instance = new NotificationBridge();
    }
    return NotificationBridge.instance;
  }

  public on(event: string, callback: Function): void {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, []);
    }
    this.callbacks.get(event)!.push(callback);
  }

  public emit(event: string, data?: any): void {
    const callbacks = this.callbacks.get(event);
    if (callbacks) {
      callbacks.forEach(callback => callback(data));
    }
  }

  public notifyUserJoined(userId: string): void {
    this.emit('user-joined', userId);
  }

  public notifyVoiceError(error: any): void {
    this.emit('voice-error', error);
  }
}

export const notificationBridge = NotificationBridge.getInstance();