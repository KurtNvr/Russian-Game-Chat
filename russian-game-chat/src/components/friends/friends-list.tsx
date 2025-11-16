'use client'

import { useState, useRef, useEffect } from 'react'
import { useFriendsStore } from '@/stores/friends-store'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Search,
  UserPlus,
  MoreVertical,
  MessageCircle,
  Phone,
  Video,
  Circle,
  Check,
  X
} from 'lucide-react'

export function FriendsList() {
  const [activeTab, setActiveTab] = useState<'all' | 'online' | 'pending' | 'blocked'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isAddingFriend, setIsAddingFriend] = useState(false)
  const [newFriendInput, setNewFriendInput] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])

  const {
    friendships,
    friendRequests,
    isLoading,
    sendFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    removeFriend,
    searchUsers
  } = useFriendsStore()

  const { user } = useAuthStore()

  // Загрузка данных при монтировании
  useEffect(() => {
    loadFriendsData()
  }, [])

  const loadFriendsData = async () => {
    try {
      await Promise.all([
        useFriendsStore.getState().loadFriends(),
        useFriendsStore.getState().loadFriendRequests()
      ])
    } catch (error) {
      console.error('Failed to load friends data:', error)
    }
  }

  // Поиск пользователей
  const handleSearch = async (query: string) => {
    setSearchQuery(query)
    if (query.length > 2) {
      try {
        const results = await searchUsers(query)
        setSearchResults(results.filter((result: any) => result.id !== user?.id))
      } catch (error) {
        console.error('Search failed:', error)
        setSearchResults([])
      }
    } else {
      setSearchResults([])
    }
  }

  // Фильтрация друзей по статусу и поиску
  const filteredFriendships = friendships.filter(friendship => {
    const matchesSearch = friendship.user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         friendship.user.email?.toLowerCase().includes(searchQuery.toLowerCase())

    if (activeTab === 'online') {
      return matchesSearch && friendship.online
    }

    return matchesSearch
  })

  // Входящие запросы
  const incomingRequests = friendRequests.filter(req => req.toUserId === user?.id)
  // Исходящие запросы
  const outgoingRequests = friendRequests.filter(req => req.fromUserId === user?.id)

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFriendInput.trim()) return

    try {
      await sendFriendRequest(newFriendInput.trim())
      setNewFriendInput('')
      setIsAddingFriend(false)
      setSearchResults([])
    } catch (error) {
      // Ошибка обрабатывается в сторе
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-green-500'
      case 'idle': return 'bg-yellow-500'
      case 'dnd': return 'bg-red-500'
      default: return 'bg-gray-500'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'online': return 'В сети'
      case 'idle': return 'Не активен'
      case 'dnd': return 'Не беспокоить'
      default: return 'Не в сети'
    }
  }

  return (
    <div className="w-80 bg-gray-800 flex flex-col h-full">
      {/* Заголовок и поиск */}
      <div className="p-4 border-b border-gray-700">
        <div className="relative mb-4">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Поиск"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9 bg-gray-700 border-gray-600 text-white placeholder-gray-400"
          />
        </div>

        {/* Вкладки */}
        <div className="flex space-x-4 text-sm font-medium">
          {[
            { id: 'all' as const, label: 'Все', count: friendships.length },
            { id: 'online' as const, label: 'В сети', count: friendships.filter(f => f.online).length },
            { id: 'pending' as const, label: 'Ожидание', count: incomingRequests.length },
            { id: 'blocked' as const, label: 'Заблокированные', count: 0 },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-2 border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-white'
                  : 'border-transparent text-gray-400 hover:text-gray-300'
              }`}
            >
              {tab.label} {tab.count > 0 && `(${tab.count})`}
            </button>
          ))}
        </div>
      </div>

      {/* Контент */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          {/* Кнопка добавления друга */}
          {activeTab === 'all' && (
            <div className="mb-4">
              {!isAddingFriend ? (
                <Button
                  onClick={() => setIsAddingFriend(true)}
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Добавить друга
                </Button>
              ) : (
                <form onSubmit={handleAddFriend} className="space-y-2">
                  <Input
                    placeholder="Введите email или имя пользователя"
                    value={newFriendInput}
                    onChange={(e) => setNewFriendInput(e.target.value)}
                    className="bg-gray-700 border-gray-600 text-white"
                    autoFocus
                  />
                  <div className="flex space-x-2">
                    <Button type="submit" size="sm" className="flex-1 bg-green-600 hover:bg-green-700">
                      Отправить запрос
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsAddingFriend(false)
                        setSearchResults([])
                      }}
                    >
                      Отмена
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Результаты поиска */}
          {searchResults.length > 0 && (
            <div className="mb-4 space-y-2">
              <h4 className="text-xs font-semibold text-gray-400 uppercase">Результаты поиска</h4>
              {searchResults.map((user) => (
                <div key={user.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-700">
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-8 h-8">
                      <AvatarImage src={user.avatar} />
                      <AvatarFallback className="bg-blue-600 text-white text-xs">
                        {user.username?.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium text-white">{user.username}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => sendFriendRequest(user.id)}
                    disabled={friendRequests.some(req =>
                      req.fromUserId === user.id || req.toUserId === user.id
                    )}
                  >
                    <UserPlus className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Список в зависимости от активной вкладки */}
          {activeTab === 'all' && (
            <div className="space-y-2">
              {filteredFriendships.map((friendship) => (
                <FriendItem
                  key={friendship.user.id}
                  friendship={friendship}
                  onRemove={() => removeFriend(friendship.user.id)}
                />
              ))}

              {filteredFriendships.length === 0 && (
                <div className="text-center text-gray-400 py-8">
                  <UserPlus className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Здесь появятся ваши друзья</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'online' && (
            <div className="space-y-2">
              {filteredFriendships.map((friendship) => (
                <FriendItem
                  key={friendship.user.id}
                  friendship={friendship}
                  onRemove={() => removeFriend(friendship.user.id)}
                />
              ))}

              {filteredFriendships.length === 0 && (
                <div className="text-center text-gray-400 py-8">
                  <Circle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Нет друзей в сети</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'pending' && (
            <div className="space-y-3">
              {/* Входящие запросы */}
              {incomingRequests.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-400 uppercase mb-2">
                    Входящие запросы — {incomingRequests.length}
                  </h4>
                  {incomingRequests.map((request) => (
                    <PendingRequestItem
                      key={request.id}
                      request={request}
                      type="incoming"
                      onAccept={() => acceptFriendRequest(request.id)}
                      onDecline={() => declineFriendRequest(request.id)}
                    />
                  ))}
                </div>
              )}

              {/* Исходящие запросы */}
              {outgoingRequests.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-400 uppercase mb-2 mt-4">
                    Исходящие запросы — {outgoingRequests.length}
                  </h4>
                  {outgoingRequests.map((request) => (
                    <PendingRequestItem
                      key={request.id}
                      request={request}
                      type="outgoing"
                      onCancel={() => {/* будет реализовано */}}
                    />
                  ))}
                </div>
              )}

              {incomingRequests.length === 0 && outgoingRequests.length === 0 && (
                <div className="text-center text-gray-400 py-8">
                  <UserPlus className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Нет ожидающих запросов</p>
                </div>
              )}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}

// Компонент элемента друга
interface FriendItemProps {
  friendship: any
  onRemove: () => void
}

function FriendItem({ friendship, onRemove }: FriendItemProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Закрытие dropdown при клике вне его
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  return (
    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-700 group">
      <div className="flex items-center space-x-3">
        <div className="relative">
          <Avatar className="w-8 h-8">
            <AvatarImage src={friendship.user.avatar} />
            <AvatarFallback className="bg-blue-600 text-white text-xs">
              {friendship.user.username?.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-gray-800 ${
            friendship.online ? 'bg-green-500' : 'bg-gray-500'
          }`} />
        </div>

        <div>
          <p className="text-sm font-medium text-white">
            {friendship.user.username}
          </p>
          <p className="text-xs text-gray-400">
            {friendship.online ? 'В сети' : 'Не в сети'}
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button variant="ghost" size="icon" className="w-8 h-8 text-gray-400 hover:text-white">
          <MessageCircle className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" className="w-8 h-8 text-gray-400 hover:text-white">
          <Phone className="w-4 h-4" />
        </Button>

        {/* Кастомный dropdown */}
        <div className="relative" ref={dropdownRef}>
          <Button
            variant="ghost"
            size="icon"
            className="w-8 h-8 text-gray-400 hover:text-white"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          >
            <MoreVertical className="w-4 h-4" />
          </Button>

          {isDropdownOpen && (
            <div className="absolute right-0 top-full mt-1 w-48 bg-gray-700 border border-gray-600 rounded-md shadow-lg z-10">
              <div className="py-1">
                <button
                  className="flex items-center w-full px-3 py-2 text-sm text-gray-300 hover:bg-gray-600 hover:text-white"
                  onClick={() => {
                    // Действие для написания сообщения
                    setIsDropdownOpen(false)
                  }}
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Написать сообщение
                </button>
                <button
                  className="flex items-center w-full px-3 py-2 text-sm text-gray-300 hover:bg-gray-600 hover:text-white"
                  onClick={() => {
                    // Действие для звонка
                    setIsDropdownOpen(false)
                  }}
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Позвонить
                </button>
                <button
                  className="flex items-center w-full px-3 py-2 text-sm text-gray-300 hover:bg-gray-600 hover:text-white"
                  onClick={() => {
                    // Действие для видеозвонка
                    setIsDropdownOpen(false)
                  }}
                >
                  <Video className="w-4 h-4 mr-2" />
                  Видеозвонок
                </button>
                <div className="border-t border-gray-600 my-1" />
                <button
                  className="flex items-center w-full px-3 py-2 text-sm text-red-500 hover:bg-gray-600 hover:text-red-400"
                  onClick={() => {
                    onRemove()
                    setIsDropdownOpen(false)
                  }}
                >
                  <X className="w-4 h-4 mr-2" />
                  Удалить из друзей
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Компонент запроса в друзья
interface PendingRequestItemProps {
  request: any
  type: 'incoming' | 'outgoing'
  onAccept?: () => void
  onDecline?: () => void
  onCancel?: () => void
}

function PendingRequestItem({ request, type, onAccept, onDecline, onCancel }: PendingRequestItemProps) {
  const user = type === 'incoming' ? request.fromUser : request.toUser

  return (
    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-700">
      <div className="flex items-center space-x-3">
        <Avatar className="w-10 h-10">
          <AvatarImage src={user?.avatar} />
          <AvatarFallback className="bg-blue-600 text-white">
            {user?.username?.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div>
          <p className="text-sm font-medium text-white">
            {user?.username}
          </p>
          <p className="text-xs text-gray-400">
            {type === 'incoming' ? 'Входящий запрос' : 'Исходящий запрос'}
          </p>
        </div>
      </div>

      <div className="flex space-x-2">
        {type === 'incoming' ? (
          <>
            <Button
              size="sm"
              className="bg-green-600 hover:bg-green-700"
              onClick={onAccept}
            >
              <Check className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-red-600 border-red-600 hover:bg-red-600 hover:text-white"
              onClick={onDecline}
            >
              <X className="w-4 h-4" />
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={onCancel}
          >
            Отменить
          </Button>
        )}
      </div>
    </div>
  )
}