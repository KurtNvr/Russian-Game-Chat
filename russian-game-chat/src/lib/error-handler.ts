import { AppError, ERROR_CODES, ErrorCode } from '@/types/errors'
import { useNotificationStore } from '@/stores/notification-store'

class ErrorHandler {
  private isProduction = process.env.NODE_ENV === 'production'

  // Основной метод обработки ошибок
  handleError(error: any, context?: string): AppError {
    const appError = this.normalizeError(error, context)

    // Логируем ошибку
    this.logError(appError)

    // Показываем пользователю (в development всегда, в production только клиентские ошибки)
    if (!this.isProduction || this.isClientError(appError.code)) {
      this.showUserError(appError)
    }

    // Отправляем в мониторинг (в production)
    if (this.isProduction) {
      this.reportError(appError)
    }

    return appError
  }

  // Нормализуем разные типы ошибок в стандартный формат
  private normalizeError(error: any, context?: string): AppError {
    let code: ErrorCode = ERROR_CODES.UNKNOWN_ERROR // Явно указываем тип
    let message = 'Произошла непредвиденная ошибка'
    let details = error

    if (error instanceof Error) {
      message = error.message

      // Определяем тип ошибки по сообщению
      if (error.message.includes('Network Error') || error.message.includes('Failed to fetch')) {
        code = ERROR_CODES.NETWORK_ERROR as ErrorCode
        message = 'Проблемы с подключением к интернету'
      } else if (error.message.includes('timeout')) {
        code = ERROR_CODES.TIMEOUT_ERROR as ErrorCode
        message = 'Превышено время ожидания'
      } else if (error.message.includes('401')) {
        code = ERROR_CODES.UNAUTHORIZED as ErrorCode
        message = 'Необходима авторизация'
      } else if (error.message.includes('403')) {
        code = ERROR_CODES.FORBIDDEN as ErrorCode
        message = 'Доступ запрещен'
      } else if (error.message.includes('500')) {
        code = ERROR_CODES.SERVER_ERROR as ErrorCode
        message = 'Ошибка на сервере'
      }
    } else if (typeof error === 'string') {
      message = error
    }

    // Добавляем контекст к сообщению
    if (context) {
      message = `${context}: ${message}`
    }

    return {
      code,
      message,
      details: this.sanitizeErrorDetails(details),
      timestamp: new Date(),
    }
  }

  // Очищаем чувствительные данные из деталей ошибки
  private sanitizeErrorDetails(details: any): any {
    if (!details) return details

    try {
      const detailsStr = JSON.stringify(details)
      const sanitized = detailsStr
        .replace(/(password|token|auth)=[^&]*/g, '$1=***')
        .replace(/"password":"[^"]*"/g, '"password":"***"')
        .replace(/"token":"[^"]*"/g, '"token":"***"')

      return JSON.parse(sanitized)
    } catch {
      return 'Не удалось обработать детали ошибки'
    }
  }

  // Логируем ошибку
  private logError(error: AppError): void {
    if (this.isProduction) {
      console.error('Production Error:', {
        code: error.code,
        message: error.message,
        timestamp: error.timestamp,
      })
    } else {
      console.error('Development Error:', error)
    }
  }

  // Показываем ошибку пользователю
  private showUserError(error: AppError): void {
    const notificationStore = useNotificationStore.getState()
    notificationStore.addNotification({
      type: 'system',
      title: this.getUserFriendlyTitle(error.code),
      message: error.message,
      data: { errorCode: error.code }
    })
  }

  // Отправляем ошибку в систему мониторинга
  private reportError(error: AppError): void {
    // Интеграция с Sentry, LogRocket и т.д.
    if (typeof window !== 'undefined' && (window as any).Sentry) {
      (window as any).Sentry.captureException(error)
    }

    // Отправка на свой сервер
    this.sendToErrorService(error)
  }

