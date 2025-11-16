// Типы для настроек пользователя
export interface UserSettings {
  // Основные настройки
  theme: 'light' | 'dark' | 'system';
  language: string;
  timezone: string;

  // Настройки уведомлений
  notifications: {
    enabled: boolean;
    soundEnabled: boolean;
    desktopEnabled: boolean;
    pushEnabled: boolean;

    // Типы уведомлений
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

    // Приоритеты
    priorities: {
      low: boolean;
      medium: boolean;
      high: boolean;
      urgent: boolean;
    };

    // Режим "Не беспокоить"
    doNotDisturb: {
      enabled: boolean;
      schedule: {
        start: string;
        end: string;
      };
      allowMentions: boolean;
      allowCalls: boolean;
    };
  };

  // Настройки приватности
  privacy: {
    onlineStatus: 'all' | 'friends' | 'none';
    activityStatus: boolean;
    friendRequests: 'all' | 'friends_of_friends' | 'none';
    directMessages: 'all' | 'friends' | 'none';
    serverInvites: 'all' | 'friends' | 'none';
    dataCollection: boolean;
  };

  // Настройки голосовых каналов
  voice: {
    inputDevice: string;
    outputDevice: string;
    inputVolume: number;
    outputVolume: number;
    noiseSuppression: boolean;
    echoCancellation: boolean;
    autoGainControl: boolean;
    voiceActivity: boolean;
    pushToTalk: boolean;
    pushToTalkKey: string;
    sensitivity: number;
  };

  // Настройки внешнего вида
  appearance: {
    compactMode: boolean;
    messageDisplay: 'cozy' | 'compact';
    fontSize: 'small' | 'medium' | 'large';
    zoomLevel: number;
    showAvatars: boolean;
    animateEmojis: boolean;
    showRoleColors: boolean;
  };

  // Настройки текстовых каналов
  text: {
    autoHideEmojiPicker: boolean;
    useEmojiShortcodes: boolean;
    inlineMedia: boolean;
    linkPreview: boolean;
    spoilerContent: boolean;
    markdownSupport: boolean;
  };

  // Настройки клавиатуры
  keybinds: {
    muteMicrophone: string;
    deafen: string;
    pushToTalk: string;
    toggleOverlay: string;
    screenshot: string;
    quickSwitcher: string;
  };

  // Настройки потоковой передачи
  streaming: {
    quality: 'low' | 'medium' | 'high' | 'source';
    frameRate: number;
    bitrate: number;
    hardwareAcceleration: boolean;
    enableKrisp: boolean;
  };

  // Расширенные настройки
  advanced: {
    developerMode: boolean;
    hardwareAcceleration: boolean;
    richPresence: boolean;
    gameOverlay: boolean;
    accessibility: {
      highContrast: boolean;
      reducedMotion: boolean;
      screenReader: boolean;
    };
    logging: {
      enabled: boolean;
      level: 'error' | 'warn' | 'info' | 'debug';
    };
  };

  // Синхронизация
  sync: {
    enabled: boolean;
    lastSync: Date | null;
    devices: string[];
  };
}

