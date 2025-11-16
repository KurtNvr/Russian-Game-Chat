// src/components/dashboard/ServerStats.tsx
'use client';

interface ServerStatsProps {
  stats: {
    onlineUsers: number;
    activeChannels: number;
    voiceConnections: number;
    totalMessages: number;
    serverUptime: string;
  };
}

export function ServerStats({ stats }: ServerStatsProps) {
  const statItems = [
    { label: 'Онлайн', value: stats.onlineUsers, color: 'text-green-400', icon: '🟢', change: '+3' },
    { label: 'Каналы', value: stats.activeChannels, color: 'text-blue-400', icon: '🔊', change: null },
    { label: 'Голосовые', value: stats.voiceConnections, color: 'text-purple-400', icon: '🎤', change: '+1' },
    { label: 'Аптайм', value: stats.serverUptime, color: 'text-emerald-400', icon: '⚡', change: null }
  ];

  return (
    <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300">
      <h2 className="text-xl font-bold text-white mb-4 flex items-center">
        <span className="w-3 h-3 bg-green-500 rounded-full mr-3 animate-pulse"></span>
        Статистика сервера
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statItems.map((stat, index) => (
          <div key={index} className="text-center p-4 bg-gray-700/30 rounded-xl hover:bg-gray-700/50 transition-colors group">
            <div className="text-2xl font-bold text-white mb-1 flex items-center justify-center space-x-2">
              <span>{stat.value}</span>
              {stat.change && (
                <span className="text-xs bg-green-500 text-white px-1 rounded">{stat.change}</span>
              )}
            </div>
            <div className="text-gray-400 text-sm flex items-center justify-center space-x-1">
              <span>{stat.icon}</span>
              <span>{stat.label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}