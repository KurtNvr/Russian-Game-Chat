import { create } from 'zustand'
import { Friend, FriendRequest, UserStatus, Friendship } from '@/types/friends'
import { User } from '@/types/auth'
import { errorHandler } from '@/lib/error-handler'
import { apiClient } from '@/lib/api-client'

interface FriendsState {
  // Данные
  friends: Friend[]
  friendships: Friendship[]
  friendRequests: FriendRequest[]
  onlineUsers: UserStatus[]

  // Состояние
  isLoading: boolean

  // Действия
  loadFriends: () => Promise<void>
  loadFriendRequests: () => Promise<void>
  sendFriendRequest: (emailOrUsername: string) => Promise<void>
  acceptFriendRequest: (requestId: string) => Promise<void>
  declineFriendRequest: (requestId: string) => Promise<void>
  removeFriend: (friendId: string) => Promise<void>
  cancelFriendRequest: (requestId: string) => Promise<void>
  searchUsers: (query: string) => Promise<User[]>

  // WebSocket действия
  addFriendRequest: (request: FriendRequest) => void
  removeFriendRequest: (requestId: string) => void
  addFriend: (friend: Friend) => void
  addFriendship: (friendship: Friendship) => void
  removeFriendWebSocket: (friendId: string) => void
  removeFriendship: (friendId: string) => void
  updateUserStatus: (status: UserStatus) => void
}

export const useFriendsStore = create<FriendsState>((set, get) => ({
  friends: [],
  friendships: [],
  friendRequests: [],
  onlineUsers: [],
  isLoading: false,

  loadFriends: async () => {
    set({ isLoading: true })
    try {
      const friends = await apiClient.getFriends()
      // Преобразуем в формат Friendship
      const friendships: Friendship[] = friends.map((friend: any) => ({
        user: friend.user,
        friendshipDate: friend.friendshipDate,
        online: friend.online || false
      }))

      set({ friendships, isLoading: false })
    } catch (error) {
      errorHandler.handleError(error, 'Load friends')
      set({ isLoading: false })
    }
  },

  loadFriendRequests: async () => {
    try {
      const friendRequests = await apiClient.getFriendRequests()
      set({ friendRequests })
    } catch (error) {
      errorHandler.handleError(error, 'Load friend requests')
    }
  },

  sendFriendRequest: async (emailOrUsername: string) => {
    try {
      // Используем API клиент для отправки запроса
      const response = await apiClient.sendFriendRequest(emailOrUsername)

      // Обновляем список запросов
      get().loadFriendRequests()

      return response
    } catch (error) {
      errorHandler.handleError(error, 'Send friend request')
      throw error
    }
  },

  acceptFriendRequest: async (requestId: string) => {
    try {
      await apiClient.acceptFriendRequest(requestId)

      // Обновляем списки
      await Promise.all([
        get().loadFriends(),
        get().loadFriendRequests(),
      ])
    } catch (error) {
      errorHandler.handleError(error, 'Accept friend request')
      throw error
    }
  },

  declineFriendRequest: async (requestId: string) => {
    try {
      await apiClient.declineFriendRequest(requestId)

      // Обновляем список запросов
      get().loadFriendRequests()
    } catch (error) {
      errorHandler.handleError(error, 'Decline friend request')
      throw error
    }
  },

  removeFriend: async (friendId: string) => {
    try {
      await apiClient.removeFriend(friendId)

      // Обновляем список друзей
      get().loadFriends()
    } catch (error) {
      errorHandler.handleError(error, 'Remove friend')
      throw error
    }
  },

  cancelFriendRequest: async (requestId: string) => {
    try {
      // Нужно добавить метод в API клиент
      await apiClient.cancelFriendRequest(requestId)

      // Обновляем список запросов
      get().loadFriendRequests()
    } catch (error) {
      errorHandler.handleError(error, 'Cancel friend request')
      throw error
    }
  },

  searchUsers: async (query: string): Promise<User[]> => {
    try {
      // Нужно добавить метод в API клиент
      const users = await apiClient.searchUsers(query)
      return users
    } catch (error) {
      errorHandler.handleError(error, 'Search users')
      return []
    }
  },

  // WebSocket actions
  addFriendRequest: (request: FriendRequest) => {
    set((state) => ({
      friendRequests: [...state.friendRequests, request],
    }))
  },

  removeFriendRequest: (requestId: string) => {
    set((state) => ({
      friendRequests: state.friendRequests.filter(req => req.id !== requestId),
    }))
  },

  addFriend: (friend: Friend) => {
    set((state) => ({
      friends: [...state.friends, friend],
    }))
  },

  addFriendship: (friendship: Friendship) => {
    set((state) => ({
      friendships: [...state.friendships, friendship],
    }))
  },

  removeFriendWebSocket: (friendId: string) => {
    set((state) => ({
      friends: state.friends.filter(f => f.id !== friendId),
    }))
  },

  removeFriendship: (friendId: string) => {
    set((state) => ({
      friendships: state.friendships.filter(f => f.user.id !== friendId),
    }))
  },

  updateUserStatus: (status: UserStatus) => {
    set((state) => {
      const existingIndex = state.onlineUsers.findIndex(u => u.userId === status.userId)

      if (existingIndex >= 0) {
        const updatedUsers = [...state.onlineUsers]
        updatedUsers[existingIndex] = status
        return { onlineUsers: updatedUsers }
      } else {
        return { onlineUsers: [...state.onlineUsers, status] }
      }
    })
  },
}))