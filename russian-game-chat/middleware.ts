// middleware.ts - ОБНОВЛЕННАЯ ВЕРСИЯ

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Получаем токен из разных возможных мест
  const token = request.cookies.get('token')?.value
  const authToken = request.cookies.get('authToken')?.value
  const localStorageToken = request.headers.get('x-auth-token') // эмулируем localStorage

  console.log('🛡️ Middleware check:', {
    pathname,
    hasCookieToken: !!token,
    hasAuthToken: !!authToken,
    hasLocalStorageToken: !!localStorageToken
  })

  // Публичные маршруты
  const publicPaths = ['/login', '/register', '/_next', '/favicon.ico']
  const isPublicPath = publicPaths.some(path =>
    pathname === path || pathname.startsWith(path)
  )

  // ВРЕМЕННО для тестирования: разрешаем доступ ко всем маршрутам
  // Позже добавим нормальную проверку аутентификации
  if (pathname === '/login' || pathname === '/register') {
    return NextResponse.next()
  }

  // Разрешаем доступ ко всем остальным маршрутам
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}