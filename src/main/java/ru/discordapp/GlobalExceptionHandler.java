package ru.discordapp;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<String> handleJsonParseError(HttpMessageNotReadableException e) {
        return ResponseEntity.badRequest().body("Неверный формат JSON: " + e.getMessage());
    }

    // ДОБАВЛЯЕМ ОБРАБОТЧИК ДЛЯ ОШИБОК АУТЕНТИФИКАЦИИ
    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<String> handleBadCredentials(BadCredentialsException e) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body("Неверное имя пользователя или пароль");
    }

    // ДОБАВЛЯЕМ ОБРАБОТЧИК ДЛЯ НЕВАЛИДНЫХ ТОКЕНОВ
    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<String> handleRuntimeException(RuntimeException e) {
        if (e.getMessage().contains("Token is invalid")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Токен недействителен или истек");
        }
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body("Внутренняя ошибка сервера: " + e.getMessage());
    }
}