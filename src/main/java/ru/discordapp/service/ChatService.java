// service/ChatService.java
package ru.discordapp.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.discordapp.dto.ChatDTO;
import ru.discordapp.model.ChatMessage;
import ru.discordapp.model.User;
import ru.discordapp.model.Channel;
import ru.discordapp.repository.ChatMessageRepository;
import ru.discordapp.repository.UserRepository;
import ru.discordapp.repository.ChannelRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;
    private final WebSocketService webSocketService;
    private final ChannelRepository channelRepository;
    private final ChannelService channelService;

    public ChatMessage saveMessage(ChatMessage message, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        message.setUser(user);
        message.setTimestamp(LocalDateTime.now());
        return chatMessageRepository.save(message);
    }

    public List<ChatMessage> getMessages() {
        return chatMessageRepository.findAllByOrderByTimestampAsc();
    }

    /**
     * Сохраняет сообщение в конкретном канале с проверкой прав доступа
     */
    @Transactional
    public ChatMessage saveMessage(ChatMessage message, Long channelId, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));

        // Получаем канал
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new RuntimeException("Channel not found: " + channelId));

        // Проверяем доступ пользователя к каналу
        if (!channelService.hasAccessToChannel(channelId, username)) {
            log.warn("Access denied to channel {} for user: {}", channelId, username);
            throw new RuntimeException("Access denied to channel");
        }

        message.setUser(user);
        message.setChannel(channel);
        message.setTimestamp(LocalDateTime.now());

        ChatMessage savedMessage = chatMessageRepository.save(message);
        log.info("Message saved successfully in channel {} for user: {}", channelId, username);

        return savedMessage;
    }

    @Transactional
    public ChatDTO.MessageResponse sendMessage(String username, ChatDTO.SendMessageRequest request) {
        log.info("Attempting to send message from user: {}", username);
        log.info("Message content: {}, Channel: {}", request.getContent(), request.getChannelId());

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> {
                    log.error("User not found: {}", username);
                    return new RuntimeException("User not found");
                });

        log.info("User found: {}", user.getUsername());

        // Получаем канал
        Channel channel = channelRepository.findById(request.getChannelId())
                .orElseThrow(() -> new RuntimeException("Channel not found: " + request.getChannelId()));

        // Проверяем доступ пользователя к каналу
        if (!channelService.hasAccessToChannel(request.getChannelId(), username)) {
            log.warn("Access denied to channel {} for user: {}", request.getChannelId(), username);
            throw new RuntimeException("Access denied to channel");
        }

        // Обработка упоминаний
        String processedContent = processMentions(request.getContent());

        ChatMessage message = new ChatMessage();
        message.setContent(request.getContent());
        message.setUser(user);
        message.setChannel(channel);
        message.setTimestamp(LocalDateTime.now());

        ChatMessage savedMessage = chatMessageRepository.save(message);
        log.info("Message saved with ID: {}", savedMessage.getId());

        ChatDTO.MessageResponse response = new ChatDTO.MessageResponse(
                savedMessage.getId(),
                request.getContent(),
                savedMessage.getTimestamp(),
                user.getUsername(),
                savedMessage.getChannel().getId()
        );

        // Отправка сообщения через WebSocket - преобразуем Long в String для WebSocket
        webSocketService.sendMessageToChannel(request.getChannelId(), response);

        // Отправка уведомлений об упоминаниях - преобразуем Long в String
        sendMentionNotifications(request.getContent(), request.getChannelId(), user.getUsername());

        return response;
    }

    /**
     * Обрабатывает упоминания в тексте сообщения
     * Заменяет @username на HTML-разметку для красивого отображения
     */
    private String processMentions(String content) {
        if (content == null) return "";

        // Регулярное выражение для поиска упоминаний @username
        Pattern mentionPattern = Pattern.compile("@(\\w+)");
        Matcher matcher = mentionPattern.matcher(content);
        StringBuffer result = new StringBuffer();

        while (matcher.find()) {
            String username = matcher.group(1);
            // Заменяем на HTML-разметку
            String replacement = String.format("<span class=\"mention\" data-username=\"%s\">@%s</span>",
                    username, username);
            matcher.appendReplacement(result, replacement);
        }
        matcher.appendTail(result);

        return result.toString();
    }

    /**
     * Отправляет уведомления пользователям, которых упомянули в сообщении
     */
    private void sendMentionNotifications(String content, long channelId, String sender) {
        if (content == null) return;

        Pattern mentionPattern = Pattern.compile("@(\\w+)");
        Matcher matcher = mentionPattern.matcher(content);

        while (matcher.find()) {
            String mentionedUsername = matcher.group(1);

            // Ищем пользователя в базе данных
            userRepository.findByUsername(mentionedUsername).ifPresent(mentionedUser -> {
                log.info("Sending mention notification to user: {}", mentionedUsername);

                // Создаем уведомление
                Map<String, Object> notification = Map.of(
                        "type", "mention",
                        "message", String.format("%s упомянул(а) вас в канале #%s", sender, channelId),
                        "channelId", channelId,
                        "fromUser", sender,
                        "timestamp", LocalDateTime.now().toString()
                );

                // Отправляем уведомление конкретному пользователю
                webSocketService.sendMessageToUser(mentionedUsername, notification);
            });
        }
    }

    @Transactional(readOnly = true)
    public List<ChatDTO.MessageResponse> getUserMessages(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<ChatMessage> messages = chatMessageRepository.findByUserId(user.getId());

        return messages.stream()
                .map(message -> new ChatDTO.MessageResponse(
                        message.getId(),
                        message.getContent(),
                        message.getTimestamp(),
                        message.getUser().getUsername(), // ИСПРАВЛЕНО: получаем username из message
                        message.getChannel().getId()
                ))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ChatDTO.ChannelResponse> getAvailableChannels() {
        // В реальном приложении здесь была бы логика получения каналов из БД
        // Пока возвращаем тестовые данные
        return List.of(
                new ChatDTO.ChannelResponse("1", "General Chat", "Main chat room", 150),
                new ChatDTO.ChannelResponse("2", "Random", "Off-topic discussions", 89),
                new ChatDTO.ChannelResponse("3", "Help", "Get help here", 45)
        );
    }

    /**
     * Получает сообщения из конкретного канала с проверкой прав доступа
     */
    @Transactional(readOnly = true)
    public List<ChatMessage> getChannelMessages(Long channelId, String username) {
        log.info("Fetching messages for channel: {}, requested by user: {}", channelId, username);

        // Проверяем доступ пользователя к каналу
        if (!channelService.hasAccessToChannel(channelId, username)) {
            log.warn("Access denied to channel {} for user: {}", channelId, username);
            throw new RuntimeException("Access denied to channel");
        }

        // Получаем сообщения канала, отсортированные по времени
        List<ChatMessage> messages = chatMessageRepository.findByChannelIdOrderByTimestampAsc(channelId);
        log.info("Retrieved {} messages for channel: {}", messages.size(), channelId);

        return messages;
    }

    /**
     * Получает последние N сообщений
     */
    @Transactional(readOnly = true)
    public List<ChatMessage> getRecentMessages(int count) {
        List<ChatMessage> messages = chatMessageRepository.findTopNByOrderByTimestampDesc(count);
        log.info("Retrieved {} recent messages", messages.size());
        return messages;
    }
}