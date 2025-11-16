'use client'

import React from 'react'
import { ErrorBoundaryState } from '@/types/errors'
import { Button } from '@/components/ui/button'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ComponentType<{ error: Error; resetError: () => void }>
}

// Исправляем состояние - используем правильный тип
interface ErrorBoundaryComponentState {
  hasError: boolean
  error?: Error
  errorInfo?: React.ErrorInfo
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryComponentState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryComponentState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error Boundary caught an error:', error, errorInfo)

    // Логируем ошибку
    if (typeof window !== 'undefined') {
      const { errorHandler } = require('@/lib/error-handler')
      errorHandler.handleError(error, 'React Error Boundary')
    }

    // Сохраняем информацию об ошибке для отображения
    this.setState({ errorInfo })
  }

  resetError = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined })
  }

  reloadPage = () => {
    window.location.reload()
  }

  goHome = () => {
    window.location.href = '/'
  }

  render() {
    if (this.state.hasError) {
      // Кастомный fallback
      if (this.props.fallback) {
        const FallbackComponent = this.props.fallback
        return <FallbackComponent error={this.state.error!} resetError={this.resetError} />
      }

      // Стандартный fallback UI
      return (
        <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>

            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Что-то пошло не так
            </h1>

            <p className="text-gray-600 mb-6">
              Произошла непредвиденная ошибка. Мы уже работаем над ее исправлением.
            </p>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="text-left mb-4 bg-gray-100 p-3 rounded text-sm">
                <summary className="cursor-pointer font-medium">Детали ошибки (Dev)</summary>
                <pre className="mt-2 whitespace-pre-wrap text-red-600">
                  {this.state.error.stack}
                </pre>
                {this.state.errorInfo && (
                  <pre className="mt-2 whitespace-pre-wrap text-gray-600">
                    {this.state.errorInfo.componentStack}
                  </pre>
                )}
              </details>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button onClick={this.resetError} className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4" />
                Попробовать снова
              </Button>

              <Button onClick={this.reloadPage} variant="outline" className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4" />
                Перезагрузить страницу
              </Button>

              <Button onClick={this.goHome} variant="outline" className="flex items-center gap-2">
                <Home className="w-4 h-4" />
                На главную
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}