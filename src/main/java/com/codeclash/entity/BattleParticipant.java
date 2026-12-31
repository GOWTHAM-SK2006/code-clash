package com.codeclash.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "battle_participants")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
public class BattleParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "battle_id", nullable = false)
    private Battle battle;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = true)
    private User user;

    @Column(columnDefinition = "TEXT")
    private String code;

    @Column
    private LocalDateTime submittedAt;

    @Column(nullable = false)
    @Builder.Default
    private Boolean isCorrect = false;

    @Column
    private Integer teamId; // 1 or 2

    @Column(name = "participant_type", nullable = false, length = 16, columnDefinition = "VARCHAR(16) DEFAULT 'HUMAN'")
    @Builder.Default
    private String participantType = "HUMAN"; // "HUMAN" or "AI"

    @Column(name = "ai_name", length = 60)
    private String aiName;

    @Column(name = "ai_difficulty", length = 20)
    private String aiDifficulty;

    @Column(name = "ai_user_id")
    private Long aiUserId;

    @Column(name = "ai_avatar_url", columnDefinition = "TEXT")
    private String aiAvatarUrl;

    public boolean isAi() {
        return "AI".equalsIgnoreCase(participantType) || user == null;
    }
}
