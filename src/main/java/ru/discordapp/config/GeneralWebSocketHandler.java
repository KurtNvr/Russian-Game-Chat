package ru.discordapp.config;

import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class GeneralWebSocketHandler extends TextWebSocketHandler {

    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        sessions.put(session.getId(), session);
        System.out.println("🔗 General WebSocket connection established: " + session.getId());

        // Send welcome message
        Map<String, Object> welcomeMessage = Map.of(
                "type", "connection-established",
                "message", "General WebSocket connected successfully",
                "sessionId", session.getId(),
                "timestamp", System.currentTimeMillis()
        );

        sendMessage(session, toJson(welcomeMessage));
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String payload = message.getPayload();
        System.out.println("🔗 Received general WebSocket message: " + payload);

        // Echo back for testing
        Map<String, Object> response = Map.of(
                "type", "echo",
                "received", payload,
                "sessionId", session.getId(),
                "timestamp", System.currentTimeMillis()
        );

        sendMessage(session, toJson(response));
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        sessions.remove(session.getId());
        System.out.println("🔗 General WebSocket connection closed: " + session.getId() + " - " + status);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        System.err.println("🔗 General WebSocket transport error: " + session.getId() + " - " + exception.getMessage());
        sessions.remove(session.getId());
    }

    private void sendMessage(WebSocketSession session, String message) {
        try {
            if (session.isOpen()) {
                session.sendMessage(new TextMessage(message));
            }
        } catch (IOException e) {
            System.err.println("🔗 Error sending message: " + e.getMessage());
        }
    }

    private String toJson(Map<String, Object> data) {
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