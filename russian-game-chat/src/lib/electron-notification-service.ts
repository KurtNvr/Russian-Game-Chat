export interface ElectronNotification {
  title: string;
  body: string;
  icon?: string;
  actions?: Array<{
    type: 'button';
    text: string;
  }>;
}

export interface SystemInfo {
  platform: string;
  version: string;
  supportsNotifications: boolean;
  supportsBadge: boolean;
  isDev: boolean;
}

class ElectronNotificationService {
  private isElectron = typeof window !== 'undefined' && !!(window as any).electronAPI;
  private systemInfo: SystemInfo | null = null;

  async initialize(): Promise<boolean> {
    if (!this.isElectron) {
      console.log('🔔 Electron не обнаружен, используем браузерные уведомления');
      return false;
    }

    try {
      this.systemInfo = await (window as any).electronAPI.getSystemInfo();
      console.log('🔔 Electron Notification Service initialized:', this.systemInfo);
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize Electron Notification Service:', error);
      return false;
    }
  }

  async showNotification(notification: ElectronNotification): Promise<boolean> {
    if (!this.isElectron || !this.systemInfo?.supportsNotifications) {
      return false;
    }

    try {
      const result = await (window as any).electronAPI.showNotification(notification);
      return result === true;
    } catch (error) {
      console.error('❌ Failed to show Electron notification:', error);
      return false;
    }
  }

  async setBadgeCount(count: number): Promise<boolean> {
    if (!this.isElectron || !this.systemInfo?.supportsBadge) {
      return false;
    }

    try {
      await (window as any).electronAPI.setBadgeCount(count);
      return true;
    } catch (error) {
      console.error('❌ Failed to set badge count:', error);
      return false;
    }
  }

  async checkPermission(): Promise<string> {
    if (!this.isElectron) {
      return Notification.permission;
    }

    try {
      return await (window as any).electronAPI.checkNotificationPermission();
    } catch (error) {
      console.error('❌ Failed to check notification permission:', error);
      return 'denied';
    }
  }

  async requestPermission(): Promise<string> {
    if (!this.isElectron) {
      return await Notification.requestPermission();
    }

    try {
      return await (window as any).electronAPI.requestNotificationPermission();
    } catch (error) {
      console.error('❌ Failed to request notification permission:', error);
      return 'denied';
    }
  }

  // Подписка на события уведомлений
  onNotificationClicked(callback: (data: any) => void) {
    if (this.isElectron) {
      (window as any).electronAPI.onNotificationClicked((event: any, data: any) => {
        callback(data);
      });
    }
  }

  onNotificationAction(callback: (data: any) => void) {
    if (this.isElectron) {
      (window as any).electronAPI.onNotificationAction((event: any, data: any) => {
        callback(data);
      });
    }
  }

  getSystemInfo(): SystemInfo | null {
    return this.systemInfo;
  }

  isAvailable(): boolean {
    return this.isElectron && this.systemInfo?.supportsNotifications === true;
  }

  // Дополнительные методы для управления окном
  async minimizeWindow(): Promise<void> {
    if (this.isElectron) {
      await (window as any).electronAPI.minimizeWindow();
    }
  }

  async maximizeWindow(): Promise<void> {
    if (this.isElectron) {
      await (window as any).electronAPI.maximizeWindow();
    }
  }

  async closeWindow(): Promise<void> {
    if (this.isElectron) {
      await (window as any).electronAPI.closeWindow();
    }
  }

  async focusWindow(): Promise<void> {
    if (this.isElectron) {
      await (window as any).electronAPI.focusWindow();
    }
  }
}

export const electronNotificationService = new ElectronNotificationService();