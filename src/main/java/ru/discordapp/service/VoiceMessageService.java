package ru.discordapp.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import ru.discordapp.model.VoiceMessage;
import ru.discordapp.model.User;
import ru.discordapp.model.Channel;
import ru.discordapp.repository.VoiceMessageRepository;
import ru.discordapp.repository.UserRepository;
import ru.discordapp.repository.ChannelRepository;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class VoiceMessageService {

    private final VoiceMessageRepository voiceMessageRepository;
    private final UserRepository userRepository;
    private final ChannelRepository channelRepository;
    private final ChannelService channelService;

    private final Path voiceMessagesDir = Paths.get("uploads/voice-messages");

    @Transactional
    public VoiceMessage saveVoiceMessage(MultipartFile audioFile, Long channelId,
                                         String username, Integer duration) throws IOException {

        // Проверяем доступ к каналу
        if (!channelService.hasAccessToChannel(channelId, username)) {
            throw new RuntimeException("Access denied to channel");
        }

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new RuntimeException("Channel not found"));

        // Создаем директорию если не существует
        if (!Files.exists(voiceMessagesDir)) {
            Files.createDirectories(voiceMessagesDir);
        }

        // Генерируем уникальное имя файла
        String filename = UUID.randomUUID() + "_" + audioFile.getOriginalFilename();
        Path filePath = voiceMessagesDir.resolve(filename);

        // Сохраняем файл
        Files.copy(audioFile.getInputStream(), filePath);

        // Создаем запись в БД
        VoiceMessage voiceMessage = new VoiceMessage();
        voiceMessage.setUser(user);
        voiceMessage.setChannel(channel);
        voiceMessage.setAudioUrl("/api/voice-messages/files/" + filename);
        voiceMessage.setDuration(duration);
        voiceMessage.setFileSize(audioFile.getSize());
        voiceMessage.setCreatedAt(LocalDateTime.now());

        VoiceMessage savedMessage = voiceMessageRepository.save(voiceMessage);
        log.info("Voice message saved: {} for user: {}", savedMessage.getId(), username);

        return savedMessage;
    }

    @Transactional(readOnly = true)
    public List<VoiceMessage> getChannelVoiceMessages(Long channelId, String username) {
        if (!channelService.hasAccessToChannel(channelId, username)) {
            throw new RuntimeException("Access denied to channel");
        }

        return voiceMessageRepository.findByChannelIdOrderByCreatedAtAsc(channelId);
    }

    public byte[] getVoiceMessageFile(String filename) throws IOException {
        Path filePath = voiceMessagesDir.resolve(filename);
        if (!Files.exists(filePath)) {
            throw new RuntimeException("File not found");
        }
        return Files.readAllBytes(filePath);
    }

    @Transactional
    public void deleteVoiceMessage(Long messageId, String username) {
        VoiceMessage voiceMessage = voiceMessageRepository.findById(messageId)
                .orElseThrow(() -> new RuntimeException("Voice message not found"));

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Проверяем права
        if (!voiceMessage.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("No permission to delete this voice message");
        }

        // Удаляем файл
        try {
            String filename = voiceMessage.getAudioUrl().substring(voiceMessage.getAudioUrl().lastIndexOf("/") + 1);
            Path filePath = voiceMessagesDir.resolve(filename);
            Files.deleteIfExists(filePath);
        } catch (IOException e) {
            log.warn("Failed to delete voice message file: {}", e.getMessage());
        }

        voiceMessageRepository.delete(voiceMessage);
        log.info("Voice message deleted: {} by user: {}", messageId, username);
    }
}
