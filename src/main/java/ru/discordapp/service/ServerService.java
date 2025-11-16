// service/ServerService.java
package ru.discordapp.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.discordapp.model.*;
import ru.discordapp.model.enums.ChannelType;
import ru.discordapp.repository.ServerRepository;
import ru.discordapp.repository.UserRepository;

import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class ServerService {

    private final ServerRepository serverRepository;
    private final UserRepository userRepository;
    private final ChannelService channelService;

    @Transactional(readOnly = true)
    public Optional<Server> getServerById(Long serverId) {
        log.info("Getting server by ID: {}", serverId);
        return serverRepository.findById(serverId);
    }

    @Transactional(readOnly = true)
    public Optional<Server> getServerWithChannels(Long serverId) {
        log.info("Getting server with channels by ID: {}", serverId);
        Optional<Server> server = serverRepository.findById(serverId);

        // В Spring Data JPA с правильными настройками LAZY loading,
        // каналы должны автоматически подгружаться при обращении
        server.ifPresent(s -> {
            // Инициализируем коллекцию каналов если нужно
            if (s.getChannels() != null) {
                s.getChannels().size(); // Это загрузит коллекцию
            }
        });

        return server;
    }

    @Transactional(readOnly = true)
    public Optional<Server> getServerWithMembers(Long serverId) {
        log.info("Getting server with members by ID: {}", serverId);
        Optional<Server> server = serverRepository.findById(serverId);

        server.ifPresent(s -> {
            // Инициализируем коллекцию участников если нужно
            if (s.getMembers() != null) {
                s.getMembers().size(); // Это загрузит коллекцию
            }
        });

        return server;
    }

    @Transactional(readOnly = true)
    public Optional<Server> getServerWithChannelsAndMembers(Long serverId) {
        log.info("Getting server with channels and members by ID: {}", serverId);
        Optional<Server> server = serverRepository.findById(serverId);

        server.ifPresent(s -> {
            // Инициализируем обе коллекции
            if (s.getChannels() != null) {
                s.getChannels().size();
            }
            if (s.getMembers() != null) {
                s.getMembers().size();
            }
        });

        return server;
    }

    @Transactional
    public Server createServer(Server server, String ownerUsername) {
        User owner = userRepository.findByUsername(ownerUsername)
                .orElseThrow(() -> new RuntimeException("User not found: " + ownerUsername));

        server.setOwner(owner);
        server.addMember(owner); // Владелец автоматически становится участником

        // Создаем общие каналы по умолчанию
        Channel generalChannel = new Channel();
        generalChannel.setName("general");
        generalChannel.setDescription("General chat");
        generalChannel.setType(ChannelType.TEXT);
        generalChannel.setCreatedBy(owner);
        server.addChannel(generalChannel);

        Channel voiceChannel = new Channel();
        voiceChannel.setName("General Voice");
        voiceChannel.setDescription("General voice channel");
        voiceChannel.setType(ChannelType.VOICE);
        voiceChannel.setCreatedBy(owner);
        server.addChannel(voiceChannel);

        Server savedServer = serverRepository.save(server);
        log.info("Server created: {} by user: {}", savedServer.getName(), ownerUsername);

        return savedServer;
    }

    @Transactional(readOnly = true)
    public List<Server> getUserServers(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));

        List<Server> servers = serverRepository.findByMembersContaining(user);
        log.info("Found {} servers for user: {}", servers.size(), username);

        return servers;
    }

    @Transactional(readOnly = true)
    public List<Server> getPublicServers() {
        List<Server> servers = serverRepository.findByIsPublicTrue();
        log.info("Found {} public servers", servers.size());
        return servers;
    }

    @Transactional
    public Server addMemberToServer(Long serverId, String username, String currentUsername) {
        Server server = serverRepository.findById(serverId)
                .orElseThrow(() -> new RuntimeException("Server not found"));

        // Проверяем права доступа
        if (!server.isPublic() && !isUserMember(serverId, currentUsername)) {
            throw new RuntimeException("Access denied to server");
        }

        User userToAdd = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));

        server.addMember(userToAdd);
        Server updatedServer = serverRepository.save(server);

        log.info("User {} added to server {} by {}", username, server.getName(), currentUsername);
        return updatedServer;
    }

    @Transactional
    public void removeMemberFromServer(Long serverId, String username, String currentUsername) {
        Server server = serverRepository.findById(serverId)
                .orElseThrow(() -> new RuntimeException("Server not found"));

        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        // Только владелец может удалять участников (или сам участник может выйти)
        if (!server.getOwner().getId().equals(currentUser.getId()) && !currentUsername.equals(username)) {
            throw new RuntimeException("No permission to remove member");
        }

        // Владелец не может покинуть сервер (должен передать владение или удалить сервер)
        if (server.getOwner().getUsername().equals(username)) {
            throw new RuntimeException("Server owner cannot leave the server");
        }

        User userToRemove = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));

        server.removeMember(userToRemove);
        serverRepository.save(server);

        log.info("User {} removed from server {} by {}", username, server.getName(), currentUsername);
    }

    @Transactional(readOnly = true)
    public boolean isUserMember(Long serverId, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));

        return serverRepository.isUserMemberOfServer(serverId, user.getId());
    }

    @Transactional(readOnly = true)
    public boolean isUserOwner(Long serverId, String username) {
        Server server = serverRepository.findById(serverId)
                .orElseThrow(() -> new RuntimeException("Server not found"));

        return server.getOwner().getUsername().equals(username);
    }

    @Transactional
    public Server updateServer(Long serverId, Server serverUpdates, String username) {
        Server server = serverRepository.findById(serverId)
                .orElseThrow(() -> new RuntimeException("Server not found"));

        if (!server.getOwner().getUsername().equals(username)) {
            throw new RuntimeException("Only server owner can update server");
        }

        if (serverUpdates.getName() != null) {
            server.setName(serverUpdates.getName());
        }
        if (serverUpdates.getDescription() != null) {
            server.setDescription(serverUpdates.getDescription());
        }
        if (serverUpdates.getIconUrl() != null) {
            server.setIconUrl(serverUpdates.getIconUrl());
        }

        Server updatedServer = serverRepository.save(server);
        log.info("Server {} updated by user: {}", serverId, username);

        return updatedServer;
    }

    @Transactional
    public void deleteServer(Long serverId, String username) {
        Server server = serverRepository.findById(serverId)
                .orElseThrow(() -> new RuntimeException("Server not found"));

        if (!server.getOwner().getUsername().equals(username)) {
            throw new RuntimeException("Only server owner can delete server");
        }

        serverRepository.delete(server);
        log.info("Server {} deleted by user: {}", serverId, username);
    }

    // Новый метод для проверки существования сервера
    @Transactional(readOnly = true)
    public boolean serverExists(Long serverId) {
        return serverRepository.existsById(serverId);
    }

    // Новый метод для получения количества участников сервера
    @Transactional(readOnly = true)
    public int getMemberCount(Long serverId) {
        Server server = serverRepository.findById(serverId)
                .orElseThrow(() -> new RuntimeException("Server not found"));

        return server.getMembers() != null ? server.getMembers().size() : 0;
    }

    // Новый метод для получения количества каналов сервера
    @Transactional(readOnly = true)
    public int getChannelCount(Long serverId) {
        Server server = serverRepository.findById(serverId)
                .orElseThrow(() -> new RuntimeException("Server not found"));

        return server.getChannels() != null ? server.getChannels().size() : 0;
    }
}