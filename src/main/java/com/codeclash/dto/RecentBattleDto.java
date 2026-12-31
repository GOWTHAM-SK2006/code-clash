package com.codeclash.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RecentBattleDto {
    private Long id;
    private String mode;
    private String problemTitle;
    private String opponentName;
    @JsonIgnore
    private String opponentType; // Internal only; never exposed to players
    @JsonIgnore
    private String aiDifficulty; // Internal only; never exposed to players
    private String result; // "WON", "LOST", "DRAW", "CANCELLED", "IN_PROGRESS"
    private Integer score;
    private Integer xpEarned;
    private LocalDateTime date;
}
