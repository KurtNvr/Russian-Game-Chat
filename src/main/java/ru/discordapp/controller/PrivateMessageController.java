package ru.discordapp.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import ru.discordapp.model.PrivateMessage;
import ru.discordapp.service.PrivateMessageService;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/private-messages")
@RequiredArgsConstructor
public class PrivateMessageController {

    private final PrivateMessageService privateMessageService;

    @PostMapping("/send")
    public ResponseEntity<?> sendPrivateMessage(@RequestBody Map<String, String> request,
                                                Authentication authentication) {
        try {
            String receiverUsername = request.get("toUser");
            String content = request.get("message");

            if (receiverUsername == null || content == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "toUser and message are required"));
            }

            PrivateMessage message = privateMessageService.sendPrivateMessage(
                    authentication.getName(), receiverUsername, content);

            return ResponseEntity.ok(message);

        } catch (RuntimeException e) {
            log.error("Error sending private message: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/conversation/{username}")
    public ResponseEntity<?> getConversation(@PathVariable String username,
                                             Authentication authentication) {
        try {
            List<PrivateMessage> messages = privateMessageService.getConversation(
                    authentication.getName(), username);

            return ResponseEntity.ok(messages);

        } catch (RuntimeException e) {
            log.error("Error getting conversation: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/recent")
    public ResponseEntity<?> getRecentConversations(Authentication authentication) {
        try {
            List<PrivateMessage> recentConversations = privateMessageService.getRecentConversations(
                    authentication.getName());

            return ResponseEntity.ok(recentConversations);

        } catch (RuntimeException e) {
            log.error("Error getting recent conversations: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/unread")
    public ResponseEntity<?> getUnreadMessages(Authentication authentication) {
        try {
            List<PrivateMessage> unreadMessages = privateMessageService.getUnreadMessages(
                    authentication.getName());

            return ResponseEntity.ok(unreadMessages);

        } catch (RuntimeException e) {
            log.error("Error getting unread messages: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/unread/count")
    public ResponseEntity<?> getUnreadMessagesCount(Authentication authentication) {
        try {
            Long count = privateMessageService.getUnreadMessagesCount(authentication.getName());

            Map<String, Long> response = new HashMap<>();
            response.put("count", count);

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            log.error("Error counting unread messages: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{messageId}/read")
    public ResponseEntity<?> markMessageAsRead(@PathVariable Long messageId,
                                               Authentication authentication) {
        try {
            PrivateMessage message = privateMessageService.markMessageAsRead(messageId, authentication.getName());

            return ResponseEntity.ok(message);

        } catch (RuntimeException e) {
            log.error("Error marking message as read: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/conversation/{username}/read")
    public ResponseEntity<?> markConversationAsRead(@PathVariable String username,
                                                    Authentication authentication) {
        try {
            privateMessageService.markConversationAsRead(authentication.getName(), username);

            return ResponseEntity.ok().build();

        } catch (RuntimeException e) {
            log.error("Error marking conversation as read: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{messageId}")
    public ResponseEntity<?> editMessage(@PathVariable Long messageId,
                                         @RequestBody Map<String, String> request,
                                         Authentication authentication) {
        try {
            String newContent = request.get("content");

            if (newContent == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "content is required"));
            }

            PrivateMessage message = privateMessageService.editMessage(messageId, newContent, authentication.getName());

            return ResponseEntity.ok(message);

        } catch (RuntimeException e) {
            log.error("Error editing message: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{messageId}")
    public ResponseEntity<?> deleteMessage(@PathVariable Long messageId,
                                           Authentication authentication) {
        try {
            PrivateMessage message = privateMessageService.deleteMessage(messageId, authentication.getName());

            return ResponseEntity.ok(message);

        } catch (RuntimeException e) {
            log.error("Error deleting message: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/search")
    public ResponseEntity<?> searchMessages(@RequestParam String query,
                                            Authentication authentication) {
        try {
            List<PrivateMessage> results = privateMessageService.searchMessages(authentication.getName(), query);

            return ResponseEntity.ok(results);

        } catch (RuntimeException e) {
            log.error("Error searching messages: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/attachments")
    public ResponseEntity<?> getMessagesWithAttachments(Authentication authentication) {
        try {
            List<PrivateMessage> messages = privateMessageService.getMessagesWithAttachments(authentication.getName());

            return ResponseEntity.ok(messages);

        } catch (RuntimeException e) {
            log.error("Error getting messages with attachments: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}