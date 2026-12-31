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

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ThreadLocalRandom;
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

    @Value("${app.ai.mistake-enabled:true}")
    private boolean mistakeEnabled;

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
     * Stores the phase duration plan in milliseconds so pacing scales naturally with
     * difficulty (Easy < Medium < Hard), problem/code complexity, language, and per-match jitter.
     */
    record PacingPlan(
            long readingMs,
            long thinkingMs,
            long codingMs,
            long reviewingMs,
            long runningMs,
            long submittingMs
    ) {
        long totalMs() {
            return readingMs + thinkingMs + codingMs + reviewingMs + runningMs + submittingMs;
        }
    }

    /**
     * Starts asynchronous opponent problem-solving, progressive typing stream, and sandbox execution.
     * Guarded by activeAiBattles so duplicate triggers cannot run simultaneously for the same battle.
     */
    public void startAiMatchExecution(Long battleId) {
        if (battleId == null || !activeAiBattles.add(battleId)) {
            return;
        }

        long initialDelay = Math.max(0L, Math.min(stepDelayMs, 2000L));
        aiExecutor.schedule(() -> runAiLifecycle(battleId), initialDelay, TimeUnit.MILLISECONDS);
    }

    private void runAiLifecycle(Long battleId) {
        try {
            Battle battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            String aiDifficulty = battle.getAiDifficulty() != null ? battle.getAiDifficulty() : "Easy";
            Problem problem = battle.getProblem();
            if (problem == null) {
                failAiBattle(battle, "Problem details are unavailable.");
                return;
            }

            AiCodeGenerationService.AiProblemBrief brief = aiCodeGenerationService.buildSanitizedBrief(problem);
            String targetLanguage = resolvePermittedLanguage();

            // Phase 1: Reading / Understanding the Problem (strictly sanitized brief - NO hidden test cases)
            updateAiStatus(battle, "ANALYZING_PROBLEM", "AI_STATUS_UPDATED", null);
            emitLiveCode(battleId, targetLanguage, "", "ANALYZING_PROBLEM", false, false);
            double complexityPreview = estimateProblemComplexity(brief);
            sleepQuietly(scaleMs(baseReadingMs(aiDifficulty) * complexityPreview * jitter(0.85, 1.18)));

            battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            // Phase 2: Thinking & Planning Algorithm
            updateAiStatus(battle, "THINKING", "AI_STATUS_UPDATED", null);
            String cleanCode = aiCodeGenerationService.generateSolution(brief, aiDifficulty, targetLanguage);
            PacingPlan plan = buildPacingPlan(aiDifficulty, brief, cleanCode, targetLanguage, false);
            sleepQuietly(plan.thinkingMs());

            battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            // Optional realistic first-draft slip (independent of human progress; never forces win/loss)
            String draftCode = cleanCode;
            boolean introducedSlip = false;
            if (mistakeEnabled && stepDelayMs >= 200) {
                String mutated = maybeIntroduceSubtleDraftSlip(cleanCode, aiDifficulty);
                if (!mutated.equals(cleanCode)) {
                    draftCode = mutated;
                    introducedSlip = true;
                }
            }

            // Phase 3: Writing Code progressively as if typing
            updateAiStatus(battle, "WRITING_CODE", "AI_STATUS_UPDATED", null);
            boolean stillActive = streamCodeProgressively(battleId, draftCode, targetLanguage, "WRITING_CODE", plan.codingMs());
            if (!stillActive) return;

            battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            // Phase 4: Reviewing Code (verifies ONLY against sample test cases via DockerSandboxService)
            updateAiStatus(battle, "REVIEWING_SOLUTION", "AI_STATUS_UPDATED", null);
            emitLiveCode(battleId, targetLanguage, draftCode, "REVIEWING_SOLUTION", false, false);
            sleepQuietly(plan.reviewingMs() / 2);

            battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            String finalCode = draftCode;
            boolean samplePassed = verifySampleCases(brief, draftCode, targetLanguage);
            if (!samplePassed) {
                double catchChance = switch (aiDifficulty.trim().toLowerCase(Locale.ROOT)) {
                    case "hard" -> 0.85;
                    case "medium" -> 0.72;
                    default -> 0.45;
                };
                boolean catchesMistake = !mistakeEnabled || stepDelayMs < 200 || ThreadLocalRandom.current().nextDouble() < catchChance;
                if (catchesMistake && introducedSlip && verifySampleCases(brief, cleanCode, targetLanguage)) {
                    // Natural revision pause & re-type fix
                    finalCode = cleanCode;
                    emitLiveCode(battleId, targetLanguage, finalCode, "REVIEWING_SOLUTION", false, true);
                    sleepQuietly(Math.max(0L, scaleMs(1600L * jitter(0.8, 1.3))));
                    emitLiveCode(battleId, targetLanguage, finalCode, "REVIEWING_SOLUTION", false, false);
                } else if (catchesMistake && !"Easy".equalsIgnoreCase(aiDifficulty)
                        && !"PYTHON".equalsIgnoreCase(targetLanguage) && isLanguageEnabled("python")) {
                    String retryLang = "PYTHON";
                    String retryCode = aiCodeGenerationService.generateSolution(brief, aiDifficulty, retryLang);
                    if (verifySampleCases(brief, retryCode, retryLang)) {
                        finalCode = retryCode;
                        targetLanguage = retryLang;
                        emitLiveCode(battleId, targetLanguage, finalCode, "REVIEWING_SOLUTION", false, false);
                    }
                }
            }
            sleepQuietly(plan.reviewingMs() / 2);

            battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            // Phase 5a: Running Code (pre-submission check)
            updateAiStatus(battle, "RUNNING_TEST_CASES", "AI_STATUS_UPDATED", null);
            emitLiveCode(battleId, targetLanguage, finalCode, "RUNNING_TEST_CASES", false, false);
            sleepQuietly(plan.runningMs());

            battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            // Phase 5b: Submitting through the exact same BattleService + DockerSandboxService pipeline
            updateAiStatus(battle, "SUBMITTING_CODE", "AI_SUBMISSION_STARTED", null);
            emitLiveCode(battleId, targetLanguage, finalCode, "SUBMITTING_CODE", false, false);
            sleepQuietly(plan.submittingMs());

            battle = loadActiveAiBattle(battleId);
            if (battle == null) return;

            Battle completed = battleService.submitAiBattleSolution(battleId, finalCode, targetLanguage);

            if (completed != null) {
                if (!"FAILED".equalsIgnoreCase(completed.getAiStatus())) {
                    completed.setAiStatus("SUBMISSION_COMPLETED");
                    battleRepository.save(completed);
                }
                emitLiveCode(battleId, targetLanguage, finalCode, "SUBMISSION_COMPLETED", false, true);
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
            log.error("Opponent lifecycle failed for battle {}: {}", battleId, e.getMessage(), e);
            battleRepository.findById(battleId).ifPresent(b -> {
                if ("ACTIVE".equalsIgnoreCase(b.getStatus())) {
                    failAiBattle(b, "Unable to complete submission.");
                }
            });
        } finally {
            activeAiBattles.remove(battleId);
        }
    }

    /**
     * Progressively streams the exact solution characters to /topic/battle/{id}/opponent-code
     * with natural typing bursts, newline pauses, and brief mid-solution thinking pauses.
     * Returns false if the battle ends or is cancelled mid-stream.
     */
    private boolean streamCodeProgressively(
            Long battleId,
            String fullCode,
            String language,
            String phase,
            long targetCodingMs
    ) {
        if (fullCode == null || fullCode.isEmpty()) {
            return true;
        }
        int len = fullCode.length();
        // Fast mode in unit tests keeps execution brisk while still sending incremental frames
        if (stepDelayMs <= 0) {
            emitLiveCode(battleId, language, fullCode, phase, false, true);
            return true;
        }
        boolean fastMode = stepDelayMs < 200;
        int avgChunk = fastMode ? Math.max(20, len / 4) : 3;
        int estSteps = Math.max(1, len / avgChunk);
        long baseStepSleep = Math.max(fastMode ? 4L : 95L, targetCodingMs / estSteps);

        int pausePoint1 = len > 120 ? (len / 3) : -1;
        int pausePoint2 = len > 240 ? ((len * 2) / 3) : -1;
        boolean paused1 = false;
        boolean paused2 = false;

        int pos = 0;
        int chunksSinceDbCheck = 0;
        ThreadLocalRandom rng = ThreadLocalRandom.current();

        while (pos < len) {
            if (chunksSinceDbCheck >= (fastMode ? 2 : 12)) {
                if (loadActiveAiBattle(battleId) == null) {
                    return false;
                }
                chunksSinceDbCheck = 0;
            }

            int step = fastMode
                    ? Math.max(16, len / 4)
                    : rng.nextInt(1, 5); // 1–4 chars per natural keystroke burst
            int nextPos = Math.min(len, pos + step);
            String added = fullCode.substring(pos, nextPos);
            pos = nextPos;
            chunksSinceDbCheck++;

            emitLiveCode(battleId, language, fullCode.substring(0, pos), phase, pos < len, pos >= len);

            if (pos >= len) {
                break;
            }

            long sleep = Math.round(baseStepSleep * rng.nextDouble(0.55, 1.55));
            if (!fastMode) {
                if (added.indexOf('\n') >= 0) {
                    sleep += rng.nextLong(180L, 480L);
                } else if (added.indexOf(':') >= 0 || added.indexOf('{') >= 0 || added.indexOf('}') >= 0) {
                    sleep += rng.nextLong(90L, 260L);
                }
                if (!paused1 && pausePoint1 > 0 && pos >= pausePoint1) {
                    paused1 = true;
                    emitLiveCode(battleId, language, fullCode.substring(0, pos), phase, false, false);
                    sleep += rng.nextLong(800L, 1900L);
                } else if (!paused2 && pausePoint2 > 0 && pos >= pausePoint2) {
                    paused2 = true;
                    emitLiveCode(battleId, language, fullCode.substring(0, pos), phase, false, false);
                    sleep += rng.nextLong(650L, 1500L);
                }
            }
            sleepQuietly(sleep);
        }
        return true;
    }

    PacingPlan buildPacingPlan(
            String difficulty,
            AiCodeGenerationService.AiProblemBrief brief,
            String code,
            String language,
            boolean deterministic
    ) {
        String normDiff = difficulty == null ? "easy" : difficulty.trim().toLowerCase(Locale.ROOT);
        double codeComplexity = estimateCodeComplexity(brief, code);
        double langFactor = switch (language == null ? "python" : language.trim().toLowerCase(Locale.ROOT)) {
            case "java", "cpp", "c" -> 1.15;
            case "javascript" -> 1.02;
            default -> 0.95;
        };

        long baseRead = baseReadingMs(normDiff);
        long baseThink = switch (normDiff) {
            case "hard" -> 34000L;
            case "medium" -> 21000L;
            default -> 10000L;
        };
        long baseCode = switch (normDiff) {
            case "hard" -> 92000L;
            case "medium" -> 54000L;
            default -> 27000L;
        };
        long baseReview = switch (normDiff) {
            case "hard" -> 24000L;
            case "medium" -> 15000L;
            default -> 8500L;
        };
        long baseRun = switch (normDiff) {
            case "hard" -> 5800L;
            case "medium" -> 4200L;
            default -> 3000L;
        };
        long baseSubmit = switch (normDiff) {
            case "hard" -> 3400L;
            case "medium" -> 2600L;
            default -> 1900L;
        };

        double rJ = deterministic ? 1.0 : jitter(0.84, 1.18);
        double tJ = deterministic ? 1.0 : jitter(0.82, 1.22);
        double cJ = deterministic ? 1.0 : jitter(0.84, 1.20);
        double vJ = deterministic ? 1.0 : jitter(0.82, 1.20);

        return new PacingPlan(
                scaleMs(baseRead * codeComplexity * rJ),
                scaleMs(baseThink * codeComplexity * langFactor * tJ),
                scaleMs(baseCode * codeComplexity * langFactor * cJ),
                scaleMs(baseReview * codeComplexity * vJ),
                scaleMs(baseRun * (deterministic ? 1.0 : jitter(0.85, 1.2))),
                scaleMs(baseSubmit * (deterministic ? 1.0 : jitter(0.85, 1.2)))
        );
    }

    private long baseReadingMs(String difficulty) {
        return switch (difficulty == null ? "easy" : difficulty.trim().toLowerCase(Locale.ROOT)) {
            case "hard" -> 30000L;
            case "medium" -> 19000L;
            default -> 10500L;
        };
    }

    private double estimateProblemComplexity(AiCodeGenerationService.AiProblemBrief brief) {
        if (brief == null) return 1.0;
        int descLen = brief.description() != null ? brief.description().length() : 0;
        int sampleCount = brief.sampleCases() != null ? brief.sampleCases().size() : 0;
        double score = 0.88 + Math.min(0.28, descLen / 900.0) + Math.min(0.12, sampleCount * 0.03);
        return Math.max(0.85, Math.min(1.28, score));
    }

    private double estimateCodeComplexity(AiCodeGenerationService.AiProblemBrief brief, String code) {
        double prob = estimateProblemComplexity(brief);
        if (code == null || code.isBlank()) return prob;
        int chars = code.length();
        long lines = code.lines().filter(l -> !l.isBlank()).count();
        String lower = code.toLowerCase(Locale.ROOT);
        int algoHits = 0;
        for (String kw : new String[]{"while", "dp", "sorted", "dict", "stack", "hashmap", "for ", "elif", "if "}) {
            if (lower.contains(kw)) algoHits++;
        }
        double codeScore = 0.82 + Math.min(0.32, chars / 1100.0) + Math.min(0.22, lines / 48.0) + Math.min(0.18, algoHits * 0.035);
        return Math.max(0.84, Math.min(1.38, (prob + codeScore) / 2.0));
    }

    /**
     * Occasionally introduces a plausible beginner/human coding slip on the initial draft.
     * Never manipulates the outcome or looks at the human player's code.
     */
    private String maybeIntroduceSubtleDraftSlip(String cleanCode, String difficulty) {
        double chance = switch (difficulty == null ? "easy" : difficulty.trim().toLowerCase(Locale.ROOT)) {
            case "hard" -> 0.05;
            case "medium" -> 0.10;
            default -> 0.18;
        };
        if (cleanCode == null || ThreadLocalRandom.current().nextDouble() >= chance) {
            return cleanCode;
        }
        if (cleanCode.contains("range(1, n + 1)")) {
            return cleanCode.replaceFirst("range\\(1, n \\+ 1\\)", "range(1, n)");
        }
        if (cleanCode.contains("<= ")) {
            return cleanCode.replaceFirst("<= ", "< ");
        }
        if (cleanCode.contains(">= ")) {
            return cleanCode.replaceFirst(">= ", "> ");
        }
        return cleanCode;
    }

    private long scaleMs(double targetAtDefaultDelayMs) {
        if (stepDelayMs <= 0) {
            return 0L;
        }
        double scale = stepDelayMs / 1500.0;
        return Math.max(5L, Math.round(targetAtDefaultDelayMs * scale));
    }

    private double jitter(double min, double max) {
        return ThreadLocalRandom.current().nextDouble(min, max);
    }

    private void sleepQuietly(long ms) {
        if (ms <= 0) return;
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private Battle loadActiveAiBattle(Long battleId) {
        Battle battle = battleRepository.findById(battleId).orElse(null);
        if (battle == null) return null;
        if (!"AI".equalsIgnoreCase(battle.getOpponentType())) return null;
        if (!"ACTIVE".equalsIgnoreCase(battle.getStatus())) return null;
        if (battleService.getBattleRemainingSeconds(battle) <= 0) {
            battleService.getBattle(battleId);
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

    private void emitLiveCode(Long battleId, String language, String code, String phase, boolean typing, boolean isComplete) {
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("battleId", battleId);
            payload.put("language", language != null ? language.toLowerCase(Locale.ROOT) : "python");
            payload.put("code", code != null ? code : "");
            payload.put("phase", phase != null ? phase : "WRITING_CODE");
            payload.put("typing", typing);
            payload.put("isComplete", isComplete);
            messagingTemplate.convertAndSend("/topic/battle/" + battleId + "/opponent-code", payload);
        } catch (Exception e) {
            log.debug("Failed to broadcast opponent code frame for battle {}: {}", battleId, e.getMessage());
        }
    }

    private void emitBattleEvent(Battle battle, String eventType, Map<String, Object> extra) {
        try {
            Map<String, Object> payload = new HashMap<>();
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
            log.debug("Failed to broadcast battle status for battle {}: {}", battle.getId(), e.getMessage());
        }
    }

    private String safeTrim(String val) {
        return val == null ? "" : val.replace("\r\n", "\n").trim();
    }
}
