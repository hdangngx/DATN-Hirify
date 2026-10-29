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
            String message
    ){}

    @PostMapping(value = "/message", produces = MediaType.APPLICATION_JSON_VALUE + ";charset=UTF-8")
    public ResponseEntity<ApiResponse<Map<String, String>>> send(
            @Valid @RequestBody ChatRequest request,
            @AuthenticationPrincipal UserPrincipal user) {
        boolean recruiter = user.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_RECRUITER"));
        String reply = geminiChatService.chat(
                request.message().trim(),
                recruiter,
                user.getUsername()
        );
        return ResponseEntity.ok(
                ApiResponse.success(Map.of("reply", reply))
        );
    }

    /**
     * BỔ SUNG 2.2: GET /api/v1/chat/sessions
     * Lấy danh sách các phiên trò chuyện của người dùng hiện tại (Candidate / Recruiter)
     */
    @GetMapping("/sessions")
    public ResponseEntity<ApiResponse<Page<ChatSessionResponse>>> getChatSessions(
            @AuthenticationPrincipal UserPrincipal user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<ChatSessionResponse> sessions = geminiChatService.getUserChatSessions(user.getUsername(), page, size);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách phiên trò chuyện thành công", sessions));
    }

    /**
     * BỔ SUNG 2.2: GET /api/v1/chat/sessions/{id}
     * Xem chi tiết tin nhắn trong một phiên hội thoại cụ thể theo ID
     */
    @GetMapping("/sessions/{id}")
    public ResponseEntity<ApiResponse<ChatSessionDetailResponse>> getChatSessionDetail(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal user) {
        ChatSessionDetailResponse detail = geminiChatService.getChatSessionDetail(user.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success("Xem chi tiết phiên trò chuyện thành công", detail));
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
                user.getUsername()
        );
    }
    
}