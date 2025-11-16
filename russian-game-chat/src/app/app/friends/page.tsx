'use client'

import { DiscordLayout } from '@/components/layout/discord-layout'

export default function FriendsPage() {
  return (
    <DiscordLayout showFriends={true}>
      <div className="flex-1 flex flex-col bg-gray-800">
        {/* Заголовок */}
        <div className="border-b border-gray-700 p-6">
          <h1 className="text-2xl font-bold text-white">Личные сообщения</h1>
          <p className="text-gray-400 mt-2">
            Общайтесь с друзьями и участниками сервера
          </p>
        </div>

        {/* Контент */}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="text-6xl mb-4">💬</div>
            <h2 className="text-xl font-bold text-white mb-2">
              Выберите диалог
            </h2>
            <p className="text-gray-400">
              Выберите друга из списка слева чтобы начать общение
            </p>
          </div>
        </div>
      </div>
    </DiscordLayout>
  )
}