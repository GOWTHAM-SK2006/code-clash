package com.codeclash.controller;

import com.codeclash.dto.*;
import com.codeclash.entity.User;
import com.codeclash.service.BattleService;
import com.codeclash.service.MatchmakingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/battles")
@RequiredArgsConstructor
public class BattleController {

    private static final Set<String> ALLOWED_EMOJIS = Set.of("🔥", "⚡", "😎", "👏", "😂", "🤯", "💪", "🏆");

    private final BattleService battleService;
    private final MatchmakingService matchmakingService;
    private final SimpMessagingTemplate messagingTemplate;

    @PostMapping("/find")
    public ResponseEntity<?> findMatch(Authentication auth,
            @RequestBody(required = false) Map<String, String> request) {
        String username = auth.getName();
        String difficulty = request != null ? request.get("difficulty") : null;
        try {
            return ResponseEntity.ok(matchmakingService.findMatch(username, difficulty));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(409).body(Map.of("error", getSafeMessage(e)));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", getSafeMessage(e)));
        }
    }

    @GetMapping("/matchmaking/status")
    public ResponseEntity<?> getMatchmakingStatus(Authentication auth) {
        String username = auth.getName();
        try {
            return ResponseEntity.ok(matchmakingService.getMatchmakingStatus(username));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", getSafeMessage(e)));
        }
    }

    @GetMapping("/my-active")
    public ResponseEntity<?> getMyActiveBattle(Authentication auth) {
        String username = auth.getName();
        return battleService.getActiveBattleForUser(username)
                .map(battle -> {
                    String opponentType = battle.getOpponentType() != null ? battle.getOpponentType() : "HUMAN";
                    var participants = battleService.getBattleParticipants(battle.getId());
                    String opponentName = "Opponent";
                    String opponentAvatarUrl = null;
                    if ("AI".equalsIgnoreCase(opponentType)) {
                        opponentName = com.codeclash.service.AiOpponentPersona.resolveDisplayName(battle, participants);
                        opponentAvatarUrl = com.codeclash.service.AiOpponentPersona.resolveAvatarUrl(participants);
                    } else {
                        for (var p : participants) {
                            if (p.getUser() != null && !p.getUser().getUsername().equals(username)) {
                                opponentName = p.getUser().getDisplayName() != null
                                        ? p.getUser().getDisplayName()
                                        : p.getUser().getUsername();
                                opponentAvatarUrl = p.getUser().getAvatarUrl();
                                break;
                            }
                        }
                    }
                    java.util.Map<String, Object> body = new java.util.LinkedHashMap<>();
                    body.put("status", "matched");
                    body.put("battleId", battle.getId());
                    body.put("opponentName", opponentName);
                    if (opponentAvatarUrl != null) {
                        body.put("opponentAvatarUrl", opponentAvatarUrl);
                    }
                    body.put("difficulty", battle.getProblem() != null ? battle.getProblem().getDifficulty() : "Easy");
                    body.put("problemName", battle.getProblem() != null ? battle.getProblem().getTitle() : "Unknown");
                    return ResponseEntity.ok(body);
                })
                .orElse(ResponseEntity.ok(Map.of("status", "none")));
    }

    @PostMapping("/create")
    public ResponseEntity<?> createBattle(Authentication auth, @RequestBody BattleRequest request) {
        String username = auth.getName();
        return ResponseEntity.ok(battleService.createBattle(username, request));
    }

    @PostMapping("/{id}/join")
    public ResponseEntity<?> joinBattle(@PathVariable Long id, Authentication auth) {
        try {
            String username = auth.getName();
            return ResponseEntity.ok(battleService.joinBattle(id, username));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", getSafeMessage(e)));
        }
    }

    @PostMapping("/invite-team")
    public ResponseEntity<?> inviteTeam(Authentication auth, @RequestBody Map<String, Object> request) {
        String username = auth.getName();
        Long friendId = ((Number) request.get("friendId")).longValue();
        String difficulty = (String) request.get("difficulty");
        try {
            return ResponseEntity.ok(battleService.sendBattleInvite(username, friendId, difficulty));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", getSafeMessage(e)));
        }
    }

    @PostMapping("/invites/{id}/accept")
    public ResponseEntity<?> acceptInvite(@PathVariable Long id, Authentication auth) {
        String username = auth.getName();
        try {
            return ResponseEntity.ok(battleService.acceptBattleInvite(username, id));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", getSafeMessage(e)));
        }
    }

    private String getSafeMessage(Exception exception) {
        String message = exception.getMessage();
        return (message == null || message.isBlank()) ? "Request failed" : message;
    }

    @PostMapping("/{id}/submit")
    public ResponseEntity<?> submitSolution(@PathVariable Long id, Authentication auth,
            @RequestBody BattleSubmitRequest request) {
        String username = auth.getName();
        return ResponseEntity.ok(battleService.submitBattleSolution(id, username, request));
    }

