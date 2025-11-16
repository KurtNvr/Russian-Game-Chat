package ru.discordapp.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class CreateInviteRequest {
    private LocalDateTime expiresAt;
    private Integer maxUses;
}
