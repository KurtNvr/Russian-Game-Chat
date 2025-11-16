package ru.discordapp;

import io.jsonwebtoken.Jwts;
import javax.crypto.SecretKey;
import java.util.Base64;

public class KeyGenerator {
    public static void main(String[] args) {
        // Генерация безопасного ключа для алгоритма HS256
        SecretKey key = Jwts.SIG.HS256.key().build();
        // Преобразование ключа в Base64 строку для хранения в properties
        String secretString = Base64.getEncoder().encodeToString(key.getEncoded());
        System.out.println("Your new secret key: " + secretString);
    }
}
