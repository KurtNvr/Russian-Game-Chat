package ru.discordapp.dto;

import lombok.Getter;
import lombok.Setter;
import ru.discordapp.model.ServerInvite;

import java.time.LocalDateTime;

@Getter
@Setter
public class ServerInviteDTO {
    private String inviteCode;
    private Long serverId;
    private String serverName;
    private String createdByUsername;
    private LocalDateTime createdAt;
    private LocalDateTime expiresAt;
    private Integer maxUses;
    private Integer usedCount;
    private boolean isActive;
    private boolean isValid;

    public static ServerInviteDTO fromEntity(ServerInvite invite) {
        ServerInviteDTO dto = new ServerInviteDTO();
        dto.setInviteCode(invite.getInviteCode());
        dto.setServerId(invite.getServer().getId());
        dto.setServerName(invite.getServer().getName());
        dto.setCreatedByUsername(invite.getCreatedBy().getUsername());
        dto.setCreatedAt(invite.getCreatedAt());
        dto.setExpiresAt(invite.getExpiresAt());
        dto.setMaxUses(invite.getMaxUses());
        dto.setUsedCount(invite.getUsedCount());
        dto.setActive(invite.isActive());
        dto.setValid(invite.isValid());
        return dto;
    }
}
