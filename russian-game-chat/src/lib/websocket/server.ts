import { WebSocketServer as WSWebSocketServer, WebSocket } from 'ws';
import { NextApiRequest } from 'next';
import { verifyToken } from '@/lib/auth'; // Ваша существующая аутентификация

export interface AuthenticatedWebSocket extends WebSocket {
  userId?: string;
  isAlive?: boolean;
}

export class WebSocketServer {
  private wss: WSWebSocketServer | null = null;
  private clients: Map<string, AuthenticatedWebSocket> = new Map();

  constructor() {
    // Server будет создан при первом запросе
  }

  initialize(server: any) {
    if (this.wss) return;

    this.wss = new WSWebSocketServer({
      server,
      path: '/api/ws'
    });

    this.setupEventHandlers();
    console.log('WebSocket server initialized');
  }

  private setupEventHandlers() {
    if (!this.wss) return;

    this.wss.on('connection', async (ws: AuthenticatedWebSocket, request: NextApiRequest) => {
      try {
        // Аутентификация через query параметры или headers
        const token = new URL(request.url!, `http://${request.headers.host}`).searchParams.get('token');

        if (!token) {
          ws.close(1008, 'Authentication required');
          return;
        }

        const user = await verifyToken(token);
        if (!user) {
          ws.close(1008, 'Invalid token');
          return;
        }

        ws.userId = user.id;
        ws.isAlive = true;

        // Сохраняем соединение
        this.clients.set(user.id, ws);

        console.log(`User ${user.id} connected to WebSocket`);

        // Отправляем приветственное сообщение
        this.sendToUser(user.id, {
          type: 'connected',
          payload: { message: 'WebSocket connected successfully' }
        });

        // Настройка обработчиков сообщений
        ws.on('message', (data: Buffer) => {
          this.handleMessage(ws, data.toString());
        });

        ws.on('pong', () => {
          ws.isAlive = true;
        });

        ws.on('close', () => {
          if (ws.userId) {
            this.clients.delete(ws.userId);
            console.log(`User ${ws.userId} disconnected`);

            // Уведомляем о выходе из голосовых каналов
            this.handleUserDisconnect(ws.userId);
          }
        });

        ws.on('error', (error) => {
          console.error('WebSocket error:', error);
        });

      } catch (error) {
        console.error('WebSocket connection error:', error);
        ws.close(1008, 'Connection error');
      }
    });

    // Health check каждые 30 секунд
    setInterval(() => {
      this.wss?.clients.forEach((ws: AuthenticatedWebSocket) => {
        if (!ws.isAlive) {
          ws.terminate();
          return;
        }

        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);
  }

  private handleMessage(ws: AuthenticatedWebSocket, data: string) {
    try {
      const message = JSON.parse(data);

      switch (message.type) {
        case 'voice_signaling':
          this.handleVoiceSignaling(ws, message.payload);
          break;

        case 'ping':
          ws.send(JSON.stringify({ type: 'pong' }));
          break;

        case 'chat_message':
          // Ваша существующая логика чата
          break;

        default:
          console.warn('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Message handling error:', error);
    }
  }

  private handleVoiceSignaling(ws: AuthenticatedWebSocket, message: any) {
    const { type, to, channelId, payload } = message;

    // Пересылаем сигналинг целевому пользователю
    if (to && this.clients.has(to)) {
      this.sendToUser(to, {
        type: 'voice_signaling',
        payload: {
          ...message,
          from: ws.userId
        }
      });
    } else if (type === 'join' || type === 'leave') {
      // Широковещательные сообщения для канала
      this.broadcastToChannel(channelId, {
        type: `user_${type}ed`,
        from: ws.userId,
        channelId,
        payload: {
          userId: ws.userId,
          ...payload
        }
      }, ws.userId);
    }
  }

  private handleUserDisconnect(userId: string) {
    // Уведомляем всех о отключении пользователя
    this.broadcastToAll({
      type: 'user_disconnected',
      payload: { userId }
    });
  }

  // Public methods для отправки сообщений
  sendToUser(userId: string, message: any) {
    const client = this.clients.get(userId);
    if (client && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  }

  broadcastToChannel(channelId: string, message: any, excludeUserId?: string) {
    // В реальном приложении здесь будет логика определения кто в канале
    // Пока отправляем всем кроме исключённого пользователя
    this.broadcastToAll(message, excludeUserId);
  }

  broadcastToAll(message: any, excludeUserId?: string) {
    this.clients.forEach((client, userId) => {
      if (userId !== excludeUserId && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  getClient(userId: string): AuthenticatedWebSocket | undefined {
    return this.clients.get(userId);
  }

  getConnectedUsers(): string[] {
    return Array.from(this.clients.keys());
  }
}

// Singleton instance
export const webSocketServer = new WebSocketServer();