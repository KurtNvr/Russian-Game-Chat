package ru.discordapp.dto;

import lombok.Data;
import ru.discordapp.model.enums.UserStatus;

@Data
public class UserDTO {
    private Long id;
    private String username;
    private String email;
    private UserStatus status;
    private boolean online;
    private String avatarUrl;

    // Конструкторы
    public UserDTO() {}

    public UserDTO(Long id, String username, String email, UserStatus status, boolean online) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.status = status;
        this.online = online;
    }
}