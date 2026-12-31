package com.codeclash.service;

import com.codeclash.entity.*;
import com.codeclash.repository.BattleQueueRepository;
import com.codeclash.repository.MatchmakingRequestRepository;
import com.codeclash.repository.UserRepository;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.*;

@Service
@Slf4j
public class MatchmakingService {

    private static final List<MatchmakingStatus> IN_FLIGHT_STATUSES = List.of(
            MatchmakingStatus.HUMAN_SEARCHING,
            MatchmakingStatus.HUMAN_MATCH_FOUND,
            MatchmakingStatus.HUMAN_SEARCH_EXPIRED,
            MatchmakingStatus.AI_MATCHMAKING
    );

    private final UserRepository userRepository;
    private final BattleQueueRepository queueRepository;
    private final MatchmakingRequestRepository requestRepository;
    private final BattleService battleService;
    private final AiOpponentService aiOpponentService;
    private final SimpMessagingTemplate messagingTemplate;
    private final TransactionTemplate transactionTemplate;

    private final Object matchmakingLock = new Object();
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(2);
    private final ConcurrentHashMap<String, ScheduledFuture<?>> pendingFallbacks = new ConcurrentHashMap<>();

    @Value("${app.matchmaking.human-window-seconds:6}")
    private long humanWindowSeconds;

