package ru.discordapp.service;

import org.springframework.stereotype.Service;
import ru.discordapp.model.ChatMessage;
import ru.discordapp.model.Notification;
import ru.discordapp.model.User;

@Service
public class NotificationService {
    public void createMentionNotification(User mentionedUser, User mentionedBy,
                                          ChatMessage message) {
        // Уведомление об упоминании
    }

    public void sendPushNotification(User user, Notification notification) {
        // Отправка пуш-уведомлений
    }
}
