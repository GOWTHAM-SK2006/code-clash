package com.codeclash.repository;

import com.codeclash.entity.DirectMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface DirectMessageRepository extends JpaRepository<DirectMessage, Long> {

    @Query("SELECT m FROM DirectMessage m JOIN FETCH m.sender JOIN FETCH m.receiver " +
            "WHERE (m.sender.id = :userA AND m.receiver.id = :userB) " +
            "OR (m.sender.id = :userB AND m.receiver.id = :userA) " +
            "ORDER BY m.createdAt ASC, m.id ASC")
    List<DirectMessage> findConversation(@Param("userA") Long userA, @Param("userB") Long userB);

    @Query("SELECT m FROM DirectMessage m JOIN FETCH m.sender JOIN FETCH m.receiver " +
            "WHERE m.sender.id = :userId OR m.receiver.id = :userId " +
            "ORDER BY m.createdAt DESC, m.id DESC")
    List<DirectMessage> findAllForUser(@Param("userId") Long userId);

    @Modifying
    @Query("UPDATE DirectMessage m SET m.isRead = true " +
            "WHERE m.receiver.id = :receiverId AND m.sender.id = :senderId " +
            "AND (m.isRead IS NULL OR m.isRead = false)")
    int markConversationAsRead(@Param("receiverId") Long receiverId, @Param("senderId") Long senderId);
}
