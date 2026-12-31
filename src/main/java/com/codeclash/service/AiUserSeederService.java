package com.codeclash.service;

import com.codeclash.entity.AiUser;
import com.codeclash.repository.AiUserRepository;
import com.codeclash.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.LocalDateTime;
import java.util.*;
import java.util.List;

/**
 * Idempotently seeds exactly 1,000 admin-managed AI competitor profiles in the {@code ai_users} table:
 * 700 Easy, 200 Medium, 100 Hard.
 * Never creates fake human accounts, never resets existing AI profiles or stats, and avoids duplicates.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AiUserSeederService {

    public static final int TARGET_EASY = 700;
    public static final int TARGET_MEDIUM = 200;
    public static final int TARGET_HARD = 100;

    private static final String[] FIRST_NAMES = {
            "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan", "Krishna", "Ishaan",
            "Shaurya", "Atharv", "Advik", "Pranav", "Kabir", "Ansh", "Dhruv", "Ritvik", "Aarush", "Kian",
            "Darsh", "Veer", "Karthik", "Rohan", "Vikram", "Siddharth", "Harish", "Deepak", "Varun", "Kiran",
            "Akash", "Praveen", "Sudhan", "Dhinesh", "Madhan", "Nithish", "Surya", "Vijay", "Manoj", "Sanjay",
            "Ajay", "Ashwin", "Gokul", "Harsha", "Naveen", "Nikhil", "Pavan", "Rahul", "Rishi", "Sachin",
            "Ananya", "Diya", "Saanvi", "Aadhya", "Pari", "Kiara", "Myra", "Sara", "Ira", "Navya",
            "Priya", "Meera", "Divya", "Nisha", "Sneha", "Kaviya", "Tanvi", "Pooja", "Ishita", "Nandini",
            "Shreya", "Revathi", "Swathi", "Keerthi", "Aishwarya", "Lakshmi", "Bhavya", "Charu", "Esha", "Gauri",
            "Liam", "Noah", "Oliver", "Elijah", "Lucas", "Mason", "Ethan", "Logan", "Daniel", "Ryan",
            "Maya", "Chloe", "Zoe", "Sofia", "Hannah", "Grace", "Emma", "Ava", "Mia", "Elena"
    };

    private static final String[] LAST_NAMES = {
            "Kumar", "Sharma", "Patel", "Reddy", "Nair", "Iyer", "Rao", "Verma", "Gupta", "Singh",
            "Menon", "Pillai", "Das", "Bose", "Joshi", "Kulkarni", "Desai", "Mehta", "Bhat", "Shetty",
            "Suresh", "Ramesh", "Mahesh", "Ganesh", "Rajesh", "Subramanian", "Krishnan", "Venkat", "Prakash", "Murugan",
            "Balaji", "Senthil", "Selvam", "Natarajan", "Chandran", "Sundar", "Pandian", "Saravanan", "Vignesh", "Dinesh",
            "Mishra", "Tiwari", "Pandey", "Yadav", "Chauhan", "Thakur", "Kapoor", "Malhotra", "Khanna", "Chopra",
            "Jain", "Agarwal", "Banerjee", "Chatterjee", "Mukherjee", "Roy", "Sen", "Ghosh", "Dutta", "Sinha",
            "Bansal", "Goyal", "Mittal", "Arora", "Sethi", "Bhatia", "Saini", "Gill", "Sandhu", "Kaur",
            "Hegde", "Kamath", "Pai", "Shenoy", "Naik", "Patil", "Jadhav", "Pawar", "Shinde", "More",
            "Thomas", "Joseph", "George", "Mathew", "Paul", "Martin", "Clark", "Lewis", "Walker", "Hall",
            "Allen", "Young", "King", "Scott", "Adams", "Baker", "Hill", "Green", "Carter", "Parker"
    };

    private static final String[] HANDLE_SUFFIXES = {
            "", "_dev", "_codes", "_py", "_java", "_cpp", "_algo", "_io", "_x", "_cs",
            "_07", "_11", "_19", "_21", "_24", "_99", "_hq", "_pro", "_lab", "_kit"
    };

    private static final Color[][] PALETTES = {
            {new Color(124, 58, 237), new Color(168, 85, 247)},
            {new Color(234, 88, 12), new Color(251, 146, 60)},
            {new Color(37, 99, 235), new Color(96, 165, 250)},
            {new Color(5, 150, 105), new Color(52, 211, 153)},
            {new Color(219, 39, 119), new Color(244, 114, 182)},
            {new Color(79, 70, 229), new Color(129, 140, 248)},
            {new Color(2, 132, 199), new Color(56, 189, 248)},
            {new Color(217, 119, 6), new Color(251, 191, 36)},
            {new Color(147, 51, 234), new Color(216, 180, 254)},
            {new Color(220, 38, 38), new Color(248, 113, 113)},
    };

    private final AiUserRepository aiUserRepository;
    private final UserRepository userRepository;

    @Transactional
    public Map<String, Object> seedTargetDistribution() {
        long existingEasy = aiUserRepository.countByDifficultyIgnoreCase("Easy");
        long existingMedium = aiUserRepository.countByDifficultyIgnoreCase("Medium");
        long existingHard = aiUserRepository.countByDifficultyIgnoreCase("Hard");

        int needEasy = (int) Math.max(0, TARGET_EASY - existingEasy);
        int needMedium = (int) Math.max(0, TARGET_MEDIUM - existingMedium);
        int needHard = (int) Math.max(0, TARGET_HARD - existingHard);

        if (needEasy == 0 && needMedium == 0 && needHard == 0) {
            return buildSummary(0, 0, 0);
        }

        Set<String> takenUsernames = new HashSet<>();
        for (String u : aiUserRepository.findAllUsernames()) {
            if (u != null) takenUsernames.add(u.toLowerCase(Locale.ROOT));
        }
        userRepository.findAll().forEach(u -> {
            if (u.getUsername() != null) takenUsernames.add(u.getUsername().toLowerCase(Locale.ROOT));
        });

        Set<String> takenDisplayNames = new HashSet<>();
        aiUserRepository.findAll().forEach(a -> {
            if (a.getDisplayName() != null) takenDisplayNames.add(a.getDisplayName().toLowerCase(Locale.ROOT));
        });

        int[] cursor = {0};
        List<AiUser> toInsert = new ArrayList<>(needEasy + needMedium + needHard);
        LocalDateTime now = LocalDateTime.now();

        appendProfiles(toInsert, "Easy", needEasy, takenUsernames, takenDisplayNames, cursor, now);
        appendProfiles(toInsert, "Medium", needMedium, takenUsernames, takenDisplayNames, cursor, now);
        appendProfiles(toInsert, "Hard", needHard, takenUsernames, takenDisplayNames, cursor, now);

        // Batch save in chunks of 100 for predictable memory & fast DB round-trips
        int batchSize = 100;
        for (int i = 0; i < toInsert.size(); i += batchSize) {
            int end = Math.min(toInsert.size(), i + batchSize);
            aiUserRepository.saveAll(toInsert.subList(i, end));
        }
        aiUserRepository.flush();

        log.info("Seeded {} AI competitor profiles (Easy +{}, Medium +{}, Hard +{}).",
                toInsert.size(), needEasy, needMedium, needHard);
        return buildSummary(needEasy, needMedium, needHard);
    }

    private void appendProfiles(
            List<AiUser> out,
            String difficulty,
            int count,
            Set<String> takenUsernames,
            Set<String> takenDisplayNames,
            int[] cursor,
            LocalDateTime baseTime
    ) {
        int added = 0;
        int fLen = FIRST_NAMES.length;
        int lLen = LAST_NAMES.length;
        int sLen = HANDLE_SUFFIXES.length;
        int maxAttempts = Math.max(5000, count * 20);
        int attempts = 0;

        while (added < count && attempts < maxAttempts) {
            attempts++;
            int idx = cursor[0]++;
            String first = FIRST_NAMES[(idx * 7 + attempts) % fLen];
            String last = LAST_NAMES[((idx / fLen) * 11 + idx * 3) % lLen];
            String suffix = HANDLE_SUFFIXES[(idx / (fLen + 1) + attempts) % sLen];

            String displayName = first + " " + last;
            if (takenDisplayNames.contains(displayName.toLowerCase(Locale.ROOT))) {
                int tag = 10 + (idx % 89);
                displayName = first + " " + last + " " + tag;
                int extra = 0;
                while (takenDisplayNames.contains(displayName.toLowerCase(Locale.ROOT))) {
                    extra++;
                    displayName = first + " " + last + " " + (100 + extra);
                }
            }

            String baseHandle = (first + "_" + last).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9_]", "");
            String username = baseHandle + suffix;
            if (username.length() > 45) {
                username = username.substring(0, 45);
            }
            int dedup = 1;
            while (takenUsernames.contains(username.toLowerCase(Locale.ROOT))) {
                username = baseHandle + "_" + (10 + dedup);
                dedup++;
            }

            takenDisplayNames.add(displayName.toLowerCase(Locale.ROOT));
            takenUsernames.add(username.toLowerCase(Locale.ROOT));

            // Deterministic crisp PNG avatar (safe raster data URI; zero external dependencies)
            String avatar = generateMonogramAvatarPng(first, last, idx);

            // Stagger created timestamps gently across recent days for natural admin listing
            LocalDateTime createdAt = baseTime.minusMinutes((long) ((out.size() * 7) % (30 * 24 * 60)));

            out.add(AiUser.builder()
                    .displayName(displayName)
                    .username(username)
                    .avatarUrl(avatar)
                    .description("Competitive coder (" + difficulty + " pool)")
                    .difficulty(difficulty)
                    .active(true)
                    .accountType("AI")
                    .createdAt(createdAt)
                    .updatedAt(baseTime)
                    .build());
            added++;
        }

        if (added < count) {
            throw new IllegalStateException("Could not generate enough unique AI profiles for " + difficulty);
        }
    }

    public static String generateMonogramAvatarPng(String first, String last, int seed) {
        int size = 96;
        BufferedImage img = new BufferedImage(size, size, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = img.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);

            Color[] pal = PALETTES[Math.floorMod(seed, PALETTES.length)];
            GradientPaint gp = new GradientPaint(0, 0, pal[0], size, size, pal[1]);
            g.setPaint(gp);
            g.fillOval(0, 0, size, size);

            // Subtle inner highlight ring
            g.setColor(new Color(255, 255, 255, 45));
            g.setStroke(new BasicStroke(3f));
            g.drawOval(3, 3, size - 6, size - 6);

            String fCh = (first != null && !first.isBlank()) ? first.substring(0, 1).toUpperCase(Locale.ROOT) : "C";
            String lCh = (last != null && !last.isBlank()) ? last.substring(0, 1).toUpperCase(Locale.ROOT) : "";
            String initials = fCh + lCh;

            g.setColor(Color.WHITE);
            g.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 34));
            FontMetrics fm = g.getFontMetrics();
            int x = (size - fm.stringWidth(initials)) / 2;
            int y = (size - fm.getHeight()) / 2 + fm.getAscent();
            g.drawString(initials, x, y);
        } finally {
            g.dispose();
        }

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            ImageIO.write(img, "png", baos);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(baos.toByteArray());
        } catch (Exception e) {
            return null;
        }
    }

    private Map<String, Object> buildSummary(int addedEasy, int addedMedium, int addedHard) {
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("addedEasy", addedEasy);
        summary.put("addedMedium", addedMedium);
        summary.put("addedHard", addedHard);
        summary.put("addedTotal", addedEasy + addedMedium + addedHard);
        summary.put("totalEasy", aiUserRepository.countByDifficultyIgnoreCase("Easy"));
        summary.put("totalMedium", aiUserRepository.countByDifficultyIgnoreCase("Medium"));
        summary.put("totalHard", aiUserRepository.countByDifficultyIgnoreCase("Hard"));
        summary.put("activeEasy", aiUserRepository.countByActiveTrueAndDifficultyIgnoreCase("Easy"));
        summary.put("activeMedium", aiUserRepository.countByActiveTrueAndDifficultyIgnoreCase("Medium"));
        summary.put("activeHard", aiUserRepository.countByActiveTrueAndDifficultyIgnoreCase("Hard"));
        summary.put("total", aiUserRepository.count());
        return summary;
    }
}

