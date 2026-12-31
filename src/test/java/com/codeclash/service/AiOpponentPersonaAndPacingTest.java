package com.codeclash.service;

import com.codeclash.entity.Battle;
import com.codeclash.entity.BattleParticipant;
import com.codeclash.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class AiOpponentPersonaAndPacingTest {

    @Test
    void personaReplacesLegacyLabelsAndAvoidsUserCollision() {
        User human = User.builder().id(1L).username("arjun_dev").displayName("Arjun").build();
        Battle battle = Battle.builder().id(42L).opponentType("AI").build();
        BattleParticipant humanPart = BattleParticipant.builder().user(human).participantType("HUMAN").build();
        BattleParticipant legacyAi = BattleParticipant.builder().user(null).participantType("AI").aiName("AI Opponent").build();

        String resolved = AiOpponentPersona.resolveDisplayName(battle, List.of(humanPart, legacyAi));
        assertNotNull(resolved);
        assertFalse(resolved.isBlank());
        assertFalse(AiOpponentPersona.isPlaceholderOrAiLabel(resolved));
        assertNotEquals(human.getUsername(), resolved);
        assertTrue(AiOpponentPersona.isPlaceholderOrAiLabel("AI Opponent"));
        assertTrue(AiOpponentPersona.isPlaceholderOrAiLabel("Bot"));
        assertTrue(AiOpponentPersona.isPlaceholderOrAiLabel("Artificial Intelligence"));
        assertFalse(AiOpponentPersona.isPlaceholderOrAiLabel("karthik_py"));

        // Verify explicit non-placeholder handle is preserved
        BattleParticipant namedAi = BattleParticipant.builder().user(null).participantType("AI").aiName("meera_algo").build();
        assertEquals("meera_algo", AiOpponentPersona.resolveDisplayName(battle, List.of(humanPart, namedAi)));
    }

    @Test
    void pacingScalesNaturallyByDifficultyLanguageAndComplexity() {
        AiOpponentService service = new AiOpponentService(null, null, null, null, null, null);
        ReflectionTestUtils.setField(service, "stepDelayMs", 1500L);

        AiCodeGenerationService.AiProblemBrief simpleBrief = new AiCodeGenerationService.AiProblemBrief(
                1L, "Sum of Array", "Compute sum of integers.", "Easy", "Arrays",
                "n then array", "integer sum", "", "",
                List.of(new AiCodeGenerationService.SampleCase("3\n1 2 3", "6"))
        );
        String shortCode = "import sys\nprint(sum(map(int, sys.stdin.read().split()[1:])))\n";
        String complexCode = """
                import sys
                data = list(map(int, sys.stdin.read().split()))
                n = data[0]
                nums = sorted(data[1:1+n])
                dp = {}
                for i in range(n):
                    val = nums[i]
                    if val in dp:
                        dp[val] += 1
                    else:
                        dp[val] = 1
                ans = 0
                while n > 0:
                    n -= 1
                    if nums[n] in dp:
                        ans += dp[nums[n]]
                print(ans)
                """;

        var easy = service.buildPacingPlan("Easy", simpleBrief, shortCode, "PYTHON", true);
        var medium = service.buildPacingPlan("Medium", simpleBrief, shortCode, "PYTHON", true);
        var hard = service.buildPacingPlan("Hard", simpleBrief, shortCode, "PYTHON", true);

        assertTrue(easy.totalMs() < medium.totalMs(), "Easy should be faster than Medium");
        assertTrue(medium.totalMs() < hard.totalMs(), "Medium should be faster than Hard");
        assertTrue(easy.totalMs() >= 35_000L, "Easy should not submit unrealistically fast");

        var javaMedium = service.buildPacingPlan("Medium", simpleBrief, shortCode, "JAVA", true);
        assertTrue(javaMedium.totalMs() > medium.totalMs(), "Java should take slightly longer than Python");

        var complexMedium = service.buildPacingPlan("Medium", simpleBrief, complexCode, "PYTHON", true);
        assertTrue(complexMedium.totalMs() > medium.totalMs(), "Longer/complex code should take longer than short code");
    }
}