    @PostMapping("/{id}/run")
    public ResponseEntity<?> runCode(@PathVariable Long id, Authentication auth,
            @RequestBody BattleSubmitRequest request) {
        String username = auth.getName();
        try {
            return ResponseEntity.ok(battleService.runBattleCode(id, username, request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", getSafeMessage(e)));
        }
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<?> cancelBattle(@PathVariable Long id, Authentication auth) {
        String username = auth.getName();
        try {
            return ResponseEntity.ok(battleService.cancelBattle(id, username));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", getSafeMessage(e)));
        }
    }

    @PostMapping("/{id}/timeout")
    public ResponseEntity<?> timeoutBattle(@PathVariable Long id, Authentication auth) {
        String username = auth.getName();
        try {
            return ResponseEntity.ok(battleService.timeoutBattle(id, username));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", getSafeMessage(e)));
        }
    }

    @PostMapping("/cancel-find")
    public ResponseEntity<?> cancelMatchSearch(Authentication auth) {
        String username = auth.getName();
        try {
            matchmakingService.cancelMatchSearch(username);
            return ResponseEntity.ok(Map.of("status", "cancelled"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", getSafeMessage(e)));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getBattle(@PathVariable Long id) {
        var battle = battleService.getBattle(id);
        var participants = battleService.getBattleParticipants(id);
        boolean isInternalAi = "AI".equalsIgnoreCase(battle.getOpponentType());
        String resolvedAiName = isInternalAi
                ? com.codeclash.service.AiOpponentPersona.resolveDisplayName(battle, participants)
                : null;
        String resolvedAiAvatar = isInternalAi
                ? com.codeclash.service.AiOpponentPersona.resolveAvatarUrl(participants)
                : null;

        // Sanitize battle response so players never receive internal AI account/type fields
        java.util.Map<String, Object> safeBattle = new java.util.LinkedHashMap<>();
        safeBattle.put("id", battle.getId());
        safeBattle.put("problem", battle.getProblem());
        safeBattle.put("status", battle.getStatus());
        safeBattle.put("mode", battle.getMode());
        safeBattle.put("winnerId", battle.getWinnerId());
        safeBattle.put("winningTeamId", battle.getWinningTeamId());
        safeBattle.put("startedAt", battle.getStartedAt());
        safeBattle.put("endedAt", battle.getEndedAt());
        safeBattle.put("timeLimitSeconds", battle.getTimeLimitSeconds());
        if (isInternalAi && battle.getAiStatus() != null && !battle.getAiStatus().isBlank()) {
            safeBattle.put("opponentActivity", battle.getAiStatus());
        }

        java.util.List<java.util.Map<String, Object>> safeParticipants = new java.util.ArrayList<>();
        for (var p : participants) {
            java.util.Map<String, Object> sp = new java.util.LinkedHashMap<>();
            sp.put("id", p.getId());
            sp.put("teamId", p.getTeamId());
            sp.put("submittedAt", p.getSubmittedAt());
            sp.put("isCorrect", p.getIsCorrect());
            if (p.isAi()) {
                java.util.Map<String, Object> safeUser = new java.util.LinkedHashMap<>();
                safeUser.put("id", p.getId() != null ? -p.getId() : -1L);
                safeUser.put("username", resolvedAiName != null ? resolvedAiName : "Opponent");
                safeUser.put("displayName", resolvedAiName != null ? resolvedAiName : "Opponent");
                if (resolvedAiAvatar != null) {
                    safeUser.put("avatarUrl", resolvedAiAvatar);
                }
                sp.put("user", safeUser);
            } else if (p.getUser() != null) {
                var u = p.getUser();
                java.util.Map<String, Object> safeUser = new java.util.LinkedHashMap<>();
                safeUser.put("id", u.getId());
                safeUser.put("username", u.getUsername());
                safeUser.put("displayName", u.getDisplayName());
                if (u.getAvatarUrl() != null) {
                    safeUser.put("avatarUrl", u.getAvatarUrl());
                }
                sp.put("user", safeUser);
            }
            safeParticipants.add(sp);
        }

        return ResponseEntity.ok(Map.of(
                "battle", safeBattle,
                "participants", safeParticipants,
                "remainingSeconds", battleService.getBattleRemainingSeconds(battle)));
    }

    @GetMapping("/available")
    public ResponseEntity<?> getAvailableBattles() {
        return ResponseEntity.ok(battleService.getAvailableBattles());
    }

    @PostMapping("/{id}/emoji")
    public ResponseEntity<?> sendEmoji(
            @PathVariable Long id,
            Authentication auth,
            @RequestBody Map<String, String> body
    ) {
        String emoji = body != null ? body.get("emoji") : null;
        if (emoji == null || !ALLOWED_EMOJIS.contains(emoji)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid emoji"));
        }
        User sender = (User) auth.getPrincipal();
        String senderName = sender.getDisplayName() != null && !sender.getDisplayName().isBlank()
                ? sender.getDisplayName()
                : sender.getUsername();
        Map<String, Object> payload = Map.of(
                "id", System.currentTimeMillis() + "-" + sender.getId(),
                "senderId", sender.getId(),
                "senderUsername", sender.getUsername(),
                "senderName", senderName,
                "emoji", emoji
        );
        messagingTemplate.convertAndSend("/topic/battle/" + id + "/emoji", payload);
        return ResponseEntity.ok(payload);
    }
}
