package ru.discordapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.discordapp.model.ServerInvite;

import java.util.List;
import java.util.Optional;

@Repository
public interface ServerInviteRepository extends JpaRepository<ServerInvite, String> {

    Optional<ServerInvite> findByInviteCode(String inviteCode);

    List<ServerInvite> findByServerId(Long serverId);

    List<ServerInvite> findByCreatedById(Long userId);

    @Query("SELECT si FROM ServerInvite si WHERE si.server.id = :serverId AND si.isActive = true")
    List<ServerInvite> findActiveInvitesByServerId(@Param("serverId") Long serverId);

    @Query("SELECT COUNT(si) FROM ServerInvite si WHERE si.server.id = :serverId AND si.isActive = true")
    long countActiveInvitesByServerId(@Param("serverId") Long serverId);
}
