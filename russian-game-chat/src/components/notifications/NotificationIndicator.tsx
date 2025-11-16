'use client';

import { useState } from 'react';
import { useNotification } from '@/stores/notification-store';
import { Button } from '@/components/ui/button';
import { NotificationPanel } from './NotificationPanel';
import { Bell } from '@/components/ui/icons';

export function NotificationIndicator() {
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const { unreadCount } = useNotification();

  return (
    <>
      <div className="relative">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsPanelOpen(true)}
          className="relative text-gray-400 hover:text-white transition-colors"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </div>

      {isPanelOpen && (
        <NotificationPanel onClose={() => setIsPanelOpen(false)} />
      )}
    </>
  );
}