  private async sendToErrorService(error: AppError): Promise<void> {
    try {
      await fetch('/api/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...error,
          userAgent: navigator.userAgent,
          url: window.location.href,
        }),
      })
    } catch {
      // Игнорируем ошибки при отправке ошибок :)
    }
  }

  private getUserFriendlyTitle(code: ErrorCode): string {
    const titles: Record<ErrorCode, string> = {
      [ERROR_CODES.UNKNOWN_ERROR]: 'Произошла ошибка',
      [ERROR_CODES.NETWORK_ERROR]: 'Проблемы с подключением',
      [ERROR_CODES.TIMEOUT_ERROR]: 'Превышено время ожидания',
      [ERROR_CODES.SERVER_ERROR]: 'Ошибка сервера',
      [ERROR_CODES.UNAUTHORIZED]: 'Ошибка авторизации',
      [ERROR_CODES.FORBIDDEN]: 'Доступ запрещен',
      [ERROR_CODES.INVALID_TOKEN]: 'Неверный токен',
      [ERROR_CODES.WS_CONNECTION_FAILED]: 'Ошибка подключения',
      [ERROR_CODES.WS_DISCONNECTED]: 'Соединение потеряно',
      [ERROR_CODES.WS_SEND_ERROR]: 'Ошибка отправки',
      [ERROR_CODES.CHANNEL_NOT_FOUND]: 'Канал не найден',
      [ERROR_CODES.MESSAGE_SEND_FAILED]: 'Ошибка отправки',
      [ERROR_CODES.MESSAGE_NOT_FOUND]: 'Сообщение не найдено',
      [ERROR_CODES.VOICE_CONNECTION_FAILED]: 'Ошибка подключения к голосовому каналу',
      [ERROR_CODES.VOICE_DEVICE_ERROR]: 'Ошибка устройства',
      [ERROR_CODES.VOICE_PERMISSION_DENIED]: 'Доступ к микрофону запрещен',
      [ERROR_CODES.FRIEND_REQUEST_FAILED]: 'Ошибка запроса в друзья',
      [ERROR_CODES.FRIEND_NOT_FOUND]: 'Друг не найден',
      [ERROR_CODES.FILE_UPLOAD_FAILED]: 'Ошибка загрузки файла',
      [ERROR_CODES.FILE_TOO_LARGE]: 'Файл слишком большой',
      [ERROR_CODES.INVALID_FILE_TYPE]: 'Неверный тип файла',
    }

    return titles[code] || 'Произошла ошибка'
  }

  private isClientError(code: ErrorCode): boolean {
    const clientErrors: ErrorCode[] = [
      ERROR_CODES.NETWORK_ERROR,
      ERROR_CODES.TIMEOUT_ERROR,
      ERROR_CODES.UNAUTHORIZED,
      ERROR_CODES.FORBIDDEN,
      ERROR_CODES.INVALID_TOKEN,
      ERROR_CODES.WS_CONNECTION_FAILED,
      ERROR_CODES.WS_DISCONNECTED,
      ERROR_CODES.WS_SEND_ERROR,
      ERROR_CODES.CHANNEL_NOT_FOUND,
      ERROR_CODES.MESSAGE_SEND_FAILED,
      ERROR_CODES.MESSAGE_NOT_FOUND,
      ERROR_CODES.VOICE_CONNECTION_FAILED,
      ERROR_CODES.VOICE_DEVICE_ERROR,
      ERROR_CODES.VOICE_PERMISSION_DENIED,
      ERROR_CODES.FRIEND_REQUEST_FAILED,
      ERROR_CODES.FRIEND_NOT_FOUND,
      ERROR_CODES.FILE_UPLOAD_FAILED,
      ERROR_CODES.FILE_TOO_LARGE,
      ERROR_CODES.INVALID_FILE_TYPE,
    ]

    return clientErrors.includes(code)
  }
}

export const errorHandler = new ErrorHandler()