package com.codeclash.service;

import com.codeclash.entity.Problem;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@Slf4j
public class AiCodeGenerationService {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    @Value("${app.ai.openai-api-key:}")
    private String openAiApiKey;

    @Value("${app.ai.openai-model:gpt-4o-mini}")
    private String openAiModel;

    @Value("${app.ai.gemini-api-key:}")
    private String geminiApiKey;

    @Value("${app.ai.gemini-model:gemini-2.0-flash}")
    private String geminiModel;

    public record SampleCase(String input, String expected) {
    }

    /**
     * Sanitized view of a problem containing ONLY public problem details and sample test cases.
     * Hidden test cases and hidden expected outputs are strictly excluded.
     */
    public record AiProblemBrief(
            Long problemId,
            String title,
            String description,
            String difficulty,
            String category,
            String inputFormat,
            String outputFormat,
            String starterCode,
            String functionSignatures,
            List<SampleCase> sampleCases
    ) {
    }

    public AiProblemBrief buildSanitizedBrief(Problem problem) {
        List<SampleCase> samples = extractSampleCasesOnly(problem);
        return new AiProblemBrief(
                problem.getId(),
                safe(problem.getTitle()),
                safe(problem.getDescription()),
                safe(problem.getDifficulty()),
                safe(problem.getCategory()),
                safe(problem.getInputFormat()),
                safe(problem.getOutputFormat()),
                safe(problem.getStarterCode()),
                safe(problem.getFunctionSignatures()),
                samples
        );
    }

    /**
     * Strictly extracts ONLY sample test cases (sample == true). Never exposes hidden test cases.
     */
    public List<SampleCase> extractSampleCasesOnly(Problem problem) {
        List<SampleCase> samples = new ArrayList<>();
        String raw = problem != null ? problem.getTestCases() : null;
        if (raw == null || raw.isBlank()) {
            return samples;
        }
        String trimmed = raw.trim();
        if (trimmed.startsWith("[")) {
            try {
                JsonNode root = OBJECT_MAPPER.readTree(trimmed);
                if (root.isArray()) {
                    for (JsonNode item : root) {
                        boolean isSample = item.path("sample").asBoolean(false)
                                || item.path("visible").asBoolean(false);
                        if (!isSample) {
                            continue;
                        }
                        String input = readInputNode(item.path("input"));
                        String expected = item.path("expected").asText("");
                        samples.add(new SampleCase(input, expected));
                    }
                }
            } catch (Exception e) {
                log.debug("Failed to parse JSON sample testcases for problem {}: {}", problem.getId(), e.getMessage());
            }
        }
        return samples;
    }

    private String readInputNode(JsonNode inputNode) {
        if (inputNode == null || inputNode.isMissingNode() || inputNode.isNull()) {
            return "";
        }
        if (inputNode.isArray()) {
            List<String> lines = new ArrayList<>();
            for (JsonNode line : inputNode) {
                lines.add(line.asText(""));
            }
            return String.join("\n", lines);
        }
        return inputNode.asText("");
    }

    /**
     * Independently generates a solution for the given sanitized problem brief in the target language
     * tailored to the selected AI difficulty (Easy / Medium / Hard).
     */
    public String generateSolution(AiProblemBrief brief, String aiDifficulty, String language) {
        if (brief == null || brief.title().isBlank()) {
            throw new IllegalArgumentException("Problem statement is missing for AI generation");
        }
        String normalizedDiff = normalizeDifficulty(aiDifficulty);
        String normalizedLang = normalizeLanguage(language);

        // 1. Optional external LLM generation if configured
        String llmCode = tryExternalLlm(brief, normalizedDiff, normalizedLang);
        if (llmCode != null && !llmCode.isBlank()) {
            return llmCode;
        }

        // 2. Built-in monolithic algorithmic synthesizer based purely on sanitized problem requirements
        String synthesized = synthesizeSolution(brief, normalizedDiff, normalizedLang);
        if (synthesized == null || synthesized.isBlank()) {
            throw new IllegalStateException("AI could not generate a valid solution for: " + brief.title());
        }
        return synthesized;
    }

