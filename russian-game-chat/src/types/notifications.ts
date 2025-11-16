export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: NotificationData;
  timestamp: Date;
  read: boolean;
  duration?: number;
}

export type NotificationType =
  | 'PRIVATE_MESSAGE'
  | 'FRIEND_REQUEST'
  | 'FRIEND_REQUEST_ACCEPTED'
  | 'FRIEND_REQUEST_REJECTED'
  | 'VOICE_CALL_INCOMING'
  | 'VOICE_CALL_ANSWERED'
  | 'VOICE_CALL_REJECTED'
  | 'VOICE_CALL_ENDED'
  | 'MENTION'
  | 'SERVER_INVITE'
  | 'MESSAGE_REACTION'
  | 'SYSTEM'
  | 'VOICE_USER_JOINED'
  | 'VOICE_USER_LEFT'
  | 'VOICE_USER_MUTED'
  | 'VOICE_USER_UNMUTED';

export interface NotificationData {
  // Общие поля
  userId?: string;
  username?: string;
  avatar?: string;

  // Для сообщений
  messageId?: string;
  channelId?: string;
  serverId?: string;

  // Для звонков
  callId?: string;
  roomId?: string;

  // Для друзей
  friendRequestId?: string;

  // Для инвайтов
  inviteCode?: string;
  serverName?: string;

  // Дополнительные поля
  [key: string]: any;
}

export interface NotificationSettings {
  enabled: boolean;
  soundEnabled: boolean;
  desktopEnabled: boolean;
  pushEnabled: boolean;
  doNotDisturb: {
    enabled: boolean;
    schedule: {
      start: string; // "22:00"
      end: string;   // "08:00"
    };
    allowMentions: boolean;
    allowCalls: boolean;
    allowFriendRequests: boolean;
  };
  // Настройки для разных типов уведомлений
  types: {
    PRIVATE_MESSAGE: boolean;
    FRIEND_REQUEST: boolean;
    VOICE_CALL_INCOMING: boolean;
    MENTION: boolean;
    SERVER_INVITE: boolean;
    MESSAGE_REACTION: boolean;
    SYSTEM: boolean;
    VOICE_USER_JOINED: boolean;
    VOICE_USER_LEFT: boolean;
  };
}

// Экспортируем все типы для использования в других файлах
export type {
  Notification,
  NotificationType,
  NotificationData,
  NotificationSettings
};