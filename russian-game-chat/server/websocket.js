const WebSocket = require('ws')
const jwt = require('jsonwebtoken')

const wss = new WebSocket.Server({ port: 3001 })

const channels = new Map() // channelId -> Set<clients>
const users = new Map()    // userId -> WebSocket
const voiceChannels = new Map() // channelId -> Set<userIds>
const voiceUsers = new Map() // userId -> { channelId, isMuted, isDeafened, isSpeaking }

wss.on('connection', (ws, request) => {
  // Извлекаем токен из query параметров
  const url = new URL(request.url, `http://${request.headers.host}`)
  const token = url.searchParams.get('token')

  if (!token) {
    ws.close()
    return
  }

  // Валидируем токен
  let userId
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    userId = decoded.userId
    users.set(userId, ws)
  } catch (error) {
    ws.close()
    return
  }

  console.log(`User ${userId} connected`)

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data)
      handleMessage(userId, message)
    } catch (error) {
      console.error('Error parsing message:', error)
    }
  })

  ws.on('close', () => {
    // Покидаем голосовые каналы при отключении
    const voiceUser = voiceUsers.get(userId)
    if (voiceUser && voiceUser.channelId) {
      handleLeaveVoiceChannel(userId, voiceUser.channelId)
    }

    users.delete(userId)
    voiceUsers.delete(userId)

    // Удаляем пользователя из всех текстовых каналов
    channels.forEach((clients, channelId) => {
      clients.delete(ws)
    })

    console.log(`User ${userId} disconnected`)
  })
})

function handleMessage(userId, message) {
  switch (message.type) {
    case 'SUBSCRIBE':
      subscribeToChannel(userId, message.data.channelId)
      break

    case 'UNSUBSCRIBE':
      unsubscribeFromChannel(userId, message.data.channelId)
      break

    case 'TYPING_START':
      broadcastToChannel(message.data.channelId, {
        type: 'TYPING_START',
        data: { userId, channelId: message.data.channelId }
      }, userId)
      break

    case 'TYPING_STOP':
      broadcastToChannel(message.data.channelId, {
        type: 'TYPING_STOP',
        data: { userId, channelId: message.data.channelId }
      }, userId)
      break

    // Голосовой сигналинг
    case 'VOICE_SIGNALING':
      handleVoiceSignaling(userId, message.data)
      break

    case 'VOICE_JOIN':
      handleJoinVoiceChannel(userId, message.data.channelId)
      break

    case 'VOICE_LEAVE':
      handleLeaveVoiceChannel(userId, message.data.channelId)
      break

    case 'VOICE_MUTE':
      handleVoiceMute(userId, message.data.muted)
      break

    case 'VOICE_DEAFEN':
      handleVoiceDeafen(userId, message.data.deafened)
      break

    case 'VOICE_SPEAKING':
      handleVoiceSpeaking(userId, message.data.speaking)
      break

    case 'SEND_NOTIFICATION':
      handleSendNotification(userId, message.data)
      break

    case 'MARK_NOTIFICATION_READ':
      handleMarkNotificationRead(userId, message.data.notificationId)
      break
  }
}

// Голосовые функции
function handleVoiceSignaling(userId, data) {
  const { to, channelId, signal } = data

  // Пересылаем сигнал целевому пользователю
  if (users.has(to)) {
    sendToUser(to, {
      type: 'VOICE_SIGNALING',
      data: {
        from: userId,
        channelId,
        signal
      }
    })
  }
}

function handleJoinVoiceChannel(userId, channelId) {
  // Проверяем существование канала
  if (!voiceChannels.has(channelId)) {
    voiceChannels.set(channelId, new Set())
  }

  const channel = voiceChannels.get(channelId)

  // Проверяем лимит пользователей (если есть)
  // if (channel.size >= maxUsers) { ... }

  // Покидаем предыдущий канал если есть
  const currentVoiceUser = voiceUsers.get(userId)
  if (currentVoiceUser && currentVoiceUser.channelId) {
    handleLeaveVoiceChannel(userId, currentVoiceUser.channelId)
  }

  // Добавляем пользователя в канал
  channel.add(userId)

  voiceUsers.set(userId, {
    channelId,
    isMuted: false,
    isDeafened: false,
    isSpeaking: false
  })

  // Уведомляем других участников канала
  broadcastToVoiceChannel(channelId, {
    type: 'VOICE_USER_JOINED',
    data: {
      userId,
      channelId
    }
  }, userId)

  // Отправляем новому пользователю список участников
  const participants = Array.from(channel).map(participantId => ({
    userId: participantId,
    ...voiceUsers.get(participantId)
  }))

  sendToUser(userId, {
    type: 'VOICE_CHANNEL_USERS',
    data: {
      channelId,
      participants
    }
  })

  console.log(`User ${userId} joined voice channel ${channelId}`)
}

