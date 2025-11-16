// src/types/errors.ts

export const ERROR_CODES = {
  // Базовые ошибки
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  
  // Авторизация
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  INVALID_TOKEN: 'INVALID_TOKEN',
  
  // WebSocket
  WS_CONNECTION_FAILED: 'WS_CONNECTION_FAILED',
  WS_DISCONNECTED: 'WS_DISCONNECTED',
  WS_SEND_ERROR: 'WS_SEND_ERROR',
  
  // Чат
  CHANNEL_NOT_FOUND: 'CHANNEL_NOT_FOUND',
  MESSAGE_SEND_FAILED: 'MESSAGE_SEND_FAILED',
  MESSAGE_NOT_FOUND: 'MESSAGE_NOT_FOUND',
  
  // Голосовые каналы
  VOICE_CONNECTION_FAILED: 'VOICE_CONNECTION_FAILED',
  VOICE_DEVICE_ERROR: 'VOICE_DEVICE_ERROR',
  VOICE_PERMISSION_DENIED: 'VOICE_PERMISSION_DENIED',
  
  // Друзья
  FRIEND_REQUEST_FAILED: 'FRIEND_REQUEST_FAILED',
  FRIEND_NOT_FOUND: 'FRIEND_NOT_FOUND',
  
  // Файлы
  FILE_UPLOAD_FAILED: 'FILE_UPLOAD_FAILED',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
} as const

export type ErrorCode = typeof ERROR_CODES[keyof typeof ERROR_CODES]

// Создаем константы для конкретных групп ошибок
const AUTH_ERROR_CODES = [ERROR_CODES.UNAUTHORIZED, ERROR_CODES.FORBIDDEN, ERROR_CODES.INVALID_TOKEN] as const
const WS_ERROR_CODES = [ERROR_CODES.WS_CONNECTION_FAILED, ERROR_CODES.WS_DISCONNECTED, ERROR_CODES.WS_SEND_ERROR] as const

export type AuthErrorCode = typeof AUTH_ERROR_CODES[number]
export type WSErrorCode = typeof WS_ERROR_CODES[number]

export interface AppError {
  code: ErrorCode
  message: string
  details?: any
  timestamp: Date
  context?: string
}

export interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
  errorInfo?: React.ErrorInfo
}

// Вспомогательные типы для конкретных ошибок
export interface NetworkError extends AppError {
  code: typeof ERROR_CODES.NETWORK_ERROR
}

export interface AuthError extends AppError {
  code: AuthErrorCode
}

export interface WSError extends AppError {
  code: WSErrorCode
}

// Type guard функции для проверки типов ошибок
export const isNetworkError = (error: AppError): error is NetworkError =>
  error.code === ERROR_CODES.NETWORK_ERROR

export const isAuthError = (error: AppError): error is AuthError =>
  (AUTH_ERROR_CODES as readonly string[]).includes(error.code)

export const isWSError = (error: AppError): error is WSError =>
  (WS_ERROR_CODES as readonly string[]).includes(error.code)

// Альтернативная реализация с type assertion (более безопасная)
export const isAuthErrorAlt = (error: AppError): error is AuthError => {
  return error.code === ERROR_CODES.UNAUTHORIZED ||
         error.code === ERROR_CODES.FORBIDDEN ||
         error.code === ERROR_CODES.INVALID_TOKEN
}

export const isWSErrorAlt = (error: AppError): error is WSError => {
  return error.code === ERROR_CODES.WS_CONNECTION_FAILED ||
         error.code === ERROR_CODES.WS_DISCONNECTED ||
         error.code === ERROR_CODES.WS_SEND_ERROR
}

// Вспомогательные функции для создания ошибок
export const createAppError = (code: ErrorCode, message: string, details?: any): AppError => ({
  code,
  message,
  details,
  timestamp: new Date()
})

export const createAuthError = (code: AuthErrorCode, message: string, details?: any): AuthError => ({
  code,
  message,
  details,
  timestamp: new Date()
})

export const createWSError = (code: WSErrorCode, message: string, details?: any): WSError => ({
  code,
  message,
  details,
  timestamp: new Date()
})