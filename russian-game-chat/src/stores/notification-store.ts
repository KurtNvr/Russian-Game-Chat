import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Notification,
  NotificationType,
  NotificationData,
  NotificationSettings
} from '@/types/notifications';

// Импортируем сервисы с проверкой на существование
let electronNotificationService: any = null;
let audioManager: any = null;

// Динамические импорты для избежания ошибок
if (typeof window !== 'undefined') {
  try {
    electronNotificationService = require('@/lib/electron-notification-service').electronNotificationService;
  } catch (error) {
    console.warn('Electron notification service not available');
  }

  try {
    audioManager = require('@/lib/audio-manager').audioManager;
  } catch (error) {
    console.warn('Audio manager not available');
  }
}

export interface NotificationItem extends Notification {
  priority: 'low' | 'medium' | 'high';
  actions?: NotificationAction[];
}

export interface NotificationAction {
  label: string;
  action: () => void;
  type?: 'primary' | 'secondary' | 'destructive';
}

interface NotificationState {
  // Audio settings
  audioEnabled: boolean;
  hasUserInteraction: boolean;
  audioPermissionRequested: boolean;
  audioInitialized: boolean;

  // Electron integration
  electronAvailable: boolean;
  electronInitialized: boolean;

  // Notifications system
  notifications: NotificationItem[];
  settings: NotificationSettings;
  unreadCount: number;

  // Actions
  // Audio actions
  enableAudio: () => Promise<boolean>;
  disableAudio: () => void;
  initializeAudio: () => Promise<void>;
  requestAudioPermission: () => Promise<boolean>;
  playNotificationSound: (type: NotificationType) => void;
  safePlayNotificationSound: (type: NotificationType) => void;

