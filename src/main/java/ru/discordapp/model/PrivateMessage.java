package ru.discordapp.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import ru.discordapp.model.enums.MessageType;

import java.time.LocalDateTime;

@Getter
@Setter
@Entity
@Table(name = "private_messages")
public class PrivateMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receiver_id", nullable = false)
    private User receiver;

    @Column(nullable = false, length = 2000)
    private String content;

    @Column(name = "timestamp")
    private LocalDateTime timestamp;

    @Column(name = "is_read")
    private Boolean isRead = false;

    @Column(name = "read_at")
    private LocalDateTime readAt;

    @Column(name = "is_edited")
    private Boolean isEdited = false;

    @Column(name = "edited_at")
    private LocalDateTime editedAt;

    @Column(name = "is_deleted")
    private Boolean isDeleted = false;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_message_id")
    private PrivateMessage parentMessage;

    @Column(name = "attachment_url")
    private String attachmentUrl;

    @Column(name = "attachment_type")
    private String attachmentType;

    @Column(name = "attachment_name")
    private String attachmentName;

    @Column(name = "attachment_size")
    private Long attachmentSize;

    @Column(name = "message_type")
    @Enumerated(EnumType.STRING)
    private MessageType messageType = MessageType.TEXT;

    @Column(name = "reactions", length = 1000)
    private String reactions;

    @PrePersist
    protected void onCreate() {
        timestamp = LocalDateTime.now();
        if (isRead == null) isRead = false;
        if (isEdited == null) isEdited = false;
        if (isDeleted == null) isDeleted = false;
    }

    public void markAsRead() {
        this.isRead = true;
        this.readAt = LocalDateTime.now();
    }

    public void markAsUnread() {
        this.isRead = false;
        this.readAt = null;
    }

    public void editMessage(String newContent) {
        this.content = newContent;
        this.isEdited = true;
        this.editedAt = LocalDateTime.now();
    }

    public void deleteMessage() {
        this.isDeleted = true;
        this.deletedAt = LocalDateTime.now();
        this.content = "Сообщение было удалено";
        this.attachmentUrl = null;
        this.attachmentName = null;
        this.attachmentSize = null;
        this.attachmentType = null;
    }

    public void restoreMessage(String originalContent) {
        this.isDeleted = false;
        this.deletedAt = null;
        this.content = originalContent;
    }

    public boolean isFromUser(Long userId) {
        return sender != null && sender.getId().equals(userId);
    }

    public boolean isToUser(Long userId) {
        return receiver != null && receiver.getId().equals(userId);
    }

    public boolean canEdit(User user) {
        return isFromUser(user.getId()) && !isDeleted;
    }

    public boolean canDelete(User user) {
        return isFromUser(user.getId()) && !isDeleted;
    }

    public String getPreview() {
        if (content == null) return "";
        if (content.length() <= 100) {
            return content;
        } else {
            return content.substring(0, 100) + "...";
        }
    }

    public boolean hasAttachment() {
        return attachmentUrl != null && !attachmentUrl.isEmpty();
    }

    public String getAttachmentInfo() {
        if (!hasAttachment()) return "";
        return String.format("%s (%s)", attachmentName, formatFileSize(attachmentSize));
    }

    private String formatFileSize(Long size) {
        if (size == null) return "0 B";
        if (size < 1024) return size + " B";
        int exp = (int) (Math.log(size) / Math.log(1024));
        String pre = "KMGTPE".charAt(exp-1) + "i";
        return String.format("%.1f %sB", size / Math.pow(1024, exp), pre);
    }

    public static PrivateMessage createSystemMessage(User sender, User receiver, String content) {
        PrivateMessage message = new PrivateMessage();
        message.setSender(sender);
        message.setReceiver(receiver);
        message.setContent(content);
        message.setMessageType(MessageType.SYSTEM);
        message.setIsRead(true);
        return message;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof PrivateMessage)) return false;
        PrivateMessage that = (PrivateMessage) o;
        return id != null && id.equals(that.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}