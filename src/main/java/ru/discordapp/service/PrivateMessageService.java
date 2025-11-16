package ru.discordapp.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.discordapp.model.PrivateMessage;
import ru.discordapp.model.User;
import ru.discordapp.repository.PrivateMessageRepository;
import ru.discordapp.repository.UserRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PrivateMessageService {

    private final PrivateMessageRepository privateMessageRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public PrivateMessage sendPrivateMessage(String senderUsername, String receiverUsername, String content) {
        try {
            User sender = userRepository.findByUsername(senderUsername)
                    .orElseThrow(() -> new RuntimeException("Отправитель не найден: " + senderUsername));

            User receiver = userRepository.findByUsername(receiverUsername)
                    .orElseThrow(() -> new RuntimeException("Получатель не найден: " + receiverUsername));

            if (sender.getId().equals(receiver.getId())) {
                throw new RuntimeException("Нельзя отправить сообщение самому себе");
            }

            if (content == null || content.trim().isEmpty()) {
                throw new RuntimeException("Сообщение не может быть пустым");
            }
            if (content.length() > 2000) {
                throw new RuntimeException("Сообщение слишком длинное. Максимум 2000 символов");
            }

            PrivateMessage message = new PrivateMessage();
            message.setSender(sender);
            message.setReceiver(receiver);
            message.setContent(content.trim());
            message.setTimestamp(LocalDateTime.now());
            message.setIsRead(false);

            PrivateMessage savedMessage = privateMessageRepository.save(message);

            // Отправляем уведомление через WebSocket
            sendPrivateMessageNotification(savedMessage);

            log.info("Приватное сообщение отправлено от {} к {}: {}",
                    senderUsername, receiverUsername, content.length() > 50 ?
                            content.substring(0, 50) + "..." : content);

            return savedMessage;

        } catch (Exception e) {
            log.error("Ошибка отправки приватного сообщения от {} к {}: {}",
                    senderUsername, receiverUsername, e.getMessage());
            throw new RuntimeException("Не удалось отправить сообщение: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<PrivateMessage> getConversation(String user1Username, String user2Username) {
        try {
            User user1 = userRepository.findByUsername(user1Username)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + user1Username));

            User user2 = userRepository.findByUsername(user2Username)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + user2Username));

            List<PrivateMessage> messages = privateMessageRepository.findConversation(
                    user1.getId(), user2.getId());

            log.debug("Получено {} сообщений из переписки между {} и {}",
                    messages.size(), user1Username, user2Username);

            return messages;

        } catch (Exception e) {
            log.error("Ошибка получения переписки между {} и {}: {}",
                    user1Username, user2Username, e.getMessage());
            throw new RuntimeException("Не удалось получить переписку: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<PrivateMessage> getRecentConversations(String username) {
        try {
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + username));

            List<PrivateMessage> recentMessages = privateMessageRepository.findRecentConversations(user.getId());

            log.debug("Получено {} последних переписок для пользователя {}", recentMessages.size(), username);

            return recentMessages;

        } catch (Exception e) {
            log.error("Ошибка получения последних переписок для {}: {}", username, e.getMessage());
            throw new RuntimeException("Не удалось получить последние переписки: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<PrivateMessage> getUnreadMessages(String username) {
        try {
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + username));

            List<PrivateMessage> unreadMessages = privateMessageRepository.findUnreadMessages(user.getId());

            log.debug("Получено {} непрочитанных сообщений для пользователя {}", unreadMessages.size(), username);

            return unreadMessages;

        } catch (Exception e) {
            log.error("Ошибка получения непрочитанных сообщений для {}: {}", username, e.getMessage());
            throw new RuntimeException("Не удалось получить непрочитанные сообщения: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public Long getUnreadMessagesCount(String username) {
        try {
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + username));

            Long count = privateMessageRepository.countUnreadMessages(user.getId());

            log.debug("Пользователь {} имеет {} непрочитанных сообщений", username, count);

            return count;

        } catch (Exception e) {
            log.error("Ошибка подсчета непрочитанных сообщений для {}: {}", username, e.getMessage());
            throw new RuntimeException("Не удалось подсчитать непрочитанные сообщения: " + e.getMessage());
        }
    }

    @Transactional
    public PrivateMessage markMessageAsRead(Long messageId, String username) {
        try {
            PrivateMessage message = privateMessageRepository.findById(messageId)
                    .orElseThrow(() -> new RuntimeException("Сообщение не найдено: " + messageId));

            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + username));

            if (!message.getReceiver().getId().equals(user.getId())) {
                throw new RuntimeException("Нет прав для отметки этого сообщения как прочитанного");
            }

            if (!message.getIsRead()) {
                message.markAsRead();
                PrivateMessage updatedMessage = privateMessageRepository.save(message);

                sendMessageReadNotification(updatedMessage);

                log.info("Сообщение {} отмечено как прочитанное пользователем {}", messageId, username);
                return updatedMessage;
            }

            return message;

        } catch (Exception e) {
            log.error("Ошибка отметки сообщения {} как прочитанного {}: {}", messageId, username, e.getMessage());
            throw new RuntimeException("Не удалось отметить сообщение как прочитанное: " + e.getMessage());
        }
    }

    @Transactional
    public void markConversationAsRead(String currentUsername, String otherUsername) {
        try {
            User currentUser = userRepository.findByUsername(currentUsername)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + currentUsername));

            User otherUser = userRepository.findByUsername(otherUsername)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + otherUsername));

            List<PrivateMessage> unreadMessages = privateMessageRepository.findUnreadMessages(currentUser.getId())
                    .stream()
                    .filter(message -> message.getSender().getId().equals(otherUser.getId()))
                    .collect(Collectors.toList());

            for (PrivateMessage message : unreadMessages) {
                message.markAsRead();
                privateMessageRepository.save(message);
                sendMessageReadNotification(message);
            }

            log.info("Отмечено {} сообщений от {} как прочитанные для пользователя {}",
                    unreadMessages.size(), otherUsername, currentUsername);

        } catch (Exception e) {
            log.error("Ошибка отметки переписки с {} как прочитанной для {}: {}",
                    otherUsername, currentUsername, e.getMessage());
            throw new RuntimeException("Не удалось отметить переписку как прочитанную: " + e.getMessage());
        }
    }

    @Transactional
    public PrivateMessage editMessage(Long messageId, String newContent, String username) {
        try {
            PrivateMessage message = privateMessageRepository.findById(messageId)
                    .orElseThrow(() -> new RuntimeException("Сообщение не найдено: " + messageId));

            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + username));

            if (!message.canEdit(user)) {
                throw new RuntimeException("Нет прав для редактирования этого сообщения");
            }

            if (newContent == null || newContent.trim().isEmpty()) {
                throw new RuntimeException("Содержимое сообщения не может быть пустым");
            }
            if (newContent.length() > 2000) {
                throw new RuntimeException("Сообщение слишком длинное. Максимум 2000 символов");
            }

            message.editMessage(newContent.trim());
            PrivateMessage updatedMessage = privateMessageRepository.save(message);

            sendMessageUpdatedNotification(updatedMessage);

            log.info("Сообщение {} отредактировано пользователем {}", messageId, username);

            return updatedMessage;

        } catch (Exception e) {
            log.error("Ошибка редактирования сообщения {} пользователем {}: {}", messageId, username, e.getMessage());
            throw new RuntimeException("Не удалось отредактировать сообщение: " + e.getMessage());
        }
    }

    @Transactional
    public PrivateMessage deleteMessage(Long messageId, String username) {
        try {
            PrivateMessage message = privateMessageRepository.findById(messageId)
                    .orElseThrow(() -> new RuntimeException("Сообщение не найдено: " + messageId));

            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + username));

            if (!message.canDelete(user)) {
                throw new RuntimeException("Нет прав для удаления этого сообщения");
            }

            String originalContent = message.getContent();
            message.deleteMessage();
            PrivateMessage updatedMessage = privateMessageRepository.save(message);

            sendMessageDeletedNotification(updatedMessage, originalContent);

            log.info("Сообщение {} удалено пользователем {}", messageId, username);

            return updatedMessage;

        } catch (Exception e) {
            log.error("Ошибка удаления сообщения {} пользователем {}: {}", messageId, username, e.getMessage());
            throw new RuntimeException("Не удалось удалить сообщение: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<PrivateMessage> searchMessages(String username, String query) {
        try {
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + username));

            List<PrivateMessage> allMessages = privateMessageRepository.findAll().stream()
                    .filter(message -> (message.getSender().getId().equals(user.getId()) ||
                            message.getReceiver().getId().equals(user.getId())) &&
                            !message.getIsDeleted() &&
                            message.getContent().toLowerCase().contains(query.toLowerCase()))
                    .collect(Collectors.toList());

            log.debug("Найдено {} сообщений по запросу '{}' для пользователя {}",
                    allMessages.size(), query, username);

            return allMessages;

        } catch (Exception e) {
            log.error("Ошибка поиска сообщений для {} по запросу '{}': {}", username, query, e.getMessage());
            throw new RuntimeException("Не удалось выполнить поиск сообщений: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<PrivateMessage> getMessagesWithAttachments(String username) {
        try {
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("Пользователь не найден: " + username));

            List<PrivateMessage> messagesWithAttachments =
                    privateMessageRepository.findMessagesWithAttachments(user.getId());

            log.debug("Получено {} сообщений с вложениями для пользователя {}",
                    messagesWithAttachments.size(), username);

            return messagesWithAttachments;

        } catch (Exception e) {
            log.error("Ошибка получения сообщений с вложениями для {}: {}", username, e.getMessage());
            throw new RuntimeException("Не удалось получить сообщения с вложениями: " + e.getMessage());
        }
    }

    // WebSocket уведомления
    private void sendPrivateMessageNotification(PrivateMessage message) {
        try {
            String receiverUsername = message.getReceiver().getUsername();
            String destination = "/user/" + receiverUsername + "/queue/private-messages";

            messagingTemplate.convertAndSend(destination,
                    new PrivateMessageNotification(message));

            log.debug("Уведомление о приватном сообщении отправлено пользователю {}", receiverUsername);

        } catch (Exception e) {
            log.error("Ошибка отправки уведомления о приватном сообщении: {}", e.getMessage());
        }
    }

    private void sendMessageReadNotification(PrivateMessage message) {
        try {
            String senderUsername = message.getSender().getUsername();
            String destination = "/user/" + senderUsername + "/queue/message-read";

            messagingTemplate.convertAndSend(destination,
                    new MessageReadNotification(message.getId(), message.getReadAt()));

            log.debug("Уведомление о прочтении сообщения отправлено пользователю {}", senderUsername);

        } catch (Exception e) {
            log.error("Ошибка отправки уведомления о прочтении сообщения: {}", e.getMessage());
        }
    }

    private void sendMessageUpdatedNotification(PrivateMessage message) {
        try {
            String receiverUsername = message.getReceiver().getUsername();
            String destination = "/user/" + receiverUsername + "/queue/message-updated";

            messagingTemplate.convertAndSend(destination,
                    new MessageUpdatedNotification(message.getId(), message.getContent(), message.getEditedAt()));

            log.debug("Уведомление об изменении сообщения отправлено пользователю {}", receiverUsername);

        } catch (Exception e) {
            log.error("Ошибка отправки уведомления об изменении сообщения: {}", e.getMessage());
        }
    }

    private void sendMessageDeletedNotification(PrivateMessage message, String originalContent) {
        try {
            String receiverUsername = message.getReceiver().getUsername();
            String destination = "/user/" + receiverUsername + "/queue/message-deleted";

            messagingTemplate.convertAndSend(destination,
                    new MessageDeletedNotification(message.getId(), originalContent));

            log.debug("Уведомление об удалении сообщения отправлено пользователю {}", receiverUsername);

        } catch (Exception e) {
            log.error("Ошибка отправки уведомления об удалении сообщения: {}", e.getMessage());
        }
    }

    // DTO классы для уведомлений
    public static class PrivateMessageNotification {
        public final String type = "NEW_PRIVATE_MESSAGE";
        public final Long messageId;
        public final String senderUsername;
        public final String content;
        public final String timestamp;
        public final Boolean hasAttachment;

        public PrivateMessageNotification(PrivateMessage message) {
            this.messageId = message.getId();
            this.senderUsername = message.getSender().getUsername();
            this.content = message.getContent();
            this.timestamp = message.getTimestamp().toString();
            this.hasAttachment = message.hasAttachment();
        }
    }

    public static class MessageReadNotification {
        public final String type = "MESSAGE_READ";
        public final Long messageId;
        public final String readAt;

        public MessageReadNotification(Long messageId, LocalDateTime readAt) {
            this.messageId = messageId;
            this.readAt = readAt != null ? readAt.toString() : null;
        }
    }

    public static class MessageUpdatedNotification {
        public final String type = "MESSAGE_UPDATED";
        public final Long messageId;
        public final String newContent;
        public final String editedAt;

        public MessageUpdatedNotification(Long messageId, String newContent, LocalDateTime editedAt) {
            this.messageId = messageId;
            this.newContent = newContent;
            this.editedAt = editedAt != null ? editedAt.toString() : null;
        }
    }

    public static class MessageDeletedNotification {
        public final String type = "MESSAGE_DELETED";
        public final Long messageId;
        public final String originalContent;

        public MessageDeletedNotification(Long messageId, String originalContent) {
            this.messageId = messageId;
            this.originalContent = originalContent;
        }
    }
}