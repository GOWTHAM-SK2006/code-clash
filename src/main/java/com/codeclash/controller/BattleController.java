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
                    if ("AI".equalsIgnoreCase(opponentType)) {
                        opponentName = com.codeclash.service.AiOpponentPersona.resolveDisplayName(battle, participants);
                    } else {
                        for (var p : participants) {
                            if (p.getUser() != null && !p.getUser().getUsername().equals(username)) {
                                opponentName = p.getUser().getDisplayName() != null
                                        ? p.getUser().getDisplayName()
                                        : p.getUser().getUsername();
                                break;
                            }
                        }
                    }
                    java.util.Map<String, Object> body = new java.util.LinkedHashMap<>();
                    body.put("status", "matched");
                    body.put("battleId", battle.getId());
                    body.put("opponentType", opponentType);
                    body.put("opponentName", opponentName);
                    if (battle.getAiDifficulty() != null) {
                        body.put("aiDifficulty", battle.getAiDifficulty());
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
        if ("AI".equalsIgnoreCase(battle.getOpponentType())) {
            String displayName = com.codeclash.service.AiOpponentPersona.resolveDisplayName(battle, participants);
            for (var p : participants) {
                if (p.isAi()) {
                    p.setAiName(displayName);
                }
            }
        }
        return ResponseEntity.ok(Map.of(
                "battle", battle,
                "participants", participants,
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
