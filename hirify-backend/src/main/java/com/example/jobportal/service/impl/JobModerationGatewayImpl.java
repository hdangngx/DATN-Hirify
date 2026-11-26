package com.example.jobportal.service.impl;

import com.example.jobportal.service.JobModerationGateway;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.URI;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

@Slf4j
@Service
@SuppressWarnings("null")
public class JobModerationGatewayImpl implements JobModerationGateway {

    @Value("${app.ai.moderation.enabled:${ml.moderation.enabled:false}}")
    private boolean enabled;

    @Value("${app.ai.moderation.base-url:${ml.moderation.base-url:http://127.0.0.1:8091}}")
    private String baseUrl;

    @Value("${app.ai.moderation.api-key:${ml.moderation.api-key:}}")
    private String apiKey;

    @Value("${app.ai.moderation.timeout-ms:${ml.moderation.timeout-ms:2000}}")
    private int timeoutMs;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public ModerationDecision checkJob(String jobText) {
        // 1. Kiểm tra Feature Flag bật/tắt (Mục 6.1)
        if (!enabled) {
            log.debug("[JobModerationGateway] ML Moderation đang tắt theo cấu hình (app.ai.moderation.enabled=false).");
            return ModerationDecision.unavailable("Service ML nội bộ đang tắt");
        }

        if (jobText == null || jobText.trim().length() < 3) {
            return ModerationDecision.unavailable("Nội dung tin tuyển dụng quá ngắn hoặc rỗng");
        }

        try {
            // 2. Thiết lập Timeout ngắn hạn tránh chặn luồng đăng tin
            RestClient restClient = RestClient.builder()
                    .requestFactory(new SimpleClientHttpRequestFactory() {{
                        setConnectTimeout(timeoutMs);
                        setReadTimeout(timeoutMs);
                    }})
                    .build();

            String endpoint = baseUrl.replaceAll("/+$", "") + "/v1/moderation/jobs";
            URI targetUri = Objects.requireNonNull(URI.create(endpoint));

            var requestSpec = restClient.post()
                    .uri(targetUri)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON);

            // Gắn khóa xác thực nội bộ x-api-key nếu có cấu hình
            if (apiKey != null && !apiKey.isBlank()) {
                requestSpec.header("x-api-key", apiKey.trim());
            }

            String responseBody = requestSpec
                    .body(Map.of("text", jobText.trim()))
                    .retrieve()
                    .body(String.class);

            if (responseBody == null || responseBody.isBlank()) {
                log.warn("[JobModerationGateway] Nhận phản hồi rỗng từ ML service.");
                return ModerationDecision.unavailable("Phản hồi từ ML service rỗng");
            }

            // 3. Giải mã cấu trúc JSON từ FastAPI (PredictResponse)
            JsonNode root = objectMapper.readTree(responseBody);
            String label = root.path("label").asText("");
            JsonNode confidenceNode = root.path("confidence");
            double confidence = confidenceNode.doubleValue();
            label = label.toUpperCase(java.util.Locale.ROOT);
            if (!java.util.Set.of("SAFE", "SUSPICIOUS", "SCAM").contains(label)
                    || !confidenceNode.isNumber() || !Double.isFinite(confidence)
                    || confidence < 0 || confidence > 1) {
                return ModerationDecision.unavailable("Nhãn hoặc độ tin cậy từ ML service không hợp lệ");
            }
            String modelVersion = root.path("model_version").asText("unknown");

            Map<String, Double> scores = new HashMap<>();
            JsonNode scoresNode = root.path("scores");
            if (scoresNode.isObject()) {
                scoresNode.properties().forEach(entry -> {
                    scores.put(entry.getKey(), entry.getValue().asDouble());
                });
            }

            log.info("[JobModerationGateway] Phân loại thành công bởi {}: label={}, confidence={}",
                    modelVersion, label, confidence);
            return ModerationDecision.success(label, confidence, scores, modelVersion);

        } catch (RestClientResponseException ex) {
            int statusCode = ex.getStatusCode().value();
            // Xử lý mã 503 khi thiếu checkpoint model (Mục 6.1)
            if (statusCode == 503) {
                log.warn("[JobModerationGateway] Service ML trả về HTTP 503 (Chưa nạp checkpoint model PhoBERT). Chuyển về quy trình duyệt thủ công.");
                return ModerationDecision.unavailable("Mô hình ML nội bộ chưa được nạp (HTTP 503)");
            }
            if (statusCode == 401) {
                log.error("[JobModerationGateway] Lỗi xác thực nội bộ: Header x-api-key không chính xác (HTTP 401).");
                return ModerationDecision.unavailable("Lỗi xác thực x-api-key nội bộ (HTTP 401)");
            }
            log.warn("[JobModerationGateway] Lỗi HTTP {} từ ML service: {}", statusCode, ex.getMessage());
            return ModerationDecision.unavailable("Lỗi HTTP từ ML service: " + statusCode);
        } catch (Exception ex) {
            // Trường hợp service chưa bật hoặc timeout quá 2s -> Fail an toàn
            log.warn("[JobModerationGateway] Không thể kết nối tới ML service (Service chưa chạy hoặc timeout quá {}ms): {}",
                    timeoutMs, ex.getMessage());
            return ModerationDecision.unavailable("Không thể kết nối tới ML service");
        }
    }
}