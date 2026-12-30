package com.codeclash.repository;

import com.codeclash.entity.Battle;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BattleRepository extends JpaRepository<Battle, Long> {
    List<Battle> findByStatus(String status);

    long countByWinnerId(Long winnerId);

    @org.springframework.data.jpa.repository.Query("SELECT COUNT(b) FROM Battle b WHERE b.winnerId = :userId AND (b.opponentType IS NULL OR b.opponentType <> 'AI')")
    long countHumanWinsByWinnerId(@org.springframework.data.repository.query.Param("userId") Long userId);

    @org.springframework.data.jpa.repository.Query("SELECT b.winnerId, COUNT(b) FROM Battle b WHERE b.winnerId IS NOT NULL AND (b.opponentType IS NULL OR b.opponentType <> 'AI') GROUP BY b.winnerId")
    List<Object[]> countWinsGroupedByWinner();

    java.util.Optional<Battle> findByMatchmakingRequestId(String matchmakingRequestId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("UPDATE Battle b SET b.winnerId = NULL WHERE b.winnerId = :userId")
    void clearWinnerId(@org.springframework.data.repository.query.Param("userId") Long userId);

    java.util.Optional<Battle> findFirstByModeAndStatusAndProblemDifficultyIgnoreCaseOrderByStartedAtAsc(String mode, String status, String difficulty);
}
