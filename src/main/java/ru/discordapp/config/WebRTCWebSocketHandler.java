package ru.discordapp.config;

import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class WebRTCWebSocketHandler extends TextWebSocketHandler {

    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        sessions.put(session.getId(), session);
        System.out.println("WebRTC WebSocket connection established: " + session.getId());

        // Send initial configuration
        Map<String, Object> config = Map.of(
                "type", "config",
                "message", "WebRTC WebSocket connected",
                "sessionId", session.getId()
        );

        session.sendMessage(new TextMessage(toJson(config)));
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String payload = message.getPayload();
        System.out.println("Received WebRTC message: " + payload);

        // Handle different message types
        // In a real implementation, you would parse JSON and handle different message types
        // For now, just echo the message back
        Map<String, Object> response = Map.of(
                "type", "echo",
                "received", payload,
                "sessionId", session.getId()
        );

        session.sendMessage(new TextMessage(toJson(response)));
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        sessions.remove(session.getId());
        System.out.println("WebRTC WebSocket connection closed: " + session.getId() + " - " + status);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        System.err.println("WebRTC WebSocket transport error: " + session.getId() + " - " + exception.getMessage());
        sessions.remove(session.getId());
    }

    // Broadcast message to all connected sessions
    public void broadcast(String message) {
        sessions.values().forEach(session -> {
            try {
                if (session.isOpen()) {
                    session.sendMessage(new TextMessage(message));
                }
            } catch (IOException e) {
                System.err.println("Error broadcasting message: " + e.getMessage());
            }
        });
    }

    private String toJson(Map<String, Object> data) {
        // Simple JSON serialization - in production use a proper JSON library
        StringBuilder json = new StringBuilder("{");
        boolean first = true;
        for (Map.Entry<String, Object> entry : data.entrySet()) {
            if (!first) {
                json.append(",");
            }
            json.append("\"").append(entry.getKey()).append("\":");
            if (entry.getValue() instanceof String) {
                json.append("\"").append(entry.getValue()).append("\"");
            } else {
                json.append(entry.getValue());
            }
            first = false;
        }
        json.append("}");
        return json.toString();
    }
}