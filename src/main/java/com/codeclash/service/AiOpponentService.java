package com.codeclash.service;

import com.codeclash.entity.Battle;
import com.codeclash.entity.Language;
import com.codeclash.entity.Problem;
import com.codeclash.repository.BattleRepository;
import com.codeclash.repository.LanguageRepository;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Service
@Slf4j
public class AiOpponentService {

    private final BattleRepository battleRepository;
    private final BattleService battleService;
    private final AiCodeGenerationService aiCodeGenerationService;
    private final DockerSandboxService dockerSandboxService;
    private final LanguageRepository languageRepository;
    private final SimpMessagingTemplate messagingTemplate;

    private final ScheduledExecutorService aiExecutor = Executors.newScheduledThreadPool(4);
    private final Set<Long> activeAiBattles = ConcurrentHashMap.newKeySet();

    @Value("${app.ai.step-delay-ms:1500}")
    private long stepDelayMs;

    public AiOpponentService(
            BattleRepository battleRepository,
            BattleService battleService,
            AiCodeGenerationService aiCodeGenerationService,
            DockerSandboxService dockerSandboxService,
            LanguageRepository languageRepository,
            SimpMessagingTemplate messagingTemplate) {
        this.battleRepository = battleRepository;
        this.battleService = battleService;
        this.aiCodeGenerationService = aiCodeGenerationService;
        this.dockerSandboxService = dockerSandboxService;
        this.languageRepository = languageRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @PreDestroy
    public void shutdown() {
        aiExecutor.shutdownNow();
    }

    /**
     * Starts asynchronous AI problem-solving & sandbox execution for an AI battle.
     * Guarded by activeAiBattles so duplicate triggers cannot run simultaneously for the same battle.
     */
    public void startAiMatchExecution(Long battleId) {
        if (battleId == null || !activeAiBattles.add(battleId)) {
            return;
        }

        long initialDelay = Math.max(0L, stepDelayMs);
        aiExecutor.schedule(() -> runAiLifecycle(battleId), initialDelay, TimeUnit.MILLISECONDS);
    }

    private void runAiLifecycle(Long battleId) {
        try {
            Battle battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            String aiDifficulty = battle.getAiDifficulty() != null ? battle.getAiDifficulty() : "Easy";
            Problem problem = battle.getProblem();
            if (problem == null) {
                failAiBattle(battle, "Battle problem is missing.");
                return;
            }

            // Phase 1: Analyzing Problem (strictly sanitized brief - NO hidden test cases)
            updateAiStatus(battle, "ANALYZING_PROBLEM", "AI_STATUS_UPDATED", null);
            AiCodeGenerationService.AiProblemBrief brief = aiCodeGenerationService.buildSanitizedBrief(problem);
            String targetLanguage = resolvePermittedLanguage();
            pauseByDifficulty(aiDifficulty, 1.0);

            battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            // Phase 2: Writing Code
            updateAiStatus(battle, "WRITING_CODE", "AI_STATUS_UPDATED", null);
            String generatedCode = aiCodeGenerationService.generateSolution(brief, aiDifficulty, targetLanguage);
            pauseByDifficulty(aiDifficulty, 1.5);

            battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            // Phase 3: Reviewing Solution (executes ONLY against sample cases via DockerSandboxService)
            updateAiStatus(battle, "REVIEWING_SOLUTION", "AI_STATUS_UPDATED", null);
            boolean samplePassed = verifySampleCases(brief, generatedCode, targetLanguage);
            if (!samplePassed && !"Easy".equalsIgnoreCase(aiDifficulty)) {
                // Medium/Hard retry using Python if secondary language failed sample check
                if (!"PYTHON".equalsIgnoreCase(targetLanguage) && isLanguageEnabled("python")) {
                    String retryLang = "PYTHON";
                    String retryCode = aiCodeGenerationService.generateSolution(brief, aiDifficulty, retryLang);
                    if (verifySampleCases(brief, retryCode, retryLang)) {
                        generatedCode = retryCode;
                        targetLanguage = retryLang;
                    }
                }
            }
            pauseByDifficulty(aiDifficulty, 1.0);

            battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            // Phase 4: Submitting Code
            updateAiStatus(battle, "SUBMITTING_CODE", "AI_SUBMISSION_STARTED", null);
            pauseByDifficulty(aiDifficulty, 0.5);

            battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            // Phase 5: Running Test Cases through the exact same BattleService + DockerSandboxService pipeline
            updateAiStatus(battle, "RUNNING_TEST_CASES", "AI_STATUS_UPDATED", null);
            Battle completed = battleService.submitAiBattleSolution(battleId, generatedCode, targetLanguage);

            // Phase 6: Submission Completed
            if (completed != null) {
                if (!"FAILED".equalsIgnoreCase(completed.getAiStatus())) {
                    completed.setAiStatus("SUBMISSION_COMPLETED");
                    battleRepository.save(completed);
                }
                emitBattleEvent(completed, "AI_SUBMISSION_COMPLETED", Map.of(
                        "aiStatus", "SUBMISSION_COMPLETED",
                        "aiDifficulty", aiDifficulty,
                        "language", targetLanguage
                ));
                if ("FINISHED".equalsIgnoreCase(completed.getStatus())
                        || "CANCELLED".equalsIgnoreCase(completed.getStatus())) {
                    emitBattleEvent(completed, "BATTLE_COMPLETED", Map.of(
                            "aiStatus", "SUBMISSION_COMPLETED",
                            "aiDifficulty", aiDifficulty
                    ));
                }
            }
        } catch (Exception e) {
            log.error("AI execution failed for battle {}: {}", battleId, e.getMessage(), e);
            battleRepository.findById(battleId).ifPresent(b -> {
                if ("ACTIVE".equalsIgnoreCase(b.getStatus())) {
                    failAiBattle(b, e.getMessage() != null ? e.getMessage() : "AI generation failed");
                }
            });
        } finally {
            activeAiBattles.remove(battleId);
        }
    }

    private Battle loadActiveAiBattle(Long battleId) {
        Battle battle = battleRepository.findById(battleId).orElse(null);
        if (battle == null) return null;
        if (!"AI".equalsIgnoreCase(battle.getOpponentType())) return null;
        if (!"ACTIVE".equalsIgnoreCase(battle.getStatus())) return null;
        if (battleService.getBattleRemainingSeconds(battle) <= 0) {
            battleService.getBattle(battleId); // triggers draw expiration cleanly
            return null;
        }
        return battle;
    }

    private boolean verifySampleCases(AiCodeGenerationService.AiProblemBrief brief, String code, String language) {
        List<AiCodeGenerationService.SampleCase> samples = brief.sampleCases();
        if (samples == null || samples.isEmpty()) {
            DockerSandboxService.ExecutionResult syntaxCheck = dockerSandboxService.execute(code, language, "");
            return !syntaxCheck.isTimedOut() && syntaxCheck.getExitCode() == 0;
        }
        for (AiCodeGenerationService.SampleCase sc : samples) {
            String normalizedInput = battleService.normalizeInputDataForExecution(sc.input());
            DockerSandboxService.ExecutionResult res = dockerSandboxService.execute(code, language, normalizedInput);
            if (res.isTimedOut() || res.getExitCode() != 0) {
                return false;
            }
            String actual = safeTrim(res.getStdout());
            String expected = safeTrim(sc.expected());
            if (!expected.isEmpty() && !actual.equals(expected)) {
                return false;
            }
        }
        return true;
    }

    private String resolvePermittedLanguage() {
        if (isLanguageEnabled("python")) {
            return "PYTHON";
        }
        List<Language> enabled = languageRepository.findByEnabledTrue();
        if (!enabled.isEmpty() && enabled.get(0).getSlug() != null) {
            return enabled.get(0).getSlug().trim().toUpperCase();
        }
        return "PYTHON";
    }

    private boolean isLanguageEnabled(String slug) {
        return languageRepository.findBySlug(slug)
                .map(Language::isEnabled)
                .orElse(true);
    }

    private void updateAiStatus(Battle battle, String aiStatus, String eventType, String errorMessage) {
        battle.setAiStatus(aiStatus);
        battleRepository.save(battle);
        Map<String, Object> extra = errorMessage == null
                ? Map.of("aiStatus", aiStatus)
                : Map.of("aiStatus", aiStatus, "error", errorMessage);
        emitBattleEvent(battle, eventType, extra);
    }

    private void failAiBattle(Battle battle, String errorMessage) {
        updateAiStatus(battle, "FAILED", "AI_STATUS_UPDATED", errorMessage);
    }

    private void emitBattleEvent(Battle battle, String eventType, Map<String, Object> extra) {
        try {
            java.util.Map<String, Object> payload = new java.util.HashMap<>();
            payload.put("event", eventType);
            payload.put("battleId", battle.getId());
            payload.put("status", battle.getStatus());
            payload.put("opponentType", battle.getOpponentType());
            payload.put("aiDifficulty", battle.getAiDifficulty() != null ? battle.getAiDifficulty() : "Easy");
            payload.put("aiStatus", battle.getAiStatus() != null ? battle.getAiStatus() : "");
            payload.put("winningTeamId", battle.getWinningTeamId() != null ? battle.getWinningTeamId() : 0);
            payload.put("winnerId", battle.getWinnerId() != null ? battle.getWinnerId() : 0);
            if (extra != null) {
                payload.putAll(extra);
            }
            messagingTemplate.convertAndSend("/topic/battle/" + battle.getId() + "/status", payload);
        } catch (Exception e) {
            log.debug("Failed to broadcast AI battle status for battle {}: {}", battle.getId(), e.getMessage());
        }
    }

    private void pauseByDifficulty(String difficulty, double multiplier) {
        if (stepDelayMs <= 0) {
            return;
        }
        double diffFactor = switch (difficulty == null ? "easy" : difficulty.trim().toLowerCase()) {
            case "hard" -> 0.8;
            case "medium" -> 1.0;
            default -> 1.3;
        };
        long sleepMs = Math.round(stepDelayMs * multiplier * diffFactor);
        if (sleepMs <= 0) return;
        try {
            Thread.sleep(sleepMs);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private String safeTrim(String val) {
        return val == null ? "" : val.replace("\r\n", "\n").trim();
    }
}
