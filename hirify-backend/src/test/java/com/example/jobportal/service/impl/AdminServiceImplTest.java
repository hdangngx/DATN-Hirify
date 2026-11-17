package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.AdminChatLogResponse;
import com.example.jobportal.entity.ChatSession;
import com.example.jobportal.entity.Role;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.User;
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

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class AdminServiceImplTest {

    @Mock private SkillRepository skillRepository;
    @Mock private UserRepository userRepository;
    @Mock private CompanyRepository companyRepository;
    @Mock private CompanyRecruiterRepository companyRecruiterRepository;
    @Mock private JobRepository jobRepository;
    @Mock private ApplicationRepository applicationRepository;
    @Mock private ChatSessionRepository chatSessionRepository;
    @Mock private ChatMessageRepository chatMessageRepository;

    @InjectMocks
    private AdminServiceImpl adminService;

    private User sampleUser;
    private ChatSession sampleSession;

    @BeforeEach
    void setUp() {
        Role roleCandidate = Role.builder().id(3L).name(RoleName.ROLE_CANDIDATE).build();
        sampleUser = User.builder().id(10L).email("candidate@hirify.vn").fullName("Trần Văn Ứng").role(roleCandidate).build();

        sampleSession = ChatSession.builder()
                .id(1L)
                .user(sampleUser)
                .title("Hội thoại AI")
                .messages("[{\"sender\":\"USER\",\"content\":\"Xin chào AI\"}]")
                .build();
        sampleSession.setCreatedAt(LocalDateTime.now());
        sampleSession.setUpdatedAt(LocalDateTime.now());
    }

    @Test
    @DisplayName("Lấy danh sách nhật ký trò chuyện AI cho Admin (getChatLogs) với phân trang & tìm kiếm")
    void getChatLogs_Success() {
        when(chatSessionRepository.findAllChatLogs(eq("candidate"), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(sampleSession)));

        Page<AdminChatLogResponse> result = adminService.getChatLogs("candidate", 0, 10);

        assertThat(result).isNotNull();
        assertThat(result.getContent()).hasSize(1);

        AdminChatLogResponse log = result.getContent().get(0);
        assertThat(log.getUserEmail()).isEqualTo("candidate@hirify.vn");
        assertThat(log.getUserFullName()).isEqualTo("Trần Văn Ứng");
        assertThat(log.getMessages()).hasSize(1);
    }
}