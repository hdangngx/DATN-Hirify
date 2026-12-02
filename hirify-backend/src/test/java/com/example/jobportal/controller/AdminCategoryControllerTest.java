package com.example.jobportal.controller;

import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AdminCategoryController.class)
@AutoConfigureMockMvc(addFilters = false)
class AdminCategoryControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private JobRepository jobRepository;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    @Test
    @DisplayName("GET /api/v1/admin/categories - Trả về danh sách danh mục sắp xếp theo số việc làm giảm dần")
    void getCategories_Success() throws Exception {
        when(jobRepository.countPublishedAndApprovedByCategory(eq(JobStatus.PUBLISHED), any(JobCategory.class)))
                .thenReturn(0L);
        when(jobRepository.countPublishedAndApprovedByCategory(JobStatus.PUBLISHED, JobCategory.INFORMATION_TECHNOLOGY))
                .thenReturn(15L);

        mockMvc.perform(get("/api/v1/admin/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].code").value("INFORMATION_TECHNOLOGY"))
                .andExpect(jsonPath("$.data[0].label").value("Công nghệ thông tin"))
                .andExpect(jsonPath("$.data[0].publishedJobs").value(15));
    }
}
