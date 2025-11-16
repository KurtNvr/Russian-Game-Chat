package ru.discordapp.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import ru.discordapp.dto.CreateInviteRequest;
import ru.discordapp.dto.ServerDTO;
import ru.discordapp.dto.ServerInviteDTO;
import ru.discordapp.model.Server;
import ru.discordapp.model.ServerInvite;
import ru.discordapp.service.ServerInviteService;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequestMapping("/api/servers/{serverId}/invites")
@RequiredArgsConstructor
public class ServerInviteController {

    private final ServerInviteService serverInviteService;

    @PostMapping
    public ResponseEntity<ServerInviteDTO> createInvite(@PathVariable Long serverId,
                                                        @RequestBody CreateInviteRequest request,
                                                        Authentication authentication) {
        try {
            ServerInvite invite = serverInviteService.createInvite(serverId, authentication.getName(), request);
            return ResponseEntity.ok(ServerInviteDTO.fromEntity(invite));
        } catch (RuntimeException e) {
            log.error("Error creating invite: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/{inviteCode}/join")
    public ResponseEntity<ServerDTO> joinServerByInvite(@PathVariable String inviteCode,
                                                        Authentication authentication) {
        try {
            Server server = serverInviteService.joinServerByInvite(inviteCode, authentication.getName());
            return ResponseEntity.ok(ServerDTO.fromEntity(server));
        } catch (RuntimeException e) {
            log.error("Error joining server by invite: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping
    public ResponseEntity<List<ServerInviteDTO>> getServerInvites(@PathVariable Long serverId,
                                                                  Authentication authentication) {
        try {
            List<ServerInvite> invites = serverInviteService.getServerInvites(serverId, authentication.getName());
            List<ServerInviteDTO> inviteDTOs = invites.stream()
                    .map(ServerInviteDTO::fromEntity)
                    .collect(Collectors.toList());
            return ResponseEntity.ok(inviteDTOs);
        } catch (RuntimeException e) {
            log.error("Error getting server invites: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/{inviteCode}")
    public ResponseEntity<Void> revokeInvite(@PathVariable Long serverId,
                                             @PathVariable String inviteCode,
                                             Authentication authentication) {
        try {
            serverInviteService.revokeInvite(inviteCode, authentication.getName());
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            log.error("Error revoking invite: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/info/{inviteCode}")
    public ResponseEntity<ServerInviteDTO> getInviteInfo(@PathVariable String inviteCode) {
        try {
            ServerInvite invite = serverInviteService.getInviteInfo(inviteCode);
            return ResponseEntity.ok(ServerInviteDTO.fromEntity(invite));
        } catch (RuntimeException e) {
            log.error("Error getting invite info: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }
}
