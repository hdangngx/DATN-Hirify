package com.example.jobportal.controller;

import com.example.jobportal.dto.response.HomeStatsResponse;
import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.service.PublicHomeService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = PublicHomeController.class)
@AutoConfigureMockMvc(addFilters = false)
class PublicHomeControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private PublicHomeService publicHomeService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    @Test
    @DisplayName("GET /api/v1/home/stats - Trả về thống kê trang chủ công khai")
    void getHomeStats_Success() throws Exception {
        HomeStatsResponse stats = HomeStatsResponse.builder()
                .openJobs(50L)
                .companies(20L)
                .candidates(120L)
                .categoryCounts(Map.of(JobCategory.INFORMATION_TECHNOLOGY, 35L))
                .build();

        when(publicHomeService.getHomeStats()).thenReturn(stats);

        mockMvc.perform(get("/api/v1/home/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.openJobs").value(50))
                .andExpect(jsonPath("$.data.companies").value(20))
                .andExpect(jsonPath("$.data.candidates").value(120));
    }
}
