package ru.discordapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.discordapp.model.VoiceMessage;

import java.util.List;

@Repository
public interface VoiceMessageRepository extends JpaRepository<VoiceMessage, Long> {

    List<VoiceMessage> findByChannelIdOrderByCreatedAtAsc(Long channelId);

    @Query("SELECT vm FROM VoiceMessage vm WHERE vm.channel.id = :channelId AND vm.user.id = :userId")
    List<VoiceMessage> findByChannelIdAndUserId(@Param("channelId") Long channelId,
                                                @Param("userId") Long userId);
}
