const WebSocket = require('ws');

class VoiceWebSocketServer {
  constructor(port = 3001) {
    this.port = port;
    this.server = new WebSocket.Server({ port });
    this.voiceChannels = new Map(); // channelId -> Set of users
    this.userConnections = new Map(); // userId -> { ws, channels, channelId }
    this.typingUsers = new Map(); // channelId -> Set of typing users
    this.userStatuses = new Map(); // userId -> { status, customStatus }

    this.setupServer();
    console.log(`🎧 Voice WebSocket Server running on port ${port}`);
  }

  setupServer() {
    this.server.on('connection', (ws, request) => {
      console.log('🔌 New voice connection');

      // Парсим токен из URL
      const url = new URL(request.url, `http://${request.headers.host}`);
      const token = url.searchParams.get('token');
      const userId = this.authenticateToken(token);

      if (!userId) {
        ws.close(1008, 'Invalid token');
        return;
      }

      // Инициализируем статус пользователя
      this.userStatuses.set(userId, {
        status: 'online',
        customStatus: '',
        lastSeen: new Date()
      });

      this.userConnections.set(userId, {
        ws,
        channels: new Set(),
        channelId: null,
        voiceChannelId: null
      });

      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(userId, message);
        } catch (error) {
          console.error('❌ Error parsing message:', error);
          this.sendError(ws, 'Invalid message format');
        }
      });

      ws.on('close', (code, reason) => {
        console.log(`🔌 Voice connection closed for user ${userId}:`, code, reason.toString());
        this.handleUserDisconnect(userId);
      });

      ws.on('error', (error) => {
        console.error(`❌ WebSocket error for user ${userId}:`, error);
      });

      // Отправляем приветственное сообщение
      this.send(ws, {
        type: 'VOICE_CONNECTED',
        data: {
          message: 'Voice signaling connected',
          userId,
          serverTime: Date.now()
        }
      });

