package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ChatSessionDetailResponse;
import com.example.jobportal.dto.response.ChatSessionResponse;
import com.example.jobportal.exception.RateLimitExceededException;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.GeminiChatService;
import com.example.jobportal.service.ChatRateLimiterService;
import com.example.jobportal.service.ChatPersistenceService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.data.domain.PageImpl;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.http.HttpHeaders;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;

@WebMvcTest(controllers = ChatbotController.class)
@AutoConfigureMockMvc(addFilters = false)
@SuppressWarnings("null")
class ChatbotControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @MockitoBean private GeminiChatService geminiChatService;
    @MockitoBean private ChatPersistenceService chatPersistenceService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;
    @MockitoBean private ChatRateLimiterService chatRateLimiterService;

    @BeforeEach
    void setUpSecurityContext() {
        UserPrincipal principal = UserPrincipal.builder()
                .id(1L)
                .email("candidate@hirify.vn")
                .password("Password123!")
                .isActive(true)
                .authorities(List.of(new SimpleGrantedAuthority("ROLE_CANDIDATE")))
                .build();
        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("POST /api/v1/chat/message - Gửi câu hỏi cho Chatbot AI thành công (HTTP 200)")
    void sendMessage_Success() throws Exception {
        ChatbotController.ChatRequest request = new ChatbotController.ChatRequest("Tư vấn lộ trình Java");

        when(geminiChatService.chatWithSession(eq("Tư vấn lộ trình Java"), eq(false), eq("candidate@hirify.vn"), isNull()))
                .thenReturn(new GeminiChatService.ChatResult("Dưới đây là lộ trình học Java Backend...", 0L));

        mockMvc.perform(post("/api/v1/chat/message")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.reply").value("Dưới đây là lộ trình học Java Backend..."));
    }

    @Test
    @DisplayName("POST /api/v1/chat/message - Lỗi Validation khi gửi tin nhắn rỗng (HTTP 400)")
    void sendMessage_EmptyMessage_Returns400() throws Exception {
        ChatbotController.ChatRequest request = new ChatbotController.ChatRequest("");

        mockMvc.perform(post("/api/v1/chat/message")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("GET /api/v1/chat/sessions - Lấy danh sách các phiên trò chuyện của người dùng")
    void getChatSessions_Success() throws Exception {
        ChatSessionResponse session = ChatSessionResponse.builder()
                .id(100L)
                .title("Tư vấn CV")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        when(geminiChatService.getUserChatSessions(eq("candidate@hirify.vn"), anyInt(), anyInt()))
                .thenReturn(new PageImpl<>(List.of(session)));

        mockMvc.perform(get("/api/v1/chat/sessions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].title").value("Tư vấn CV"));
    }

    @Test
    @DisplayName("GET /api/v1/chat/sessions/{id} - Xem chi tiết tin nhắn phiên trò chuyện")
    void getChatSessionDetail_Success() throws Exception {
        ChatSessionDetailResponse detail = ChatSessionDetailResponse.builder()
                .id(100L)
                .title("Tư vấn CV")
                .messages(List.of(Map.of("sender", "USER", "content", "Sửa CV giúp tôi")))
                .build();

        when(geminiChatService.getChatSessionDetail("candidate@hirify.vn", 100L)).thenReturn(detail);

        mockMvc.perform(get("/api/v1/chat/sessions/100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.messages[0].content").value("Sửa CV giúp tôi"));
    }

    @Test
    @DisplayName("POST /api/v1/chat/message - Trả về HTTP 429 Too Many Requests khi vượt Rate Limit")
    void sendMessage_RateLimitExceeded_Returns429() throws Exception {
        ChatbotController.ChatRequest request = new ChatbotController.ChatRequest("Tư vấn CV");
        doThrow(new RateLimitExceededException("Bạn đã gửi quá nhiều tin nhắn. Vui lòng đợi 30 giây.", 30L))
                .when(chatRateLimiterService).checkChatRateLimit(eq("candidate@hirify.vn"), anyString());

        mockMvc.perform(post("/api/v1/chat/message")
                        .header("X-Forwarded-For", "203.0.113.10")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string(HttpHeaders.RETRY_AFTER, "30"))
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Bạn đã gửi quá nhiều tin nhắn. Vui lòng đợi 30 giây."))
                .andExpect(jsonPath("$.data.retryAfterSeconds").value(30));
    }

    @Test
    @DisplayName("POST /api/v1/chat/messages/{messageId}/feedback - Ghi nhận đánh giá phản hồi AI thành công")
    void recordFeedback_Success() throws Exception {
        com.example.jobportal.dto.request.ChatMessageFeedbackRequest req =
                new com.example.jobportal.dto.request.ChatMessageFeedbackRequest("GOOD", "Rất đầy đủ");

        mockMvc.perform(post("/api/v1/chat/messages/10/feedback")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Đã ghi nhận đánh giá của bạn. Cảm ơn bạn!"));
    }

    @Test
    @DisplayName("POST /api/v1/chat/message - Hỗ trợ vai trò Nhà tuyển dụng (ROLE_RECRUITER)")
    void sendMessage_RecruiterRole_Success() throws Exception {
        UserPrincipal recruiter = UserPrincipal.builder()
                .id(2L)
                .email("recruiter@hirify.vn")
                .password("Password123!")
                .isActive(true)
                .authorities(List.of(new SimpleGrantedAuthority("ROLE_RECRUITER")))
                .build();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(recruiter, null, recruiter.getAuthorities()));

        when(geminiChatService.chatWithSession(eq("Viết JD Java"), eq(true), eq("recruiter@hirify.vn"), isNull()))
                .thenReturn(new GeminiChatService.ChatResult("Mẫu JD hoàn chỉnh...", 12L));

        mockMvc.perform(post("/api/v1/chat/message")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ChatbotController.ChatRequest("Viết JD Java"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.reply").value("Mẫu JD hoàn chỉnh..."));
    }

    @Test
    @DisplayName("POST /api/v1/chat/message - Hỗ trợ vai trò Quản trị viên (ROLE_ADMIN)")
    void sendMessage_AdminRole_Success() throws Exception {
        UserPrincipal admin = UserPrincipal.builder()
                .id(3L)
                .email("admin@hirify.vn")
                .password("Password123!")
                .isActive(true)
                .authorities(List.of(new SimpleGrantedAuthority("ROLE_ADMIN")))
                .build();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(admin, null, admin.getAuthorities()));

        when(geminiChatService.chatWithSessionForRole(eq("Tiêu chí duyệt tin"), eq("ADMIN"), eq("admin@hirify.vn"), isNull()))
                .thenReturn(new GeminiChatService.ChatResult("Bộ tiêu chí kiểm duyệt...", 15L));

        mockMvc.perform(post("/api/v1/chat/message")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ChatbotController.ChatRequest("Tiêu chí duyệt tin"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.reply").value("Bộ tiêu chí kiểm duyệt..."));
    }

}