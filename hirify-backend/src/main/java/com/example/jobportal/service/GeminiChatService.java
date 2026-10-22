package com.example.jobportal.service;

import com.example.jobportal.entity.ChatSession;
import com.example.jobportal.repository.ChatSessionRepository;
import com.example.jobportal.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.http.converter.StringHttpMessageConverter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings({"null", "unchecked"})
public class GeminiChatService {

    @Value("${ai.gemini.api-key:}")
    private String apikey;

    // Cập nhật model chính sang gemini-3.8-flash
    @Value("${ai.gemini.model:gemini-3.8-flash}")
    private String primaryModel;

    // Cập nhật danh sách model dự phòng mới
    @Value("${ai.gemini.fallback-models:gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite}")
    private String fallbackModelsStr;

    @Value("${ai.openai.api-key:}")
    private String openAiApiKey;

    @Value("${ai.openai.model:gpt-3.5-turbo}")
    private String openAiModel;

    private final RestClient client = RestClient.builder()
            .requestFactory(new SimpleClientHttpRequestFactory() {{
                setConnectTimeout(8000);
                setReadTimeout(25000);
            }})
            .messageConverters(converters ->
                    converters.add(0, new StringHttpMessageConverter(StandardCharsets.UTF_8))
            )
            .build();

    private final ChatSessionRepository chatSessionRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public String chat(String message, boolean recruiter, String userEmail) {
        String cleanGeminiKey = cleanKey(apikey);
        String cleanOpenAiKey = cleanKey(openAiApiKey);

        if (cleanGeminiKey.isEmpty() && cleanOpenAiKey.isEmpty()) {
            System.err.println("[Hirify AI] LỖI: Chưa có API Key hợp lệ trong .env.local hoặc application.yml!");
            return "Chưa cấu hình GEMINI_API_KEY trong file .env.local. Vui lòng kiểm tra lại cấu hình API Key.";
        }

        String systemPrompt = recruiter ? """
                Bạn là Hirify AI, trợ lý tuyển dụng của nền tảng Hirify.
                Nhiệm vụ:
                - Hỗ trợ viết và tối ưu mô tả công việc (JD).
                - Tư vấn tuyển dụng, kỹ năng và yêu cầu vị trí.
                - Gợi ý câu hỏi phỏng vấn và cách đánh giá ứng viên.
                - Hướng dẫn quy trình tuyển dụng chuyên nghiệp.
                Trả lời bằng tiếng Việt, tự nhiên, rõ ràng và đúng trọng tâm.
                Không bịa thông tin công ty hoặc hồ sơ ứng viên.
                Không đưa ra quyết định tuyển dụng thay con người.
                """ : """
                Bạn là Hirify AI, trợ lý nghề nghiệp của nền tảng Hirify.
                Nhiệm vụ:
                - Tư vấn viết và cải thiện CV.
                - Định hướng nghề nghiệp và lộ trình học tập.
                - Gợi ý kỹ năng cần bổ sung.
                - Hướng dẫn tìm việc và chuẩn bị phỏng vấn.
                Trả lời bằng tiếng Việt, tự nhiên, rõ ràng và thân thiện.
                Không bịa thông tin CV hoặc việc làm cụ thể.
                Nếu chưa được cung cấp hồ sơ, hãy hỏi người dùng.
                """;

        String reply = callAlWithMultiModelFallback(message, systemPrompt, cleanGeminiKey, cleanOpenAiKey);
        saveChatSession(userEmail, message, reply);
        return reply;
    }

    private String cleanKey(String rawKey) {
        if (rawKey == null) return "";
        return rawKey.trim().replace("\"", "").replace("'", "");
    }

