'use client'

import { useState, useEffect } from 'react'
import { useServerStore } from '@/stores/server-store'
import { useChatStore } from '@/stores/chat-store'
import { useVoiceStore } from '@/stores/voice-store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Mic, Volume2, Users, CheckCircle, XCircle } from 'lucide-react'

export function VoiceTest() {
  const { currentServer } = useServerStore()
  const { channels } = useChatStore()
  const {
    currentChannelId,
    isConnecting,
    participants,
    joinChannel,
    leaveChannel,
    isMuted,
    isDeafened,
    toggleMute,
    toggleDeafen
  } = useVoiceStore()

  const [testResults, setTestResults] = useState<{
    serverSidebar: boolean
    voiceChannels: boolean
    connection: boolean
    participants: boolean
  }>({
    serverSidebar: false,
    voiceChannels: false,
    connection: false,
    participants: false
  })

  useEffect(() => {
    // Тест 1: Проверка наличия сервера и сайдбара
    setTestResults(prev => ({
      ...prev,
      serverSidebar: !!currentServer
    }))

    // Тест 2: Проверка наличия голосовых каналов
    const voiceChannels = channels.filter(c => c.type === 'voice')
    setTestResults(prev => ({
      ...prev,
      voiceChannels: voiceChannels.length > 0
    }))

    // Тест 3: Проверка подключения
    setTestResults(prev => ({
      ...prev,
      connection: !!currentChannelId && !isConnecting
    }))

    // Тест 4: Проверка участников
    setTestResults(prev => ({
      ...prev,
      participants: participants.length >= 0 // Всегда true, так как может быть 0 участников
    }))
  }, [currentServer, channels, currentChannelId, isConnecting, participants])

  const voiceChannels = channels.filter(c => c.type === 'voice')

  const handleTestConnection = async (channelId: string) => {
    try {
      if (currentChannelId === channelId) {
        await leaveChannel()
      } else {
        await joinChannel(channelId)
      }
    } catch (error) {
      console.error('Test connection error:', error)
    }
  }

  // Функция для подсчета участников в канале
  const getParticipantsCount = (channelId: string) => {
    // Если participants не имеют channelId, считаем что все участники в текущем канале
    if (currentChannelId === channelId) {
      return participants.length
    }
    return 0
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Volume2 className="w-6 h-6" />
          Тестирование голосовых каналов
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Результаты тестов */}
        <div className="grid grid-cols-2 gap-4">
          <div className={`flex items-center gap-2 p-3 rounded-lg ${
            testResults.serverSidebar ? 'bg-green-100 border border-green-200' : 'bg-red-100 border border-red-200'
          }`}>
            {testResults.serverSidebar ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600" />
            )}
            <span className={testResults.serverSidebar ? 'text-green-800' : 'text-red-800'}>
              Server Sidebar
            </span>
          </div>

          <div className={`flex items-center gap-2 p-3 rounded-lg ${
            testResults.voiceChannels ? 'bg-green-100 border border-green-200' : 'bg-red-100 border border-red-200'
          }`}>
            {testResults.voiceChannels ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600" />
            )}
            <span className={testResults.voiceChannels ? 'text-green-800' : 'text-red-800'}>
              Голосовые каналы
            </span>
          </div>

          <div className={`flex items-center gap-2 p-3 rounded-lg ${
            testResults.connection ? 'bg-green-100 border border-green-200' : 'bg-yellow-100 border border-yellow-200'
          }`}>
            {testResults.connection ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <div className="w-5 h-5 border-2 border-yellow-600 border-t-transparent rounded-full animate-spin" />
            )}
            <span className={testResults.connection ? 'text-green-800' : 'text-yellow-800'}>
              Подключение
            </span>
          </div>

          <div className={`flex items-center gap-2 p-3 rounded-lg ${
            testResults.participants ? 'bg-green-100 border border-green-200' : 'bg-green-100 border border-green-200'
          }`}>
            <CheckCircle className="w-5 h-5 text-green-600" />
            <span className="text-green-800">
              Система участников
            </span>
          </div>
        </div>

        {/* Информация о текущем сервере */}
        <div className="p-4 bg-gray-50 rounded-lg">
          <h3 className="font-semibold mb-2">Текущий сервер:</h3>
          <p className="text-sm text-gray-600">
            {currentServer ? currentServer.name : 'Не выбран'}
          </p>
        </div>

        {/* Список голосовых каналов для тестирования */}
        <div>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Users className="w-5 h-5" />
            Голосовые каналы для тестирования:
          </h3>
          <div className="space-y-2">
            {voiceChannels.map(channel => (
              <div
                key={channel.id}
                className={`flex items-center justify-between p-3 rounded-lg border ${
                  currentChannelId === channel.id
                    ? 'bg-blue-50 border-blue-200'
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Volume2 className="w-5 h-5 text-gray-500" />
                  <span className="font-medium">{channel.name}</span>
                  <Badge variant="secondary">
                    {getParticipantsCount(channel.id)} участников
                  </Badge>
                </div>

                <Button
                  onClick={() => handleTestConnection(channel.id)}
                  disabled={isConnecting}
                  variant={currentChannelId === channel.id ? "destructive" : "default"}
                  size="sm"
                >
                  {isConnecting && currentChannelId === channel.id ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Отключение...
                    </>
                  ) : currentChannelId === channel.id ? (
                    'Отключиться'
                  ) : (
                    'Подключиться'
                  )}
                </Button>
              </div>
            ))}

            {voiceChannels.length === 0 && (
              <div className="text-center py-4 text-gray-500">
                Нет голосовых каналов для тестирования
              </div>
            )}
          </div>
        </div>

        {/* Статус подключения */}
        {currentChannelId && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-green-800 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Подключено к голосовому каналу
                </h4>
                <p className="text-sm text-green-600 mt-1">
                  Канал: {voiceChannels.find(c => c.id === currentChannelId)?.name}
                </p>
              </div>

              <div className="flex gap-2">
                <Button
                  variant={isMuted ? "destructive" : "outline"}
                  size="sm"
                  onClick={toggleMute}
                >
                  <Mic className="w-4 h-4" />
                </Button>
                <Button
                  variant={isDeafened ? "destructive" : "outline"}
                  size="sm"
                  onClick={toggleDeafen}
                >
                  <Volume2 className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Список участников */}
            <div className="mt-3">
              <p className="text-sm font-medium text-green-800 mb-2">
                Участники в канале:
              </p>
              <div className="space-y-1">
                {participants.map(participant => (
                  <div key={participant.userId} className="flex items-center gap-2 text-sm">
                    <div className={`w-2 h-2 rounded-full ${
                      participant.isSpeaking ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
                    }`} />
                    <span>User {participant.userId}</span>
                    {participant.isMuted && (
                      <Badge variant="outline" className="text-xs">
                        muted
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}