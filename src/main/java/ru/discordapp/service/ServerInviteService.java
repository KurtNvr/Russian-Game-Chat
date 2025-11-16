package ru.discordapp.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.discordapp.dto.CreateInviteRequest;
import ru.discordapp.model.Server;
import ru.discordapp.model.ServerInvite;
import ru.discordapp.model.User;
import ru.discordapp.repository.ServerInviteRepository;
import ru.discordapp.repository.ServerRepository;
import ru.discordapp.repository.UserRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class ServerInviteService {

    private final ServerInviteRepository serverInviteRepository;
    private final ServerRepository serverRepository;
    private final UserRepository userRepository;
    private final ServerService serverService;

    @Transactional
    public ServerInvite createInvite(Long serverId, String username, CreateInviteRequest request) {
        Server server = serverRepository.findById(serverId)
                .orElseThrow(() -> new RuntimeException("Server not found"));

        User creator = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));

        // Проверяем права - только участники сервера могут создавать инвайты
        if (!serverService.isUserMember(serverId, username)) {
            throw new RuntimeException("Access denied to server");
        }

        ServerInvite invite = new ServerInvite();
        invite.setServer(server);
        invite.setCreatedBy(creator);
        invite.setExpiresAt(request.getExpiresAt());
        invite.setMaxUses(request.getMaxUses());
        invite.setInviteCode(generateUniqueInviteCode());

        ServerInvite savedInvite = serverInviteRepository.save(invite);
        log.info("Invite created for server {} by user: {}", server.getName(), username);

        return savedInvite;
    }

    @Transactional
    public Server joinServerByInvite(String inviteCode, String username) {
        ServerInvite invite = serverInviteRepository.findByInviteCode(inviteCode)
                .orElseThrow(() -> new RuntimeException("Invite not found or expired"));

        if (!invite.isValid()) {
            throw new RuntimeException("Invite is no longer valid");
        }

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));

        Server server = invite.getServer();

        // Проверяем, не является ли пользователь уже участником
        if (serverService.isUserMember(server.getId(), username)) {
            throw new RuntimeException("User is already a member of this server");
        }

        // Добавляем пользователя в сервер
        server.addMember(user);
        serverRepository.save(server);

        // Обновляем счетчик использования инвайта
        invite.incrementUses();
        serverInviteRepository.save(invite);

        log.info("User {} joined server {} using invite code {}", username, server.getName(), inviteCode);
        return server;
    }

    @Transactional(readOnly = true)
    public List<ServerInvite> getServerInvites(Long serverId, String username) {
        if (!serverService.isUserMember(serverId, username)) {
            throw new RuntimeException("Access denied to server");
        }

        return serverInviteRepository.findByServerId(serverId);
    }

    @Transactional
    public void revokeInvite(String inviteCode, String username) {
        ServerInvite invite = serverInviteRepository.findByInviteCode(inviteCode)
                .orElseThrow(() -> new RuntimeException("Invite not found"));

        // Проверяем права - только создатель инвайта или владелец сервера могут отозвать
        if (!invite.getCreatedBy().getUsername().equals(username) &&
                !serverService.isUserOwner(invite.getServer().getId(), username)) {
            throw new RuntimeException("No permission to revoke this invite");
        }

        invite.setActive(false);
        serverInviteRepository.save(invite);

        log.info("Invite {} revoked by user: {}", inviteCode, username);
    }

    @Transactional(readOnly = true)
    public ServerInvite getInviteInfo(String inviteCode) {
        ServerInvite invite = serverInviteRepository.findByInviteCode(inviteCode)
                .orElseThrow(() -> new RuntimeException("Invite not found"));

        if (!invite.isValid()) {
            throw new RuntimeException("Invite is no longer valid");
        }

        return invite;
    }

    private String generateUniqueInviteCode() {
        String code;
        do {
            code = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (serverInviteRepository.findByInviteCode(code).isPresent());

        return code;
    }
}