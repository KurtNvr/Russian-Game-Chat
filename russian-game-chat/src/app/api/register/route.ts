import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { username, email, password } = await request.json();

    console.log('🔵 API Register attempt:', { username, email });

    // Здесь должна быть реальная логика:
    // - Проверка существующего пользователя
    // - Хеширование пароля
    // - Сохранение в базу данных

    // ВРЕМЕННЫЙ ОТВЕТ ДЛЯ ТЕСТИРОВАНИЯ:
    const mockUser = {
      id: 'user-' + Date.now(),
      username,
      email,
      status: 'online' as const
    };

    const mockToken = 'mock-jwt-token-' + Date.now();

    return NextResponse.json({
      user: mockUser,
      token: mockToken
    });

  } catch (error) {
    console.error('🔴 Registration API error:', error);
    return NextResponse.json(
      { error: 'Registration failed' },
      { status: 400 }
    );
  }
}