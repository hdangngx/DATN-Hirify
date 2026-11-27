package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CandidateProfileRequest;
import com.example.jobportal.dto.response.CandidateProfileResponse;
import com.example.jobportal.dto.response.ResumeFileResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.UnauthorizedException;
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
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mock.web.MockMultipartFile;

import java.util.HashSet;
import java.util.Optional;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class CandidateServiceImplTest {

    @Mock private UserRepository userRepository;
    @Mock private ApplicationRepository applicationRepository;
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

    @Test
    @DisplayName("updateMyProfile cập nhật và trả về desiredPosition chính xác (Mục 5.2)")
    void updateMyProfile_UpdatesDesiredPositionCorrectly() {
        CandidateProfileRequest request = new CandidateProfileRequest();
        request.setFullName("Trần Văn Ứng Mới");
        request.setHeadline("Senior Java Engineer");
        request.setDesiredPosition("Tech Lead Java");
        request.setExperienceYears(4);
        request.setLocation("Hà Nội");

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(sampleProfile));
        when(candidateProfileRepository.save(any(CandidateInfo.class))).thenAnswer(i -> i.getArgument(0));

        CandidateProfileResponse response = candidateService.updateMyProfile("candidate@hirify.vn", request);

        assertThat(response).isNotNull();
        assertThat(response.getDesiredPosition()).isEqualTo("Tech Lead Java");
        assertThat(sampleProfile.getDesiredPosition()).isEqualTo("Tech Lead Java");
    }

    @Test
    @DisplayName("enrichProfileFromDefaultResumeIfEmpty tự động trích xuất kỹ năng có thật trong CV khi hồ sơ rỗng kỹ năng")
    void enrichProfileFromDefaultResumeIfEmpty_FillsSkillsFromDefaultResume() {
        sampleProfile.setSkills(new HashSet<>()); // Hồ sơ hoàn toàn trống kỹ năng
        Resume defaultResume = Resume.builder()
                .id(50L)
                .isDefault(true)
                .extractedText("Lập trình viên có kinh nghiệm với Java, Spring Boot và Docker.")
                .build();

        Skill skillJava = Skill.builder().id(1L).name("Java").build();
        Skill skillSpring = Skill.builder().id(2L).name("Spring Boot").build();
        Skill skillPython = Skill.builder().id(3L).name("Python").build();

        when(resumeRepository.findByCandidateInfoIdAndIsDefaultTrue(100L)).thenReturn(List.of(defaultResume));
        when(skillRepository.findAll()).thenReturn(List.of(skillJava, skillSpring, skillPython));
        when(candidateProfileRepository.save(any(CandidateInfo.class))).thenAnswer(i -> i.getArgument(0));

        candidateService.enrichProfileFromDefaultResumeIfEmpty(sampleProfile);

        assertThat(sampleProfile.getSkills()).extracting(Skill::getName).containsExactlyInAnyOrder("Java", "Spring Boot");
        assertThat(sampleProfile.getSkills()).extracting(Skill::getName).doesNotContain("Python");
        verify(candidateProfileRepository, times(1)).save(sampleProfile);
    }

    @Test
    @DisplayName("Nhà tuyển dụng KHÔNG được xem CV của ứng viên chưa từng nộp hồ sơ vào công ty")
    void getResumeFile_WhenRecruiterAndCandidateNotApplied_ThrowsUnauthorizedException() {
        User recruiterUser = User.builder()
                .id(2L)
                .email("hr@techcorp.vn")
                .role(Role.builder().name(RoleName.ROLE_RECRUITER).build())
                .build();

        Resume resume = Resume.builder()
                .id(10L)
                .storedFileName("candidate-cv.pdf")
                .fileUrl("/api/v1/resumes/files/candidate-cv.pdf")
                .originalFileName("CV_Original.pdf")
                .candidateInfo(sampleProfile)
                .build();

        when(resumeRepository.findByStoredFileName("candidate-cv.pdf")).thenReturn(Optional.of(resume));
        when(userRepository.findByEmail("hr@techcorp.vn")).thenReturn(Optional.of(recruiterUser));
        when(applicationRepository.canRecruiterViewResume(
                eq("/api/v1/resumes/files/candidate-cv.pdf"),
                eq(100L),
                eq(2L),
                eq(CompanyRecruiterStatus.APPROVED)
        )).thenReturn(false);

        assertThatThrownBy(() -> candidateService.getResumeFile("candidate-cv.pdf", "hr@techcorp.vn"))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Bạn không có quyền xem CV của ứng viên chưa ứng tuyển vào công ty bạn.");
    }

    @Test
    @DisplayName("Nhà tuyển dụng ĐƯỢC XEM CV khi ứng viên đã nộp hồ sơ hợp lệ vào công ty của họ")
    void getResumeFile_WhenRecruiterAndCandidateApplied_Success() {
        User recruiterUser = User.builder()
                .id(2L)
                .email("hr@techcorp.vn")
                .role(Role.builder().name(RoleName.ROLE_RECRUITER).build())
                .build();

        Resume resume = Resume.builder()
                .id(10L)
                .storedFileName("candidate-cv.pdf")
                .fileUrl("/api/v1/resumes/files/candidate-cv.pdf")
                .originalFileName("CV_Original.pdf")
                .contentType("application/pdf")
                .candidateInfo(sampleProfile)
                .build();

        ByteArrayResource mockResource = new ByteArrayResource("PDF Content".getBytes());

        when(resumeRepository.findByStoredFileName("candidate-cv.pdf")).thenReturn(Optional.of(resume));
        when(userRepository.findByEmail("hr@techcorp.vn")).thenReturn(Optional.of(recruiterUser));
        when(applicationRepository.canRecruiterViewResume(
                eq("/api/v1/resumes/files/candidate-cv.pdf"),
                eq(100L),
                eq(2L),
                eq(CompanyRecruiterStatus.APPROVED)
        )).thenReturn(true);
        when(resumeStorageService.load("candidate-cv.pdf")).thenReturn(mockResource);

        ResumeFileResponse response = candidateService.getResumeFile("candidate-cv.pdf", "hr@techcorp.vn");

        assertThat(response).isNotNull();
        assertThat(response.getFileName()).isEqualTo("CV_Original.pdf");
        assertThat(response.getResource()).isEqualTo(mockResource);
    }

}