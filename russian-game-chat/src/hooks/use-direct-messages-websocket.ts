import { useEffect } from 'react'
import { useWebSocket } from '@/hooks/use-websocket'
import { useDirectMessagesStore } from '@/stores/direct-messages-store'
import { useNotification } from '@/stores/notification-store'
import { DirectMessage } from '@/types/direct-messages'

export const useDirectMessagesWebSocket = () => {
  const { lastMessage } = useWebSocket()
  const {
    addDirectMessage,
    updateMessageReadStatus,
    markConversationAsRead,
    messages,
    updateMessageContent,
    deleteMessage
  } = useDirectMessagesStore()
  const { notifyMessage, playSound } = useNotification()

  useEffect(() => {
    if (!lastMessage) return

    try {
      const messageData = typeof lastMessage === 'string'
        ? JSON.parse(lastMessage)
        : lastMessage

      console.log('📨 WebSocket message received:', messageData)

      switch (messageData.type) {
        case 'NEW_PRIVATE_MESSAGE':
          handleNewPrivateMessage(messageData)
          break

        case 'MESSAGE_READ':
          handleMessageRead(messageData)
          break

        case 'MESSAGE_UPDATED':
          handleMessageUpdated(messageData)
          break

        case 'MESSAGE_DELETED':
          handleMessageDeleted(messageData)
          break

        case 'CONVERSATION_READ':
          handleConversationRead(messageData)
          break

        default:
          console.log('Unknown message type:', messageData.type)
      }
    } catch (error) {
      console.error('❌ Error processing WebSocket message:', error)
    }
  }, [lastMessage])

  const handleNewPrivateMessage = (messageData: any) => {
    const newMessage: DirectMessage = {
      id: messageData.messageId.toString(),
      content: messageData.content,
      senderId: messageData.senderId || messageData.senderUsername,
      receiverId: messageData.receiverId || '', // Будет заполнено при обработке
      createdAt: new Date(messageData.timestamp),
      updatedAt: messageData.editedAt ? new Date(messageData.editedAt) : undefined,
      read: false,
      attachments: messageData.hasAttachment ? [] : undefined,
      sender: messageData.sender ? {
        id: messageData.sender.id.toString(),
        username: messageData.sender.username,
        email: messageData.sender.email || '',
        status: messageData.sender.status || 'offline',
        createdAt: new Date(messageData.sender.createdAt),
        avatar: messageData.sender.avatar
      } : undefined
    }

    addDirectMessage(newMessage)

    // Уведомление только если сообщение не от текущего пользователя
    const { user } = useDirectMessagesStore.getState()
    if (messageData.senderId !== user?.id) {
      notifyMessage(
        `Новое сообщение от ${messageData.senderUsername}`,
        messageData.content.length > 100
          ? messageData.content.substring(0, 100) + '...'
          : messageData.content,
        { messageId: messageData.messageId, conversationId: messageData.senderId }
      )
      playSound('message')
    }

    console.log('✅ New private message processed:', newMessage)
  }

  const handleMessageRead = (messageData: any) => {
    const messageId = messageData.messageId.toString()
    updateMessageReadStatus(messageId, true)

    console.log('✅ Message marked as read:', messageId)
  }

  const handleMessageUpdated = (messageData: any) => {
    const messageId = messageData.messageId.toString()
    const newContent = messageData.newContent

    // Обновляем содержимое сообщения в хранилище
    updateMessageContent(messageId, newContent)

    // Уведомление об изменении сообщения
    notifyMessage(
      'Сообщение изменено',
      `Сообщение было отредактировано: ${newContent.length > 50 ? newContent.substring(0, 50) + '...' : newContent}`,
      { messageId, type: 'message_updated' }
    )

    console.log('✅ Message updated:', messageId, newContent)
  }

  const handleMessageDeleted = (messageData: any) => {
    const messageId = messageData.messageId.toString()
    const originalContent = messageData.originalContent

    // Удаляем сообщение из хранилища
    deleteMessage(messageId)

    // Уведомление об удалении сообщения
    notifyMessage(
      'Сообщение удалено',
      `Сообщение было удалено: ${originalContent.length > 50 ? originalContent.substring(0, 50) + '...' : originalContent}`,
      { messageId, type: 'message_deleted' }
    )

    console.log('✅ Message deleted:', messageId)
  }

  const handleConversationRead = (messageData: any) => {
    const userId = messageData.userId
    markConversationAsRead(userId)

    console.log('✅ Conversation marked as read with user:', userId)
  }
}

// Вспомогательная функция для обновления содержимого сообщения
function updateMessageContent(messageId: string, newContent: string) {
  const { messages } = useDirectMessagesStore.getState()
  const updatedMessages = messages.map(msg =>
    msg.id === messageId
      ? { ...msg, content: newContent, updatedAt: new Date() }
      : msg
  )
  useDirectMessagesStore.setState({ messages: updatedMessages })
}

// Вспомогательная функция для удаления сообщения
function deleteMessage(messageId: string) {
  const { messages } = useDirectMessagesStore.getState()
  const updatedMessages = messages.filter(msg => msg.id !== messageId)
  useDirectMessagesStore.setState({ messages: updatedMessages })
}