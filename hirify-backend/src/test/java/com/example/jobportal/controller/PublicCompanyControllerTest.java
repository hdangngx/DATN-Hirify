package com.example.jobportal.controller;

import com.example.jobportal.dto.response.CompanyPublicResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.service.JobService;
import com.example.jobportal.service.PublicCompanyService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.data.domain.PageImpl;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = PublicCompanyController.class)
@AutoConfigureMockMvc(addFilters = false)
@SuppressWarnings("null")
class PublicCompanyControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private PublicCompanyService publicCompanyService;
    @MockitoBean private JobService jobService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

    @Test
    @DisplayName("GET /api/v1/companies, /{id} và /{id}/jobs - Trả về thông tin công ty công khai")
    void publicCompanyEndpoints_Success() throws Exception {
        CompanyPublicResponse company = CompanyPublicResponse.builder()
                .id(1L)
                .name("FPT Software")
                .openJobs(5L)
                .build();
        JobResponse job = JobResponse.builder().id(10L).title("Java Developer").build();

        when(publicCompanyService.getCompanies("FPT", 1, 5)).thenReturn(new PageImpl<>(List.of(company)));
        when(publicCompanyService.getCompanyById(1L)).thenReturn(company);
        when(jobService.getPublishedJobsByCompany(1L, 0, 10)).thenReturn(new PageImpl<>(List.of(job)));

        mockMvc.perform(get("/api/v1/companies")
                        .param("keyword", "FPT")
                        .param("page", "1")
                        .param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].name").value("FPT Software"))
                .andExpect(jsonPath("$.data.totalElements").value(1));

        mockMvc.perform(get("/api/v1/companies/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.openJobs").value(5));

        mockMvc.perform(get("/api/v1/companies/1/jobs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].title").value("Java Developer"));
    }
}
