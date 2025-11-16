package ru.discordapp.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

public class ChatDTO {

    @Getter
    @Setter
    public static class SendMessageRequest {
        private String content;
        private long channelId;
    }

    @Getter
    @Setter
    public static class MessageResponse {
        private Long id;
        private String content;
        private LocalDateTime timestamp;
        private String username;
        private long channelId;

        public MessageResponse(Long id, String content, LocalDateTime timestamp, String username, long channelId) {
            this.id = id;
            this.content = content;
            this.timestamp = timestamp;
            this.username = username;
            this.channelId = channelId;
        }
    }

    @Getter
    @Setter
    public static class CreateChannelRequest {
        private String name;
        private String description;
    }

    @Getter
    @Setter
    public static class ChannelResponse {
        private String id;
        private String name;
        private String description;
        private int memberCount;

        public ChannelResponse(String id, String name, String description, int memberCount) {
            this.id = id;
            this.name = name;
            this.description = description;
            this.memberCount = memberCount;
        }
    }
}
