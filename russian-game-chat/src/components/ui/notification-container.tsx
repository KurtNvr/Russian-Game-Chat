'use client'

import { useNotificationStore } from '@/stores/notification-store'
import { Button } from '@/components/ui/button'
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react'
import { useEffect, useState } from 'react'

// Временный интерфейс для уведомлений
interface TempNotification {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message: string
}

export function NotificationContainer() {
  // Безопасное использование store
  const notificationStore = useNotificationStore()

  // Проверяем доступные свойства
  const notifications = 'notifications' in notificationStore
    ? (notificationStore as any).notifications as TempNotification[]
    : []

  const removeNotification = 'removeNotification' in notificationStore
    ? (notificationStore as any).removeNotification
    : (id: string) => { console.log('removeNotification not available:', id) }

  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    setIsVisible(notifications.length > 0)
  }, [notifications])

  if (!isVisible) return null

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />
      case 'info':
        return <Info className="w-5 h-5 text-blue-500" />
      default:
        return <Info className="w-5 h-5 text-gray-500" />
    }
  }

  const getBackgroundColor = (type: string) => {
    switch (type) {
      case 'success':
        return 'bg-green-50 border-green-200'
      case 'error':
        return 'bg-red-50 border-red-200'
      case 'warning':
        return 'bg-yellow-50 border-yellow-200'
      case 'info':
        return 'bg-blue-50 border-blue-200'
      default:
        return 'bg-gray-50 border-gray-200'
    }
  }

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`p-4 rounded-lg border shadow-lg transition-all duration-300 ${getBackgroundColor(
            notification.type
          )}`}
        >
          <div className="flex items-start space-x-3">
            {getIcon(notification.type)}
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 text-sm">
                {notification.title}
              </h4>
              <p className="text-gray-600 text-sm mt-1">
                {notification.message}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="w-6 h-6 p-0 hover:bg-transparent"
              onClick={() => removeNotification(notification.id)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}