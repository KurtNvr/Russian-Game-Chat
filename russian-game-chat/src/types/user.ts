export interface User {
  id: string
  username: string
  email: string
  avatar?: string
  status: 'online' | 'idle' | 'dnd' | 'offline'
  lastSeen?: Date
  createdAt: Date
  isBot?: boolean
  discriminator?: string // для совместимости с Discord-style
}

export interface UserProfile {
  userId: string
  bio?: string
  banner?: string
  socialLinks?: {
    website?: string
    github?: string
    twitter?: string
  }
  customStatus?: string
}