// Дефолтные настройки
const defaultSettings: UserSettings = {
  theme: 'dark',
  language: 'ru',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,

  notifications: {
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
    }
  },

  privacy: {
    onlineStatus: 'all',
    activityStatus: true,
    friendRequests: 'all',
    directMessages: 'all',
    serverInvites: 'friends',
    dataCollection: false
  },

  voice: {
    inputDevice: 'default',
    outputDevice: 'default',
    inputVolume: 100,
    outputVolume: 100,
    noiseSuppression: true,
    echoCancellation: true,
    autoGainControl: true,
    voiceActivity: true,
    pushToTalk: false,
    pushToTalkKey: 'V',
    sensitivity: -30
  },

  appearance: {
    compactMode: false,
    messageDisplay: 'cozy',
    fontSize: 'medium',
    zoomLevel: 100,
    showAvatars: true,
    animateEmojis: true,
    showRoleColors: true
  },

  text: {
    autoHideEmojiPicker: true,
    useEmojiShortcodes: true,
    inlineMedia: true,
    linkPreview: true,
    spoilerContent: true,
    markdownSupport: true
  },

  keybinds: {
    muteMicrophone: 'Ctrl+Shift+M',
    deafen: 'Ctrl+Shift+D',
    pushToTalk: 'V',
    toggleOverlay: 'Shift+O',
    screenshot: 'Ctrl+Shift+S',
    quickSwitcher: 'Ctrl+K'
  },

  streaming: {
    quality: 'medium',
    frameRate: 30,
    bitrate: 2500,
    hardwareAcceleration: true,
    enableKrisp: true
  },

  advanced: {
    developerMode: false,
    hardwareAcceleration: true,
    richPresence: true,
    gameOverlay: true,
    accessibility: {
      highContrast: false,
      reducedMotion: false,
      screenReader: false
    },
    logging: {
      enabled: false,
      level: 'error'
    }
  },

  sync: {
    enabled: true,
    lastSync: null,
    devices: []
  }
};

export class SettingsService {
  private static instance: SettingsService;
  private cache = new Map<string, UserSettings>();

  static getInstance(): SettingsService {
    if (!SettingsService.instance) {
      SettingsService.instance = new SettingsService();
    }
    return SettingsService.instance;
  }

  async saveSettings(userId: string, settings: Partial<UserSettings>): Promise<void> {
    try {
      // Получаем текущие настройки
      const currentSettings = await this.getSettings(userId);

      // Объединяем с новыми настройками
      const updatedSettings: UserSettings = {
        ...currentSettings,
        ...settings,
        sync: {
          ...currentSettings.sync,
          lastSync: new Date()
        }
      };

      // Сохраняем в localStorage (временное решение)
      this.saveToLocalStorage(userId, updatedSettings);

      // Сохраняем в кэш
      this.cache.set(userId, updatedSettings);

      // Отправляем на сервер (если есть подключение)
      await this.syncWithServer(userId, updatedSettings);

      // Эмитим событие об изменении настроек
      this.emitSettingsChanged(userId, updatedSettings);

      console.log(`✅ Settings saved for user ${userId}`);
    } catch (error) {
      console.error('❌ Failed to save settings:', error);
      throw new Error('Failed to save settings');
    }
  }

  async getSettings(userId: string): Promise<UserSettings> {
    try {
      // Проверяем кэш
      if (this.cache.has(userId)) {
        return this.cache.get(userId)!;
      }

      // Пытаемся загрузить из localStorage
      const localSettings = this.loadFromLocalStorage(userId);
      if (localSettings) {
        this.cache.set(userId, localSettings);
        return localSettings;
      }

      // Пытаемся загрузить с сервера
      try {
        const serverSettings = await this.loadFromServer(userId);
        if (serverSettings) {
          this.cache.set(userId, serverSettings);
          this.saveToLocalStorage(userId, serverSettings);
          return serverSettings;
        }
      } catch (serverError) {
        console.warn('⚠️ Could not load settings from server, using defaults');
      }

      // Используем настройки по умолчанию
      const settings = { ...defaultSettings };
      this.cache.set(userId, settings);
      this.saveToLocalStorage(userId, settings);

      return settings;
    } catch (error) {
      console.error('❌ Failed to load settings:', error);
      // В случае ошибки возвращаем настройки по умолчанию
      return { ...defaultSettings };
    }
  }

  async resetSettings(userId: string, section?: keyof UserSettings): Promise<void> {
    try {
      if (section) {
        // Сбрасываем только определенный раздел
        const currentSettings = await this.getSettings(userId);
        const defaultSection = defaultSettings[section];

        await this.saveSettings(userId, {
          [section]: defaultSection
        } as Partial<UserSettings>);
      } else {
        // Сбрасываем все настройки
        await this.saveSettings(userId, defaultSettings);
      }

      console.log(`✅ Settings reset for user ${userId}`);
    } catch (error) {
      console.error('❌ Failed to reset settings:', error);
      throw new Error('Failed to reset settings');
    }
  }

