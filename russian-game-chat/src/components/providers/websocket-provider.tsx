'use client'

import { createContext, useContext, useEffect, ReactNode } from 'react'
import { useWebSocket } from '@/hooks/use-websocket'

const WebSocketContext = createContext<ReturnType<typeof useWebSocket> | null>(null)

export function useWebSocketContext() {
  const context = useContext(WebSocketContext)
  if (!context) {
    throw new Error('useWebSocketContext must be used within WebSocketProvider')
  }
  return context
}

interface WebSocketProviderProps {
  children: ReactNode
}

export function WebSocketProvider({ children }: WebSocketProviderProps) {
  const websocket = useWebSocket()

  return (
    <WebSocketContext.Provider value={websocket}>
      {children}
    </WebSocketContext.Provider>
  )
}