  // Electron actions
  initializeElectron: () => Promise<void>;
  showNativeNotification: (notification: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => Promise<boolean>;

  // Notification actions
  initializeNotifications: () => void;
  updateSettings: (newSettings: Partial<NotificationSettings>) => void;
  addNotification: (notification: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
  getUnreadCount: () => number;
  updateUnreadCount: () => void;

  // Quick notification methods
  notifyPrivateMessage: (username: string, message: string, data?: NotificationData) => void;
  notifyFriendRequest: (username: string, data?: NotificationData) => void;
  notifyFriendRequestAccepted: (username: string, data?: NotificationData) => void;
  notifyVoiceCall: (username: string, data?: NotificationData) => void;
  notifyMention: (username: string, channel: string, data?: NotificationData) => void;
  notifyVoiceUserJoined: (username: string, data?: NotificationData) => void;
  notifyVoiceUserLeft: (username: string, data?: NotificationData) => void;

  // Utility actions
  checkAudioCompatibility: () => boolean;
  getUserAudioPreference: () => boolean;
  isDoNotDisturbActive: () => boolean;
  shouldShowNotification: (type: NotificationType) => boolean;
}

const defaultSettings: NotificationSettings = {
  enabled: true,
  soundEnabled: true,
  desktopEnabled: true,
  pushEnabled: false,
  doNotDisturb: {
    enabled: false,
    schedule: {
      start: '22:00',
      end: '08:00'
    },
    allowMentions: true,
    allowCalls: true,
    allowFriendRequests: true
  },
  types: {
    PRIVATE_MESSAGE: true,
    FRIEND_REQUEST: true,
    VOICE_CALL_INCOMING: true,
    MENTION: true,
    SERVER_INVITE: true,
    MESSAGE_REACTION: false,
    SYSTEM: true,
    VOICE_USER_JOINED: false,
    VOICE_USER_LEFT: false
  }
};

// Звуки для разных типов уведомлений
const notificationSounds: Record<NotificationType, { sound: string; volume: number }> = {
  PRIVATE_MESSAGE: { sound: 'message', volume: 0.2 },
  FRIEND_REQUEST: { sound: 'friend_request', volume: 0.25 },
  FRIEND_REQUEST_ACCEPTED: { sound: 'message', volume: 0.2 },
  FRIEND_REQUEST_REJECTED: { sound: 'error', volume: 0.2 },
  VOICE_CALL_INCOMING: { sound: 'call', volume: 0.3 },
  VOICE_CALL_ANSWERED: { sound: 'message', volume: 0.2 },
  VOICE_CALL_REJECTED: { sound: 'error', volume: 0.2 },
  VOICE_CALL_ENDED: { sound: 'leave', volume: 0.15 },
  MENTION: { sound: 'mention', volume: 0.25 },
  SERVER_INVITE: { sound: 'message', volume: 0.2 },
  MESSAGE_REACTION: { sound: 'message', volume: 0.15 },
  SYSTEM: { sound: 'message', volume: 0.15 },
  VOICE_USER_JOINED: { sound: 'join', volume: 0.1 },
  VOICE_USER_LEFT: { sound: 'leave', volume: 0.1 },
  VOICE_USER_MUTED: { sound: 'message', volume: 0.1 },
  VOICE_USER_UNMUTED: { sound: 'message', volume: 0.1 }
};

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      // Initial state
      audioEnabled: false,
      hasUserInteraction: false,
      audioPermissionRequested: false,
      audioInitialized: false,
      electronAvailable: false,
      electronInitialized: false,
      notifications: [],
      settings: defaultSettings,
      unreadCount: 0,

      // Audio actions
      enableAudio: async (): Promise<boolean> => {
        if (!audioManager) {
          console.warn('Audio manager not available');
          return false;
        }

        try {
          const success = await audioManager.initialize();
          set({
            audioEnabled: success,
            hasUserInteraction: true,
            audioPermissionRequested: true,
            audioInitialized: success
          });

          if (success) {
            console.log('✅ Audio enabled successfully');
          } else {
            console.warn('⚠️ Audio initialization failed');
          }

          return success;
        } catch (error) {
          console.error('❌ Failed to enable audio:', error);
          set({
            audioEnabled: false,
            audioInitialized: false
          });
          return false;
        }
      },

      disableAudio: () => {
        if (audioManager) {
          audioManager.suspend?.().catch(console.error);
        }
        set({
          audioEnabled: false,
          audioInitialized: false
        });
      },

      initializeAudio: async () => {
        const { audioPermissionRequested, enableAudio } = get();

        if (audioPermissionRequested) {
          try {
            await enableAudio();
          } catch (error) {
            console.warn('⚠️ Audio initialization failed:', error);
          }
        }
      },

      requestAudioPermission: async (): Promise<boolean> => {
        const { enableAudio } = get();
        return await enableAudio();
      },

      playNotificationSound: async (type: NotificationType) => {
        const { audioEnabled, settings, audioInitialized } = get();

        if (!audioEnabled || !settings.soundEnabled || !audioInitialized || !audioManager) {
          return;
        }

        try {
          const soundConfig = notificationSounds[type] || notificationSounds.SYSTEM;
          await audioManager.playSound(soundConfig.sound, soundConfig.volume);
          console.log('🔊 Played sound for:', type);
        } catch (error) {
          console.warn('⚠️ Could not play notification sound:', error);
        }
      },

      safePlayNotificationSound: (type: NotificationType) => {
        const { audioEnabled, settings, playNotificationSound, requestAudioPermission } = get();

        if (!settings.soundEnabled || !settings.types[type as keyof typeof settings.types]) {
          return;
        }

        if (!audioEnabled) {
          requestAudioPermission().then(success => {
            if (success) {
              playNotificationSound(type);
            }
          });
        } else {
          playNotificationSound(type);
        }
      },

      // Electron actions
      initializeElectron: async () => {
        if (!electronNotificationService) {
          set({
            electronAvailable: false,
            electronInitialized: true
          });
          return;
        }

        try {
          const success = await electronNotificationService.initialize();
          set({
            electronAvailable: success,
            electronInitialized: true
          });

          if (success) {
            console.log('✅ Electron notifications initialized successfully');
          }
        } catch (error) {
          console.error('❌ Failed to initialize Electron notifications:', error);
          set({
            electronAvailable: false,
            electronInitialized: true
          });
        }
      },

      showNativeNotification: async (notification: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
        const { electronAvailable, settings } = get();

        if (!electronAvailable || !settings.desktopEnabled || !electronNotificationService) {
          return false;
        }

        try {
          return await electronNotificationService.showNotification({
            title: notification.title,
            body: notification.message,
            icon: '/favicon.ico'
          });
        } catch (error) {
          console.error('❌ Failed to show native notification:', error);
          return false;
        }
      },

      initializeNotifications: () => {
        const { initializeElectron } = get();

        // Request browser notification permission
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission().then(permission => {
            console.log('🔔 Browser notification permission:', permission);
          });
        }

        // Initialize audio system
        get().initializeAudio();

        // Initialize Electron notifications
        initializeElectron();

        console.log('🔔 Notification system initialized');
      },

      updateSettings: (newSettings) => {
        set((state) => ({
          settings: { ...state.settings, ...newSettings }
        }));

        // Update unread count when settings change
        get().updateUnreadCount();

        // Stop audio if sound disabled
        if (newSettings.soundEnabled === false && audioManager) {
          audioManager.suspend?.().catch(console.error);
        }
      },

