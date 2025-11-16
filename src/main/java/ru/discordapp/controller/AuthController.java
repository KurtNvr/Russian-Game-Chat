package ru.discordapp.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import ru.discordapp.dto.AuthDTO;
import ru.discordapp.service.AuthService;

/**
 * Контроллер для аутентификации и регистрации
 */
@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/signin")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody AuthDTO.LoginRequest loginRequest) {
        AuthDTO.JwtResponse response = authService.authenticateUser(loginRequest);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/signup")
    public ResponseEntity<?> registerUser(@Valid @RequestBody AuthDTO.SignupRequest signUpRequest) {
        AuthDTO.MessageResponse response = authService.registerUser(signUpRequest);
        return ResponseEntity.ok(response);
    }

    // ДОБАВЛЯЕМ НОВЫЙ ЭНДПОИНТ ДЛЯ ВЫХОДА
    @PostMapping("/signout")
    public ResponseEntity<?> logoutUser(HttpServletRequest request) {
        AuthDTO.MessageResponse response = authService.logoutUser(request);
        return ResponseEntity.ok(response);
    }

    // ДОБАВЛЯЕМ ЭНДПОИНТ ДЛЯ ПРОВЕРКИ ВАЛИДНОСТИ ТОКЕНА
    @GetMapping("/validate")
    public ResponseEntity<?> validateToken() {
        AuthDTO.JwtResponse response = authService.validateToken();
        return ResponseEntity.ok(response);
    }
}