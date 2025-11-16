// src/components/dashboard/FriendsPanel.tsx
'use client';

interface Friend {
  id: string;
  username: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  avatar?: string;
}

interface FriendsPanelProps {
  friends: Friend[];
  pendingRequests: number;
}

export function FriendsPanel({ friends, pendingRequests }: FriendsPanelProps) {
  const onlineFriends = friends.filter(f => f.status === 'online');
  const idleFriends = friends.filter(f => f.status === 'idle');
  const dndFriends = friends.filter(f => f.status === 'dnd');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-green-500';
      case 'idle': return 'bg-yellow-500';
      case 'dnd': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'online': return 'В сети';
      case 'idle': return 'Не активен';
      case 'dnd': return 'Не беспокоить';
      default: return 'Не в сети';
    }
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300">
      <h2 className="text-xl font-bold text-white mb-4 flex items-center">
        <span className="w-3 h-3 bg-purple-500 rounded-full mr-3"></span>
        Друзья ({friends.length})
        {pendingRequests > 0 && (
          <span className="ml-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
            {pendingRequests}
          </span>
        )}
      </h2>

      {/* Онлайн друзья */}
      {onlineFriends.length > 0 && (
        <div className="mb-4">
          <div className="text-green-400 text-sm font-medium mb-2 flex items-center">
            <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
            В сети ({onlineFriends.length})
          </div>
          <div className="space-y-2">
            {onlineFriends.slice(0, 4).map(friend => (
              <div key={friend.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-700/50 transition-colors group">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                      {friend.avatar || friend.username[0].toUpperCase()}
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-800"></div>
                  </div>
                  <div>
                    <div className="text-white text-sm font-medium">{friend.username}</div>
                    <div className="text-gray-400 text-xs">{getStatusText(friend.status)}</div>
                  </div>
                </div>
                <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="w-6 h-6 bg-gray-600 hover:bg-gray-500 rounded text-xs transition-colors flex items-center justify-center">
                    💬
                  </button>
                  <button className="w-6 h-6 bg-gray-600 hover:bg-blue-500 rounded text-xs transition-colors flex items-center justify-center">
                    📞
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Другие статусы */}
      <div className="space-y-3">
        {idleFriends.length > 0 && (
          <div>
            <div className="text-yellow-400 text-sm font-medium mb-2 flex items-center">
              <span className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></span>
              Не активны ({idleFriends.length})
            </div>
            <div className="space-y-1">
              {idleFriends.slice(0, 2).map(friend => (
                <div key={friend.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-700/50 transition-colors">
                  <div className="w-6 h-6 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {friend.avatar || friend.username[0].toUpperCase()}
                  </div>
                  <span className="text-white text-sm">{friend.username}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {dndFriends.length > 0 && (
          <div>
            <div className="text-red-400 text-sm font-medium mb-2 flex items-center">
              <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
              Не беспокоить ({dndFriends.length})
            </div>
            <div className="space-y-1">
              {dndFriends.slice(0, 2).map(friend => (
                <div key={friend.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-700/50 transition-colors">
                  <div className="w-6 h-6 bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {friend.avatar || friend.username[0].toUpperCase()}
                  </div>
                  <span className="text-white text-sm">{friend.username}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}