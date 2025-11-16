package ru.discordapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.discordapp.model.VoiceChannel;
import ru.discordapp.model.Server;

import java.util.List;
import java.util.Optional;

@Repository
public interface VoiceChannelRepository extends JpaRepository<VoiceChannel, Long> {
    List<VoiceChannel> findByServer(Server server);
    List<VoiceChannel> findByServerId(Long serverId);

    @Query("SELECT vc FROM VoiceChannel vc JOIN vc.participants p WHERE p.id = :userId")
    List<VoiceChannel> findChannelsWithUserParticipating(@Param("userId") Long userId);

    Optional<VoiceChannel> findByIdAndServerId(Long id, Long serverId);
}