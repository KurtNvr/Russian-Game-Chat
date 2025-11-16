package ru.discordapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.discordapp.model.Channel;
import ru.discordapp.model.User;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChannelRepository extends JpaRepository<Channel, Long> {

    List<Channel> findByMembersContaining(User user);

    List<Channel> findByIsPrivateFalse();

    Optional<Channel> findByName(String name);

    @Query("SELECT c FROM Channel c JOIN c.members m WHERE m.id = :userId AND c.id = :channelId")
    Optional<Channel> findByIdAndMember(@Param("channelId") Long channelId, @Param("userId") Long userId);

    @Query("SELECT c FROM Channel c WHERE c.isPrivate = false OR EXISTS (SELECT m FROM c.members m WHERE m.id = :userId)")
    List<Channel> findAccessibleChannels(@Param("userId") Long userId);
}
