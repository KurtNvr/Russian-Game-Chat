package ru.discordapp.dto;

import lombok.Getter;
import lombok.Setter;
import ru.discordapp.model.Channel;
import ru.discordapp.model.enums.ChannelType;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.stream.Collectors;

@Getter
@Setter
public class ChannelDTO {
    private Long id;
    private String name;
    private String description;
    private ChannelType type;
    private String createdBy;
    private LocalDateTime createdAt;
    private boolean isPrivate;
    private Set<String> memberUsernames;

    public static ChannelDTO fromEntity(Channel channel) {
        ChannelDTO dto = new ChannelDTO();
        dto.setId(channel.getId());
        dto.setName(channel.getName());
        dto.setDescription(channel.getDescription());
        dto.setType(channel.getType());
        dto.setCreatedBy(channel.getCreatedBy().getUsername());
        dto.setCreatedAt(channel.getCreatedAt());
        dto.setPrivate(channel.isPrivate());
        dto.setMemberUsernames(channel.getMembers().stream()
                .map(user -> user.getUsername())
                .collect(Collectors.toSet()));
        return dto;
    }
}