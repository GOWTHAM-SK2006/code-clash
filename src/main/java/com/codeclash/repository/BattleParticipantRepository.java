package com.codeclash.repository;

import com.codeclash.entity.BattleParticipant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface BattleParticipantRepository extends JpaRepository<BattleParticipant, Long> {
    List<BattleParticipant> findByBattleId(Long battleId);

    @Query("SELECT bp FROM BattleParticipant bp JOIN FETCH bp.battle b LEFT JOIN FETCH b.problem WHERE bp.user.id = :userId")
    List<BattleParticipant> findByUserIdWithBattle(@Param("userId") Long userId);

    @Query("SELECT bp FROM BattleParticipant bp LEFT JOIN FETCH bp.user WHERE bp.battle.id IN :battleIds")
    List<BattleParticipant> findByBattleIdInWithUser(@Param("battleIds") List<Long> battleIds);

    long countByBattleId(Long battleId);

    long countByUserId(Long userId);

    @Query("SELECT COUNT(bp) FROM BattleParticipant bp WHERE bp.user.id = :userId AND (bp.battle.opponentType IS NULL OR bp.battle.opponentType <> 'AI')")
    long countHumanBattlesByUserId(@Param("userId") Long userId);

    @Query("SELECT bp.user.id, COUNT(bp) FROM BattleParticipant bp WHERE bp.user IS NOT NULL AND (bp.battle.opponentType IS NULL OR bp.battle.opponentType <> 'AI') GROUP BY bp.user.id")
    List<Object[]> countBattlesGroupedByUser();

    java.util.Optional<BattleParticipant> findTopByUserIdOrderByBattleIdDesc(Long userId);

    List<BattleParticipant> findByUserId(Long userId);

    List<BattleParticipant> findByAiUserId(Long aiUserId);

    @Query("SELECT bp FROM BattleParticipant bp JOIN FETCH bp.battle WHERE bp.aiUserId IS NOT NULL")
    List<BattleParticipant> findAllAiParticipationsWithBattle();

    @org.springframework.data.jpa.repository.Modifying
    @Query("UPDATE BattleParticipant bp SET bp.aiUserId = NULL WHERE bp.aiUserId = :aiUserId")
    void clearAiUserId(@Param("aiUserId") Long aiUserId);

    void deleteByUserId(Long userId);
}
