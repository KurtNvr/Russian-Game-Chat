'use client'

import { useState, useRef, useEffect } from 'react'
import { useDirectMessagesStore } from '@/stores/direct-messages-store'
import { useFriendsStore } from '@/stores/friends-store'
import { useAuthStore } from '@/stores/auth-store'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Send, Phone, Video, MoreVertical } from '@/components/ui/icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface DirectChatProps {
  userId: string
}

// Иконка сообщения для пустого состояния
const MessageCircle = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg
    className={className}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
    />
  </svg>
)

// Иконка пользователя
const User = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg
    className={className}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
    />
  </svg>
)

// Дополнительные иконки для редактирования и удаления
const EditIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
    />
  </svg>
)

const TrashIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
    />
  </svg>
)

const XIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M6 18L18 6M6 6l12 12"
    />
  </svg>
)

const CheckIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M5 13l4 4L19 7"
    />
  </svg>
)

export function DirectChat({ userId }: DirectChatProps) {
  const [message, setMessage] = useState('')
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const {
    messages,
    currentConversation,
    isSending,
    sendDirectMessage,
    markConversationAsRead,
    editMessage,
    deleteMessagePermanently
  } = useDirectMessagesStore()
  const { friends } = useFriendsStore()
  const { user: currentUser } = useAuthStore()
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Находим пользователя с безопасной проверкой на null
  const friend = friends.find(f => f.friend.id === userId)?.friend

  // Безопасное получение otherUser
  const otherUser = friend ||
    (currentConversation?.participant1?.id === currentUser?.id
      ? currentConversation?.participant2
      : currentConversation?.participant1)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }

    // Помечаем беседу как прочитанную
    if (userId) {
      markConversationAsRead(userId)
    }
  }, [messages, userId, markConversationAsRead])

  // Автофокус на поле редактирования при начале редактирования
  useEffect(() => {
    if (editingMessageId && textareaRef.current) {
      textareaRef.current.focus()
      textareaRef.current.setSelectionRange(
        editContent.length,
        editContent.length
      )
    }
  }, [editingMessageId, editContent])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || !userId || !currentUser) return

    try {
      await sendDirectMessage({
        content: message,
        receiverId: userId,
      })
      setMessage('')
    } catch (error) {
      console.error('Ошибка отправки сообщения:', error)
    }
  }

  const handleEditMessage = async (messageId: string) => {
    if (!editContent.trim() || editContent === getMessageContent(messageId)) {
      cancelEditing()
      return
    }

    try {
      await editMessage(messageId, editContent)
      cancelEditing()
    } catch (error) {
      console.error('Ошибка редактирования сообщения:', error)
    }
  }

  const handleDeleteMessage = async (messageId: string) => {
    if (!confirm('Вы уверены, что хотите удалить это сообщение?')) return

    try {
      await deleteMessagePermanently(messageId)
    } catch (error) {
      console.error('Ошибка удаления сообщения:', error)
    }
  }

  const startEditing = (msg: any) => {
    setEditingMessageId(msg.id)
    setEditContent(msg.content)
  }

  const cancelEditing = () => {
    setEditingMessageId(null)
    setEditContent('')
  }

  const getMessageContent = (messageId: string) => {
    const message = messages.find(msg => msg.id === messageId)
    return message?.content || ''
  }

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDate = (date: Date) => {
    const messageDate = new Date(date)
    const today = new Date()

    if (messageDate.toDateString() === today.toDateString()) {
      return 'Сегодня'
    }

    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    if (messageDate.toDateString() === yesterday.toDateString()) {
      return 'Вчера'
    }

    return messageDate.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: messageDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
    })
  }

  const isSameAuthor = (currentMsg: any, previousMsg: any) => {
    if (!previousMsg) return false
    return currentMsg.senderId === previousMsg.senderId
  }

  const shouldShowAvatar = (currentMsg: any, nextMsg: any) => {
    return !nextMsg || currentMsg.senderId !== nextMsg.senderId
  }

  const shouldShowDateSeparator = (currentMsg: any, previousMsg: any) => {
    if (!previousMsg) return true

    const currentDate = new Date(currentMsg.createdAt).toDateString()
    const previousDate = new Date(previousMsg.createdAt).toDateString()

    return currentDate !== previousDate
  }

  // Фильтруем сообщения для текущего чата
  const filteredMessages = messages.filter(msg =>
    (msg.senderId === userId && msg.receiverId === currentUser?.id) ||
    (msg.senderId === currentUser?.id && msg.receiverId === userId)
  )

  if (!otherUser) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-700">
        <div className="text-center text-gray-400">
          <User className="w-24 h-24 mx-auto mb-4 opacity-50" />
          <h3 className="text-xl font-semibold mb-2">Пользователь не найден</h3>
          <p>Выберите друга для начала общения</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-700">
      {/* Заголовок чата */}
      <div className="h-12 border-b border-gray-600 px-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Avatar className="w-8 h-8">
            <AvatarImage src={otherUser.avatar} />
            <AvatarFallback className="bg-blue-600 text-white text-xs">
              {otherUser.username?.slice(0, 2).toUpperCase() || 'UU'}
            </AvatarFallback>
          </Avatar>
          <div>
            <span className="font-semibold text-white">
              {otherUser.username || 'Неизвестный пользователь'}
            </span>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-500 rounded-full" />
              <span className="text-xs text-gray-400">В сети</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-1">
          <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
            <Phone className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
            <Video className="w-5 h-5" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger>
              <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                <MoreVertical className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>
                Профиль пользователя
              </DropdownMenuItem>
              <DropdownMenuItem>
                Начать звонок
              </DropdownMenuItem>
              <DropdownMenuItem>
                Видеозвонок
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                Заблокировать
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Сообщения */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-1">
          {filteredMessages.map((msg, index) => {
            const previousMsg = filteredMessages[index - 1]
            const nextMsg = filteredMessages[index + 1]
            const showAvatar = shouldShowAvatar(msg, nextMsg)
            const isGrouped = isSameAuthor(msg, previousMsg)
            const isOwnMessage = msg.senderId === currentUser?.id
            const isEditing = editingMessageId === msg.id
            const showDateSeparator = shouldShowDateSeparator(msg, previousMsg)

            return (
              <div key={msg.id}>
                {/* Разделитель даты */}
                {showDateSeparator && (
                  <div className="flex justify-center my-4">
                    <div className="bg-gray-600 px-3 py-1 rounded-full">
                      <span className="text-xs text-gray-300 font-medium">
                        {formatDate(msg.createdAt)}
                      </span>
                    </div>
                  </div>
                )}

                <div
                  className={`flex space-x-3 hover:bg-gray-650 p-2 rounded ${
                    isGrouped ? 'mt-1' : 'mt-4'
                  } ${isOwnMessage ? 'justify-end' : ''}`}
                >
                  {!isOwnMessage && showAvatar ? (
                    <Avatar className="w-8 h-8 flex-shrink-0">
                      <AvatarImage src={msg.sender?.avatar} />
                      <AvatarFallback className="bg-blue-600 text-white text-xs">
                        {msg.sender?.username?.slice(0, 2).toUpperCase() || 'UU'}
                      </AvatarFallback>
                    </Avatar>
                  ) : !isOwnMessage ? (
                    <div className="w-8 flex justify-center flex-shrink-0">
                      <span className="text-xs text-gray-500">
                        {formatTime(msg.createdAt)}
                      </span>
                    </div>
                  ) : null}

                  <div className={`flex-1 max-w-2/3 ${isOwnMessage ? 'text-right' : ''}`}>
                    {!isGrouped && !isOwnMessage && (
                      <div className="flex items-baseline space-x-2 mb-1">
                        <span className="font-semibold text-white text-sm">
                          {msg.sender?.username || 'Неизвестный'}
                        </span>
                        <span className="text-xs text-gray-400">
                          {formatTime(msg.createdAt)}
                        </span>
                      </div>
                    )}

                    {isEditing ? (
                      <div className="flex flex-col space-y-2">
                        <Textarea
                          ref={textareaRef}
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault()
                              handleEditMessage(msg.id)
                            } else if (e.key === 'Escape') {
                              cancelEditing()
                            }
                          }}
                          className="bg-gray-600 border-gray-500 text-white resize-none"
                          rows={Math.min(Math.max(editContent.split('\n').length, 1), 8)}
                        />
                        <div className="flex space-x-2 justify-end">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={cancelEditing}
                            className="h-8 px-3"
                          >
                            <XIcon className="w-4 h-4 mr-1" />
                            Отмена
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleEditMessage(msg.id)}
                            className="h-8 px-3 bg-blue-600 hover:bg-blue-700"
                            disabled={!editContent.trim() || editContent === msg.content}
                          >
                            <CheckIcon className="w-4 h-4 mr-1" />
                            Сохранить
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="group relative">
                        <div className={`inline-block px-3 py-2 rounded-lg ${
                          isOwnMessage
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-600 text-gray-300'
                        }`}>
                          <p className="text-sm break-words whitespace-pre-wrap">
                            {msg.content}
                          </p>
                          {msg.updatedAt && msg.updatedAt.getTime() !== msg.createdAt.getTime() && (
                            <p className="text-xs text-gray-400 mt-1">
                              (ред.)
                            </p>
                          )}
                        </div>

                        {/* Контекстное меню для своих сообщений */}
                        {isOwnMessage && !isEditing && (
                          <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="w-6 h-6 bg-gray-700 hover:bg-gray-600 border border-gray-500"
                                >
                                  <MoreVertical className="w-3 h-3" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => startEditing(msg)}>
                                  <EditIcon className="w-4 h-4 mr-2" />
                                  Редактировать
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDeleteMessage(msg.id)}
                                  className="text-red-400 focus:text-red-400"
                                >
                                  <TrashIcon className="w-4 h-4 mr-2" />
                                  Удалить
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        )}
                      </div>
                    )}

                    {isOwnMessage && !isEditing && (
                      <div className="flex items-center justify-end space-x-1 mt-1">
                        <span className="text-xs text-gray-400">
                          {formatTime(msg.createdAt)}
                        </span>
                        {msg.read && (
                          <span className="text-xs text-blue-400">✓ Прочитано</span>
                        )}
                      </div>
                    )}
                  </div>

                  {isOwnMessage && showAvatar ? (
                    <Avatar className="w-8 h-8 flex-shrink-0">
                      <AvatarImage src={currentUser?.avatar} />
                      <AvatarFallback className="bg-green-600 text-white text-xs">
                        {currentUser?.username?.slice(0, 2).toUpperCase() || 'ME'}
                      </AvatarFallback>
                    </Avatar>
                  ) : isOwnMessage ? (
                    <div className="w-8 flex justify-center flex-shrink-0">
                      <span className="text-xs text-gray-500">
                        {formatTime(msg.createdAt)}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            )
          })}

          {filteredMessages.length === 0 && (
            <div className="text-center text-gray-400 py-8">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-semibold mb-2">
                Начните общение с {otherUser.username}!
              </h3>
              <p>Это начало вашей личной переписки</p>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Ввод сообщения */}
      <div className="p-4 border-t border-gray-600">
        <form onSubmit={handleSendMessage} className="flex space-x-4">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSendMessage(e)
              }
            }}
            placeholder={`Написать сообщение для ${otherUser.username}`}
            className="flex-1 bg-gray-600 border-gray-600 text-white placeholder-gray-400 resize-none"
            rows={1}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!message.trim() || isSending || !currentUser}
            className="bg-blue-600 hover:bg-blue-700 flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  )
}