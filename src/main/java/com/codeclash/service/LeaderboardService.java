package com.codeclash.service;

import com.codeclash.dto.LeaderboardDto;
import com.codeclash.entity.User;
import com.codeclash.repository.BattleParticipantRepository;
import com.codeclash.repository.BattleRepository;
import com.codeclash.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class LeaderboardService {

    private final UserRepository userRepository;
    private final BattleRepository battleRepository;
    private final BattleParticipantRepository participantRepository;

    public List<LeaderboardDto> getLeaderboard() {
        List<User> users = userRepository.findAllByRoleNot("ADMIN");

        Map<Long, Long> winsByUser = new HashMap<>();
        for (Object[] row : battleRepository.countWinsGroupedByWinner()) {
            if (row[0] != null && row[1] != null) {
                winsByUser.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
            }
        }

        Map<Long, Long> attendedByUser = new HashMap<>();
        for (Object[] row : participantRepository.countBattlesGroupedByUser()) {
            if (row[0] != null && row[1] != null) {
                attendedByUser.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
            }
        }

        List<LeaderboardDto> leaderboard = new ArrayList<>(users.size());

        for (User user : users) {
            leaderboard.add(LeaderboardDto.builder()
                    .username(user.getUsername())
                    .displayName(user.getDisplayName())
                    .avatarUrl(user.getAvatarUrl())
                    .totalCoins(user.getCoins())
                    .problemsSolved(user.getProblemsSolved())
                    .battleWins(winsByUser.getOrDefault(user.getId(), 0L))
                    .battlesAttended(attendedByUser.getOrDefault(user.getId(), 0L))
                    .section(user.getSection())
                    .department(getDepartment(user.getUsername()))
                    .build());
        }
        return leaderboard;
    }

    private String getDepartment(String username) {
        if (username == null) return null;
        String lower = username.toLowerCase();
        if (lower.startsWith("sec") && lower.length() >= 7) {
            String deptCode = lower.substring(5, 7).toUpperCase();
            return switch (deptCode) {
                case "AM" -> "CSE (AIML)";
                case "CS" -> "CSE";
                case "AD" -> "AI & DS";
                case "IT" -> "IT";
                case "EC" -> "ECE";
                case "EE" -> "EEE";
                case "ME" -> "MECH";
                case "CE" -> "CIVIL";
                case "CB" -> "CSBS";
                default -> deptCode;
            };
        }
        return null;
    }
}