    public MatchmakingService(
            UserRepository userRepository,
            BattleQueueRepository queueRepository,
            MatchmakingRequestRepository requestRepository,
            BattleService battleService,
            AiOpponentService aiOpponentService,
            SimpMessagingTemplate messagingTemplate,
            PlatformTransactionManager transactionManager) {
        this.userRepository = userRepository;
        this.queueRepository = queueRepository;
        this.requestRepository = requestRepository;
        this.battleService = battleService;
        this.aiOpponentService = aiOpponentService;
        this.messagingTemplate = messagingTemplate;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @PostConstruct
    public void recoverStaleMatchmakingOnStartup() {
        synchronized (matchmakingLock) {
            transactionTemplate.executeWithoutResult(status -> {
                List<MatchmakingRequest> stale = requestRepository.findByStatusIn(IN_FLIGHT_STATUSES);
                for (MatchmakingRequest req : stale) {
                    if (req.getBattleId() != null) {
                        req.setStatus(MatchmakingStatus.HUMAN_MATCH_CREATED);
                    } else {
                        req.setStatus(MatchmakingStatus.MATCH_CANCELLED);
                        req.setErrorMessage("Matchmaking expired on server restart");
                    }
                    req.setAiFallbackScheduled(false);
                }
                if (!stale.isEmpty()) {
                    requestRepository.saveAll(stale);
                    log.info("Recovered {} stale matchmaking request(s) on startup.", stale.size());
                }
                queueRepository.deleteAll();
            });
        }
    }

    @PreDestroy
    public void shutdown() {
        pendingFallbacks.values().forEach(f -> f.cancel(false));
        pendingFallbacks.clear();
        scheduler.shutdownNow();
    }

    public Map<String, Object> findMatch(String username, String difficultyInput) {
        List<Runnable> postCommitActions = new ArrayList<>();
        Map<String, Object> response;

        synchronized (matchmakingLock) {
            response = transactionTemplate.execute(txStatus -> {
                User user = userRepository.findByUsername(username)
                        .orElseThrow(() -> new RuntimeException("User not found"));

                String difficulty = battleService.validateMatchEligibility(user, difficultyInput);

                // Rule 2: A player can participate in only one active battle
                Optional<Battle> existingBattle = battleService.getActiveBattleForUser(username);
                if (existingBattle.isPresent()) {
                    return buildMatchedResponse(existingBattle.get(), username, null);
                }

                // Rule 1 & Scenario F: Only one active matchmaking request per player
                Optional<MatchmakingRequest> inFlightOpt = requestRepository
                        .findFirstByUser_IdAndStatusInOrderByStartedAtDesc(user.getId(), IN_FLIGHT_STATUSES);
                if (inFlightOpt.isPresent()) {
                    MatchmakingRequest existingReq = inFlightOpt.get();
                    if (existingReq.getStatus() == MatchmakingStatus.HUMAN_SEARCHING
                            && LocalDateTime.now().isAfter(existingReq.getHumanDeadlineAt().plusSeconds(1))) {
                        // Clean up overdue orphaned request
                        existingReq.setStatus(MatchmakingStatus.ERROR);
                        existingReq.setErrorMessage("Previous matchmaking request expired");
                        requestRepository.save(existingReq);
                        queueRepository.deleteByUser(user);
                    } else {
                        throw new IllegalStateException("Matchmaking request already in progress");
                    }
                }

                // Search existing human matchmaking queue immediately
                List<BattleQueue> candidates = queueRepository
                        .findAllByDifficultyIgnoreCaseOrderByCreatedAtAsc(difficulty);

                LocalDateTime now = LocalDateTime.now();
                User matchedOpponent = null;
                MatchmakingRequest opponentRequest = null;

                for (BattleQueue candidate : candidates) {
                    User opp = candidate.getUser();
                    if (opp == null || opp.getId().equals(user.getId())) {
                        continue; // Prevent self-match
                    }

                    // Check opponent is not already in an active battle and still has coins
                    if (battleService.getActiveBattleForUser(opp.getUsername()).isPresent()
                            || !battleService.hasEnoughCoinsForDifficulty(opp, difficulty)) {
                        queueRepository.delete(candidate);
                        continue;
                    }

                    // Verify opponent's authoritative matchmaking request is still HUMAN_SEARCHING and unexpired
                    Optional<MatchmakingRequest> oppReqOpt = requestRepository
                            .findFirstByUser_IdAndStatusInOrderByStartedAtDesc(opp.getId(),
                                    List.of(MatchmakingStatus.HUMAN_SEARCHING));
                    if (oppReqOpt.isEmpty()) {
                        queueRepository.delete(candidate);
                        continue;
                    }

                    MatchmakingRequest oppReq = oppReqOpt.get();
                    if (now.isAfter(oppReq.getHumanDeadlineAt())) {
                        // Deadline already reached; let fallback handle or expire it cleanly
                        continue;
                    }

                    matchedOpponent = opp;
                    opponentRequest = oppReq;
                    break;
                }

                if (matchedOpponent != null && opponentRequest != null) {
                    // Cancel opponent's AI fallback immediately
                    cancelScheduledFallback(opponentRequest.getId());
                    opponentRequest.setStatus(MatchmakingStatus.HUMAN_MATCH_FOUND);
                    opponentRequest.setAiFallbackScheduled(false);
                    requestRepository.save(opponentRequest);

                    // Create requester's request in HUMAN_MATCH_FOUND
                    MatchmakingRequest myReq = MatchmakingRequest.builder()
                            .id(UUID.randomUUID().toString())
                            .user(user)
                            .difficulty(difficulty)
                            .mode("1v1")
                            .status(MatchmakingStatus.HUMAN_MATCH_FOUND)
                            .startedAt(now)
                            .humanDeadlineAt(now.plusSeconds(humanWindowSeconds))
                            .aiFallbackScheduled(false)
                            .build();
                    requestRepository.save(myReq);

                    // Remove both from human matchmaking queue
                    queueRepository.deleteByUser(user);
                    queueRepository.deleteByUser(matchedOpponent);

                    // Create single human-vs-human battle
                    Battle battle = battleService.createHuman1v1Battle(
                            user, matchedOpponent, difficulty, myReq.getId());

                    myReq.setStatus(MatchmakingStatus.HUMAN_MATCH_CREATED);
                    myReq.setBattleId(battle.getId());
                    opponentRequest.setStatus(MatchmakingStatus.HUMAN_MATCH_CREATED);
                    opponentRequest.setBattleId(battle.getId());
                    requestRepository.save(myReq);
                    requestRepository.save(opponentRequest);

                    final User finalOpp = matchedOpponent;
                    final MatchmakingRequest finalOppReq = opponentRequest;
                    postCommitActions.add(() -> {
                        emitMatchmakingEvent(user.getUsername(), "HUMAN_OPPONENT_FOUND", Map.of(
                                "requestId", myReq.getId(),
                                "difficulty", difficulty,
                                "opponentName", safeDisplayName(finalOpp),
                                "opponentType", "HUMAN"
                        ));
                        emitMatchmakingEvent(finalOpp.getUsername(), "HUMAN_OPPONENT_FOUND", Map.of(
                                "requestId", finalOppReq.getId(),
                                "difficulty", difficulty,
                                "opponentName", safeDisplayName(user),
                                "opponentType", "HUMAN"
                        ));

                        emitMatchmakingEvent(user.getUsername(), "HUMAN_MATCH_CREATED", Map.of(
                                "requestId", myReq.getId(),
                                "battleId", battle.getId(),
                                "difficulty", difficulty,
                                "problemName", battle.getProblem().getTitle(),
                                "opponentName", safeDisplayName(finalOpp),
                                "opponentAvatarUrl", finalOpp.getAvatarUrl() != null ? finalOpp.getAvatarUrl() : "",
                                "opponentType", "HUMAN"
                        ));
                        emitMatchmakingEvent(finalOpp.getUsername(), "HUMAN_MATCH_CREATED", Map.of(
                                "requestId", finalOppReq.getId(),
                                "battleId", battle.getId(),
                                "difficulty", difficulty,
                                "problemName", battle.getProblem().getTitle(),
                                "opponentName", safeDisplayName(user),
                                "opponentAvatarUrl", user.getAvatarUrl() != null ? user.getAvatarUrl() : "",
                                "opponentType", "HUMAN"
                        ));
                    });

                    Map<String, Object> matched = new LinkedHashMap<>();
                    matched.put("status", "matched");
                    matched.put("state", MatchmakingStatus.HUMAN_MATCH_CREATED.name());
                    matched.put("requestId", myReq.getId());
                    matched.put("battleId", battle.getId());
                    matched.put("problemName", battle.getProblem().getTitle());
                    matched.put("opponentName", safeDisplayName(matchedOpponent));
                    matched.put("opponentAvatarUrl", matchedOpponent.getAvatarUrl());
                    matched.put("opponentType", "HUMAN");
                    matched.put("difficulty", difficulty);
                    return matched;
                }

                // No human opponent available right now -> start 6-second human search
                LocalDateTime deadline = now.plusSeconds(humanWindowSeconds);
                MatchmakingRequest req = MatchmakingRequest.builder()
                        .id(UUID.randomUUID().toString())
                        .user(user)
                        .difficulty(difficulty)
                        .mode("1v1")
                        .status(MatchmakingStatus.HUMAN_SEARCHING)
                        .startedAt(now)
                        .humanDeadlineAt(deadline)
                        .aiFallbackScheduled(true)
                        .build();
                requestRepository.save(req);

                BattleQueue queueEntry = queueRepository.findByUser(user)
                        .orElseGet(BattleQueue::new);
                queueEntry.setUser(user);
                queueEntry.setDifficulty(difficulty);
                queueEntry.setCreatedAt(now);
                queueRepository.save(queueEntry);

                long deadlineEpochMs = toEpochMs(deadline);

                postCommitActions.add(() -> {
                    scheduleAiFallback(req.getId(), humanWindowSeconds * 1000L);
                    emitMatchmakingEvent(user.getUsername(), "MATCHMAKING_STARTED", Map.of(
                            "requestId", req.getId(),
                            "state", MatchmakingStatus.HUMAN_SEARCHING.name(),
                            "difficulty", difficulty,
                            "remainingSeconds", humanWindowSeconds,
                            "deadlineEpochMs", deadlineEpochMs
                    ));
                });

                Map<String, Object> waiting = new LinkedHashMap<>();
                waiting.put("status", "waiting");
                waiting.put("state", MatchmakingStatus.HUMAN_SEARCHING.name());
                waiting.put("requestId", req.getId());
                waiting.put("difficulty", difficulty);
                waiting.put("remainingSeconds", humanWindowSeconds);
                waiting.put("deadlineEpochMs", deadlineEpochMs);
                return waiting;
            });
        }

        postCommitActions.forEach(Runnable::run);
        return response;
    }

    /**
     * Authoritative 6-second deadline expiration handler.
     * Atomically transitions HUMAN_SEARCHING -> HUMAN_SEARCH_EXPIRED -> AI_MATCHMAKING -> AI_MATCH_CREATED.
     */
    public void handleHumanSearchTimeout(String requestId) {
        List<Runnable> postCommitActions = new ArrayList<>();

        synchronized (matchmakingLock) {
            pendingFallbacks.remove(requestId);
            transactionTemplate.executeWithoutResult(txStatus -> {
                Optional<MatchmakingRequest> opt = requestRepository.findById(requestId);
                if (opt.isEmpty()) {
                    return;
                }

                MatchmakingRequest req = opt.get();
                // Rule 5 & 7: Only expire if still actively HUMAN_SEARCHING and no battle created
                if (req.getStatus() != MatchmakingStatus.HUMAN_SEARCHING || req.getBattleId() != null) {
                    return;
                }

                LocalDateTime now = LocalDateTime.now();
                if (now.isBefore(req.getHumanDeadlineAt())) {
                    long remainingMs = Math.max(50L, Duration.between(now, req.getHumanDeadlineAt()).toMillis());
                    postCommitActions.add(() -> scheduleAiFallback(requestId, remainingMs));
                    return;
                }

                User user = req.getUser();
                if (user == null) {
                    req.setStatus(MatchmakingStatus.ERROR);
                    req.setErrorMessage("User not found");
                    requestRepository.save(req);
                    return;
                }

                // Rule 2: Prevent creating an AI battle if user already entered an active battle
                Optional<Battle> existingBattle = battleService.getActiveBattleForUser(user.getUsername());
                if (existingBattle.isPresent()) {
                    req.setStatus(MatchmakingStatus.HUMAN_MATCH_CREATED);
                    req.setBattleId(existingBattle.get().getId());
                    req.setAiFallbackScheduled(false);
                    queueRepository.deleteByUser(user);
                    requestRepository.save(req);
                    return;
                }

                // Transition: HUMAN_SEARCHING -> HUMAN_SEARCH_EXPIRED
                req.setStatus(MatchmakingStatus.HUMAN_SEARCH_EXPIRED);
                req.setAiFallbackScheduled(false);
                queueRepository.deleteByUser(user);
                requestRepository.save(req);

                // Transition: HUMAN_SEARCH_EXPIRED -> AI_MATCHMAKING
                req.setStatus(MatchmakingStatus.AI_MATCHMAKING);
                requestRepository.save(req);

                postCommitActions.add(() -> {
                    emitMatchmakingEvent(user.getUsername(), "HUMAN_SEARCH_EXPIRED", Map.of(
                            "requestId", req.getId(),
                            "state", MatchmakingStatus.HUMAN_SEARCH_EXPIRED.name(),
                            "difficulty", req.getDifficulty()
                    ));
                    emitMatchmakingEvent(user.getUsername(), "AI_MATCHMAKING_STARTED", Map.of(
                            "requestId", req.getId(),
                            "state", MatchmakingStatus.AI_MATCHMAKING.name(),
                            "difficulty", req.getDifficulty(),
                            "message", "Expanding search to find an available opponent..."
                    ));
                });

                try {
                    Battle aiBattle = battleService.createAi1v1Battle(user, req.getDifficulty(), req.getId());
                    req.setStatus(MatchmakingStatus.AI_MATCH_CREATED);
                    req.setBattleId(aiBattle.getId());
                    requestRepository.save(req);

                    String oppDisplayName = AiOpponentPersona.resolveDisplayName(
                            aiBattle, battleService.getBattleParticipants(aiBattle.getId()));

                    postCommitActions.add(() -> {
                        emitMatchmakingEvent(user.getUsername(), "AI_MATCH_CREATED", Map.of(
                                "requestId", req.getId(),
                                "state", MatchmakingStatus.AI_MATCH_CREATED.name(),
                                "battleId", aiBattle.getId(),
                                "opponentType", "AI",
                                "opponentName", oppDisplayName,
                                "aiDifficulty", req.getDifficulty(),
                                "difficulty", req.getDifficulty(),
                                "problemName", aiBattle.getProblem().getTitle()
                        ));
                        aiOpponentService.startAiMatchExecution(aiBattle.getId());
                    });
                } catch (Exception e) {
                    log.error("Failed to create AI battle for request {}: {}", requestId, e.getMessage());
                    req.setStatus(MatchmakingStatus.ERROR);
                    req.setErrorMessage(e.getMessage() != null ? e.getMessage() : "AI matchmaking failed");
                    requestRepository.save(req);

                    postCommitActions.add(() -> emitMatchmakingEvent(user.getUsername(), "MATCHMAKING_ERROR", Map.of(
                            "requestId", req.getId(),
                            "state", MatchmakingStatus.ERROR.name(),
                            "error", req.getErrorMessage()
                    )));
                }
            });
        }

        postCommitActions.forEach(Runnable::run);
    }

    public void cancelMatchSearch(String username) {
        List<Runnable> postCommitActions = new ArrayList<>();

        synchronized (matchmakingLock) {
            transactionTemplate.executeWithoutResult(txStatus -> {
                User user = userRepository.findByUsername(username)
                        .orElseThrow(() -> new RuntimeException("User not found"));

                queueRepository.deleteByUser(user);

                Optional<MatchmakingRequest> activeReqOpt = requestRepository
                        .findFirstByUser_IdAndStatusInOrderByStartedAtDesc(user.getId(), IN_FLIGHT_STATUSES);

                if (activeReqOpt.isPresent()) {
                    MatchmakingRequest req = activeReqOpt.get();
                    cancelScheduledFallback(req.getId());
                    if (req.getBattleId() == null) {
                        req.setStatus(MatchmakingStatus.MATCH_CANCELLED);
                        req.setAiFallbackScheduled(false);
                        requestRepository.save(req);

                        postCommitActions.add(() -> emitMatchmakingEvent(username, "MATCH_CANCELLED", Map.of(
                                "requestId", req.getId(),
                                "state", MatchmakingStatus.MATCH_CANCELLED.name()
                        )));
                    }
                }

                battleService.cancelWaiting2v2BattleIfPresent(user);
            });
        }

        postCommitActions.forEach(Runnable::run);
    }

    public Map<String, Object> getMatchmakingStatus(String username) {
        Optional<Battle> activeBattle = battleService.getActiveBattleForUser(username);
        if (activeBattle.isPresent()) {
            return buildMatchedResponse(activeBattle.get(), username, null);
        }

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Optional<MatchmakingRequest> latestOpt = requestRepository.findFirstByUser_IdOrderByStartedAtDesc(user.getId());
        if (latestOpt.isEmpty()) {
            return Map.of("status", "idle", "state", MatchmakingStatus.IDLE.name());
        }

        MatchmakingRequest req = latestOpt.get();
        if (req.getStatus() == MatchmakingStatus.HUMAN_SEARCHING) {
            long remainingSec = Math.max(0L, Duration.between(LocalDateTime.now(), req.getHumanDeadlineAt()).toSeconds());
            // If deadline already passed while waiting for scheduler thread, trigger timeout immediately
            if (!LocalDateTime.now().isBefore(req.getHumanDeadlineAt())) {
                handleHumanSearchTimeout(req.getId());
                req = requestRepository.findById(req.getId()).orElse(req);
            } else {
                Map<String, Object> waiting = new LinkedHashMap<>();
                waiting.put("status", "waiting");
                waiting.put("state", req.getStatus().name());
                waiting.put("requestId", req.getId());
                waiting.put("difficulty", req.getDifficulty());
                waiting.put("remainingSeconds", remainingSec);
                waiting.put("deadlineEpochMs", toEpochMs(req.getHumanDeadlineAt()));
                return waiting;
            }
        }

        if (req.getStatus() == MatchmakingStatus.HUMAN_SEARCH_EXPIRED
                || req.getStatus() == MatchmakingStatus.AI_MATCHMAKING) {
            Map<String, Object> aiWait = new LinkedHashMap<>();
            aiWait.put("status", "ai_matchmaking");
            aiWait.put("state", req.getStatus().name());
            aiWait.put("requestId", req.getId());
            aiWait.put("difficulty", req.getDifficulty());
            return aiWait;
        }

        if ((req.getStatus() == MatchmakingStatus.HUMAN_MATCH_CREATED
                || req.getStatus() == MatchmakingStatus.AI_MATCH_CREATED) && req.getBattleId() != null) {
            Optional<Battle> battleOpt = battleService.getActiveBattleForUser(username);
            if (battleOpt.isPresent()) {
                return buildMatchedResponse(battleOpt.get(), username, req.getId());
            }
        }

        if (req.getStatus() == MatchmakingStatus.ERROR) {
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("status", "error");
            err.put("state", MatchmakingStatus.ERROR.name());
            err.put("requestId", req.getId());
            err.put("error", req.getErrorMessage() != null ? req.getErrorMessage() : "Matchmaking failed");
            return err;
        }

        return Map.of("status", "idle", "state", req.getStatus().name(), "requestId", req.getId());
    }

    private Map<String, Object> buildMatchedResponse(Battle battle, String username, String requestId) {
        String opponentName = "Opponent";
        String opponentAvatarUrl = null;
        String opponentType = battle.getOpponentType() != null ? battle.getOpponentType() : "HUMAN";

        if ("AI".equalsIgnoreCase(opponentType)) {
            opponentName = AiOpponentPersona.resolveDisplayName(
                    battle, battleService.getBattleParticipants(battle.getId()));
        } else {
            for (BattleParticipant p : battleService.getBattleParticipants(battle.getId())) {
                if (p.getUser() != null && !p.getUser().getUsername().equals(username)) {
                    opponentName = safeDisplayName(p.getUser());
                    opponentAvatarUrl = p.getUser().getAvatarUrl();
                    break;
                }
            }
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("status", "matched");
        res.put("state", "AI".equalsIgnoreCase(opponentType)
                ? MatchmakingStatus.AI_MATCH_CREATED.name()
                : MatchmakingStatus.HUMAN_MATCH_CREATED.name());
        res.put("battleId", battle.getId());
        res.put("opponentType", opponentType);
        res.put("opponentName", opponentName);
        if (opponentAvatarUrl != null) {
            res.put("opponentAvatarUrl", opponentAvatarUrl);
        }
        if (battle.getAiDifficulty() != null) {
            res.put("aiDifficulty", battle.getAiDifficulty());
        }
        res.put("difficulty", battle.getProblem() != null ? battle.getProblem().getDifficulty() : "Easy");
        res.put("problemName", battle.getProblem() != null ? battle.getProblem().getTitle() : "Unknown");
        if (requestId != null) {
            res.put("requestId", requestId);
        }
        return res;
    }

    private void scheduleAiFallback(String requestId, long delayMs) {
        cancelScheduledFallback(requestId);
        ScheduledFuture<?> future = scheduler.schedule(
                () -> {
                    try {
                        handleHumanSearchTimeout(requestId);
                    } catch (Exception e) {
                        log.error("Error in AI fallback timeout for request {}: {}", requestId, e.getMessage(), e);
                    }
                },
                Math.max(0L, delayMs),
                TimeUnit.MILLISECONDS
        );
        pendingFallbacks.put(requestId, future);
    }

    private void cancelScheduledFallback(String requestId) {
        if (requestId == null) return;
        ScheduledFuture<?> existing = pendingFallbacks.remove(requestId);
        if (existing != null) {
            existing.cancel(false);
        }
    }

    private void emitMatchmakingEvent(String username, String eventName, Map<String, Object> data) {
        if (username == null) return;
        try {
            Map<String, Object> payload = new LinkedHashMap<>(data);
            payload.put("type", "MATCHMAKING_EVENT");
            payload.put("event", eventName);
            messagingTemplate.convertAndSend("/topic/notifications/" + username, payload);
        } catch (Exception e) {
            log.debug("Failed to emit matchmaking event {} to {}: {}", eventName, username, e.getMessage());
        }
    }

    private String safeDisplayName(User user) {
        if (user == null) return "Opponent";
        if (user.getDisplayName() != null && !user.getDisplayName().isBlank()) {
            return user.getDisplayName();
        }
        return user.getUsername();
    }

    private long toEpochMs(LocalDateTime dateTime) {
        return dateTime.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
    }
}
