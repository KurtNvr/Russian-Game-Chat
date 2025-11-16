'use client'

import { useState } from 'react'
import { useDirectMessagesStore } from '@/stores/direct-messages-store'
import { useFriendsStore } from '@/stores/friends-store'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Search, MessageCircle, UserPlus } from '@/components/ui/icons'

interface ConversationsListProps {
  onSelectConversation: (userId: string) => void
  selectedUserId?: string
}

export function ConversationsList({ onSelectConversation, selectedUserId }: ConversationsListProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const { conversations, isLoading } = useDirectMessagesStore()
  const { friends } = useFriendsStore()
  const { user: currentUser } = useAuthStore()

  // Фильтрация бесед и друзей
  const filteredConversations = conversations.filter(conv => {
    const otherUser = conv.participant1.id === currentUser?.id ? conv.participant2 : conv.participant1
    return otherUser.username.toLowerCase().includes(searchQuery.toLowerCase())
  })

  // Друзья без бесед
  const friendsWithoutConversations = friends.filter(friend => {
    const friendId = friend.friend.id
    return !conversations.some(conv =>
      conv.participant1.id === friendId || conv.participant2.id === friendId
    )
  }).filter(friend =>
    friend.friend.username.toLowerCase().includes(searchQuery.toLowerCase())
  )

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
      return formatTime(date)
    } else {
      return messageDate.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'short'
      })
    }
  }

  const truncateMessage = (content: string, maxLength: number = 50) => {
    return content.length > maxLength
      ? content.substring(0, maxLength) + '...'
      : content
  }

  return (
    <div className="w-80 bg-gray-800 flex flex-col border-r border-gray-700">
      {/* Заголовок и поиск */}
      <div className="p-4 border-b border-gray-700">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Поиск"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-gray-700 border-gray-600 text-white placeholder-gray-400"
          />
        </div>
      </div>

      {/* Список бесед */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {/* Существующие беседы */}
          {filteredConversations.map((conversation) => {
            const otherUser = conversation.participant1.id === currentUser?.id
              ? conversation.participant2
              : conversation.participant1

            const isSelected = selectedUserId === otherUser.id

            return (
              <Button
                key={conversation.id}
                variant="ghost"
                className={`w-full justify-start p-3 h-auto mb-1 ${
                  isSelected
                    ? 'bg-gray-700 text-white'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }`}
                onClick={() => onSelectConversation(otherUser.id)}
              >
                <div className="flex items-center space-x-3 w-full">
                  <div className="relative">
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={otherUser.avatar} />
                      <AvatarFallback className="bg-blue-600 text-white">
                        {otherUser.username.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-800" />
                  </div>

                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex justify-between items-start">
                      <span className="font-semibold text-sm truncate">
                        {otherUser.username}
                      </span>
                      {conversation.lastMessage && (
                        <span className="text-xs text-gray-400 flex-shrink-0 ml-2">
                          {formatDate(conversation.lastMessage.createdAt)}
                        </span>
                      )}
                    </div>

                    {conversation.lastMessage && (
                      <p className="text-xs text-gray-400 truncate mt-1">
                        {truncateMessage(conversation.lastMessage.content)}
                      </p>
                    )}

                    {conversation.unreadCount > 0 && (
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-xs text-blue-400 font-medium">
                          Новое сообщение
                        </span>
                        <span className="bg-blue-600 text-white text-xs rounded-full px-2 py-1 min-w-5 text-center">
                          {conversation.unreadCount}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </Button>
            )
          })}

          {/* Друзья без бесед */}
          {friendsWithoutConversations.length > 0 && (
            <>
              <div className="px-3 py-2">
                <h3 className="text-xs font-semibold text-gray-400 uppercase">
                  Друзья — {friendsWithoutConversations.length}
                </h3>
              </div>

              {friendsWithoutConversations.map((friend) => (
                <Button
                  key={friend.id}
                  variant="ghost"
                  className="w-full justify-start p-3 h-auto mb-1 text-gray-300 hover:bg-gray-700 hover:text-white"
                  onClick={() => onSelectConversation(friend.friend.id)}
                >
                  <div className="flex items-center space-x-3 w-full">
                    <div className="relative">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={friend.friend.avatar} />
                        <AvatarFallback className="bg-green-600 text-white">
                          {friend.friend.username.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-800" />
                    </div>

                    <div className="flex-1 min-w-0 text-left">
                      <span className="font-semibold text-sm">
                        {friend.friend.username}
                      </span>
                      <p className="text-xs text-gray-400 mt-1">
                        Нажмите чтобы начать общение
                      </p>
                    </div>

                    <UserPlus className="w-4 h-4 text-gray-400" />
                  </div>
                </Button>
              ))}
            </>
          )}

          {/* Состояние загрузки */}
          {isLoading && (
            <div className="text-center text-gray-400 py-8">
              <MessageCircle className="w-8 h-8 mx-auto mb-2 animate-spin" />
              <p>Загрузка...</p>
            </div>
          )}

          {/* Пустой список */}
          {!isLoading && filteredConversations.length === 0 && friendsWithoutConversations.length === 0 && (
            <div className="text-center text-gray-400 py-8">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Нет сообщений</p>
              <p className="text-sm mt-1">Начните общение с другом!</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}