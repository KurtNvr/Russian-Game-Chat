// components/auth/login-form.tsx - УЛУЧШЕННАЯ ВЕРСИЯ

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api-client'
import { ConnectionChecker } from '@/lib/connection-checker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function LoginForm() {
  const [username, setUsername] = useState('admin') // предзаполняем для тестирования
  const [password, setPassword] = useState('admin123') // предзаполняем для тестирования
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking')

  const router = useRouter()

  // Проверяем статус бэкенда при загрузке компонента
  useEffect(() => {
    checkBackendStatus()
  }, [])

  const checkBackendStatus = async () => {
    try {
      const status = await ConnectionChecker.checkBackendStatus()
      setBackendStatus(status.isAvailable ? 'online' : 'offline')

      if (!status.isAvailable) {
        setError(`Бэкенд недоступен: ${status.message}`)
      }
    } catch (error) {
      setBackendStatus('offline')
      setError('Не удалось проверить статус бэкенда')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      console.log('🔄 Attempting login...')

      // Проверяем бэкенд перед логином
      if (backendStatus === 'offline') {
        await checkBackendStatus()
      }

      // Используем apiClient напрямую
      const response = await apiClient.login({ username, password })

      console.log('✅ Login successful:', response)

      // Перенаправляем на главную страницу приложения
      router.push('/app')

    } catch (err: any) {
      console.error('❌ Login failed:', err)

      let errorMessage = err.message || 'Неверное имя пользователя или пароль'

      // Более конкретные сообщения об ошибках
      if (err.message.includes('Failed to fetch')) {
        errorMessage = 'Не удалось подключиться к серверу. Убедитесь, что бэкенд запущен на localhost:8080'
      } else if (err.message.includes('401')) {
        errorMessage = 'Неверное имя пользователя или пароль'
      } else if (err.message.includes('404')) {
        errorMessage = 'Эндпоинт не найден. Проверьте правильность URL бэкенда'
      }

      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const testConnection = async () => {
    setIsLoading(true)
    setError('')
    try {
      const status = await ConnectionChecker.checkBackendStatus()
      setBackendStatus(status.isAvailable ? 'online' : 'offline')
      setError(status.isAvailable ? '✅ Бэкенд доступен!' : `❌ ${status.message}`)
    } catch (error) {
      setBackendStatus('offline')
      setError('Ошибка при проверке подключения')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Вход в аккаунт</CardTitle>
        <CardDescription className="text-center">
          Введите ваши учетные данные для входа
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Статус бэкенда */}
        <div className={`mb-4 p-3 rounded text-sm ${
          backendStatus === 'online' ? 'bg-green-500/10 border border-green-500 text-green-500' :
          backendStatus === 'offline' ? 'bg-red-500/10 border border-red-500 text-red-500' :
          'bg-yellow-500/10 border border-yellow-500 text-yellow-500'
        }`}>
          <div className="flex items-center justify-between">
            <span>
              Статус бэкенда: {' '}
              {backendStatus === 'online' && '✅ Онлайн'}
              {backendStatus === 'offline' && '❌ Офлайн'}
              {backendStatus === 'checking' && '🔄 Проверка...'}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={testConnection}
              disabled={isLoading}
            >
              Проверить
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-500/10 border border-red-500 text-red-500 p-3 rounded text-sm">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="username">Имя пользователя</Label>
            <Input
              id="username"
              type="text"
              placeholder="admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Пароль</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <div className="text-sm text-gray-500 bg-gray-100 dark:bg-gray-800 p-3 rounded">
            <p><strong>Тестовые учетные данные:</strong></p>
            <p>Логин: <code>admin</code></p>
            <p>Пароль: <code>admin123</code></p>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isLoading || backendStatus === 'offline'}
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Вход...
              </>
            ) : (
              'Войти'
            )}
          </Button>
        </form>

        <div className="mt-4 text-center text-sm">
          Нет аккаунта?{' '}
          <button
            type="button"
            onClick={() => router.push('/register')}
            className="text-blue-500 hover:underline"
            disabled={isLoading}
          >
            Зарегистрироваться
          </button>
        </div>
      </CardContent>
    </Card>
  )
}