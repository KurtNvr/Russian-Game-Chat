package ru.discordapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.discordapp.model.Server;
import ru.discordapp.model.User;

import java.util.List;
import java.util.Optional;

@Repository
public interface ServerRepository extends JpaRepository<Server, Long> {

    List<Server> findByMembersContaining(User user);

    List<Server> findByIsPublicTrue();

    Optional<Server> findByName(String name);

    @Query("SELECT s FROM Server s JOIN s.members m WHERE m.id = :userId AND s.id = :serverId")
    Optional<Server> findByIdAndMember(@Param("serverId") Long serverId, @Param("userId") Long userId);

    @Query("SELECT COUNT(s) > 0 FROM Server s JOIN s.members m WHERE s.id = :serverId AND m.id = :userId")
    boolean isUserMemberOfServer(@Param("serverId") Long serverId, @Param("userId") Long userId);

    @Query("SELECT s FROM Server s WHERE s.owner.id = :ownerId")
    List<Server> findByOwnerId(@Param("ownerId") Long ownerId);
}
