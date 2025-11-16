import { NextRequest, NextResponse } from 'next/server'
import { webSocketServer } from '@/lib/websocket/server';

// Этот файл нужен только для инициализации, реальные соединения обрабатываются через WebSocketServer
export async function GET() {
  return NextResponse.json({ message: 'WebSocket endpoint' });
}