// Типы для системы уведомлений
export interface NotificationSettings {
  enabled: boolean;
  soundEnabled: boolean;
  desktopEnabled: boolean;
  pushEnabled: boolean;

  types: {
    message: boolean;
    friend_request: boolean;
    voice_call: boolean;
    video_call: boolean;
    mention: boolean;
    reaction: boolean;
    server_invite: boolean;
    channel_activity: boolean;
  };

  priorities: {
    low: boolean;
    medium: boolean;
    high: boolean;
    urgent: boolean;
  };

  doNotDisturb: {
    enabled: boolean;
    schedule: {
      start: string;
      end: string;
    };
    allowMentions: boolean;
    allowCalls: boolean;
  };

  sounds: {
    message: string;
    mention: string;
    call: string;
    friend: string;
  };
}

export type NotificationType =
  | 'message'
  | 'friend_request'
  | 'voice_call'
  | 'video_call'
  | 'mention'
  | 'reaction'
  | 'server_invite'
  | 'channel_activity';

export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  priority: NotificationPriority;
  data?: any;
  read: boolean;
  createdAt: Date;
}

export class NotificationService {
  private static instance: NotificationService;
  private settings: NotificationSettings | null = null;
  private audioContext: AudioContext | null = null;
  private sounds: Map<string, AudioBuffer> = new Map();
  private isDoNotDisturbActive = false;

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  async initialize(): Promise<void> {
    await this.loadSettings();
    await this.initializeAudio();
    this.setupDoNotDisturb();

    // Запрашиваем разрешение на уведомления
    if ('Notification' in window) {
      await Notification.requestPermission();
    }
  }

  async sendNotification(notification: Omit<Notification, 'id' | 'createdAt' | 'read'>): Promise<void> {
    const fullNotification: Notification = {
      ...notification,
      id: this.generateId(),
      createdAt: new Date(),
      read: false
    };

    // Проверяем настройки
    if (!this.shouldShowNotification(fullNotification)) {
      return;
    }

    // Показываем уведомление
    await this.showBrowserNotification(fullNotification);

    // Проигрываем звук
    if (this.settings?.soundEnabled) {
      await this.playNotificationSound(fullNotification.type);
    }

    // Сохраняем в историю
    await this.saveToHistory(fullNotification);

    // Эмитим событие для UI
    this.emitNotificationReceived(fullNotification);
  }

  async updateSettings(newSettings: Partial<NotificationSettings>): Promise<void> {
    this.settings = { ...this.settings!, ...newSettings };
    await this.saveSettings();

    // Обновляем состояние "Не беспокоить"
    this.setupDoNotDisturb();

    this.emitSettingsChanged();
  }

  async markAsRead(notificationId: string): Promise<void> {
    // Обновляем в истории
    const history = await this.getNotificationHistory();
    const updated = history.map(n =>
      n.id === notificationId ? { ...n, read: true } : n
    );

    await this.saveToStorage('notificationHistory', updated);
    this.emitNotificationRead(notificationId);
  }

  async markAllAsRead(): Promise<void> {
    const history = await this.getNotificationHistory();
    const updated = history.map(n => ({ ...n, read: true }));

    await this.saveToStorage('notificationHistory', updated);
    this.emitAllNotificationsRead();
  }

  async getNotificationHistory(): Promise<Notification[]> {
    return await this.getFromStorage('notificationHistory', []);
  }

  async clearHistory(): Promise<void> {
    await this.saveToStorage('notificationHistory', []);
    this.emitHistoryCleared();
  }

  // Добавлен недостающий метод saveToHistory
  private async saveToHistory(notification: Notification): Promise<void> {
    const history = await this.getNotificationHistory();
    const updatedHistory = [notification, ...history].slice(0, 100); // Ограничиваем 100 уведомлениями
    await this.saveToStorage('notificationHistory', updatedHistory);
  }

  private async showBrowserNotification(notification: Notification): Promise<void> {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    // Не показываем уведомления если окно активно
    if (document.hasFocus() && this.settings?.desktopEnabled) {
      return;
    }

    const options: NotificationOptions = {
      body: notification.body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-72x72.png',
      tag: notification.type,
      requireInteraction: notification.priority === 'urgent',
      silent: !this.settings?.soundEnabled,
      data: notification.data
    };

    const notif = new Notification(notification.title, options);

    notif.onclick = () => {
      window.focus();
      notif.close();
      this.handleNotificationClick(notification);
    };

    // Автоматически закрываем через 5 секунд (кроме срочных)
    if (notification.priority !== 'urgent') {
      setTimeout(() => notif.close(), 5000);
    }
  }

  private async playNotificationSound(type: NotificationType): Promise<void> {
    if (!this.audioContext || !this.settings) return;

    const soundName = this.settings.sounds[this.getSoundKey(type)];
    const sound = this.sounds.get(soundName);

    if (!sound) return;

    const source = this.audioContext.createBufferSource();
    source.buffer = sound;
    source.connect(this.audioContext.destination);
    source.start();
  }

  private shouldShowNotification(notification: Notification): boolean {
    if (!this.settings?.enabled) return false;
    if (!this.settings.types[notification.type]) return false;
    if (!this.settings.priorities[notification.priority]) return false;
    if (this.isDoNotDisturbActive && !this.isDoNotDisturbException(notification)) {
      return false;
    }

    return true;
  }