  async exportSettings(userId: string): Promise<string> {
    try {
      const settings = await this.getSettings(userId);
      return JSON.stringify(settings, null, 2);
    } catch (error) {
      console.error('❌ Failed to export settings:', error);
      throw new Error('Failed to export settings');
    }
  }

  async importSettings(userId: string, settingsJson: string): Promise<void> {
    try {
      const settings = JSON.parse(settingsJson) as UserSettings;

      // Валидация импортируемых настроек
      if (!this.validateSettings(settings)) {
        throw new Error('Invalid settings format');
      }

      await this.saveSettings(userId, settings);
      console.log(`✅ Settings imported for user ${userId}`);
    } catch (error) {
      console.error('❌ Failed to import settings:', error);
      throw new Error('Failed to import settings');
    }
  }

  // Вспомогательные методы
  private saveToLocalStorage(userId: string, settings: UserSettings): void {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(`russian_game_chat_settings_${userId}`, JSON.stringify(settings));
    } catch (error) {
      console.warn('⚠️ Could not save settings to localStorage:', error);
    }
  }

  private loadFromLocalStorage(userId: string): UserSettings | null {
    if (typeof window === 'undefined') return null;

    try {
      const item = localStorage.getItem(`russian_game_chat_settings_${userId}`);
      if (item) {
        const settings = JSON.parse(item) as UserSettings;
        return this.validateSettings(settings) ? settings : null;
      }
    } catch (error) {
      console.warn('⚠️ Could not load settings from localStorage:', error);
    }

    return null;
  }

  private async loadFromServer(userId: string): Promise<UserSettings | null> {
    try {
      // Здесь будет запрос к API
      // const response = await fetch(`/api/users/${userId}/settings`);
      // if (response.ok) {
      //   return await response.json();
      // }
      return null;
    } catch (error) {
      console.warn('⚠️ Server settings load failed:', error);
      return null;
    }
  }

  private async syncWithServer(userId: string, settings: UserSettings): Promise<void> {
    try {
      // Здесь будет синхронизация с сервером
      // await fetch(`/api/users/${userId}/settings`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(settings)
      // });
    } catch (error) {
      console.warn('⚠️ Settings sync failed:', error);
    }
  }

  private validateSettings(settings: any): settings is UserSettings {
    // Базовая валидация структуры
    return (
      settings &&
      typeof settings.theme === 'string' &&
      typeof settings.language === 'string' &&
      settings.notifications &&
      settings.privacy &&
      settings.voice &&
      settings.appearance
    );
  }

  private emitSettingsChanged(userId: string, settings: UserSettings): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('settings:changed', {
        detail: { userId, settings }
      }));
    }
  }

  // Методы для работы с конкретными разделами настроек
  async updateNotificationSettings(userId: string, notifications: Partial<UserSettings['notifications']>): Promise<void> {
    const currentSettings = await this.getSettings(userId);
    await this.saveSettings(userId, {
      notifications: {
        ...currentSettings.notifications,
        ...notifications
      }
    });
  }

  async updatePrivacySettings(userId: string, privacy: Partial<UserSettings['privacy']>): Promise<void> {
    const currentSettings = await this.getSettings(userId);
    await this.saveSettings(userId, {
      privacy: {
        ...currentSettings.privacy,
        ...privacy
      }
    });
  }

  async updateVoiceSettings(userId: string, voice: Partial<UserSettings['voice']>): Promise<void> {
    const currentSettings = await this.getSettings(userId);
    await this.saveSettings(userId, {
      voice: {
        ...currentSettings.voice,
        ...voice
      }
    });
  }

  // Очистка кэша
  clearCache(userId?: string): void {
    if (userId) {
      this.cache.delete(userId);
    } else {
      this.cache.clear();
    }
  }
}