      // Отправляем текущий статус
      this.send(ws, {
        type: 'USER_STATUS_UPDATED',
        data: {
          userId,
          status: 'online',
          customStatus: '',
          timestamp: Date.now()
        }
      });
    });
  }

  authenticateToken(token) {
    // В реальном приложении здесь должна быть проверка JWT токена
    if (token && token.startsWith('voice-token-')) {
      const parts = token.replace('voice-token-', '').split('-');
      return parts[0] || `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    return `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // ========== ОБРАБОТЧИКИ ДЛЯ ТЕКСТОВОГО ЧАТА ==========

  handleSubscribeChannel(userId, data) {
    const { channelId } = data;
    const userConn = this.userConnections.get(userId);

    if (userConn) {
      userConn.channelId = channelId;
      console.log(`📝 User ${userId} subscribed to channel ${channelId}`);

      this.send(userConn.ws, {
        type: 'CHANNEL_SUBSCRIBED',
        data: { channelId }
      });

      // Отправляем историю печатающих пользователей если есть
      if (this.typingUsers.has(channelId)) {
        const typingUsers = Array.from(this.typingUsers.get(channelId));
        typingUsers.forEach(typingUserId => {
          if (typingUserId !== userId) {
            this.send(userConn.ws, {
              type: 'USER_TYPING_START',
              data: {
                channelId,
                userId: typingUserId,
                username: this.getUsername(typingUserId),
                timestamp: Date.now()
              }
            });
          }
        });
      }
    }
  }

  handleUnsubscribeChannel(userId, data) {
    const userConn = this.userConnections.get(userId);

    if (userConn && userConn.channelId) {
      const previousChannelId = userConn.channelId;
      userConn.channelId = null;
      console.log(`📝 User ${userId} unsubscribed from channel ${previousChannelId}`);

      this.send(userConn.ws, {
        type: 'CHANNEL_UNSUBSCRIBED',
        data: { channelId: previousChannelId }
      });

      // Останавливаем печать при отписке от канала
      this.handleTypingStop(userId, { channelId: previousChannelId });
    }
  }

  handleTypingStart(userId, data) {
    const { channelId } = data;
    const userConn = this.userConnections.get(userId);

    if (!userConn || userConn.channelId !== channelId) return;

    // Добавляем пользователя в список печатающих
    if (!this.typingUsers.has(channelId)) {
      this.typingUsers.set(channelId, new Set());
    }
    this.typingUsers.get(channelId).add(userId);

    console.log(`⌨️ User ${userId} started typing in channel ${channelId}`);

    // Рассылаем уведомление всем подписанным на канал
    this.broadcastToChannelSubscribers(channelId, userId, {
      type: 'USER_TYPING_START',
      data: {
        channelId,
        userId,
        username: this.getUsername(userId),
        timestamp: Date.now()
      }
    });

    // Автоматически останавливаем печать через 5 секунд
    setTimeout(() => {
      if (this.typingUsers.has(channelId) && this.typingUsers.get(channelId).has(userId)) {
        this.handleTypingStop(userId, { channelId });
      }
    }, 5000);
  }

  handleTypingStop(userId, data) {
    const { channelId } = data;
    const userConn = this.userConnections.get(userId);

    if (!userConn) return;

    if (this.typingUsers.has(channelId)) {
      this.typingUsers.get(channelId).delete(userId);

      // Если в канале больше никто не печатает, удаляем канал
      if (this.typingUsers.get(channelId).size === 0) {
        this.typingUsers.delete(channelId);
      }

      console.log(`⌨️ User ${userId} stopped typing in channel ${channelId}`);

      // Рассылаем уведомление об остановке печати
      this.broadcastToChannelSubscribers(channelId, userId, {
        type: 'USER_TYPING_STOP',
        data: {
          channelId,
          userId,
          timestamp: Date.now()
        }
      });
    }
  }

  handleUpdateUserStatus(userId, data) {
    const { status, customStatus } = data;

    // Обновляем статус пользователя
    this.userStatuses.set(userId, {
      status,
      customStatus,
      lastSeen: new Date()
    });

    console.log(`🟢 User ${userId} status updated to: ${status}`);

    // Рассылаем обновление статуса всем подключенным пользователям
    this.broadcastToAllUsers(userId, {
      type: 'USER_STATUS_UPDATED',
      data: {
        userId,
        status,
        customStatus,
        timestamp: Date.now()
      }
    });
  }

  // ========== НОВЫЕ ОБРАБОТЧИКИ ДЛЯ СИСТЕМЫ ДРУЗЕЙ ==========

  handleFriendRequest(userId, data) {
    const { toUserId } = data;
    const targetConn = this.userConnections.get(toUserId);

    if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
      this.send(targetConn.ws, {
        type: 'FRIEND_REQUEST_RECEIVED',
        data: {
          fromUserId: userId,
          fromUsername: this.getUsername(userId),
          timestamp: Date.now()
        }
      });
      console.log(`🤝 Friend request sent from ${userId} to ${toUserId}`);
    } else {
      this.sendError(this.userConnections.get(userId)?.ws, 'User is offline');
    }
  }

  handleFriendRequestAccept(userId, data) {
    const { requestId, fromUserId } = data;
    const targetConn = this.userConnections.get(fromUserId);

    if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
      this.send(targetConn.ws, {
        type: 'FRIEND_REQUEST_ACCEPTED',
        data: {
          byUserId: userId,
          byUsername: this.getUsername(userId),
          requestId,
          timestamp: Date.now()
        }
      });
      console.log(`🤝 Friend request accepted by ${userId}`);
    }
  }

  handleFriendRequestDecline(userId, data) {
    const { requestId, fromUserId } = data;
    const targetConn = this.userConnections.get(fromUserId);

    if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
      this.send(targetConn.ws, {
        type: 'FRIEND_REQUEST_DECLINED',
        data: {
          byUserId: userId,
          byUsername: this.getUsername(userId),
          requestId,
          timestamp: Date.now()
        }
      });
      console.log(`🤝 Friend request declined by ${userId}`);
    }
  }

  handleFriendRemove(userId, data) {
    const { friendId } = data;
    const targetConn = this.userConnections.get(friendId);

    if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
      this.send(targetConn.ws, {
        type: 'FRIEND_REMOVED',
        data: {
          byUserId: userId,
          byUsername: this.getUsername(userId),
          timestamp: Date.now()
        }
      });
      console.log(`🤝 Friend removed by ${userId}`);
    }
  }

  // ========== ОБРАБОТЧИКИ ВИДЕОЗВОНКОВ ==========

  handleVideoCallInitiate(fromUserId, data) {
    const { toUserId, callId, hasVideo } = data;

    const targetConn = this.userConnections.get(toUserId);
    if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
      this.send(targetConn.ws, {
        type: 'VIDEO_CALL_INITIATED',
        data: {
          from: fromUserId,
          to: toUserId,
          callId,
          hasVideo,
          timestamp: Date.now()
        }
      });

      console.log(`📹 Video call initiated from ${fromUserId} to ${toUserId}`);
    } else {
      // Пользователь не в сети, отправляем ошибку
      this.sendError(this.userConnections.get(fromUserId)?.ws, 'User is offline');
    }
  }

  handleVideoCallAccept(fromUserId, data) {
    const { callId, toUserId } = data;

    const targetConn = this.userConnections.get(toUserId);
    if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
      this.send(targetConn.ws, {
        type: 'VIDEO_CALL_ACCEPTED',
        data: {
          from: fromUserId,
          to: toUserId,
          callId,
          timestamp: Date.now()
        }
      });

      console.log(`📹 Video call accepted by ${fromUserId}`);
    }
  }

  handleVideoCallReject(fromUserId, data) {
    const { callId, toUserId } = data;

    const targetConn = this.userConnections.get(toUserId);
    if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
      this.send(targetConn.ws, {
        type: 'VIDEO_CALL_REJECTED',
        data: {
          from: fromUserId,
          to: toUserId,
          callId,
          timestamp: Date.now()
        }
      });

      console.log(`📹 Video call rejected by ${fromUserId}`);
    }
  }

  handleVideoCallEnd(fromUserId, data) {
    const { callId, toUserId } = data;

    const targetConn = this.userConnections.get(toUserId);
    if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
      this.send(targetConn.ws, {
        type: 'VIDEO_CALL_ENDED',
        data: {
          from: fromUserId,
          to: toUserId,
          callId,
          timestamp: Date.now()
        }
      });

      console.log(`📹 Video call ended by ${fromUserId}`);
    }
  }

  // ========== ОСНОВНОЙ ОБРАБОТЧИК СООБЩЕНИЙ ==========

  handleMessage(userId, message) {
    console.log(`📨 Voice message from ${userId}:`, message.type);

    try {
      switch (message.type) {
        // Голосовые сообщения
        case 'join':
        case 'VOICE_JOIN':
          this.handleVoiceJoin(userId, message.channelId || message.data?.channelId);
          break;

        case 'leave':
        case 'VOICE_LEAVE':
          this.handleVoiceLeave(userId, message.channelId || message.data?.channelId);
          break;

        case 'mute':
        case 'VOICE_MUTE':
          this.handleVoiceMute(userId, message.channelId || message.data?.channelId, message.payload?.muted ?? message.data?.muted);
          break;

        case 'deafen':
        case 'VOICE_DEAFEN':
          this.handleVoiceDeafen(userId, message.channelId || message.data?.channelId, message.payload?.deafened ?? message.data?.deafened);
          break;

        case 'speaking':
        case 'VOICE_SPEAKING':
          this.handleVoiceSpeaking(userId, message.channelId || message.data?.channelId, message.payload?.speaking ?? message.data?.speaking);
          break;

        case 'ice-candidate':
        case 'VOICE_SIGNALING':
          this.handleVoiceSignaling(userId, message.data || message.payload);
          break;

        case 'offer':
          this.handleVoiceOffer(userId, message.data || message.payload);
          break;

        case 'answer':
          this.handleVoiceAnswer(userId, message.data || message.payload);
          break;

        // Видеозвонки
        case 'VIDEO_CALL_INITIATE':
          this.handleVideoCallInitiate(userId, message.data);
          break;

        case 'VIDEO_CALL_ACCEPT':
          this.handleVideoCallAccept(userId, message.data);
          break;

        case 'VIDEO_CALL_REJECT':
          this.handleVideoCallReject(userId, message.data);
          break;

        case 'VIDEO_CALL_END':
          this.handleVideoCallEnd(userId, message.data);
          break;

        // Текстовый чат и статусы
        case 'SUBSCRIBE_CHANNEL':
          this.handleSubscribeChannel(userId, message.data);
          break;

        case 'UNSUBSCRIBE_CHANNEL':
          this.handleUnsubscribeChannel(userId, message.data);
          break;

        case 'TYPING_START':
          this.handleTypingStart(userId, message.data);
          break;

        case 'TYPING_STOP':
          this.handleTypingStop(userId, message.data);
          break;

        case 'UPDATE_USER_STATUS':
          this.handleUpdateUserStatus(userId, message.data);
          break;

        // Система друзей
        case 'FRIEND_REQUEST':
          this.handleFriendRequest(userId, message.data);
          break;

        case 'FRIEND_REQUEST_ACCEPT':
          this.handleFriendRequestAccept(userId, message.data);
          break;

        case 'FRIEND_REQUEST_DECLINE':
          this.handleFriendRequestDecline(userId, message.data);
          break;

        case 'FRIEND_REMOVE':
          this.handleFriendRemove(userId, message.data);
          break;

        // Системные сообщения
        case 'PING':
          this.handlePing(userId);
          break;

        case 'GET_SERVER_STATS':
          this.handleGetServerStats(userId);
          break;

        default:
          console.warn('❌ Unknown message type:', message.type);
          this.sendError(this.userConnections.get(userId)?.ws, `Unknown message type: ${message.type}`);
      }
    } catch (error) {
      console.error('❌ Error handling message:', error);
      this.sendError(this.userConnections.get(userId)?.ws, 'Internal server error');
    }
  }

  // ========== ГОЛОСОВЫЕ КАНАЛЫ ==========

  handleVoiceJoin(userId, channelId) {
    const userConn = this.userConnections.get(userId);
    if (!userConn) return;

    // Выходим из предыдущего голосового канала если есть
    if (userConn.voiceChannelId) {
      this.handleVoiceLeave(userId, userConn.voiceChannelId);
    }

    // Добавляем пользователя в канал
    if (!this.voiceChannels.has(channelId)) {
      this.voiceChannels.set(channelId, new Set());
    }

    this.voiceChannels.get(channelId).add(userId);
    userConn.channels.add(channelId);
    userConn.voiceChannelId = channelId;

    console.log(`🎧 User ${userId} joined voice channel ${channelId}`);

    // Уведомляем всех участников канала о новом пользователе
    this.broadcastToChannel(channelId, userId, {
      type: 'user-joined',
      from: userId,
      channelId: channelId,
      timestamp: Date.now()
    });

    // Отправляем текущий список участников новому пользователю
    const participants = Array.from(this.voiceChannels.get(channelId) || [])
      .map(uid => ({
        userId: uid,
        username: this.getUsername(uid),
        isMuted: false,
        isDeafened: false,
        isSpeaking: false
      }));

    this.send(userConn.ws, {
      type: 'channel-users',
      data: {
        channelId,
        participants
      }
    });
  }

  handleVoiceLeave(userId, channelId) {
    const userConn = this.userConnections.get(userId);
    if (!userConn) return;

    // Удаляем пользователя из канала
    if (this.voiceChannels.has(channelId)) {
      this.voiceChannels.get(channelId).delete(userId);

      // Если канал пустой, удаляем его
      if (this.voiceChannels.get(channelId).size === 0) {
        this.voiceChannels.delete(channelId);
      }
    }

    userConn.channels.delete(channelId);
    userConn.voiceChannelId = null;

    console.log(`🎧 User ${userId} left voice channel ${channelId}`);

    // Уведомляем всех участников канала
    this.broadcastToChannel(channelId, userId, {
      type: 'user-left',
      from: userId,
      channelId: channelId,
      timestamp: Date.now()
    });
  }

  handleVoiceMute(userId, channelId, muted) {
    console.log(`🔇 User ${userId} ${muted ? 'muted' : 'unmuted'} in channel ${channelId}`);

    this.broadcastToChannel(channelId, userId, {
      type: 'user-muted',
      from: userId,
      channelId: channelId,
      payload: { muted },
      timestamp: Date.now()
    });
  }

  handleVoiceDeafen(userId, channelId, deafened) {
    console.log(`🔈 User ${userId} ${deafened ? 'deafened' : 'undeafened'} in channel ${channelId}`);

    this.broadcastToChannel(channelId, userId, {
      type: 'user-deafened',
      from: userId,
      channelId: channelId,
      payload: { deafened },
      timestamp: Date.now()
    });
  }

  handleVoiceSpeaking(userId, channelId, speaking) {
    this.broadcastToChannel(channelId, userId, {
      type: 'user-speaking',
      from: userId,
      channelId: channelId,
      payload: { speaking },
      timestamp: Date.now()
    });
  }

  handleVoiceSignaling(fromUserId, data) {
    const { to, channelId, signal, candidate } = data;

    // Пересылаем сигнальное сообщение целевому пользователю
    const targetConn = this.userConnections.get(to);
    if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
      this.send(targetConn.ws, {
        type: signal ? 'offer' : candidate ? 'ice-candidate' : 'signaling',
        from: fromUserId,
        to: to,
        channelId: channelId,
        payload: signal || candidate ? { sdp: signal, candidate } : data,
        timestamp: Date.now()
      });
    }
  }

  handleVoiceOffer(fromUserId, data) {
    const { to, channelId, sdp } = data;

    const targetConn = this.userConnections.get(to);
    if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
      this.send(targetConn.ws, {
        type: 'offer',
        from: fromUserId,
        to: to,
        channelId: channelId,
        payload: { sdp },
        timestamp: Date.now()
      });
    }
  }

  handleVoiceAnswer(fromUserId, data) {
    const { to, channelId, sdp } = data;

    const targetConn = this.userConnections.get(to);
    if (targetConn && targetConn.ws.readyState === WebSocket.OPEN) {
      this.send(targetConn.ws, {
        type: 'answer',
        from: fromUserId,
        to: to,
        channelId: channelId,
        payload: { sdp },
        timestamp: Date.now()
      });
    }
  }

  // ========== СИСТЕМНЫЕ ОБРАБОТЧИКИ ==========

  handlePing(userId) {
    const userConn = this.userConnections.get(userId);
    if (userConn) {
      this.send(userConn.ws, {
        type: 'PONG',
        data: { timestamp: Date.now() }
      });
    }
  }

  handleGetServerStats(userId) {
    const userConn = this.userConnections.get(userId);
    if (userConn) {
      this.send(userConn.ws, {
        type: 'SERVER_STATS',
        data: this.getServerStats()
      });
    }
  }

  handleUserDisconnect(userId) {
    const userConn = this.userConnections.get(userId);
    if (!userConn) return;

    // Удаляем пользователя из всех голосовых каналов
    userConn.channels.forEach(channelId => {
      this.handleVoiceLeave(userId, channelId);
    });

    // Удаляем из всех списков печатающих
    this.typingUsers.forEach((users, channelId) => {
      if (users.has(userId)) {
        users.delete(userId);
        if (users.size === 0) {
          this.typingUsers.delete(channelId);
        }
      }
    });

    // Обновляем статус пользователя
    this.userStatuses.set(userId, {
      status: 'offline',
      customStatus: '',
      lastSeen: new Date()
    });

    // Уведомляем о выходе пользователя
    this.broadcastToAllUsers(userId, {
      type: 'USER_STATUS_UPDATED',
      data: {
        userId,
        status: 'offline',
        customStatus: '',
        timestamp: Date.now()
      }
    });

    this.userConnections.delete(userId);
    console.log(`👋 User ${userId} completely disconnected`);
  }

  // ========== ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ ==========

  broadcastToChannel(channelId, excludeUserId, message) {
    const channelUsers = this.voiceChannels.get(channelId);
    if (!channelUsers) return;

    channelUsers.forEach(userId => {
      if (userId !== excludeUserId) {
        const userConn = this.userConnections.get(userId);
        if (userConn && userConn.ws.readyState === WebSocket.OPEN) {
          this.send(userConn.ws, message);
        }
      }
    });
  }

  broadcastToChannelSubscribers(channelId, excludeUserId, message) {
    this.userConnections.forEach((userConn, userId) => {
      if (userId !== excludeUserId && userConn.channelId === channelId) {
        if (userConn.ws.readyState === WebSocket.OPEN) {
          this.send(userConn.ws, message);
        }
      }
    });
  }

  broadcastToAllUsers(excludeUserId, message) {
    this.userConnections.forEach((userConn, userId) => {
      if (userId !== excludeUserId && userConn.ws.readyState === WebSocket.OPEN) {
        this.send(userConn.ws, message);
      }
    });
  }

  getUsername(userId) {
    // В реальном приложении здесь должен быть запрос к базе данных
    return `User${userId.split('-')[1] || 'Unknown'}`;
  }

  send(ws, message) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(message));
      } catch (error) {
        console.error('❌ Error sending message:', error);
      }
    }
  }

  sendError(ws, error) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      this.send(ws, {
        type: 'error',
        data: { error }
      });
    }
  }

  getServerStats() {
    return {
      totalConnections: this.userConnections.size,
      voiceChannels: this.voiceChannels.size,
      totalVoiceUsers: Array.from(this.voiceChannels.values()).reduce((acc, users) => acc + users.size, 0),
      typingChannels: this.typingUsers.size,
      userStatuses: Object.fromEntries(this.userStatuses)
    };
  }
}

// Запуск сервера
const voiceServer = new VoiceWebSocketServer(3001);

// Экспорт для использования в других модулях
module.exports = VoiceWebSocketServer;

// Обработка graceful shutdown
process.on('SIGINT', () => {
  console.log('🛑 Shutting down Voice WebSocket server...');
  voiceServer.server.close(() => {
    console.log('✅ Voice WebSocket server stopped');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('🛑 Shutting down Voice WebSocket server...');
  voiceServer.server.close(() => {
    console.log('✅ Voice WebSocket server stopped');
    process.exit(0);
  });
});