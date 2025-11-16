import { create } from 'zustand'
import { DirectMessage, Conversation, CreateDirectMessage } from '@/types/direct-messages'
import { errorHandler } from '@/lib/error-handler'
import { useAuthStore } from '@/stores/auth-store'
import { User } from '@/types/user'

interface DirectMessagesState {
  conversations: Conversation[]
  currentConversation: Conversation | null
  messages: DirectMessage[]
  isLoading: boolean
  isSending: boolean
  selectedUserId: string | null

  // Основные методы
  loadConversations: () => Promise<void>
  loadConversationMessages: (userId: string) => Promise<void>
  sendDirectMessage: (data: CreateDirectMessage) => Promise<void>
  markAsRead: (messageId: string) => Promise<void>
  markConversationAsRead: (userId: string) => Promise<void>
  setSelectedUser: (userId: string | null) => void

  // WebSocket методы
  addDirectMessage: (message: DirectMessage) => void
  updateMessageReadStatus: (messageId: string, read: boolean) => void
  updateMessageContent: (messageId: string, newContent: string) => void
  deleteMessage: (messageId: string) => void
  editMessage: (messageId: string, newContent: string) => Promise<void>
  deleteMessagePermanently: (messageId: string) => Promise<void>

  // Вспомогательные методы
  getConversation: (userId: string) => Conversation | undefined
  getUnreadCount: (userId: string) => number
  searchMessages: (query: string) => DirectMessage[]
}

export const useDirectMessagesStore = create<DirectMessagesState>((set, get) => ({
  conversations: [],
  currentConversation: null,
  messages: [],
  isLoading: false,
  isSending: false,
  selectedUserId: null,

  loadConversations: async () => {
    set({ isLoading: true })
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/private-messages/recent', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      })

      if (!response.ok) throw new Error('Failed to load conversations')

      const messages = await response.json()

      const conversations = transformMessagesToConversations(messages, useAuthStore.getState().user)
      set({ conversations })
    } catch (error) {
      errorHandler.handleError(error, 'Load conversations')
    } finally {
      set({ isLoading: false })
    }
  },

  loadConversationMessages: async (userId: string) => {
    set({ isLoading: true })
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/private-messages/conversation/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      })

      if (!response.ok) throw new Error('Failed to load messages')

      const messages = await response.json()
      set({ messages: messages.map(transformMessage) })

      // Помечаем беседу как прочитанную
      await get().markConversationAsRead(userId)

    } catch (error) {
      errorHandler.handleError(error, 'Load conversation messages')
    } finally {
      set({ isLoading: false })
    }
  },

  sendDirectMessage: async (data: CreateDirectMessage) => {
    set({ isSending: true })
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/private-messages/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          toUser: data.receiverId,
          message: data.content
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to send message')
      }

      const message = await response.json()
      const transformedMessage = transformMessage(message)

      // Добавляем сообщение локально
      set((state) => ({
        messages: [...state.messages, transformedMessage],
      }))

      return transformedMessage
    } catch (error) {
      errorHandler.handleError(error, 'Send direct message')
      throw error
    } finally {
      set({ isSending: false })
    }
  },

  markAsRead: async (messageId: string) => {
    try {
      const token = localStorage.getItem('token')
      await fetch(`/api/private-messages/${messageId}/read`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      })

      set((state) => ({
        messages: state.messages.map(msg =>
          msg.id === messageId ? { ...msg, read: true } : msg
        ),
      }))
    } catch (error) {
      errorHandler.handleError(error, 'Mark message as read')
    }
  },

  markConversationAsRead: async (userId: string) => {
    try {
      const token = localStorage.getItem('token')
      await fetch(`/api/private-messages/conversation/${userId}/read`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      })

      set((state) => ({
        conversations: state.conversations.map(conv =>
          (conv.participant1.id === userId || conv.participant2.id === userId)
            ? { ...conv, unreadCount: 0 }
            : conv
        ),
        messages: state.messages.map(msg =>
          (msg.senderId === userId || msg.receiverId === userId)
            ? { ...msg, read: true }
            : msg
        ),
      }))
    } catch (error) {
      errorHandler.handleError(error, 'Mark conversation as read')
    }
  },

  setSelectedUser: (userId: string | null) => {
    set({ selectedUserId: userId })
  },

  // WebSocket actions
  addDirectMessage: (message: DirectMessage) => {
    const { user } = useAuthStore.getState()

    set((state) => {
      const newMessages = [...state.messages, message]
      const updatedConversations = updateConversations(state.conversations, message, user)

      return {
        messages: newMessages,
        conversations: updatedConversations,
      }
    })
  },

  updateMessageReadStatus: (messageId: string, read: boolean) => {
    set((state) => ({
      messages: state.messages.map(msg =>
        msg.id === messageId ? { ...msg, read } : msg
      ),
    }))
  },

  updateMessageContent: (messageId: string, newContent: string) => {
    set((state) => ({
      messages: state.messages.map(msg =>
        msg.id === messageId
          ? { ...msg, content: newContent, updatedAt: new Date() }
          : msg
      ),
    }))
  },

  deleteMessage: (messageId: string) => {
    set((state) => ({
      messages: state.messages.filter(msg => msg.id !== messageId)
    }))
  },

  editMessage: async (messageId: string, newContent: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/private-messages/${messageId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ content: newContent }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to edit message')
      }

      const message = await response.json()

      // Обновляем локально
      set((state) => ({
        messages: state.messages.map(msg =>
          msg.id === messageId
            ? { ...msg, content: newContent, updatedAt: new Date() }
            : msg
        ),
      }))

      return message
    } catch (error) {
      errorHandler.handleError(error, 'Edit message')
      throw error
    }
  },

  deleteMessagePermanently: async (messageId: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/private-messages/${messageId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to delete message')
      }

      // Удаляем локально
      set((state) => ({
        messages: state.messages.filter(msg => msg.id !== messageId)
      }))

    } catch (error) {
      errorHandler.handleError(error, 'Delete message')
      throw error
    }
  },

  // Вспомогательные методы
  getConversation: (userId: string) => {
    const { conversations } = get()
    return conversations.find(conv =>
      conv.participant1.id === userId || conv.participant2.id === userId
    )
  },

  getUnreadCount: (userId: string) => {
    const { conversations } = get()
    const conversation = conversations.find(conv =>
      conv.participant1.id === userId || conv.participant2.id === userId
    )
    return conversation?.unreadCount || 0
  },

  searchMessages: (query: string) => {
    const { messages } = get()
    const lowercaseQuery = query.toLowerCase()
    return messages.filter(msg =>
      msg.content.toLowerCase().includes(lowercaseQuery) &&
      !msg.content.includes('Сообщение было удалено') // Исключаем удаленные сообщения
    )
  },
}))

