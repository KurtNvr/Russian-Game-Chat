import { User } from './user'

export interface FriendRequest {
  id: string
  fromUserId: string
  toUserId: string
  status: 'pending' | 'accepted' | 'declined'
  createdAt: Date
  updatedAt?: Date

  // Populated fields
  fromUser?: User
  toUser?: User
}

export interface Friend {
  id: string
  userId: string
  friendId: string
  createdAt: Date

  // Populated fields
  friend: User
}

export interface UserStatus {
  userId: string
  status: 'online' | 'idle' | 'dnd' | 'offline'
  lastSeen?: Date
  customStatus?: string
}

// Новые типы для обновленной системы
export interface Friendship {
  user: User
  friendshipDate: string
  online: boolean
}

export interface FriendsState {
  friends: Friend[]
  friendships: Friendship[]
  friendRequests: FriendRequest[]
  onlineUsers: UserStatus[]
  isLoading: boolean
}

// Дополняем тип User
declare module './user' {
  interface User {
    online?: boolean
    status?: 'online' | 'idle' | 'dnd' | 'offline'
    lastSeen?: Date
    customStatus?: string
  }
}