package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ResumeFileResponse;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.CandidateService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = ResumeFileController.class)
@AutoConfigureMockMvc(addFilters = false)
@SuppressWarnings("null")
class ResumeFileControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean private CandidateService candidateService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;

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
    @DisplayName("GET /api/v1/resumes/files/{filename} - Tải/Xem file CV thành công (HTTP 200)")
    void getResumeFile_Success() throws Exception {
        byte[] pdfContent = "%PDF-1.4 Mock Resume File".getBytes();
        ByteArrayResource resource = new ByteArrayResource(pdfContent);
        ResumeFileResponse fileResponse = ResumeFileResponse.builder()
            .resource(resource)
            .fileName("NguyenVanA_CV.pdf")
            .contentType("application/pdf")
            .build();

        when(candidateService.getResumeFile(eq("stored-uuid.pdf"), any()))
            .thenReturn(fileResponse);

        mockMvc.perform(get("/api/v1/resumes/files/stored-uuid.pdf"))
            .andExpect(status().isOk())
            .andExpect(header().string("Content-Disposition", "inline; filename=\"NguyenVanA_CV.pdf\""));
    }
}