package com.example.jobportal.service;

import com.example.jobportal.dto.response.ChatSessionDetailResponse;
import com.example.jobportal.dto.response.ChatSessionResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class GeminiChatServiceTest {

    @Mock private ChatSessionRepository chatSessionRepository;
    @Mock private UserRepository userRepository;
    @Mock private CandidateProfileRepository candidateProfileRepository;
    @Mock private CompanyRecruiterRepository companyRecruiterRepository;
    @Mock private JobRepository jobRepository;

    @InjectMocks
    private GeminiChatService geminiChatService;

    private User sampleUser;
    private ChatSession sampleSession;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(geminiChatService, "apikey", "");
        ReflectionTestUtils.setField(geminiChatService, "openAiApiKey", "");

        sampleUser = User.builder().id(1L).email("candidate@hirify.vn").fullName("Trần Văn Ứng").build();

        sampleSession = ChatSession.builder()
                .id(100L)
                .user(sampleUser)
                .title("Tư vấn sửa CV Java")
                .messages("[{\"sender\":\"USER\",\"content\":\"Sửa CV giúp tôi\"},{\"sender\":\"AI\",\"content\":\"Bạn muốn sửa phần nào?\"}]")
                .build();
        sampleSession.setCreatedAt(LocalDateTime.now());
        sampleSession.setUpdatedAt(LocalDateTime.now());
    }

    @Test
    @DisplayName("Chat trả về thông báo chưa cấu hình API Key khi không có key")
    void chat_NoApiKey_ReturnsWarningMessage() {
        String reply = geminiChatService.chat("Tư vấn viết CV giúp tôi", false, "candidate@hirify.vn");
        assertThat(reply).isNotNull();
        assertThat(reply).contains("Chưa cấu hình GEMINI_API_KEY");
    }

    @Test
    @DisplayName("Tự động lưu lịch sử cuộc trò chuyện vào CSDL bảng chat_sessions")
    void saveChatSession_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(chatSessionRepository.save(any(ChatSession.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        geminiChatService.saveChatSession("candidate@hirify.vn", "Xin chào AI", "Chào bạn, tôi là Hirify AI");

        verify(chatSessionRepository, times(1)).save(any(ChatSession.class));
    }

    @Test
    @DisplayName("Lấy danh sách các phiên trò chuyện của người dùng hiện tại")
    void getUserChatSessions_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(chatSessionRepository.findByUserIdOrderByUpdatedAtDesc(eq(1L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(sampleSession)));

        Page<ChatSessionResponse> page = geminiChatService.getUserChatSessions("candidate@hirify.vn", 0, 10);

        assertThat(page).isNotNull();
        assertThat(page.getContent()).hasSize(1);
        assertThat(page.getContent().get(0).getTitle()).isEqualTo("Tư vấn sửa CV Java");
    }

    @Test
    @DisplayName("Xem chi tiết tin nhắn trong một phiên trò chuyện cụ thể")
    void getChatSessionDetail_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(chatSessionRepository.findById(100L)).thenReturn(Optional.of(sampleSession));

        ChatSessionDetailResponse detail = geminiChatService.getChatSessionDetail("candidate@hirify.vn", 100L);

        assertThat(detail).isNotNull();
        assertThat(detail.getId()).isEqualTo(100L);
        assertThat(detail.getMessages()).hasSize(2);
        assertThat(detail.getMessages().get(0).get("content")).isEqualTo("Sửa CV giúp tôi");
    }

    @Test
    @DisplayName("Không được phép xem chi tiết phiên trò chuyện của người dùng khác")
    void getChatSessionDetail_UnauthorizedUser_ThrowsException() {
        User otherUser = User.builder().id(99L).email("other@hirify.vn").build();
        when(userRepository.findByEmail("other@hirify.vn")).thenReturn(Optional.of(otherUser));
        when(chatSessionRepository.findById(100L)).thenReturn(Optional.of(sampleSession));

        assertThatThrownBy(() -> geminiChatService.getChatSessionDetail("other@hirify.vn", 100L))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Bạn không có quyền truy cập phiên hội thoại này");
    }

    @Test
    @DisplayName("Không được phép gửi tin nhắn vào phiên trò chuyện của người dùng khác (IDOR)")
    void chatWithSession_UnauthorizedSession_ThrowsException() {
        User otherUser = User.builder().id(99L).email("other@hirify.vn").build();
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(chatSessionRepository.findById(100L)).thenReturn(Optional.of(ChatSession.builder()
                .id(100L)
                .user(otherUser)
                .build()));

        assertThatThrownBy(() -> geminiChatService.chatWithSession("Tiếp tục nói chuyện", false, "candidate@hirify.vn", 100L))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Bạn không có quyền truy cập hoặc tiếp tục phiên hội thoại này!");
    }
    
}