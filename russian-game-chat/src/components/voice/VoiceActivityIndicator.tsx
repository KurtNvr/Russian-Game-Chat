'use client'

import { useEffect, useState } from 'react'
import { useVoiceStore } from '@/stores/voice-store'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react'

export function VoiceActivityIndicator() {
  const { participants, currentChannelId } = useVoiceStore()
  const [speakingUsers, setSpeakingUsers] = useState<Set<string>>(new Set())

  useEffect(() => {
    const handleSpeakingChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ userId?: string; speaking: boolean }>
      const { userId, speaking } = customEvent.detail

      setSpeakingUsers(prev => {
        const newSet = new Set(prev)
        if (userId) {
          if (speaking) {
            newSet.add(userId)
          } else {
            newSet.delete(userId)
          }
        }
        return newSet
      })
    }

    window.addEventListener('voice:speakingchange', handleSpeakingChange)

    return () => {
      window.removeEventListener('voice:speakingchange', handleSpeakingChange)
    }
  }, [])

  if (!currentChannelId || participants.length === 0) {
    return null
  }

  const speakingParticipants = participants.filter(p =>
    speakingUsers.has(p.userId) && p.isSpeaking
  )

  return (
    <div className="fixed bottom-20 right-4 z-50">
      <div className="bg-gray-800 rounded-lg p-3 shadow-lg border border-gray-700 min-w-48">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-white">
            Активность в голосовом канале
          </span>
          <Badge variant="secondary" className="bg-green-500">
            {speakingParticipants.length}
          </Badge>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto">
          {participants.map(participant => {
            const isSpeaking = speakingUsers.has(participant.userId) && participant.isSpeaking
            const user = { // В реальности из стора пользователей
              id: participant.userId,
              username: `User${participant.userId}`,
              avatar: null
            }

            return (
              <div
                key={participant.userId}
                className={`flex items-center justify-between p-2 rounded-md transition-all ${
                  isSpeaking
                    ? 'bg-green-500/20 border border-green-500/30'
                    : 'bg-gray-700/50'
                }`}
              >
                <div className="flex items-center space-x-2 flex-1 min-w-0">
                  <div className="relative">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.avatar || ''} />
                      <AvatarFallback className="text-xs">
                        {user.username.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>

                    {/* Анимированный индикатор активности */}
                    {isSpeaking && (
                      <div className="absolute -top-1 -right-1">
                        <div className="h-3 w-3 bg-green-500 rounded-full animate-ping" />
                        <div className="h-3 w-3 bg-green-500 rounded-full absolute top-0 left-0" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate text-white">
                      {user.username}
                    </p>
                    <p className="text-xs text-gray-400 truncate">
                      {isSpeaking ? 'Говорит' : participant.isMuted ? 'Заглушен' : 'В сети'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-1">
                  {participant.isMuted ? (
                    <MicOff className="h-4 w-4 text-red-500" />
                  ) : (
                    <Mic className="h-4 w-4 text-green-500" />
                  )}

                  {participant.isDeafened && (
                    <VolumeX className="h-4 w-4 text-orange-500" />
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Визуализатор аудио для текущего пользователя */}
        <CurrentUserAudioVisualizer />
      </div>
    </div>
  )
}

// Компонент визуализатора аудио для текущего пользователя
function CurrentUserAudioVisualizer() {
  const [audioLevel, setAudioLevel] = useState(0)
  const { isMuted } = useVoiceStore()

  useEffect(() => {
    const handleAudioLevel = (event: Event) => {
      const customEvent = event as CustomEvent<{ level: number }>
      setAudioLevel(customEvent.detail.level)
    }

    window.addEventListener('voice:audiblevel', handleAudioLevel)

    return () => {
      window.removeEventListener('voice:audiblevel', handleAudioLevel)
    }
  }, [])

  if (isMuted) return null

  return (
    <div className="mt-3 pt-3 border-t border-gray-700">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-gray-400">Ваш микрофон</span>
        <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
      </div>

      <div className="flex items-end justify-between h-8 gap-1">
        {Array.from({ length: 10 }).map((_, i) => {
          const height = audioLevel > i * 10 ? Math.random() * 100 : 20
          return (
            <div
              key={i}
              className="flex-1 bg-green-500 rounded-t transition-all duration-100"
              style={{
                height: `${Math.max(20, height)}%`,
                opacity: audioLevel > i * 10 ? 1 : 0.3
              }}
            />
          )
        })}
      </div>
    </div>
  )
}