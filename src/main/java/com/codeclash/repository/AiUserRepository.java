package com.codeclash.repository;

import com.codeclash.entity.AiUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AiUserRepository extends JpaRepository<AiUser, Long> {
    boolean existsByUsernameIgnoreCase(String username);

    Optional<AiUser> findByUsernameIgnoreCase(String username);

    List<AiUser> findByActiveTrueAndDifficultyIgnoreCase(String difficulty);

    List<AiUser> findByActiveTrue();
}

