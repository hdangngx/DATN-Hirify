package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.ChatSessionDetailResponse;
import com.example.jobportal.dto.response.ChatSessionResponse;
import com.example.jobportal.entity.ChatMessage;
import com.example.jobportal.entity.ChatSession;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.ChatMessageRepository;
import com.example.jobportal.repository.ChatSessionRepository;
import com.example.jobportal.repository.UserRepository;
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

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyIterable;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class ChatPersistenceServiceImplTest {

    @Mock private ChatSessionRepository chatSessionRepository;
    @Mock private ChatMessageRepository chatMessageRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private ChatPersistenceServiceImpl chatPersistenceService;

    private User sampleUser;
    private ChatSession sampleSession;

    @BeforeEach
    void setUp() {
        sampleUser = User.builder().id(1L).email("candidate@hirify.vn").fullName("Trần Văn Ứng").build();
        sampleSession = ChatSession.builder()
                .id(100L)
                .user(sampleUser)
                .title("Tư vấn sửa CV Java")
                .messages("[]")
                .build();
        sampleSession.setCreatedAt(LocalDateTime.now());
        sampleSession.setUpdatedAt(LocalDateTime.now());
    }

    @Test
    @DisplayName("Lưu phiên và 2 tin nhắn USER/AI thành công trong Transaction")
    void saveChatSession_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(chatSessionRepository.save(any(ChatSession.class))).thenReturn(sampleSession);

        Long savedId = chatPersistenceService.saveChatSession("candidate@hirify.vn", null, "Câu hỏi", "Câu trả lời");

        assertThat(savedId).isEqualTo(100L);
        verify(chatSessionRepository, atLeastOnce()).save(any(ChatSession.class));
        verify(chatMessageRepository, times(1)).saveAll(anyIterable());
    }

    @Test
    @DisplayName("Lấy danh sách phiên trò chuyện của người dùng có phân trang")
    void getUserChatSessions_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(chatSessionRepository.findByUserIdOrderByUpdatedAtDesc(eq(1L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(sampleSession)));

        Page<ChatSessionResponse> page = chatPersistenceService.getUserChatSessions("candidate@hirify.vn", 0, 10);

        assertThat(page).isNotNull();
        assertThat(page.getContent()).hasSize(1);
        assertThat(page.getContent().get(0).getTitle()).isEqualTo("Tư vấn sửa CV Java");
    }

    @Test
    @DisplayName("Đọc chi tiết phiên: Ưu tiên bảng chat_messages chuẩn hóa")
    void getChatSessionDetail_PrefersChatMessages() {
        ChatMessage m1 = ChatMessage.builder().id(1L).sender("USER").content("Hỏi").build();
        ChatMessage m2 = ChatMessage.builder().id(2L).sender("AI").content("Đáp").build();

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(chatSessionRepository.findById(100L)).thenReturn(Optional.of(sampleSession));
        when(chatMessageRepository.findBySessionIdOrderByIdAsc(100L)).thenReturn(List.of(m1, m2));

        ChatSessionDetailResponse detail = chatPersistenceService.getChatSessionDetail("candidate@hirify.vn", 100L);

        assertThat(detail).isNotNull();
        assertThat(detail.getMessages()).hasSize(2);
        assertThat(detail.getMessages().get(0).get("content")).isEqualTo("Hỏi");
        assertThat(detail.getMessages().get(1).get("content")).isEqualTo("Đáp");
    }

    @Test
    @DisplayName("Chặn truy cập phiên của người dùng khác (chống IDOR)")
    void validateSessionOwnership_OtherUser_ThrowsUnauthorizedException() {
        User otherUser = User.builder().id(99L).email("other@hirify.vn").build();
        when(userRepository.findByEmail("other@hirify.vn")).thenReturn(Optional.of(otherUser));
        when(chatSessionRepository.findById(100L)).thenReturn(Optional.of(sampleSession));

        assertThatThrownBy(() -> chatPersistenceService.validateSessionOwnership("other@hirify.vn", 100L))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Bạn không có quyền");
    }

    @Test
    @DisplayName("Xóa phiên hội thoại thành công")
    void deleteChatSession_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(chatSessionRepository.findById(100L)).thenReturn(Optional.of(sampleSession));

        chatPersistenceService.deleteChatSession("candidate@hirify.vn", 100L);

        verify(chatSessionRepository, times(1)).delete(sampleSession);
    }

    @Test
    @DisplayName("getOrCreateSessionId: Trả về sessionId cũ nếu hợp lệ hoặc tạo mới session nếu sessionId null")
    void getOrCreateSessionId_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(chatSessionRepository.findById(100L)).thenReturn(Optional.of(sampleSession));
        when(chatSessionRepository.save(any(ChatSession.class))).thenReturn(sampleSession);

        // Trường hợp 1: Có sẵn sessionId
        Long existingId = chatPersistenceService.getOrCreateSessionId("candidate@hirify.vn", 100L, "Tin nhắn");
        assertThat(existingId).isEqualTo(100L);

        // Trường hợp 2: Chưa có sessionId -> Tự tạo session mới
        Long newId = chatPersistenceService.getOrCreateSessionId("candidate@hirify.vn", null, "Tin nhắn mới");
        assertThat(newId).isEqualTo(100L);
        verify(chatSessionRepository, times(1)).save(any(ChatSession.class));
    }

    @Test
    @DisplayName("recordFeedback: Chặn đánh giá tin nhắn không phải của AI")
    void recordFeedback_NonAiMessage_ThrowsBadRequestException() {
        ChatMessage userMsg = ChatMessage.builder()
                .id(5L)
                .session(sampleSession)
                .sender("USER")
                .content("Câu hỏi")
                .build();

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(chatMessageRepository.findById(5L)).thenReturn(Optional.of(userMsg));

        assertThatThrownBy(() -> chatPersistenceService.recordFeedback("candidate@hirify.vn", 5L, "GOOD", null))
                .isInstanceOf(com.example.jobportal.exception.BadRequestException.class)
                .hasMessageContaining("Chỉ có thể gửi đánh giá phản hồi đối với tin nhắn của AI");
    }

}