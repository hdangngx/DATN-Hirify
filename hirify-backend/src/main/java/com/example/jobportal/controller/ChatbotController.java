package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.ChatSessionDetailResponse;
import com.example.jobportal.dto.response.ChatSessionResponse;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.GeminiChatService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
public class ChatbotController {

    private final GeminiChatService geminiChatService;

    public record ChatRequest(
            @NotBlank(message = "Tin nhắn không được để trống")
            @Size(max = 2000, message = "Tin nhắn tối đa 2000 ký tự")
            String message,
            Long sessionId // Bổ sung sessionId để phân biệt phiên cũ hay phiên mới
    ){
        // Constructor 1 tham số giúp tương thích ngược 100% với ChatbotControllerTest và code cũ
        public ChatRequest(String message) {
            this(message, null);
        }
    }

    @PostMapping(value = "/message", produces = MediaType.APPLICATION_JSON_VALUE + ";charset=UTF-8")
    public ResponseEntity<ApiResponse<Map<String, Object>>> send(
            @Valid @RequestBody ChatRequest request,
            @AuthenticationPrincipal UserPrincipal user) {

        boolean recruiter = user.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_RECRUITER"));

        // Gọi chat kèm sessionId; Backend tự xác thực JWT và bảo vệ quyền sở hữu
        GeminiChatService.ChatResult result = geminiChatService.chatWithSession(
                request.message().trim(),
                recruiter,
                user.getUsername(),
                request.sessionId()
        );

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

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public org.springframework.web.servlet.mvc.method.annotation.SseEmitter streamMessage(
            @Valid @RequestBody ChatRequest request,
            @AuthenticationPrincipal UserPrincipal user) {

        boolean recruiter = user.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_RECRUITER"));

        return geminiChatService.streamChat(
                request.message().trim(),
                recruiter,
                user.getUsername(),
                request.sessionId()
        );
    }
}