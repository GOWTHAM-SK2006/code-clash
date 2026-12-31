package com.codeclash.repository;

import com.codeclash.entity.AiUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AiUserRepository extends JpaRepository<AiUser, Long> {
    boolean existsByUsernameIgnoreCase(String username);

    Optional<AiUser> findByUsernameIgnoreCase(String username);

    List<AiUser> findByActiveTrueAndDifficultyIgnoreCase(String difficulty);

    List<AiUser> findByActiveTrue();

    long countByDifficultyIgnoreCase(String difficulty);

    long countByActiveTrueAndDifficultyIgnoreCase(String difficulty);

    @Query("SELECT a.username FROM AiUser a")
    List<String> findAllUsernames();

    @Query("SELECT a.id FROM AiUser a WHERE a.active = true AND LOWER(a.difficulty) = LOWER(:difficulty)")
    List<Long> findActiveIdsByDifficulty(@Param("difficulty") String difficulty);

    @Query("SELECT a.id FROM AiUser a WHERE a.active = true")
    List<Long> findAllActiveIds();
}