  private isDoNotDisturbException(notification: Notification): boolean {
    if (!this.settings?.doNotDisturb.enabled) return true;

    const dndSettings = this.settings.doNotDisturb;

    if (notification.type === 'voice_call' || notification.type === 'video_call') {
      return dndSettings.allowCalls;
    }

    if (notification.type === 'mention') {
      return dndSettings.allowMentions;
    }

    return false;
  }

  private setupDoNotDisturb(): void {
    if (!this.settings?.doNotDisturb.enabled) {
      this.isDoNotDisturbActive = false;
      return;
    }

    const checkDoNotDisturb = () => {
      const now = new Date();
      const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      const { start, end } = this.settings!.doNotDisturb.schedule;

      this.isDoNotDisturbActive = this.isTimeBetween(currentTime, start, end);
    };

    // Проверяем каждую минуту
    checkDoNotDisturb();
    setInterval(checkDoNotDisturb, 60000);
  }

  private isTimeBetween(current: string, start: string, end: string): boolean {
    const [currentHours, currentMinutes] = current.split(':').map(Number);
    const [startHours, startMinutes] = start.split(':').map(Number);
    const [endHours, endMinutes] = end.split(':').map(Number);

    const currentTotal = currentHours * 60 + currentMinutes;
    const startTotal = startHours * 60 + startMinutes;
    const endTotal = endHours * 60 + endMinutes;

    if (startTotal <= endTotal) {
      return currentTotal >= startTotal && currentTotal < endTotal;
    } else {
      return currentTotal >= startTotal || currentTotal < endTotal;
    }
  }

  private getSoundKey(type: NotificationType): keyof NotificationSettings['sounds'] {
    switch (type) {
      case 'message': return 'message';
      case 'mention': return 'mention';
      case 'voice_call':
      case 'video_call': return 'call';
      case 'friend_request': return 'friend';
      default: return 'message';
    }
  }

  private async initializeAudio(): Promise<void> {
    if (typeof window === 'undefined') return;

    try {
      this.audioContext = new AudioContext();
      await this.loadSounds();
    } catch (error) {
      console.warn('Audio context not supported:', error);
    }
  }

  private async loadSounds(): Promise<void> {
    const soundFiles = {
      message: '/sounds/message.mp3',
      mention: '/sounds/mention.mp3',
      call: '/sounds/call.mp3',
      friend: '/sounds/friend.mp3'
    };

    for (const [name, file] of Object.entries(soundFiles)) {
      try {
        const response = await fetch(file);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await this.audioContext!.decodeAudioData(arrayBuffer);
        this.sounds.set(name, audioBuffer);
      } catch (error) {
        console.warn(`Failed to load sound ${name}:`, error);
      }
    }
  }

  private async loadSettings(): Promise<void> {
    const defaultSettings: NotificationSettings = {
      enabled: true,
      soundEnabled: true,
      desktopEnabled: true,
      pushEnabled: false,

      types: {
        message: true,
        friend_request: true,
        voice_call: true,
        video_call: true,
        mention: true,
        reaction: true,
        server_invite: true,
        channel_activity: false
      },

      priorities: {
        low: true,
        medium: true,
        high: true,
        urgent: true
      },

      doNotDisturb: {
        enabled: false,
        schedule: {
          start: '22:00',
          end: '08:00'
        },
        allowMentions: true,
        allowCalls: true
      },

      sounds: {
        message: 'message',
        mention: 'mention',
        call: 'call',
        friend: 'friend'
      }
    };

    this.settings = await this.getFromStorage('notificationSettings', defaultSettings);
  }

  private async saveSettings(): Promise<void> {
    await this.saveToStorage('notificationSettings', this.settings);
  }

  // Вспомогательные методы
  private generateId(): string {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async saveToStorage<T>(key: string, value: T): Promise<void> {
    localStorage.setItem(`russian_game_chat_${key}`, JSON.stringify(value));
  }

  private async getFromStorage<T>(key: string, defaultValue: T): Promise<T> {
    if (typeof window === 'undefined') return defaultValue;

    const item = localStorage.getItem(`russian_game_chat_${key}`);
    return item ? JSON.parse(item) : defaultValue;
  }

  // Event emitters
  private emitNotificationReceived(notification: Notification): void {
    window.dispatchEvent(new CustomEvent('notification:received', {
      detail: { notification }
    }));
  }

  private emitNotificationRead(notificationId: string): void {
    window.dispatchEvent(new CustomEvent('notification:read', {
      detail: { notificationId }
    }));
  }

  private emitAllNotificationsRead(): void {
    window.dispatchEvent(new CustomEvent('notification:allread'));
  }

  private emitHistoryCleared(): void {
    window.dispatchEvent(new CustomEvent('notification:historycleared'));
  }

  private emitSettingsChanged(): void {
    window.dispatchEvent(new CustomEvent('notification:settingschanged'));
  }

  private handleNotificationClick(notification: Notification): void {
    // Навигация в зависимости от типа уведомления
    switch (notification.type) {
      case 'message':
      case 'mention':
        // Переходим в канал
        window.dispatchEvent(new CustomEvent('navigation:channel', {
          detail: { channelId: notification.data?.channelId }
        }));
        break;

      case 'friend_request':
        // Переходим в друзья
        window.dispatchEvent(new CustomEvent('navigation:friends'));
        break;

      case 'voice_call':
      case 'video_call':
        // Принимаем звонок
        window.dispatchEvent(new CustomEvent('call:accept', {
          detail: { callId: notification.data?.callId }
        }));
        break;
    }
  }

  getSettings(): NotificationSettings | null {
    return this.settings;
  }

  getDoNotDisturbStatus(): boolean {
    return this.isDoNotDisturbActive;
  }
}