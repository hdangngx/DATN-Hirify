package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CandidateProfileRequest;
import com.example.jobportal.dto.response.CandidateProfileResponse;
import com.example.jobportal.dto.response.CvParsedDataResponse;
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

import java.math.BigDecimal;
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

    @Test
    @DisplayName("updateMyProfile lưu expectedSalary hợp lệ và cho phép xóa về null")
    void updateMyProfile_ExpectedSalary_SaveAndClear() {
        CandidateProfileRequest request = new CandidateProfileRequest();
        request.setFullName("Trần Văn Ứng");
        request.setExpectedSalary(new BigDecimal("20000000"));

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(sampleProfile));
        when(candidateProfileRepository.save(any(CandidateInfo.class))).thenAnswer(i -> i.getArgument(0));

        CandidateProfileResponse saved = candidateService.updateMyProfile("candidate@hirify.vn", request);
        assertThat(saved.getExpectedSalary()).isEqualByComparingTo("20000000");

        request.setExpectedSalary(null);
        CandidateProfileResponse cleared = candidateService.updateMyProfile("candidate@hirify.vn", request);
        assertThat(cleared.getExpectedSalary()).isNull();
        assertThat(sampleProfile.getExpectedSalary()).isNull();
    }

    @Test
    @DisplayName("updateMyProfile từ chối expectedSalary bằng 0 hoặc âm")
    void updateMyProfile_InvalidExpectedSalary_ThrowsBadRequest() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(sampleProfile));

        CandidateProfileRequest zeroReq = new CandidateProfileRequest();
        zeroReq.setExpectedSalary(BigDecimal.ZERO);
        assertThatThrownBy(() -> candidateService.updateMyProfile("candidate@hirify.vn", zeroReq))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("lớn hơn 0");

        CandidateProfileRequest negReq = new CandidateProfileRequest();
        negReq.setExpectedSalary(new BigDecimal("-5000000"));
        assertThatThrownBy(() -> candidateService.updateMyProfile("candidate@hirify.vn", negReq))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("lớn hơn 0");
    }

    @Test
    @DisplayName("autoFillProfileFromCv KHÔNG tự suy đoán hay ghi đè expectedSalary của ứng viên")
    void autoFillProfileFromCv_DoesNotOverwriteExpectedSalary() {
        sampleProfile.setExpectedSalary(new BigDecimal("25000000"));
        Resume resume = Resume.builder()
                .id(10L)
                .candidateInfo(sampleProfile)
                .extractedText("Java Developer 3 years experience")
                .build();
        CvParsedDataResponse parsed = CvParsedDataResponse.builder()
                .fullName("Trần Văn Ứng")
                .headline("Java Developer")
                .experienceYears(3)
                .build();

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(sampleProfile));
        when(resumeRepository.findById(10L)).thenReturn(Optional.of(resume));
        when(cvParsingService.parseCvText(anyString())).thenReturn(parsed);
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(candidateProfileRepository.save(any(CandidateInfo.class))).thenAnswer(i -> i.getArgument(0));

        CandidateProfileResponse response = candidateService.autoFillProfileFromCv("candidate@hirify.vn", 10L);
        assertThat(response.getExpectedSalary()).isEqualByComparingTo("25000000");
        assertThat(sampleProfile.getExpectedSalary()).isEqualByComparingTo("25000000");
    }

    @Test
    @DisplayName("getSavedParsedResume trả về dữ liệu đã lưu mà KHÔNG gọi Gemini và chặn người dùng khác")
    void getSavedParsedResume_ReturnsSavedWithoutCallingAi_AndBlocksForeignUser() {
        Resume resume = Resume.builder()
                .id(11L)
                .candidateInfo(sampleProfile)
                .parsedData("{\"fullName\":\"Trần Văn Ứng\",\"desiredPosition\":\"Backend Engineer\",\"experienceYears\":4,\"location\":\"Hà Nội\",\"summary\":\"Java Dev\",\"extractedSkills\":[\"Java\"]}")
                .parsingStatus("SUCCESS")
                .build();

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(sampleProfile));
        when(resumeRepository.findById(11L)).thenReturn(Optional.of(resume));

        CvParsedDataResponse saved = candidateService.getSavedParsedResume("candidate@hirify.vn", 11L);
        assertThat(saved).isNotNull();
        assertThat(saved.getFullName()).isEqualTo("Trần Văn Ứng");
        assertThat(saved.getDesiredPosition()).isEqualTo("Backend Engineer");
        assertThat(saved.getExperienceYears()).isEqualTo(4);
        verify(cvParsingService, never()).parseCvText(anyString());

        // Chặn người dùng không sở hữu CV
        User otherUser = User.builder().id(99L).email("other@hirify.vn").build();
        CandidateInfo otherProfile = CandidateInfo.builder().id(99L).user(otherUser).build();
        when(userRepository.findByEmail("other@hirify.vn")).thenReturn(Optional.of(otherUser));
        when(candidateProfileRepository.findByUserId(99L)).thenReturn(Optional.of(otherProfile));

        assertThatThrownBy(() -> candidateService.getSavedParsedResume("other@hirify.vn", 11L))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    @DisplayName("applyReviewedCvToProfile cập nhật đúng thông tin đã chỉnh sửa, KHÔNG gọi Gemini và giữ nguyên expectedSalary")
    void applyReviewedCvToProfile_UpdatesReviewedFieldsWithoutCallingAiOrOverwritingSalary() {
        sampleProfile.setExpectedSalary(new java.math.BigDecimal("30000000"));
        sampleProfile.setPortfolioUrl("https://portfolio.example.com");
        sampleUser.setPhoneNumber("0901234567");

        Resume resume = Resume.builder()
                .id(12L)
                .candidateInfo(sampleProfile)
                .parsedData("{\"fullName\":\"Old Name\",\"location\":\"Đà Nẵng\"}")
                .parsingStatus("SUCCESS")
                .build();

        com.example.jobportal.dto.request.CvProfileReviewRequest review =
                com.example.jobportal.dto.request.CvProfileReviewRequest.builder()
                        .fullName("Nguyễn Đã Duyệt")
                        .desiredPosition("Senior Java Developer")
                        .experienceYears(5)
                        .location("TP. Hồ Chí Minh")
                        .summary("Đã tự chỉnh sửa tóm tắt")
                        .skills(List.of("Java"))
                        .build();

        Skill javaSkill = Skill.builder().id(1L).name("Java").build();

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(sampleUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(sampleProfile));
        when(resumeRepository.findById(12L)).thenReturn(Optional.of(resume));
        when(skillRepository.findByNameIgnoreCase("Java")).thenReturn(Optional.of(javaSkill));
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(candidateProfileRepository.save(any(CandidateInfo.class))).thenAnswer(i -> i.getArgument(0));
        when(resumeRepository.save(any(Resume.class))).thenAnswer(i -> i.getArgument(0));

        CandidateProfileResponse updated =
                candidateService.applyReviewedCvToProfile("candidate@hirify.vn", 12L, review);

        assertThat(updated.getFullName()).isEqualTo("Nguyễn Đã Duyệt");
        assertThat(updated.getDesiredPosition()).isEqualTo("Senior Java Developer");
        assertThat(updated.getExperienceYears()).isEqualTo(5);
        assertThat(updated.getLocation()).isEqualTo("TP. Hồ Chí Minh");
        assertThat(updated.getSummary()).isEqualTo("Đã tự chỉnh sửa tóm tắt");
        assertThat(updated.getExpectedSalary()).isEqualByComparingTo("30000000");
        assertThat(updated.getPortfolioUrl()).isEqualTo("https://portfolio.example.com");
        assertThat(updated.getPhoneNumber()).isEqualTo("0901234567");
        verify(cvParsingService, never()).parseCvText(anyString());
    }

}