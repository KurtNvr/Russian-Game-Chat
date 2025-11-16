// 📁 src/main/java/ru/discordapp/dto/VoiceSessionDTO.java
package ru.discordapp.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class VoiceSessionDTO {
    private Long id;
    private UserDTO user;
    private Long channelId;
    private LocalDateTime joinedAt;
    private LocalDateTime leftAt;
    private Boolean active;

    @Data
    public static class JoinRequest {
        private Long channelId;
        private String sdpOffer; // WebRTC SDP offer
    }

    @Data
    public static class IceCandidate {
        private String candidate;
        private String sdpMid;
        private Integer sdpMLineIndex;
    }
}