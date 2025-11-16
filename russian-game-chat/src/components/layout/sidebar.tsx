// src/components/layout/sidebar.tsx
'use client'

import { useState } from 'react';
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LogOut, Plus, Settings, MessageCircle, Users } from 'lucide-react'
import Link from 'next/link'

interface SidebarProps {
  onSettingsOpen: () => void;
}

// Mock данные для серверов
const mockServers = [
  { id: '1', name: 'Главный', icon: null },
  { id: '2', name: 'Игры', icon: null },
  { id: '3', name: 'Музыка', icon: null },
  { id: '4', name: 'Разработка', icon: null }
];

export function Sidebar({ onSettingsOpen }: SidebarProps) {
  const { user, logout } = useAuthStore()

  // Используем mock данные вместо useChatStore
  const servers = mockServers;
  const [currentServer, setCurrentServer] = useState(mockServers[0]);

  const getUserInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  return (
    <div className="w-16 bg-gray-800 flex flex-col items-center py-4 space-y-4">
      {/* Серверы */}
      <div className="space-y-2">
        {servers.map((server) => (
          <Button
            key={server.id}
            variant="ghost"
            size="icon"
            className={`w-12 h-12 rounded-full transition-all ${
              currentServer?.id === server.id
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
            onClick={() => setCurrentServer(server)}
          >
            {server.icon ? (
              <img
                src={server.icon}
                alt={server.name}
                className="w-8 h-8 rounded-full"
              />
            ) : (
              <span className="font-semibold">
                {server.name.slice(0, 2).toUpperCase()}
              </span>
            )}
          </Button>
        ))}

        {/* Кнопка создания сервера */}
        <Button
          variant="ghost"
          size="icon"
          className="w-12 h-12 rounded-full bg-gray-700 text-green-500 hover:bg-green-600 hover:text-white"
        >
          <Plus className="w-5 h-5" />
        </Button>
      </div>

      {/* Нижняя часть - пользователь */}
      <div className="mt-auto space-y-2">
        {/* Кнопка друзей */}
        <Button
          variant="ghost"
          size="icon"
          className="text-gray-400 hover:text-white"
          asChild
        >
          <Link href="/friends">
            <Users className="w-5 h-5" />
          </Link>
        </Button>

        {/* Кнопка личных сообщений */}
        <Button
          variant="ghost"
          size="icon"
          className="text-gray-400 hover:text-white"
          asChild
        >
          <Link href="/friends">
            <MessageCircle className="w-5 h-5" />
          </Link>
        </Button>

        {/* Кнопка настроек */}
        <Button
          variant="ghost"
          size="icon"
          className="text-gray-400 hover:text-white"
          onClick={onSettingsOpen}
        >
          <Settings className="w-5 h-5" />
        </Button>

        {/* Профиль пользователя */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Avatar className="w-8 h-8">
                <AvatarImage src={user?.avatar} />
                <AvatarFallback className="bg-blue-600 text-white">
                  {getUserInitials(user?.username || 'U')}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 bg-gray-800 border-gray-700 text-white">
            <DropdownMenuLabel className="text-white">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium">{user?.username}</p>
                <p className="text-xs text-gray-400">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-gray-700" />
            <DropdownMenuItem
              className="text-gray-300 focus:bg-gray-700 focus:text-white cursor-pointer"
              onClick={onSettingsOpen}
            >
              <Settings className="w-4 h-4 mr-2" />
              Настройки
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-gray-700" />
            <DropdownMenuItem
              className="text-red-400 focus:bg-red-500 focus:text-white cursor-pointer"
              onClick={logout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Выйти
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}