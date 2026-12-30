package com.codeclash.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "matchmaking_requests", indexes = {
        @Index(name = "idx_mm_user_status", columnList = "user_id,status"),
        @Index(name = "idx_mm_status_deadline", columnList = "status,human_deadline_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
public class MatchmakingRequest {

    @Id
    @Column(length = 64, nullable = false)
    private String id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 20)
    private String difficulty;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String mode = "1v1";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    @Builder.Default
    private MatchmakingStatus status = MatchmakingStatus.IDLE;

    @Column(name = "battle_id")
    private Long battleId;

    @Column(name = "error_message", length = 500)
    private String errorMessage;

    @Column(name = "started_at", nullable = false)
    private LocalDateTime startedAt;

    @Column(name = "human_deadline_at", nullable = false)
    private LocalDateTime humanDeadlineAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "ai_fallback_scheduled", nullable = false)
    @Builder.Default
    private boolean aiFallbackScheduled = false;

    @Version
    private Long version;

    @PrePersist
    public void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (startedAt == null) startedAt = now;
        if (humanDeadlineAt == null) humanDeadlineAt = startedAt.plusSeconds(6);
        updatedAt = now;
    }

    @PreUpdate
    public void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public boolean isTerminal() {
        return status == MatchmakingStatus.HUMAN_MATCH_CREATED
                || status == MatchmakingStatus.AI_MATCH_CREATED
                || status == MatchmakingStatus.MATCH_CANCELLED
                || status == MatchmakingStatus.ERROR
                || status == MatchmakingStatus.IDLE;
    }

    public boolean isInFlight() {
        return status == MatchmakingStatus.HUMAN_SEARCHING
                || status == MatchmakingStatus.HUMAN_MATCH_FOUND
                || status == MatchmakingStatus.HUMAN_SEARCH_EXPIRED
                || status == MatchmakingStatus.AI_MATCHMAKING;
    }
}
