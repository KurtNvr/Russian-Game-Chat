package ru.discordapp.service;

import lombok.Value;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import ru.discordapp.config.WebRTCProperties;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
public class WebRTCService {

    private final WebRTCProperties webRTCProperties;
    private final TurnCredentialService turnCredentialService;

    private String fallbackTurnServer1;

    private String fallbackTurnUser1;

    private String fallbackTurnCred1;

    public Map<String, Object> getRTCConfiguration() {
        Map<String, Object> config = new HashMap<>();

        List<Map<String, Object>> iceServers = new ArrayList<>();
        boolean usingFallback = false;

        // Try to use configured ICE servers first
        if (webRTCProperties.getIceServers() != null && !webRTCProperties.getIceServers().isEmpty()) {
            webRTCProperties.getIceServers().forEach(server -> {
                Map<String, Object> iceServer = new HashMap<>();
                iceServer.put("urls", server.getUrls());
                if (server.getUsername() != null) {
                    iceServer.put("username", server.getUsername());
                }
                if (server.getCredential() != null) {
                    iceServer.put("credential", server.getCredential());
                }
                iceServers.add(iceServer);
            });
            log.info("Using configured ICE servers: {}", iceServers.size());
        } else {
            // Fallback to public servers
            usingFallback = true;
            iceServers.addAll(getFallbackIceServers());
            log.warn("No ICE servers configured, using fallback public servers");
        }

        config.put("iceServers", iceServers);
        config.put("usingFallback", usingFallback);
        config.put("iceTransportPolicy", "all");
        config.put("bundlePolicy", "max-bundle");
        config.put("rtcpMuxPolicy", "require");
        config.put("iceCandidatePoolSize", webRTCProperties.getIceCandidatePoolSize());
        config.put("connectionTimeout", webRTCProperties.getConnectionTimeout());
        config.put("forceRelay", webRTCProperties.isForceRelay());

        return config;
    }

    private List<Map<String, Object>> getFallbackIceServers() {
        List<Map<String, Object>> fallbackServers = new ArrayList<>();

        // STUN servers
        Map<String, Object> stunServer = new HashMap<>();
        stunServer.put("urls", List.of(
                "stun:stun.l.google.com:19302",
                "stun:stun1.l.google.com:19302"
        ));
        fallbackServers.add(stunServer);

        // TURN servers
        Map<String, Object> turnServer1 = new HashMap<>();
        turnServer1.put("urls", fallbackTurnServer1);
        turnServer1.put("username", fallbackTurnUser1);
        turnServer1.put("credential", fallbackTurnCred1);
        fallbackServers.add(turnServer1);

        Map<String, Object> turnServer2 = new HashMap<>();
        turnServer2.put("urls", "turn:openrelay.metered.ca:443");
        turnServer2.put("username", fallbackTurnUser1);
        turnServer2.put("credential", fallbackTurnCred1);
        fallbackServers.add(turnServer2);

        return fallbackServers;
    }

    public boolean testTurnServer() {
        try {
            // Simple test to check if local TURN server is reachable
            // This is a basic connectivity test
            java.net.Socket socket = new java.net.Socket();
            socket.connect(new java.net.InetSocketAddress("localhost", 3478), 5000);
            socket.close();
            log.info("Local TURN server is reachable");
            return true;
        } catch (Exception e) {
            log.warn("Local TURN server is not reachable: {}", e.getMessage());
            return false;
        }
    }

    public WebRTCService(WebRTCProperties webRTCProperties, TurnCredentialService turnCredentialService) {
        this.webRTCProperties = webRTCProperties;
        this.turnCredentialService = turnCredentialService;
    }


    public Map<String, Object> getTurnCredentials(String username) {
        Map<String, Object> credentials = new HashMap<>();

        if (webRTCProperties.isTurnEnabled()) {
            // Generate temporary TURN credentials
            Map<String, String> tempCredentials = turnCredentialService.generateTemporaryCredentials(username);

            credentials.put("username", tempCredentials.get("username"));
            credentials.put("password", tempCredentials.get("password"));
            credentials.put("ttl", webRTCProperties.getTurn().getTtl());
            credentials.put("uris", webRTCProperties.getTurn().getServers());
            credentials.put("expiresAt", System.currentTimeMillis() + webRTCProperties.getTurn().getTtl() * 1000);
        }

        return credentials;
    }

    public boolean validateIceServers() {
        boolean hasValidServers = webRTCProperties.getIceServers() != null &&
                !webRTCProperties.getIceServers().isEmpty();

        boolean turnValid = !webRTCProperties.isTurnEnabled() ||
                (webRTCProperties.getTurn() != null &&
                        webRTCProperties.getTurn().getServers() != null &&
                        !webRTCProperties.getTurn().getServers().isEmpty());

        log.info("ICE servers validation - STUN: {}, TURN: {}", hasValidServers, turnValid);
        return hasValidServers || turnValid;
    }

    public Map<String, Object> getConnectionStats() {
        Map<String, Object> stats = new HashMap<>();

        int stunCount = webRTCProperties.getIceServers() != null ?
                webRTCProperties.getIceServers().size() : 0;
        int turnCount = webRTCProperties.isTurnEnabled() ? 1 : 0;

        stats.put("stunServers", stunCount);
        stats.put("turnServers", turnCount);
        stats.put("totalIceServers", stunCount + turnCount);
        stats.put("turnEnabled", webRTCProperties.isTurnEnabled());
        stats.put("forceRelay", webRTCProperties.isForceRelay());
        stats.put("connectionTimeout", webRTCProperties.getConnectionTimeout());

        return stats;
    }
}