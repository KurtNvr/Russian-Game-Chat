package ru.discordapp.service;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.discordapp.dto.UserDTO;
import ru.discordapp.model.User;
import ru.discordapp.model.enums.UserStatus;
import ru.discordapp.repository.UserRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final PasswordEncoder passwordEncoder;

    // ========== ОСНОВНЫЕ МЕТОДЫ ДЛЯ ПОЛЬЗОВАТЕЛЕЙ ==========

    /**
     * Получение текущего пользователя в формате DTO
     */
    public UserDTO getCurrentUserDTO(User user) {
        return convertToDTO(user);
    }

    /**
     * Конвертация User в UserDTO
     */
    public UserDTO convertToDTO(User user) {
        if (user == null) {
            return null;
        }

        UserDTO userDTO = new UserDTO();
        userDTO.setId(user.getId());
        userDTO.setUsername(user.getUsername());
        userDTO.setEmail(user.getEmail());
        userDTO.setStatus(user.getStatus());
        userDTO.setOnline(user.getIsOnline());
        userDTO.setAvatarUrl(user.getAvatarUrl());

        return userDTO;
    }

    /**
     * Поиск пользователей по имени или email
     */
    public List<UserDTO> searchUsers(String query, Long excludeUserId) {
        List<User> users = userRepository.findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(query);

        return users.stream()
                .filter(user -> !user.getId().equals(excludeUserId))
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    /**
     * Получение пользователя по ID
     */
    public Optional<UserDTO> getUserById(Long userId) {
        return userRepository.findById(userId)
                .map(this::convertToDTO);
    }

    /**
     * Получение пользователя по username
     */
    public Optional<UserDTO> getUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .map(this::convertToDTO);
    }

    /**
     * Получение всех пользователей (для админа)
     */
    public List<UserDTO> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    // ========== МЕТОДЫ СТАТУСА ПОЛЬЗОВАТЕЛЯ ==========

    @Transactional
    public void setUserOnline(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setIsOnline(true);
        user.setStatus(UserStatus.ONLINE);
        user.setLastSeen(LocalDateTime.now());
        userRepository.save(user);

        // Уведомляем о изменении статуса
        notifyUserStatusChange(user);
    }

    @Transactional
    public void setUserOffline(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setIsOnline(false);
        user.setStatus(UserStatus.OFFLINE);
        user.setLastSeen(LocalDateTime.now());
        userRepository.save(user);

        // Уведомляем о изменении статуса
        notifyUserStatusChange(user);
    }

    @Transactional
    public void setUserStatus(Long userId, UserStatus status) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setStatus(status);
        if (status == UserStatus.OFFLINE) {
            user.setIsOnline(false);
            user.setLastSeen(LocalDateTime.now());
        } else {
            user.setIsOnline(true);
        }
        userRepository.save(user);

        // Уведомляем о изменении статуса
        notifyUserStatusChange(user);
    }

    @Transactional
    public void updateUserLastSeen(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setLastSeen(LocalDateTime.now());
        userRepository.save(user);
    }

    // ========== УТИЛИТНЫЕ МЕТОДЫ ==========

    /**
     * Проверка существования пользователя по username
     */
    public boolean existsByUsername(String username) {
        return userRepository.existsByUsername(username);
    }

    /**
     * Проверка существования пользователя по email
     */
    public boolean existsByEmail(String email) {
        return userRepository.existsByEmail(email);
    }

    /**
     * Получение пользователя по email
     */
    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    /**
     * Создание хеша пароля
     */
    public String hashPassword(String password) {
        return passwordEncoder.encode(password);
    }

    /**
     * Проверка пароля
     */
    public boolean checkPassword(String password, String hashedPassword) {
        return passwordEncoder.matches(password, hashedPassword);
    }

    /**
     * Обновление аватара пользователя
     */
    @Transactional
    public void updateUserAvatar(Long userId, String avatarUrl) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setAvatarUrl(avatarUrl);
        userRepository.save(user);
    }

    /**
     * Обновление профиля пользователя
     */
    @Transactional
    public UserDTO updateUserProfile(Long userId, String firstName, String lastName, String avatarUrl) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (firstName != null) user.setFirstName(firstName);
        if (lastName != null) user.setLastName(lastName);
        if (avatarUrl != null) user.setAvatarUrl(avatarUrl);

        userRepository.save(user);
        return convertToDTO(user);
    }

    // ========== PRIVATE METHODS ==========

    private void notifyUserStatusChange(User user) {
        try {
            UserStatusEvent event = new UserStatusEvent(
                    user.getId(),
                    user.getStatus(),
                    user.getIsOnline(),
                    user.getLastSeen()
            );

            messagingTemplate.convertAndSend("/topic/user-status", event);
            System.out.println("📢 User status notification sent: " + user.getUsername() + " - " + user.getStatus());
        } catch (Exception e) {
            System.err.println("❌ Failed to send user status notification: " + e.getMessage());
        }
    }

    // ========== INNER CLASSES ==========

    /**
     * DTO для события изменения статуса пользователя
     */
    @Setter
    @Getter
    public static class UserStatusEvent {
        // Геттеры и сеттеры
        private Long userId;
        private UserStatus status;
        private boolean online;
        private LocalDateTime lastSeen;

        public UserStatusEvent() {}

        public UserStatusEvent(Long userId, UserStatus status, boolean online, LocalDateTime lastSeen) {
            this.userId = userId;
            this.status = status;
            this.online = online;
            this.lastSeen = lastSeen;
        }

    }
}