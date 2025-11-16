'use client';

import { useCallback, useState } from 'react'

interface UseWebSocketReturn {
  sendMessage: (message: any) => void
  subscribeToChannel: (channelId: string) => void
  unsubscribeFromChannel: (channelId: string) => void
  sendTypingStart: (channelId: string) => void
  sendTypingStop: (channelId: string) => void
  isConnected: boolean
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error'
  socket: WebSocket | null
  sendVoiceMessage: (message: any) => void
  initializeVoiceSignaling: () => void
}

export function useWebSocket(): UseWebSocketReturn {
  const [isConnected] = useState(true)
  const [connectionStatus] = useState<'connected'>('connected')

  // Заглушки для всех методов
  const sendMessage = useCallback((message: any) => {
    console.log('📤 [MOCK] Send message:', message)
  }, [])

  const subscribeToChannel = useCallback((channelId: string) => {
    console.log('📡 [MOCK] Subscribe to channel:', channelId)
  }, [])

  const unsubscribeFromChannel = useCallback((channelId: string) => {
    console.log('📡 [MOCK] Unsubscribe from channel:', channelId)
  }, [])

  const sendTypingStart = useCallback((channelId: string) => {
    console.log('⌨️ [MOCK] Typing start in channel:', channelId)
  }, [])

  const sendTypingStop = useCallback((channelId: string) => {
    console.log('⌨️ [MOCK] Typing stop in channel:', channelId)
  }, [])

  const sendVoiceMessage = useCallback((message: any) => {
    console.log('🎤 [MOCK] Send voice message:', message.type)
  }, [])

  const initializeVoiceSignaling = useCallback(() => {
    console.log('🎧 [MOCK] Voice signaling initialized')
  }, [])

  return {
    sendMessage,
    subscribeToChannel,
    unsubscribeFromChannel,
    sendTypingStart,
    sendTypingStop,
    sendVoiceMessage,
    initializeVoiceSignaling,
    isConnected,
    connectionStatus,
    socket: null
  }
}