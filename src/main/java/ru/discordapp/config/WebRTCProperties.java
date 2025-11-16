package ru.discordapp.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.List;

@Setter
@Getter
@Component
@ConfigurationProperties(prefix = "webrtc")
public class WebRTCProperties {
    private List<IceServer> iceServers;
    private StunConfig stun;
    private TurnConfig turn;
    private int connectionTimeout = 30000;
    private boolean forceRelay = false;
    private int iceCandidatePoolSize = 10;

    // Inner classes for configuration
    @Setter
    @Getter
    public static class IceServer {
        private List<String> urls;
        private String username;
        private String credential;
    }

    @Setter
    @Getter
    public static class StunConfig {
        private List<String> servers;
        private int port = 3478;
    }

    @Setter
    @Getter
    public static class TurnConfig {
        private List<String> servers;
        private int port = 3478;
        private String username;
        private String password;
        private Long ttl = 86400L; // 24 hours
        private String secret;
        private boolean enabled = true;
    }

    // Helper methods
    public boolean isTurnEnabled() {
        return turn != null && turn.isEnabled();
    }

    public List<String> getAllIceUrls() {
        return iceServers != null ?
                iceServers.stream()
                        .flatMap(server -> server.getUrls().stream())
                        .toList() :
                List.of();
    }
}