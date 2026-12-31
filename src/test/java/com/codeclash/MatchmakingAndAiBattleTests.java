package com.codeclash;

import com.codeclash.dto.BattleSubmitRequest;
import com.codeclash.dto.DashboardDto;
import com.codeclash.dto.LeaderboardDto;
import com.codeclash.entity.*;
import com.codeclash.repository.*;
import com.codeclash.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "app.matchmaking.human-window-seconds=2",
        "app.ai.step-delay-ms=20",
        "app.ai.mistake-enabled=false"
})
class MatchmakingAndAiBattleTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProblemRepository problemRepository;

    @Autowired
    private BattleRepository battleRepository;

    @Autowired
    private BattleParticipantRepository participantRepository;

    @Autowired
    private BattleQueueRepository queueRepository;

    @Autowired
    private MatchmakingRequestRepository matchmakingRequestRepository;

    @Autowired
    private MatchmakingService matchmakingService;

    @Autowired
    private BattleService battleService;

    @Autowired
    private AiCodeGenerationService aiCodeGenerationService;

    @Autowired
    private UserService userService;

    @Autowired
    private LeaderboardService leaderboardService;

    @Autowired
    private AdminPanelService adminPanelService;

    @Autowired
    private com.codeclash.security.JwtUtil jwtUtil;

    @BeforeEach
    void cleanQueueAndRequests() {
        queueRepository.deleteAll();
        matchmakingRequestRepository.deleteAll();
    }

    private User createUser(String prefix, int coins) {
        String uniq = prefix + "_" + UUID.randomUUID().toString().substring(0, 6);
        return userRepository.save(User.builder()
                .username(uniq)
                .displayName("Display " + uniq)
                .email(uniq + "@test.com")
                .password("encoded-pass")
                .coins(coins)
                .problemsSolved(0)
                .role("USER")
                .build());
    }

    private Problem ensureProblem(String title, String difficulty) {
        String description;
        String testCases;
        String expectedOutput;
        if (title.toLowerCase().contains("maximum")) {
            description = "Identify and return the largest integer value present in the array.";
            testCases = "[{\"input\":\"3\\n1 5 3\",\"expected\":\"5\",\"sample\":true},{\"input\":\"2\\n10 20\",\"expected\":\"20\",\"sample\":false}]";
            expectedOutput = "5";
        } else if (title.toLowerCase().contains("reverse")) {
            description = "Reverse the elements of the array separated by spaces.";
            testCases = "[{\"input\":\"3\\n1 2 3\",\"expected\":\"3 2 1\",\"sample\":true},{\"input\":\"2\\n10 20\",\"expected\":\"20 10\",\"sample\":false}]";
            expectedOutput = "3 2 1";
        } else {
            description = "Calculate the sum of array elements.";
            testCases = "[{\"input\":\"3\\n1 2 3\",\"expected\":\"6\",\"sample\":true},{\"input\":\"2\\n10 20\",\"expected\":\"30\",\"sample\":false}]";
            expectedOutput = "6";
        }
        return problemRepository.findAll().stream()
                .filter(p -> title.equalsIgnoreCase(p.getTitle()))
                .findFirst()
                .orElseGet(() -> problemRepository.save(Problem.builder()
                        .title(title)
                        .description(description)
                        .difficulty(difficulty)
                        .inputFormat("Integer n followed by n space-separated integers")
                        .outputFormat("Result value")
                        .starterCode("def solve(n, nums):\n    pass")
                        .testCases(testCases)
                        .expectedOutput(expectedOutput)
                        .points(10)
                        .category("Arrays")
                        .wrapperConfig("{\"functionName\":\"solve\",\"returnType\":\"int\",\"params\":[{\"name\":\"n\",\"type\":\"int\"},{\"name\":\"nums\",\"type\":\"json\"}]}")
                        .build()));
    }

    @Test
    void testHumanFirstMatchmakingMatchesTwoPlayersWithinWindow() {
        ensureProblem("Sum of Array Elements", "Easy");
        User p1 = createUser("mm_h1", 100);
        User p2 = createUser("mm_h2", 100);

        Map<String, Object> r1 = matchmakingService.findMatch(p1.getUsername(), "Easy");
        assertEquals("waiting", r1.get("status"));
        assertEquals("HUMAN_SEARCHING", r1.get("state"));
        assertNotNull(r1.get("requestId"));

        Map<String, Object> r2 = matchmakingService.findMatch(p2.getUsername(), "Easy");
        assertEquals("matched", r2.get("status"));
        assertEquals("MATCH_CREATED", r2.get("state"));
        assertNull(r2.get("opponentType"), "Player-facing matchmaking response must not expose opponentType");

        Long battleId = ((Number) r2.get("battleId")).longValue();
        Battle battle = battleRepository.findById(battleId).orElseThrow();
        assertEquals("HUMAN", battle.getOpponentType());
        assertEquals("ACTIVE", battle.getStatus());

        List<BattleParticipant> parts = participantRepository.findByBattleId(battleId);
        assertEquals(2, parts.size());
        assertTrue(parts.stream().noneMatch(BattleParticipant::isAi));

        // Verify both requests are HUMAN_MATCH_CREATED and no queue entries remain
        MatchmakingRequest req1 = matchmakingRequestRepository.findById((String) r1.get("requestId")).orElseThrow();
        assertEquals(MatchmakingStatus.HUMAN_MATCH_CREATED, req1.getStatus());
        assertEquals(battleId, req1.getBattleId());
        assertTrue(queueRepository.findByUser(p1).isEmpty());
        assertTrue(queueRepository.findByUser(p2).isEmpty());
    }

    @Test
    void testAutoFallbackToAiAfterHumanWindowExpiresAndExecutesInSandbox() throws Exception {
        ensureProblem("Sum of Array Elements", "Easy");
        ensureProblem("Find Maximum Element", "Medium");
        ensureProblem("Reverse an Array", "Hard");

        User solo = createUser("mm_solo_ai", 200);
        Map<String, Object> start = matchmakingService.findMatch(solo.getUsername(), "Medium");
        assertEquals("waiting", start.get("status"));
        String reqId = (String) start.get("requestId");

        // Wait past the 2-second test window so authoritative backend scheduler transitions to AI
        long waitDeadline = System.currentTimeMillis() + 8000;
        Battle aiBattle = null;
        while (System.currentTimeMillis() < waitDeadline) {
            MatchmakingRequest req = matchmakingRequestRepository.findById(reqId).orElse(null);
            if (req != null && req.getStatus() == MatchmakingStatus.AI_MATCH_CREATED && req.getBattleId() != null) {
                aiBattle = battleRepository.findById(req.getBattleId()).orElse(null);
                if (aiBattle != null && "FINISHED".equalsIgnoreCase(aiBattle.getStatus())) {
                    break;
                }
            }
            Thread.sleep(100);
        }

        assertNotNull(aiBattle, "AI battle should be created and completed after timeout");
        assertEquals("AI", aiBattle.getOpponentType());
        assertEquals("Medium", aiBattle.getAiDifficulty());
        assertEquals("FINISHED", aiBattle.getStatus());
        assertEquals("SUBMISSION_COMPLETED", aiBattle.getAiStatus());

        List<BattleParticipant> parts = participantRepository.findByBattleId(aiBattle.getId());
        assertEquals(2, parts.size());
        BattleParticipant aiPart = parts.stream().filter(BattleParticipant::isAi).findFirst().orElseThrow();
        assertNotNull(aiPart.getCode());
        assertFalse(aiPart.getCode().isBlank());
        assertNotNull(aiPart.getSubmittedAt());
        assertTrue(Boolean.TRUE.equals(aiPart.getIsCorrect()), "Medium AI code should pass real sandbox execution");
        assertEquals(2, aiBattle.getWinningTeamId());
        assertNull(aiBattle.getWinnerId(), "AI win must not assign a human winnerId");
    }

    @Test
    void testCancelDuringSearchPreventsAiFallback() throws Exception {
        ensureProblem("Sum of Array Elements", "Easy");
        User user = createUser("mm_cancel", 100);

        Map<String, Object> start = matchmakingService.findMatch(user.getUsername(), "Easy");
        String reqId = (String) start.get("requestId");

        matchmakingService.cancelMatchSearch(user.getUsername());
        MatchmakingRequest req = matchmakingRequestRepository.findById(reqId).orElseThrow();
        assertEquals(MatchmakingStatus.MATCH_CANCELLED, req.getStatus());
        assertTrue(queueRepository.findByUser(user).isEmpty());

        // Even if timeout callback fires late, no AI battle is created
        matchmakingService.handleHumanSearchTimeout(reqId);
        req = matchmakingRequestRepository.findById(reqId).orElseThrow();
        assertEquals(MatchmakingStatus.MATCH_CANCELLED, req.getStatus());
        assertNull(req.getBattleId());
        assertTrue(battleService.getActiveBattleForUser(user.getUsername()).isEmpty());
    }

    @Test
    void testDuplicateMatchmakingRequestsRejectedAndRaceConditionSafe() throws Exception {
        ensureProblem("Sum of Array Elements", "Easy");
        User user = createUser("mm_dup", 100);

        Map<String, Object> first = matchmakingService.findMatch(user.getUsername(), "Easy");
        assertEquals("waiting", first.get("status"));

        assertThrows(IllegalStateException.class, () ->
                matchmakingService.findMatch(user.getUsername(), "Easy"));

        String reqId = (String) first.get("requestId");

        // Compete timeout vs human match simultaneously on two threads -> only 1 battle created
        User opponent = createUser("mm_racer", 100);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch latch = new CountDownLatch(1);
        Future<?> fTimeout = pool.submit(() -> {
            try { latch.await(); } catch (InterruptedException ignored) {}
            matchmakingService.handleHumanSearchTimeout(reqId);
        });
        Future<Map<String, Object>> fMatch = pool.submit(() -> {
            try { latch.await(); } catch (InterruptedException ignored) {}
            return matchmakingService.findMatch(opponent.getUsername(), "Easy");
        });
        latch.countDown();
        fTimeout.get(5, TimeUnit.SECONDS);
        Map<String, Object> oppRes = fMatch.get(5, TimeUnit.SECONDS);
        pool.shutdown();

        MatchmakingRequest reqAfter = matchmakingRequestRepository.findById(reqId).orElseThrow();
        assertNotNull(reqAfter.getBattleId());
        assertTrue(
                reqAfter.getStatus() == MatchmakingStatus.HUMAN_MATCH_CREATED
                        || reqAfter.getStatus() == MatchmakingStatus.AI_MATCH_CREATED,
                "Request must settle into exactly one match created state"
        );
        if (reqAfter.getStatus() == MatchmakingStatus.AI_MATCH_CREATED) {
            // If AI fallback committed first, late opponent must NOT replace AI battle
            assertNotEquals(reqAfter.getBattleId(), oppRes.get("battleId"));
        }
    }

    @Test
    void testSanitizedBriefExcludesHiddenTestCasesAcrossDifficulties() {
        Problem p = ensureProblem("Find Maximum Element", "Medium");
        AiCodeGenerationService.AiProblemBrief brief = aiCodeGenerationService.buildSanitizedBrief(p);

        // Verify no hidden test case is exposed
        for (AiCodeGenerationService.SampleCase sc : brief.sampleCases()) {
            assertFalse(sc.input().contains("10 20") && "30".equals(sc.expected()),
                    "Hidden test case must never appear in sanitized AI brief");
        }

        String easyCode = aiCodeGenerationService.generateSolution(brief, "Easy", "PYTHON");
        String medCode = aiCodeGenerationService.generateSolution(brief, "Medium", "PYTHON");
        String hardCode = aiCodeGenerationService.generateSolution(brief, "Hard", "PYTHON");
        assertNotNull(easyCode);
        assertNotNull(medCode);
        assertNotNull(hardCode);
        assertNotEquals(easyCode, medCode);
    }

    @Test
    void testAiBattlesExcludedFromHumanLeaderboardAndIdentifiedInHistory() throws Exception {
        Problem p = ensureProblem("Sum of Array Elements", "Easy");
        User human = createUser("mm_lb_user", 100);

        Battle aiBattle = battleService.createAi1v1Battle(human, "Easy", "req-lb-" + UUID.randomUUID());
        // Human submits correct solution to win against AI
        String correctPy = "import sys\ndata=list(map(int,sys.stdin.read().split()))\nprint(sum(data[1:1+data[0]]))\n";
        battleService.submitBattleSolution(aiBattle.getId(), human.getUsername(),
                new BattleSubmitRequest(correctPy, "python", null));

        // 1. Human wins/losses on Dashboard do NOT count AI matches
        DashboardDto dash = userService.getDashboard(human.getUsername());
        assertEquals(0L, dash.getTotalBattles());
        assertEquals(0L, dash.getWins());
        assertEquals(0L, dash.getLosses());

        // 2. Recent battles keeps internal AI opponentType while displaying an ordinary competitor handle
        assertFalse(dash.getRecentBattles().isEmpty());
        assertEquals("AI", dash.getRecentBattles().get(0).getOpponentType());
        String recentOppName = dash.getRecentBattles().get(0).getOpponentName();
        assertNotNull(recentOppName);
        assertFalse(recentOppName.isBlank());
        assertFalse(recentOppName.toLowerCase().contains("ai opponent"));
        assertFalse(recentOppName.equalsIgnoreCase(human.getUsername()));

        // 3. Human leaderboard excludes AI opponents and does not count AI wins
        List<LeaderboardDto> lb = leaderboardService.getLeaderboard();
        assertTrue(lb.stream().noneMatch(e -> e.getUsername().toLowerCase().contains("ai_opponent")));
        LeaderboardDto me = lb.stream().filter(e -> e.getUsername().equals(human.getUsername())).findFirst().orElseThrow();
        assertEquals(0L, me.getBattleWins());
        assertEquals(0L, me.getBattlesAttended());

        // 4. Admin match history clearly shows AI Opponent
        var history = adminPanelService.getMatchHistory(null, human.getUsername(), null);
        assertFalse(history.isEmpty());
        assertTrue(String.valueOf(history.get(0).get("player2")).contains("AI Opponent"));
    }

    @Test
    void testServerRestartRecoveryCleansStaleRequests() {
        User u = createUser("mm_restart", 100);
        MatchmakingRequest stale = matchmakingRequestRepository.save(MatchmakingRequest.builder()
                .id("stale-" + UUID.randomUUID())
                .user(u)
                .difficulty("Easy")
                .status(MatchmakingStatus.HUMAN_SEARCHING)
                .startedAt(LocalDateTime.now().minusSeconds(10))
                .humanDeadlineAt(LocalDateTime.now().minusSeconds(4))
                .aiFallbackScheduled(true)
                .build());
        queueRepository.save(BattleQueue.builder().user(u).difficulty("Easy").build());

        matchmakingService.recoverStaleMatchmakingOnStartup();

        MatchmakingRequest recovered = matchmakingRequestRepository.findById(stale.getId()).orElseThrow();
        assertEquals(MatchmakingStatus.MATCH_CANCELLED, recovered.getStatus());
        assertTrue(queueRepository.findAll().isEmpty());
    }

    @Test
    void testHttpEndpointsForMatchmakingAndDuplicateConflict() throws Exception {
        ensureProblem("Sum of Array Elements", "Easy");
        User u = createUser("mm_http", 100);
        String token = jwtUtil.generateToken(u.getUsername());

        mockMvc.perform(post("/api/battles/find")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("{\"difficulty\":\"Easy\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("waiting"))
                .andExpect(jsonPath("$.state").value("HUMAN_SEARCHING"));

        // Duplicate request rejected with 409 Conflict
        mockMvc.perform(post("/api/battles/find")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("{\"difficulty\":\"Easy\"}"))
                .andExpect(status().isConflict());

        // Status endpoint reports waiting
        mockMvc.perform(get("/api/battles/matchmaking/status")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("waiting"));

        // Cancel endpoint clears matchmaking
        mockMvc.perform(post("/api/battles/cancel-find")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("cancelled"));
    }

    @Test
    void testAiBattleEndpointAndEasyHardExecution() throws Exception {
        Problem easyP = ensureProblem("Sum of Array Elements", "Easy");
        Problem hardP = ensureProblem("Reverse an Array", "Hard");
        User u = createUser("mm_easy_hard", 200);
        String token = jwtUtil.generateToken(u.getUsername());

        // Verify Easy & Hard AI battles execute cleanly through BattleService + DockerSandboxService
        Battle easyBattle = battleService.createAi1v1Battle(u, "Easy", "req-easy-" + UUID.randomUUID());
        AiCodeGenerationService.AiProblemBrief easyBrief = aiCodeGenerationService.buildSanitizedBrief(easyP);
        String easyCode = aiCodeGenerationService.generateSolution(easyBrief, "Easy", "PYTHON");
        Battle easyDone = battleService.submitAiBattleSolution(easyBattle.getId(), easyCode, "PYTHON");
        assertEquals("FINISHED", easyDone.getStatus());
        assertEquals(2, easyDone.getWinningTeamId());

        // Verify player-facing GET /api/battles/{id} strictly hides internal AI classification fields
        mockMvc.perform(get("/api/battles/" + easyBattle.getId())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.battle.opponentType").doesNotExist())
                .andExpect(jsonPath("$.battle.aiDifficulty").doesNotExist())
                .andExpect(jsonPath("$.battle.aiStatus").doesNotExist())
                .andExpect(jsonPath("$.participants[1].participantType").doesNotExist())
                .andExpect(jsonPath("$.participants[1].aiName").doesNotExist())
                .andExpect(jsonPath("$.participants[1].user.displayName").value(org.hamcrest.Matchers.not(
                        org.hamcrest.Matchers.containsStringIgnoringCase("AI Opponent"))));

        // Internal database entity MUST retain AI classification
        Battle storedEasy = battleRepository.findById(easyBattle.getId()).orElseThrow();
        assertEquals("AI", storedEasy.getOpponentType());
        assertEquals("Easy", storedEasy.getAiDifficulty());

        Battle hardBattle = battleService.createAi1v1Battle(u, "Hard", "req-hard-" + UUID.randomUUID());
        AiCodeGenerationService.AiProblemBrief hardBrief = aiCodeGenerationService.buildSanitizedBrief(hardP);
        String hardCode = aiCodeGenerationService.generateSolution(hardBrief, "Hard", "PYTHON");
        Battle hardDone = battleService.submitAiBattleSolution(hardBattle.getId(), hardCode, "PYTHON");
        assertEquals("FINISHED", hardDone.getStatus());
        assertEquals(2, hardDone.getWinningTeamId());
    }

    @Test
    void testAiGenerationFailureDoesNotFabricateVictory() {
        Problem unmapped = problemRepository.save(Problem.builder()
                .title("Quantum Hypergraph Fold " + UUID.randomUUID())
                .description("Completely novel unmapped custom problem")
                .difficulty("Hard")
                .testCases("[{\"input\":\"1\",\"expected\":\"1\",\"sample\":true}]")
                .expectedOutput("1")
                .points(30)
                .build());
        AiCodeGenerationService.AiProblemBrief brief = aiCodeGenerationService.buildSanitizedBrief(unmapped);
        assertThrows(IllegalStateException.class, () ->
                aiCodeGenerationService.generateSolution(brief, "Hard", "PYTHON"));
    }

    @Test
    void testAdminAiUserCrudMatchmakingAndIsolation() {
        ensureProblem("Sum of Array Elements", "Medium");
        User human = createUser("mm_ai_crud_player", 200);

        String uniq = "arjun_" + UUID.randomUUID().toString().substring(0, 6);
        Map<String, Object> created = adminPanelService.createAiUser(Map.of(
                "displayName", "Arjun Kumar",
                "username", uniq,
                "difficulty", "Medium",
                "description", "Test medium profile",
                "active", true
        ));
        Long aiId = ((Number) created.get("id")).longValue();
        assertEquals("AI", created.get("accountType"));
        assertTrue(userRepository.findByUsername(uniq).isEmpty(), "AI user must NOT exist in human users table");

        // Ensure human Users list never includes AI user
        assertTrue(adminPanelService.getUsers().stream().noneMatch(u -> uniq.equals(u.get("username"))));

        // Ensure matchmaking assigns the admin-created AI user for matching difficulty
        Battle battle = battleService.createAi1v1Battle(human, "Medium", "req-ai-profile-" + UUID.randomUUID());
        BattleParticipant aiPart = participantRepository.findByBattleId(battle.getId()).stream()
                .filter(BattleParticipant::isAi).findFirst().orElseThrow();
        assertEquals("AI", aiPart.getParticipantType());
        assertNotNull(aiPart.getAiUserId());

        // Deactivate and delete cleanly without breaking existing battle record
        Map<String, Object> toggled = adminPanelService.setAiUserStatus(aiId, false);
        assertEquals(false, toggled.get("active"));
        adminPanelService.deleteAiUser(aiId);
        assertTrue(adminPanelService.getAiUsers().stream().noneMatch(a -> aiId.equals(((Number) a.get("id")).longValue())));
    }

    @Test
    void testAdminAiUsersHttpCrudAndAuthorization() throws Exception {
        User normalUser = createUser("mm_non_admin", 100);
        String userToken = jwtUtil.generateToken(normalUser.getUsername());

        // Obtain genuine admin session token via admin login / JWT
        User admin = userRepository.findByUsername("admin").orElseThrow();
        String adminToken = jwtUtil.generateToken(admin.getUsername());

        // Non-admin token must be rejected
        mockMvc.perform(get("/api/admin/ai-users")
                        .header("X-Admin-Session", userToken))
                .andExpect(status().isUnauthorized());

        String uniq = "meera_" + UUID.randomUUID().toString().substring(0, 6);
        String createBody = String.format(
                "{\"displayName\":\"Meera Rao\",\"username\":\"%s\",\"difficulty\":\"Easy\",\"description\":\"Quick coder\",\"active\":true}",
                uniq
        );

        // Create AI User
        String createdJson = mockMvc.perform(post("/api/admin/ai-users")
                        .header("X-Admin-Session", adminToken)
                        .contentType("application/json")
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.displayName").value("Meera Rao"))
                .andExpect(jsonPath("$.username").value(uniq))
                .andExpect(jsonPath("$.accountType").value("AI"))
                .andExpect(jsonPath("$.active").value(true))
                .andReturn().getResponse().getContentAsString();

        Long aiId = new com.fasterxml.jackson.databind.ObjectMapper().readTree(createdJson).get("id").asLong();

        // List AI Users
        mockMvc.perform(get("/api/admin/ai-users")
                        .header("X-Admin-Session", adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + aiId + ")].username").value(org.hamcrest.Matchers.hasItem(uniq)));

        // Edit AI User
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/admin/ai-users/" + aiId)
                        .header("X-Admin-Session", adminToken)
                        .contentType("application/json")
                        .content("{\"displayName\":\"Meera K\",\"difficulty\":\"Hard\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("Meera K"))
                .andExpect(jsonPath("$.difficulty").value("Hard"));

        // Deactivate AI User via PATCH
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/admin/ai-users/" + aiId + "/status")
                        .header("X-Admin-Session", adminToken)
                        .contentType("application/json")
                        .content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        // Fetch History
        mockMvc.perform(get("/api/admin/ai-users/" + aiId + "/history")
                        .header("X-Admin-Session", adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.battlesPlayed").value(0));

        // Delete AI User
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/admin/ai-users/" + aiId)
                        .header("X-Admin-Session", adminToken))
                .andExpect(status().isNoContent());
    }
}
