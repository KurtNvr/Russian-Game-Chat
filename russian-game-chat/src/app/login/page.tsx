'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api-client'

export default function LoginPage() {
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('admin123')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)

  const router = useRouter()

  useEffect(() => {
    checkExistingAuth()
  }, [])

  const checkExistingAuth = async () => {
    try {
      console.log('🔍 Checking existing authentication...')

      // Проверяем есть ли токен в localStorage
      const token = localStorage.getItem('authToken')
      if (!token) {
        console.log('🔐 No token found in localStorage')
        setIsCheckingAuth(false)
        return
      }

      // ПРОВЕРЯЕМ ВАЛИДНОСТЬ ТОКЕНА ЧЕРЕЗ API
      const isValid = await apiClient.validateToken()

      if (isValid) {
        console.log('✅ Token is valid, redirecting to /app')
        router.push('/app')
      } else {
        // Токен невалидный - очищаем
        console.log('❌ Token is invalid, clearing storage')
        localStorage.removeItem('authToken')
        localStorage.removeItem('user')
        setIsCheckingAuth(false)
      }

    } catch (error) {
      console.log('🔐 Authentication check failed, clearing storage')
      // Очищаем невалидные данные
      localStorage.removeItem('authToken')
      localStorage.removeItem('user')
      setIsCheckingAuth(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (isCheckingAuth || isLoading) return

    setError('')
    setIsLoading(true)

    try {
      console.log('🔄 Attempting login...')

      const response = await apiClient.login({ username, password })
      console.log('✅ Login successful:', response)

      // Редирект после небольшой задержки
      setTimeout(() => {
        router.push('/app')
      }, 100)

    } catch (err: any) {
      console.error('❌ Login failed:', err)

      let errorMessage = err.message || 'Ошибка входа'

      if (err.message.includes('Failed to fetch')) {
        errorMessage = 'Не удалось подключиться к серверу. Убедитесь, что бэкенд запущен на localhost:8080'
      } else if (err.message.includes('401')) {
        errorMessage = 'Неверное имя пользователя или пароль'
      }

      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const clearStorageAndRetry = () => {
    localStorage.clear()
    sessionStorage.clear()
    window.location.reload()
  }

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>Проверка аутентификации...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-center mb-2">Russian Game Chat</h1>
        <p className="text-gray-600 text-center mb-6">Войдите в свой аккаунт</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-sm">
              <strong>Ошибка:</strong> {error}
              <button
                type="button"
                onClick={clearStorageAndRetry}
                className="block mt-2 text-blue-600 hover:underline text-xs"
              >
                Очистить кэш и попробовать снова
              </button>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Имя пользователя</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              disabled={isLoading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Пароль</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="flex items-center justify-center">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Вход...
              </div>
            ) : (
              'Войти'
            )}
          </button>
        </form>

        <div className="mt-6 p-3 bg-gray-50 rounded-md border">
          <p className="text-sm font-medium text-gray-700 mb-2">Тестовые учетные данные:</p>
          <div className="text-xs text-gray-600 space-y-1">
            <p><strong>Логин:</strong> admin</p>
            <p><strong>Пароль:</strong> admin123</p>
          </div>
        </div>

        <div className="mt-4 text-center text-sm text-gray-600">
          Нет аккаунта?{' '}
          <button
            type="button"
            onClick={() => router.push('/register')}
            className="text-blue-600 hover:underline"
            disabled={isLoading}
          >
            Зарегистрироваться
          </button>
        </div>
      </div>
    </div>
  )
}