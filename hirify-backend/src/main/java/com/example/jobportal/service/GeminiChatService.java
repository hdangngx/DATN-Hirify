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

    @Value("${ai.gemini.api-key:}")
    private String apikey;

    @Value("${ai.gemini.model:gemini-3.8-flash}")
    private String primaryModel;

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
    private final CandidateProfileRepository candidateProfileRepository;
    private final CompanyRecruiterRepository companyRecruiterRepository;
    private final JobRepository jobRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public String chat(String message, boolean recruiter, String userEmail) {
        String cleanGeminiKey = cleanKey(apikey);
        String cleanOpenAiKey = cleanKey(openAiApiKey);

        if (cleanGeminiKey.isEmpty() && cleanOpenAiKey.isEmpty()) {
            System.err.println("[Hirify AI] LỖI: Chưa có API Key hợp lệ trong .env.local hoặc application.yml");
            return "Chưa cấu hình GEMINI_API_KEY trong file .env.local. Vui lòng kiểm tra lại cấu hình API Key.";
        }

        String systemPrompt = recruiter
                ? buildRecruiterSystemPrompt(userEmail)
                : buildCandidateSystemPrompt(userEmail);

        List<Map<String, String>> history = loadChatHistory(userEmail);
        String reply = callAiWithMultiModelFallback(message, systemPrompt, history, cleanGeminiKey, cleanOpenAiKey);
        saveChatSession(userEmail, message, reply);
        return reply;
    }

    private List<Map<String, String>> loadChatHistory(String userEmail) {
        if (userEmail == null || userEmail.isBlank()) return new ArrayList<>();
        try {
            return userRepository.findByEmail(userEmail)
                    .flatMap(user -> chatSessionRepository.findFirstByUserIdOrderByUpdatedAtDesc(user.getId()))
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
            log.error("Lỗi khi tải lịch sử chat từ CSDL:", e);
            return new ArrayList<>();
        }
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

    /**
     * BỔ SUNG BƯỚC 2.2: Lấy danh sách phiên trò chuyện của người dùng hiện tại
     */
    @Transactional(readOnly = true)
    public Page<ChatSessionResponse> getUserChatSessions(String userEmail, int page, int size) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));

        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? 20 : size;
        Pageable pageable = PageRequest.of(safePage, safeSize);

        Page<ChatSession> sessions = chatSessionRepository.findByUserIdOrderByUpdatedAtDesc(user.getId(), pageable);

        return sessions.map(session -> ChatSessionResponse.builder()
                .id(session.getId())
                .title(session.getTitle())
                .createdAt(session.getCreatedAt())
                .updatedAt(session.getUpdatedAt())
                .build());
    }

    /**
     * BỔ SUNG BƯỚC 2.2: Xem chi tiết tin nhắn trong một phiên hội thoại cụ thể
     */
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

    private String buildCandidateSystemPrompt(String userEmail) {
        StringBuilder prompt = new StringBuilder("""
                Bạn là Hirify AI, trợ lý nghề nghiệp của nền tảng Hirify.
                Nhiệm vụ:
                - Tư vấn viết và cải thiện CV.
                - Định hướng nghề nghiệp và lộ trình học tập.
                - Gợi ý kỹ năng cần bổ sung.
                - Hướng dẫn tìm việc và chuẩn bị phỏng vấn.
                Trả lời bằng tiếng Việt, tự nhiên, rõ ràng và thân thiện.
                Không bịa thông tin CV hoặc việc làm cụ thể.
                """);

        if (userEmail != null && !userEmail.isBlank()) {
            userRepository.findByEmail(userEmail).ifPresent(user -> {
                candidateProfileRepository.findByUserId(user.getId()).ifPresent(profile -> {
                    prompt.append("\n--- THÔNG TIN HỒ SƠ ỨNG VIÊN HIỆN TẠI ---\n");
                    prompt.append("Họ và tên: ").append(user.getFullName() != null ? user.getFullName() : "Chưa cập nhật").append("\n");
                    prompt.append("Headline/Chức danh: ").append(profile.getHeadline() != null ? profile.getHeadline() : "Chưa cập nhật").append("\n");
                    prompt.append("Vị trí mong muốn: ").append(profile.getDesiredPosition() != null ? profile.getDesiredPosition() : "Chưa cập nhật").append("\n");
                    prompt.append("Số năm kinh nghiệm: ").append(profile.getExperienceYears() != null ? profile.getExperienceYears() + " năm" : "Chưa cập nhật").append("\n");
                    prompt.append("Địa điểm: ").append(profile.getLocation() != null ? profile.getLocation() : "Chưa cập nhật").append("\n");

                    if (profile.getSkills() != null && !profile.getSkills().isEmpty()) {
                        String skillsStr = profile.getSkills().stream()
                                .map(Skill::getName)
                                .collect(Collectors.joining(", "));
                        prompt.append("Kỹ năng: ").append(skillsStr).append("\n");
                    } else {
                        prompt.append("Kỹ năng: Chưa cập nhật\n");
                    }

                    if (profile.getSummary() != null && !profile.getSummary().isBlank()) {
                        prompt.append("Tóm tắt bản thân: ").append(profile.getSummary()).append("\n");
                    }
                    prompt.append("Hãy sử dụng thông tin hồ sơ trên để tư vấn cá nhân hóa chính xác nhất cho ứng viên.\n");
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
                Trả lời bằng tiếng Việt, tự nhiên, rõ ràng và đúng trọng tâm.
                Không bịa thông tin công ty hoặc hồ sơ ứng viên.
                Không đưa ra quyết định tuyển dụng thay con người.
                """);

        if (userEmail != null && !userEmail.isBlank()) {
            userRepository.findByEmail(userEmail).ifPresent(user -> {
                List<CompanyRecruiter> memberships = companyRecruiterRepository.findByRecruiter_IdAndStatus(
                        user.getId(), CompanyRecruiterStatus.APPROVED);

                if (!memberships.isEmpty()) {
                    prompt.append("\n--- THÔNG TIN CÔNG TY & NHÀ TUYỂN DỤNG HIỆN TẠI ---\n");
                    prompt.append("Người đại diện: ").append(user.getFullName() != null ? user.getFullName() : user.getEmail()).append("\n");

                    for (CompanyRecruiter cr : memberships) {
                        Company company = cr.getCompany();
                        if (company != null) {
                            prompt.append("Tên công ty: ").append(company.getName()).append("\n");
                            if (company.getCompanySize() != null) prompt.append("Quy mô: ").append(company.getCompanySize()).append("\n");
                            if (company.getAddress() != null) prompt.append("Địa chỉ: ").append(company.getAddress()).append("\n");
                            if (company.getDescription() != null && !company.getDescription().isBlank()) {
                                prompt.append("Mô tả công ty: ").append(company.getDescription()).append("\n");
                            }

                            Page<Job> jobsPage = jobRepository.findByCompanyId(company.getId(), PageRequest.of(0, 5));
                            if (jobsPage != null && !jobsPage.getContent().isEmpty()) {
                                prompt.append("Danh sách tin tuyển dụng gần đây:\n");
                                for (Job job : jobsPage.getContent()) {
                                    prompt.append(" - [ID: ").append(job.getId()).append("] ").append(job.getTitle())
                                            .append(" (Cấp bậc: ").append(job.getLevel() != null ? job.getLevel() : "N/A")
                                            .append(", Địa điểm: ").append(job.getLocation())
                                            .append(", Trạng thái: ").append(job.getStatus()).append(")\n");
                                }
                            }
                        }
                    }
                    prompt.append("Hãy sử dụng thông tin công ty và tin tuyển dụng trên để hỗ trợ nhà tuyển dụng hiệu quả nhất.\n");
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
            for (String targetModel : modelChain) {
                try {
                    String response = executeGeminiRequest(targetModel, systemPrompt, message, history, cleanGeminiKey);
                    if (response != null && !response.isBlank()) {
                        return response;
                    }
                } catch (RestClientResponseException e) {
                    errorLogs.add("Model [" + targetModel + "] HTTP " + e.getStatusCode().value() + ": " + e.getResponseBodyAsString());
                } catch (Exception e) {
                    errorLogs.add("Model [" + targetModel + "] Lỗi kết nối: " + e.getMessage());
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
                return "API Gemini của bạn đã tạm thời hết lượt gọi miễn phí (Quota 429). Vui lòng đợi 1 phút hoặc tạo API Key mới.";
            }
            return "Không thể kết nối tới Google Gemini. Chi tiết lỗi hệ thống: " + errorLogs.get(0);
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
        int maxHistory = 20;
        int startIndex = (history != null) ? Math.max(0, history.size() - maxHistory) : 0;
        String lastRole = null;

        if (history != null) {
            for (int i = startIndex; i < history.size(); i++) {
                Map<String, String> entry = history.get(i);
                String sender = entry.get("sender");
                String content = entry.get("content");

                if (content != null && !content.isBlank()) {
                    String role = "USER".equalsIgnoreCase(sender) ? "user" : "model";
                    if (role.equals(lastRole)) {
                        continue;
                    }
                    contents.add(Map.of(
                            "role", role,
                            "parts", List.of(Map.of("text", content))
                    ));
                    lastRole = role;
                }
            }
        }

        contents.add(Map.of(
                "role", "user",
                "parts", List.of(Map.of("text", message))
        ));

        Map<String, Object> body = new HashMap<>();
        body.put("system_instruction", Map.of("parts", List.of(Map.of("text", systemPrompt))));
        body.put("contents", contents);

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
            }
        }
        return null;
    }

    private String executeOpenAiRequest(String systemPrompt, String message, List<Map<String, String>> history, String key) {
        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", systemPrompt));

        int maxHistory = 20;
        int startIndex = (history != null) ? Math.max(0, history.size() - maxHistory) : 0;

        if (history != null) {
            for (int i = startIndex; i < history.size(); i++) {
                Map<String, String> entry = history.get(i);
                String sender = entry.get("sender");
                String content = entry.get("content");
                if (content != null && !content.isBlank()) {
                    String role = "USER".equalsIgnoreCase(sender) ? "user" : "assistant";
                    messages.add(Map.of("role", role, "content", content));
                }
            }
        }

        messages.add(Map.of("role", "user", "content", message));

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
}