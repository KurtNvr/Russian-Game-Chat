package ru.discordapp.dto;

import lombok.Data;
import ru.discordapp.model.enums.FriendRequestStatus;
import java.time.LocalDateTime;

@Data
public class FriendRequestDTO {
    private Long id;
    private UserDTO sender;
    private UserDTO receiver;
    private FriendRequestStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}