    private String tryExternalLlm(AiProblemBrief brief, String difficulty, String language) {
        String prompt = buildLlmPrompt(brief, difficulty, language);
        if (openAiApiKey != null && !openAiApiKey.isBlank()) {
            try {
                String response = callOpenAi(prompt);
                String extracted = extractCodeBlock(response);
                if (!extracted.isBlank()) {
                    return extracted;
                }
            } catch (Exception e) {
                log.warn("OpenAI generation failed, falling back to built-in AI solver: {}", e.getMessage());
            }
        }
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            try {
                String response = callGemini(prompt);
                String extracted = extractCodeBlock(response);
                if (!extracted.isBlank()) {
                    return extracted;
                }
            } catch (Exception e) {
                log.warn("Gemini generation failed, falling back to built-in AI solver: {}", e.getMessage());
            }
        }
        return null;
    }

    private String buildLlmPrompt(AiProblemBrief brief, String difficulty, String language) {
        String strategy = switch (difficulty) {
            case "Easy" -> "Use a beginner-friendly, straightforward iterative approach. Keep code simple and readable.";
            case "Medium" -> "Use a balanced, clean approach with reasonable efficiency and standard edge-case handling.";
            case "Hard" -> "Use an optimal competitive-programming algorithm (optimal time/space complexity, thorough edge-case handling).";
            default -> "Write a clean, correct solution.";
        };

        StringBuilder sb = new StringBuilder();
        sb.append("Solve this competitive coding problem by reading from standard input (stdin) and printing ONLY the answer to standard output (stdout).\n");
        sb.append("Language: ").append(language).append("\n");
        sb.append("Style target (").append(difficulty).append(" AI): ").append(strategy).append("\n");
        sb.append("Title: ").append(brief.title()).append("\n");
        sb.append("Description: ").append(brief.description()).append("\n");
        if (!brief.inputFormat().isBlank()) {
            sb.append("Input Format: ").append(brief.inputFormat()).append("\n");
        }
        if (!brief.outputFormat().isBlank()) {
            sb.append("Output Format: ").append(brief.outputFormat()).append("\n");
        }
        if (!brief.sampleCases().isEmpty()) {
            sb.append("Sample Examples:\n");
            for (int i = 0; i < brief.sampleCases().size(); i++) {
                SampleCase sc = brief.sampleCases().get(i);
                sb.append("Sample ").append(i + 1).append(" Input:\n").append(sc.input())
                        .append("\nExpected Output:\n").append(sc.expected()).append("\n");
            }
        }
        sb.append("Return ONLY executable ").append(language).append(" source code without explanation.");
        return sb.toString();
    }

    private String callOpenAi(String prompt) throws Exception {
        Map<String, Object> body = Map.of(
                "model", openAiModel,
                "temperature", 0.2,
                "messages", List.of(
                        Map.of("role", "system", "content", "You are a competitive programmer. Output only valid source code."),
                        Map.of("role", "user", "content", prompt)
                )
        );
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create("https://api.openai.com/v1/chat/completions"))
                .timeout(Duration.ofSeconds(12))
                .header("Authorization", "Bearer " + openAiApiKey.trim())
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(OBJECT_MAPPER.writeValueAsString(body)))
                .build();
        HttpResponse<String> res = client.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new RuntimeException("OpenAI HTTP " + res.statusCode());
        }
        JsonNode root = OBJECT_MAPPER.readTree(res.body());
        return root.path("choices").path(0).path("message").path("content").asText("");
    }

    private String callGemini(String prompt) throws Exception {
        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt))))
        );
        String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                + geminiModel + ":generateContent?key=" + geminiApiKey.trim();
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(12))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(OBJECT_MAPPER.writeValueAsString(body)))
                .build();
        HttpResponse<String> res = client.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new RuntimeException("Gemini HTTP " + res.statusCode());
        }
        JsonNode root = OBJECT_MAPPER.readTree(res.body());
        return root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
    }

    private String extractCodeBlock(String raw) {
        if (raw == null) return "";
        Matcher m = Pattern.compile("```(?:[a-zA-Z0-9_+]+)?\\s*\\n([\\s\\S]*?)```").matcher(raw);
        if (m.find()) {
            return m.group(1).trim();
        }
        return raw.trim();
    }

    /**
     * Analyzes the problem statement, I/O format, and sample outputs to synthesize an executable
     * stdin/stdout solution in the requested language and difficulty tier.
     */
    String synthesizeSolution(AiProblemBrief brief, String difficulty, String language) {
        String text = (brief.title() + " " + brief.description() + " " + brief.inputFormat() + " " + brief.outputFormat())
                .toLowerCase(Locale.ROOT);
        String titleLower = brief.title().toLowerCase(Locale.ROOT);

        // Determine boolean / categorical formatting conventions from outputFormat & sample outputs
        String yesToken = detectYesToken(brief);
        String noToken = detectNoToken(brief, yesToken);
        String evenToken = detectCaseToken(brief, "EVEN", "Even");
        String oddToken = detectCaseToken(brief, "ODD", "Odd");
        boolean jsonListOutput = expectsJsonListOutput(brief);

        // Synthesize Python core logic first (or direct language implementation)
        String pyCode = synthesizePython(titleLower, text, brief, difficulty, yesToken, noToken, evenToken, oddToken, jsonListOutput);

        return switch (language) {
            case "PYTHON" -> pyCode;
            case "JAVASCRIPT" -> synthesizeJavaScript(titleLower, text, brief, difficulty, yesToken, noToken, evenToken, oddToken, jsonListOutput);
            case "JAVA" -> synthesizeJava(titleLower, text, brief, difficulty, yesToken, noToken, evenToken, oddToken, jsonListOutput);
            case "CPP" -> synthesizeCpp(titleLower, text, brief, difficulty, yesToken, noToken, evenToken, oddToken, jsonListOutput);
            case "C" -> synthesizeC(titleLower, text, brief, difficulty, yesToken, noToken, evenToken, oddToken, jsonListOutput);
            default -> pyCode;
        };
    }

    private String synthesizePython(
            String title,
            String text,
            AiProblemBrief brief,
            String difficulty,
            String yesToken,
            String noToken,
            String evenToken,
            String oddToken,
            boolean jsonListOutput
    ) {
        boolean isEasy = "Easy".equals(difficulty);
        boolean isHard = "Hard".equals(difficulty);

        // 1. Two Sum
        if (containsAny(title, "two sum") || (text.contains("indices") && text.contains("target"))) {
            if (isEasy) {
                return """
                        import sys
                        data = sys.stdin.read().split()
                        if len(data) >= 2:
                            n = int(data[0])
                            nums = [int(x) for x in data[1:1+n]]
                            target = int(data[1+n])
                            res = []
                            for i in range(n):
                                for j in range(i + 1, n):
                                    if nums[i] + nums[j] == target:
                                        res = [i, j]
                                        break
                                if res:
                                    break
                            print(res)
                        """;
            }
            return """
                    import sys
                    data = sys.stdin.read().split()
                    n = int(data[0])
                    nums = list(map(int, data[1:1+n]))
                    target = int(data[1+n])
                    seen = {}
                    for i, num in enumerate(nums):
                        comp = target - num
                        if comp in seen:
                            print([seen[comp], i])
                            break
                        seen[num] = i
                    """;
        }

        // 2. Median of Two Sorted Arrays
        if (title.contains("median") && text.contains("sorted")) {
            if (isHard) {
                return """
                        import sys
                        data = list(map(int, sys.stdin.read().split()))
                        n1 = data[0]
                        a = data[1:1+n1]
                        n2 = data[1+n1]
                        b = data[2+n1:2+n1+n2]
                        if len(a) > len(b):
                            a, b = b, a
                        m, n = len(a), len(b)
                        lo, hi = 0, m
                        while lo <= hi:
                            i = (lo + hi) // 2
                            j = (m + n + 1) // 2 - i
                            left_a = a[i - 1] if i > 0 else float('-inf')
                            right_a = a[i] if i < m else float('inf')
                            left_b = b[j - 1] if j > 0 else float('-inf')
                            right_b = b[j] if j < n else float('inf')
                            if left_a <= right_b and left_b <= right_a:
                                if (m + n) % 2 == 1:
                                    print(float(max(left_a, left_b)))
                                else:
                                    print((max(left_a, left_b) + min(right_a, right_b)) / 2.0)
                                break
                            elif left_a > right_b:
                                hi = i - 1
                            else:
                                lo = i + 1
                        """;
            }
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n1 = data[0]
                    a = data[1:1+n1]
                    n2 = data[1+n1]
                    b = data[2+n1:2+n1+n2]
                    merged = sorted(a + b)
                    k = len(merged)
                    if k % 2 == 1:
                        print(float(merged[k // 2]))
                    else:
                        print((merged[k // 2 - 1] + merged[k // 2]) / 2.0)
                    """;
        }

        // 3. Longest Common Subsequence
        if (title.contains("longest common subsequence") || text.contains("common subsequence")) {
            return """
                    import sys
                    lines = sys.stdin.read().splitlines()
                    s1 = lines[0] if len(lines) > 0 else ""
                    s2 = lines[1] if len(lines) > 1 else ""
                    m, n = len(s1), len(s2)
                    dp = [0] * (n + 1)
                    for i in range(1, m + 1):
                        prev = 0
                        for j in range(1, n + 1):
                            temp = dp[j]
                            if s1[i - 1] == s2[j - 1]:
                                dp[j] = prev + 1
                            else:
                                dp[j] = max(dp[j], dp[j - 1])
                            prev = temp
                    print(dp[n])
                    """;
        }

        // 4. Valid Parentheses
        if (title.contains("parentheses") || text.contains("brackets")) {
            return String.format("""
                    import sys
                    s = sys.stdin.read().strip()
                    stack = []
                    pairs = {')': '(', ']': '[', '}': '{'}
                    ok = True
                    for ch in s:
                        if ch in '([{':
                            stack.append(ch)
                        elif ch in pairs:
                            if not stack or stack.pop() != pairs[ch]:
                                ok = False
                                break
                    if stack:
                        ok = False
                    print("%s" if ok else "%s")
                    """, yesToken, noToken);
        }

        // 5. FizzBuzz
        if (title.contains("fizzbuzz")) {
            return """
                    import sys
                    n = int(sys.stdin.read().strip())
                    out = []
                    for i in range(1, n + 1):
                        if i % 15 == 0:
                            out.append("FizzBuzz")
                        elif i % 3 == 0:
                            out.append("Fizz")
                        elif i % 5 == 0:
                            out.append("Buzz")
                        else:
                            out.append(str(i))
                    print("\\n".join(out))
                    """;
        }

        // 6. Binary Search
        if (title.contains("binary search") || title.contains("find index")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    target = data[1+n]
                    lo, hi = 0, n - 1
                    ans = -1
                    while lo <= hi:
                        mid = (lo + hi) // 2
                        if nums[mid] == target:
                            ans = mid
                            break
                        elif nums[mid] < target:
                            lo = mid + 1
                        else:
                            hi = mid - 1
                    if ans == -1 and target in nums:
                        ans = nums.index(target)
                    print(ans)
                    """;
        }

        // 7. Linear Search
        if (title.contains("linear search") || text.contains("locate a specific target")) {
            return String.format("""
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    target = data[1+n]
                    print("%s" if target in nums else "%s")
                    """, yesToken, noToken);
        }

        // 8. Merge Sorted / Merge Two Arrays
        if (title.contains("merge")) {
            boolean sortMerged = title.contains("sorted");
            if (sortMerged) {
                return """
                        import sys
                        data = list(map(int, sys.stdin.read().split()))
                        n1 = data[0]
                        a = data[1:1+n1]
                        n2 = data[1+n1]
                        b = data[2+n1:2+n1+n2]
                        i = j = 0
                        res = []
                        while i < n1 and j < n2:
                            if a[i] <= b[j]:
                                res.append(a[i]); i += 1
                            else:
                                res.append(b[j]); j += 1
                        res.extend(a[i:])
                        res.extend(b[j:])
                        print(res)
                        """;
            }
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n1 = data[0]
                    a = data[1:1+n1]
                    n2 = data[1+n1]
                    b = data[2+n1:2+n1+n2]
                    print(a + b)
                    """;
        }

        // 9. Count Even and Odd Numbers (returns "even odd")
        if (title.contains("even") && title.contains("odd") && (text.contains("array") || text.contains("collection"))) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    even_cnt = sum(1 for x in nums if x % 2 == 0)
                    odd_cnt = len(nums) - even_cnt
                    print(f"{even_cnt} {odd_cnt}")
                    """;
        }

        // 10. Check Even or Odd (single integer)
        if (title.contains("even") && title.contains("odd")) {
            return String.format("""
                    import sys
                    n = int(sys.stdin.read().strip())
                    print("%s" if n %% 2 == 0 else "%s")
                    """, evenToken, oddToken);
        }

        // 11. Count Even Numbers
        if (title.contains("count even")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    print(sum(1 for x in nums if x % 2 == 0))
                    """;
        }

        // 12. Count Odd Numbers
        if (title.contains("count odd")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    print(sum(1 for x in nums if x % 2 != 0))
                    """;
        }

        // 13. Sum of Even Numbers
        if (title.contains("sum") && title.contains("even")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    print(sum(x for x in nums if x % 2 == 0))
                    """;
        }

        // 14. Sum of Odd Numbers
        if (title.contains("sum") && title.contains("odd")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    print(sum(x for x in nums if x % 2 != 0))
                    """;
        }

        // 15. Count Zeros in Array
        if (title.contains("zero")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    print(sum(1 for x in nums if x == 0))
                    """;
        }

        // 16. Count Occurrences
        if (title.contains("occurrence")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    target = data[1+n]
                    print(nums.count(target))
                    """;
        }

        // 17. Check if Array is Sorted
        if (title.contains("sorted")) {
            return String.format("""
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    ok = all(nums[i] <= nums[i + 1] for i in range(len(nums) - 1))
                    print("%s" if ok else "%s")
                    """, yesToken, noToken);
        }

        // 18. Reverse Array
        if (title.contains("reverse") && title.contains("array")) {
            if (jsonListOutput) {
                return """
                        import sys
                        data = list(map(int, sys.stdin.read().split()))
                        n = data[0]
                        nums = data[1:1+n]
                        print(nums[::-1])
                        """;
            }
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    print(" ".join(map(str, nums[::-1])))
                    """;
        }

        // 19. Remove Duplicates
        if (title.contains("duplicate")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    seen = set()
                    res = []
                    for x in nums:
                        if x not in seen:
                            seen.add(x)
                            res.append(x)
                    print(res)
                    """;
        }

        // 20. Find Second Largest
        if (title.contains("second largest")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = sorted(set(data[1:1+n]), reverse=True)
                    print(nums[1] if len(nums) >= 2 else -1)
                    """;
        }

        // 21. Find Average
        if (title.contains("average")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    print(sum(nums) / len(nums) if nums else 0.0)
                    """;
        }

        // 22. Multiply All Elements
        if (title.contains("multiply")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    ans = 1
                    for x in nums:
                        ans *= x
                    print(ans)
                    """;
        }

        // 23. Sum of First N Natural Numbers
        if (title.contains("natural") || title.contains("first n")) {
            if (isEasy) {
                return """
                        import sys
                        n = int(sys.stdin.read().strip())
                        total = 0
                        for i in range(1, n + 1):
                            total += i
                        print(total)
                        """;
            }
            return """
                    import sys
                    n = int(sys.stdin.read().strip())
                    print(n * (n + 1) // 2)
                    """;
        }

        // 24. Sum of Array Elements
        if (title.contains("sum") && text.contains("array")) {
            if (isEasy) {
                return """
                        import sys
                        data = list(map(int, sys.stdin.read().split()))
                        n = data[0]
                        total = 0
                        for i in range(1, min(len(data), n + 1)):
                            total += data[i]
                        print(total)
                        """;
            }
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    print(sum(data[1:1+n]))
                    """;
        }

        // 25. Maximum Element in Array
        if (title.contains("max")) {
            if (isEasy) {
                // Easy AI writes a simple beginner loop; for all-negative inputs, initializing best=0 can be a classic beginner slip
                return """
                        import sys
                        data = list(map(int, sys.stdin.read().split()))
                        n = data[0]
                        nums = data[1:1+n]
                        best = nums[0] if len(nums) == 1 else 0
                        for x in nums:
                            if x > best:
                                best = x
                        print(best)
                        """;
            }
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    print(max(nums))
                    """;
        }

        // 26. Minimum Element in Array
        if (title.contains("min")) {
            return """
                    import sys
                    data = list(map(int, sys.stdin.read().split()))
                    n = data[0]
                    nums = data[1:1+n]
                    print(min(nums))
                    """;
        }

        // 27. Largest / Smallest Digit in a Number
        if (title.contains("largest digit")) {
            return """
                    import sys
                    s = str(abs(int(sys.stdin.read().strip())))
                    print(max(int(ch) for ch in s))
                    """;
        }
        if (title.contains("smallest digit")) {
            return """
                    import sys
                    s = str(abs(int(sys.stdin.read().strip())))
                    print(min(int(ch) for ch in s))
                    """;
        }

        // 28. Sum of Digits
        if (title.contains("sum of digits")) {
            return """
                    import sys
                    n = abs(int(sys.stdin.read().strip()))
                    print(sum(int(ch) for ch in str(n)))
                    """;
        }

        // 29. Count Digits
        if (title.contains("count digits")) {
            return """
                    import sys
                    n = abs(int(sys.stdin.read().strip()))
                    print(len(str(n)))
                    """;
        }

        // 30. Reverse a Number
        if (title.contains("reverse") && title.contains("number")) {
            return """
                    import sys
                    n = int(sys.stdin.read().strip())
                    sign = -1 if n < 0 else 1
                    rev = int(str(abs(n))[::-1])
                    print(sign * rev)
                    """;
        }

        // 31. Palindrome String
        if (title.contains("palindrome")) {
            return String.format("""
                    import sys
                    s = sys.stdin.read().strip()
                    print("%s" if s == s[::-1] else "%s")
                    """, yesToken, noToken);
        }

        // 32. Reverse String
        if (title.contains("reverse string")) {
            return """
                    import sys
                    s = sys.stdin.read().rstrip("\\r\\n")
                    print(s[::-1])
                    """;
        }

        // 33. Factorial
        if (title.contains("factorial")) {
            return """
                    import sys
                    n = int(sys.stdin.read().strip())
                    ans = 1
                    for i in range(2, n + 1):
                        ans *= i
                    print(ans)
                    """;
        }

        // 34. Fibonacci
        if (title.contains("fibonacci")) {
            return """
                    import sys
                    n = int(sys.stdin.read().strip())
                    if n <= 1:
                        print(n)
                    else:
                        a, b = 0, 1
                        for _ in range(2, n + 1):
                            a, b = b, a + b
                        print(b)
                    """;
        }

        // 35. Check Prime
        if (title.contains("prime")) {
            return String.format("""
                    import sys
                    n = int(sys.stdin.read().strip())
                    if n < 2:
                        print("%s")
                    else:
                        ok = all(n %% d != 0 for d in range(2, int(n ** 0.5) + 1))
                        print("%s" if ok else "%s")
                    """, noToken, yesToken, noToken);
        }

        // 36. Check Armstrong
        if (title.contains("armstrong")) {
            return String.format("""
                    import sys
                    s = sys.stdin.read().strip()
                    n = int(s)
                    p = len(s)
                    ok = sum(int(d) ** p for d in s) == n
                    print("%s" if ok else "%s")
                    """, yesToken, noToken);
        }

        // 37. Leap Year
        if (title.contains("leap")) {
            return String.format("""
                    import sys
                    y = int(sys.stdin.read().strip())
                    ok = (y %% 400 == 0) or (y %% 4 == 0 and y %% 100 != 0)
                    print("%s" if ok else "%s")
                    """, yesToken, noToken);
        }

        // 38. GCD / LCM / Power / Largest of Three / Swap / Positive-Negative
        if (title.contains("gcd")) {
            return """
                    import sys, math
                    a, b = map(int, sys.stdin.read().split())
                    print(math.gcd(a, b))
                    """;
        }
        if (title.contains("lcm")) {
            return """
                    import sys, math
                    a, b = map(int, sys.stdin.read().split())
                    print(abs(a * b) // math.gcd(a, b))
                    """;
        }
        if (title.contains("power")) {
            return """
                    import sys
                    a, b = map(int, sys.stdin.read().split())
                    print(pow(a, b))
                    """;
        }
        if (title.contains("largest of three")) {
            return """
                    import sys
                    print(max(map(int, sys.stdin.read().split())))
                    """;
        }
        if (title.contains("swap")) {
            return """
                    import sys
                    a, b = sys.stdin.read().split()
                    print(f"{b} {a}")
                    """;
        }
        if (title.contains("positive") || title.contains("negative")) {
            return """
                    import sys
                    n = int(sys.stdin.read().strip())
                    print("Positive" if n > 0 else ("Negative" if n < 0 else "Zero"))
                    """;
        }
        if (title.contains("square")) {
            return """
                    import sys
                    n = int(sys.stdin.read().strip())
                    print(n * n)
                    """;
        }
        if (title.contains("cube")) {
            return """
                    import sys
                    n = int(sys.stdin.read().strip())
                    print(n * n * n)
                    """;
        }
        if (title.contains("multiplication table")) {
            return """
                    import sys
                    n = int(sys.stdin.read().strip())
                    print(" ".join(str(n * i) for i in range(1, 11)))
                    """;
        }

        // 39. String helpers (vowels, anagram, substring, frequency, spaces, replace, remove, length, upper, lower)
        if (title.contains("vowel")) {
            return """
                    import sys
                    s = sys.stdin.read().strip()
                    print(sum(1 for c in s if c in "aeiouAEIOU"))
                    """;
        }
        if (title.contains("anagram")) {
            return String.format("""
                    import sys
                    lines = sys.stdin.read().splitlines()
                    a = lines[0].strip() if len(lines) > 0 else ""
                    b = lines[1].strip() if len(lines) > 1 else ""
                    print("%s" if sorted(a) == sorted(b) else "%s")
                    """, yesToken, noToken);
        }
        if (title.contains("substring")) {
            return String.format("""
                    import sys
                    lines = sys.stdin.read().splitlines()
                    a = lines[0] if len(lines) > 0 else ""
                    b = lines[1] if len(lines) > 1 else ""
                    print("%s" if b in a else "%s")
                    """, yesToken, noToken);
        }
        if (title.contains("frequency")) {
            return """
                    import sys
                    lines = sys.stdin.read().splitlines()
                    s = lines[0] if len(lines) > 0 else ""
                    ch = lines[1] if len(lines) > 1 else ""
                    print(s.count(ch))
                    """;
        }
        if (title.contains("count spaces")) {
            return """
                    import sys
                    s = sys.stdin.read().rstrip("\\r\\n")
                    print(s.count(" "))
                    """;
        }
        if (title.contains("remove spaces")) {
            return """
                    import sys
                    s = sys.stdin.read().rstrip("\\r\\n")
                    print(s.replace(" ", ""))
                    """;
        }
        if (title.contains("remove character")) {
            return """
                    import sys
                    lines = sys.stdin.read().splitlines()
                    s = lines[0] if len(lines) > 0 else ""
                    ch = lines[1] if len(lines) > 1 else ""
                    print(s.replace(ch, ""))
                    """;
        }
        if (title.contains("replace character")) {
            return """
                    import sys
                    lines = sys.stdin.read().splitlines()
                    s = lines[0] if len(lines) > 0 else ""
                    old = lines[1] if len(lines) > 1 else ""
                    new = lines[2] if len(lines) > 2 else ""
                    print(s.replace(old, new))
                    """;
        }
        if (title.contains("string length")) {
            return """
                    import sys
                    s = sys.stdin.read().rstrip("\\r\\n")
                    print(len(s))
                    """;
        }
        if (title.contains("uppercase")) {
            return """
                    import sys
                    print(sys.stdin.read().rstrip("\\r\\n").upper())
                    """;
        }
        if (title.contains("lowercase")) {
            return """
                    import sys
                    print(sys.stdin.read().rstrip("\\r\\n").lower())
                    """;
        }
        if (title.contains("first character")) {
            return """
                    import sys
                    s = sys.stdin.read().rstrip("\\r\\n")
                    print(s[0] if s else "")
                    """;
        }
        if (title.contains("last character")) {
            return """
                    import sys
                    s = sys.stdin.read().rstrip("\\r\\n")
                    print(s[-1] if s else "")
                    """;
        }

        // Fallback: generic starter/IO echo or sample-informed fallback without ever reading hidden cases
        throw new IllegalStateException("No matching problem solver strategy for: " + brief.title());
    }

    private String synthesizeJavaScript(
            String title, String text, AiProblemBrief brief, String difficulty,
            String yesToken, String noToken, String evenToken, String oddToken, boolean jsonListOutput) {
        // Basic JS synthesis for core problems; delegates to Python-equivalent logic in Node
        String py = synthesizePython(title, text, brief, difficulty, yesToken, noToken, evenToken, oddToken, jsonListOutput);
        if (title.contains("sum") && text.contains("array")) {
            return """
                    const fs = require('fs');
                    const data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
                    const n = data[0] || 0;
                    let sum = 0;
                    for (let i = 1; i <= n && i < data.length; i++) sum += data[i];
                    console.log(sum);
                    """;
        }
        if (title.contains("max")) {
            return """
                    const fs = require('fs');
                    const data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
                    const n = data[0] || 0;
                    const nums = data.slice(1, 1 + n);
                    console.log(Math.max(...nums));
                    """;
        }
        throw new IllegalStateException("JS synthesis fallback requested; use PYTHON for: " + (py.isEmpty() ? title : title));
    }

    private String synthesizeJava(
            String title, String text, AiProblemBrief brief, String difficulty,
            String yesToken, String noToken, String evenToken, String oddToken, boolean jsonListOutput) {
        if (title.contains("sum") && text.contains("array")) {
            return """
                    import java.util.*;
                    public class Solution {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            if (!sc.hasNextInt()) return;
                            int n = sc.nextInt();
                            long sum = 0;
                            for (int i = 0; i < n && sc.hasNextInt(); i++) sum += sc.nextInt();
                            System.out.println(sum);
                        }
                    }
                    """;
        }
        throw new IllegalStateException("Java synthesis not mapped for: " + brief.title());
    }

    private String synthesizeCpp(
            String title, String text, AiProblemBrief brief, String difficulty,
            String yesToken, String noToken, String evenToken, String oddToken, boolean jsonListOutput) {
        if (title.contains("sum") && text.contains("array")) {
            return """
                    #include <iostream>
                    using namespace std;
                    int main() {
                        int n;
                        if (!(cin >> n)) return 0;
                        long long sum = 0, x;
                        for (int i = 0; i < n && (cin >> x); i++) sum += x;
                        cout << sum << "\\n";
                        return 0;
                    }
                    """;
        }
        throw new IllegalStateException("C++ synthesis not mapped for: " + brief.title());
    }

    private String synthesizeC(
            String title, String text, AiProblemBrief brief, String difficulty,
            String yesToken, String noToken, String evenToken, String oddToken, boolean jsonListOutput) {
        if (title.contains("sum") && text.contains("array")) {
            return """
                    #include <stdio.h>
                    int main() {
                        int n;
                        if (scanf("%d", &n) != 1) return 0;
                        long long sum = 0, x;
                        for (int i = 0; i < n && scanf("%lld", &x) == 1; i++) sum += x;
                        printf("%lld\\n", sum);
                        return 0;
                    }
                    """;
        }
        throw new IllegalStateException("C synthesis not mapped for: " + brief.title());
    }

    private String detectYesToken(AiProblemBrief brief) {
        for (SampleCase sc : brief.sampleCases()) {
            String exp = sc.expected().trim();
            if ("YES".equals(exp) || "NO".equals(exp)) return "YES";
            if ("True".equals(exp) || "False".equals(exp)) return "True";
            if ("true".equals(exp) || "false".equals(exp)) return "true";
        }
        String out = brief.outputFormat();
        if (out.contains("YES")) return "YES";
        if (out.contains("True")) return "True";
        return "YES";
    }

    private String detectNoToken(AiProblemBrief brief, String yesToken) {
        return switch (yesToken) {
            case "True" -> "False";
            case "true" -> "false";
            default -> "NO";
        };
    }

    private String detectCaseToken(AiProblemBrief brief, String upper, String titleCase) {
        for (SampleCase sc : brief.sampleCases()) {
            String exp = sc.expected().trim();
            if (exp.equals(upper)) return upper;
            if (exp.equals(titleCase)) return titleCase;
        }
        return brief.outputFormat().contains(upper) ? upper : titleCase;
    }

    private boolean expectsJsonListOutput(AiProblemBrief brief) {
        for (SampleCase sc : brief.sampleCases()) {
            String exp = sc.expected().trim();
            if (exp.startsWith("[") && exp.endsWith("]")) return true;
        }
        return false;
    }

    private boolean containsAny(String haystack, String... needles) {
        for (String n : needles) {
            if (haystack.contains(n)) return true;
        }
        return false;
    }

    private String normalizeDifficulty(String difficulty) {
        if (difficulty == null || difficulty.isBlank()) return "Easy";
        return switch (difficulty.trim().toLowerCase(Locale.ROOT)) {
            case "medium" -> "Medium";
            case "hard" -> "Hard";
            default -> "Easy";
        };
    }

    private String normalizeLanguage(String language) {
        if (language == null || language.isBlank()) return "PYTHON";
        return switch (language.trim().toLowerCase(Locale.ROOT)) {
            case "java" -> "JAVA";
            case "javascript", "js", "node" -> "JAVASCRIPT";
            case "c" -> "C";
            case "cpp", "c++" -> "CPP";
            default -> "PYTHON";
        };
    }

    private String safe(String s) {
        return s == null ? "" : s;
    }
}
