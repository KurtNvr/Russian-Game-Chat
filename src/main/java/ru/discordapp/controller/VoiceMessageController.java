package ru.discordapp.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import ru.discordapp.model.VoiceMessage;
import ru.discordapp.service.VoiceMessageService;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/voice-messages")
@RequiredArgsConstructor
public class VoiceMessageController {

    private final VoiceMessageService voiceMessageService;

    @PostMapping("/channel/{channelId}")
    public ResponseEntity<VoiceMessage> uploadVoiceMessage(
            @PathVariable Long channelId,
            @RequestParam("audio") MultipartFile audioFile,
            @RequestParam("duration") Integer duration,
            Authentication authentication) {

        try {
            VoiceMessage voiceMessage = voiceMessageService.saveVoiceMessage(
                    audioFile, channelId, authentication.getName(), duration);
            return ResponseEntity.ok(voiceMessage);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
    }

    @GetMapping("/channel/{channelId}")
    public ResponseEntity<List<VoiceMessage>> getChannelVoiceMessages(
            @PathVariable Long channelId,
            Authentication authentication) {

        try {
            List<VoiceMessage> messages = voiceMessageService.getChannelVoiceMessages(
                    channelId, authentication.getName());
            return ResponseEntity.ok(messages);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
    }

    @GetMapping("/files/{filename}")
    public ResponseEntity<byte[]> getVoiceMessageFile(@PathVariable String filename) {
        try {
            byte[] audioData = voiceMessageService.getVoiceMessageFile(filename);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.parseMediaType("audio/webm"));
            headers.setContentDispositionFormData("attachment", filename);

            return new ResponseEntity<>(audioData, headers, HttpStatus.OK);
        } catch (IOException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{messageId}")
    public ResponseEntity<Void> deleteVoiceMessage(@PathVariable Long messageId,
                                                   Authentication authentication) {
        try {
            voiceMessageService.deleteVoiceMessage(messageId, authentication.getName());
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
    }
}
