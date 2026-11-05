package com.example.jobportal.service;

import com.example.jobportal.dto.response.ChatSessionDetailResponse;
import com.example.jobportal.dto.response.ChatSessionResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.CandidateProfileRepository;
import com.example.jobportal.repository.ChatSessionRepository;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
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
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings({"null", "unchecked"})
public class GeminiChatService {

    public record ChatResult(String reply, Long sessionId) {}

    @Value("${ai.gemini.api-key:}")
    private String apikey;

    @Value("${ai.gemini.model:gemini-3.5-flash-lite}")
    private String primaryModel;

    @Value("${ai.gemini.fallback-models:gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite}")
    private String fallbackModelsStr;

    @Value("${ai.openai.api-key:}")
    private String openAiApiKey;

    @Value("${ai.openai.model:gpt-3.5-turbo}")
    private String openAiModel;

    private static volatile String activeWorkingModel = null;

    private final RestClient client = RestClient.builder()
            .requestFactory(new SimpleClientHttpRequestFactory() {{
                setConnectTimeout(3000);
                setReadTimeout(8000);
            }})
            .messageConverters(converters ->
                    converters.add(0, new StringHttpMessageConverter(StandardCharsets.UTF_8))
            )
            .build();

    private final ChatSessionRepository chatSessionRepository;
    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final CompanyRecruiterRepository companyRecruiterRepository;
    private final JobRepository jobRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    // Giữ phương thức cũ tương thích 100% với Unit Test
    public String chat(String message, boolean recruiter, String userEmail) {
        return chatWithSession(message, recruiter, userEmail, null).reply();
    }

    // Phương thức chat chính hỗ trợ quản lý theo sessionId riêng biệt
    public ChatResult chatWithSession(String message, boolean recruiter, String userEmail, Long sessionId) {
        String cleanGeminiKey = resolveGeminiApiKey();
        String cleanOpenAiKey = resolveOpenAiApiKey();

        if (cleanGeminiKey.isEmpty() && cleanOpenAiKey.isEmpty()) {
            System.err.println("[Hirify AI] LỖI: Chưa có API Key hợp lệ trong .env.local hoặc application.yml");
            return new ChatResult("Chưa cấu hình GEMINI_API_KEY trong file .env.local. Vui lòng kiểm tra lại cấu hình API Key.", sessionId);
        }

        String systemPrompt = recruiter
                ? buildRecruiterSystemPrompt(userEmail)
                : buildCandidateSystemPrompt(userEmail);

        List<Map<String, String>> history = loadChatHistoryBySession(userEmail, sessionId);
        String reply = callAiWithMultiModelFallback(message, systemPrompt, history, cleanGeminiKey, cleanOpenAiKey);
        Long savedSessionId = saveChatSessionWithId(userEmail, sessionId, message, reply);
        return new ChatResult(reply, savedSessionId);
    }

    private List<Map<String, String>> loadChatHistoryBySession(String userEmail, Long sessionId) {
        if (userEmail == null || userEmail.isBlank() || sessionId == null) return new ArrayList<>();
        try {
            return chatSessionRepository.findById(sessionId)
                    .map(session -> {
                        try {
                            if (session.getMessages() != null && !session.getMessages().isBlank()) {
                                return (List<Map<String, String>>) objectMapper.readValue(session.getMessages(), List.class);
                            }
                        } catch (Exception e) {
                            log.error("Lỗi khi giải mã danh sách tin nhắn cũ:", e);
                        }
                        return new ArrayList<Map<String, String>>();
                    })
                    .orElseGet(ArrayList::new);
        } catch (Exception e) {
            log.error("Lỗi khi tải lịch sử chat theo sessionId:", e);
            return new ArrayList<>();
        }
    }

    // Giữ nguyên phương thức này để giải quyết lỗi trong GeminiChatServiceTest.java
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

