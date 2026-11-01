package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.CvParsedDataResponse;
import com.example.jobportal.service.CvParsingService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.http.converter.StringHttpMessageConverter;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class CvParsingServiceImpl implements CvParsingService {

    // Giới hạn ký tự hợp lý để tránh quá tải token đầu vào
    private static final int MAX_CV_TEXT_LENGTH = 5000;

    // Bộ nhớ đệm (Cache) lưu kết quả phân tích: Tránh gọi lại AI nhiều lần cho cùng 1 CV
    private static final Map<Integer, CvParsedDataResponse> CV_CACHE = new ConcurrentHashMap<>();

    @Value("${ai.gemini.api-key:}")
    private String apiKey;

    @Value("${ai.gemini.model:gemini-3.5-flash-lite}")
    private String primaryModel;

    @Value("${ai.gemini.fallback-models:gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite}")
    private String fallbackModelsStr;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private final RestClient client = RestClient.builder()
            .requestFactory(new SimpleClientHttpRequestFactory() {{
                setConnectTimeout(4000);
                setReadTimeout(15000);
            }})
            .messageConverters(converters ->
                    converters.add(0, new StringHttpMessageConverter(StandardCharsets.UTF_8))
            )
            .build();

    /**
     * Cơ chế tự động giải quyết API Key an toàn: nạp từ @Value, System Property hoặc OS Environment
     */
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

        // 1. Kiểm tra cache: Nếu CV này đã được phân tích lúc Upload -> Trả kết quả ngay lập tức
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
                        CV_CACHE.put(textHash, parsed); // Lưu cache cho các lần xem tiếp theo
                        return parsed;
                    }
                }
            } catch (Exception e) {
                log.error("[Hirify AI CV Parser] Lỗi khi gọi model {}: {}", model, e.getMessage());
            }
        }

        return new CvParsedDataResponse();
    }

    /**
     * 2.1. System Prompt chuẩn hóa JSON theo yêu cầu
     */
    private String buildPrompt(String cvText) {
        return """
                Bạn là một chuyên gia HR AI phân tích CV tự động cho hệ thống tuyển dụng Hirify.
                Nhiệm vụ của bạn là đọc toàn bộ văn bản CV thô bên dưới, trích xuất dữ liệu và trả về MỘT CHUỖI JSON CHUẨN DUY NHẤT.
                
                CÁC QUY TẮC ÉP ĐỊNH DẠNG (STRICT RULES):
                1. CHỈ TRẢ VỀ DỮ LIỆU JSON NGUYÊN BẢN (RAW JSON).
                2. KHÔNG chèn thẻ markdown block như ```json hoặc ``` ở đầu/cuối.
                3. KHÔNG chèn bất kỳ lời chào, lời giải thích hay câu dẫn dắt nào khác.
                4. `experienceYears`: Kiểu số nguyên (Integer). Nếu không xác định được hoặc là sinh viên mới tốt nghiệp thì ghi là 0.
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

        // CẤU HÌNH TỐI ƯU SIÊU TỐC:
        // 1. responseMimeType: application/json -> ép sinh JSON trực tiếp không qua markdown
        // 2. thinkingBudget: 0 -> tắt cơ chế suy nghĩ ngầm gây chậm 30-40s
        Map<String, Object> generationConfig = new HashMap<>();
        generationConfig.put("responseMimeType", "application/json");
        generationConfig.put("temperature", 0.1);
        generationConfig.put("maxOutputTokens", 1200);
        generationConfig.put("thinkingConfig", Map.of("thinkingBudget", 0));

        Map<String, Object> body = Map.of(
                "contents", List.of(
                        Map.of("role", "user", "parts", List.of(Map.of("text", prompt)))
                ),
                "generationConfig", generationConfig
        );

        JsonNode response = client.post()
                .uri(uri)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(JsonNode.class);

        if (response != null) {
            JsonNode parts = response.path("candidates").path(0).path("content").path("parts");
            if (parts.isArray() && parts.size() > 0) {
                return parts.get(0).path("text").asText();
            }
        }
        return null;
    }

    private CvParsedDataResponse parseJsonToResponse(String rawText) {
        try {
            String cleanJson = rawText.trim();
            if (cleanJson.startsWith("```json")) {
                cleanJson = cleanJson.substring(7);
            }
            if (cleanJson.startsWith("```")) {
                cleanJson = cleanJson.substring(3);
            }
            if (cleanJson.endsWith("```")) {
                cleanJson = cleanJson.substring(0, cleanJson.length() - 3);
            }
            cleanJson = cleanJson.trim();

            CvParsedDataResponse parsed = objectMapper.readValue(cleanJson, CvParsedDataResponse.class);
            if (parsed.getExtractedSkills() != null && (parsed.getSkills() == null || parsed.getSkills().isEmpty())) {
                parsed.setSkills(parsed.getExtractedSkills());
            } else if (parsed.getSkills() != null && (parsed.getExtractedSkills() == null || parsed.getExtractedSkills().isEmpty())) {
                parsed.setExtractedSkills(parsed.getSkills());
            }
            return parsed;
        } catch (Exception e) {
            log.error("[Hirify AI CV Parser] Lỗi parse JSON phản hồi từ Gemini: {}", e.getMessage());
            return new CvParsedDataResponse();
        }
    }
}