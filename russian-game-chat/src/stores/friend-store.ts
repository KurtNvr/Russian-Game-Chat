import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Friend {
  id: string;
  username: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  avatar?: string;
  lastSeen?: Date;
}

interface FriendRequest {
  id: string;
  fromUserId: string;
  fromUsername: string;
  createdAt: Date;
}

interface FriendState {
  friends: Friend[];
  pendingRequests: FriendRequest[];
  isLoading: boolean;

  // Actions
  addFriend: (friend: Omit<Friend, 'id'>) => void;
  removeFriend: (friendId: string) => void;
  updateFriendStatus: (friendId: string, status: Friend['status']) => void;
  addPendingRequest: (request: Omit<FriendRequest, 'id' | 'createdAt'>) => void;
  removePendingRequest: (requestId: string) => void;
  acceptFriendRequest: (requestId: string) => void;
  declineFriendRequest: (requestId: string) => void;
  setLoading: (loading: boolean) => void;
}

export const useFriendStore = create<FriendState>()(
  persist(
    (set, get) => ({
      // Initial state with mock data
      friends: [
        {
          id: 'friend-1',
          username: 'Alex',
          status: 'online',
          avatar: 'A'
        },
        {
          id: 'friend-2',
          username: 'Maria',
          status: 'online',
          avatar: 'M'
        },
        {
          id: 'friend-3',
          username: 'John',
          status: 'idle',
          avatar: 'J'
        },
        {
          id: 'friend-4',
          username: 'Sarah',
          status: 'dnd',
          avatar: 'S'
        },
        {
          id: 'friend-5',
          username: 'Mike',
          status: 'offline',
          avatar: 'M'
        }
      ],
      pendingRequests: [
        {
          id: 'request-1',
          fromUserId: 'user-123',
          fromUsername: 'NewUser',
          createdAt: new Date()
        }
      ],
      isLoading: false,

      // Actions
      addFriend: (friendData) => {
        const newFriend: Friend = {
          id: 'friend-' + Date.now(),
          ...friendData
        };

        set((state) => ({
          friends: [...state.friends, newFriend]
        }));
      },

      removeFriend: (friendId) => {
        set((state) => ({
          friends: state.friends.filter(friend => friend.id !== friendId)
        }));
      },

      updateFriendStatus: (friendId, status) => {
        set((state) => ({
          friends: state.friends.map(friend =>
            friend.id === friendId ? { ...friend, status } : friend
          )
        }));
      },

      addPendingRequest: (requestData) => {
        const newRequest: FriendRequest = {
          id: 'request-' + Date.now(),
          ...requestData,
          createdAt: new Date()
        };

        set((state) => ({
          pendingRequests: [...state.pendingRequests, newRequest]
        }));
      },

      removePendingRequest: (requestId) => {
        set((state) => ({
          pendingRequests: state.pendingRequests.filter(request => request.id !== requestId)
        }));
      },

      acceptFriendRequest: (requestId) => {
        const state = get();
        const request = state.pendingRequests.find(req => req.id === requestId);

        if (request) {
          // Добавляем в друзья
          get().addFriend({
            username: request.fromUsername,
            status: 'online',
            avatar: request.fromUsername[0]
          });

          // Удаляем запрос
          get().removePendingRequest(requestId);
        }
      },

      declineFriendRequest: (requestId) => {
        set((state) => ({
          pendingRequests: state.pendingRequests.filter(request => request.id !== requestId)
        }));
      },

      setLoading: (loading) => {
        set({ isLoading: loading });
      }
    }),
    {
      name: 'friend-storage',
      partialize: (state) => ({
        friends: state.friends,
        pendingRequests: state.pendingRequests
      })
    }
  )
);