    @Transactional
    public Long saveChatSessionWithId(String userEmail, Long sessionId, String userMessage, String aiReply) {
        if (userEmail == null || userEmail.isBlank()) return null;

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));

        ChatSession session = null;
        if (sessionId != null) {
            session = chatSessionRepository.findById(sessionId).orElse(null);
        }

        // Nếu chưa có session hoặc phiên mới -> Tạo bản ghi ChatSession MỚI TOANH
        if (session == null) {
            session = ChatSession.builder()
                    .user(user)
                    .title(userMessage.length() > 50 ? userMessage.substring(0, 47) + "..." : userMessage)
                    .messages("[]")
                    .build();
        }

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
            ChatSession saved = chatSessionRepository.save(session);
            return saved.getId();
        } catch (Exception e) {
            log.error("Lỗi khi lưu lịch sử chat:", e);
            return session.getId();
        }
    }

    @Transactional(readOnly = true)
    public Page<ChatSessionResponse> getUserChatSessions(String userEmail, int page, int size) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));

        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? 50 : size;
        Pageable pageable = PageRequest.of(safePage, safeSize);

        Page<ChatSession> sessions = chatSessionRepository.findByUserIdOrderByUpdatedAtDesc(user.getId(), pageable);

        return sessions.map(session -> ChatSessionResponse.builder()
                .id(session.getId())
                .title(session.getTitle())
                .createdAt(session.getCreatedAt())
                .updatedAt(session.getUpdatedAt())
                .build());
    }

    @Transactional(readOnly = true)
    public ChatSessionDetailResponse getChatSessionDetail(String userEmail, Long sessionId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));

        ChatSession session = chatSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Phiên hội thoại", "id", sessionId));

        if (!session.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Bạn không có quyền truy cập phiên hội thoại này!");
        }

        List<Map<String, String>> messagesList = new ArrayList<>();
        if (session.getMessages() != null && !session.getMessages().isBlank()) {
            try {
                messagesList = objectMapper.readValue(session.getMessages(), List.class);
            } catch (Exception e) {
                log.error("Lỗi khi đọc danh sách tin nhắn từ phiên chat:", e);
            }
        }

        return ChatSessionDetailResponse.builder()
                .id(session.getId())
                .title(session.getTitle())
                .messages(messagesList)
                .createdAt(session.getCreatedAt())
                .updatedAt(session.getUpdatedAt())
                .build();
    }

    @Transactional
    public void deleteChatSession(String userEmail, Long sessionId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));

        ChatSession session = chatSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Phiên hội thoại", "id", sessionId));

        if (!session.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Bạn không có quyền xóa phiên hội thoại này!");
        }

        chatSessionRepository.delete(session);
    }

    private String buildCandidateSystemPrompt(String userEmail) {
        StringBuilder prompt = new StringBuilder("""
            Bạn là Hirify AI, trợ lý nghề nghiệp của nền tảng Hirify.
            Nhiệm vụ:
            - Tư vấn viết và cải thiện CV.
            - Định hướng nghề nghiệp và lộ trình học tập.
            - Gợi ý kỹ năng cần bổ sung.
            - Hướng dẫn tìm việc và chuẩn bị phỏng vấn.
            Quy tắc:
            - Trả lời bằng tiếng Việt, tự nhiên, súc tích, rõ ràng và đúng trọng tâm để tối ưu tốc độ phản hồi.
            - Không bịa thông tin CV hoặc việc làm cụ thể.
            """);

        if (userEmail != null && !userEmail.isBlank()) {
            userRepository.findByEmail(userEmail).ifPresent(user -> {
                candidateProfileRepository.findByUserId(user.getId()).ifPresent(profile -> {
                    prompt.append("\n--- HỒ SƠ ỨNG VIÊN ---\n");
                    prompt.append("Họ và tên: ").append(user.getFullName() != null ? user.getFullName() : "Chưa cập nhật").append("\n");
                    if (profile.getHeadline() != null && !profile.getHeadline().isBlank()) {
                        prompt.append("Chức danh: ").append(profile.getHeadline()).append("\n");
                    }
                    if (profile.getDesiredPosition() != null && !profile.getDesiredPosition().isBlank()) {
                        prompt.append("Vị trí mong muốn: ").append(profile.getDesiredPosition()).append("\n");
                    }
                    if (profile.getExperienceYears() != null) {
                        prompt.append("Kinh nghiệm: ").append(profile.getExperienceYears()).append(" năm\n");
                    }
                    if (profile.getLocation() != null && !profile.getLocation().isBlank()) {
                        prompt.append("Địa điểm: ").append(profile.getLocation()).append("\n");
                    }
                    if (profile.getSkills() != null && !profile.getSkills().isEmpty()) {
                        String skillsStr = profile.getSkills().stream().map(Skill::getName).collect(Collectors.joining(", "));
                        prompt.append("Kỹ năng: ").append(skillsStr).append("\n");
                    }
                });
            });
        }
        return prompt.toString();
    }

    private String buildRecruiterSystemPrompt(String userEmail) {
        StringBuilder prompt = new StringBuilder("""
            Bạn là Hirify AI, trợ lý tuyển dụng của nền tảng Hirify.
            Nhiệm vụ:
            - Hỗ trợ viết và tối ưu mô tả công việc (JD).
            - Tư vấn tuyển dụng, kỹ năng và yêu cầu vị trí.
            - Gợi ý câu hỏi phỏng vấn và cách đánh giá ứng viên.
            - Hướng dẫn quy trình tuyển dụng chuyên nghiệp.
            Quy tắc:
            - Trả lời bằng tiếng Việt, súc tích, tự nhiên, rõ ràng và đúng trọng tâm.
            - Không bịa thông tin công ty hoặc hồ sơ ứng viên.
            - Không đưa ra quyết định tuyển dụng thay con người.
            """);

        if (userEmail != null && !userEmail.isBlank()) {
            userRepository.findByEmail(userEmail).ifPresent(user -> {
                List<CompanyRecruiter> memberships = companyRecruiterRepository.findByRecruiter_IdAndStatus(
                        user.getId(), CompanyRecruiterStatus.APPROVED);
                if (!memberships.isEmpty()) {
                    prompt.append("\n--- THÔNG TIN DOANH NGHIỆP HIỆN TẠI ---\n");
                    prompt.append("Người đại diện: ").append(user.getFullName() != null ? user.getFullName() : user.getEmail()).append("\n");
                    for (CompanyRecruiter cr : memberships) {
                        Company company = cr.getCompany();
                        if (company != null) {
                            prompt.append("Tên công ty: ").append(company.getName()).append("\n");
                            if (company.getCompanySize() != null) prompt.append("Quy mô: ").append(company.getCompanySize()).append("\n");
                            if (company.getAddress() != null) prompt.append("Địa chỉ: ").append(company.getAddress()).append("\n");
                            if (company.getDescription() != null && !company.getDescription().isBlank()) {
                                prompt.append("Mô tả: ").append(company.getDescription().trim()).append("\n");
                            }

                            Page<Job> jobsPage = jobRepository.findByCompanyId(company.getId(), PageRequest.of(0, 3));
                            if (jobsPage != null && !jobsPage.getContent().isEmpty()) {
                                prompt.append("Tin tuyển dụng gần đây:\n");
                                for (Job job : jobsPage.getContent()) {
                                    prompt.append(" - [ID: ").append(job.getId()).append("] ").append(job.getTitle())
                                            .append(" (Cấp bậc: ").append(job.getLevel() != null ? job.getLevel() : "N/A")
                                            .append(", Địa điểm: ").append(job.getLocation())
                                            .append(", Trạng thái: ").append(job.getStatus()).append(")\n");
                                }
                            }
                        }
                    }
                }
            });
        }
        return prompt.toString();
    }

    private String cleanKey(String rawKey) {
        if (rawKey == null) return "";
        return rawKey.trim().replace("\"", "").replace("*", "");
    }

    private String callAiWithMultiModelFallback(String message, String systemPrompt, List<Map<String, String>> history, String cleanGeminiKey, String cleanOpenAiKey) {
        List<String> modelChain = buildModelChain();
        List<String> errorLogs = new ArrayList<>();

        if (!cleanGeminiKey.isEmpty()) {
            if (activeWorkingModel != null && modelChain.contains(activeWorkingModel)) {
                try {
                    long start = System.currentTimeMillis();
                    String response = executeGeminiRequest(activeWorkingModel, systemPrompt, message, history, cleanGeminiKey);
                    if (response != null && !response.isBlank()) {
                        log.info("[Hirify AI] Phản hồi từ model [{}] trong {} ms", activeWorkingModel, (System.currentTimeMillis() - start));
                        return response;
                    }
                } catch (Exception e) {
                    log.warn("[Hirify AI] Model [{}] gặp sự cố, chuyển sang thử lại danh sách fallback: {}", activeWorkingModel, e.getMessage());
                    activeWorkingModel = null;
                }
            }

            for (String targetModel : modelChain) {
                try {
                    long start = System.currentTimeMillis();
                    log.info("[Hirify AI] Thử kết nối model: {}", targetModel);
                    String response = executeGeminiRequest(targetModel, systemPrompt, message, history, cleanGeminiKey);
                    if (response != null && !response.isBlank()) {
                        activeWorkingModel = targetModel;
                        log.info("[Hirify AI] Model [{}] phản hồi thành công sau {} ms", targetModel, (System.currentTimeMillis() - start));
                        return response;
                    }
                } catch (RestClientResponseException e) {
                    errorLogs.add("Model [" + targetModel + "] HTTP " + e.getStatusCode().value() + ": " + e.getResponseBodyAsString());
                    log.warn("[Hirify AI] Model [{}] lỗi HTTP {}: {}", targetModel, e.getStatusCode().value(), e.getMessage());
                } catch (Exception e) {
                    errorLogs.add("Model [" + targetModel + "] Lỗi kết nối: " + e.getMessage());
                    log.warn("[Hirify AI] Model [{}] timeout/lỗi: {}", targetModel, e.getMessage());
                }
            }
        }

        if (!cleanOpenAiKey.isEmpty()) {
            try {
                String openAiResponse = executeOpenAiRequest(systemPrompt, message, history, cleanOpenAiKey);
                if (openAiResponse != null && !openAiResponse.isBlank()) {
                    return openAiResponse;
                }
            } catch (Exception e) {
                errorLogs.add("OpenAI: " + e.getMessage());
            }
        }

        if (!errorLogs.isEmpty()) {
            String combined = String.join("|", errorLogs);
            if (combined.contains("429") || combined.contains("RESOURCE_EXHAUSTED")) {
                return "API Gemini tạm thời hết lượt gọi miễn phí (Quota 429). Vui lòng đợi 1 phút hoặc thử lại sau.";
            }
            return "Không thể kết nối tới Google Gemini. Chi tiết: " + errorLogs.get(0);
        }

        return "Hệ thống AI hiện đang tiếp nhận lượng truy cập cao. Vui lòng thử lại sau vài giây.";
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

    private String executeGeminiRequest(String targetModel, String systemPrompt, String message, List<Map<String, String>> history, String key) {
        List<Map<String, Object>> contents = new ArrayList<>();

        int maxHistory = 4;
        int startIndex = (history != null) ? Math.max(0, history.size() - maxHistory) : 0;
        String lastRole = null;

        if (history != null) {
            for (int i = startIndex; i < history.size(); i++) {
                Map<String, String> entry = history.get(i);
                String sender = entry.get("sender");
                String content = entry.get("content");
                if (content != null && !content.isBlank()) {
                    String role = "USER".equalsIgnoreCase(sender) ? "user" : "model";
                    if (!role.equals(lastRole)) {
                        contents.add(Map.of(
                                "role", role,
                                "parts", List.of(Map.of("text", content.trim()))
                        ));
                        lastRole = role;
                    }
                }
            }
        }

        contents.add(Map.of(
                "role", "user",
                "parts", List.of(Map.of("text", message.trim()))
        ));

        Map<String, Object> generationConfig = new HashMap<>();
        generationConfig.put("temperature", 0.7);
        generationConfig.put("maxOutputTokens", 4096);

        Map<String, Object> body = new HashMap<>();
        body.put("system_instruction", Map.of("parts", List.of(Map.of("text", systemPrompt))));
        body.put("contents", contents);
        body.put("generationConfig", generationConfig);

        URI targetUri = URI.create("https://generativelanguage.googleapis.com/v1beta/models/" + targetModel + ":generateContent?key=" + key);

        String rawBody = client.post()
                .uri(targetUri)
                .accept(MediaType.APPLICATION_JSON, MediaType.ALL)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(String.class);

        if (rawBody == null || rawBody.isBlank()) return null;

        try {
            JsonNode response = objectMapper.readTree(rawBody);
            JsonNode candidate = response.path("candidates").path(0);
            JsonNode parts = candidate.path("content").path("parts");

            StringBuilder answer = new StringBuilder();
            if (parts.isArray() && parts.size() > 0) {
                for (JsonNode part : parts) {
                    if (!part.path("thought").asBoolean(false) && part.has("text")) {
                        answer.append(part.path("text").asText());
                    }
                }
            }

            String finishReason = candidate.path("finishReason").asText("");
            if ("MAX_TOKENS".equalsIgnoreCase(finishReason) && answer.length() > 0) {
                log.warn("[Hirify AI] Phát hiện finishReason=MAX_TOKENS. Tự động kích hoạt cơ chế Continuation...");
                String continuation = requestContinuation(targetModel, systemPrompt, contents, answer.toString(), key);
                if (continuation != null && !continuation.isBlank()) {
                    answer.append("\n").append(continuation);
                }
            }

            if (answer.length() > 0 && !answer.toString().isBlank()) {
                return answer.toString().trim();
            }
        } catch (Exception e) {
            log.error("[Hirify AI] Lỗi giải mã JSON phản hồi: {}", e.getMessage());
        }
        return null;
    }

    private String requestContinuation(String targetModel, String systemPrompt, List<Map<String, Object>> originalContents, String previousAnswer, String key) {
        try {
            List<Map<String, Object>> contContents = new ArrayList<>(originalContents);
            contContents.add(Map.of("role", "model", "parts", List.of(Map.of("text", previousAnswer))));
            contContents.add(Map.of("role", "user", "parts", List.of(Map.of("text", "Hãy tiếp tục viết tiếp từ đúng vị trí vừa bị ngắt ở trên, không lặp lại nội dung đã trình bày."))));

            Map<String, Object> body = Map.of(
                    "system_instruction", Map.of("parts", List.of(Map.of("text", systemPrompt))),
                    "contents", contContents,
                    "generationConfig", Map.of("temperature", 0.7, "maxOutputTokens", 2048)
            );

            URI targetUri = URI.create("https://generativelanguage.googleapis.com/v1beta/models/" + targetModel + ":generateContent?key=" + key);

            String rawBody = client.post()
                    .uri(targetUri)
                    .accept(MediaType.APPLICATION_JSON, MediaType.ALL)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            if (rawBody != null && !rawBody.isBlank()) {
                JsonNode response = objectMapper.readTree(rawBody);
                JsonNode parts = response.path("candidates").path(0).path("content").path("parts");
                if (parts.isArray() && parts.size() > 0) {
                    StringBuilder contAnswer = new StringBuilder();
                    for (JsonNode part : parts) {
                        if (!part.path("thought").asBoolean(false) && part.has("text")) {
                            contAnswer.append(part.path("text").asText());
                        }
                    }
                    return contAnswer.toString().trim();
                }
            }
        } catch (Exception e) {
            log.error("[Hirify AI] Lỗi khi gọi Continuation: {}", e.getMessage());
        }
        return null;
    }

    private String executeOpenAiRequest(String systemPrompt, String message, List<Map<String, String>> history, String key) {
        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", systemPrompt));

        int maxHistory = 4;
        int startIndex = (history != null) ? Math.max(0, history.size() - maxHistory) : 0;
        if (history != null) {
            for (int i = startIndex; i < history.size(); i++) {
                Map<String, String> entry = history.get(i);
                String sender = entry.get("sender");
                String content = entry.get("content");
                if (content != null && !content.isBlank()) {
                    String role = "USER".equalsIgnoreCase(sender) ? "user" : "assistant";
                    messages.add(Map.of("role", role, "content", content.trim()));
                }
            }
        }

        messages.add(Map.of("role", "user", "content", message.trim()));

        Map<String, Object> body = Map.of(
                "model", openAiModel,
                "messages", messages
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

    public org.springframework.web.servlet.mvc.method.annotation.SseEmitter streamChat(String message, boolean recruiter, String userEmail) {
        org.springframework.web.servlet.mvc.method.annotation.SseEmitter emitter =
                new org.springframework.web.servlet.mvc.method.annotation.SseEmitter(60000L);

        String cleanGeminiKey = resolveGeminiApiKey();
        if (cleanGeminiKey.isEmpty()) {
            try {
                emitter.send("Chưa cấu hình GEMINI_API_KEY trong file .env.local");
                emitter.complete();
            } catch (Exception ignored) {}
            return emitter;
        }

        String systemPrompt = recruiter ? buildRecruiterSystemPrompt(userEmail) : buildCandidateSystemPrompt(userEmail);
        List<Map<String, String>> history = loadChatHistoryBySession(userEmail, null);
        String targetModel = (activeWorkingModel != null) ? activeWorkingModel : primaryModel;

        new Thread(() -> {
            StringBuilder fullAiReply = new StringBuilder();
            try {
                String streamUrl = "https://generativelanguage.googleapis.com/v1beta/models/" + targetModel +
                        ":streamGenerateContent?alt=sse&key=" + cleanGeminiKey;

                List<Map<String, Object>> contents = new ArrayList<>();
                int maxHistory = 4;
                int startIndex = (history != null) ? Math.max(0, history.size() - maxHistory) : 0;
                String lastRole = null;

                if (history != null) {
                    for (int i = startIndex; i < history.size(); i++) {
                        Map<String, String> entry = history.get(i);
                        String sender = entry.get("sender");
                        String content = entry.get("content");
                        if (content != null && !content.isBlank()) {
                            String role = "USER".equalsIgnoreCase(sender) ? "user" : "model";
                            if (!role.equals(lastRole)) {
                                contents.add(Map.of("role", role, "parts", List.of(Map.of("text", content.trim()))));
                                lastRole = role;
                            }
                        }
                    }
                }

                contents.add(Map.of("role", "user", "parts", List.of(Map.of("text", message.trim()))));

                Map<String, Object> body = Map.of(
                        "system_instruction", Map.of("parts", List.of(Map.of("text", systemPrompt))),
                        "contents", contents,
                        "generationConfig", Map.of("temperature", 0.7, "maxOutputTokens", 800)
                );

                java.net.http.HttpClient httpClient = java.net.http.HttpClient.newHttpClient();
                java.net.http.HttpRequest httpRequest = java.net.http.HttpRequest.newBuilder()
                        .uri(URI.create(streamUrl))
                        .header("Content-Type", "application/json")
                        .POST(java.net.http.HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                        .build();

                java.net.http.HttpResponse<java.io.InputStream> httpResponse =
                        httpClient.send(httpRequest, java.net.http.HttpResponse.BodyHandlers.ofInputStream());

                try (java.io.BufferedReader reader = new java.io.BufferedReader(
                        new java.io.InputStreamReader(httpResponse.body(), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        if (line.startsWith("data: ")) {
                            String json = line.substring(6).trim();
                            if (!json.isEmpty()) {
                                JsonNode node = objectMapper.readTree(json);
                                JsonNode textNode = node.path("candidates").path(0).path("content").path("parts").path(0).path("text");
                                if (!textNode.isMissingNode()) {
                                    String chunkText = textNode.asText();
                                    fullAiReply.append(chunkText);
                                    emitter.send(chunkText);
                                }
                            }
                        }
                    }
                }

                emitter.complete();
                saveChatSessionWithId(userEmail, null, message, fullAiReply.toString());
                activeWorkingModel = targetModel;
            } catch (Exception ex) {
                log.error("[Hirify AI Stream] Lỗi luồng stream: {}", ex.getMessage());
                try {
                    emitter.completeWithError(ex);
                } catch (Exception ignored) {}
            }
        }).start();

        return emitter;
    }

    private String resolveGeminiApiKey() {
        String key = cleanKey(this.apikey);
        if (key.isEmpty()) {
            key = cleanKey(System.getProperty("GEMINI_API_KEY"));
        }
        if (key.isEmpty()) {
            key = cleanKey(System.getenv("GEMINI_API_KEY"));
        }
        return key;
    }

    private String resolveOpenAiApiKey() {
        String key = cleanKey(this.openAiApiKey);
        if (key.isEmpty()) {
            key = cleanKey(System.getProperty("OPENAI_API_KEY"));
        }
        if (key.isEmpty()) {
            key = cleanKey(System.getenv("OPENAI_API_KEY"));
        }
        return key;
    }
}