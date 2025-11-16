package ru.discordapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.discordapp.model.CallSession;
import ru.discordapp.model.enums.CallStatus;

import java.util.List;
import java.util.Optional;

@Repository
public interface CallSessionRepository extends JpaRepository<CallSession, Long> {

    Optional<CallSession> findByCallId(String callId);

    List<CallSession> findByCallerIdOrCalleeIdOrderByStartedAtDesc(Long callerId, Long calleeId);

    List<CallSession> findByCallerIdAndStatusOrderByStartedAtDesc(Long callerId, CallStatus status);

    List<CallSession> findByCalleeIdAndStatusOrderByStartedAtDesc(Long calleeId, CallStatus status);

    @Query("SELECT cs FROM CallSession cs WHERE " +
            "(cs.caller.id = :userId OR cs.callee.id = :userId) AND " +
            "cs.status IN :statuses ORDER BY cs.startedAt DESC")
    List<CallSession> findByUserIdAndStatusIn(@Param("userId") Long userId,
                                              @Param("statuses") List<CallStatus> statuses);

    // ЗАМЕНИТЕ этот метод - используйте статусы вместо isActive
    @Query("SELECT cs FROM CallSession cs WHERE " +
            "(cs.caller.id = :userId OR cs.callee.id = :userId) AND " +
            "cs.status IN :activeStatuses")
    List<CallSession> findActiveCallsByUserId(@Param("userId") Long userId,
                                              @Param("activeStatuses") List<CallStatus> activeStatuses);

    // Альтернативный вариант с фиксированными статусами
    @Query("SELECT cs FROM CallSession cs WHERE " +
            "(cs.caller.id = :userId OR cs.callee.id = :userId) AND " +
            "cs.status IN (ru.discordapp.model.enums.CallStatus.RINGING, ru.discordapp.model.enums.CallStatus.ACTIVE)")
    List<CallSession> findActiveCallsByUserId(@Param("userId") Long userId);

    boolean existsByCallIdAndStatusIn(String callId, List<CallStatus> activeStatuses);

    @Query("SELECT COUNT(cs) FROM CallSession cs WHERE " +
            "(cs.caller.id = :userId OR cs.callee.id = :userId) AND " +
            "cs.status = :status")
    long countByUserIdAndStatus(@Param("userId") Long userId, @Param("status") CallStatus status);
}