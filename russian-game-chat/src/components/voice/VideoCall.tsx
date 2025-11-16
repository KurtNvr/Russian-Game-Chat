'use client'

import { useState, useEffect, useRef } from 'react'
import { useVoiceStore } from '@/stores/voice-store'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Users,
  MoreVertical
} from 'lucide-react'

interface VideoCallProps {
  isOpen: boolean
  onClose: () => void
}

export function VideoCall({ isOpen, onClose }: VideoCallProps) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStreams, setRemoteStreams] = useState<any[]>([])
  const [isVideoEnabled, setIsVideoEnabled] = useState(true)
  const [isAudioEnabled, setIsAudioEnabled] = useState(true)
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (isOpen && localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [isOpen, localStream])

  useEffect(() => {
    const handleLocalStream = (event: Event) => {
      const customEvent = event as CustomEvent<{ stream: MediaStream }>
      setLocalStream(customEvent.detail.stream)
    }

    const handleRemoteStream = (event: Event) => {
      const customEvent = event as CustomEvent<{ stream: any }>
      setRemoteStreams(prev => [...prev, customEvent.detail.stream])
    }

    window.addEventListener('video:localstream', handleLocalStream)
    window.addEventListener('video:remotestream', handleRemoteStream)

    return () => {
      window.removeEventListener('video:localstream', handleLocalStream)
      window.removeEventListener('video:remotestream', handleRemoteStream)
    }
  }, [])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <Card className="w-full max-w-6xl h-full max-h-[90vh] bg-gray-900 border-gray-700">
        <CardContent className="p-0 h-full flex flex-col">
          {/* Заголовок */}
          <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <div className="flex items-center space-x-3">
              <Video className="h-5 w-5 text-green-500" />
              <div>
                <h3 className="font-semibold text-white">Видеозвонок</h3>
                <p className="text-sm text-gray-400">
                  {remoteStreams.length + 1} участников
                </p>
              </div>
            </div>

            <Button variant="ghost" size="icon" onClick={onClose}>
              <PhoneOff className="h-4 w-4" />
            </Button>
          </div>

          {/* Видео контейнер */}
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 p-4 overflow-auto">
            {/* Локальное видео */}
            <div className="relative bg-gray-800 rounded-lg overflow-hidden">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              />

              <div className="absolute bottom-3 left-3 bg-black/50 rounded-lg px-2 py-1">
                <span className="text-white text-sm">Вы</span>
              </div>

              {!isVideoEnabled && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                  <Avatar className="h-20 w-20">
                    <AvatarFallback className="text-2xl">
                      You
                    </AvatarFallback>
                  </Avatar>
                </div>
              )}
            </div>

            {/* Удаленные видео */}
            {remoteStreams.map((stream, index) => (
              <RemoteVideoView
                key={stream.id}
                stream={stream}
                index={index}
              />
            ))}

            {/* Заглушки для ожидающих участников */}
            {remoteStreams.length === 0 && (
              <div className="flex items-center justify-center bg-gray-800 rounded-lg">
                <div className="text-center">
                  <Users className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400">Ожидание участников...</p>
                </div>
              </div>
            )}
          </div>

          {/* Контролы */}
          <div className="p-4 border-t border-gray-700">
            <div className="flex items-center justify-center space-x-4">
              <Button
                variant={isAudioEnabled ? "secondary" : "destructive"}
                size="lg"
                className="rounded-full w-12 h-12 p-0"
                onClick={() => setIsAudioEnabled(!isAudioEnabled)}
              >
                {isAudioEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
              </Button>

              <Button
                variant={isVideoEnabled ? "secondary" : "destructive"}
                size="lg"
                className="rounded-full w-12 h-12 p-0"
                onClick={() => setIsVideoEnabled(!isVideoEnabled)}
              >
                {isVideoEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
              </Button>

              <Button
                variant="destructive"
                size="lg"
                className="rounded-full w-16 h-16 p-0"
                onClick={onClose}
              >
                <PhoneOff className="h-6 w-6" />
              </Button>

              <Button
                variant="secondary"
                size="lg"
                className="rounded-full w-12 h-12 p-0"
              >
                <MoreVertical className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function RemoteVideoView({ stream, index }: { stream: any; index: number }) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (videoRef.current && stream.stream) {
      videoRef.current.srcObject = stream.stream
    }
  }, [stream])

  return (
    <div className="relative bg-gray-800 rounded-lg overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full h-full object-cover"
      />

      <div className="absolute bottom-3 left-3 bg-black/50 rounded-lg px-2 py-1">
        <span className="text-white text-sm">
          {stream.userId || `Участник ${index + 1}`}
        </span>
      </div>

      {!stream.isVideoEnabled && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
          <Avatar className="h-20 w-20">
            <AvatarFallback className="text-2xl">
              {stream.userId?.charAt(0) || 'U'}
            </AvatarFallback>
          </Avatar>
        </div>
      )}
    </div>
  )
}