      // Notification actions
      addNotification: (notification) => {
        const { settings, shouldShowNotification, showNativeNotification, electronAvailable } = get();

        if (!shouldShowNotification(notification.type)) {
          return;
        }

        const newNotification: NotificationItem = {
          ...notification,
          id: `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          timestamp: new Date(),
          read: false
        };

        set((state) => ({
          notifications: [newNotification, ...state.notifications].slice(0, 100),
          unreadCount: state.unreadCount + 1
        }));

        const { safePlayNotificationSound } = get();

        // Play sound if enabled
        if (settings.soundEnabled && settings.types[notification.type as keyof typeof settings.types]) {
          safePlayNotificationSound(notification.type);
        }

        // Show native Electron notification if available
        if (electronAvailable && settings.desktopEnabled) {
          showNativeNotification(newNotification);
        }
        // Fallback to browser notifications
        else if (settings.desktopEnabled && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(newNotification.title, {
              body: newNotification.message,
              icon: '/favicon.ico',
              tag: notification.type,
              silent: true
            });
          } catch (error) {
            console.warn('Could not show browser notification:', error);
          }
        }

        // Update badge count
        if (electronAvailable && electronNotificationService) {
          electronNotificationService.setBadgeCount?.(get().unreadCount);
        }
      },

      markAsRead: (id: string) => {
        set((state) => {
          const updatedNotifications = state.notifications.map(notif =>
            notif.id === id ? { ...notif, read: true } : notif
          );

          const newUnreadCount = updatedNotifications.filter(notif => !notif.read).length;

          return {
            notifications: updatedNotifications,
            unreadCount: newUnreadCount
          };
        });

        // Update Electron badge
        const { electronAvailable } = get();
        if (electronAvailable && electronNotificationService) {
          electronNotificationService.setBadgeCount?.(get().unreadCount);
        }
      },

      markAllAsRead: () => {
        set((state) => ({
          notifications: state.notifications.map(notif => ({ ...notif, read: true })),
          unreadCount: 0
        }));

        // Update Electron badge
        const { electronAvailable } = get();
        if (electronAvailable && electronNotificationService) {
          electronNotificationService.setBadgeCount?.(0);
        }
      },

      removeNotification: (id: string) => {
        set((state) => {
          const notificationToRemove = state.notifications.find(notif => notif.id === id);
          const wasUnread = notificationToRemove && !notificationToRemove.read;

          const updatedNotifications = state.notifications.filter(notif => notif.id !== id);
          const newUnreadCount = wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount;

          return {
            notifications: updatedNotifications,
            unreadCount: newUnreadCount
          };
        });

        // Update Electron badge
        const { electronAvailable } = get();
        if (electronAvailable && electronNotificationService) {
          electronNotificationService.setBadgeCount?.(get().unreadCount);
        }
      },

      clearAll: () => {
        set({
          notifications: [],
          unreadCount: 0
        });

        // Update Electron badge
        const { electronAvailable } = get();
        if (electronAvailable && electronNotificationService) {
          electronNotificationService.setBadgeCount?.(0);
        }
      },

      getUnreadCount: () => {
        return get().unreadCount;
      },

      updateUnreadCount: () => {
        const unreadCount = get().notifications.filter(notif => !notif.read).length;
        set({ unreadCount });

        // Update Electron badge
        const { electronAvailable } = get();
        if (electronAvailable && electronNotificationService) {
          electronNotificationService.setBadgeCount?.(unreadCount);
        }
      },

      // Quick notification methods
      notifyPrivateMessage: (username: string, message: string, data?: NotificationData) => {
        get().addNotification({
          type: 'PRIVATE_MESSAGE',
          title: `Новое сообщение от ${username}`,
          message: message.length > 100 ? message.substring(0, 100) + '...' : message,
          data,
          priority: 'high'
        });
      },

      notifyFriendRequest: (username: string, data?: NotificationData) => {
        get().addNotification({
          type: 'FRIEND_REQUEST',
          title: 'Новый запрос в друзья',
          message: `${username} хочет добавить вас в друзья`,
          data,
          priority: 'medium',
          actions: [
            {
              label: 'Принять',
              action: () => console.log('Accept friend request', data?.friendRequestId),
              type: 'primary'
            },
            {
              label: 'Отклонить',
              action: () => console.log('Reject friend request', data?.friendRequestId),
              type: 'secondary'
            }
          ]
        });
      },

      notifyFriendRequestAccepted: (username: string, data?: NotificationData) => {
        get().addNotification({
          type: 'FRIEND_REQUEST_ACCEPTED',
          title: 'Запрос в друзья принят',
          message: `${username} принял ваш запрос в друзья`,
          data,
          priority: 'low'
        });
      },

      notifyVoiceCall: (username: string, data?: NotificationData) => {
        get().addNotification({
          type: 'VOICE_CALL_INCOMING',
          title: 'Входящий звонок',
          message: `${username} звонит вам`,
          data,
          priority: 'high',
          actions: [
            {
              label: 'Ответить',
              action: () => console.log('Answer call', data?.callId),
              type: 'primary'
            },
            {
              label: 'Отклонить',
              action: () => console.log('Reject call', data?.callId),
              type: 'secondary'
            }
          ]
        });
      },

      notifyMention: (username: string, channel: string, data?: NotificationData) => {
        get().addNotification({
          type: 'MENTION',
          title: 'Вас упомянули',
          message: `${username} упомянул вас в #${channel}`,
          data,
          priority: 'high'
        });
      },

      notifyVoiceUserJoined: (username: string, data?: NotificationData) => {
        get().addNotification({
          type: 'VOICE_USER_JOINED',
          title: 'Пользователь присоединился',
          message: `${username} зашел в голосовой канал`,
          data,
          priority: 'low'
        });
      },

      notifyVoiceUserLeft: (username: string, data?: NotificationData) => {
        get().addNotification({
          type: 'VOICE_USER_LEFT',
          title: 'Пользователь вышел',
          message: `${username} покинул голосовой канал`,
          data,
          priority: 'low'
        });
      },

      // Utility functions
      checkAudioCompatibility: (): boolean => {
        return audioManager ? audioManager.isReady?.() || false : false;
      },

      getUserAudioPreference: (): boolean => {
        return get().audioEnabled && get().settings.soundEnabled;
      },

      isDoNotDisturbActive: (): boolean => {
        const { settings } = get();
        if (!settings.doNotDisturb.enabled) {
          return false;
        }

        const now = new Date();
        const currentTime = now.getHours() * 60 + now.getMinutes();

        const [startHour, startMinute] = settings.doNotDisturb.schedule.start.split(':').map(Number);
        const [endHour, endMinute] = settings.doNotDisturb.schedule.end.split(':').map(Number);

        const startTime = startHour * 60 + startMinute;
        const endTime = endHour * 60 + endMinute;

        if (startTime < endTime) {
          return currentTime >= startTime && currentTime < endTime;
        } else {
          return currentTime >= startTime || currentTime < endTime;
        }
      },

      shouldShowNotification: (type: NotificationType): boolean => {
        const { settings, isDoNotDisturbActive } = get();

        if (!settings.enabled || !settings.types[type as keyof typeof settings.types]) {
          return false;
        }

        const isDND = isDoNotDisturbActive();
        if (!isDND) {
          return true;
        }

        // Check DND exceptions
        const { doNotDisturb } = settings;
        if (type === 'VOICE_CALL_INCOMING' && doNotDisturb.allowCalls) {
          return true;
        }
        if (type === 'MENTION' && doNotDisturb.allowMentions) {
          return true;
        }
        if (type === 'FRIEND_REQUEST' && doNotDisturb.allowFriendRequests) {
          return true;
        }

        return false;
      }
    }),
    {
      name: 'notification-storage',
      partialize: (state) => ({
        audioEnabled: state.audioEnabled,
        settings: state.settings,
        notifications: state.notifications.slice(0, 50),
        audioPermissionRequested: state.audioPermissionRequested
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          console.log('🔄 Rehydrating notification store');
          // Recalculate unread count after rehydration
          setTimeout(() => {
            state?.updateUnreadCount?.();
            state?.initializeAudio?.();
          }, 1000);
        }
      }
    }
  )
);

