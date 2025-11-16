import { NextRequest, NextResponse } from 'next/server'

// Простые интерфейсы для голосовых пользователей и каналов
interface VoiceUser {
  userId: string;
  channelId: string;
  socketId?: string;
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
}

interface VoiceChannel {
  id: string;
  serverId: string;
  name: string;
  participants: string[];
  userLimit?: number;
}

// In-memory хранилище (в продакшне заменить на Redis)
const voiceUsers = new Map<string, VoiceUser>();
const voiceChannels = new Map<string, VoiceChannel>();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { type, from, to, channelId, payload } = body;

    // Простая валидация пользователя (заглушка)
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Заглушка верификации токена
    const user = await verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Обработка разных типов сигналинговых сообщений
    switch (type) {
      case 'join':
        await handleJoinChannel(user.id, channelId, from);
        break;

      case 'leave':
        await handleLeaveChannel(user.id, channelId);
        break;

      case 'offer':
      case 'answer':
      case 'ice-candidate':
        await handleWebRTCMessage(user.id, type, to, channelId, payload);
        break;

      case 'mute':
      case 'deafen':
      case 'speaking':
        await handleUserStateUpdate(user.id, type, channelId, payload);
        break;

      default:
        console.log('📡 Unknown signaling type:', type);
    }

    return NextResponse.json({
      success: true,
      message: 'Signaling processed successfully',
      type,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('Voice signaling error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    endpoint: 'voice-signaling',
    status: 'active',
    description: 'WebRTC signaling endpoint for voice channels',
    stats: {
      totalUsers: voiceUsers.size,
      totalChannels: voiceChannels.size
    }
  });
}

// Вспомогательные функции
async function handleJoinChannel(userId: string, channelId: string, socketId: string) {
  console.log(`🎧 User ${userId} joining channel ${channelId}`);

  // Проверяем существование канала
  let channel = voiceChannels.get(channelId);
  if (!channel) {
    channel = {
      id: channelId,
      serverId: channelId.split('_')[0] || 'default',
      name: `Voice Channel ${channelId}`,
      participants: []
    };
    voiceChannels.set(channelId, channel);
  }

  // Проверяем лимит пользователей
  if (channel.userLimit && channel.participants.length >= channel.userLimit) {
    throw new Error('Channel is full');
  }

  // Покидаем предыдущий канал если есть
  const existingUser = voiceUsers.get(userId);
  if (existingUser?.channelId) {
    await handleLeaveChannel(userId, existingUser.channelId);
  }

  // Добавляем пользователя в канал
  const voiceUser: VoiceUser = {
    userId,
    socketId,
    channelId,
    isMuted: false,
    isDeafened: false,
    isSpeaking: false
  };

  voiceUsers.set(userId, voiceUser);
  channel.participants.push(userId);

  console.log(`✅ User ${userId} joined channel ${channelId}. Participants: ${channel.participants.length}`);
}

async function handleLeaveChannel(userId: string, channelId: string) {
  console.log(`🎧 User ${userId} leaving channel ${channelId}`);

  const channel = voiceChannels.get(channelId);
  if (!channel) return;

  // Удаляем пользователя из канала
  channel.participants = channel.participants.filter(id => id !== userId);
  voiceUsers.delete(userId);

  // Очищаем канал если он пустой
  if (channel.participants.length === 0) {
    voiceChannels.delete(channelId);
    console.log(`🗑️ Channel ${channelId} deleted (empty)`);
  } else {
    console.log(`✅ User ${userId} left channel ${channelId}. Remaining: ${channel.participants.length}`);
  }
}

async function handleWebRTCMessage(
  fromUserId: string,
  type: string,
  toUserId: string,
  channelId: string,
  payload: any
) {
  console.log(`📡 WebRTC ${type} from ${fromUserId} to ${toUserId}`);

  // Проверяем что оба пользователя в одном канале
  const fromUser = voiceUsers.get(fromUserId);
  const toUser = voiceUsers.get(toUserId);

  if (!fromUser || !toUser || fromUser.channelId !== toUser.channelId) {
    throw new Error('Users not in same channel');
  }

  // В реальном приложении здесь была бы пересылка WebRTC сообщения
  console.log(`✅ WebRTC ${type} forwarded from ${fromUserId} to ${toUserId}`);
}

async function handleUserStateUpdate(
  userId: string,
  type: string,
  channelId: string,
  payload: any
) {
  console.log(`👤 User ${userId} state update: ${type}`, payload);

  const user = voiceUsers.get(userId);
  if (!user || user.channelId !== channelId) return;

  // Обновляем состояние пользователя
  switch (type) {
    case 'mute':
      user.isMuted = payload.muted;
      break;
    case 'deafen':
      user.isDeafened = payload.deafened;
      break;
    case 'speaking':
      user.isSpeaking = payload.speaking;
      break;
  }

  console.log(`✅ User ${userId} ${type} updated to:`, payload);
}

// Функция верификации токена (заглушка)
async function verifyToken(token: string): Promise<any> {
  // В реальном приложении здесь была бы проверка JWT токена
  console.log('🔐 Token verification (stub)');
  return { id: 'user-' + Date.now(), username: 'test-user' };
}

// Вспомогательные функции для работы с WebSocket (заглушки)
function broadcastToChannel(channelId: string, message: any) {
  console.log(`📢 Broadcast to channel ${channelId}:`, message.type);
  // В реальном приложении здесь была бы интеграция с WebSocket сервером
}

function sendToUser(userId: string, message: any) {
  console.log(`📨 Send to user ${userId}:`, message.type);
  // В реальном приложении здесь была бы интеграция с WebSocket сервером
}

function sendToSocket(socketId: string, message: any) {
  console.log(`🔌 Send to socket ${socketId}:`, message.type);
  // В реальном приложении здесь была бы интеграция с WebSocket сервером
}