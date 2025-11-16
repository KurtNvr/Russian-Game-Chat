package ru.discordapp.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import ru.discordapp.dto.ChatDTO;
import ru.discordapp.dto.PrivateMessageRequest;
import ru.discordapp.model.ChatMessage;
import ru.discordapp.service.ChatService;
import ru.discordapp.service.WebSocketService;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Контроллер для работы с чатом
 */
@Slf4j
@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final WebSocketService webSocketService;
    private final ChatService chatService;

    @PostMapping("/message")
    public ResponseEntity<ChatDTO.MessageResponse> sendMessage(
            @RequestBody ChatDTO.SendMessageRequest request,
            Authentication authentication) {

        String username = authentication.getName();
        ChatDTO.MessageResponse response = chatService.sendMessage(username, request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/channels/{channelId}/messages")
    public ResponseEntity<List<ChatMessage>> getChannelMessages(
            @PathVariable Long channelId, String username) {

        List<ChatMessage> messages = chatService.getChannelMessages(channelId, username);
        return ResponseEntity.ok(messages);
    }

    @GetMapping("/channels")
    public ResponseEntity<List<ChatDTO.ChannelResponse>> getAvailableChannels() {
        List<ChatDTO.ChannelResponse> channels = chatService.getAvailableChannels();
        return ResponseEntity.ok(channels);
    }

    @GetMapping("/messages/my")
    public ResponseEntity<List<ChatDTO.MessageResponse>> getMyMessages(Authentication authentication) {
        String username = authentication.getName();
        List<ChatDTO.MessageResponse> messages = chatService.getUserMessages(username);
        return ResponseEntity.ok(messages);
    }

    /**
     * Получение сообщений канала через REST
     */
    @GetMapping("/channel/{channelId}")
    public ResponseEntity<?> getChannelMessages(@PathVariable Long channelId,
                                                Authentication authentication) {
        try {
            String username = authentication.getName();
            log.info("Fetching messages for channel {} by user {}", channelId, username);

            var messages = chatService.getChannelMessages(channelId, username);

            log.info("Retrieved {} messages for channel {}", messages.size(), channelId);
            return ResponseEntity.ok(messages);

        } catch (RuntimeException e) {
            log.error("Access denied to channel {} for user: {}", channelId, authentication.getName());
            return ResponseEntity.status(403).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Error fetching messages for channel {}: {}", channelId, e.getMessage());
            return ResponseEntity.status(500).body(Map.of("error", "Internal server error"));
        }
    }

    @PostMapping("/channel/{channelId}")
    public ResponseEntity<ChatMessage> sendChannelMessage(@PathVariable Long channelId,
                                                          @RequestBody ChatMessage message,
                                                          Authentication authentication) {
        try {
            ChatMessage savedMessage = chatService.saveMessage(message, channelId, authentication.getName());
            return ResponseEntity.ok(savedMessage);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
    }

    /**
     * REST endpoint для отправки приватных сообщений
     */
    @PostMapping("/private-message")
    public ResponseEntity<?> sendPrivateMessage(@RequestBody PrivateMessageRequest request,
                                                Authentication authentication) {
        try {
            String fromUser = authentication.getName();
            String toUser = request.getToUser();
            String messageContent = request.getMessage();

            log.info("Sending private message from {} to {}: {}", fromUser, toUser, messageContent);

            // Валидация
            if (toUser == null || toUser.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Recipient user is required"));
            }

            if (messageContent == null || messageContent.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Message content is required"));
            }

            // Отправляем приватное сообщение получателю
            Map<String, Object> messageData = new HashMap<>();
            messageData.put("type", "PRIVATE_MESSAGE");
            messageData.put("fromUser", fromUser);
            messageData.put("message", messageContent);
            messageData.put("timestamp", java.time.LocalDateTime.now().toString());

            webSocketService.sendPrivateMessage(toUser, "/queue/private-messages", messageData);

            // Подтверждение отправителю
            Map<String, String> confirmation = new HashMap<>();
            confirmation.put("type", "MESSAGE_SENT");
            confirmation.put("toUser", toUser);
            confirmation.put("status", "DELIVERED");
            confirmation.put("timestamp", java.time.LocalDateTime.now().toString());

            // Также отправляем подтверждение отправителю
            webSocketService.sendPrivateMessage(fromUser, "/queue/private-messages", confirmation);

            log.info("Private message successfully sent from {} to {}", fromUser, toUser);

            return ResponseEntity.ok(confirmation);

        } catch (Exception e) {
            log.error("Error sending private message: {}", e.getMessage());

            Map<String, String> error = new HashMap<>();
            error.put("error", "Failed to send private message: " + e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    // Управление голосовыми каналами
    @PostMapping("/voice/{channelId}/join")
    public void joinVoiceChannel(@PathVariable Long channelId, @RequestParam String username) {
        // Логика подключения к каналу...
        webSocketService.sendVoiceChannelEvent(channelId, "USER_JOINED", username);
    }

    /**
     * Обработка индикатора набора текста
     */
    @MessageMapping("/chat/{channelId}/indicator-typing")
    public void handleTypingIndicator(@DestinationVariable Long channelId,
                                      @Payload Map<String, Object> typingData,
                                      Authentication authentication) {
        try {
            String username = authentication.getName();
            log.info("User {} is typing in channel {}", username, channelId);

            webSocketService.sendTypingIndicator(channelId, username);

        } catch (Exception e) {
            log.error("Error handling typing indicator: {}", e.getMessage());
        }
    }

    /**
     * Отправка сообщения через REST API
     */
    @PostMapping("/channel/{channelId}/send")
    public ResponseEntity<?> sendMessageToChannel(@PathVariable Long channelId,
                                                  @RequestBody ChatMessage message,
                                                  Authentication authentication) {
        try {
            String username = authentication.getName();
            log.info("REST: Sending message to channel {} from user {}", channelId, username);

            // Сохраняем сообщение
            ChatMessage savedMessage = chatService.saveMessage(message, channelId, username);

            // Отправляем через WebSocket всем подписчикам
            webSocketService.sendNewMessageToChannel(channelId, savedMessage);

            log.info("REST: Message successfully sent to channel {}", channelId);
            return ResponseEntity.ok(savedMessage);

        } catch (RuntimeException e) {
            log.error("REST: Access denied to channel {} for user: {}", channelId, authentication.getName());
            return ResponseEntity.status(403).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("REST: Error sending message to channel {}: {}", channelId, e.getMessage());
            return ResponseEntity.status(500).body(Map.of("error", "Internal server error"));
        }
    }
}