// Хук для удобного использования
export const useNotification = () => {
  const store = useNotificationStore();

  return {
    // Основные методы
    addNotification: store.addNotification,
    markAsRead: store.markAsRead,
    markAllAsRead: store.markAllAsRead,
    removeNotification: store.removeNotification,
    clearAll: store.clearAll,
    playSound: store.safePlayNotificationSound,
    requestAudioPermission: store.requestAudioPermission,

    // Быстрые методы
    notifyPrivateMessage: store.notifyPrivateMessage,
    notifyFriendRequest: store.notifyFriendRequest,
    notifyFriendRequestAccepted: store.notifyFriendRequestAccepted,
    notifyVoiceCall: store.notifyVoiceCall,
    notifyMention: store.notifyMention,
    notifyVoiceUserJoined: store.notifyVoiceUserJoined,
    notifyVoiceUserLeft: store.notifyVoiceUserLeft,

    // Статусы
    notifications: store.notifications,
    unreadCount: store.unreadCount,
    settings: store.settings,
    isAudioEnabled: store.audioEnabled,
    isSoundEnabled: store.settings.soundEnabled,
    isElectronAvailable: store.electronAvailable,

    // Утилиты
    updateSettings: store.updateSettings,
    initializeNotifications: store.initializeNotifications,
    isDoNotDisturbActive: store.isDoNotDisturbActive
  };
};