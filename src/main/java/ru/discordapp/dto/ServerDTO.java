package ru.discordapp.dto;

import lombok.Getter;
import lombok.Setter;
import ru.discordapp.model.Server;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.stream.Collectors;

@Getter
@Setter
public class ServerDTO {
    private Long id;
    private String name;
    private String description;
    private String iconUrl;
    private String ownerUsername;
    private LocalDateTime createdAt;
    private boolean isPublic;
    private Set<String> memberUsernames;
    private int memberCount;
    private int channelCount;

    public static ServerDTO fromEntity(Server server) {
        ServerDTO dto = new ServerDTO();
        dto.setId(server.getId());
        dto.setName(server.getName());
        dto.setDescription(server.getDescription());
        dto.setIconUrl(server.getIconUrl());
        dto.setOwnerUsername(server.getOwner().getUsername());
        dto.setCreatedAt(server.getCreatedAt());
        dto.setPublic(server.isPublic());
        dto.setMemberUsernames(server.getMembers().stream()
                .map(user -> user.getUsername())
                .collect(Collectors.toSet()));
        dto.setMemberCount(server.getMembers().size());
        dto.setChannelCount(server.getChannels().size());
        return dto;
    }
}
