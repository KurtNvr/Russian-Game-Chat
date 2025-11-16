package ru.discordapp.dto;

import lombok.Data;

@Data
public class FriendDTO {
    private UserDTO user;
    private String friendshipDate;
    private boolean online;

    // Конструкторы
    public FriendDTO() {}

    public FriendDTO(UserDTO user, String friendshipDate, boolean online) {
        this.user = user;
        this.friendshipDate = friendshipDate;
        this.online = online;
    }
}