
package com.example.jobportal.service;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.List;
import java.util.Map;

@Service
public class GeminiChatService {

    @Value("${GEMINI_API_KEY:}")
    private String apiKey;

    @Value("${GEMINI_MODEL:gemini-3.5-flash-lite}")
    private String model;

    private final RestClient client = RestClient.create();

    public String chat(String message, boolean recruiter) {
        if (apiKey == null || apiKey.isBlank())
            throw new IllegalStateException("Chưa cấu hình GEMINI_API_KEY.");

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

        Map<String, Object> body = Map.of(
            "systemInstruction", Map.of(
                "parts", List.of(Map.of("text", systemPrompt))
            ),
            "contents", List.of(Map.of(
                "role", "user",
                "parts", List.of(Map.of("text", message))
            ))
        );

        for (int attempt = 1; attempt <= 3; attempt++) {
            try {
                JsonNode response = client.post()
                    .uri("https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent", model)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);

                JsonNode parts = response == null
                    ? null
                    : response.path("candidates").path(0)
                        .path("content").path("parts");

                if (parts == null || !parts.isArray())
                    throw new IllegalStateException("Gemini không trả về nội dung.");

                StringBuilder answer = new StringBuilder();

                for (JsonNode part : parts) {
                    if (!part.path("thought").asBoolean(false)
                            && part.path("text").isTextual()) {
                        answer.append(part.path("text").asText());
                    }
                }

                if (answer.toString().isBlank())
                    throw new IllegalStateException("Gemini không trả về câu trả lời.");

                return answer.toString().trim();

            } catch (RestClientResponseException e) {
                // Nếu Google báo 503 (quá tải) và còn lượt thử, đợi 1.5 giây rồi tự gọi lại
                if (e.getStatusCode().value() == 503 && attempt < 3) {
                    try {
                        Thread.sleep(1500);
                    } catch (InterruptedException ignored) {}
                    continue;
                }
                throw new IllegalStateException(
                    "Gemini API trả về HTTP " + e.getStatusCode().value() + " Chi tiết lỗi từ Google: " + e.getResponseBodyAsString()
                );
            } catch (RestClientException e) {
                if (attempt < 3) {
                    try {
                        Thread.sleep(1500);
                    } catch (InterruptedException ignored) {}
                    continue;
                }
                throw new IllegalStateException("Không thể kết nối Gemini API.");
            }
        }
        throw new IllegalStateException("Máy chủ Gemini đang quá tải, vui lòng bấm gửi lại sau vài giây.");
    }
}
