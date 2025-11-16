package ru.discordapp.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import ru.discordapp.dto.WebRTCMessage;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class WebSocketService {

    @Lazy
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Проверяем, доступен ли STOMP messaging
     */
    private boolean isStompAvailable() {
        return messagingTemplate != null;
    }

    public void sendMessageToChannel(long channelId, Object message) {
        if (isStompAvailable()) {
            messagingTemplate.convertAndSend("/topic/channel/" + channelId, message);
        } else {
            log.warn("STOMP not available, message not sent to channel {}", channelId);
        }
    }

    // Дополнительный метод, если нужна отправка по String (для обратной совместимости)
    public void sendMessageToChannel(String channelId, Object message) {
        try {
            Long channelIdLong = Long.parseLong(channelId);
            sendMessageToChannel(channelIdLong, message);
        } catch (NumberFormatException e) {
            log.error("Invalid channel ID format: {}", channelId);
        }
    }

    // Новый метод для отправки сообщений конкретному пользователю
    public void sendMessageToUser(String username, Object message) {
        if (isStompAvailable()) {
            messagingTemplate.convertAndSendToUser(username, "/queue/notifications", message);
        } else {
            log.warn("STOMP not available, message not sent to user {}", username);
        }
    }

    /**
     * Отправка приватного сообщения конкретному пользователю
     */
    public void sendPrivateMessage(String username, String destination, Object message) {
        try {
            if (isStompAvailable()) {
                log.debug("Sending private message to user: {}, destination: {}, message: {}",
                        username, destination, message);
                messagingTemplate.convertAndSendToUser(username, destination, message);
            } else {
                log.warn("STOMP not available, private message not sent to user {}", username);
            }
        } catch (Exception e) {
            log.error("Error sending private message to user {}: {}", username, e.getMessage());
            throw new RuntimeException("Failed to send private message", e);
        }
    }

    /**
     * Отправка события в голосовой канал
     */
    public void sendVoiceChannelEvent(Long channelId, String eventType, String username) {
        try {
            Map<String, Object> event = new HashMap<>();
            event.put("type", eventType);
            event.put("channelId", channelId);
            event.put("username", username);
            event.put("timestamp", java.time.LocalDateTime.now().toString());

            String destination = "/topic/voice-channel/" + channelId;
            sendGlobalMessage(destination, event);

            log.debug("Voice channel event sent: channel={}, event={}, user={}",
                    channelId, eventType, username);
        } catch (Exception e) {
            log.error("Error sending voice channel event: {}", e.getMessage());
            throw new RuntimeException("Failed to send voice channel event", e);
        }
    }

    /**
     * Отправка нового сообщения в текстовый канал
     */
    public void sendNewMessageToChannel(Long channelId, Object message) {
        try {
            String destination = "/topic/channel/" + channelId;
            sendGlobalMessage(destination, message);

            log.debug("New message sent to channel: {}", channelId);
        } catch (Exception e) {
            log.error("Error sending message to channel {}: {}", channelId, e.getMessage());
            throw new RuntimeException("Failed to send message to channel", e);
        }
    }

    /**
     * Отправка события о наборе текста (typing indicator)
     */
    public void sendTypingIndicator(Long channelId, String username) {
        try {
            Map<String, Object> typingEvent = new HashMap<>();
            typingEvent.put("type", "TYPING");
            typingEvent.put("username", username);
            typingEvent.put("channelId", channelId);
            typingEvent.put("timestamp", java.time.LocalDateTime.now().toString());

            String destination = "/topic/channel/" + channelId + "/typing";
            sendGlobalMessage(destination, typingEvent);

            log.debug("Typing indicator sent for user {} in channel {}", username, channelId);
        } catch (Exception e) {
            log.error("Error sending typing indicator: {}", e.getMessage());
            throw new RuntimeException("Failed to send typing indicator", e);
        }
    }

    /**
     * Отправка сообщения в общий канал/топик
     */
    public void sendGlobalMessage(String destination, Object message) {
        try {
            if (isStompAvailable()) {
                log.debug("Sending global message to destination: {}, message: {}", destination, message);
                messagingTemplate.convertAndSend(destination, message);
            } else {
                log.warn("STOMP not available, global message not sent to {}", destination);
            }
        } catch (Exception e) {
            log.error("Error sending global message to {}: {}", destination, e.getMessage());
            throw new RuntimeException("Failed to send global message", e);
        }
    }

    public void notifyUser(String username, String message) {
        log.info("Sending notification to user: {}, message: {}", username, message);
        if (isStompAvailable()) {
            messagingTemplate.convertAndSendToUser(username, "/queue/notifications", message);
        } else {
            log.warn("STOMP not available, notification not sent to user {}", username);
        }
    }

    public void sendGlobalEvent(String eventType, String data) {
        log.info("Sending global event: {}, data: {}", eventType, data);
        if (isStompAvailable()) {
            Map<String, String> event = new HashMap<>();
            event.put("type", eventType);
            event.put("data", data);
            event.put("timestamp", java.time.LocalDateTime.now().toString());
            messagingTemplate.convertAndSend("/topic/events", event);
        } else {
            log.warn("STOMP not available, global event not sent: {}", eventType);
        }
    }

    public void sendChannelEvent(Long channelId, String eventType, String username) {
        log.info("Sending channel event: channel={}, event={}, user={}", channelId, eventType, username);
        if (isStompAvailable()) {
            Map<String, Object> event = new HashMap<>();
            event.put("type", eventType);
            event.put("channelId", channelId);
            event.put("username", username);
            event.put("timestamp", java.time.LocalDateTime.now().toString());
            messagingTemplate.convertAndSend("/topic/channel/" + channelId + "/events", event);
        } else {
            log.warn("STOMP not available, channel event not sent: {}", eventType);
        }
    }

    public void sendUserJoined(String username) {
        log.info("User joined: {}", username);
        if (isStompAvailable()) {
            Map<String, String> event = new HashMap<>();
            event.put("type", "USER_JOINED");
            event.put("username", username);
            event.put("timestamp", java.time.LocalDateTime.now().toString());
            messagingTemplate.convertAndSend("/topic/users", event);
        } else {
            log.warn("STOMP not available, user joined event not sent for {}", username);
        }
    }

    public void sendUserLeft(String username) {
        log.info("User left: {}", username);
        if (isStompAvailable()) {
            Map<String, String> event = new HashMap<>();
            event.put("type", "USER_LEFT");
            event.put("username", username);
            event.put("timestamp", java.time.LocalDateTime.now().toString());
            messagingTemplate.convertAndSend("/topic/users", event);
        } else {
            log.warn("STOMP not available, user left event not sent for {}", username);
        }
    }

    /**
     * Отправка системного уведомления пользователю
     */
    public void sendSystemNotification(String username, String message) {
        try {
            Map<String, Object> notification = new HashMap<>();
            notification.put("type", "SYSTEM_NOTIFICATION");
            notification.put("message", message);
            notification.put("timestamp", java.time.LocalDateTime.now().toString());

            sendPrivateMessage(username, "/queue/notifications", notification);

            log.debug("System notification sent to user: {}", username);
        } catch (Exception e) {
            log.error("Error sending system notification to user {}: {}", username, e.getMessage());
            throw new RuntimeException("Failed to send system notification", e);
        }
    }

    /**
     * Отправка сообщения конкретному пользователю по ID
     */
    public void sendToUser(Long userId, Object message) {
        try {
            String username = getUsernameById(userId);
            if (username != null) {
                sendPrivateMessage(username, "/queue/calls", message);
                log.debug("Message sent to user ID {} (username: {})", userId, username);
            } else {
                log.error("User not found with ID: {}", userId);
            }
        } catch (Exception e) {
            log.error("Error sending message to user ID {}: {}", userId, e.getMessage());
            throw new RuntimeException("Failed to send message to user", e);
        }
    }

    /**
     * Отправка WebRTC сообщения конкретному пользователю
     */
    public void sendWebRTCMessage(Long userId, WebRTCMessage message) {
        try {
            String username = getUsernameById(userId);
            if (username != null) {
                sendPrivateMessage(username, "/queue/webrtc", message);
                log.debug("WebRTC message sent to user ID {}: {}", userId, message.getType());
            } else {
                log.error("User not found with ID: {}", userId);
            }
        } catch (Exception e) {
            log.error("Error sending WebRTC message to user ID {}: {}", userId, e.getMessage());
            throw new RuntimeException("Failed to send WebRTC message", e);
        }
    }

    /**
     * Получение username по ID пользователя
     */
    private String getUsernameById(Long userId) {
        // В реальном приложении здесь должен быть вызов репозитория
        // Для простоты возвращаем ID как строку, но лучше получить из БД
        return userId != null ? userId.toString() : null;
    }

    /**
     * Отправка уведомления о звонке
     */
    public void sendCallNotification(Long userId, Long callerId, String callId) {
        try {
            Map<String, Object> notification = new HashMap<>();
            notification.put("type", "INCOMING_CALL");
            notification.put("callerId", callerId);
            notification.put("callId", callId);
            notification.put("timestamp", LocalDateTime.now().toString());

            sendToUser(userId, notification);
            log.info("Call notification sent to user {} from caller {}", userId, callerId);
        } catch (Exception e) {
            log.error("Error sending call notification to user {}: {}", userId, e.getMessage());
        }
    }
}