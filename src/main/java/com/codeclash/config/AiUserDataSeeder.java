package com.codeclash.config;

import com.codeclash.service.AiUserSeederService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Runs idempotently on startup after BattleSchemaMigration to ensure the
 * 1,000-profile AI pool (700 Easy, 200 Medium, 100 Hard) exists in PostgreSQL.
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
@RequiredArgsConstructor
public class AiUserDataSeeder implements ApplicationRunner {

    private final AiUserSeederService aiUserSeederService;

    @Value("${app.ai.seed-enabled:true}")
    private boolean seedEnabled;

    @Override
    public void run(ApplicationArguments args) {
        if (!seedEnabled) {
            return;
        }
        try {
            var res = aiUserSeederService.seedTargetDistribution();
            log.info("AI user pool verified: total={} (Easy={}, Medium={}, Hard={}, added={})",
                    res.get("total"), res.get("totalEasy"), res.get("totalMedium"),
                    res.get("totalHard"), res.get("addedTotal"));
        } catch (Exception ex) {
            log.warn("AI user seeding skipped due to error: {}", ex.getMessage());
        }
    }
}

