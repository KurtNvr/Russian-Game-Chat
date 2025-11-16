package ru.discordapp.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class VoiceChannelEvent {
    private String type;           // Тип события: USER_JOINED, USER_LEFT, etc.
    private String username;       // Имя пользователя
    private Long channelId;        // ID канала
    private LocalDateTime timestamp;

    public VoiceChannelEvent() {
        this.timestamp = LocalDateTime.now();
    }

    public VoiceChannelEvent(String type, String username, Long channelId) {
        this();
        this.type = type;
        this.username = username;
        this.channelId = channelId;
    }
}