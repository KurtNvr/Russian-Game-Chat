package ru.discordapp.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PrivateMessageRequest {
    private String toUser;    // Получатель (username)
    private String message;   // Текст сообщения
    private Long channelId;   // ID канала (опционально)

    // Конструкторы
    public PrivateMessageRequest() {}

    public PrivateMessageRequest(String toUser, String message) {
        this.toUser = toUser;
        this.message = message;
    }

    public PrivateMessageRequest(String toUser, String message, Long channelId) {
        this.toUser = toUser;
        this.message = message;
        this.channelId = channelId;
    }
}
