package ru.discordapp.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.util.HtmlUtils;
import ru.discordapp.dto.ChatDTO;
import ru.discordapp.dto.UserStatusEvent;
import ru.discordapp.dto.VoiceChannelEvent;
import ru.discordapp.dto.WebRTCMessage;
import ru.discordapp.model.ChatMessage;
import ru.discordapp.service.CallService;
import ru.discordapp.service.ChatService;
import ru.discordapp.service.WebSocketService;

import java.security.Principal;
import java.util.HashMap;
import java.util.Map;

/**
 * Контроллер для обработки WebSocket сообщений
 */
@Slf4j
@Controller
@RequiredArgsConstructor
public class WebSocketController {
    private final ChatService chatService;
    private final WebSocketService webSocketService;
    private final SimpMessagingTemplate messagingTemplate;

    @Autowired
    private CallService callService;

    @MessageMapping("/chat.send")
    public void sendMessage(@Payload ChatDTO.SendMessageRequest message) {
        // Сообщения обрабатываются через REST API, а рассылаются через WebSocketService
        // Это позволяет сохранять сообщения в БД перед рассылкой
    }

    // Отправка сообщения в общий чат (канал)
    public void sendGlobalMessage(String destination, Object message) {
        log.info("Sending global message to destination: {}, message: {}", destination, message);
        messagingTemplate.convertAndSend(destination, message);
    }

    // Отправка приватного сообщения конкретному пользователю
    public void sendPrivateMessage(String username, String destination, Object message) {
        log.info("Sending private message to user: {}, destination: {}, message: {}", username, destination, message);

        // Вариант 1: Использование convertAndSendToUser (рекомендуется)
        messagingTemplate.convertAndSendToUser(username, destination, message);

        // Или сообщение будет доставлено на /user/{username}/queue/reply
    }

    // Отправка события в голосовой канал
    public void sendVoiceChannelEvent(Long channelId, String eventType, String username) {
        String destination = "/topic/voice-channel/" + channelId;
        VoiceChannelEvent event = new VoiceChannelEvent(eventType, username, channelId);
        sendGlobalMessage(destination, event);
    }

    // Отправка уведомления о подключении/отключении пользователя
    public void sendUserStatusEvent(String username, boolean isOnline) {
        String eventType = isOnline ? "USER_ONLINE" : "USER_OFFLINE";
        UserStatusEvent event = new UserStatusEvent(username, isOnline, System.currentTimeMillis());
        sendGlobalMessage("/topic/user.status", event);
    }

    @MessageMapping("/chat.typing")
    @SendToUser("/queue/typing")
    public String handleTyping(@Payload String username) {
        return username + " is typing...";
    }

    @MessageMapping("/chat/{channelId}/send")
    @SendTo("/topic/channel/{channelId}")
    public ChatMessage sendChannelMessage(@DestinationVariable Long channelId,
                                          ChatMessage message,
                                          Principal principal) {
        message.setContent(HtmlUtils.htmlEscape(message.getContent()));
        ChatMessage savedMessage = chatService.saveMessage(message, channelId, principal.getName());

        // Логируем событие
        webSocketService.sendChannelEvent(channelId, "MESSAGE_SENT", principal.getName());

        return savedMessage;
    }

    @MessageMapping("/chat/{channelId}/typing")
    @SendTo("/topic/channel/{channelId}/typing")
    public Map<String, String> userTyping(@DestinationVariable Long channelId,
                                          Principal principal) {
        Map<String, String> typingEvent = new HashMap<>();
        typingEvent.put("username", principal.getName());
        typingEvent.put("type", "TYPING");
        return typingEvent;
    }

    @MessageMapping("/chat/{channelId}/offer")
    public void handleOffer(@DestinationVariable String channelId,
                            @RequestBody Map<String, Object> offerData,
                            Principal principal) {
        // Просто пересылаем offer всем подписанным клиентам в канале, кроме отправителя
        messagingTemplate.convertAndSend("/topic/channel/" + channelId + "/offer",
                offerData);
    }

    @MessageMapping("/chat/{channelId}/answer")
    public void handleAnswer(@DestinationVariable String channelId,
                             @RequestBody Map<String, Object> answerData,
                             Principal principal) {
        messagingTemplate.convertAndSend("/topic/channel/" + channelId + "/answer",
                answerData);
    }

    @MessageMapping("/chat/{channelId}/ice-candidate")
    public void handleICECandidate(@DestinationVariable String channelId,
                                   @RequestBody Map<String, Object> candidateData,
                                   Principal principal) {
        messagingTemplate.convertAndSend("/topic/channel/" + channelId + "/ice-candidate",
                candidateData);
    }

    @MessageMapping("/call")
    public void handleCallMessage(WebRTCMessage message,
                                  @Header("Authorization") String authorizationHeader) {
        try {
            String token = extractToken(authorizationHeader);
            callService.handleCallSignaling(message, token);
        } catch (Exception e) {
            log.error("Error processing call message: {}", e.getMessage());
        }
    }

    private String extractToken(String authorizationHeader) {
        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            return authorizationHeader.substring(7);
        }
        return null;
    }
}
