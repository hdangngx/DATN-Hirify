package com.example.jobportal.controller;

import com.example.jobportal.dto.response.CandidateProfileResponse;
import com.example.jobportal.dto.response.CvParsedDataResponse;
import com.example.jobportal.dto.response.ResumeResponse;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.CustomUserDetailsService;
import com.example.jobportal.security.JwtAuthenticationFilter;
import com.example.jobportal.security.JwtTokenProvider;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.CandidateService;
import com.example.jobportal.service.AiJobMatchingService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = CandidateController.class)
@AutoConfigureMockMvc(addFilters = false)
class CandidateControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean private CandidateService candidateService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private JwtTokenProvider tokenProvider;
    @MockitoBean private JwtAuthenticationFilter jwtAuthenticationFilter;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;
    @MockitoBean private AiJobMatchingService aiJobMatchingService;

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
    @DisplayName("POST /api/v1/candidate/resumes/upload - Tải CV lên thành công (HTTP 200)")
    void uploadResume_Success() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "cv.pdf",
                "application/pdf",
                "%PDF-1.4 content".getBytes()
        );
        ResumeResponse mockResponse = ResumeResponse.builder()
                .id(10L)
                .title("CV Java 2026")
                .fileUrl("/api/v1/resumes/files/uuid.pdf")
                .parsingStatus("SUCCESS")
                .build();

        when(candidateService.uploadResume(any(), eq("CV Java 2026"), eq(false), any()))
                .thenReturn(mockResponse);

        mockMvc.perform(multipart("/api/v1/candidate/resumes/upload")
                .file(file)
                .param("title", "CV Java 2026")
                .param("isDefault", "false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(10))
                .andExpect(jsonPath("$.data.parsingStatus").value("SUCCESS"));
    }

    @Test
    @DisplayName("POST /api/v1/candidate/resumes/upload - Vượt quá 5MB trả về HTTP 400 (DEF-01 / TC-CAND-08)")
    void uploadResume_MaxUploadSizeExceeded_Returns400() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "oversize.pdf",
                "application/pdf",
                "%PDF-1.4 content".getBytes()
        );

        when(candidateService.uploadResume(any(), eq("CV Quá Lớn"), eq(false), any()))
                .thenThrow(new MaxUploadSizeExceededException(5L * 1024 * 1024));

        mockMvc.perform(multipart("/api/v1/candidate/resumes/upload")
                .file(file)
                .param("title", "CV Quá Lớn")
                .param("isDefault", "false"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("CV không được vượt quá 5 MB"));
    }

    @Test
    @DisplayName("POST /api/v1/candidate/resumes/{id}/parse - Phân tích CV qua AI thành công")
    void parseResume_Success() throws Exception {
        CvParsedDataResponse parsedData = CvParsedDataResponse.builder()
                .fullName("Trần Văn Ứng")
                .headline("Java Developer")
                .experienceYears(2)
                .extractedSkills(List.of("Java", "Spring Boot"))
                .suggestedCategory("INFORMATION_TECHNOLOGY")
                .build();

        when(candidateService.parseResumeById(any(), eq(10L))).thenReturn(parsedData);

        mockMvc.perform(post("/api/v1/candidate/resumes/10/parse"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.fullName").value("Trần Văn Ứng"))
                .andExpect(jsonPath("$.data.suggestedCategory").value("INFORMATION_TECHNOLOGY"));
    }

    @Test
    @DisplayName("POST /api/v1/candidate/profile/auto-fill-from-cv/{resumeId} - Tự động cập nhật profile từ CV thành công")
    void autoFillProfileFromCv_Success() throws Exception {
        CandidateProfileResponse profile = CandidateProfileResponse.builder()
                .id(1L)
                .fullName("Trần Văn Ứng")
                .headline("Java Developer")
                .experienceYears(2)
                .desiredPosition("Software Engineer")
                .build();

        when(candidateService.autoFillProfileFromCv(any(), eq(10L))).thenReturn(profile);

        mockMvc.perform(post("/api/v1/candidate/profile/auto-fill-from-cv/10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.desiredPosition").value("Software Engineer"));
    }

    @Test
    @DisplayName("PUT /api/v1/candidate/profile - Chấp nhận expectedSalary hợp lệ và null")
    void updateProfile_ExpectedSalary_ValidAndNull() throws Exception {
        CandidateProfileResponse validRes = CandidateProfileResponse.builder()
                .id(1L)
                .fullName("Trần Văn Ứng")
                .expectedSalary(new BigDecimal("20000000"))
                .build();
        when(candidateService.updateMyProfile(any(), any())).thenReturn(validRes);

        mockMvc.perform(put("/api/v1/candidate/profile")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Trần Văn Ứng\",\"expectedSalary\":20000000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.expectedSalary").value(20000000));

        CandidateProfileResponse nullRes = CandidateProfileResponse.builder()
                .id(1L)
                .fullName("Trần Văn Ứng")
                .expectedSalary(null)
                .build();
        when(candidateService.updateMyProfile(any(), any())).thenReturn(nullRes);

        mockMvc.perform(put("/api/v1/candidate/profile")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Trần Văn Ứng\",\"expectedSalary\":null}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @DisplayName("PUT /api/v1/candidate/profile - Từ chối expectedSalary âm hoặc bằng 0 (HTTP 400)")
    void updateProfile_InvalidExpectedSalary_Returns400() throws Exception {
        mockMvc.perform(put("/api/v1/candidate/profile")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Trần Văn Ứng\",\"expectedSalary\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        mockMvc.perform(put("/api/v1/candidate/profile")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Trần Văn Ứng\",\"expectedSalary\":-5000000}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("GET /api/v1/candidate/resumes/{id}/parsed-data & POST auto-fill với body review")
    void getSavedParsedResumeAndApplyReviewedProfile_Success() throws Exception {
        com.example.jobportal.dto.response.CvParsedDataResponse saved =
                com.example.jobportal.dto.response.CvParsedDataResponse.builder()
                        .fullName("Nguyễn Văn An")
                        .desiredPosition("Java Developer")
                        .experienceYears(3)
                        .location("Hà Nội")
                        .build();
        when(candidateService.getSavedParsedResume(any(), eq(10L))).thenReturn(saved);

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/v1/candidate/resumes/10/parsed-data"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.fullName").value("Nguyễn Văn An"))
                .andExpect(jsonPath("$.data.desiredPosition").value("Java Developer"));

        CandidateProfileResponse profile = CandidateProfileResponse.builder()
                .id(1L)
                .fullName("Nguyễn Đã Sửa")
                .location("TP. Hồ Chí Minh")
                .build();
        when(candidateService.applyReviewedCvToProfile(any(), eq(10L), any())).thenReturn(profile);

        mockMvc.perform(post("/api/v1/candidate/profile/auto-fill-from-cv/10")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"Nguyễn Đã Sửa\",\"location\":\"TP. Hồ Chí Minh\",\"skills\":[\"Java\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.fullName").value("Nguyễn Đã Sửa"));
    }
}