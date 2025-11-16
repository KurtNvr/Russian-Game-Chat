package ru.discordapp.service;

import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
public class FileStorageService {

    @Value("${app.file-storage.upload-dir:uploads}")
    private String uploadDir;

    @Getter
    @Value("${app.file-storage.base-url:http://localhost:8080/api/files}")
    private String baseUrl;

    private Path avatarsLocation;
    private Path serverIconsLocation;
    private Path attachmentsLocation;
    private Path voiceMessagesLocation;
    private Path turnCertificatesLocation;

    public FileStorageService() {
    }

    @PostConstruct
    public void init() {
        this.avatarsLocation = Paths.get(uploadDir, "avatars").toAbsolutePath().normalize();
        this.serverIconsLocation = Paths.get(uploadDir, "server-icons").toAbsolutePath().normalize();
        this.attachmentsLocation = Paths.get(uploadDir, "attachments").toAbsolutePath().normalize();
        this.voiceMessagesLocation = Paths.get(uploadDir, "voice-messages").toAbsolutePath().normalize();
        this.turnCertificatesLocation = Paths.get(uploadDir, "turn-certs").toAbsolutePath().normalize();

        initDirectories();
    }

    private void initDirectories() {
        try {
            Files.createDirectories(avatarsLocation);
            Files.createDirectories(serverIconsLocation);
            Files.createDirectories(attachmentsLocation);
            Files.createDirectories(voiceMessagesLocation);
            Files.createDirectories(turnCertificatesLocation);
            log.info("File storage directories initialized at: {}", uploadDir);
        } catch (IOException e) {
            log.error("Could not initialize file storage directories: {}", e.getMessage());
            throw new RuntimeException("Could not initialize file storage", e);
        }
    }

    // Хранение сертификатов TURN
    public String storeTurnCertificate(MultipartFile file, String certificateType) {
        try {
            String filename = generateCertificateFilename(certificateType, file.getOriginalFilename());
            Path targetLocation = turnCertificatesLocation.resolve(filename);

            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            log.info("TURN certificate stored: {}", filename);
            return filename;

        } catch (IOException e) {
            log.error("Failed to store TURN certificate: {}", e.getMessage());
            throw new RuntimeException("Failed to store TURN certificate", e);
        }
    }

    public String storeUserAvatar(MultipartFile file, String username) {
        try {
            String filename = generateAvatarFilename(username, file.getOriginalFilename());
            Path targetLocation = avatarsLocation.resolve(filename);

            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            log.debug("User avatar stored: {}", filename);
            return filename;

        } catch (IOException e) {
            log.error("Failed to store user avatar: {}", e.getMessage());
            throw new RuntimeException("Failed to store user avatar", e);
        }
    }

    public String storeServerIcon(MultipartFile file, Long serverId, String username) {
        try {
            String filename = generateServerIconFilename(serverId, file.getOriginalFilename());
            Path targetLocation = serverIconsLocation.resolve(filename);

            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            log.debug("Server icon stored: {}", filename);
            return filename;

        } catch (IOException e) {
            log.error("Failed to store server icon: {}", e.getMessage());
            throw new RuntimeException("Failed to store server icon", e);
        }
    }

    public String storeMessageAttachment(MultipartFile file, String username, Long channelId) {
        try {
            String filename = generateAttachmentFilename(username, file.getOriginalFilename());
            Path targetLocation = attachmentsLocation.resolve(filename);

            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            log.debug("Message attachment stored: {}", filename);
            return filename;

        } catch (IOException e) {
            log.error("Failed to store message attachment: {}", e.getMessage());
            throw new RuntimeException("Failed to store message attachment", e);
        }
    }

    public String storeVoiceMessage(MultipartFile file, String username, Long channelId) {
        try {
            String filename = generateVoiceMessageFilename(username, file.getOriginalFilename());
            Path targetLocation = voiceMessagesLocation.resolve(filename);

            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            log.debug("Voice message stored: {}", filename);
            return filename;

        } catch (IOException e) {
            log.error("Failed to store voice message: {}", e.getMessage());
            throw new RuntimeException("Failed to store voice message", e);
        }
    }

