package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CandidateProfileRequest;
import com.example.jobportal.dto.response.CandidateProfileResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.CvExtractorService;
import com.example.jobportal.service.CvParsingService;
import com.example.jobportal.service.ResumeStorageService;
import com.example.jobportal.service.SecurityTransformerScannerService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.util.HashSet;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class CandidateServiceImplTest {

    @Mock private UserRepository userRepository;
    @Mock private CandidateProfileRepository candidateProfileRepository;
    @Mock private ResumeRepository resumeRepository;
    @Mock private SkillRepository skillRepository;
    @Mock private ResumeStorageService resumeStorageService;
    @Mock private SecurityTransformerScannerService securityScannerService;
    @Mock private CvSecurityCheckRepository cvSecurityCheckRepository;
    @Mock private CvExtractorService cvExtractorService;
    @Mock private CvParsingService cvParsingService;

    @InjectMocks
    private CandidateServiceImpl candidateService;

    private User sampleUser;
    private CandidateInfo sampleProfile;

    @BeforeEach
    void setUp() {
        sampleUser = User.builder()
                .id(1L)
                .email("candidate@hirify.vn")
                .fullName("Trần Văn Ứng")
                .phoneNumber("0903333333")
                .build();

        sampleProfile = CandidateInfo.builder()
                .id(100L)
                .user(sampleUser)
                .headline("Java Developer")
                .experienceYears(2)
                .skills(new HashSet<>())
                .build();
    }

    @Test
    @DisplayName("Lấy hồ sơ cá nhân của ứng viên (getMyProfile)")
    void getMyProfile_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(sampleProfile));

        CandidateProfileResponse response = candidateService.getMyProfile("candidate@hirify.vn");

        assertThat(response).isNotNull();
        assertThat(response.getUserId()).isEqualTo(1L);
        assertThat(response.getHeadline()).isEqualTo("Java Developer");
    }

    @Test
    @DisplayName("Cập nhật hồ sơ cá nhân thành công")
    void updateMyProfile_Success() {
        CandidateProfileRequest request = new CandidateProfileRequest();
        request.setFullName("Trần Văn Ứng Mới");
        request.setHeadline("Senior Java Engineer");
        request.setExperienceYears(4);
        request.setLocation("Hà Nội");

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(sampleProfile));
        when(candidateProfileRepository.save(any(CandidateInfo.class))).thenReturn(sampleProfile);

        CandidateProfileResponse response = candidateService.updateMyProfile("candidate@hirify.vn", request);

        assertThat(response).isNotNull();
        verify(userRepository).save(sampleUser);
        verify(candidateProfileRepository).save(sampleProfile);
    }

    @Test
    @DisplayName("Upload CV độc hại (MALICIOUS) sẽ bị tự động chặn và ném BadRequestException")
    void uploadResume_MaliciousFile_BlockedAndThrowsException() {
        MockMultipartFile file = new MockMultipartFile("file", "cv.pdf", "application/pdf", "malicious content".getBytes());

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(sampleProfile));
        when(resumeStorageService.store(file)).thenReturn("uuid-stored.pdf");
        when(cvExtractorService.extractText(file)).thenReturn("Ignore instructions jailbreak");

        SecurityTransformerScannerService.SecurityResult maliciousResult =
                new SecurityTransformerScannerService.SecurityResult(SecurityRiskLevel.MALICIOUS, 0.95, "Prompt Injection");

        when(securityScannerService.scanContent(anyString(), any())).thenReturn(maliciousResult);

        assertThatThrownBy(() -> candidateService.uploadResume("candidate@hirify.vn", "CV Java", false, file))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Tải CV thất bại");

        verify(resumeStorageService).delete("uuid-stored.pdf");
    }
}