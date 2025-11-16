'use client';

import React from 'react';
import { Button } from '@/components/ui/button';

interface CallNotificationActionsProps {
  onAccept: () => void;
  onDecline: () => void;
}

export function CallNotificationActions({ onAccept, onDecline }: CallNotificationActionsProps) {
  return (
    <div className="flex space-x-2">
      <Button
        onClick={onAccept}
        size="sm"
        variant="default"
        className="bg-green-600 hover:bg-green-700"
      >
        Принять
      </Button>
      <Button
        onClick={onDecline}
        size="sm"
        variant="destructive"
      >
        Отклонить
      </Button>
    </div>
  );
}