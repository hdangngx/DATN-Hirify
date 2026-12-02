package com.example.jobportal.controller;

import com.example.jobportal.dto.request.InterviewScheduleRequest;
import com.example.jobportal.dto.response.InterviewResponse;
import com.example.jobportal.entity.InterviewStatus;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.InterviewService;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = InterviewController.class)
@AutoConfigureMockMvc(addFilters = false)
@SuppressWarnings("null")
class InterviewControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private InterviewService interviewService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @BeforeEach
    void setUpSecurityContext() {
        UserPrincipal principal = UserPrincipal.builder()
                .id(1L)
                .email("hr@fpt.vn")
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
    @DisplayName("POST /api/v1/recruiter/companies/{cId}/applications/{aId}/interview - Lên lịch phỏng vấn thành công")
    void scheduleInterview_Success() throws Exception {
        InterviewScheduleRequest request = new InterviewScheduleRequest();
        request.setInterviewTime(LocalDateTime.of(2026, 12, 15, 10, 0));
        request.setLocationOrLink("https://meet.google.com/test");

        InterviewResponse response = InterviewResponse.builder()
                .id(50L)
                .jobTitle("Java Backend Developer")
                .status(InterviewStatus.SCHEDULED)
                .build();

        when(interviewService.scheduleInterview(eq("hr@fpt.vn"), eq(10L), eq(40L), any(InterviewScheduleRequest.class)))
                .thenReturn(response);

        mockMvc.perform(post("/api/v1/recruiter/companies/10/applications/40/interview")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(50));
    }

    @Test
    @DisplayName("GET /api/v1/candidate/interviews & PATCH status - Lấy danh sách và cập nhật trạng thái")
    void getAndUpdateInterviews_Success() throws Exception {
        InterviewResponse response = InterviewResponse.builder()
                .id(50L)
                .status(InterviewStatus.COMPLETED)
                .build();

        when(interviewService.getCandidateInterviews("hr@fpt.vn")).thenReturn(List.of(response));
        when(interviewService.updateInterviewStatus("hr@fpt.vn", 10L, 50L, InterviewStatus.COMPLETED))
                .thenReturn(response);

        mockMvc.perform(get("/api/v1/candidate/interviews"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].id").value(50));

        mockMvc.perform(patch("/api/v1/recruiter/companies/10/interviews/50/status")
                        .param("status", "COMPLETED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));
    }
}
