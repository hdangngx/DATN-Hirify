package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.ChatSessionDetailResponse;
import com.example.jobportal.dto.response.ChatSessionResponse;
import com.example.jobportal.dto.request.ChatMessageFeedbackRequest;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.ChatRateLimiterService;
import com.example.jobportal.service.GeminiChatService;
import com.example.jobportal.service.ChatPersistenceService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
public class ChatbotController {

    private final GeminiChatService geminiChatService;

    private final ChatPersistenceService chatPersistenceService;

    @Autowired(required = false)
    private ChatRateLimiterService chatRateLimiterService;

    public record ChatRequest(
            @NotBlank(message = "Tin nhắn không được để trống")
            @Size(max = 2000, message = "Tin nhắn tối đa 2000 ký tự")
            String message,
            Long sessionId // Bổ sung sessionId để phân biệt phiên cũ hay phiên mới
    ) {
        // Constructor 1 tham số giúp tương thích ngược 100% với ChatbotControllerTest và code cũ
        public ChatRequest(String message) {
            this(message, null);
        }
    }

    @PostMapping(value = "/message", produces = MediaType.APPLICATION_JSON_VALUE + ";charset=UTF-8")
    public ResponseEntity<ApiResponse<Map<String, Object>>> send(
            @Valid @RequestBody ChatRequest request,
            @AuthenticationPrincipal UserPrincipal user,
            HttpServletRequest httpRequest) {

        enforceRateLimit(user, httpRequest);

        boolean isAdmin = hasAuthority(user, "ROLE_ADMIN") || hasAuthority(user, "ADMIN");
        boolean recruiter = hasAuthority(user, "ROLE_RECRUITER");

        // Gọi chat kèm sessionId; Backend tự xác thực JWT và bảo vệ quyền sở hữu
        GeminiChatService.ChatResult result = isAdmin
                ? geminiChatService.chatWithSessionForRole(
                        request.message().trim(),
                        "ADMIN",
                        user.getUsername(),
                        request.sessionId())
                : geminiChatService.chatWithSession(
                        request.message().trim(),
                        recruiter,
                        user.getUsername(),
                        request.sessionId());

        return ResponseEntity.ok(
                ApiResponse.success(Map.of(
                        "reply", result.reply(),
                        "sessionId", result.sessionId() != null ? result.sessionId() : 0L
                ))
        );
    }

    /**
     * BỔ SUNG: GET /api/v1/chat/sessions
     * Lấy danh sách tất cả các phiên trò chuyện của người dùng hiện tại
     */
    @GetMapping("/sessions")
    public ResponseEntity<ApiResponse<Page<ChatSessionResponse>>> getChatSessions(
            @AuthenticationPrincipal UserPrincipal user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        Page<ChatSessionResponse> sessions = geminiChatService.getUserChatSessions(user.getUsername(), page, size);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách phiên trò chuyện thành công", sessions));
    }

    /**
     * BỔ SUNG: GET /api/v1/chat/sessions/{id}
     * Xem chi tiết tin nhắn trong một phiên hội thoại cụ thể theo ID
     */
    @GetMapping("/sessions/{id}")
    public ResponseEntity<ApiResponse<ChatSessionDetailResponse>> getChatSessionDetail(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal user) {
        ChatSessionDetailResponse detail = geminiChatService.getChatSessionDetail(user.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success("Xem chi tiết phiên trò chuyện thành công", detail));
    }

    /**
     * BỔ SUNG: DELETE /api/v1/chat/sessions/{id}
     * Xóa vĩnh viễn một phiên trò chuyện cụ thể của người dùng
     */
    @DeleteMapping("/sessions/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteChatSession(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal user) {
        geminiChatService.deleteChatSession(user.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success("Xóa phiên trò chuyện thành công", null));
    }

    /**
     * BỔ SUNG: POST /api/v1/chat/stream
     * Truyền phát phản hồi thời gian thực qua SSE Stream
     */
    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamMessage(
            @Valid @RequestBody ChatRequest request,
            @AuthenticationPrincipal UserPrincipal user,
            HttpServletRequest httpRequest) {

        enforceRateLimit(user, httpRequest);

        boolean isAdmin = hasAuthority(user, "ROLE_ADMIN") || hasAuthority(user, "ADMIN");
        boolean recruiter = hasAuthority(user, "ROLE_RECRUITER");

        if (isAdmin) {
            return geminiChatService.streamChatForRole(
                    request.message().trim(),
                    "ADMIN",
                    user.getUsername(),
                    request.sessionId()
            );
        }

        return geminiChatService.streamChat(
                request.message().trim(),
                recruiter,
                user.getUsername(),
                request.sessionId()
        );
    }

    private boolean hasAuthority(UserPrincipal user, String authority) {
        if (user == null || user.getAuthorities() == null) {
            return false;
        }
        return user.getAuthorities().stream()
                .anyMatch(a -> authority.equals(a.getAuthority()));
    }

    /**
     * BỔ SUNG: POST /api/v1/chat/messages/{messageId}/feedback (Mục 6.1)
     * Ghi nhận đánh giá Hữu ích (GOOD) hoặc Báo sai (BAD) cho từng tin nhắn của AI
     */
    @PostMapping("/messages/{messageId}/feedback")
    public ResponseEntity<ApiResponse<Void>> recordFeedback(
            @PathVariable Long messageId,
            @Valid @RequestBody ChatMessageFeedbackRequest request,
            @AuthenticationPrincipal UserPrincipal user) {

        chatPersistenceService.recordFeedback(
                user.getUsername(),
                messageId,
                request.getFeedback(),
                request.getNote()
        );
        return ResponseEntity.ok(ApiResponse.success("Đã ghi nhận đánh giá của bạn. Cảm ơn bạn!", null));
    }

    private void enforceRateLimit(UserPrincipal user, HttpServletRequest httpRequest) {
        if (chatRateLimiterService == null) {
            return;
        }
        String userEmail = user != null ? user.getUsername() : null;
        String clientIp = extractClientIp(httpRequest);
        chatRateLimiterService.checkChatRateLimit(userEmail, clientIp);
    }

    private String extractClientIp(HttpServletRequest request) {
        if (request == null) {
            return null;
        }
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        return request.getRemoteAddr();
    }
}