package com.codeclash.service;

import com.codeclash.dto.ChangePasswordRequest;
import com.codeclash.dto.DashboardDto;
import com.codeclash.dto.UpdateProfileRequest;
import com.codeclash.entity.User;
import com.codeclash.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Transactional;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import com.codeclash.dto.RecentBattleDto;
import com.codeclash.repository.BattleParticipantRepository;
import com.codeclash.repository.BattleRepository;
import com.codeclash.repository.FriendRequestRepository;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserService {
    private final CoinService coinService;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final BattleRepository battleRepository;
    private final BattleParticipantRepository battleParticipantRepository;
    private final FriendRequestRepository friendRequestRepository;

    public void changePassword(String username, ChangePasswordRequest request) {
        User user = getUserByUsername(username);

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new RuntimeException("Current password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional
    public User updateProfile(String currentUsername, UpdateProfileRequest request) {
        User user = getUserByUsername(currentUsername);
        if (request == null) {
            throw new IllegalArgumentException("Profile update request cannot be empty");
        }

        if (request.getUsername() != null) {
            String nextUsername = request.getUsername().trim();
            if (nextUsername.length() < 3 || nextUsername.length() > 50 || !nextUsername.matches("^[a-zA-Z0-9_@.-]+$")) {
                throw new IllegalArgumentException("Username must be 3-50 characters (letters, numbers, _, @, ., -)");
            }
            if (!nextUsername.equals(user.getUsername()) && userRepository.existsByUsername(nextUsername)) {
                throw new IllegalArgumentException("Username already taken");
            }
            user.setUsername(nextUsername);
        }

        if (request.getEmail() != null) {
            String nextEmail = request.getEmail().trim();
            if (!nextEmail.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
                throw new IllegalArgumentException("Please enter a valid email address");
            }
            if (!nextEmail.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmail(nextEmail)) {
                throw new IllegalArgumentException("Email already registered");
            }
            user.setEmail(nextEmail);
        }

        if (request.getDisplayName() != null) {
            String displayName = request.getDisplayName().trim();
            if (displayName.isEmpty()) {
                throw new IllegalArgumentException("Display name cannot be empty");
            }
            if (displayName.length() > 60) {
                throw new IllegalArgumentException("Display name cannot exceed 60 characters");
            }
            user.setDisplayName(displayName);
        } else if (user.getDisplayName() == null || user.getDisplayName().isBlank()) {
            user.setDisplayName(user.getUsername());
        }

        if (request.getMobileNumber() != null) {
            String cleaned = request.getMobileNumber().trim().replaceAll("[\\s()-]", "");
            if (cleaned.isEmpty()) {
                user.setMobileNumber(null);
            } else {
                if (!cleaned.matches("^\\+?[0-9]{10,15}$")) {
                    throw new IllegalArgumentException("Please enter a valid 10 to 15 digit mobile number");
                }
                userRepository.findByMobileNumber(cleaned).ifPresent(existing -> {
                    if (!existing.getId().equals(user.getId())) {
                        throw new IllegalArgumentException("Mobile number already registered");
                    }
                });
                user.setMobileNumber(cleaned);
            }
        }

        if (request.getAvatarUrl() != null) {
            String avatar = request.getAvatarUrl().trim();
            if (avatar.isEmpty()) {
                user.setAvatarUrl(null);
            } else {
                boolean validPrefix = avatar.startsWith("data:image/png;base64,")
                        || avatar.startsWith("data:image/jpeg;base64,")
                        || avatar.startsWith("data:image/jpg;base64,")
                        || avatar.startsWith("data:image/webp;base64,")
                        || avatar.startsWith("data:image/gif;base64,");
                if (!validPrefix || avatar.length() > 750_000) {
                    throw new IllegalArgumentException("Profile picture must be PNG, JPG, WEBP, or GIF under 500KB");
                }
                user.setAvatarUrl(avatar);
            }
        }

        return userRepository.save(user);
    }

    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    public User getUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    @Transactional(readOnly = true)
    public DashboardDto getDashboard(String username) {
        User user = getUserByUsername(username);
        int solvedCount = user.getProblemsSolved() != null ? user.getProblemsSolved() : 0;
        int coins = user.getCoins() != null ? user.getCoins() : 0;

        long totalUsers = userRepository.countByRoleNot("ADMIN");
        long rank = "ADMIN".equals(user.getRole())
                ? totalUsers + 1
                : userRepository.countUsersAhead("ADMIN", coins, user.getId()) + 1;

        List<com.codeclash.entity.BattleParticipant> participations = battleParticipantRepository.findByUserIdWithBattle(user.getId());
        long totalBattles = 0;
        long wins = 0;
        long losses = 0;
        long draws = 0;

        for (com.codeclash.entity.BattleParticipant bp : participations) {
            com.codeclash.entity.Battle b = bp.getBattle();
            if (b == null || "CANCELLED".equalsIgnoreCase(b.getStatus())) {
                continue;
            }
            // Do not count AI matches as human-vs-human wins or losses
            if ("AI".equalsIgnoreCase(b.getOpponentType())) {
                continue;
            }
            totalBattles++;

            boolean isWinner = user.getId().equals(b.getWinnerId()) ||
                    (bp.getTeamId() != null && bp.getTeamId().equals(b.getWinningTeamId()));

            if (isWinner) {
                wins++;
            } else if (b.getWinnerId() == null && b.getWinningTeamId() == null &&
                    ("DRAW".equalsIgnoreCase(b.getStatus()) || "COMPLETED".equalsIgnoreCase(b.getStatus()) || "FINISHED".equalsIgnoreCase(b.getStatus()))) {
                draws++;
            } else if ("COMPLETED".equalsIgnoreCase(b.getStatus()) || "FINISHED".equalsIgnoreCase(b.getStatus()) || b.getWinnerId() != null || b.getWinningTeamId() != null) {
                losses++;
            }
        }

        long completedMatches = wins + losses + draws;
        int winRate = completedMatches > 0 ? (int) Math.round(((double) wins / completedMatches) * 100) : 0;

        int totalXp = (solvedCount * 100) + (int)(wins * 50) + (int)(draws * 20) + (int)(losses * 10);
        int level = Math.max(1, (totalXp / 250) + 1);
        int currentLevelXp = totalXp % 250;
        int nextLevelXp = 250;
        int xpProgressPercent = (int) Math.min(100, Math.round((currentLevelXp / 250.0) * 100));

        int friendsCount = 0;
        try {
            friendsCount = (int) friendRequestRepository.countByUserAndStatus(user, com.codeclash.entity.FriendRequestStatus.ACCEPTED);
        } catch (Exception ignored) {}

        List<com.codeclash.entity.BattleParticipant> recentParticipations = participations.stream()
                .filter(bp -> bp.getBattle() != null)
                .sorted((p1, p2) -> {
                    LocalDateTime d1 = p1.getBattle().getStartedAt() != null ? p1.getBattle().getStartedAt() : LocalDateTime.MIN;
                    LocalDateTime d2 = p2.getBattle().getStartedAt() != null ? p2.getBattle().getStartedAt() : LocalDateTime.MIN;
                    return d2.compareTo(d1);
                })
                .limit(5)
                .toList();

        java.util.Map<Long, List<com.codeclash.entity.BattleParticipant>> participantsByBattle = java.util.Collections.emptyMap();
        if (!recentParticipations.isEmpty()) {
            List<Long> recentBattleIds = recentParticipations.stream()
                    .map(bp -> bp.getBattle().getId())
                    .distinct()
                    .toList();
            participantsByBattle = battleParticipantRepository.findByBattleIdInWithUser(recentBattleIds).stream()
                    .collect(java.util.stream.Collectors.groupingBy(bp -> bp.getBattle().getId()));
        }

        final java.util.Map<Long, List<com.codeclash.entity.BattleParticipant>> battleParticipantsMap = participantsByBattle;
        List<RecentBattleDto> recentBattles = recentParticipations.stream()
                .map(bp -> buildRecentBattleDto(user, bp, battleParticipantsMap.getOrDefault(bp.getBattle().getId(), List.of())))
                .collect(java.util.stream.Collectors.toList());

        return DashboardDto.builder()
                .username(user.getUsername())
                .displayName(user.getDisplayName())
                .avatarUrl(user.getAvatarUrl())
                .totalCoins(coins)
                .problemsSolved(solvedCount)
                .userRank(rank)
                .totalUsers(totalUsers)
                .checkInTimer(calculateCheckInTimer(user))
                .totalBattles(totalBattles)
                .wins(wins)
                .losses(losses)
                .winRate(winRate)
                .totalXp(totalXp)
                .level(level)
                .currentLevelXp(currentLevelXp)
                .nextLevelXp(nextLevelXp)
                .xpProgressPercent(xpProgressPercent)
                .friendsCount(friendsCount)
                .recentBattles(recentBattles)
                .build();
    }

    private RecentBattleDto buildRecentBattleDto(User currentUser, com.codeclash.entity.BattleParticipant bp,
                                                 List<com.codeclash.entity.BattleParticipant> allInBattle) {
        com.codeclash.entity.Battle b = bp.getBattle();
        boolean isWinner = currentUser.getId().equals(b.getWinnerId()) ||
                (bp.getTeamId() != null && bp.getTeamId().equals(b.getWinningTeamId()));

        String result;
        if ("CANCELLED".equalsIgnoreCase(b.getStatus())) {
            result = "CANCELLED";
        } else if (isWinner) {
            result = "WON";
        } else if (b.getWinnerId() == null && b.getWinningTeamId() == null &&
                ("DRAW".equalsIgnoreCase(b.getStatus()) || "COMPLETED".equalsIgnoreCase(b.getStatus()))) {
            result = "DRAW";
        } else if ("WAITING".equalsIgnoreCase(b.getStatus()) || "ACTIVE".equalsIgnoreCase(b.getStatus())) {
            result = "IN_PROGRESS";
        } else {
            result = "LOST";
        }

        String opponentType = b.getOpponentType() != null ? b.getOpponentType() : "HUMAN";
        String opponentName = "Awaiting Match";
        if ("AI".equalsIgnoreCase(opponentType)) {
            String diff = b.getAiDifficulty() != null ? b.getAiDifficulty()
                    : (b.getProblem() != null && b.getProblem().getDifficulty() != null ? b.getProblem().getDifficulty() : "Easy");
            opponentName = "AI Opponent (" + diff + ")";
        } else {
            try {
                String opponents = allInBattle.stream()
                        .filter(p -> p.getUser() != null && !p.getUser().getId().equals(currentUser.getId()))
                        .map(p -> (p.getUser().getDisplayName() != null && !p.getUser().getDisplayName().isBlank())
                                ? p.getUser().getDisplayName()
                                : p.getUser().getUsername())
                        .collect(java.util.stream.Collectors.joining(", "));
                if (!opponents.isBlank()) {
                    opponentName = opponents;
                }
            } catch (Exception ignored) {}
        }

        int score = b.getProblem() != null && b.getProblem().getPoints() != null ? b.getProblem().getPoints() : 10;
        int xpEarned = switch (result) {
            case "WON" -> 50;
            case "DRAW" -> 20;
            case "LOST" -> 10;
            default -> 0;
        };

        LocalDateTime date = b.getStartedAt() != null ? b.getStartedAt() :
                (b.getEndedAt() != null ? b.getEndedAt() : LocalDateTime.now());

        return RecentBattleDto.builder()
                .id(b.getId())
                .mode(b.getMode() != null ? b.getMode() : "1v1")
                .problemTitle(b.getProblem() != null ? b.getProblem().getTitle() : "Duel Arena Problem")
                .opponentName(opponentName)
                .opponentType(opponentType)
                .aiDifficulty(b.getAiDifficulty())
                .result(result)
                .score(score)
                .xpEarned(xpEarned)
                .date(date)
                .build();
    }

    private String calculateCheckInTimer(User user) {
        if (user.getLastCheckIn() == null) return "READY";
        
        LocalDateTime now = LocalDateTime.now();
        Duration duration = Duration.between(user.getLastCheckIn(), now);
        
        if (duration.toHours() >= 12) return "READY";
        
        long secondsLeft = (12 * 3600) - duration.getSeconds();
        long hours = secondsLeft / 3600;
        long mins = (secondsLeft % 3600) / 60;
        long secs = secondsLeft % 60;
        
        return String.format("%02d:%02d:%02d", hours, mins, secs);
    }

    @Transactional
    public int checkIn(String username) {
        User user = getUserByUsername(username);
        LocalDateTime now = LocalDateTime.now();

        if (user.getLastCheckIn() != null) {
            Duration duration = Duration.between(user.getLastCheckIn(), now);
            if (duration.toHours() < 12) {
                long minutesLeft = 720 - duration.toMinutes();
                long hours = minutesLeft / 60;
                long mins = minutesLeft % 60;
                throw new RuntimeException("Check-in available in " + hours + "h " + mins + "m");
            }
        }

        user.setLastCheckIn(now);
        userRepository.save(user);

        coinService.awardCoins(user, 30, "Daily Check-in Reward");
        return user.getCoins() != null ? user.getCoins() : 0;
    }
}