    private String callAlWithMultiModelFallback(String message, String systemPrompt, String cleanGeminiKey, String cleanOpenAiKey) {
        List<String> modelChain = buildModelChain();
        List<String> errorLogs = new ArrayList<>();

        if (!cleanGeminiKey.isEmpty()) {
            for (String targetModel : modelChain) {
                try {
                    System.out.println("[Hirify AI] Đang gửi yêu cầu tới model Gemini: " + targetModel);
                    String response = executeGeminiRequest(targetModel, systemPrompt, message, cleanGeminiKey);
                    if (response != null && !response.isBlank()) {
                        System.out.println("[Hirify AI] Nhận phản hồi thành công từ model: " + targetModel);
                        return response;
                    }
                } catch (RestClientResponseException e) {
                    String err = "Model [" + targetModel + "] HTTP " + e.getStatusCode().value() + ": " + e.getResponseBodyAsString();
                    System.err.println("[Hirify AI] " + err);
                    errorLogs.add(err);
                } catch (Exception e) {
                    String err = "Model [" + targetModel + "] Lỗi kết nối: " + e.getMessage();
                    System.err.println("[Hirify AI] " + err);
                    errorLogs.add(err);
                }
            }
        } else {
            System.err.println("[Hirify AI] GEMINI_API_KEY đang trống.");
        }

        if (!cleanOpenAiKey.isEmpty()) {
            try {
                System.out.println("[Hirify AI] Đang thử gửi sang OpenAI dự phòng...");
                String openAiResponse = executeOpenAiRequest(systemPrompt, message, cleanOpenAiKey);
                if (openAiResponse != null && !openAiResponse.isBlank()) {
                    return openAiResponse;
                }
            } catch (Exception e) {
                System.err.println("[Hirify AI] OpenAI dự phòng gặp sự cố: " + e.getMessage());
                errorLogs.add("OpenAI: " + e.getMessage());
            }
        }

        // Báo rõ lỗi thực tế ra giao diện để xử lý ngay thay vì thông báo chung chung
        if (!errorLogs.isEmpty()) {
            String combined = String.join(" | ", errorLogs);
            if (combined.contains("429") || combined.contains("RESOURCE_EXHAUSTED")) {
                return "API Gemini của bạn đã tạm thời hết lượt gọi miễn phí (Quota 429). Vui lòng đợi 1 phút hoặc tạo API Key mới từ Google AI Studio.";
            }
            if (combined.contains("API_KEY_INVALID") || combined.contains("400") || combined.contains("403")) {
                return "Lỗi khóa API: Khóa GEMINI_API_KEY không hợp lệ hoặc chưa được kích hoạt trên Google AI Studio. Chi tiết: " + errorLogs.get(0);
            }
            if (combined.contains("404") || combined.contains("NOT_FOUND")) {
                return "Lỗi mô hình: Mô hình Gemini cấu hình không tồn tại hoặc đã ngừng hỗ trợ (HTTP 404). Vui lòng kiểm tra lại cấu hình gemini-3.8-flash hoặc gemini-3.5-flash-lite. Chi tiết: " + errorLogs.get(0);
            }
            return "Không thể kết nối tới Google Gemini. Chi tiết lỗi hệ thống: " + errorLogs.get(0);
        }

        return "Hệ thống AI hiện đang tiếp nhận lượng truy cập cao trên tất cả các luồng xử lý. Vui lòng thử lại sau vài giây.";
    }

    private List<String> buildModelChain() {
        List<String> models = new ArrayList<>();
        if (primaryModel != null && !primaryModel.isBlank()) {
            models.add(primaryModel.trim());
        }
        if (fallbackModelsStr != null && !fallbackModelsStr.isBlank()) {
            String[] fallbacks = fallbackModelsStr.split(",");
            for (String f : fallbacks) {
                String clean = f.trim();
                if (!clean.isEmpty() && !models.contains(clean)) {
                    models.add(clean);
                }
            }
        }
        return models;
    }

