'use client';

import { useState, useEffect } from 'react';

interface TypingIndicatorProps {
  users: string[];
}

export function TypingIndicator({ users }: TypingIndicatorProps) {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 500);

    return () => clearInterval(interval);
  }, []);

  if (users.length === 0) return null;

  return (
    <div className="flex items-center space-x-3 text-gray-400 text-sm">
      <div className="typing-dots flex space-x-1">
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
      </div>
      <span className="font-medium">
        {users.length === 1
          ? `${users[0]} печатает`
          : `${users.slice(0, 2).join(', ')}${users.length > 2 ? ` и еще ${users.length - 2}` : ''} печатают`
        }
        {dots}
      </span>
    </div>
  );
}