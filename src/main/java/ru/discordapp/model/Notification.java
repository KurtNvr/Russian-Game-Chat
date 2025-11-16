package ru.discordapp.model;

import jakarta.persistence.*;
import ru.discordapp.model.enums.NotificationType;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
public class Notification {
    @Id
    @GeneratedValue
    private Long id;

    @ManyToOne
    private User recipient;

    private String title;
    private String message;
    private NotificationType type;
    private boolean isRead;
    private LocalDateTime createdAt;

    // Ссылка на связанную сущность (сообщение, сервер и т.д.)
    private String entityType;
    private Long entityId;
}
