package ru.discordapp.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
public class TurnCredentialService {

    @Value("${webrtc.turn.secret:your-super-secret-key-change-this-in-production}")
    private String turnSecret;

    private final Map<String, Long> temporaryCredentials = new HashMap<>();

    public Map<String, String> generateTemporaryCredentials(String username) {
        // Генерация временных учетных данных (действительны 24 часа)
        long timestamp = System.currentTimeMillis() / 1000 + TimeUnit.HOURS.toSeconds(24);
        String temporaryUsername = timestamp + ":" + username;

        // Здесь должна быть реальная логика генерации с использованием TURN secret
        String credential = generateHMAC(temporaryUsername, turnSecret);

        Map<String, String> credentials = new HashMap<>();
        credentials.put("username", temporaryUsername);
        credentials.put("credential", credential);

        // Сохраняем для валидации
        temporaryCredentials.put(temporaryUsername, timestamp);

        return credentials;
    }

    public boolean validateTemporaryCredentials(String username, String credential) {
        // Валидация временных учетных данных
        Long timestamp = temporaryCredentials.get(username);
        if (timestamp == null) {
            return false;
        }

        // Проверка срока действия
        long currentTime = System.currentTimeMillis() / 1000;
        if (currentTime > timestamp) {
            temporaryCredentials.remove(username);
            return false;
        }

        // Проверка credential
        String expectedCredential = generateHMAC(username, turnSecret);
        return expectedCredential.equals(credential);
    }

    private String generateHMAC(String username, String secret) {
        // Упрощенная реализация - в production используйте реальный HMAC
        // Например: HmacUtils.hmacSha256Hex(secret, username);
        return UUID.randomUUID().toString().replace("-", "").substring(0, 16);
    }

    public void cleanupExpiredCredentials() {
        long currentTime = System.currentTimeMillis() / 1000;
        temporaryCredentials.entrySet().removeIf(entry -> currentTime > entry.getValue());
    }
}