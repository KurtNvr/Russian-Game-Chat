package ru.discordapp.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import ru.discordapp.dto.VoiceChannelDTO;
import ru.discordapp.dto.VoiceSessionDTO;
import ru.discordapp.service.VoiceChannelService;

import java.util.List;

@RestController
@RequestMapping("/api/voice")
@RequiredArgsConstructor
public class VoiceChannelController {

    private final VoiceChannelService voiceChannelService;

    @GetMapping("/channels/server/{serverId}")
    public ResponseEntity<List<VoiceChannelDTO>> getChannelsByServer(@PathVariable Long serverId) {
        return ResponseEntity.ok(voiceChannelService.getChannelsByServer(serverId));
    }

    @GetMapping("/channels/{channelId}")
    public ResponseEntity<VoiceChannelDTO> getChannel(@PathVariable Long channelId) {
        return ResponseEntity.ok(voiceChannelService.getChannelById(channelId));
    }

    @PostMapping("/channels")
    public ResponseEntity<VoiceChannelDTO> createChannel(@RequestBody VoiceChannelDTO.CreateRequest request) {
        return ResponseEntity.ok(voiceChannelService.createChannel(request));
    }

    @PutMapping("/channels/{channelId}")
    public ResponseEntity<VoiceChannelDTO> updateChannel(
            @PathVariable Long channelId,
            @RequestBody VoiceChannelDTO.UpdateRequest request) {
        return ResponseEntity.ok(voiceChannelService.updateChannel(channelId, request));
    }

    @DeleteMapping("/channels/{channelId}")
    public ResponseEntity<Void> deleteChannel(@PathVariable Long channelId) {
        voiceChannelService.deleteChannel(channelId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/join")
    public ResponseEntity<VoiceSessionDTO> joinChannel(
            @RequestBody VoiceSessionDTO.JoinRequest request,
            Authentication authentication) {
        // Get user ID from authentication
        Long userId = getUserIdFromAuthentication(authentication);
        return ResponseEntity.ok(voiceChannelService.joinChannel(userId, request.getChannelId()));
    }

    @PostMapping("/leave")
    public ResponseEntity<Void> leaveChannel(Authentication authentication) {
        Long userId = getUserIdFromAuthentication(authentication);
        voiceChannelService.leaveChannel(userId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/channels/{channelId}/participants")
    public ResponseEntity<List<VoiceSessionDTO>> getParticipants(@PathVariable Long channelId) {
        return ResponseEntity.ok(voiceChannelService.getChannelParticipants(channelId));
    }

    private Long getUserIdFromAuthentication(Authentication authentication) {
        // Implementation depends on your UserDetails implementation
        // This is a simplified version
        return 1L; // Replace with actual user ID extraction
    }
}