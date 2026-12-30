package com.codeclash.repository;

import com.codeclash.entity.MatchmakingRequest;
import com.codeclash.entity.MatchmakingStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MatchmakingRequestRepository extends JpaRepository<MatchmakingRequest, String> {

    Optional<MatchmakingRequest> findFirstByUser_IdAndStatusInOrderByStartedAtDesc(
            Long userId, Collection<MatchmakingStatus> statuses);

    Optional<MatchmakingRequest> findFirstByUser_IdOrderByStartedAtDesc(Long userId);

    List<MatchmakingRequest> findByStatusIn(Collection<MatchmakingStatus> statuses);
}
