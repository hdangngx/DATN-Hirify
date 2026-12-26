package com.example.jobportal.controller;

import com.example.jobportal.exception.ConflictException;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.AiJobMatchingService;
import com.example.jobportal.service.JobService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = RecruiterController.class)
@AutoConfigureMockMvc(addFilters = false)
@SuppressWarnings("null")
class RecruiterControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private JobService jobService;
    @MockitoBean private AiJobMatchingService aiJobMatchingService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    @BeforeEach
    void setUpSecurityContext() {
        UserPrincipal principal = UserPrincipal.builder()
                .id(2L)
                .email("hr@fptsoftware.com.vn")
                .password("Password123!")
                .isActive(true)
                .authorities(List.of(new SimpleGrantedAuthority("ROLE_RECRUITER")))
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
    @DisplayName("DELETE /api/v1/recruiter/companies/{companyId}/jobs/{jobId} - Trả HTTP 409 khi tin có lịch phỏng vấn")
    void deleteJob_WithRelatedInterviews_ReturnsConflict() throws Exception {
        doThrow(new ConflictException(ConflictException.JOB_HAS_RELATED_INTERVIEWS))
                .when(jobService).deleteJob("hr@fptsoftware.com.vn", 10L, 50L);

        mockMvc.perform(delete("/api/v1/recruiter/companies/10/jobs/50"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(ConflictException.JOB_HAS_RELATED_INTERVIEWS));
    }

    @Test
    @DisplayName("DELETE /api/v1/recruiter/companies/{companyId}/jobs/{jobId} - Trả HTTP 200 khi xóa thành công")
    void deleteJob_WithoutRelatedInterviews_ReturnsOk() throws Exception {
        doNothing().when(jobService).deleteJob("hr@fptsoftware.com.vn", 10L, 51L);

        mockMvc.perform(delete("/api/v1/recruiter/companies/10/jobs/51"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }
}
