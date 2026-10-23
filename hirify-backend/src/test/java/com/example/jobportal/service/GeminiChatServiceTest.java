package com.example.jobportal.service;

import com.example.jobportal.entity.ChatSession;
import com.example.jobportal.entity.User;
import com.example.jobportal.repository.ChatSessionRepository;
import com.example.jobportal.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class GeminiChatServiceTest {

    @Mock private ChatSessionRepository chatSessionRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private GeminiChatService geminiChatService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(geminiChatService, "apikey", "");
        ReflectionTestUtils.setField(geminiChatService, "openAiApiKey", "");
    }

    @Test
    @DisplayName("Chat trả về thông báo lỗi thân thiện khi chưa cấu hình API Key")
    void chat_NoApiKey_ReturnsWarningMessage() {
        String reply = geminiChatService.chat("Tư vấn viết CV giúp tôi", false, "candidate@hirify.vn");

        assertThat(reply).isNotNull();
        assertThat(reply).contains("Chưa cấu hình GEMINI_API_KEY");
    }

    @Test
    @DisplayName("Lưu lịch sử cuộc trò chuyện vào cơ sở dữ liệu (chat_sessions)")
    void saveChatSession_Success() {
        User user = User.builder().id(1L).email("candidate@hirify.vn").build();
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(user));
        when(chatSessionRepository.findFirstByUserIdOrderByUpdatedAtDesc(1L)).thenReturn(Optional.empty());

        geminiChatService.saveChatSession("candidate@hirify.vn", "Xin chào AI", "Chào bạn, tôi là Hirify AI");

        verify(chatSessionRepository, times(1)).save(any(ChatSession.class));
    }
}