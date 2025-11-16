package ru.discordapp.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.discordapp.dto.UserDTO;
import ru.discordapp.dto.VoiceSessionDTO;
import ru.discordapp.model.*;
import ru.discordapp.repository.*;
import ru.discordapp.dto.VoiceChannelDTO;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VoiceChannelService {

    private final VoiceChannelRepository voiceChannelRepository;
    private final VoiceSessionRepository voiceSessionRepository;
    private final ServerRepository serverRepository;
    private final UserRepository userRepository;

    public List<VoiceChannelDTO> getChannelsByServer(Long serverId) {
        return voiceChannelRepository.findByServerId(serverId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public VoiceChannelDTO getChannelById(Long channelId) {
        return voiceChannelRepository.findById(channelId)
                .map(this::convertToDTO)
                .orElseThrow(() -> new RuntimeException("Voice channel not found"));
    }

    @Transactional
    public VoiceChannelDTO createChannel(VoiceChannelDTO.CreateRequest request) {
        Server server = serverRepository.findById(request.getServerId())
                .orElseThrow(() -> new RuntimeException("Server not found"));

        VoiceChannel channel = new VoiceChannel();
        channel.setName(request.getName());
        channel.setDescription(request.getDescription());
        channel.setServer(server);
        channel.setUserLimit(request.getUserLimit());

        VoiceChannel saved = voiceChannelRepository.save(channel);
        return convertToDTO(saved);
    }

    @Transactional
    public VoiceChannelDTO updateChannel(Long channelId, VoiceChannelDTO.UpdateRequest request) {
        VoiceChannel channel = voiceChannelRepository.findById(channelId)
                .orElseThrow(() -> new RuntimeException("Voice channel not found"));

        channel.setName(request.getName());
        channel.setDescription(request.getDescription());
        channel.setUserLimit(request.getUserLimit());

        VoiceChannel updated = voiceChannelRepository.save(channel);
        return convertToDTO(updated);
    }

    @Transactional
    public void deleteChannel(Long channelId) {
        VoiceChannel channel = voiceChannelRepository.findById(channelId)
                .orElseThrow(() -> new RuntimeException("Voice channel not found"));
        voiceChannelRepository.delete(channel);
    }

    @Transactional
    public VoiceSessionDTO joinChannel(Long userId, Long channelId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        VoiceChannel channel = voiceChannelRepository.findById(channelId)
                .orElseThrow(() -> new RuntimeException("Voice channel not found"));

        // Check if user is already in a voice channel
        voiceSessionRepository.findByUserAndActiveTrue(user)
                .ifPresent(session -> {
                    session.setActive(false);
                    session.setLeftAt(java.time.LocalDateTime.now());
                    voiceSessionRepository.save(session);
                });

        // Check user limit
        Integer currentParticipants = voiceSessionRepository.countActiveParticipants(channelId);
        if (channel.getUserLimit() != null && currentParticipants >= channel.getUserLimit()) {
            throw new RuntimeException("Voice channel is full");
        }

        VoiceSession session = new VoiceSession();
        session.setUser(user);
        session.setChannel(channel);
        session.setActive(true);

        VoiceSession saved = voiceSessionRepository.save(session);
        return convertToSessionDTO(saved);
    }

    @Transactional
    public void leaveChannel(Long userId) {
        VoiceSession session = voiceSessionRepository.findByUserAndActiveTrue(
                        userRepository.findById(userId)
                                .orElseThrow(() -> new RuntimeException("User not found")))
                .orElseThrow(() -> new RuntimeException("User not in any voice channel"));

        session.setActive(false);
        session.setLeftAt(java.time.LocalDateTime.now());
        voiceSessionRepository.save(session);
    }

    public List<VoiceSessionDTO> getChannelParticipants(Long channelId) {
        return voiceSessionRepository.findActiveSessionsByChannelId(channelId).stream()
                .map(this::convertToSessionDTO)
                .collect(Collectors.toList());
    }

    private VoiceChannelDTO convertToDTO(VoiceChannel channel) {
        VoiceChannelDTO dto = new VoiceChannelDTO();
        dto.setId(channel.getId());
        dto.setName(channel.getName());
        dto.setDescription(channel.getDescription());
        dto.setServerId(channel.getServer().getId());
        dto.setUserLimit(channel.getUserLimit());
        dto.setCreatedAt(channel.getCreatedAt());

        Integer participantCount = voiceSessionRepository.countActiveParticipants(channel.getId());
        dto.setParticipantCount(participantCount);

        return dto;
    }

    private VoiceSessionDTO convertToSessionDTO(VoiceSession session) {
        VoiceSessionDTO dto = new VoiceSessionDTO();
        dto.setId(session.getId());
        dto.setUser(convertToUserDTO(session.getUser()));
        dto.setChannelId(session.getChannel().getId());
        dto.setJoinedAt(session.getJoinedAt());
        dto.setLeftAt(session.getLeftAt());
        dto.setActive(session.getActive());
        return dto;
    }

    private UserDTO convertToUserDTO(User user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        return dto;
    }
}