    private String executeGeminiRequest(String targetModel, String systemPrompt, String message, String key) {
        // Gom system prompt và message vào payload dạng contents tiêu chuẩn để tương thích 100% tất cả các model
        String combinedPrompt = systemPrompt + "\n\n---\nNgười dùng: " + message;
        Map<String, Object> body = Map.of(
                "contents", List.of(
                        Map.of("role", "user", "parts", List.of(Map.of("text", combinedPrompt)))
                )
        );

        int maxAttempts = 2;
        long backoffMs = 1000;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                // Dùng URI.create để tránh việc Spring phân tích nhầm dấu hai chấm ':generateContent' thành URI template
                URI targetUri = URI.create("https://generativelanguage.googleapis.com/v1beta/models/" + targetModel + ":generateContent?key=" + key);

                JsonNode response = client.post()
                        .uri(targetUri)
                        .header("x-goog-api-key", key)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(JsonNode.class);

                if (response != null) {
                    JsonNode parts = response.path("candidates").path(0).path("content").path("parts");
                    if (parts.isArray() && parts.size() > 0) {
                        StringBuilder answer = new StringBuilder();
                        for (JsonNode part : parts) {
                            if (!part.path("thought").asBoolean(false) && part.has("text")) {
                                answer.append(part.path("text").asText());
                            }
                        }
                        if (answer.length() > 0 && !answer.toString().isBlank()) {
                            return answer.toString().trim();
                        }
                    } else {
                        System.err.println("[Hirify AI] Model " + targetModel + " trả về rỗng (có thể bị bộ lọc an toàn chặn): " + response);
                    }
                }
            } catch (RestClientResponseException e) {
                int status = e.getStatusCode().value();
                if ((status == 503 || status == 429) && attempt < maxAttempts) {
                    try {
                        Thread.sleep(backoffMs);
                        backoffMs *= 2;
                    } catch (InterruptedException ignored) {
                        Thread.currentThread().interrupt();
                    }
                    continue;
                }
                throw e;
            } catch (Exception e) {
                if (attempt < maxAttempts) {
                    try {
                        Thread.sleep(backoffMs);
                    } catch (InterruptedException ignored) {
                        Thread.currentThread().interrupt();
                    }
                    continue;
                }
                throw e;
            }
        }
        return null;
    }

    private String executeOpenAiRequest(String systemPrompt, String message, String key) {
        Map<String, Object> body = Map.of(
                "model", openAiModel,
                "messages", List.of(
                        Map.of("role", "system", "content", systemPrompt),
                        Map.of("role", "user", "content", message)
                )
        );

        JsonNode response = client.post()
                .uri(URI.create("https://api.openai.com/v1/chat/completions"))
                .header("Authorization", "Bearer " + key)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(JsonNode.class);

        if (response != null) {
            JsonNode content = response.path("choices").path(0).path("message").path("content");
            if (content.isTextual()) {
                return content.asText().trim();
            }
        }
        return null;
    }

    public String chat(String message, boolean recruiter) {
        return chat(message, recruiter, null);
    }

    @Transactional
    public void saveChatSession(String userEmail, String userMessage, String aiReply) {
        if (userEmail == null || userEmail.isBlank()) return;

        userRepository.findByEmail(userEmail).ifPresent(user -> {
            ChatSession session = chatSessionRepository.findFirstByUserIdOrderByUpdatedAtDesc(user.getId())
                    .orElseGet(() -> ChatSession.builder()
                            .user(user)
                            .title(userMessage.length() > 50 ? userMessage.substring(0, 47) + "..." : userMessage)
                            .messages("[]")
                            .build());

            try {
                List<Map<String, String>> history = new ArrayList<>();
                if (session.getMessages() != null && !session.getMessages().isBlank()) {
                    history = objectMapper.readValue(session.getMessages(), List.class);
                }

                Map<String, String> userEntry = new HashMap<>();
                userEntry.put("sender", "USER");
                userEntry.put("content", userMessage);
                history.add(userEntry);

                Map<String, String> aiEntry = new HashMap<>();
                aiEntry.put("sender", "AI");
                aiEntry.put("content", aiReply);
                history.add(aiEntry);

                session.setMessages(objectMapper.writeValueAsString(history));
                chatSessionRepository.save(session);
            } catch (Exception e) {
                log.error("Lỗi khi lưu lịch sử chat:", e);
            }
        });
    }
}