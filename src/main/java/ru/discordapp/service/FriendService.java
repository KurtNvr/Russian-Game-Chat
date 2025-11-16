package ru.discordapp.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.discordapp.dto.FriendDTO;
import ru.discordapp.dto.FriendRequestDTO;
import ru.discordapp.dto.UserDTO;
import ru.discordapp.model.FriendRequest;
import ru.discordapp.model.User;
import ru.discordapp.model.enums.FriendRequestStatus;
import ru.discordapp.model.enums.UserStatus;
import ru.discordapp.repository.FriendRequestRepository;
import ru.discordapp.repository.UserRepository;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class FriendService {

    private final FriendRequestRepository friendRequestRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd.MM.yyyy");

    @Transactional
    public FriendRequestDTO sendFriendRequest(Long senderId, Long receiverId) {
        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new RuntimeException("Sender not found"));
        User receiver = userRepository.findById(receiverId)
                .orElseThrow(() -> new RuntimeException("Receiver not found"));

        // Check if request already exists
        List<FriendRequest> existingRequests = friendRequestRepository
                .findExistingRequestsBetweenUsers(sender, receiver);

        if (!existingRequests.isEmpty()) {
            // Check if there's already a pending request
            boolean hasPending = existingRequests.stream()
                    .anyMatch(req -> req.getStatus() == FriendRequestStatus.PENDING);
            if (hasPending) {
                throw new RuntimeException("Friend request already exists");
            }
        }

        FriendRequest request = new FriendRequest();
        request.setSender(sender);
        request.setReceiver(receiver);
        request.setStatus(FriendRequestStatus.PENDING);

        FriendRequest savedRequest = friendRequestRepository.save(request);

        // Send WebSocket notification
        messagingTemplate.convertAndSendToUser(
                receiver.getId().toString(),
                "/queue/friend-requests",
                convertToDTO(savedRequest)
        );

        return convertToDTO(savedRequest);
    }

    @Transactional
    public FriendRequestDTO acceptFriendRequest(Long requestId, Long userId) {
        FriendRequest request = friendRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Friend request not found"));

        if (!request.getReceiver().getId().equals(userId)) {
            throw new RuntimeException("Not authorized to accept this request");
        }

        request.setStatus(FriendRequestStatus.ACCEPTED);
        FriendRequest updatedRequest = friendRequestRepository.save(request);

        // Create FriendDTO for notification
        FriendDTO friendDTO = new FriendDTO();
        friendDTO.setUser(convertToUserDTO(request.getSender()));
        friendDTO.setFriendshipDate(LocalDateTime.now().format(DATE_FORMATTER));
        friendDTO.setOnline(request.getSender().isOnline()); // Используем исправленный метод

        // Notify both users
        messagingTemplate.convertAndSendToUser(
                request.getSender().getId().toString(),
                "/queue/friends",
                friendDTO
        );

        // Also notify the acceptor
        FriendDTO acceptorFriendDTO = new FriendDTO();
        acceptorFriendDTO.setUser(convertToUserDTO(request.getReceiver()));
        acceptorFriendDTO.setFriendshipDate(LocalDateTime.now().format(DATE_FORMATTER));
        acceptorFriendDTO.setOnline(request.getReceiver().isOnline()); // Используем исправленный метод

        messagingTemplate.convertAndSendToUser(
                userId.toString(),
                "/queue/friends",
                acceptorFriendDTO
        );

        return convertToDTO(updatedRequest);
    }

    @Transactional
    public void declineFriendRequest(Long requestId, Long userId) {
        FriendRequest request = friendRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Friend request not found"));

        if (!request.getReceiver().getId().equals(userId)) {
            throw new RuntimeException("Not authorized to decline this request");
        }

        request.setStatus(FriendRequestStatus.DECLINED);
        friendRequestRepository.save(request);
    }

    @Transactional(readOnly = true)
    public List<FriendDTO> getFriends(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<FriendRequest> acceptedRequests = friendRequestRepository
                .findExistingRequestsBetweenUsers(user, user)
                .stream()
                .filter(req -> req.getStatus() == FriendRequestStatus.ACCEPTED)
                .collect(Collectors.toList());

        return acceptedRequests.stream()
                .map(req -> {
                    User friend = req.getSender().equals(user) ? req.getReceiver() : req.getSender();
                    FriendDTO dto = new FriendDTO();
                    dto.setUser(convertToUserDTO(friend));
                    dto.setFriendshipDate(req.getCreatedAt().format(DATE_FORMATTER));
                    dto.setOnline(friend.isOnline()); // Используем исправленный метод
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<FriendRequestDTO> getPendingRequests(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return friendRequestRepository.findPendingRequestsForUser(user)
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public void removeFriend(Long userId, Long friendId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        User friend = userRepository.findById(friendId)
                .orElseThrow(() -> new RuntimeException("Friend not found"));

        List<FriendRequest> friendRelations = friendRequestRepository
                .findExistingRequestsBetweenUsers(user, friend);

        friendRequestRepository.deleteAll(friendRelations);

        // Notify both users
        messagingTemplate.convertAndSendToUser(
                friendId.toString(),
                "/queue/friends/removed",
                userId
        );

        messagingTemplate.convertAndSendToUser(
                userId.toString(),
                "/queue/friends/removed",
                friendId
        );
    }

    @Transactional(readOnly = true)
    public List<UserDTO> searchUsers(String query, Long currentUserId) {
        // Используем исправленный метод репозитория
        List<User> users = userRepository.findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(query);

        return users.stream()
                .filter(user -> !user.getId().equals(currentUserId)) // Exclude current user
                .map(this::convertToUserDTO)
                .collect(Collectors.toList());
    }

    private FriendRequestDTO convertToDTO(FriendRequest request) {
        FriendRequestDTO dto = new FriendRequestDTO();
        dto.setId(request.getId());
        dto.setSender(convertToUserDTO(request.getSender()));
        dto.setReceiver(convertToUserDTO(request.getReceiver()));
        dto.setStatus(request.getStatus());
        dto.setCreatedAt(request.getCreatedAt());
        dto.setUpdatedAt(request.getUpdatedAt());
        return dto;
    }

    private UserDTO convertToUserDTO(User user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setOnline(user.isOnline()); // Используем исправленный метод
        dto.setStatus(user.getStatus());
        // Добавляем другие поля если нужно
        return dto;
    }

    /**
     * Проверка, являются ли два пользователя друзьями
     */
    @Transactional(readOnly = true)
    public boolean areFriends(Long user1Id, Long user2Id) {
        if (user1Id.equals(user2Id)) {
            return false; // Пользователь не может быть другом самому себе
        }

        try {
            User user1 = userRepository.findById(user1Id)
                    .orElseThrow(() -> new RuntimeException("User not found: " + user1Id));
            User user2 = userRepository.findById(user2Id)
                    .orElseThrow(() -> new RuntimeException("User not found: " + user2Id));

            // Ищем подтвержденные запросы дружбы между пользователями
            List<FriendRequest> friendRequests = friendRequestRepository
                    .findExistingRequestsBetweenUsers(user1, user2);

            return friendRequests.stream()
                    .anyMatch(req -> req.getStatus() == FriendRequestStatus.ACCEPTED);

        } catch (Exception e) {
            log.error("Error checking friendship between {} and {}: {}",
                    user1Id, user2Id, e.getMessage());
            return false;
        }
    }

    /**
     * Проверка, находится ли пользователь в черном списке
     */
    @Transactional(readOnly = true)
    public boolean isBlocked(Long blockerId, Long blockedId) {
        // Пока что не реализована система блокировок
        // Можно добавить позже
        return false;
    }

    /**
     * Получение информации о друге
     */
    @Transactional(readOnly = true)
    public Optional<UserDTO> getFriendInfo(Long userId, Long friendId) {
        if (!areFriends(userId, friendId)) {
            return Optional.empty();
        }

        return userRepository.findById(friendId)
                .map(this::convertToUserDTO);
    }

    /**
     * Проверка доступности пользователя для звонков
     */
    @Transactional(readOnly = true)
    public boolean isUserAvailableForCall(Long userId) {
        try {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            // Проверяем статус пользователя
            return user.isOnline() &&
                    user.getStatus() != UserStatus.DO_NOT_DISTURB &&
                    user.getStatus() != UserStatus.OFFLINE;

        } catch (Exception e) {
            log.error("Error checking user availability: {}", e.getMessage());
            return false;
        }
    }
}