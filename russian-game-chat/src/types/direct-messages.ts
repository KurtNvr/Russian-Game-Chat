import { User } from './user'

export interface DirectMessage {
  id: string
  content: string
  senderId: string
  receiverId: string
  createdAt: Date
  updatedAt?: Date
  read: boolean
  attachments?: string[]

  // Populated fields
  sender?: User
  receiver?: User
}

export interface Conversation {
  id: string
  participant1: User
  participant2: User
  lastMessage?: DirectMessage
  unreadCount: number
  createdAt: Date
  updatedAt: Date
}

export interface CreateDirectMessage {
  content: string
  receiverId: string
}