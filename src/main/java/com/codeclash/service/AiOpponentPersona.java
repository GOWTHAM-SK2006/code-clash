package com.codeclash.service;

import com.codeclash.entity.Battle;
import com.codeclash.entity.BattleParticipant;

import java.util.List;
import java.util.Locale;

/**
 * Provides ordinary competitor display names for internal AI participants
 * without creating fake user records in the users table.
 * Internal opponentType/participantType remain "AI" for security, analytics, and leaderboard exclusion.
 */
public final class AiOpponentPersona {

    private static final String[] PERSONA_HANDLES = {
            "arjun_dev",
            "priya_codes",
            "karthik_py",
            "meera_algo",
            "rohan_k",
            "divya_s",
            "vikram_dev",
            "ananya_r",
            "siddharth_m",
            "nisha_c",
            "harish_j",
            "sneha_codes",
            "aditya_v",
            "kaviya_p",
            "rahul_n",
            "tanvi_g",
            "deepak_s",
            "pooja_k",
            "varun_t",
            "ishita_m",
            "kiran_dev",
            "nandini_r",
            "akash_b",
            "shreya_m"
    };

    private AiOpponentPersona() {
    }

    public static String pickName(long seed, String avoidUsername) {
        int idx = Math.floorMod(Long.hashCode(seed), PERSONA_HANDLES.length);
        String candidate = PERSONA_HANDLES[idx];
        if (avoidUsername != null && candidate.equalsIgnoreCase(avoidUsername.trim())) {
            candidate = PERSONA_HANDLES[(idx + 1) % PERSONA_HANDLES.length];
        }
        return candidate;
    }

    public static String pickNameForRequest(String requestId, Long avoidUserId, String avoidUsername) {
        long seed = 31L;
        if (requestId != null && !requestId.isBlank()) {
            seed = seed * 31L + requestId.hashCode();
        }
        if (avoidUserId != null) {
            seed = seed * 31L + avoidUserId;
        }
        return pickName(seed, avoidUsername);
    }

    public static boolean isPlaceholderOrAiLabel(String name) {
        if (name == null || name.isBlank()) {
            return true;
        }
        String lower = name.trim().toLowerCase(Locale.ROOT);
        return lower.equals("ai")
                || lower.equals("bot")
                || lower.contains("ai opponent")
                || lower.contains("artificial intelligence")
                || lower.startsWith("ai ")
                || lower.endsWith(" ai");
    }

    public static String resolveDisplayName(Battle battle, List<BattleParticipant> participants) {
        Long battleId = battle != null ? battle.getId() : null;
        if (participants != null) {
            for (BattleParticipant p : participants) {
                if (p != null && p.isAi()) {
                    if (!isPlaceholderOrAiLabel(p.getAiName())) {
                        return p.getAiName().trim();
                    }
                    break;
                }
            }
        }
        long seed = battleId != null ? battleId * 2654435761L : 17L;
        String avoid = null;
        if (participants != null) {
            for (BattleParticipant p : participants) {
                if (p != null && !p.isAi() && p.getUser() != null) {
                    avoid = p.getUser().getUsername();
                    break;
                }
            }
        }
        return pickName(seed, avoid);
    }

    public static String resolveAvatarUrl(List<BattleParticipant> participants) {
        if (participants != null) {
            for (BattleParticipant p : participants) {
                if (p != null && p.isAi() && p.getAiAvatarUrl() != null && !p.getAiAvatarUrl().isBlank()) {
                    return p.getAiAvatarUrl().trim();
                }
            }
        }
        return null;
    }
}

