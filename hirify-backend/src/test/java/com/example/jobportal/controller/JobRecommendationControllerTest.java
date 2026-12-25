package com.example.jobportal.controller;

import com.example.jobportal.dto.response.JobRecommendationResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.AiJobMatchingService;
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

import java.util.List;

import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = CandidateController.class)
@AutoConfigureMockMvc(addFilters = false)
@SuppressWarnings("null")
class JobRecommendationControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private AiJobMatchingService aiJobMatchingService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;
    @MockitoBean private com.example.jobportal.service.CandidateService candidateService;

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
    @DisplayName("GET /api/v1/candidate/recommendations - Lấy danh sách việc làm gợi ý thành công (HTTP 200)")
    void getRecommendedJobs_Success() throws Exception {
        JobResponse job = JobResponse.builder().id(10L).title("Java Senior Engineer").location("Hà Nội").build();
        JobRecommendationResponse response = JobRecommendationResponse.builder()
                .job(job)
                .matchScore(85)
                .matchReasons(List.of("Kỹ năng trùng khớp 100%", "Địa điểm làm việc phù hợp"))
                .build();

        when(aiJobMatchingService.getRecommendedJobs(eq("candidate@hirify.vn"), anyInt(), anyInt()))
                .thenReturn(new PageImpl<>(List.of(response)));

        mockMvc.perform(get("/api/v1/candidate/recommendations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].matchScore").value(85))
                .andExpect(jsonPath("$.data.content[0].reasons[0]").value("Kỹ năng trùng khớp 100%"));
    }

    @Test
    @DisplayName("GET /api/v1/candidate/recommendations/jobs/{jobId} - Phân tích chi tiết khớp việc thành công")
    void getJobMatchDetail_Success() throws Exception {
        JobResponse job = JobResponse.builder().id(10L).title("Java Senior Engineer").build();
        JobRecommendationResponse response = JobRecommendationResponse.builder()
                .job(job)
                .matchScore(90)
                .skillMatchScore(100.0)
                .locationMatchScore(100.0)
                .build();

        when(aiJobMatchingService.getJobMatchDetail("candidate@hirify.vn", 10L)).thenReturn(response);

        mockMvc.perform(get("/api/v1/candidate/recommendations/jobs/10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.matchScore").value(90))
                .andExpect(jsonPath("$.data.skillMatchScore").value(100.0));
    }

    @Test
    @DisplayName("GET /api/v1/recommendations - Alias cũ vẫn hoạt động tương thích (HTTP 200)")
    void getRecommendedJobs_LegacyAlias_Success() throws Exception {
        JobResponse job = JobResponse.builder().id(10L).title("Java Senior Engineer").location("Hà Nội").build();
        JobRecommendationResponse response = JobRecommendationResponse.builder()
                .job(job)
                .matchScore(85)
                .matchReasons(List.of("Kỹ năng trùng khớp 100%"))
                .build();

        when(aiJobMatchingService.getRecommendedJobs(eq("candidate@hirify.vn"), anyInt(), anyInt()))
                .thenReturn(new PageImpl<>(List.of(response)));

        mockMvc.perform(get("/api/v1/recommendations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].matchScore").value(85));

        when(aiJobMatchingService.getJobMatchDetail("candidate@hirify.vn", 10L)).thenReturn(response);

        mockMvc.perform(get("/api/v1/recommendations/jobs/10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.matchScore").value(85));
    }
}