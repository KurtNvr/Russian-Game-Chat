package ru.discordapp.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import ru.discordapp.model.User;
import ru.discordapp.repository.UserRepository;
import ru.discordapp.service.FileStorageService;

import java.nio.file.Files;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/files")
@RequiredArgsConstructor
public class FileController {

    private final FileStorageService fileStorageService;
    private final UserRepository userRepository;

    @Value("${app.file-storage.base-url:/api/files}")
    private String baseUrl;

    /**
     * Загрузка TURN сертификата
     */
    @PostMapping("/upload/turn-certificate")
    public ResponseEntity<?> uploadTurnCertificate(@RequestParam("file") MultipartFile file,
                                                   @RequestParam("certificateType") String certificateType,
                                                   Authentication authentication) {
        try {
            String username = authentication.getName();
            log.info("Uploading TURN certificate type: {} by user: {}", certificateType, username);

            // Проверяем права администратора
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            if (!user.getRoles().stream().anyMatch(role ->
                    role.getName().name().equals("ADMIN"))) {
                return ResponseEntity.status(403).body(Map.of("error", "Admin access required"));
            }

            // Валидация сертификата
            validateCertificateFile(file);

            // Сохраняем файл
            String filename = fileStorageService.storeTurnCertificate(file, certificateType);
            String fileUrl = baseUrl + "/turn-certs/" + filename;

            Map<String, Object> response = new HashMap<>();
            response.put("message", "TURN certificate uploaded successfully");
            response.put("filename", filename);
            response.put("url", fileUrl);
            response.put("certificateType", certificateType);
            response.put("size", file.getSize());
            response.put("contentType", file.getContentType());

            log.info("TURN certificate uploaded successfully: {}, type: {}", filename, certificateType);
            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            log.error("Error uploading TURN certificate: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Unexpected error uploading TURN certificate: {}", e.getMessage());
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to upload TURN certificate"));
        }
    }

