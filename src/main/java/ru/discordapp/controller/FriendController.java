// src/main/java/ru/discordapp/controller/FriendController.java
package ru.discordapp.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import ru.discordapp.dto.FriendDTO;
import ru.discordapp.dto.FriendRequestDTO;
import ru.discordapp.dto.UserDTO;
import ru.discordapp.service.FriendService;

import java.util.List;

@RestController
@RequestMapping("/api/friends")
@RequiredArgsConstructor
public class FriendController {

    private final FriendService friendService;

    @PostMapping("/request/{receiverId}")
    public ResponseEntity<FriendRequestDTO> sendFriendRequest(
            @PathVariable Long receiverId,
            Authentication authentication) {

        Long senderId = ((ru.discordapp.model.User) authentication.getPrincipal()).getId();
        FriendRequestDTO request = friendService.sendFriendRequest(senderId, receiverId);
        return ResponseEntity.ok(request);
    }

    @PostMapping("/accept/{requestId}")
    public ResponseEntity<FriendRequestDTO> acceptFriendRequest(
            @PathVariable Long requestId,
            Authentication authentication) {

        Long userId = ((ru.discordapp.model.User) authentication.getPrincipal()).getId();
        FriendRequestDTO request = friendService.acceptFriendRequest(requestId, userId);
        return ResponseEntity.ok(request);
    }

    @PostMapping("/decline/{requestId}")
    public ResponseEntity<Void> declineFriendRequest(
            @PathVariable Long requestId,
            Authentication authentication) {

        Long userId = ((ru.discordapp.model.User) authentication.getPrincipal()).getId();
        friendService.declineFriendRequest(requestId, userId);
        return ResponseEntity.ok().build();
    }

    @GetMapping
    public ResponseEntity<List<FriendDTO>> getFriends(Authentication authentication) {
        Long userId = ((ru.discordapp.model.User) authentication.getPrincipal()).getId();
        List<FriendDTO> friends = friendService.getFriends(userId);
        return ResponseEntity.ok(friends);
    }

    @GetMapping("/requests/pending")
    public ResponseEntity<List<FriendRequestDTO>> getPendingRequests(Authentication authentication) {
        Long userId = ((ru.discordapp.model.User) authentication.getPrincipal()).getId();
        List<FriendRequestDTO> requests = friendService.getPendingRequests(userId);
        return ResponseEntity.ok(requests);
    }

    @DeleteMapping("/{friendId}")
    public ResponseEntity<Void> removeFriend(
            @PathVariable Long friendId,
            Authentication authentication) {

        Long userId = ((ru.discordapp.model.User) authentication.getPrincipal()).getId();
        friendService.removeFriend(userId, friendId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/search")
    public ResponseEntity<List<UserDTO>> searchUsers(
            @RequestParam String q,
            Authentication authentication) {

        Long userId = ((ru.discordapp.model.User) authentication.getPrincipal()).getId();
        List<UserDTO> users = friendService.searchUsers(q, userId);
        return ResponseEntity.ok(users);
    }
}