'use client';

import { useState } from 'react';
import { useNotification } from '@/stores/notification-store';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MoreVertical, Check, X, Bell, BellOff, Settings } from '@/components/ui/icons';

interface NotificationPanelProps {
  onClose: () => void;
}

// Локальные иконки для панели уведомлений
const CheckIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

const XIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const BellIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM10.24 8.56a5.97 5.97 0 01-3.78-3.78m9.58 9.58a5.97 5.97 0 003.78-3.78M8.56 10.24a5.97 5.97 0 013.78-3.78m0 9.58a5.97 5.97 0 01-3.78 3.78" />
  </svg>
);

const BellOffIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM10.24 8.56a5.97 5.97 0 01-3.78-3.78m0 0a5.97 5.97 0 013.78-3.78m0 0a5.97 5.97 0 013.78 3.78m-7.56 0a5.97 5.97 0 003.78 3.78m0 0a5.97 5.97 0 01-3.78 3.78m0 0a5.97 5.97 0 01-3.78-3.78" />
  </svg>
);

const SettingsIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

export function NotificationPanel({ onClose }: NotificationPanelProps) {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAll,
    settings,
    updateSettings
  } = useNotification();

  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');

  const filteredNotifications = activeTab === 'unread'
    ? notifications.filter(notif => !notif.read)
    : notifications;

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    if (diff < 60000) return 'только что';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} мин назад`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} ч назад`;

    return date.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'PRIVATE_MESSAGE':
        return '💬';
      case 'FRIEND_REQUEST':
      case 'FRIEND_REQUEST_ACCEPTED':
        return '👤';
      case 'VOICE_CALL_INCOMING':
        return '📞';
      case 'MENTION':
        return '📍';
      case 'SERVER_INVITE':
        return '🎯';
      case 'MESSAGE_REACTION':
        return '👍';
      case 'VOICE_USER_JOINED':
      case 'VOICE_USER_LEFT':
        return '🎤';
      default:
        return '🔔';
    }
  };

  const handleNotificationAction = (action: () => void, notificationId: string) => {
    action();
    markAsRead(notificationId);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="relative w-96 h-full bg-gray-800 border-l border-gray-700 shadow-xl flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Уведомления</h2>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => updateSettings({ desktopEnabled: !settings.desktopEnabled })}
                className="text-gray-400 hover:text-white"
              >
                {settings.desktopEnabled ? <BellIcon /> : <BellOffIcon />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={markAllAsRead}
                disabled={unreadCount === 0}
                className="text-gray-400 hover:text-white"
              >
                <CheckIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="text-gray-400 hover:text-white"
              >
                <XIcon />
              </Button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex space-x-2">
            <Button
              variant={activeTab === 'all' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('all')}
              className={activeTab === 'all' ? 'bg-gray-700' : ''}
            >
              Все
            </Button>
            <Button
              variant={activeTab === 'unread' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('unread')}
              className={activeTab === 'unread' ? 'bg-gray-700' : ''}
            >
              Непрочитанные {unreadCount > 0 && `(${unreadCount})`}
            </Button>
          </div>
        </div>

        {/* Notifications List */}
        <ScrollArea className="flex-1">
          <div className="p-2">
            {filteredNotifications.length === 0 ? (
              <div className="text-center text-gray-400 py-8">
                <BellIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Нет уведомлений</p>
                <p className="text-sm mt-1">
                  {activeTab === 'unread' ? 'Все уведомления прочитаны' : 'Здесь появятся ваши уведомления'}
                </p>
              </div>
            ) : (
              filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 rounded-lg mb-2 transition-colors ${
                    notification.read
                      ? 'bg-gray-700'
                      : 'bg-gray-650 border-l-2 border-blue-500'
                  } hover:bg-gray-600`}
                >
                  <div className="flex items-start space-x-3">
                    <div className="text-lg">
                      {getNotificationIcon(notification.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <h3 className="font-semibold text-white text-sm">
                          {notification.title}
                        </h3>
                        <div className="flex items-center space-x-1">
                          <span className="text-xs text-gray-400">
                            {formatTime(notification.timestamp)}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeNotification(notification.id)}
                            className="w-4 h-4 text-gray-400 hover:text-white"
                          >
                            <XIcon className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                      <p className="text-gray-300 text-sm mt-1">
                        {notification.message}
                      </p>

                      {/* Actions */}
                      {notification.actions && notification.actions.length > 0 && (
                        <div className="flex space-x-2 mt-2">
                          {notification.actions.map((action, index) => (
                            <Button
                              key={index}
                              size="sm"
                              variant={action.type === 'primary' ? 'default' : 'outline'}
                              onClick={() => handleNotificationAction(action.action, notification.id)}
                              className={`text-xs h-6 ${
                                action.type === 'destructive'
                                  ? 'text-red-400 border-red-400 hover:bg-red-400 hover:text-white'
                                  : ''
                              }`}
                            >
                              {action.label}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-400">
              {notifications.length} уведомлений
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={clearAll}
              disabled={notifications.length === 0}
              className="text-gray-400 hover:text-white"
            >
              Очистить все
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}