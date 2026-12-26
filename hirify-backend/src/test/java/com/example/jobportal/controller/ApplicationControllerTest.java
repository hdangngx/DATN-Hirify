package com.example.jobportal.controller;

import com.example.jobportal.dto.request.ApplicationStatusUpdateRequest;
import com.example.jobportal.dto.request.ApplyJobRequest;
import com.example.jobportal.dto.response.ApplicationHistoryResponse;
import com.example.jobportal.entity.ApplicationStatus;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.ApplicationService;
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

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = ApplicationController.class)
@AutoConfigureMockMvc(addFilters = false)
@SuppressWarnings("null")
class ApplicationControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private ApplicationService applicationService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUpSecurityContext() {
        UserPrincipal principal = UserPrincipal.builder()
                .id(1L)
                .email("user@hirify.vn")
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
    @DisplayName("POST /api/v1/applications/apply - Nộp đơn ứng tuyển thành công")
    void applyJob_Success() throws Exception {
        ApplyJobRequest request = new ApplyJobRequest();
        request.setJobId(10L);
        request.setResumeId(20L);
        request.setCoverLetter("Mong muốn đồng hành cùng công ty.");

        ApplicationHistoryResponse response = ApplicationHistoryResponse.builder()
                .id(100L)
                .jobId(10L)
                .jobTitle("Java Backend Developer")
                .status(ApplicationStatus.PENDING)
                .build();

        when(applicationService.applyJob(eq("user@hirify.vn"), any(ApplyJobRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/applications/apply")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(100));
    }

    @Test
    @DisplayName("GET /api/v1/applications/my-applications & PUT status - Xem và cập nhật trạng thái đơn")
    void getAndUpdateApplications_Success() throws Exception {
        ApplicationHistoryResponse item = ApplicationHistoryResponse.builder()
                .id(100L)
                .status(ApplicationStatus.REVIEWING)
                .build();

        when(applicationService.getMyApplications("user@hirify.vn", 0, 10))
                .thenReturn(new PageImpl<>(List.of(item)));
        when(applicationService.updateApplicationStatus(eq("user@hirify.vn"), eq(5L), eq(100L), any(ApplicationStatusUpdateRequest.class)))
                .thenReturn(item);

        mockMvc.perform(get("/api/v1/applications/my-applications"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].id").value(100));

        ApplicationStatusUpdateRequest updateRequest = new ApplicationStatusUpdateRequest();
        updateRequest.setStatus(ApplicationStatus.REVIEWING);

        mockMvc.perform(put("/api/v1/applications/companies/5/100/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REVIEWING"));
    }

    @Test
    @DisplayName("GET /api/v1/applications/companies/{companyId}/jobs/{jobId} - Lọc ứng viên theo tin & kiểm tra 403")
    void getApplicationsByJob_ReturnsPageAndEnforcesForbidden() throws Exception {
        ApplicationHistoryResponse item = ApplicationHistoryResponse.builder()
                .id(101L)
                .jobId(10L)
                .jobTitle("Java Backend Developer")
                .candidateName("Nguyễn Văn A")
                .status(ApplicationStatus.PENDING)
                .build();

        when(applicationService.getApplicationsByJob("user@hirify.vn", 5L, 10L, 1, 10))
                .thenReturn(new PageImpl<>(List.of(item)));
        when(applicationService.getApplicationsByJob("user@hirify.vn", 5L, 999L, 0, 10))
                .thenThrow(new com.example.jobportal.exception.UnauthorizedException("Tin tuyển dụng không thuộc công ty này!"));

        mockMvc.perform(get("/api/v1/applications/companies/5/jobs/10")
                        .param("page", "1")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].jobId").value(10))
                .andExpect(jsonPath("$.data.content[0].candidateName").value("Nguyễn Văn A"));

        mockMvc.perform(get("/api/v1/applications/companies/5/jobs/999"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Tin tuyển dụng không thuộc công ty này!"));
    }
}
