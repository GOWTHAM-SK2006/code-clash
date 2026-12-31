package com.codeclash.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.List;

/**
 * Ensures PostgreSQL tables created before AI-fallback matchmaking (commit 1b53501)
 * receive all required columns, defaults, and nullability updates automatically.
 * Runs idempotently on PostgreSQL startup without failing on already-migrated schemas.
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@RequiredArgsConstructor
public class BattleSchemaMigration implements ApplicationRunner {

    private final DataSource dataSource;
    private final JdbcTemplate jdbcTemplate;

    private static final List<String> POSTGRES_STATEMENTS = List.of(
            "ALTER TABLE battle_participants ADD COLUMN IF NOT EXISTS participant_type VARCHAR(16) DEFAULT 'HUMAN'",
            "UPDATE battle_participants SET participant_type = 'HUMAN' WHERE participant_type IS NULL",
            "ALTER TABLE battle_participants ALTER COLUMN participant_type SET DEFAULT 'HUMAN'",
            "ALTER TABLE battle_participants ALTER COLUMN participant_type SET NOT NULL",
            "ALTER TABLE battle_participants ADD COLUMN IF NOT EXISTS ai_name VARCHAR(60)",
            "ALTER TABLE battle_participants ADD COLUMN IF NOT EXISTS ai_difficulty VARCHAR(20)",
            "ALTER TABLE battle_participants ADD COLUMN IF NOT EXISTS ai_user_id BIGINT",
            "ALTER TABLE battle_participants ADD COLUMN IF NOT EXISTS ai_avatar_url TEXT",
            "ALTER TABLE battle_participants ALTER COLUMN user_id DROP NOT NULL",

            "CREATE TABLE IF NOT EXISTS ai_users ("
                    + "id BIGSERIAL PRIMARY KEY, "
                    + "display_name VARCHAR(60) NOT NULL, "
                    + "username VARCHAR(50) NOT NULL UNIQUE, "
                    + "avatar_url TEXT, "
                    + "description TEXT, "
                    + "difficulty VARCHAR(20) NOT NULL DEFAULT 'Easy', "
                    + "active BOOLEAN NOT NULL DEFAULT TRUE, "
                    + "account_type VARCHAR(16) NOT NULL DEFAULT 'AI', "
                    + "created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, "
                    + "updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP"
                    + ")",

            "ALTER TABLE battles ADD COLUMN IF NOT EXISTS opponent_type VARCHAR(16) DEFAULT 'HUMAN'",
            "UPDATE battles SET opponent_type = 'HUMAN' WHERE opponent_type IS NULL",
            "ALTER TABLE battles ALTER COLUMN opponent_type SET DEFAULT 'HUMAN'",
            "ALTER TABLE battles ALTER COLUMN opponent_type SET NOT NULL",
            "ALTER TABLE battles ADD COLUMN IF NOT EXISTS ai_difficulty VARCHAR(20)",
            "ALTER TABLE battles ADD COLUMN IF NOT EXISTS ai_status VARCHAR(40)",
            "ALTER TABLE battles ADD COLUMN IF NOT EXISTS matchmaking_request_id VARCHAR(64)",
            "CREATE UNIQUE INDEX IF NOT EXISTS uk_battles_matchmaking_request_id "
                    + "ON battles (matchmaking_request_id) WHERE matchmaking_request_id IS NOT NULL"
    );

    @Override
    public void run(ApplicationArguments args) {
        String product = detectDatabaseProduct();
        if (product == null || !product.toLowerCase().contains("postgresql")) {
            return;
        }

        log.info("Running idempotent PostgreSQL battle schema migration...");
        for (String sql : POSTGRES_STATEMENTS) {
            try {
                jdbcTemplate.execute(sql);
            } catch (Exception ex) {
                log.warn("Battle schema statement skipped ({}): {}", sql, ex.getMessage());
            }
        }
        log.info("PostgreSQL battle schema migration completed.");
    }

    private String detectDatabaseProduct() {
        try (Connection conn = dataSource.getConnection()) {
            return conn.getMetaData().getDatabaseProductName();
        } catch (Exception ex) {
            log.warn("Could not detect database product for schema migration: {}", ex.getMessage());
            return null;
        }
    }
}

