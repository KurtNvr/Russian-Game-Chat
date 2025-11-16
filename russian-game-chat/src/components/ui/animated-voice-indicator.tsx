'use client';

import { useState, useEffect } from 'react';

interface VoiceIndicatorProps {
  isSpeaking: boolean;
  volume: number;
  size?: 'sm' | 'md' | 'lg';
}

export function VoiceIndicator({ isSpeaking, volume, size = 'md' }: VoiceIndicatorProps) {
  const [levels, setLevels] = useState([0, 0, 0, 0]);

  useEffect(() => {
    if (isSpeaking) {
      const interval = setInterval(() => {
        const newLevels = levels.map(() => Math.random() * volume);
        setLevels(newLevels);
      }, 100);

      return () => clearInterval(interval);
    } else {
      setLevels([0, 0, 0, 0]);
    }
  }, [isSpeaking, volume, levels]);

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  };

  const barWidth = {
    sm: '1px',
    md: '2px',
    lg: '3px'
  };

  return (
    <div className={`flex items-end space-x-0.5 ${sizeClasses[size]} transition-opacity duration-300`}>
      {levels.map((level, index) => (
        <div
          key={index}
          className={`bg-green-500 rounded-sm transition-all duration-150 ease-out ${
            isSpeaking ? 'animate-voice-bounce' : ''
          }`}
          style={{
            width: barWidth[size],
            height: `${Math.max(20, level * 100)}%`,
            opacity: isSpeaking ? 1 : 0.3
          }}
        />
      ))}
    </div>
  );
}