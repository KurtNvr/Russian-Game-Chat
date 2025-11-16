package ru.discordapp.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class VoiceWebSocketHandler extends TextWebSocketHandler {

    private final Map<String, WebSocketSession> voiceSessions = new ConcurrentHashMap<>();
    private final Map<String, String> userSessions = new ConcurrentHashMap<>(); // userId -> sessionId
    private final Map<String, String> sessionUsers = new ConcurrentHashMap<>(); // sessionId -> userId
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String sessionId = session.getId();
        voiceSessions.put(sessionId, session);

        // Извлекаем токен из параметров
        String token = extractTokenFromSession(session);
        String userId = token != null ? "user-" + Math.abs(token.hashCode() % 1000) : "demo-user";

        userSessions.put(userId, sessionId);
        sessionUsers.put(sessionId, userId);

        System.out.println("🎧 Voice WebSocket connected - User: " + userId + ", Session: " + sessionId);

        // ОТПРАВЛЯЕМ ПРОСТОЕ ПОДТВЕРЖДЕНИЕ ПОДКЛЮЧЕНИЯ
        Map<String, Object> welcomeMessage = Map.of(
                "type", "connected",
                "message", "Voice WebSocket connected successfully",
                "userId", userId,
                "sessionId", sessionId,
                "timestamp", System.currentTimeMillis()
        );

        sendJsonMessage(session, welcomeMessage);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String payload = message.getPayload();
        String sessionId = session.getId();
        String userId = sessionUsers.get(sessionId);

        System.out.println("🎧 Received voice message from " + userId + ": " + payload);

        try {
            JsonNode jsonNode = objectMapper.readTree(payload);

            if (!jsonNode.has("type")) {
                sendError(session, "Message type is required");
                return;
            }

            String messageType = jsonNode.get("type").asText();
            String fromUser = jsonNode.has("from") ? jsonNode.get("from").asText() : userId;

            // ПРОСТАЯ ОБРАБОТКА ОСНОВНЫХ ТИПОВ СООБЩЕНИЙ
            switch (messageType) {
                case "join":
                    handleSimpleJoin(session, jsonNode, fromUser);
                    break;
                case "leave":
                    handleSimpleLeave(session, jsonNode, fromUser);
                    break;
                case "offer":
                case "answer":
                case "ice-candidate":
                    handleSimpleWebRTC(session, jsonNode, messageType, fromUser);
                    break;
                default:
                    // ЭХО ДЛЯ ТЕСТИРОВАНИЯ
                    sendJsonMessage(session, Map.of(
                            "type", "echo",
                            "originalType", messageType,
                            "from", fromUser,
                            "timestamp", System.currentTimeMillis()
                    ));
            }

        } catch (Exception e) {
            System.err.println("🎧 Error processing voice message: " + e.getMessage());
            sendError(session, "Failed to process message");
        }
    }

    private void handleSimpleJoin(WebSocketSession session, JsonNode jsonNode, String fromUser) {
        String channelId = jsonNode.has("channelId") ? jsonNode.get("channelId").asText() : "default";

        System.out.println("🎧 User " + fromUser + " joining channel: " + channelId);

        // ПОДТВЕРЖДЕНИЕ УСПЕШНОГО ПОДКЛЮЧЕНИЯ
        sendJsonMessage(session, Map.of(
                "type", "join-success",
                "channelId", channelId,
                "message", "Successfully joined voice channel",
                "timestamp", System.currentTimeMillis()
        ));

        // УВЕДОМЛЕНИЕ ДРУГИМ ПОЛЬЗОВАТЕЛЯМ (демо)
        broadcastToAllExcept(fromUser, Map.of(
                "type", "user-joined",
                "userId", fromUser,
                "channelId", channelId,
                "timestamp", System.currentTimeMillis()
        ));
    }

    private void handleSimpleLeave(WebSocketSession session, JsonNode jsonNode, String fromUser) {
        String channelId = jsonNode.has("channelId") ? jsonNode.get("channelId").asText() : "default";

        System.out.println("🎧 User " + fromUser + " leaving channel: " + channelId);

        sendJsonMessage(session, Map.of(
                "type", "leave-success",
                "channelId", channelId,
                "message", "Successfully left voice channel",
                "timestamp", System.currentTimeMillis()
        ));

        // УВЕДОМЛЕНИЕ ДРУГИМ ПОЛЬЗОВАТЕЛЯМ
        broadcastToAllExcept(fromUser, Map.of(
                "type", "user-left",
                "userId", fromUser,
                "channelId", channelId,
                "timestamp", System.currentTimeMillis()
        ));
    }

    private void handleSimpleWebRTC(WebSocketSession session, JsonNode jsonNode, String messageType, String fromUser) {
        String toUser = jsonNode.has("to") ? jsonNode.get("to").asText() : null;

        if (toUser != null && !toUser.isEmpty()) {
            boolean delivered = forwardToUser(toUser, jsonNode.toString());
            if (delivered) {
                System.out.println("✅ " + messageType + " delivered to: " + toUser);
            } else {
                sendError(session, "User not available: " + toUser);
            }
        } else {
            // ЕСЛИ НЕТ ПОЛУЧАТЕЛЯ - ОТПРАВЛЯЕМ ВСЕМ (для тестирования)
            broadcastToAllExcept(fromUser, objectMapper.convertValue(jsonNode, Map.class));
        }
    }

    private void broadcastToAllExcept(String excludeUserId, Map<String, Object> message) {
        voiceSessions.forEach((sessionId, session) -> {
            String sessionUserId = sessionUsers.get(sessionId);
            if (sessionUserId != null && !sessionUserId.equals(excludeUserId) && session.isOpen()) {
                sendJsonMessage(session, message);
            }
        });
    }

    private void handleVoiceProtocolMessage(WebSocketSession session, JsonNode jsonNode,
                                            String messageType, String fromUser) {
        JsonNode dataNode = jsonNode.has("data") ? jsonNode.get("data") : jsonNode;
        String channelId = dataNode.has("channelId") ? dataNode.get("channelId").asText() : null;
        String toUser = dataNode.has("to") ? dataNode.get("to").asText() : null;

        System.out.println("🎧 Voice protocol - Type: " + messageType + ", From: " + fromUser +
                ", Channel: " + channelId + ", To: " + toUser);

        switch (messageType) {
            case "VOICE_JOIN":
                handleVoiceJoin(session, channelId, fromUser);
                break;
            case "VOICE_LEAVE":
                handleVoiceLeave(session, channelId, fromUser);
                break;
            case "VOICE_SIGNALING_OFFER":
            case "VOICE_SIGNALING_ANSWER":
            case "VOICE_SIGNALING_ICE_CANDIDATE":
                forwardSignalingMessage(session, jsonNode, messageType, fromUser, toUser, channelId);
                break;
            case "VOICE_MUTE":
            case "VOICE_DEAFEN":
            case "VOICE_SPEAKING":
                broadcastVoiceStatus(session, jsonNode, messageType, fromUser, channelId);
                break;
            default:
                System.out.println("🎧 Unknown voice protocol message: " + messageType);
                sendError(session, "Unknown voice protocol message type: " + messageType);
        }
    }

    private void handleWebRTCMessage(WebSocketSession session, JsonNode jsonNode,
                                     String messageType, String fromUser) {
        String toUser = jsonNode.has("to") ? jsonNode.get("to").asText() : null;
        String channelId = jsonNode.has("channelId") ? jsonNode.get("channelId").asText() : null;

        System.out.println("🎧 WebRTC message - Type: " + messageType + ", From: " + fromUser +
                ", To: " + toUser + ", Channel: " + channelId);

        switch (messageType) {
            case "join":
                handleVoiceJoin(session, channelId, fromUser);
                break;
            case "leave":
                handleVoiceLeave(session, channelId, fromUser);
                break;
            case "offer":
            case "answer":
            case "ice-candidate":
                forwardWebRTCMessage(session, jsonNode, messageType, fromUser, toUser, channelId);
                break;
            default:
                // Эхо для тестирования неизвестных сообщений
                sendJsonMessage(session, Map.of(
                        "type", "echo",
                        "receivedType", messageType,
                        "from", fromUser,
                        "originalMessage", jsonNode.toString(),
                        "timestamp", System.currentTimeMillis()
                ));
        }
    }

    private void handleVoiceJoin(WebSocketSession session, String channelId, String fromUser) {
        System.out.println("🎧 User " + fromUser + " joining voice channel: " + channelId);

        // Уведомляем других пользователей в канале
        broadcastToChannel(channelId, fromUser, Map.of(
                "type", "VOICE_USER_JOINED",
                "from", "server",
                "data", Map.of(
                        "userId", fromUser,
                        "channelId", channelId,
                        "timestamp", System.currentTimeMillis()
                )
        ));

        // Подтверждение присоединившемуся пользователю
        sendJsonMessage(session, Map.of(
                "type", "VOICE_JOIN_SUCCESS",
                "channelId", channelId,
                "message", "Successfully joined voice channel",
                "timestamp", System.currentTimeMillis()
        ));
    }

    private void handleVoiceLeave(WebSocketSession session, String channelId, String fromUser) {
        System.out.println("🎧 User " + fromUser + " leaving voice channel: " + channelId);

        // Уведомляем других пользователей в канале
        broadcastToChannel(channelId, fromUser, Map.of(
                "type", "VOICE_USER_LEFT",
                "from", "server",
                "data", Map.of(
                        "userId", fromUser,
                        "channelId", channelId,
                        "timestamp", System.currentTimeMillis()
                )
        ));

        // Подтверждение покинувшему пользователю
        sendJsonMessage(session, Map.of(
                "type", "VOICE_LEAVE_SUCCESS",
                "channelId", channelId,
                "message", "Successfully left voice channel",
                "timestamp", System.currentTimeMillis()
        ));
    }

    private void forwardSignalingMessage(WebSocketSession session, JsonNode jsonNode,
                                         String messageType, String fromUser, String toUser, String channelId) {
        if (toUser != null && !toUser.isEmpty()) {
            // Персональная пересылка конкретному пользователю
            forwardToUser(toUser, jsonNode.toString());
            System.out.println("✅ Voice signaling forwarded to user: " + toUser);
        } else if (channelId != null && !channelId.isEmpty()) {
            // Бродкаст всем в канале (кроме отправителя)
            broadcastToChannel(channelId, fromUser, objectMapper.convertValue(jsonNode, Map.class));
            System.out.println("📢 Voice signaling broadcast to channel: " + channelId);
        } else {
            sendError(session, "No target user or channel specified for signaling message");
        }
    }

    private void forwardWebRTCMessage(WebSocketSession session, JsonNode jsonNode,
                                      String messageType, String fromUser, String toUser, String channelId) {
        if (toUser != null && !toUser.isEmpty()) {
            // Персональная пересылка конкретному пользователю
            forwardToUser(toUser, jsonNode.toString());
            System.out.println("✅ WebRTC " + messageType + " forwarded to user: " + toUser);
        } else {
            sendError(session, "No target user specified for WebRTC message");
        }
    }

    private void broadcastVoiceStatus(WebSocketSession session, JsonNode jsonNode,
                                      String messageType, String fromUser, String channelId) {
        if (channelId != null && !channelId.isEmpty()) {
            // Бродкаст статуса всем в канале
            broadcastToChannel(channelId, fromUser, objectMapper.convertValue(jsonNode, Map.class));
            System.out.println("📢 Voice status " + messageType + " broadcast to channel: " + channelId);
        } else {
            sendError(session, "No channel specified for voice status");
        }
    }

    private void handlePrivateCall(WebSocketSession session, JsonNode jsonNode,
                                   String messageType, String fromUser) {
        String toUser = jsonNode.has("to") ? jsonNode.get("to").asText() : null;
        String callId = jsonNode.has("callId") ? jsonNode.get("callId").asText() : null;

        System.out.println("📞 Private call - Type: " + messageType + ", From: " + fromUser + ", To: " + toUser);

        if (toUser != null && !toUser.isEmpty()) {
            boolean delivered = forwardToUser(toUser, jsonNode.toString());

            if (delivered) {
                // Подтверждение отправителю
                sendJsonMessage(session, Map.of(
                        "type", "call-delivered",
                        "to", toUser,
                        "callId", callId,
                        "timestamp", System.currentTimeMillis()
                ));
                System.out.println("✅ Call message delivered to user: " + toUser);
            } else {
                sendError(session, "Target user not available: " + toUser);
            }
        } else {
            sendError(session, "No target user specified for call");
        }
    }

    private boolean forwardToUser(String toUser, String message) {
        String targetSessionId = userSessions.get(toUser);
        if (targetSessionId != null) {
            WebSocketSession targetSession = voiceSessions.get(targetSessionId);
            if (targetSession != null && targetSession.isOpen()) {
                sendMessage(targetSession, message);
                return true;
            }
        }
        return false;
    }

    private void broadcastToChannel(String channelId, String excludeUserId, Map<String, Object> message) {
        // В реальной реализации здесь была бы сложная логика управления каналами
        // Сейчас просто логируем и отправляем всем кроме исключенного пользователя

        voiceSessions.forEach((sessionId, session) -> {
            String sessionUserId = sessionUsers.get(sessionId);
            if (sessionUserId != null && !sessionUserId.equals(excludeUserId) && session.isOpen()) {
                sendJsonMessage(session, message);
            }
        });

        System.out.println("📢 Broadcast to channel " + channelId + " (excluding " + excludeUserId + ")");
    }

    private void sendJsonMessage(WebSocketSession session, Map<String, Object> data) {
        try {
            String jsonMessage = objectMapper.writeValueAsString(data);
            sendMessage(session, jsonMessage);
        } catch (Exception e) {
            System.err.println("🎧 Error creating JSON message: " + e.getMessage());
        }
    }

    private void sendMessage(WebSocketSession session, String message) {
        try {
            if (session.isOpen()) {
                session.sendMessage(new TextMessage(message));
            }
        } catch (IOException e) {
            System.err.println("🎧 Error sending message: " + e.getMessage());
        }
    }

    private void sendError(WebSocketSession session, String error) {
        sendJsonMessage(session, Map.of(
                "type", "error",
                "error", error,
                "timestamp", System.currentTimeMillis()
        ));
    }

    private String extractUserIdFromSession(WebSocketSession session) {
        // В реальной реализации здесь нужно извлекать userId из JWT токена
        // Сейчас используем демо-логику
        String token = extractTokenFromSession(session);
        if (token != null) {
            // Демо: создаем userId на основе токена
            return "user-" + Math.abs(token.hashCode() % 1000);
        }
        return "demo-user-" + session.getId().hashCode();
    }

    private String extractTokenFromSession(WebSocketSession session) {
        if (session.getUri() != null && session.getUri().getQuery() != null) {
            String query = session.getUri().getQuery();
            String[] params = query.split("&");
            for (String param : params) {
                if (param.startsWith("token=")) {
                    return param.substring(6); // "token=".length()
                }
            }
        }
        return null;
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String sessionId = session.getId();
        String userId = sessionUsers.get(sessionId);

        voiceSessions.remove(sessionId);
        sessionUsers.remove(sessionId);

        if (userId != null) {
            userSessions.remove(userId);
            System.out.println("🎧 Voice WebSocket disconnected - User: " + userId + ", Session: " + sessionId);
        } else {
            System.out.println("🎧 Voice WebSocket disconnected - Session: " + sessionId);
        }

        System.out.println("🎧 Disconnect reason: " + status.getCode() + " - " + status.getReason());
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        System.err.println("🎧 Voice WebSocket transport error - Session: " +
                session.getId() + ", Error: " + exception.getMessage());
    }
}