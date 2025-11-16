package ru.discordapp.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import ru.discordapp.dto.UserDTO;
import ru.discordapp.model.User;
import ru.discordapp.service.UserService;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    // ДОБАВЛЯЕМ ЭНДПОИНТ ДЛЯ ПОЛУЧЕНИЯ ТЕКУЩЕГО ПОЛЬЗОВАТЕЛЯ
    @GetMapping("/me")
    public ResponseEntity<UserDTO> getCurrentUser(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        UserDTO userDTO = userService.getCurrentUserDTO(user);
        return ResponseEntity.ok(userDTO);
    }

    @GetMapping("/search")
    public ResponseEntity<List<UserDTO>> searchUsers(
            @RequestParam String q,
            Authentication authentication) {
        Long userId = ((User) authentication.getPrincipal()).getId();
        List<UserDTO> users = userService.searchUsers(q, userId);
        return ResponseEntity.ok(users);
    }
}