// Вспомогательные функции (остаются без изменений)
function transformMessage(message: any): DirectMessage {
  return {
    id: message.id.toString(),
    content: message.content,
    senderId: message.sender?.id?.toString() || message.senderUsername,
    receiverId: message.receiver?.id?.toString() || message.receiverUsername,
    createdAt: new Date(message.timestamp),
    updatedAt: message.editedAt ? new Date(message.editedAt) : undefined,
    read: message.isRead || message.read,
    attachments: message.attachmentUrl ? [message.attachmentUrl] : [],
    sender: message.sender ? {
      id: message.sender.id.toString(),
      username: message.sender.username,
      email: message.sender.email,
      status: message.sender.status || 'offline',
      createdAt: new Date(message.sender.createdAt),
      avatar: message.sender.avatar
    } : undefined,
    receiver: message.receiver ? {
      id: message.receiver.id.toString(),
      username: message.receiver.username,
      email: message.receiver.email,
      status: message.receiver.status || 'offline',
      createdAt: new Date(message.receiver.createdAt),
      avatar: message.receiver.avatar
    } : undefined
  }
}

function transformMessagesToConversations(messages: any[], currentUser: User | null): Conversation[] {
  const conversationMap = new Map<string, Conversation>()

  messages.forEach(message => {
    const otherUser = message.sender?.id === currentUser?.id ? message.receiver : message.sender
    const conversationId = otherUser?.id || `temp-${message.id}`

    if (!conversationMap.has(conversationId)) {
      conversationMap.set(conversationId, {
        id: conversationId,
        participant1: currentUser!,
        participant2: otherUser ? {
          id: otherUser.id.toString(),
          username: otherUser.username,
          email: otherUser.email || '',
          status: otherUser.status || 'offline',
          createdAt: new Date(otherUser.createdAt),
          avatar: otherUser.avatar
        } : createTempUser('unknown', 'Unknown User'),
        lastMessage: transformMessage(message),
        unreadCount: message.isRead ? 0 : 1,
        updatedAt: new Date(message.timestamp),
        createdAt: new Date(message.timestamp)
      })
    }
  })

  return Array.from(conversationMap.values()).sort((a, b) =>
    new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  )
}

function updateConversations(conversations: Conversation[], message: DirectMessage, currentUser: User | null): Conversation[] {
  const otherUserId = message.senderId === currentUser?.id ? message.receiverId : message.senderId

  const existingConvIndex = conversations.findIndex(conv =>
    conv.participant1.id === otherUserId || conv.participant2.id === otherUserId
  )

  if (existingConvIndex >= 0) {
    const updatedConversations = [...conversations]
    updatedConversations[existingConvIndex] = {
      ...updatedConversations[existingConvIndex],
      lastMessage: message,
      unreadCount: message.senderId !== currentUser?.id ?
        updatedConversations[existingConvIndex].unreadCount + 1 : 0,
      updatedAt: new Date()
    }
    return updatedConversations
  } else if (message.senderId !== currentUser?.id) {
    const newConversation: Conversation = {
      id: `temp-${otherUserId}`,
      participant1: currentUser!,
      participant2: createTempUser(otherUserId, 'User'),
      lastMessage: message,
      unreadCount: 1,
      updatedAt: new Date(),
      createdAt: new Date()
    }
    return [newConversation, ...conversations]
  }

  return conversations
}

function createTempUser(id: string, username: string): User {
  return {
    id,
    username,
    email: '',
    status: 'offline',
    createdAt: new Date(),
    avatar: undefined
  }
}