    /**
     * Получение TURN сертификата
     */
    @GetMapping("/turn-certs/{filename:.+}")
    public ResponseEntity<Resource> getTurnCertificate(@PathVariable String filename) {
        try {
            Resource file = fileStorageService.loadTurnCertificate(filename);

            String contentType = Files.probeContentType(file.getFile().toPath());
            if (contentType == null) {
                contentType = "application/octet-stream";
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" + file.getFilename() + "\"")
                    .body(file);

        } catch (Exception e) {
            log.error("Error loading TURN certificate: {}", filename);
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Загрузка аватара пользователя
     */
    @PostMapping("/upload/avatar")
    public ResponseEntity<?> uploadAvatar(@RequestParam("file") MultipartFile file,
                                          Authentication authentication) {
        try {
            String username = authentication.getName();
            log.info("Uploading avatar for user: {}", username);

            // Валидация файла
            validateImageFile(file);

            // Сохраняем файл
            String filename = fileStorageService.storeUserAvatar(file, username);
            String fileUrl = baseUrl + "/avatars/" + filename;

            // Обновляем аватар пользователя в базе данных
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));
            user.setAvatarUrl(fileUrl);
            userRepository.save(user);

            Map<String, Object> response = new HashMap<>();
            response.put("message", "Avatar uploaded successfully");
            response.put("filename", filename);
            response.put("url", fileUrl);
            response.put("size", file.getSize());
            response.put("contentType", file.getContentType());

            log.info("Avatar uploaded successfully for user: {}, filename: {}", username, filename);
            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            log.error("Error uploading avatar for user {}: {}", authentication.getName(), e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Unexpected error uploading avatar: {}", e.getMessage());
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to upload avatar"));
        }
    }

    /**
     * Загрузка иконки сервера
     */
    @PostMapping("/upload/server-icon")
    public ResponseEntity<?> uploadServerIcon(@RequestParam("file") MultipartFile file,
                                              @RequestParam("serverId") Long serverId,
                                              Authentication authentication) {
        try {
            String username = authentication.getName();
            log.info("Uploading server icon for server: {} by user: {}", serverId, username);

            // Валидация файла
            validateImageFile(file);

            // Сохраняем файл
            String filename = fileStorageService.storeServerIcon(file, serverId, username);
            String fileUrl = baseUrl + "/server-icons/" + filename;

            Map<String, Object> response = new HashMap<>();
            response.put("message", "Server icon uploaded successfully");
            response.put("filename", filename);
            response.put("url", fileUrl);
            response.put("serverId", serverId);
            response.put("size", file.getSize());
            response.put("contentType", file.getContentType());

            log.info("Server icon uploaded successfully for server: {}, filename: {}", serverId, filename);
            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            log.error("Error uploading server icon for server {}: {}", serverId, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Unexpected error uploading server icon: {}", e.getMessage());
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to upload server icon"));
        }
    }

    /**
     * Загрузка вложения к сообщению
     */
    @PostMapping("/upload/message-attachment")
    public ResponseEntity<?> uploadMessageAttachment(@RequestParam("file") MultipartFile file,
                                                     @RequestParam(value = "channelId", required = false) Long channelId,
                                                     Authentication authentication) {
        try {
            String username = authentication.getName();
            log.info("Uploading message attachment by user: {}, channel: {}", username, channelId);

            // Валидация файла
            validateFileSize(file);

            // Сохраняем файл
            String filename = fileStorageService.storeMessageAttachment(file, username, channelId);
            String fileUrl = baseUrl + "/attachments/" + filename;

            Map<String, Object> response = new HashMap<>();
            response.put("message", "Attachment uploaded successfully");
            response.put("filename", filename);
            response.put("url", fileUrl);
            response.put("originalFilename", file.getOriginalFilename());
            response.put("size", file.getSize());
            response.put("contentType", file.getContentType());
            response.put("channelId", channelId);

            log.info("Message attachment uploaded successfully by user: {}, filename: {}", username, filename);
            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            log.error("Error uploading message attachment by user {}: {}", authentication.getName(), e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Unexpected error uploading message attachment: {}", e.getMessage());
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to upload attachment"));
        }
    }

    /**
     * Загрузка голосового сообщения
     */
    @PostMapping("/upload/voice-message")
    public ResponseEntity<?> uploadVoiceMessage(@RequestParam("file") MultipartFile file,
                                                @RequestParam("channelId") Long channelId,
                                                @RequestParam("duration") Integer duration,
                                                Authentication authentication) {
        try {
            String username = authentication.getName();
            log.info("Uploading voice message for channel: {} by user: {}, duration: {}s",
                    channelId, username, duration);

            // Валидация аудио файла
            validateAudioFile(file);

            // Сохраняем файл
            String filename = fileStorageService.storeVoiceMessage(file, username, channelId);
            String fileUrl = baseUrl + "/voice-messages/" + filename;

            Map<String, Object> response = new HashMap<>();
            response.put("message", "Voice message uploaded successfully");
            response.put("filename", filename);
            response.put("url", fileUrl);
            response.put("duration", duration);
            response.put("size", file.getSize());
            response.put("contentType", file.getContentType());
            response.put("channelId", channelId);

            log.info("Voice message uploaded successfully for channel: {}, filename: {}", channelId, filename);
            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            log.error("Error uploading voice message for channel {}: {}", channelId, e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Unexpected error uploading voice message: {}", e.getMessage());
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to upload voice message"));
        }
    }
    /**
     * Получение аватара пользователя
     */
    @GetMapping("/avatars/{filename:.+}")
    public ResponseEntity<Resource> getAvatar(@PathVariable String filename) {
        try {
            Resource file = fileStorageService.loadUserAvatar(filename);

            String contentType = Files.probeContentType(file.getFile().toPath());
            if (contentType == null) {
                contentType = "application/octet-stream";
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "inline; filename=\"" + file.getFilename() + "\"")
                    .body(file);

        } catch (Exception e) {
            log.error("Error loading avatar: {}", filename);
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Получение иконки сервера
     */
    @GetMapping("/server-icons/{filename:.+}")
    public ResponseEntity<Resource> getServerIcon(@PathVariable String filename) {
        try {
            Resource file = fileStorageService.loadServerIcon(filename);

            String contentType = Files.probeContentType(file.getFile().toPath());
            if (contentType == null) {
                contentType = "application/octet-stream";
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "inline; filename=\"" + file.getFilename() + "\"")
                    .body(file);

        } catch (Exception e) {
            log.error("Error loading server icon: {}", filename);
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Получение вложения к сообщению
     */
    @GetMapping("/attachments/{filename:.+}")
    public ResponseEntity<Resource> getAttachment(@PathVariable String filename) {
        try {
            Resource file = fileStorageService.loadMessageAttachment(filename);

            String contentType = Files.probeContentType(file.getFile().toPath());
            if (contentType == null) {
                contentType = "application/octet-stream";
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" + file.getFilename() + "\"")
                    .body(file);

        } catch (Exception e) {
            log.error("Error loading attachment: {}", filename);
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Получение голосового сообщения
     */
    @GetMapping("/voice-messages/{filename:.+}")
    public ResponseEntity<Resource> getVoiceMessage(@PathVariable String filename) {
        try {
            Resource file = fileStorageService.loadVoiceMessage(filename);

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType("audio/webm"))
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "inline; filename=\"" + file.getFilename() + "\"")
                    .body(file);

        } catch (Exception e) {
            log.error("Error loading voice message: {}", filename);
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Удаление аватара пользователя
     */
    @DeleteMapping("/avatars/{filename:.+}")
    public ResponseEntity<?> deleteAvatar(@PathVariable String filename,
                                          Authentication authentication) {
        try {
            String username = authentication.getName();
            fileStorageService.deleteUserAvatar(filename, username);

            // Обновляем пользователя в базе данных
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));
            user.setAvatarUrl(null);
            userRepository.save(user);

            Map<String, String> response = new HashMap<>();
            response.put("message", "Avatar deleted successfully");
            response.put("filename", filename);

            log.info("Avatar deleted successfully for user: {}, filename: {}", username, filename);
            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            log.error("Error deleting avatar {} for user {}: {}", filename, authentication.getName(), e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Unexpected error deleting avatar: {}", e.getMessage());
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to delete avatar"));
        }
    }

    /**
     * Получение информации о файле
     */
    @GetMapping("/info/{type}/{filename:.+}")
    public ResponseEntity<?> getFileInfo(@PathVariable String type,
                                         @PathVariable String filename) {
        try {
            Map<String, Object> fileInfo = fileStorageService.getFileInfo(type, filename);
            return ResponseEntity.ok(fileInfo);

        } catch (RuntimeException e) {
            log.error("Error getting file info for {}: {}", filename, e.getMessage());
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Unexpected error getting file info: {}", e.getMessage());
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to get file info"));
        }
    }

    /**
     * Получение квоты пользователя на файлы
     */
    @GetMapping("/quota")
    public ResponseEntity<?> getUserQuota(Authentication authentication) {
        try {
            String username = authentication.getName();
            Map<String, Object> quotaInfo = fileStorageService.getUserQuota(username);

            return ResponseEntity.ok(quotaInfo);

        } catch (Exception e) {
            log.error("Error getting user quota for {}: {}", authentication.getName(), e.getMessage());
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to get quota info"));
        }
    }

    // Валидационные методы

    private void validateCertificateFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new RuntimeException("Certificate file is empty");
        }

        String contentType = file.getContentType();
        if (contentType == null ||
                (!contentType.equals("application/x-pkcs12") &&
                        !contentType.equals("application/x-x509-ca-cert") &&
                        !contentType.equals("application/pkix-cert"))) {
            throw new RuntimeException("Only certificate files are allowed (PKCS12, X.509)");
        }

        if (file.getSize() > 10 * 1024 * 1024) { // 10MB
            throw new RuntimeException("Certificate file size must be less than 10MB");
        }
    }

    private void validateImageFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new RuntimeException("File is empty");
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new RuntimeException("Only image files are allowed");
        }

        if (file.getSize() > 5 * 1024 * 1024) { // 5MB
            throw new RuntimeException("File size must be less than 5MB");
        }

        String originalFilename = file.getOriginalFilename();
        if (originalFilename != null) {
            String extension = originalFilename.substring(originalFilename.lastIndexOf(".") + 1).toLowerCase();
            if (!extension.matches("jpg|jpeg|png|gif|webp")) {
                throw new RuntimeException("Only JPG, JPEG, PNG, GIF and WebP images are allowed");
            }
        }
    }

    private void validateAudioFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new RuntimeException("File is empty");
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("audio/")) {
            throw new RuntimeException("Only audio files are allowed");
        }

        if (file.getSize() > 10 * 1024 * 1024) { // 10MB
            throw new RuntimeException("Audio file size must be less than 10MB");
        }
    }

    private void validateFileSize(MultipartFile file) {
        if (file.isEmpty()) {
            throw new RuntimeException("File is empty");
        }

        if (file.getSize() > 25 * 1024 * 1024) { // 25MB
            throw new RuntimeException("File size must be less than 25MB");
        }
    }
}