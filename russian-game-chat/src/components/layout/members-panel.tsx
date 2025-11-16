'use client';

import { useState, useEffect } from 'react';

interface User {
  id: string;
  username: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  avatar?: string;
  isSpeaking?: boolean;
}

export function MembersPanel() {
  const [members, setMembers] = useState<User[]>([]);
  const [onlineCount, setOnlineCount] = useState(0);

  useEffect(() => {
    // Mock данные участников
    const mockMembers: User[] = [
      { id: '1', username: 'Alex', status: 'online', isSpeaking: true },
      { id: '2', username: 'Maria', status: 'online' },
      { id: '3', username: 'John', status: 'idle' },
      { id: '4', username: 'Sarah', status: 'dnd' },
      { id: '5', username: 'Mike', status: 'online' },
      { id: '6', username: 'Anna', status: 'offline' },
      { id: '7', username: 'David', status: 'online' },
    ];

    setMembers(mockMembers);
    setOnlineCount(mockMembers.filter(m => m.status === 'online').length);
  }, []);

  const getStatusColor = (status: User['status']) => {
    switch (status) {
      case 'online': return 'bg-green-500';
      case 'idle': return 'bg-yellow-500';
      case 'dnd': return 'bg-red-500';
      case 'offline': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: User['status']) => {
    switch (status) {
      case 'online': return 'В сети';
      case 'idle': return 'Не активен';
      case 'dnd': return 'Не беспокоить';
      case 'offline': return 'Не в сети';
      default: return 'Не в сети';
    }
  };

  return (
    <div className="w-60 bg-gray-800 flex flex-col">
      {/* Заголовок */}
      <div className="p-4 border-b border-gray-700">
        <h2 className="text-white font-semibold">Участники</h2>
        <p className="text-gray-400 text-sm">
          {onlineCount} в сети
        </p>
      </div>

      {/* Список участников */}
      <div className="flex-1 p-2 overflow-y-auto">
        <div className="space-y-2">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex items-center space-x-3 p-2 rounded hover:bg-gray-700 cursor-pointer transition-colors group"
            >
              {/* Аватар и статус */}
              <div className="relative">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                  {member.username.charAt(0)}
                </div>
                <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-gray-800 ${getStatusColor(member.status)}`}>
                  {member.isSpeaking && (
                    <div className="absolute inset-0 bg-green-500 rounded-full animate-ping"></div>
                  )}
                </div>
              </div>

              {/* Информация пользователя */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <span className={`text-sm font-medium truncate ${
                    member.isSpeaking ? 'text-green-400' : 'text-white'
                  }`}>
                    {member.username}
                  </span>
                  {member.isSpeaking && (
                    <span className="text-xs text-green-400 bg-green-500/20 px-1.5 py-0.5 rounded">
                      говорит
                    </span>
                  )}
                </div>
                <div className="text-gray-400 text-xs">
                  {getStatusText(member.status)}
                </div>
              </div>

              {/* Действия при наведении */}
              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                <button className="w-6 h-6 bg-gray-600 hover:bg-gray-500 rounded flex items-center justify-center text-gray-300 hover:text-white text-xs">
                  ✉
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Голосовой статус */}
      <div className="p-3 bg-gray-900 border-t border-gray-700">
        <div className="flex items-center space-x-3 p-3 bg-gray-800 rounded-lg">
          <div className="relative">
            <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center text-white">
              🎧
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-900"></div>
          </div>
          <div className="flex-1">
            <div className="text-white text-sm font-medium">
              Голосовой канал
            </div>
            <div className="text-green-400 text-xs">
              {onlineCount} участников
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}