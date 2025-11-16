import React from 'react';
import { ConnectionStats } from '@/lib/webrtc/ConnectionDiagnostics';

interface ConnectionQualityIndicatorProps {
  stats: ConnectionStats;
  className?: string;
}

export const ConnectionQualityIndicator: React.FC<ConnectionQualityIndicatorProps> = ({
  stats,
  className = ''
}) => {
  const getQualityColor = (quality: ConnectionStats['quality']) => {
    switch (quality) {
      case 'excellent': return 'bg-green-500';
      case 'good': return 'bg-yellow-500';
      case 'poor': return 'bg-orange-500';
      case 'failed': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getQualityText = (quality: ConnectionStats['quality']) => {
    switch (quality) {
      case 'excellent': return 'Отличное';
      case 'good': return 'Хорошее';
      case 'poor': return 'Плохое';
      case 'failed': return 'Нет соединения';
      default: return 'Неизвестно';
    }
  };

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div className="flex items-center space-x-1">
        <div className={`w-3 h-3 rounded-full ${getQualityColor(stats.quality)}`} />
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {getQualityText(stats.quality)}
        </span>
      </div>

      {stats.quality !== 'failed' && (
        <div className="flex space-x-2 text-xs text-gray-500">
          <span>Ping: {stats.rtt}ms</span>
          <span>Потери: {((stats.packetsLost / Math.max(stats.packetsSent, 1)) * 100).toFixed(1)}%</span>
        </div>
      )}
    </div>
  );
};