    // Загрузка TURN сертификатов
    public Resource loadTurnCertificate(String filename) {
        try {
            Path filePath = turnCertificatesLocation.resolve(filename).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new RuntimeException("TURN certificate not found: " + filename);
            }
        } catch (MalformedURLException e) {
            throw new RuntimeException("TURN certificate not found: " + filename, e);
        }
    }

    public Resource loadUserAvatar(String filename) {
        try {
            Path filePath = avatarsLocation.resolve(filename).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new RuntimeException("Avatar not found: " + filename);
            }
        } catch (MalformedURLException e) {
            throw new RuntimeException("Avatar not found: " + filename, e);
        }
    }

    public Resource loadServerIcon(String filename) {
        try {
            Path filePath = serverIconsLocation.resolve(filename).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new RuntimeException("Server icon not found: " + filename);
            }
        } catch (MalformedURLException e) {
            throw new RuntimeException("Server icon not found: " + filename, e);
        }
    }

    public Resource loadMessageAttachment(String filename) {
        try {
            Path filePath = attachmentsLocation.resolve(filename).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new RuntimeException("Attachment not found: " + filename);
            }
        } catch (MalformedURLException e) {
            throw new RuntimeException("Attachment not found: " + filename, e);
        }
    }

    public Resource loadVoiceMessage(String filename) {
        try {
            Path filePath = voiceMessagesLocation.resolve(filename).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new RuntimeException("Voice message not found: " + filename);
            }
        } catch (MalformedURLException e) {
            throw new RuntimeException("Voice message not found: " + filename, e);
        }
    }

    // Удаления TURN сертификатов
    public void deleteTurnCertificate(String filename) {
        try {
            Path filePath = turnCertificatesLocation.resolve(filename).normalize();
            Files.deleteIfExists(filePath);
            log.info("TURN certificate deleted: {}", filename);
        } catch (IOException e) {
            throw new RuntimeException("Failed to delete TURN certificate: " + filename, e);
        }
    }

    public void deleteUserAvatar(String filename, String username) {
        try {
            Path filePath = avatarsLocation.resolve(filename).normalize();

            // Проверяем, что файл принадлежит пользователю
            if (!filename.startsWith("avatar_" + username + "_")) {
                throw new RuntimeException("No permission to delete this file");
            }

            Files.deleteIfExists(filePath);
            log.debug("User avatar deleted: {}", filename);

        } catch (IOException e) {
            throw new RuntimeException("Failed to delete user avatar: " + filename, e);
        }
    }

    // Получения информации о файле
    public Map<String, Object> getFileInfo(String type, String filename) {
        try {
            Path filePath;
            switch (type) {
                case "avatars" -> filePath = avatarsLocation.resolve(filename);
                case "server-icons" -> filePath = serverIconsLocation.resolve(filename);
                case "attachments" -> filePath = attachmentsLocation.resolve(filename);
                case "voice-messages" -> filePath = voiceMessagesLocation.resolve(filename);
                case "turn-certs" -> filePath = turnCertificatesLocation.resolve(filename);
                default -> throw new RuntimeException("Invalid file type: " + type);
            }

            if (!Files.exists(filePath)) {
                throw new RuntimeException("File not found: " + filename);
            }

            Map<String, Object> info = new HashMap<>();
            info.put("filename", filename);
            info.put("size", Files.size(filePath));
            info.put("lastModified", Files.getLastModifiedTime(filePath).toMillis());
            info.put("contentType", Files.probeContentType(filePath));
            info.put("fileType", type);
            info.put("url", baseUrl + "/" + type + "/" + filename);

            return info;

        } catch (IOException e) {
            throw new RuntimeException("Failed to get file info: " + filename, e);
        }
    }

    public Map<String, Object> getUserQuota(String username) {
        try {
            // Подсчитываем общий размер файлов пользователя
            long totalSize = 0L;
            totalSize += calculateDirectorySize(avatarsLocation, "avatar_" + username + "_");
            totalSize += calculateDirectorySize(attachmentsLocation, "attachment_" + username + "_");
            totalSize += calculateDirectorySize(voiceMessagesLocation, "voice_" + username + "_");

            long quotaLimit = 100 * 1024 * 1024; // 100MB лимит
            long remaining = quotaLimit - totalSize;

            Map<String, Object> quota = new HashMap<>();
            quota.put("usedBytes", totalSize);
            quota.put("usedMB", totalSize / (1024 * 1024));
            quota.put("limitBytes", quotaLimit);
            quota.put("limitMB", quotaLimit / (1024 * 1024));
            quota.put("remainingBytes", remaining);
            quota.put("remainingMB", remaining / (1024 * 1024));
            quota.put("usagePercentage", (double) totalSize / quotaLimit * 100);

            return quota;

        } catch (IOException e) {
            throw new RuntimeException("Failed to calculate user quota", e);
        }
    }

    private long calculateDirectorySize(Path directory, String prefix) throws IOException {
        if (!Files.exists(directory)) {
            return 0L;
        }

        return Files.list(directory)
                .filter(path -> path.getFileName().toString().startsWith(prefix))
                .mapToLong(path -> {
                    try {
                        return Files.size(path);
                    } catch (IOException e) {
                        return 0L;
                    }
                })
                .sum();
    }

    // Генерация имен файлов

    private String generateAvatarFilename(String username, String originalFilename) {
        String extension = getFileExtension(originalFilename);
        return String.format("avatar_%s_%s.%s", username, UUID.randomUUID(), extension);
    }

    private String generateServerIconFilename(Long serverId, String originalFilename) {
        String extension = getFileExtension(originalFilename);
        return String.format("server_%d_%s.%s", serverId, UUID.randomUUID(), extension);
    }

    private String generateAttachmentFilename(String username, String originalFilename) {
        String extension = getFileExtension(originalFilename);
        return String.format("attachment_%s_%s.%s", username, UUID.randomUUID(), extension);
    }

    private String generateVoiceMessageFilename(String username, String originalFilename) {
        String extension = getFileExtension(originalFilename);
        return String.format("voice_%s_%s.%s", username, UUID.randomUUID(), extension);
    }

    private String generateCertificateFilename(String certificateType, String originalFilename) {
        String extension = getFileExtension(originalFilename);
        return String.format("cert_%s_%s.%s", certificateType, UUID.randomUUID(), extension);
    }

    private String getFileExtension(String filename) {
        if (filename == null || !filename.contains(".")) {
            return "bin";
        }
        return filename.substring(filename.lastIndexOf(".") + 1).toLowerCase();
    }

}