package ru.discordapp.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.discordapp.model.Channel;
import ru.discordapp.model.User;
import ru.discordapp.repository.ChannelRepository;
import ru.discordapp.repository.UserRepository;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChannelService {

    private final ChannelRepository channelRepository;
    private final UserRepository userRepository;

    @Transactional
    public Channel createChannel(Channel channel, String creatorUsername) {
        User creator = userRepository.findByUsername(creatorUsername)
                .orElseThrow(() -> new RuntimeException("User not found"));

        channel.setCreatedBy(creator);
        channel.getMembers().add(creator);

        return channelRepository.save(channel);
    }

    @Transactional(readOnly = true)
    public List<Channel> getUserChannels(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return channelRepository.findAccessibleChannels(user.getId());
    }

    @Transactional
    public Channel addMemberToChannel(Long channelId, String username, String currentUsername) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new RuntimeException("Channel not found"));

        // Проверяем права доступа
        if (channel.isPrivate() && !channel.getMembers().stream()
                .anyMatch(user -> user.getUsername().equals(currentUsername))) {
            throw new RuntimeException("Access denied");
        }

        User userToAdd = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        channel.getMembers().add(userToAdd);
        return channelRepository.save(channel);
    }

    @Transactional(readOnly = true)
    public boolean hasAccessToChannel(Long channelId, String username) {
        try {
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            return channelRepository.findByIdAndMember(channelId, user.getId()).isPresent();
        } catch (Exception e) {
            log.error("Error checking channel access for user: {} to channel: {}", username, channelId, e);
            return false;
        }
    }
}
