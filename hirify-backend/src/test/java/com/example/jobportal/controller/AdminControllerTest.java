package com.example.jobportal.controller;

import com.example.jobportal.dto.response.AdminChatLogResponse;
import com.example.jobportal.dto.response.AdminDashboardResponse;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.AdminService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.data.domain.PageImpl;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import com.example.jobportal.exception.ConflictException;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AdminController.class)
@AutoConfigureMockMvc(addFilters = false)
@SuppressWarnings("null")
class AdminControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private AdminService adminService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    @BeforeEach
    void setUpSecurityContext() {
        UserPrincipal principal = UserPrincipal.builder()
                .id(999L)
                .email("admin@hirify.vn")
                .password("Password123!")
                .isActive(true)
                .authorities(List.of(new SimpleGrantedAuthority("ROLE_ADMIN")))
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
    @DisplayName("GET /api/v1/admin/dashboard/stats - Lấy thống kê Dashboard Admin thành công")
    void getDashboardStats_Success() throws Exception {
        AdminDashboardResponse stats = AdminDashboardResponse.builder()
                .totalUsers(100)
                .totalCandidates(80)
                .totalRecruiters(20)
                .totalCompanies(10)
                .totalJobs(50)
                .totalApplications(200)
                .build();

        when(adminService.getDashboardStats()).thenReturn(stats);

        mockMvc.perform(get("/api/v1/admin/dashboard/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalUsers").value(100));
    }

    @Test
    @DisplayName("GET /api/v1/admin/chat-logs - Lấy danh sách Nhật ký Chatbot AI cho Admin thành công (HTTP 200)")
    void getChatLogs_Success() throws Exception {
        AdminChatLogResponse logResponse = AdminChatLogResponse.builder()
                .id(1L)
                .userId(10L)
                .userFullName("Trần Văn Ứng")
                .userEmail("candidate@hirify.vn")
                .userRole("ROLE_CANDIDATE")
                .title("Tư vấn sửa CV")
                .messages(List.of(Map.of("sender", "USER", "content", "Hỏi AI")))
                .createdAt(LocalDateTime.now())
                .build();

        when(adminService.getChatLogs(any(), anyInt(), anyInt()))
                .thenReturn(new PageImpl<>(List.of(logResponse)));

        mockMvc.perform(get("/api/v1/admin/chat-logs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].userEmail").value("candidate@hirify.vn"))
                .andExpect(jsonPath("$.data.content[0].title").value("Tư vấn sửa CV"));
    }

    @Test
    @DisplayName("GET/PATCH /api/v1/admin/moderation/jobs - Alias kiểm duyệt sau khi hợp nhất vào AdminController")
    void moderationAliasEndpoints_Success() throws Exception {
        com.example.jobportal.dto.response.JobResponse pendingJob = com.example.jobportal.dto.response.JobResponse.builder()
                .id(42L)
                .title("Backend Engineer")
                .status(com.example.jobportal.entity.JobStatus.PENDING_APPROVAL)
                .build();
        com.example.jobportal.dto.response.JobResponse approvedJob = com.example.jobportal.dto.response.JobResponse.builder()
                .id(42L)
                .title("Backend Engineer")
                .status(com.example.jobportal.entity.JobStatus.PUBLISHED)
                .build();
        com.example.jobportal.dto.response.JobResponse rejectedJob = com.example.jobportal.dto.response.JobResponse.builder()
                .id(42L)
                .title("Backend Engineer")
                .status(com.example.jobportal.entity.JobStatus.REJECTED)
                .build();

        when(adminService.getPendingJobs(0, 10)).thenReturn(new PageImpl<>(List.of(pendingJob)));
        when(adminService.approveJob(42L)).thenReturn(approvedJob);
        when(adminService.rejectJob(42L, "Không phù hợp")).thenReturn(rejectedJob);

        mockMvc.perform(get("/api/v1/admin/moderation/jobs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].id").value(42));

        mockMvc.perform(patch("/api/v1/admin/moderation/jobs/42/approve"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("PUBLISHED"));

        mockMvc.perform(patch("/api/v1/admin/moderation/jobs/42/reject").param("reason", "Không phù hợp"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("REJECTED"));
    }

    @Test
    @DisplayName("DELETE /api/v1/admin/jobs/{jobId} - Trả HTTP 409 khi tin có lịch phỏng vấn liên quan")
    void deleteJob_WithRelatedInterviews_ReturnsConflict() throws Exception {
        doThrow(new ConflictException(ConflictException.JOB_HAS_RELATED_INTERVIEWS))
                .when(adminService).deleteJob(42L);

        mockMvc.perform(delete("/api/v1/admin/jobs/42"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(ConflictException.JOB_HAS_RELATED_INTERVIEWS));
    }
}