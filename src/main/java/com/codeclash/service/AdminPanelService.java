package com.codeclash.service;

import com.codeclash.entity.*;
import com.codeclash.repository.*;
import com.codeclash.security.JwtUtil;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import jakarta.annotation.PostConstruct;

import com.codeclash.util.StringUtil;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminPanelService {

    private final UserRepository userRepository;
    private final AiUserRepository aiUserRepository;
    private final ProblemRepository problemRepository;
    private final SubmissionRepository submissionRepository;
    private final BattleRepository battleRepository;
    private final BattleParticipantRepository battleParticipantRepository;
    private final BattleQueueRepository battleQueueRepository;
    private final CoinTransactionRepository coinTransactionRepository;
    private final EventBidRepository eventBidRepository;
    private final EventRepository eventRepository;
    private final FriendRequestRepository friendRequestRepository;
    private final NotificationService notificationService;
    private final NotificationRepository notificationRepository;
    private final AppSettingRepository appSettingRepository;
    private final Environment environment;
    private final JwtUtil jwtUtil;
    private final LearningService learningService;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.username:admin}")
    private String adminUsername;

    @Value("${app.admin.password:admin123}")
    private String adminPassword;

    @Value("${app.admin.dashboard-url:/admin-dashboard.html}")
    private String adminDashboardUrl;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private final Map<String, Object> settings = new ConcurrentHashMap<>(new HashMap<>(Map.of(
            "platform", new HashMap<>(Map.of("allowRegistrations", true, "maintenanceMode", false)),
            "battle",
            new HashMap<>(
                    Map.of("maxDuration", 30, "allowFullscreen", true, "autoSubmit", true, "disqualifyOnExit", true,
                            "easyEnabled", true, "mediumEnabled", true, "hardEnabled", true)),
            "bidding", new HashMap<>(Map.of("entryFee", 100, "increment", 50, "duration", 10, "maxParticipants", 10)),
            "contest", new HashMap<>(Map.of("duration", 45, "delayAfterBidding", 2, "allowLateEntry", false)),
            "reward", new HashMap<>(Map.of("winCoins", 50, "dailyCoins", 10, "refundPolicy", true)),
            "safety", new HashMap<>(Map.of("antiCheat", true, "disableCopyPaste", true, "tabSwitchWarning", true)),
            "pages", new HashMap<>(Map.of(
                    "dashboard", true,
                    "learn", true,
                    "problems", true,
                    "battle", true,
                    "events", true,
                    "leaderboard", true,
                    "friends", true)))));

    @PostConstruct
    public void init() {
        initAdminAccount();
        initSettings();
    }

    public void initAdminAccount() {
        if (!userRepository.existsByUsername(adminUsername)) {
            User admin = User.builder()
                    .username(adminUsername)
                    .password(passwordEncoder.encode(adminPassword))
                    .email("admin@codeclash.com")
                    .displayName("Administrator")
                    .role("ADMIN")
                    .coins(0)
                    .problemsSolved(0)
                    .createdAt(LocalDateTime.now())
                    .build();
            userRepository.save(admin);
        }
    }

    private void initSettings() {
        List<AppSetting> dbSettings = appSettingRepository.findAll();
        if (dbSettings.isEmpty()) {
            // Save defaults to DB
            settings.forEach((key, value) -> {
                try {
                    String json = objectMapper.writeValueAsString(value);
                    appSettingRepository.save(new AppSetting(key, json));
                } catch (Exception e) {
                    System.err.println("Error saving default setting " + key + ": " + e.getMessage());
                }
            });
        } else {
            // Load from DB
            dbSettings.forEach(s -> {
                try {
                    Map<String, Object> section = objectMapper.readValue(s.getSettingValue(), 
                        new TypeReference<Map<String, Object>>() {});
                    settings.put(s.getSettingKey(), section);
                } catch (Exception e) {
                    // If not a map (e.g. simple string), put directly
                    try {
                        Object val = objectMapper.readValue(s.getSettingValue(), Object.class);
                        settings.put(s.getSettingKey(), val);
                    } catch (Exception e2) {
                        settings.put(s.getSettingKey(), s.getSettingValue());
                    }
                }
            });
        }
    }

    public Map<String, Object> adminLogin(String username, String password) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid admin credentials"));

        if (!"ADMIN".equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Access denied");
        }

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid admin credentials");
        }

        String token = jwtUtil.generateToken(username);

        return Map.of(
                "ok", true,
                "token", token,
                "redirect", adminDashboardUrl);
    }

    public void verifyAdminSession(String token) {
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing admin session");
        }

        if (!jwtUtil.validateToken(token)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Admin session expired");
        }

        String username = jwtUtil.extractUsername(token);
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid admin session"));

        if (!"ADMIN".equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid admin session");
        }
    }

    public Map<String, Object> getUserDetails(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        long totalBattles = battleParticipantRepository.countHumanBattlesByUserId(userId);
        long totalWins = battleRepository.countHumanWinsByWinnerId(userId);
        long solvedProblems = user.getProblemsSolved() != null ? user.getProblemsSolved() : 0;

        List<Map<String, Object>> recentSubmissions = submissionRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream().limit(5).map(this::mapSubmission).collect(Collectors.toList());

        // Get recent battles
        List<Map<String, Object>> recentBattles = battleParticipantRepository.findByUserId(userId).stream()
                .map(BattleParticipant::getBattle)
                .filter(java.util.Objects::nonNull)
                .sorted(Comparator.comparing(Battle::getStartedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(5)
                .map(b -> {
                    Map<String, Object> row = new HashMap<>();
                    boolean isWinner = userId.equals(b.getWinnerId());
                    String resultStat = "LOST";
                    if (b.getWinnerId() == null && b.getWinningTeamId() == null)
                        resultStat = "DRAW";
                    else if (isWinner)
                        resultStat = "WON";

                    if ("CANCELLED".equals(b.getStatus()))
                        resultStat = "CANCELLED";

                    row.put("id", b.getId());
                    row.put("problem", b.getProblem() != null ? b.getProblem().getTitle() : "Unknown");
                    row.put("status", b.getStatus());
                    row.put("result", resultStat);
                    row.put("date", b.getStartedAt() != null ? b.getStartedAt().toString() : "");
                    return row;
                }).collect(Collectors.toList());

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalBattles", totalBattles);
        stats.put("totalWins", totalWins);
        stats.put("totalSolved", solvedProblems);
        stats.put("winRate", totalBattles > 0 ? Math.round((double) totalWins / totalBattles * 100) + "%" : "0%");

        Map<String, Object> details = new HashMap<>();
        details.put("user", Map.of(
                "id", user.getId(),
                "username", user.getUsername(),
                "email", user.getEmail(),
                "displayName", safeName(user),
                "role", user.getRole(),
                "coins", user.getCoins() != null ? user.getCoins() : 0,
                "section", user.getSection() != null ? user.getSection() : "-",
                "createdAt", user.getCreatedAt() != null ? user.getCreatedAt().toString() : ""));
        details.put("stats", stats);
        details.put("recentSubmissions", recentSubmissions);
        details.put("recentBattles", recentBattles);

        return details;
    }
    
    @Transactional
    public void deleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        // Cascading deletion of all user data
        submissionRepository.deleteByUserId(userId);
        battleParticipantRepository.deleteByUserId(userId);
        notificationRepository.deleteByUser_Id(userId);
        
        // Friend Requests: user can be requester or receiver
        friendRequestRepository.deleteByRequesterIdOrReceiverId(userId, userId);
        
        // References in battles: set winnerId to null if this user was the winner
        battleRepository.clearWinnerId(userId);

        // Finally, delete the user record
        userRepository.delete(user);
    }

    public Map<String, Object> changeAdminPassword(String token, String currentPassword, String newPassword) {
        verifyAdminSession(token);
        String username = jwtUtil.extractUsername(token);
        User admin = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin not found"));

        if (!passwordEncoder.matches(currentPassword, admin.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password incorrect");
        }

        admin.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(admin);

        return Map.of("ok", true, "message", "Password changed successfully");
    }

    @Transactional
    public Map<String, Object> resetUserPassword(String token, Long userId, String adminPassword) {
        verifyAdminSession(token);

        // Verify admin password
        User admin = userRepository.findByUsername(adminUsername)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin user not found"));

        if (!passwordEncoder.matches(adminPassword, admin.getPassword())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Incorrect admin password");
        }

        // Find target user
        User targetUser = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Target user not found"));

        if (targetUser.getUsername().equals(adminUsername)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use the change-password endpoint for admin accounts");
        }

        // Generate and set new password
        String newPassword = generateRandomPassword(12);
        targetUser.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(targetUser);

        return Map.of(
            "ok", true, 
            "message", "User password reset successfully", 
            "newPassword", newPassword
        );
    }

    private String generateRandomPassword(int length) {
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
        java.security.SecureRandom random = new java.security.SecureRandom();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < length; i++) {
            sb.append(chars.charAt(random.nextInt(chars.length())));
        }
        return sb.toString();
    }

    public Map<String, Object> getOverview() {
        return getOverview(7);
    }

    public Map<String, Object> getOverview(Integer requestedDays) {
        int days = requestedDays == null ? 7 : Math.max(1, Math.min(90, requestedDays));
        LocalDate today = LocalDate.now();
        LocalDate rangeStart = today.minusDays(days - 1L);
        LocalDate prevEnd = rangeStart.minusDays(1L);
        LocalDate prevStart = prevEnd.minusDays(days - 1L);

        List<User> users = userRepository.findAll();
        List<Problem> problems = problemRepository.findAll();
        List<Submission> submissions = submissionRepository.findAll();
        List<Battle> battles = battleRepository.findAll();
        List<Event> events = eventRepository.findAll();

        long activeBattles = battles.stream()
                .filter(b -> !"FINISHED".equalsIgnoreCase(b.getStatus())
                        && !"CANCELLED".equalsIgnoreCase(b.getStatus()))
                .count();

        // Period counts for real trend comparisons (trendPct is null when previous period has 0 records)
        long newUsersInRange = users.stream()
                .filter(u -> isDateInRange(u.getCreatedAt(), rangeStart, today))
                .count();
        long prevUsers = users.stream()
                .filter(u -> isDateInRange(u.getCreatedAt(), prevStart, prevEnd))
                .count();

        long battlesInRange = battles.stream()
                .filter(b -> isDateInRange(b.getStartedAt(), rangeStart, today))
                .count();
        long prevBattles = battles.stream()
                .filter(b -> isDateInRange(b.getStartedAt(), prevStart, prevEnd))
                .count();

        long submissionsInRange = submissions.stream()
                .filter(s -> isDateInRange(s.getCreatedAt(), rangeStart, today))
                .count();
        long prevSubmissions = submissions.stream()
                .filter(s -> isDateInRange(s.getCreatedAt(), prevStart, prevEnd))
                .count();

        // Build multi-series daily analytics strictly from real database timestamps
        Map<LocalDate, Long> usersByDay = users.stream()
                .filter(u -> u.getCreatedAt() != null)
                .collect(Collectors.groupingBy(u -> u.getCreatedAt().toLocalDate(), Collectors.counting()));
        Map<LocalDate, Long> battlesByDay = battles.stream()
                .filter(b -> b.getStartedAt() != null)
                .collect(Collectors.groupingBy(b -> b.getStartedAt().toLocalDate(), Collectors.counting()));
        Map<LocalDate, Long> submissionsByDay = submissions.stream()
                .filter(s -> s.getCreatedAt() != null)
                .collect(Collectors.groupingBy(s -> s.getCreatedAt().toLocalDate(), Collectors.counting()));

        Map<LocalDate, Long> xpByDay = new HashMap<>();
        for (Submission s : submissions) {
            if (s.getCreatedAt() == null) continue;
            if ("ACCEPTED".equalsIgnoreCase(s.getStatus()) || "PASSED".equalsIgnoreCase(s.getStatus())) {
                xpByDay.merge(s.getCreatedAt().toLocalDate(), 100L, Long::sum);
            }
        }
        for (Battle b : battles) {
            if (!"FINISHED".equalsIgnoreCase(b.getStatus()) && !"COMPLETED".equalsIgnoreCase(b.getStatus())) continue;
            if ("AI".equalsIgnoreCase(b.getOpponentType())) continue;
            LocalDate day = (b.getEndedAt() != null ? b.getEndedAt() : b.getStartedAt()) != null
                    ? (b.getEndedAt() != null ? b.getEndedAt() : b.getStartedAt()).toLocalDate()
                    : null;
            if (day == null) continue;
            long xp = (b.getWinnerId() == null && b.getWinningTeamId() == null) ? 40L : 60L;
            xpByDay.merge(day, xp, Long::sum);
        }

        java.time.format.DateTimeFormatter labelFmt = java.time.format.DateTimeFormatter.ofPattern("MMM d");
        List<Map<String, Object>> userSeries = new ArrayList<>();
        List<Map<String, Object>> battleSeries = new ArrayList<>();
        List<Map<String, Object>> submissionSeries = new ArrayList<>();
        List<Map<String, Object>> xpSeries = new ArrayList<>();

        for (int i = 0; i < days; i++) {
            LocalDate day = rangeStart.plusDays(i);
            String iso = day.toString();
            String label = day.format(labelFmt);
            userSeries.add(Map.of("day", iso, "label", label, "count", usersByDay.getOrDefault(day, 0L)));
            battleSeries.add(Map.of("day", iso, "label", label, "count", battlesByDay.getOrDefault(day, 0L)));
            submissionSeries.add(Map.of("day", iso, "label", label, "count", submissionsByDay.getOrDefault(day, 0L)));
            xpSeries.add(Map.of("day", iso, "label", label, "count", xpByDay.getOrDefault(day, 0L)));
        }

        // Users by Role breakdown (real DB counts + exact percentages)
        long adminCount = 0;
        long moderatorCount = 0;
        long bannedCount = 0;
        long studentCount = 0;
        for (User u : users) {
            String role = u.getRole() == null ? "USER" : u.getRole().trim().toUpperCase();
            if ("ADMIN".equals(role)) adminCount++;
            else if ("MODERATOR".equals(role) || "MOD".equals(role)) moderatorCount++;
            else if ("BANNED".equals(role)) bannedCount++;
            else studentCount++;
        }
        int totalUsersCount = users.size();
        List<Map<String, Object>> usersByRole = new ArrayList<>();
        usersByRole.add(roleSlice("Students / Users", "students", studentCount, totalUsersCount, "#7c3aed"));
        usersByRole.add(roleSlice("Admins", "admins", adminCount, totalUsersCount, "#ff7900"));
        usersByRole.add(roleSlice("Moderators", "moderators", moderatorCount, totalUsersCount, "#2563eb"));
        if (bannedCount > 0) {
            usersByRole.add(roleSlice("Banned", "banned", bannedCount, totalUsersCount, "#ef4444"));
        }

        // Problem difficulty breakdown for Reports & Analytics
        Map<String, Long> problemsByDifficulty = new LinkedHashMap<>();
        problemsByDifficulty.put("Easy", 0L);
        problemsByDifficulty.put("Medium", 0L);
        problemsByDifficulty.put("Hard", 0L);
        for (Problem p : problems) {
            String d = p.getDifficulty() == null ? "Easy" : p.getDifficulty().trim();
            if ("easy".equalsIgnoreCase(d)) problemsByDifficulty.merge("Easy", 1L, Long::sum);
            else if ("medium".equalsIgnoreCase(d)) problemsByDifficulty.merge("Medium", 1L, Long::sum);
            else if ("hard".equalsIgnoreCase(d)) problemsByDifficulty.merge("Hard", 1L, Long::sum);
            else problemsByDifficulty.merge(d, 1L, Long::sum);
        }

        // Submission status breakdown for Reports & Analytics
        Map<String, Long> submissionsByStatus = submissions.stream()
                .collect(Collectors.groupingBy(
                        s -> s.getStatus() == null || s.getStatus().isBlank() ? "UNKNOWN" : s.getStatus().toUpperCase(),
                        Collectors.counting()));

        List<Map<String, Object>> liveBattlesPreview = getLiveBattles();
        List<Map<String, Object>> recentActivities = buildRecentActivities(users, battles, events, submissions, 8);
        List<Map<String, Object>> activeUsers = buildActiveUsers(submissions, 12);

        Map<String, Object> statsMap = new LinkedHashMap<>();
        statsMap.put("totalUsers", totalUsersCount);
        statsMap.put("totalProblems", problems.size());
        statsMap.put("totalSubmissions", submissions.size());
        statsMap.put("totalBattlesPlayed", battles.size());
        statsMap.put("activeBattles", activeBattles);
        statsMap.put("newUsersInRange", newUsersInRange);
        statsMap.put("battlesInRange", battlesInRange);
        statsMap.put("submissionsInRange", submissionsInRange);
        statsMap.put("usersTrendPct", computeTrendPct(newUsersInRange, prevUsers));
        statsMap.put("battlesTrendPct", computeTrendPct(battlesInRange, prevBattles));
        statsMap.put("submissionsTrendPct", computeTrendPct(submissionsInRange, prevSubmissions));
        statsMap.put("totalEvents", events.size());

        Map<String, Object> rangeMap = new LinkedHashMap<>();
        rangeMap.put("days", days);
        rangeMap.put("startDate", rangeStart.toString());
        rangeMap.put("endDate", today.toString());
        rangeMap.put("label", rangeStart.format(java.time.format.DateTimeFormatter.ofPattern("MMM d, yyyy"))
                + " – " + today.format(java.time.format.DateTimeFormatter.ofPattern("MMM d, yyyy")));

        Map<String, Object> chartsMap = new LinkedHashMap<>();
        chartsMap.put("dailySubmissions", submissionSeries);
        chartsMap.put("dailyUsers", userSeries);
        chartsMap.put("dailyBattles", battleSeries);
        chartsMap.put("dailyXpEarned", xpSeries);
        chartsMap.put("activeUsers", activeUsers);
        chartsMap.put("problemsByDifficulty", problemsByDifficulty);
        chartsMap.put("submissionsByStatus", submissionsByStatus);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("stats", statsMap);
        out.put("range", rangeMap);
        out.put("charts", chartsMap);
        out.put("usersByRole", usersByRole);
        out.put("recentActivities", recentActivities);
        out.put("liveBattles", liveBattlesPreview.stream().limit(6).collect(Collectors.toList()));
        out.put("liveBattleCount", liveBattlesPreview.size());
        return out;
    }

    public List<Map<String, Object>> getRecentActivities(int limit) {
        int safeLimit = Math.max(1, Math.min(100, limit));
        return buildRecentActivities(
                userRepository.findAll(),
                battleRepository.findAll(),
                eventRepository.findAll(),
                submissionRepository.findAll(),
                safeLimit
        );
    }

    public Map<String, Object> getLiveBattleDetails(Long battleId) {
        Battle battle = battleRepository.findById(battleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Battle not found"));
        List<BattleParticipant> participants = battleParticipantRepository.findByBattleId(battleId);
        List<Map<String, Object>> participantRows = new ArrayList<>();
        for (BattleParticipant p : participants) {
            Map<String, Object> pRow = new LinkedHashMap<>();
            pRow.put("teamId", p.getTeamId() != null ? p.getTeamId() : 0);
            pRow.put("name", safeParticipantName(p));
            pRow.put("userId", p.getUser() != null ? p.getUser().getId() : 0);
            pRow.put("participantType", p.getParticipantType() != null ? p.getParticipantType() : "HUMAN");
            pRow.put("submitted", p.getSubmittedAt() != null);
            pRow.put("submittedAt", p.getSubmittedAt() != null ? p.getSubmittedAt().toString() : null);
            pRow.put("isCorrect", Boolean.TRUE.equals(p.getIsCorrect()));
            participantRows.add(pRow);
        }

        long elapsed = battle.getStartedAt() != null
                ? Math.max(0, ChronoUnit.SECONDS.between(battle.getStartedAt(), LocalDateTime.now()))
                : 0;

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("id", battle.getId());
        res.put("mode", battle.getMode() != null ? battle.getMode() : "1v1");
        res.put("status", battle.getStatus());
        res.put("opponentType", battle.getOpponentType() != null ? battle.getOpponentType() : "HUMAN");
        res.put("aiStatus", battle.getAiStatus());
        res.put("problemName", battle.getProblem() != null ? battle.getProblem().getTitle() : "Problem");
        res.put("difficulty", battle.getProblem() != null && battle.getProblem().getDifficulty() != null
                ? battle.getProblem().getDifficulty() : "Easy");
        res.put("startedAt", battle.getStartedAt() != null ? battle.getStartedAt().toString() : null);
        res.put("timeLimitSeconds", battle.getTimeLimitSeconds());
        res.put("elapsedSec", elapsed);
        res.put("participants", participantRows);
        return res;
    }

    private boolean isDateInRange(LocalDateTime dt, LocalDate start, LocalDate end) {
        if (dt == null) return false;
        LocalDate d = dt.toLocalDate();
        return !d.isBefore(start) && !d.isAfter(end);
    }

    private Double computeTrendPct(long current, long previous) {
        if (previous <= 0) return null;
        double pct = ((current - previous) * 100.0) / previous;
        return Math.round(pct * 10.0) / 10.0;
    }

    private Map<String, Object> roleSlice(String label, String key, long count, int total, String color) {
        double pct = total > 0 ? Math.round((count * 1000.0) / total) / 10.0 : 0.0;
        Map<String, Object> slice = new LinkedHashMap<>();
        slice.put("key", key);
        slice.put("label", label);
        slice.put("count", count);
        slice.put("percentage", pct);
        slice.put("color", color);
        return slice;
    }

    private List<Map<String, Object>> buildRecentActivities(
            List<User> users,
            List<Battle> battles,
            List<Event> events,
            List<Submission> submissions,
            int limit
    ) {
        List<Map<String, Object>> items = new ArrayList<>();

        for (User u : users) {
            if (u.getCreatedAt() == null) continue;
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", "user-" + u.getId());
            item.put("type", "user");
            item.put("title", "New user registered");
            item.put("description", StringUtil.safe(u.getUsername()) + " joined the platform.");
            item.put("timestamp", u.getCreatedAt().toString());
            item.put("targetSection", "users");
            items.add(item);
        }

        // Batch load participants for recent battles to avoid N+1 queries
        List<Battle> latestBattles = battles.stream()
                .filter(b -> b.getStartedAt() != null)
                .sorted(Comparator.comparing(Battle::getStartedAt).reversed())
                .limit(Math.max(10, limit))
                .collect(Collectors.toList());
        Map<Long, List<BattleParticipant>> partsByBattle = latestBattles.isEmpty()
                ? Map.of()
                : battleParticipantRepository.findByBattleIdInWithUser(
                        latestBattles.stream().map(Battle::getId).collect(Collectors.toList()))
                        .stream().collect(Collectors.groupingBy(bp -> bp.getBattle().getId()));

        for (Battle b : latestBattles) {
            List<BattleParticipant> parts = partsByBattle.getOrDefault(b.getId(), List.of());
            String p1 = parts.size() > 0 ? safeParticipantName(parts.get(0)) : "Player 1";
            String p2 = parts.size() > 1 ? safeParticipantName(parts.get(1)) : "Player 2";
            String diff = b.getProblem() != null && b.getProblem().getDifficulty() != null
                    ? b.getProblem().getDifficulty() : "Easy";
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", "battle-" + b.getId());
            item.put("type", "battle");
            item.put("title", "FINISHED".equalsIgnoreCase(b.getStatus()) ? "Battle completed" : "Battle started");
            item.put("description", p1 + " vs " + p2 + " (" + diff + ")");
            item.put("timestamp", b.getStartedAt().toString());
            item.put("targetSection", "FINISHED".equalsIgnoreCase(b.getStatus()) ? "match-history" : "live-battles");
            items.add(item);
        }

        for (Event ev : events) {
            if (ev.getCreatedAt() == null) continue;
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", "event-" + ev.getId());
            item.put("type", "event");
            item.put("title", "Contest created");
            item.put("description", "\"" + StringUtil.safe(ev.getTitle()) + "\" scheduled.");
            item.put("timestamp", ev.getCreatedAt().toString());
            item.put("targetSection", "events");
            items.add(item);
        }

        submissions.stream()
                .filter(s -> s.getCreatedAt() != null
                        && !"ACCEPTED".equalsIgnoreCase(s.getStatus())
                        && !"PASSED".equalsIgnoreCase(s.getStatus()))
                .sorted(Comparator.comparing(Submission::getCreatedAt).reversed())
                .limit(Math.max(6, limit / 2))
                .forEach(s -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", "sub-" + s.getId());
                    item.put("type", "alert");
                    item.put("title", "Submission flagged");
                    String who = s.getUser() != null ? safeName(s.getUser()) : "Coder";
                    String prob = s.getProblem() != null ? StringUtil.safe(s.getProblem().getTitle()) : "Problem";
                    item.put("description", who + " · " + StringUtil.safe(s.getStatus()) + " on " + prob);
                    item.put("timestamp", s.getCreatedAt().toString());
                    item.put("targetSection", "reports");
                    items.add(item);
                });

        return items.stream()
                .sorted(Comparator.comparing((Map<String, Object> m) -> String.valueOf(m.get("timestamp"))).reversed())
                .limit(limit)
                .collect(Collectors.toList());
    }

    public List<Map<String, Object>> getLiveBattles() {
        List<Battle> battles = battleRepository.findAll().stream()
                .filter(b -> !"FINISHED".equalsIgnoreCase(b.getStatus())
                        && !"CANCELLED".equalsIgnoreCase(b.getStatus()))
                .sorted(Comparator.comparing(Battle::getStartedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .collect(Collectors.toList());

        List<Map<String, Object>> rows = new ArrayList<>();
        for (Battle battle : battles) {
            List<BattleParticipant> participants = battleParticipantRepository.findByBattleId(battle.getId());
            BattleParticipant p1 = participants.size() > 0 ? participants.get(0) : null;
            BattleParticipant p2 = participants.size() > 1 ? participants.get(1) : null;

            String status = "Coding";
            boolean anySubmitted = participants.stream().anyMatch(p -> p.getSubmittedAt() != null);
            if ("FINISHED".equalsIgnoreCase(battle.getStatus()))
                status = "Finished";
            else if (anySubmitted)
                status = "Submitted";

            long elapsed = 0;
            if (battle.getStartedAt() != null) {
                elapsed = ChronoUnit.SECONDS.between(battle.getStartedAt(), LocalDateTime.now());
            }

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", battle.getId());
            row.put("mode", battle.getMode() != null ? battle.getMode() : "1v1");
            row.put("player1", p1 != null ? safeParticipantName(p1) : "Player 1");
            row.put("player2", p2 != null ? safeParticipantName(p2) : "Player 2");
            row.put("player1Id", p1 != null && p1.getUser() != null ? p1.getUser().getId() : 0);
            row.put("player2Id", p2 != null && p2.getUser() != null ? p2.getUser().getId() : 0);
            row.put("opponentType", battle.getOpponentType() != null ? battle.getOpponentType() : "HUMAN");
            row.put("problemName", battle.getProblem() != null ? battle.getProblem().getTitle() : "Problem");
            row.put("difficulty", battle.getProblem() != null && battle.getProblem().getDifficulty() != null
                    ? battle.getProblem().getDifficulty() : "Easy");
            row.put("status", status);
            row.put("elapsedSec", Math.max(0, elapsed));
            row.put("startedAt", battle.getStartedAt() != null ? battle.getStartedAt().toString() : null);
            rows.add(row);
        }
        return rows;
    }

    public Map<String, Object> forceEndBattle(Long battleId) {
        Battle battle = battleRepository.findById(battleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Battle not found"));
        battle.setStatus("FINISHED");
        battle.setEndedAt(LocalDateTime.now());
        battleRepository.save(battle);
        return Map.of("ok", true, "battleId", battleId);
    }

    public Map<String, Object> disqualifyUser(Long battleId, Long userId) {
        Battle battle = battleRepository.findById(battleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Battle not found"));

        List<BattleParticipant> participants = battleParticipantRepository.findByBattleId(battleId);
        BattleParticipant winnerEntry = participants.stream()
                .filter(p -> p.getUser() == null || !p.getUser().getId().equals(userId))
                .findFirst()
                .orElse(null);
        Long winnerId = (winnerEntry != null && winnerEntry.getUser() != null)
                ? winnerEntry.getUser().getId() : null;

        battle.setStatus("CANCELLED");
        battle.setWinnerId(winnerId);
        if (winnerEntry != null) {
            battle.setWinningTeamId(winnerEntry.getTeamId());
        }
        battle.setEndedAt(LocalDateTime.now());
        battleRepository.save(battle);

        return Map.of("ok", true, "battleId", battleId, "winnerId", winnerId != null ? winnerId : 0);
    }

    public List<Map<String, Object>> getMatchHistory(String date, String user, String result) {
        List<Battle> finished = battleRepository.findAll().stream()
                .filter(b -> "FINISHED".equalsIgnoreCase(b.getStatus()) || "CANCELLED".equalsIgnoreCase(b.getStatus()))
                .sorted(Comparator.comparing(Battle::getEndedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .collect(Collectors.toList());

        List<Map<String, Object>> rows = new ArrayList<>();
        for (Battle battle : finished) {
            List<BattleParticipant> participants = battleParticipantRepository.findByBattleId(battle.getId());
            String p1 = participants.size() > 0 ? safeParticipantName(participants.get(0)) : "-";
            String p2 = participants.size() > 1 ? safeParticipantName(participants.get(1)) : "-";
            String winner = "Draw";
            if (battle.getWinnerId() != null) {
                winner = participants.stream()
                        .map(BattleParticipant::getUser)
                        .filter(java.util.Objects::nonNull)
                        .filter(u -> u.getId().equals(battle.getWinnerId()))
                        .map(this::safeName)
                        .findFirst()
                        .orElse("Unknown");
            } else if ("AI".equalsIgnoreCase(battle.getOpponentType()) && Integer.valueOf(2).equals(battle.getWinningTeamId())) {
                winner = "AI Opponent (" + (battle.getAiDifficulty() != null ? battle.getAiDifficulty() : "Easy") + ")";
            }

            long durationSec = 0;
            if (battle.getStartedAt() != null && battle.getEndedAt() != null) {
                durationSec = ChronoUnit.SECONDS.between(battle.getStartedAt(), battle.getEndedAt());
            }

            LocalDate matchDate = battle.getEndedAt() != null ? battle.getEndedAt().toLocalDate() : null;
            if (date != null && !date.isBlank() && matchDate != null && !date.equals(matchDate.toString()))
                continue;
            if (user != null && !user.isBlank()) {
                String q = user.toLowerCase();
                if (!p1.toLowerCase().contains(q) && !p2.toLowerCase().contains(q))
                    continue;
            }
            if (result != null && !result.isBlank()) {
                String computed = "Draw";
                if ("Draw".equals(winner))
                    computed = "Draw";
                else
                    computed = "Win";
                if (!computed.equalsIgnoreCase(result))
                    continue;
            }

            rows.add(Map.of(
                    "id", battle.getId(),
                    "player1", p1,
                    "player2", p2,
                    "winner", winner,
                    "problem", battle.getProblem() != null ? battle.getProblem().getTitle() : "-",
                    "durationSec", Math.max(0, durationSec),
                    "status", battle.getStatus(),
                    "endedAt", battle.getEndedAt() != null ? battle.getEndedAt().toString() : ""));
        }

        return rows;
    }

    public List<Map<String, Object>> getProblems() {
        return problemRepository.findAll().stream().map(p -> Map.of(
                "id", p.getId(),
                "title", StringUtil.safe(p.getTitle()),
                "description", StringUtil.safe(p.getDescription()),
                "difficulty", StringUtil.safe(p.getDifficulty()),
                "tags", splitTags(p.getCategory()),
                "constraints", "",
                "functionSignature", extractFunctionSignature(p.getWrapperConfig()),
                "points", p.getPoints() != null ? p.getPoints() : 10)).collect(Collectors.toList());
    }

    public Problem createProblem(Map<String, Object> body) {
        Problem p = new Problem();
        p.setTitle(StringUtil.safe(body.get("title")));
        p.setDescription(StringUtil.safe(body.get("description")));
        p.setDifficulty(defaultIfBlank(StringUtil.safe(body.get("difficulty")), "Easy"));
        p.setCategory(String.join(",", StringUtil.parseStringList(body.get("tags"))));
        p.setPoints(StringUtil.parseInt(body.get("points"), 10));
        p.setStarterCode(StringUtil.safe(body.get("starterCode")));
        p.setExpectedOutput(StringUtil.safe(body.get("expectedOutput")));
        p.setWrapperConfig(StringUtil.safe(body.get("functionSignature")));
        
        List<Map<String, Object>> initialTestcases = new ArrayList<>();
        for (int i = 0; i < 15; i++) {
            Map<String, Object> tc = new LinkedHashMap<>();
            tc.put("input", "");
            tc.put("expected", "");
            tc.put("visible", i < 3);
            initialTestcases.add(tc);
        }
        try {
            p.setTestCases(objectMapper.writeValueAsString(initialTestcases));
        } catch (Exception e) {
            p.setTestCases("[]");
        }
        return problemRepository.save(p);
    }

    public Problem updateProblem(Long id, Map<String, Object> body) {
        Problem p = problemRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Problem not found"));

        if (body.containsKey("title"))
            p.setTitle(StringUtil.safe(body.get("title")));
        if (body.containsKey("description"))
            p.setDescription(StringUtil.safe(body.get("description")));
        if (body.containsKey("difficulty"))
            p.setDifficulty(StringUtil.safe(body.get("difficulty")));
        if (body.containsKey("tags"))
            p.setCategory(String.join(",", StringUtil.parseStringList(body.get("tags"))));
        if (body.containsKey("points"))
            p.setPoints(StringUtil.parseInt(body.get("points"), p.getPoints() == null ? 10 : p.getPoints()));
        if (body.containsKey("starterCode"))
            p.setStarterCode(StringUtil.safe(body.get("starterCode")));
        if (body.containsKey("expectedOutput"))
            p.setExpectedOutput(StringUtil.safe(body.get("expectedOutput")));
        if (body.containsKey("functionSignature"))
            p.setWrapperConfig(StringUtil.safe(body.get("functionSignature")));

        return problemRepository.save(p);
    }

    public void deleteProblem(Long id) {
        if (!problemRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Problem not found");
        }
        problemRepository.deleteById(id);
    }

    public List<Map<String, Object>> getTestcases(Long problemId) {
        Problem p = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Problem not found"));

        List<Map<String, Object>> rows = parseTestcases(p.getTestCases());
        for (int i = 0; i < rows.size(); i++) {
            rows.get(i).putIfAbsent("visible", i < 3);
            rows.get(i).put("id", i + 1);
        }
        return rows;
    }

    public Map<String, Object> updateTestcases(Long problemId, List<Map<String, Object>> testcases) {
        Problem p = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Problem not found"));

        if (testcases == null || testcases.size() != 15) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Exactly 15 testcases required");
        }
        long visible = testcases.stream().filter(tc -> Boolean.TRUE.equals(tc.get("visible"))).count();
        if (visible != 3) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Exactly 3 testcases must be visible");
        }

        try {
            p.setTestCases(objectMapper.writeValueAsString(testcases));
            problemRepository.save(p);
            return Map.of("ok", true, "total", 15, "visible", 3, "hidden", 12);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid testcase payload");
        }
    }

    public List<Map<String, Object>> getUsers() {
        return userRepository.findAll().stream().map(u -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", u.getId());
            row.put("username", StringUtil.safe(u.getUsername()));
            row.put("email", StringUtil.safe(u.getEmail()));
            row.put("displayName", safeName(u));
            row.put("role", StringUtil.safe(u.getRole()));
            row.put("accountType", "HUMAN");
            row.put("banned", "BANNED".equalsIgnoreCase(StringUtil.safe(u.getRole())));
            row.put("mobileNumber", StringUtil.safe(u.getMobileNumber()));
            row.put("coins", u.getCoins() == null ? 0 : u.getCoins());
            row.put("problemsSolved", u.getProblemsSolved() == null ? 0 : u.getProblemsSolved());
            row.put("createdAt", u.getCreatedAt() != null ? u.getCreatedAt().toString() : "");
            return row;
        }).collect(Collectors.toList());
    }

    // ==================== ADMIN-ONLY AI USERS MANAGEMENT ====================

    public Map<String, Object> getAiUsersSummary() {
        Map<String, Object> summary = new LinkedHashMap<>();
        long easy = aiUserRepository.countByDifficultyIgnoreCase("Easy");
        long medium = aiUserRepository.countByDifficultyIgnoreCase("Medium");
        long hard = aiUserRepository.countByDifficultyIgnoreCase("Hard");
        long activeEasy = aiUserRepository.countByActiveTrueAndDifficultyIgnoreCase("Easy");
        long activeMedium = aiUserRepository.countByActiveTrueAndDifficultyIgnoreCase("Medium");
        long activeHard = aiUserRepository.countByActiveTrueAndDifficultyIgnoreCase("Hard");
        summary.put("total", aiUserRepository.count());
        summary.put("easy", easy);
        summary.put("medium", medium);
        summary.put("hard", hard);
        summary.put("activeEasy", activeEasy);
        summary.put("activeMedium", activeMedium);
        summary.put("activeHard", activeHard);
        summary.put("activeTotal", activeEasy + activeMedium + activeHard);
        return summary;
    }

    public List<Map<String, Object>> getAiUsers() {
        List<AiUser> list = aiUserRepository.findAll().stream()
                .sorted(Comparator.comparing(AiUser::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .collect(Collectors.toList());

        // Single aggregate query avoids N+1 across 1,000+ AI competitor profiles
        Map<Long, long[]> statsByAiId = new HashMap<>();
        for (BattleParticipant bp : battleParticipantRepository.findAllAiParticipationsWithBattle()) {
            Long aiId = bp.getAiUserId();
            Battle b = bp.getBattle();
            if (aiId == null || b == null) continue;
            if (!"FINISHED".equalsIgnoreCase(b.getStatus()) && !"COMPLETED".equalsIgnoreCase(b.getStatus())) continue;
            long[] st = statsByAiId.computeIfAbsent(aiId, k -> new long[3]); // [played, wins, losses]
            st[0]++;
            if (bp.getTeamId() != null && bp.getTeamId().equals(b.getWinningTeamId())) {
                st[1]++;
            } else if (b.getWinnerId() != null || b.getWinningTeamId() != null) {
                st[2]++;
            }
        }

        List<Map<String, Object>> out = new ArrayList<>(list.size());
        for (AiUser ai : list) {
            long[] st = statsByAiId.getOrDefault(ai.getId(), new long[3]);
            long played = st[0];
            long wins = st[1];
            long losses = st[2];
            long draws = Math.max(0L, played - wins - losses);
            int winRate = played > 0 ? (int) Math.round((wins * 100.0) / played) : 0;

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", ai.getId());
            row.put("displayName", ai.getDisplayName());
            row.put("username", ai.getUsername());
            row.put("avatarUrl", ai.getAvatarUrl() != null ? ai.getAvatarUrl() : "");
            row.put("description", ai.getDescription() != null ? ai.getDescription() : "");
            row.put("difficulty", ai.getDifficulty());
            row.put("active", Boolean.TRUE.equals(ai.getActive()));
            row.put("accountType", "AI");
            row.put("battlesPlayed", played);
            row.put("wins", wins);
            row.put("losses", losses);
            row.put("draws", draws);
            row.put("winRate", winRate);
            row.put("createdAt", ai.getCreatedAt() != null ? ai.getCreatedAt().toString() : "");
            row.put("updatedAt", ai.getUpdatedAt() != null ? ai.getUpdatedAt().toString() : "");
            out.add(row);
        }
        return out;
    }

    @Transactional
    public Map<String, Object> createAiUser(Map<String, Object> body) {
        if (body == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid AI user payload");
        }
        String displayName = StringUtil.safe(body.get("displayName")).trim();
        String username = StringUtil.safe(body.get("username")).trim();
        String difficulty = normalizeAiDifficulty(StringUtil.safe(body.get("difficulty")));
        String description = StringUtil.safe(body.get("description")).trim();
        String avatarUrl = validateAvatarUrl(StringUtil.safe(body.get("avatarUrl")).trim());
        boolean active = body.get("active") == null || parseBooleanFlexible(body.get("active"), true);

        validateAiProfileFields(displayName, username, null);

        AiUser ai = AiUser.builder()
                .displayName(displayName)
                .username(username)
                .difficulty(difficulty)
                .description(description.isEmpty() ? null : description)
                .avatarUrl(avatarUrl)
                .active(active)
                .accountType("AI")
                .build();
        ai = aiUserRepository.save(ai);
        return buildAiUserSummary(ai);
    }

    @Transactional
    public Map<String, Object> updateAiUser(Long id, Map<String, Object> body) {
        AiUser ai = aiUserRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "AI user not found"));
        if (body == null) {
            return buildAiUserSummary(ai);
        }

        String nextDisplay = body.containsKey("displayName")
                ? StringUtil.safe(body.get("displayName")).trim()
                : ai.getDisplayName();
        String nextUsername = body.containsKey("username")
                ? StringUtil.safe(body.get("username")).trim()
                : ai.getUsername();

        validateAiProfileFields(nextDisplay, nextUsername, ai.getId());
        ai.setDisplayName(nextDisplay);
        ai.setUsername(nextUsername);

        if (body.containsKey("difficulty")) {
            ai.setDifficulty(normalizeAiDifficulty(StringUtil.safe(body.get("difficulty"))));
        }
        if (body.containsKey("description")) {
            String desc = StringUtil.safe(body.get("description")).trim();
            ai.setDescription(desc.isEmpty() ? null : desc);
        }
        if (body.containsKey("avatarUrl")) {
            ai.setAvatarUrl(validateAvatarUrl(StringUtil.safe(body.get("avatarUrl")).trim()));
        }
        if (body.containsKey("active")) {
            ai.setActive(parseBooleanFlexible(body.get("active"), Boolean.TRUE.equals(ai.getActive())));
        }

        ai = aiUserRepository.save(ai);
        return buildAiUserSummary(ai);
    }

    @Transactional
    public Map<String, Object> setAiUserStatus(Long id, boolean active) {
        AiUser ai = aiUserRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "AI user not found"));
        ai.setActive(active);
        ai = aiUserRepository.save(ai);
        return buildAiUserSummary(ai);
    }

    @Transactional
    public void deleteAiUser(Long id) {
        if (!aiUserRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "AI user not found");
        }
        // Preserve historical battle records while detaching the deleted profile ID
        battleParticipantRepository.clearAiUserId(id);
        aiUserRepository.deleteById(id);
    }

    public Map<String, Object> getAiUserHistory(Long id) {
        AiUser ai = aiUserRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "AI user not found"));

        List<BattleParticipant> participations = battleParticipantRepository.findByAiUserId(id);
        List<BattleParticipant> valid = participations.stream()
                .filter(bp -> bp.getBattle() != null)
                .sorted((a, b) -> {
                    LocalDateTime d1 = a.getBattle().getStartedAt() != null ? a.getBattle().getStartedAt() : LocalDateTime.MIN;
                    LocalDateTime d2 = b.getBattle().getStartedAt() != null ? b.getBattle().getStartedAt() : LocalDateTime.MIN;
                    return d2.compareTo(d1);
                })
                .collect(Collectors.toList());

        Map<Long, List<BattleParticipant>> partsByBattle = valid.isEmpty()
                ? Map.of()
                : battleParticipantRepository.findByBattleIdInWithUser(
                        valid.stream().map(bp -> bp.getBattle().getId()).distinct().collect(Collectors.toList()))
                        .stream().collect(Collectors.groupingBy(bp -> bp.getBattle().getId()));

        List<Map<String, Object>> historyRows = new ArrayList<>();
        long battlesPlayed = 0;
        long wins = 0;
        long losses = 0;
        long draws = 0;

        for (BattleParticipant bp : valid) {
            Battle b = bp.getBattle();
            boolean finished = "FINISHED".equalsIgnoreCase(b.getStatus()) || "COMPLETED".equalsIgnoreCase(b.getStatus());
            boolean cancelled = "CANCELLED".equalsIgnoreCase(b.getStatus());

            String result;
            if (cancelled) {
                result = "CANCELLED";
            } else if (!finished) {
                result = "IN_PROGRESS";
            } else {
                battlesPlayed++;
                if (bp.getTeamId() != null && bp.getTeamId().equals(b.getWinningTeamId())) {
                    wins++;
                    result = "WON";
                } else if (b.getWinnerId() == null && b.getWinningTeamId() == null) {
                    draws++;
                    result = "DRAW";
                } else {
                    losses++;
                    result = "LOST";
                }
            }

            List<BattleParticipant> allInBattle = partsByBattle.getOrDefault(b.getId(), List.of());
            String opponentName = allInBattle.stream()
                    .filter(p -> !p.isAi() && p.getUser() != null)
                    .map(p -> safeName(p.getUser()))
                    .findFirst()
                    .orElse("Player");

            long durationSec = (b.getStartedAt() != null && b.getEndedAt() != null)
                    ? Math.max(0, ChronoUnit.SECONDS.between(b.getStartedAt(), b.getEndedAt()))
                    : 0;

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("battleId", b.getId());
            row.put("opponent", opponentName);
            row.put("problem", b.getProblem() != null ? b.getProblem().getTitle() : "-");
            row.put("difficulty", b.getAiDifficulty() != null ? b.getAiDifficulty()
                    : (b.getProblem() != null ? b.getProblem().getDifficulty() : ai.getDifficulty()));
            row.put("result", result);
            row.put("durationSec", durationSec);
            row.put("date", b.getStartedAt() != null ? b.getStartedAt().toString() : "");
            historyRows.add(row);
        }

        int winRate = battlesPlayed > 0 ? (int) Math.round((wins * 100.0) / battlesPlayed) : 0;

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("aiUser", buildAiUserSummary(ai));
        out.put("stats", Map.of(
                "battlesPlayed", battlesPlayed,
                "wins", wins,
                "losses", losses,
                "draws", draws,
                "winRate", winRate
        ));
        out.put("history", historyRows);
        return out;
    }

    private Map<String, Object> buildAiUserSummary(AiUser ai) {
        List<BattleParticipant> participations = battleParticipantRepository.findByAiUserId(ai.getId());
        long battlesPlayed = 0;
        long wins = 0;
        long losses = 0;
        long draws = 0;
        for (BattleParticipant bp : participations) {
            Battle b = bp.getBattle();
            if (b == null) continue;
            if (!"FINISHED".equalsIgnoreCase(b.getStatus()) && !"COMPLETED".equalsIgnoreCase(b.getStatus())) continue;
            battlesPlayed++;
            if (bp.getTeamId() != null && bp.getTeamId().equals(b.getWinningTeamId())) {
                wins++;
            } else if (b.getWinnerId() == null && b.getWinningTeamId() == null) {
                draws++;
            } else {
                losses++;
            }
        }
        int winRate = battlesPlayed > 0 ? (int) Math.round((wins * 100.0) / battlesPlayed) : 0;

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", ai.getId());
        row.put("displayName", ai.getDisplayName());
        row.put("username", ai.getUsername());
        row.put("avatarUrl", ai.getAvatarUrl() != null ? ai.getAvatarUrl() : "");
        row.put("description", ai.getDescription() != null ? ai.getDescription() : "");
        row.put("difficulty", ai.getDifficulty());
        row.put("active", Boolean.TRUE.equals(ai.getActive()));
        row.put("accountType", "AI");
        row.put("battlesPlayed", battlesPlayed);
        row.put("wins", wins);
        row.put("losses", losses);
        row.put("draws", draws);
        row.put("winRate", winRate);
        row.put("createdAt", ai.getCreatedAt() != null ? ai.getCreatedAt().toString() : "");
        row.put("updatedAt", ai.getUpdatedAt() != null ? ai.getUpdatedAt().toString() : "");
        return row;
    }

    private void validateAiProfileFields(String displayName, String username, Long existingId) {
        if (displayName == null || displayName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Display name is required");
        }
        if (displayName.length() > 60) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Display name cannot exceed 60 characters");
        }
        if (username == null || username.length() < 3 || username.length() > 50 || !username.matches("^[a-zA-Z0-9_.-]+$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username must be 3-50 characters (letters, numbers, _, ., -)");
        }
        if (AiOpponentPersona.isPlaceholderOrAiLabel(username) || AiOpponentPersona.isPlaceholderOrAiLabel(displayName)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use a natural competitor name without AI/Bot labels");
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username is already used by a registered user");
        }
        aiUserRepository.findByUsernameIgnoreCase(username).ifPresent(found -> {
            if (existingId == null || !found.getId().equals(existingId)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "AI username already exists");
            }
        });
    }

    private String normalizeAiDifficulty(String raw) {
        if (raw == null || raw.isBlank()) return "Easy";
        return switch (raw.trim().toLowerCase()) {
            case "medium" -> "Medium";
            case "hard" -> "Hard";
            case "easy" -> "Easy";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Difficulty must be Easy, Medium, or Hard");
        };
    }

    private String validateAvatarUrl(String avatar) {
        if (avatar == null || avatar.isBlank()) {
            return null;
        }
        if (avatar.startsWith("https://") || avatar.startsWith("http://") || avatar.startsWith("/")) {
            if (avatar.length() > 500) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Avatar URL is too long");
            }
            return avatar;
        }
        boolean validDataUri = avatar.startsWith("data:image/png;base64,")
                || avatar.startsWith("data:image/jpeg;base64,")
                || avatar.startsWith("data:image/jpg;base64,")
                || avatar.startsWith("data:image/webp;base64,")
                || avatar.startsWith("data:image/gif;base64,");
        if (!validDataUri || avatar.length() > 750_000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Avatar must be PNG, JPG, WEBP, or GIF under 500KB");
        }
        return avatar;
    }

    private boolean parseBooleanFlexible(Object value, boolean fallback) {
        if (value == null) return fallback;
        if (value instanceof Boolean b) return b;
        String s = String.valueOf(value).trim().toLowerCase();
        if ("true".equals(s) || "1".equals(s) || "active".equals(s)) return true;
        if ("false".equals(s) || "0".equals(s) || "inactive".equals(s)) return false;
        return fallback;
    }

    public User setUserBan(Long userId, boolean banned) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        user.setRole(banned ? "BANNED" : "USER");
        return userRepository.save(user);
    }

    public User resetUserStats(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        user.setCoins(0);
        user.setProblemsSolved(0);
        return userRepository.save(user);
    }

    public List<Map<String, Object>> getUserSubmissions(Long userId) {
        return submissionRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::mapSubmission)
                .collect(Collectors.toList());
    }

    public List<Map<String, Object>> getSubmissions(String status) {
        return submissionRepository.findAll().stream()
                .filter(s -> status == null || status.isBlank() || status.equalsIgnoreCase(s.getStatus()))
                .sorted(Comparator.comparing(Submission::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::mapSubmission)
                .collect(Collectors.toList());
    }

    public List<Map<String, Object>> getErrorLogs() {
        return submissionRepository.findAll().stream()
                .filter(s -> !"ACCEPTED".equalsIgnoreCase(s.getStatus()) && !"PASSED".equalsIgnoreCase(s.getStatus()))
                .sorted(Comparator.comparing(Submission::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(s -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", s.getId());
                    row.put("type", StringUtil.safe(s.getStatus()));
                    row.put("message", abbreviate(StringUtil.safe(s.getOutput()), 300));
                    row.put("user", s.getUser() != null ? safeName(s.getUser()) : "-");
                    row.put("problem",
                            s.getProblem() != null ? StringUtil.safe(s.getProblem().getTitle()) : "-");
                    row.put("createdAt", s.getCreatedAt() != null ? s.getCreatedAt().toString() : "");
                    return row;
                })
                .collect(Collectors.toList());
    }

    public Map<String, Object> clearErrorLogs() {
        List<Submission> failed = submissionRepository.findAll().stream()
                .filter(s -> !"ACCEPTED".equalsIgnoreCase(s.getStatus()) && !"PASSED".equalsIgnoreCase(s.getStatus()))
                .collect(Collectors.toList());
        submissionRepository.deleteAll(failed);
        return Map.of("ok", true, "count", failed.size());
    }

    public List<Map<String, Object>> getLeaderboard() {
        List<User> users = userRepository.findAllByRoleNotOrderByCoinsDesc("ADMIN");
        List<Map<String, Object>> rows = new ArrayList<>();
        int rank = 1;
        for (User u : users) {
            rows.add(Map.of(
                    "rank", rank++,
                    "id", u.getId(),
                    "name", safeName(u),
                    "coins", u.getCoins() == null ? 0 : u.getCoins(),
                    "battleWins", battleRepository.countHumanWinsByWinnerId(u.getId()),
                    "battlesAttended", battleParticipantRepository.countHumanBattlesByUserId(u.getId()),
                    "problemsSolved", u.getProblemsSolved() == null ? 0 : u.getProblemsSolved()));
        }
        return rows;
    }

    public Map<String, Object> resetLeaderboard() {
        List<User> users = userRepository.findAll();
        for (User u : users) {
            u.setCoins(0);
        }
        userRepository.saveAll(users);
        return Map.of("ok", true);
    }


    public User adjustPoints(Long userId, Integer delta) {
        User u = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        int current = u.getCoins() == null ? 0 : u.getCoins();
        u.setCoins(Math.max(0, current + (delta == null ? 0 : delta)));
        return userRepository.save(u);
    }

    public Map<String, Object> getSettings() {
        return new LinkedHashMap<>(settings);
    }

    @SuppressWarnings("unchecked")
    @Transactional
    public Map<String, Object> updateSettings(Map<String, Object> payload) {
        if (payload == null)
            return getSettings();
        
        payload.forEach((key, value) -> {
            if (value instanceof Map<?, ?> mapValue) {
                Map<String, Object> section = (Map<String, Object>) settings.computeIfAbsent(key,
                        k -> new ConcurrentHashMap<>());
                mapValue.forEach((k, v) -> section.put(String.valueOf(k), v));
                
                // Persist this section to DB
                try {
                    String json = objectMapper.writeValueAsString(section);
                    appSettingRepository.save(new AppSetting(key, json));
                } catch (Exception e) {
                    System.err.println("Error persisting setting " + key + ": " + e.getMessage());
                }
            } else {
                settings.put(key, value);
                // Persist simple value to DB
                try {
                    String json = objectMapper.writeValueAsString(value);
                    appSettingRepository.save(new AppSetting(key, json));
                } catch (Exception e) {
                    appSettingRepository.save(new AppSetting(key, String.valueOf(value)));
                }
            }
        });
        return getSettings();
    }

    public Map<String, Object> clearLearningContent() {
        learningService.clearAllLearningContent();
        return Map.of("ok", true, "message", "All topics and lessons cleared");
    }

    private List<Map<String, Object>> buildDailySubmissions(List<Submission> submissions, int days) {
        Map<LocalDate, Long> byDay = submissions.stream()
                .filter(s -> s.getCreatedAt() != null)
                .collect(Collectors.groupingBy(s -> s.getCreatedAt().toLocalDate(), Collectors.counting()));

        List<Map<String, Object>> rows = new ArrayList<>();
        LocalDate today = LocalDate.now();
        for (int i = days - 1; i >= 0; i--) {
            LocalDate day = today.minusDays(i);
            rows.add(Map.of(
                    "day", day.toString(),
                    "count", byDay.getOrDefault(day, 0L)));
        }
        return rows;
    }

    private List<Map<String, Object>> buildActiveUsers(List<Submission> submissions, int hours) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime min = now.minusHours(hours - 1).withMinute(0).withSecond(0).withNano(0);

        Map<LocalDateTime, Long> byHour = submissions.stream()
                .filter(s -> s.getCreatedAt() != null && !s.getCreatedAt().isBefore(min))
                .collect(Collectors.groupingBy(
                        s -> s.getCreatedAt().withMinute(0).withSecond(0).withNano(0),
                        Collectors.mapping(s -> s.getUser() != null ? s.getUser().getId() : -1L,
                                Collectors.collectingAndThen(Collectors.toSet(), set -> (long) set.size()))));

        List<Map<String, Object>> rows = new ArrayList<>();
        for (int i = hours - 1; i >= 0; i--) {
            LocalDateTime slot = now.minusHours(i).withMinute(0).withSecond(0).withNano(0);
            rows.add(Map.of(
                    "hour", slot.toLocalTime().truncatedTo(ChronoUnit.HOURS).toString(),
                    "count", byHour.getOrDefault(slot, 0L)));
        }
        return rows;
    }

    private List<Map<String, Object>> parseTestcases(String raw) {
        if (raw == null || raw.isBlank())
            return new ArrayList<>();
        try {
            return objectMapper.readValue(raw, new TypeReference<>() {
            });
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }

    private Map<String, Object> mapSubmission(Submission s) {
        int runtimeMs = Math.max(8, Math.min(2200, StringUtil.safe(s.getCode()).length() / 3 + 12));
        int memoryKb = 12000 + Math.min(6000, StringUtil.safe(s.getOutput()).length() * 2);

        return Map.of(
                "id", s.getId(),
                "user", s.getUser() != null ? safeName(s.getUser()) : "-",
                "problem", s.getProblem() != null ? StringUtil.safe(s.getProblem().getTitle()) : "-",
                "status", StringUtil.safe(s.getStatus()),
                "runtimeMs", runtimeMs,
                "memoryKb", memoryKb,
                "createdAt", s.getCreatedAt() != null ? s.getCreatedAt().toString() : "");
    }

    private String extractFunctionSignature(String wrapperConfig) {
        if (wrapperConfig == null || wrapperConfig.isBlank())
            return "";
        try {
            Map<String, Object> map = objectMapper.readValue(wrapperConfig, new TypeReference<>() {
            });
            Object name = map.get("functionName");
            if (name == null)
                return wrapperConfig;
            return String.valueOf(name);
        } catch (Exception e) {
            return wrapperConfig;
        }
    }

    private List<String> splitTags(String category) {
        if (category == null || category.isBlank())
            return List.of();
        return List.of(category.split(",")).stream()
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .collect(Collectors.toList());
    }

    public String safeName(User user) {
        if (user == null) return "-";
        String display = StringUtil.safe(user.getDisplayName()).trim();
        if (!display.isBlank())
            return display;
        return StringUtil.safe(user.getUsername());
    }

    private String safeParticipantName(BattleParticipant p) {
        if (p == null) return "-";
        if (p.isAi()) {
            String diff = p.getAiDifficulty() != null ? p.getAiDifficulty() : "Easy";
            if (!AiOpponentPersona.isPlaceholderOrAiLabel(p.getAiName())) {
                return "AI Opponent • " + p.getAiName().trim() + " (" + diff + ")";
            }
            return "AI Opponent (" + diff + ")";
        }
        return safeName(p.getUser());
    }

    private String defaultIfBlank(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    private String abbreviate(String value, int max) {
        if (value == null)
            return "";
        if (value.length() <= max)
            return value;
        return value.substring(0, max) + "...";
    }
}
