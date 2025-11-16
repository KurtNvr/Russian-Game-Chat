import { User } from './user'

export interface Server {
  id: string
  name: string
  icon?: string
  ownerId: string
  channels: Channel[]
  members: ServerMember[]
  createdAt: Date
}

export interface Channel {
  id: string
  name: string
  type: 'text' | 'voice'
  position: number
  lastMessage?: string
  unreadCount?: number
}

export interface Message {
  id: string
  content: string
  authorId: string
  authorName: string
  channelId: string
  timestamp: Date
  edited?: boolean
  attachments?: string[]
  reactions?: Reaction[]
  user?: {
    id: string
    username: string
    avatar?: string
  }
}

export interface ServerMember {
  id: string
  userId: string
  serverId: string
  role: 'owner' | 'admin' | 'member'
  user: User
  joinedAt: Date
}

export interface Reaction {
  emoji: string
  users: string[]
}

export interface TypingUser {
  userId: string
  userName: string
  lastTypingTime: number
}

export interface ChatMessage {
  id: string;
  content: string;
  authorId: string;
  authorName: string;
  channelId: string;
  timestamp: Date;
  user?: {
    id: string;
    username: string;
    avatar?: string;
  };
  // Добавляем поддержку файлов
  attachments?: FileAttachment[];
  // Для временных сообщений
  isTemp?: boolean;
  uploadProgress?: number;
}