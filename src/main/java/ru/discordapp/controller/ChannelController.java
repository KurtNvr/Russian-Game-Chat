package ru.discordapp.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import ru.discordapp.dto.ChannelDTO;
import ru.discordapp.model.Channel;
import ru.discordapp.service.ChannelService;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/channels")
@RequiredArgsConstructor
public class ChannelController {

    private final ChannelService channelService;

    @PostMapping
    public ResponseEntity<ChannelDTO> createChannel(@RequestBody Channel channel,
                                                    Authentication authentication) {
        Channel createdChannel = channelService.createChannel(channel, authentication.getName());
        return ResponseEntity.ok(ChannelDTO.fromEntity(createdChannel));
    }

    @GetMapping
    public ResponseEntity<List<ChannelDTO>> getUserChannels(Authentication authentication) {
        List<Channel> channels = channelService.getUserChannels(authentication.getName());
        List<ChannelDTO> channelDTOs = channels.stream()
                .map(ChannelDTO::fromEntity)
                .collect(Collectors.toList());
        return ResponseEntity.ok(channelDTOs);
    }

    @PostMapping("/{channelId}/members/{username}")
    public ResponseEntity<ChannelDTO> addMemberToChannel(@PathVariable Long channelId,
                                                         @PathVariable String username,
                                                         Authentication authentication) {
        Channel channel = channelService.addMemberToChannel(channelId, username, authentication.getName());
        return ResponseEntity.ok(ChannelDTO.fromEntity(channel));
    }
}
