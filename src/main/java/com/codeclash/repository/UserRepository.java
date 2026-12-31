package com.codeclash.repository;

import com.codeclash.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);

    Optional<User> findByEmail(String email);

    Optional<User> findByMobileNumber(String mobileNumber);

    boolean existsByUsername(String username);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByEmail(String email);

    boolean existsByMobileNumber(String mobileNumber);


    List<User> findAllByOrderByCoinsDesc();

    List<User> findAllByRoleNotOrderByCoinsDesc(String role);

    List<User> findAllByRoleNot(String role);

    long countByRoleNot(String role);

    @Query("SELECT COUNT(u) FROM User u WHERE u.role <> :role AND (u.coins > :coins OR (u.coins = :coins AND u.id < :userId))")
    long countUsersAhead(@Param("role") String role, @Param("coins") Integer coins, @Param("userId") Long userId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.transaction.annotation.Transactional
    @Query("UPDATE User u SET u.lastActiveAt = :now WHERE u.id = :id")
    void updateLastActiveAt(@Param("id") Long id, @Param("now") java.time.LocalDateTime now);
}