function handleLeaveVoiceChannel(userId, channelId) {
  const channel = voiceChannels.get(channelId)
  if (!channel) return

  // Удаляем пользователя из канала
  channel.delete(userId)
  voiceUsers.delete(userId)

  // Уведомляем других участников
  broadcastToVoiceChannel(channelId, {
    type: 'VOICE_USER_LEFT',
    data: {
      userId,
      channelId
    }
  })

  // Очищаем канал если он пустой
  if (channel.size === 0) {
    voiceChannels.delete(channelId)
  }

  console.log(`User ${userId} left voice channel ${channelId}`)
}

function handleVoiceMute(userId, muted) {
  const voiceUser = voiceUsers.get(userId)
  if (!voiceUser) return

  voiceUser.isMuted = muted

  broadcastToVoiceChannel(voiceUser.channelId, {
    type: 'VOICE_USER_MUTE',
    data: {
      userId,
      muted
    }
  }, userId)
}

function handleVoiceDeafen(userId, deafened) {
  const voiceUser = voiceUsers.get(userId)
  if (!voiceUser) return

  voiceUser.isDeafened = deafened

  broadcastToVoiceChannel(voiceUser.channelId, {
    type: 'VOICE_USER_DEAFEN',
    data: {
      userId,
      deafened
    }
  }, userId)
}

function handleVoiceSpeaking(userId, speaking) {
  const voiceUser = voiceUsers.get(userId)
  if (!voiceUser) return

  voiceUser.isSpeaking = speaking

  broadcastToVoiceChannel(voiceUser.channelId, {
    type: 'VOICE_USER_SPEAKING',
    data: {
      userId,
      speaking
    }
  }, userId)
}

// Вспомогательные функции
function broadcastToVoiceChannel(channelId, message, excludeUserId = null) {
  const channel = voiceChannels.get(channelId)
  if (!channel) return

  channel.forEach(userId => {
    if (userId !== excludeUserId && users.has(userId)) {
      sendToUser(userId, message)
    }
  })
}

function sendToUser(userId, message) {
  const ws = users.get(userId)
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message))
  }
}

// Существующие функции (оставляем как есть)
function subscribeToChannel(userId, channelId) {
  const ws = users.get(userId)
  if (!ws) return

  if (!channels.has(channelId)) {
    channels.set(channelId, new Set())
  }

  channels.get(channelId).add(ws)
}

function unsubscribeFromChannel(userId, channelId) {
  const ws = users.get(userId)
  if (!ws || !channels.has(channelId)) return

  channels.get(channelId).delete(ws)
}

function broadcastToChannel(channelId, message, excludeUserId = null) {
  if (!channels.has(channelId)) return

  const messageStr = JSON.stringify(message)
  channels.get(channelId).forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(messageStr)
    }
  })
}

// Функция для отправки нового сообщения всем подписчикам канала
function broadcastNewMessage(channelId, message) {
  broadcastToChannel(channelId, {
    type: 'NEW_MESSAGE',
    data: message
  })
}

function handleSendNotification(userId, data) {
  const { to, notification } = data

  // Отправляем уведомление целевому пользователю
  if (users.has(to)) {
    sendToUser(to, {
      type: 'NOTIFICATION_RECEIVED',
      data: notification
    })
  }
}

function handleMarkNotificationRead(userId, notificationId) {
  // Обновляем статус уведомления в базе данных
  // (в реальном приложении здесь будет работа с БД)
  console.log(`User ${userId} marked notification ${notificationId} as read`)
}

module.exports = {
  wss,
  broadcastNewMessage,
  broadcastToVoiceChannel,
  sendToUser
}