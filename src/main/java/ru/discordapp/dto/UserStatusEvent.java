package ru.discordapp.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserStatusEvent {
    private String username;
    private boolean online;
    private long timestamp;

    public UserStatusEvent(String username, boolean online, long timestamp) {
        this.username = username;
        this.online = online;
        this.timestamp = timestamp;
    }
}
