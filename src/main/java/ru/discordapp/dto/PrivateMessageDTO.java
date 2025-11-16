package ru.discordapp.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

public class PrivateMessageDTO {

    @Getter
    @Setter
    public static class SendRequest {
        private String content;
        private String receiverUsername;
        private String attachmentUrl;
        private String attachmentType;
        private String attachmentName;
        private Long attachmentSize;
    }

    @Getter
    @Setter
    public static class Response {
        private Long id;
        private String content;
        private LocalDateTime timestamp;
        private LocalDateTime readAt;
        private LocalDateTime editedAt;
        private Boolean isRead;
        private Boolean isEdited;
        private Boolean isDeleted;
        private String senderUsername;
        private String receiverUsername;
        private String attachmentUrl;
        private String attachmentType;
        private String attachmentName;
        private Long attachmentSize;

        public Response(ru.discordapp.model.PrivateMessage message) {
            this.id = message.getId();
            this.content = message.getContent();
            this.timestamp = message.getTimestamp();
            this.readAt = message.getReadAt();
            this.editedAt = message.getEditedAt();
            this.isRead = message.getIsRead();
            this.isEdited = message.getIsEdited();
            this.isDeleted = message.getIsDeleted();
            this.senderUsername = message.getSender().getUsername();
            this.receiverUsername = message.getReceiver().getUsername();
            this.attachmentUrl = message.getAttachmentUrl();
            this.attachmentType = message.getAttachmentType();
            this.attachmentName = message.getAttachmentName();
            this.attachmentSize = message.getAttachmentSize();
        }
    }

    @Getter
    @Setter
    public static class ConversationResponse {
        private Long id;
        private String content;
        private LocalDateTime timestamp;
        private String senderUsername;
        private String receiverUsername;
        private Boolean isRead;
        private Boolean hasAttachment;

        public ConversationResponse(ru.discordapp.model.PrivateMessage message) {
            this.id = message.getId();
            this.content = message.getContent();
            this.timestamp = message.getTimestamp();
            this.senderUsername = message.getSender().getUsername();
            this.receiverUsername = message.getReceiver().getUsername();
            this.isRead = message.getIsRead();
            this.hasAttachment = message.hasAttachment();
        }
    }
}