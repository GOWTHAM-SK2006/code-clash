package com.codeclash;

import com.codeclash.entity.AiUser;
import com.codeclash.repository.AiUserRepository;
import com.codeclash.service.AiUserSeederService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("dev")
class AiUserSeederTest {

    @Autowired
    private AiUserSeederService seederService;

    @Autowired
    private AiUserRepository aiUserRepository;

    @Test
    void seedsExactThousandUniqueProfilesIdempotently() {
        Map<String, Object> first = seederService.seedTargetDistribution();
        assertEquals(700L, ((Number) first.get("totalEasy")).longValue());
        assertEquals(200L, ((Number) first.get("totalMedium")).longValue());
        assertEquals(100L, ((Number) first.get("totalHard")).longValue());
        assertEquals(700L, ((Number) first.get("activeEasy")).longValue());
        assertEquals(200L, ((Number) first.get("activeMedium")).longValue());
        assertEquals(100L, ((Number) first.get("activeHard")).longValue());
        assertEquals(1000L, ((Number) first.get("total")).longValue());

        // Verify uniqueness, avatars, AI account type, timestamps
        List<AiUser> all = aiUserRepository.findAll();
        assertEquals(1000, all.size());
        Set<String> usernames = new HashSet<>();
        Set<String> displayNames = new HashSet<>();
        for (AiUser a : all) {
            assertTrue(usernames.add(a.getUsername().toLowerCase()), "Duplicate username: " + a.getUsername());
            assertTrue(displayNames.add(a.getDisplayName().toLowerCase()), "Duplicate display name: " + a.getDisplayName());
            assertEquals("AI", a.getAccountType());
            assertTrue(Boolean.TRUE.equals(a.getActive()));
            assertNotNull(a.getCreatedAt());
            assertNotNull(a.getAvatarUrl());
            assertTrue(a.getAvatarUrl().startsWith("data:image/png;base64,"));
        }

        // Second run must be strictly idempotent (0 inserted, still 1,000 total)
        Map<String, Object> second = seederService.seedTargetDistribution();
        assertEquals(0L, ((Number) second.get("addedTotal")).longValue());
        assertEquals(1000L, ((Number) second.get("total")).longValue());
    }
}

