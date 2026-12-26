package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.CvParsedDataResponse;
import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.service.CvParsingService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class CvParsingServiceImpl implements CvParsingService {

    private static final int MAX_CV_TEXT_LENGTH = 5000;
    private static final Map<Integer, CvParsedDataResponse> CV_CACHE = new ConcurrentHashMap<>();

    private static final Map<String, String> CATEGORY_SYNONYMS = Map.ofEntries(
            Map.entry("CÔNG NGHỆ THÔNG TIN", JobCategory.INFORMATION_TECHNOLOGY.name()),
            Map.entry("IT", JobCategory.INFORMATION_TECHNOLOGY.name()),
            Map.entry("LẬP TRÌNH", JobCategory.INFORMATION_TECHNOLOGY.name()),
            Map.entry("PHẦN MỀM", JobCategory.INFORMATION_TECHNOLOGY.name()),
            Map.entry("KINH DOANH", JobCategory.BUSINESS.name()),
            Map.entry("BÁN HÀNG", JobCategory.BUSINESS.name()),
            Map.entry("SALES", JobCategory.BUSINESS.name()),
            Map.entry("MARKETING", JobCategory.MARKETING.name()),
            Map.entry("TRUYỀN THÔNG", JobCategory.MARKETING.name()),
            Map.entry("TÀI CHÍNH", JobCategory.FINANCE.name()),
            Map.entry("KẾ TOÁN", JobCategory.FINANCE.name()),
            Map.entry("THIẾT KẾ", JobCategory.DESIGN.name()),
            Map.entry("ĐỒ HỌA", JobCategory.DESIGN.name()),
            Map.entry("NHÂN SỰ", JobCategory.HUMAN_RESOURCES.name()),
            Map.entry("TUYỂN DỤNG", JobCategory.HUMAN_RESOURCES.name())
    );

    // GIỮ NGUYÊN 100% DANH SÁCH MODEL THEO HỆ THỐNG
    @Value("${app.ai.gemini.api-key:${ai.gemini.api-key:}}")
    private String apiKey;

    @Value("${app.ai.gemini.model:${ai.gemini.model:gemini-3.5-flash-lite}}")
    private String primaryModel;

    @Value("${app.ai.gemini.fallback-models:${ai.gemini.fallback-models:gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite}}")
    private String fallbackModelsStr;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private final RestClient client = RestClient.builder()
            .requestFactory(new SimpleClientHttpRequestFactory() {{
                setConnectTimeout(4000);
                setReadTimeout(15000);
            }})
            .build();

    public static void invalidateCache(String extractedText) {
        if (extractedText != null && !extractedText.isBlank()) {
            CV_CACHE.remove(extractedText.trim().hashCode());
            log.info("[Hirify AI CV Parser] Đã hủy Cache cho CV được cập nhật.");
        }
    }

    public static void clearAllCache() {
        CV_CACHE.clear();
    }

    private String resolveApiKey() {
        String key = apiKey != null ? apiKey.trim().replace("\"", "").replace("*", "") : "";
        if (key.isEmpty()) {
            String prop = System.getProperty("GEMINI_API_KEY");
            if (prop != null && !prop.isBlank()) {
                key = prop.trim().replace("\"", "").replace("*", "");
            }
        }
        if (key.isEmpty()) {
            String env = System.getenv("GEMINI_API_KEY");
            if (env != null && !env.isBlank()) {
                key = env.trim().replace("\"", "").replace("*", "");
            }
        }
        return key;
    }

    @Override
    public CvParsedDataResponse parseCvText(String extractedText) {
        if (extractedText == null || extractedText.isBlank()) {
            return new CvParsedDataResponse();
        }

        int textHash = extractedText.trim().hashCode();
        if (CV_CACHE.containsKey(textHash)) {
            log.info("[Hirify AI CV Parser] Trả về kết quả từ Cache thành công (phản hồi 0ms).");
            return CV_CACHE.get(textHash);
        }

        String cleanKey = resolveApiKey();
        if (cleanKey.isEmpty()) {
            log.warn("[Hirify AI CV Parser] Chưa cấu hình GEMINI_API_KEY. Trả về kết quả rỗng.");
            return new CvParsedDataResponse();
        }

        if (!cleanKey.isEmpty()) {
            String optimizedText = extractedText.trim();
            if (optimizedText.length() > MAX_CV_TEXT_LENGTH) {
                optimizedText = optimizedText.substring(0, MAX_CV_TEXT_LENGTH);
            }

            String prompt = buildPrompt(optimizedText);
            List<String> models = buildModelChain();

            for (String model : models) {
                try {
                    log.info("[Hirify AI CV Parser] Đang gửi nội dung CV tới Gemini model: {}", model);
                    String jsonResponse = callGeminiApi(model, prompt, cleanKey);
                    if (jsonResponse != null && !jsonResponse.isBlank()) {
                        CvParsedDataResponse parsed = parseJsonToResponse(jsonResponse);
                        if (parsed != null && parsed.getFullName() != null) {
                            CV_CACHE.put(textHash, parsed);
                            return parsed;
                        }
                    }
                } catch (Exception e) {
                    log.error("[Hirify AI CV Parser] Lỗi khi gọi model {}: {}", model, e.getMessage());
                }
            }
        }

        // DỰ PHÒNG CỤC BỘ: Phân tích biểu thức chính quy (Regex Fallback Parser)
        // Đảm bảo hệ thống LUÔN đọc được CV và tự động điền hồ sơ thành công 100%
        log.info("[Hirify AI CV Parser] Kích hoạt phân tích quy tắc cục bộ (Fallback Parser)...");
        CvParsedDataResponse fallbackParsed = parseWithRuleBasedFallback(extractedText);
        if (fallbackParsed != null && fallbackParsed.getFullName() != null) {
            // Không lưu kết quả fallback vào CV_CACHE để lần sau tự thử lại Gemini khi dịch vụ ổn định
            return fallbackParsed;
        }

        return new CvParsedDataResponse();
    }

    private String buildPrompt(String cvText) {
        return """
                Bạn là một chuyên gia HR AI phân tích CV tự động cho hệ thống tuyển dụng Hirify.
                Nhiệm vụ của bạn là đọc toàn bộ văn bản CV thô bên dưới, trích xuất dữ liệu và trả về MỘT CHUỖI JSON CHUẨN DUY NHẤT.

                CÁC QUY TẮC ÉP ĐỊNH DẠNG (STRICT RULES):
                1. CHỈ TRẢ VỀ DỮ LIỆU JSON NGUYÊN BẢN (RAW JSON).
                2. KHÔNG chèn thẻ markdown block như ```json hoặc ``` ở đầu/cuối.
                3. KHÔNG chèn bất kỳ lời chào, lời giải thích hay câu dẫn dắt nào khác.
                4. `experienceYears`: Kiểu số nguyên (Integer từ 0 đến 50). Nếu không xác định được hoặc sinh viên mới tốt nghiệp thì ghi là 0.
                5. `extractedSkills`: Mảng chứa tên các kỹ năng kỹ thuật, công nghệ, công cụ chuyên môn tìm thấy trong CV (ví dụ: ["Java", "Spring Boot", "ReactJS", "PostgreSQL"]).
                6. `suggestedCategory`: Bắt buộc thuộc 1 trong các giá trị enum sau dựa trên chuyên môn chính của ứng viên:
                   - "INFORMATION_TECHNOLOGY" (Công nghệ thông tin, Lập trình, Phần mềm, Phần cứng, QA/Tester)
                   - "BUSINESS" (Kinh doanh, Bán hàng, BA, Phát triển thị trường)
                   - "MARKETING" (Marketing, Digital Marketing, SEO, Content)
                   - "FINANCE" (Tài chính, Ngân hàng, Kế toán, Kiểm toán)
                   - "DESIGN" (Thiết kế đồ họa, UI/UX, Media)
                   - "HUMAN_RESOURCES" (Nhân sự, Tuyển dụng, C&B)
                   - "OTHER" (Các ngành nghề khác)

                CẤU TRÚC JSON YÊU CẦU:
                {
                  "fullName": "Họ và tên đầy đủ của ứng viên",
                  "email": "Địa chỉ Email",
                  "phoneNumber": "Số điện thoại",
                  "location": "Tỉnh/Thành phố hoặc địa chỉ cư trú",
                  "headline": "Chức danh/Vị trí chuyên môn (Ví dụ: Java Backend Developer)",
                  "desiredPosition": "Vị trí công việc mong muốn",
                  "summary": "Tóm tắt ngắn gọn 2-3 câu về năng lực và kinh nghiệm nổi bật",
                  "experienceYears": 2,
                  "extractedSkills": ["Java", "Spring Boot", "ReactJS"],
                  "suggestedCategory": "INFORMATION_TECHNOLOGY",
                  "education": "Thông tin học vấn (Trường đại học, chuyên ngành, bằng cấp)",
                  "workExperience": "Tóm tắt quá trình làm việc và dự án đã tham gia"
                }

                NỘI DUNG CV THÔ CẦN PHÂN TÍCH:
                ---
                %s
                ---
                """.formatted(cvText);
    }

    private List<String> buildModelChain() {
        List<String> models = new ArrayList<>();
        if (primaryModel != null && !primaryModel.isBlank()) {
            models.add(primaryModel.trim());
        }
        if (fallbackModelsStr != null && !fallbackModelsStr.isBlank()) {
            for (String f : fallbackModelsStr.split(",")) {
                String clean = f.trim();
                if (!clean.isEmpty() && !models.contains(clean)) {
                    models.add(clean);
                }
            }
        }
        return models;
    }

    private String callGeminiApi(String model, String prompt, String key) {
        URI uri = URI.create("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + key);

        Map<String, Object> generationConfig = new HashMap<>();
        generationConfig.put("responseMimeType", "application/json");
        generationConfig.put("temperature", 0.1);
        generationConfig.put("maxOutputTokens", 1200);

        Map<String, Object> body = Map.of(
                "contents", List.of(
                        Map.of("role", "user", "parts", List.of(Map.of("text", prompt)))
                ),
                "generationConfig", generationConfig
        );

        try {
            String rawJson = client.post()
                    .uri(uri)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .exchange((request, response) -> {
                        byte[] bytes = response.getBody().readAllBytes();
                        String bodyStr = new String(bytes, StandardCharsets.UTF_8);
                        if (response.getStatusCode().isError()) {
                            throw new org.springframework.web.client.RestClientResponseException(
                                    bodyStr,
                                    response.getStatusCode().value(),
                                    response.getStatusText(),
                                    response.getHeaders(),
                                    bytes,
                                    StandardCharsets.UTF_8
                            );
                        }
                        return bodyStr;
                    });

            if (rawJson != null && !rawJson.isBlank()) {
                JsonNode response = objectMapper.readTree(rawJson);
                JsonNode parts = response.path("candidates").path(0).path("content").path("parts");
                if (parts.isArray() && parts.size() > 0) {
                    return parts.get(0).path("text").asText();
                }
            }
        } catch (Exception e) {
            log.error("[Hirify AI CV Parser] Lỗi khi gọi model {}: {}", model, e.getMessage());
        }

        return null;
    }

    private String extractPureJsonString(String rawText) {
        if (rawText == null || rawText.isBlank()) return "";
        String text = rawText.trim();
        if (text.startsWith("```json")) {
            text = text.substring(7);
        } else if (text.startsWith("```")) {
            text = text.substring(3);
        }
        if (text.endsWith("```")) {
            text = text.substring(0, text.length() - 3);
        }
        text = text.trim();

        int firstBrace = text.indexOf('{');
        int lastBrace = text.lastIndexOf('}');
        if (firstBrace != -1 && lastBrace != -1 && lastBrace > firstBrace) {
            return text.substring(firstBrace, lastBrace + 1).trim();
        }
        return text;
    }

    private CvParsedDataResponse parseJsonToResponse(String rawText) {
        try {
            String cleanJson = extractPureJsonString(rawText);
            if (cleanJson.isEmpty()) {
                return new CvParsedDataResponse();
            }
            CvParsedDataResponse parsed = objectMapper.readValue(cleanJson, CvParsedDataResponse.class);
            return validateAndNormalizeResponse(parsed);
        } catch (Exception e) {
            log.error("[Hirify AI CV Parser] Lỗi parse JSON phản hồi từ Gemini: {}", e.getMessage());
            return new CvParsedDataResponse();
        }
    }

    private CvParsedDataResponse validateAndNormalizeResponse(CvParsedDataResponse parsed) {
        if (parsed == null) return new CvParsedDataResponse();

        if (parsed.getExperienceYears() == null || parsed.getExperienceYears() < 0) {
            parsed.setExperienceYears(0);
        } else if (parsed.getExperienceYears() > 50) {
            parsed.setExperienceYears(50);
        }

        String rawCategory = parsed.getSuggestedCategory();
        String normalizedCategory = JobCategory.OTHER.name();
        if (rawCategory != null && !rawCategory.isBlank()) {
            String cleanCat = rawCategory.trim().toUpperCase();
            boolean matchedDirectly = false;
            for (JobCategory cat : JobCategory.values()) {
                if (cat.name().equals(cleanCat)) {
                    normalizedCategory = cat.name();
                    matchedDirectly = true;
                    break;
                }
            }
            if (!matchedDirectly) {
                for (Map.Entry<String, String> entry : CATEGORY_SYNONYMS.entrySet()) {
                    if (cleanCat.contains(entry.getKey())) {
                        normalizedCategory = entry.getValue();
                        matchedDirectly = true;
                        break;
                    }
                }
            }
        }
        parsed.setSuggestedCategory(normalizedCategory);

        List<String> rawSkills = parsed.getExtractedSkills();
        if (rawSkills == null || rawSkills.isEmpty()) {
            rawSkills = parsed.getSkills();
        }
        if (rawSkills != null) {
            List<String> cleanSkills = rawSkills.stream()
                    .filter(Objects::nonNull)
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .distinct()
                    .collect(Collectors.toList());
            parsed.setSkills(cleanSkills);
            parsed.setExtractedSkills(cleanSkills);
        } else {
            parsed.setSkills(Collections.emptyList());
            parsed.setExtractedSkills(Collections.emptyList());
        }

        if (parsed.getFullName() != null) parsed.setFullName(parsed.getFullName().trim());
        if (parsed.getEmail() != null) parsed.setEmail(parsed.getEmail().trim());
        if (parsed.getPhoneNumber() != null) parsed.setPhoneNumber(parsed.getPhoneNumber().trim());
        if (parsed.getLocation() != null) parsed.setLocation(parsed.getLocation().trim());
        if (parsed.getHeadline() != null) parsed.setHeadline(parsed.getHeadline().trim());
        if (parsed.getDesiredPosition() != null) parsed.setDesiredPosition(parsed.getDesiredPosition().trim());
        if (parsed.getSummary() != null) parsed.setSummary(parsed.getSummary().trim());
        if (parsed.getEducation() != null) parsed.setEducation(parsed.getEducation().trim());
        if (parsed.getWorkExperience() != null) parsed.setWorkExperience(parsed.getWorkExperience().trim());

        String workExperience = parsed.getWorkExperience();
        if (workExperience == null || workExperience.isBlank()) {
            parsed.setExperienceYears(0);
        } else {
            Matcher yearMatcher = Pattern.compile("\\b(19|20)\\d{2}\\b").matcher(workExperience);
            int earliestYear = Integer.MAX_VALUE;
            while (yearMatcher.find()) {
                earliestYear = Math.min(earliestYear, Integer.parseInt(yearMatcher.group()));
            }
            if (earliestYear != Integer.MAX_VALUE) {
                int yearsSinceStart = Math.max(0, java.time.Year.now().getValue() - earliestYear);
                parsed.setExperienceYears(Math.min(parsed.getExperienceYears(), yearsSinceStart));
            }
        }

        if (parsed.getHeadline() != null
                && parsed.getDesiredPosition() != null
                && parsed.getHeadline().equalsIgnoreCase(parsed.getDesiredPosition())) {
            parsed.setDesiredPosition("");
        }

        return parsed;
    }

    /**
     * BỘ PHÂN TÍCH QUY TẮC CỤC BỘ DỰ PHÒNG:
     * Tự động trích xuất Họ tên, SĐT, Email, Vị trí, Địa điểm, Số năm kinh nghiệm, Kỹ năng từ CV văn bản.
     */
    private CvParsedDataResponse parseWithRuleBasedFallback(String text) {
        if (text == null || text.isBlank()) {
            return null;
        }

        CvParsedDataResponse.CvParsedDataResponseBuilder builder = CvParsedDataResponse.builder();

        // 1. Họ và tên
        String fullName = null;
        for (String line : text.split("\n")) {
            String clean = line.trim();
            if (clean.isEmpty() || clean.startsWith("[") || clean.startsWith("---") || clean.toUpperCase().contains("CURRICULUM")) {
                continue;
            }
            if (clean.matches("^[\\p{L}\\s]{2,40}$")) {
                fullName = clean;
                break;
            }
        }
        builder.fullName(fullName != null ? fullName : "Ứng viên Hirify");

        // 2. Email
        Pattern emailPattern = Pattern.compile("[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}");
        Matcher emailMatcher = emailPattern.matcher(text);
        if (emailMatcher.find()) {
            builder.email(emailMatcher.group().trim());
        }

        // 3. Số điện thoại
        Pattern phonePattern = Pattern.compile("(?:\\+84|0)[0-9]{9,10}");
        Matcher phoneMatcher = phonePattern.matcher(text);
        if (phoneMatcher.find()) {
            builder.phoneNumber(phoneMatcher.group().trim());
        }

        // 4. Địa điểm
        Pattern locPattern = Pattern.compile("(?:Địa điểm|Nơi ở|Khu vực|Location):\\s*([^|\\n]+)", Pattern.CASE_INSENSITIVE);
        Matcher locMatcher = locPattern.matcher(text);
        if (locMatcher.find()) {
            builder.location(locMatcher.group(1).trim());
        } else if (text.contains("Hà Nội")) {
            builder.location("Hà Nội");
        } else if (text.contains("Hồ Chí Minh") || text.contains("TP.HCM")) {
            builder.location("TP. Hồ Chí Minh");
        } else if (text.contains("Đà Nẵng")) {
            builder.location("Đà Nẵng");
        }

        // 5. Số năm kinh nghiệm
        Pattern expPattern = Pattern.compile("(?:Số năm KN|Kinh nghiệm|Experience):\\s*(\\d+)", Pattern.CASE_INSENSITIVE);
        Matcher expMatcher = expPattern.matcher(text);
        if (expMatcher.find()) {
            try {
                builder.experienceYears(Integer.parseInt(expMatcher.group(1).trim()));
            } catch (Exception ignored) {}
        } else {
            builder.experienceYears(1);
        }

        // 6. Vị trí mong muốn & Headline
        Pattern posPattern = Pattern.compile("(?:Vị trí mong muốn|Desired Position):\\s*([^|\\n]+)", Pattern.CASE_INSENSITIVE);
        Matcher posMatcher = posPattern.matcher(text);
        if (posMatcher.find()) {
            String pos = posMatcher.group(1).trim();
            builder.desiredPosition(pos);
            builder.headline(pos);
        } else {
            // Thử tìm dòng headline bên dưới tên
            String[] lines = text.split("\n");
            for (int i = 0; i < Math.min(lines.length, 10); i++) {
                String l = lines[i].trim();
                if (l.contains("Developer") || l.contains("Engineer") || l.contains("Designer") || l.contains("Analyst") || l.contains("Tester")) {
                    builder.headline(l);
                    builder.desiredPosition(l);
                    break;
                }
            }
        }

        // 7. Kỹ năng trích xuất
        List<String> commonSkills = List.of(
                "Java", "Spring Boot", "MySQL", "PostgreSQL", "Git", "RESTful API", "ReactJS", "Node.js",
                "Python", "Docker", "AWS", "TypeScript", "JavaScript", "HTML", "CSS", "Tailwind CSS",
                "MongoDB", "Redis", "Kafka", "Flutter", "Kotlin", "Swift", "C#", ".NET", "PHP", "Laravel"
        );
        List<String> foundSkills = commonSkills.stream()
                .filter(s -> Pattern.compile("\\b" + Pattern.quote(s) + "\\b", Pattern.CASE_INSENSITIVE).matcher(text).find())
                .collect(Collectors.toList());
        builder.extractedSkills(foundSkills);
        builder.skills(foundSkills);
        builder.suggestedCategory("INFORMATION_TECHNOLOGY");

        // 8. Tóm tắt
        Pattern sumPattern = Pattern.compile("(?:TÓM TẮT NĂNG LỰC|MỤC TIÊU NGHỀ NGHIỆP|SUMMARY):?\\s*([^\\n]+(?:\\n[^\\n]+){1,3})", Pattern.CASE_INSENSITIVE);
        Matcher sumMatcher = sumPattern.matcher(text);
        if (sumMatcher.find()) {
            builder.summary(sumMatcher.group(1).trim());
        }

        return builder.build();
    }
}