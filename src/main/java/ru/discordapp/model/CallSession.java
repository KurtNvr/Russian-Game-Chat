package ru.discordapp.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import ru.discordapp.model.enums.CallStatus;

import java.time.LocalDateTime;

@Entity
@Table(name = "call_sessions")
@Getter
@Setter
public class CallSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "call_id", unique = true, nullable = false)
    private String callId; // UUID для идентификации звонка

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "caller_id", nullable = false)
    private User caller;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "callee_id", nullable = false)
    private User callee;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CallStatus status;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "ended_at")
    private LocalDateTime endedAt;

    @Column(name = "duration_seconds")
    private Integer durationSeconds;

    @Column(name = "is_video_call")
    private Boolean isVideoCall = false;

    @Column(name = "caller_sdp_offer")
    @Lob
    private String callerSdpOffer; // SDP offer от звонящего

    @Column(name = "callee_sdp_answer")
    @Lob
    private String calleeSdpAnswer; // SDP answer от принимающего

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (startedAt == null) {
            startedAt = LocalDateTime.now();
        }
        if (callId == null) {
            callId = java.util.UUID.randomUUID().toString();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();

        // Рассчитываем длительность при завершении звонка
        if (status == CallStatus.ENDED && endedAt != null && startedAt != null) {
            durationSeconds = (int) java.time.Duration.between(startedAt, endedAt).getSeconds();
        }
    }

    public void endCall() {
        this.status = CallStatus.ENDED;
        this.endedAt = LocalDateTime.now();
    }

    public void rejectCall() {
        this.status = CallStatus.REJECTED;
        this.endedAt = LocalDateTime.now();
    }

    public boolean isActive() {
        return status == CallStatus.ACTIVE || status == CallStatus.RINGING;
    }

    public Long getOtherUserId(Long userId) {
        if (caller.getId().equals(userId)) {
            return callee.getId();
        } else if (callee.getId().equals(userId)) {
            return caller.getId();
        }
        return null;
    }
}