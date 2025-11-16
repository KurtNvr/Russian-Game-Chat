package ru.discordapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.discordapp.model.VoiceSession;
import ru.discordapp.model.VoiceChannel;
import ru.discordapp.model.User;

import java.util.List;
import java.util.Optional;

@Repository
public interface VoiceSessionRepository extends JpaRepository<VoiceSession, Long> {
    List<VoiceSession> findByChannelAndActiveTrue(VoiceChannel channel);
    Optional<VoiceSession> findByUserAndActiveTrue(User user);
    List<VoiceSession> findByUser(User user);

    @Query("SELECT vs FROM VoiceSession vs WHERE vs.channel.id = :channelId AND vs.active = true")
    List<VoiceSession> findActiveSessionsByChannelId(@Param("channelId") Long channelId);

    @Query("SELECT COUNT(vs) FROM VoiceSession vs WHERE vs.channel.id = :channelId AND vs.active = true")
    Integer countActiveParticipants(@Param("channelId") Long channelId);
}