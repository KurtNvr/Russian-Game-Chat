package ru.discordapp.dto;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class VoiceChannelDTO {
    private Long id;
    private String name;
    private String description;
    private Long serverId;
    private Integer userLimit;
    private LocalDateTime createdAt;
    private Integer participantCount;
    private List<UserDTO> participants;

    @Data
    public static class CreateRequest {
        private String name;
        private String description;
        private Long serverId;
        private Integer userLimit;
    }

    @Data
    public static class UpdateRequest {
        private String name;
        private String description;
        private Integer userLimit;
    }
}