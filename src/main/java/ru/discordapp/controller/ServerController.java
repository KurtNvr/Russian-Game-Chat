package ru.discordapp.controller;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import ru.discordapp.dto.CreateServerRequest;
import ru.discordapp.dto.ServerDTO;
import ru.discordapp.model.Server;
import ru.discordapp.service.ServerService;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequestMapping("/api/servers")
@RequiredArgsConstructor
public class ServerController {

    private final ServerService serverService;

    @PostMapping
    public ResponseEntity<ServerDTO> createServer(@RequestBody CreateServerRequest request,
                                                  Authentication authentication) {
        try {
            log.info("Creating server: {} by user: {}", request.getName(), authentication.getName());

            Server server = new Server();
            server.setName(request.getName());
            server.setDescription(request.getDescription());
            server.setPublic(request.isPublic());

            Server createdServer = serverService.createServer(server, authentication.getName());
            log.info("Server created successfully: {}", createdServer.getId());

            return ResponseEntity.ok(ServerDTO.fromEntity(createdServer));
        } catch (RuntimeException e) {
            log.error("Error creating server: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("Unexpected error creating server: {}", e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping
    public ResponseEntity<List<ServerDTO>> getUserServers(Authentication authentication) {
        try {
            String username = authentication.getName();
            log.info("Getting servers for user: {}", username);

            List<Server> servers = serverService.getUserServers(username);
            List<ServerDTO> serverDTOs = servers.stream()
                    .map(ServerDTO::fromEntity)
                    .collect(Collectors.toList());

            log.info("Found {} servers for user: {}", serverDTOs.size(), username);
            return ResponseEntity.ok(serverDTOs);
        } catch (RuntimeException e) {
            log.error("Error getting user servers: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("Unexpected error getting user servers: {}", e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/public")
    public ResponseEntity<List<ServerDTO>> getPublicServers() {
        try {
            log.info("Getting public servers");

            List<Server> servers = serverService.getPublicServers();
            List<ServerDTO> serverDTOs = servers.stream()
                    .map(ServerDTO::fromEntity)
                    .collect(Collectors.toList());

            log.info("Found {} public servers", serverDTOs.size());
            return ResponseEntity.ok(serverDTOs);
        } catch (RuntimeException e) {
            log.error("Error getting public servers: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("Unexpected error getting public servers: {}", e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/{serverId}")
    public ResponseEntity<ServerDTO> getServer(@PathVariable Long serverId) {
        try {
            log.info("Getting server: {}", serverId);

            Server server = serverService.getServerById(serverId)
                    .orElseThrow(() -> new RuntimeException("Server not found"));

            return ResponseEntity.ok(ServerDTO.fromEntity(server));
        } catch (RuntimeException e) {
            log.error("Error getting server {}: {}", serverId, e.getMessage());
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Unexpected error getting server {}: {}", serverId, e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/{serverId}/with-channels")
    public ResponseEntity<ServerDTO> getServerWithChannels(@PathVariable Long serverId) {
        try {
            log.info("Getting server {} with channels", serverId);

            Server server = serverService.getServerWithChannels(serverId)
                    .orElseThrow(() -> new RuntimeException("Server not found"));

            return ResponseEntity.ok(ServerDTO.fromEntity(server));
        } catch (RuntimeException e) {
            log.error("Error getting server with channels {}: {}", serverId, e.getMessage());
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Unexpected error getting server with channels {}: {}", serverId, e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/{serverId}/with-members")
    public ResponseEntity<ServerDTO> getServerWithMembers(@PathVariable Long serverId) {
        try {
            log.info("Getting server {} with members", serverId);

            Server server = serverService.getServerWithMembers(serverId)
                    .orElseThrow(() -> new RuntimeException("Server not found"));

            return ResponseEntity.ok(ServerDTO.fromEntity(server));
        } catch (RuntimeException e) {
            log.error("Error getting server with members {}: {}", serverId, e.getMessage());
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Unexpected error getting server with members {}: {}", serverId, e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/{serverId}/full")
    public ResponseEntity<ServerDTO> getServerFull(@PathVariable Long serverId) {
        try {
            log.info("Getting server {} with channels and members", serverId);

            Server server = serverService.getServerWithChannelsAndMembers(serverId)
                    .orElseThrow(() -> new RuntimeException("Server not found"));

            return ResponseEntity.ok(ServerDTO.fromEntity(server));
        } catch (RuntimeException e) {
            log.error("Error getting full server {}: {}", serverId, e.getMessage());
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Unexpected error getting full server {}: {}", serverId, e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    @PostMapping("/{serverId}/members/{username}")
    public ResponseEntity<ServerDTO> addMemberToServer(@PathVariable Long serverId,
                                                       @PathVariable String username,
                                                       Authentication authentication) {
        try {
            log.info("Adding member {} to server {} by user: {}", username, serverId, authentication.getName());

            Server server = serverService.addMemberToServer(serverId, username, authentication.getName());
            return ResponseEntity.ok(ServerDTO.fromEntity(server));
        } catch (RuntimeException e) {
            log.error("Error adding member to server: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("Unexpected error adding member to server: {}", e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    @DeleteMapping("/{serverId}/members/{username}")
    public ResponseEntity<Void> removeMemberFromServer(@PathVariable Long serverId,
                                                       @PathVariable String username,
                                                       Authentication authentication) {
        try {
            log.info("Removing member {} from server {} by user: {}", username, serverId, authentication.getName());

            serverService.removeMemberFromServer(serverId, username, authentication.getName());
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            log.error("Error removing member from server: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("Unexpected error removing member from server: {}", e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    @PutMapping("/{serverId}")
    public ResponseEntity<ServerDTO> updateServer(@PathVariable Long serverId,
                                                  @RequestBody Server serverUpdates,
                                                  Authentication authentication) {
        try {
            log.info("Updating server {} by user: {}", serverId, authentication.getName());

            Server updatedServer = serverService.updateServer(serverId, serverUpdates, authentication.getName());
            return ResponseEntity.ok(ServerDTO.fromEntity(updatedServer));
        } catch (RuntimeException e) {
            log.error("Error updating server: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("Unexpected error updating server: {}", e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    @DeleteMapping("/{serverId}")
    public ResponseEntity<Void> deleteServer(@PathVariable Long serverId,
                                             Authentication authentication) {
        try {
            log.info("Deleting server {} by user: {}", serverId, authentication.getName());

            serverService.deleteServer(serverId, authentication.getName());
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            log.error("Error deleting server: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("Unexpected error deleting server: {}", e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    // Эндпоинт для проверки существования сервера
    @GetMapping("/{serverId}/exists")
    public ResponseEntity<Boolean> serverExists(@PathVariable Long serverId) {
        try {
            boolean exists = serverService.serverExists(serverId);
            log.info("Server {} exists: {}", serverId, exists);
            return ResponseEntity.ok(exists);
        } catch (Exception e) {
            log.error("Error checking server existence {}: {}", serverId, e.getMessage());
            return ResponseEntity.ok(false);
        }
    }

    // Эндпоинт для получения статистики сервера
    @GetMapping("/{serverId}/stats")
    public ResponseEntity<ServerStats> getServerStats(@PathVariable Long serverId) {
        try {
            log.info("Getting stats for server: {}", serverId);

            int memberCount = serverService.getMemberCount(serverId);
            int channelCount = serverService.getChannelCount(serverId);

            ServerStats stats = new ServerStats(memberCount, channelCount);
            return ResponseEntity.ok(stats);
        } catch (RuntimeException e) {
            log.error("Error getting server stats {}: {}", serverId, e.getMessage());
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Unexpected error getting server stats {}: {}", serverId, e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    // Эндпоинт для проверки доступности
    @GetMapping("/health")
    public ResponseEntity<String> healthCheck() {
        log.info("Server controller health check");
        return ResponseEntity.ok("Server controller is working");
    }

    // Вспомогательный класс для статистики
    @Getter
    public static class ServerStats {
        private final int memberCount;
        private final int channelCount;

        public ServerStats(int memberCount, int channelCount) {
            this.memberCount = memberCount;
            this.channelCount = channelCount;
        }
    }
}