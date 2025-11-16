import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // В реальном приложении здесь будет логика генерации TURN credentials
    // на основе пользовательской сессии

    const token = {
      token: `voice-token-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      iceServers: [
        {
          urls: process.env.NEXT_PUBLIC_TURN_SERVER,
          username: process.env.NEXT_PUBLIC_TURN_USERNAME,
          credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL
        },
        {
          urls: process.env.NEXT_PUBLIC_STUN_SERVER_1
        },
        {
          urls: process.env.NEXT_PUBLIC_STUN_SERVER_2
        }
      ],
      ttl: 3600, // 1 hour
      timestamp: Date.now()
    };

    return NextResponse.json(token);
  } catch (error) {
    console.error('Error generating voice token:', error);
    return NextResponse.json(
      { error: 'Failed to generate voice token' },
      { status: 500 }
    );
  }
}