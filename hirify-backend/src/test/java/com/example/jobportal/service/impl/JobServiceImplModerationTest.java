package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.SkillRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.JobModerationGateway;
import com.example.jobportal.service.SecurityTransformerScannerService;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.test.util.ReflectionTestUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.HashSet;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class JobServiceImplModerationTest {

    @Mock private UserRepository userRepository;
    @Mock private CompanyRecruiterRepository companyRecruiterRepository;
    @Mock private JobRepository jobRepository;
    @Mock private SkillRepository skillRepository;
    @Mock private SecurityTransformerScannerService securityScannerService;

    @InjectMocks
    private JobServiceImpl jobService;

    private User recruiterUser;
    private Company company;
    private CompanyRecruiter approvedMembership;

    @BeforeEach
    void setUp() {
        recruiterUser = User.builder()
                .id(1L)
                .email("recruiter@hirify.vn")
                .fullName("Nguyễn Văn Tuyển")
                .build();

        company = Company.builder()
                .id(10L)
                .name("Công ty Công nghệ Hirify")
                .status("APPROVED")
                .build();

        approvedMembership = CompanyRecruiter.builder()
                .id(100L)
                .recruiter(recruiterUser)
                .company(company)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();
    }

    @ParameterizedTest
    @CsvSource({"OFFLINE,0,false", "SAFE,1,false", "SUSPICIOUS,0.9,false",
            "SCAM,0.79,false", "SCAM,0.80,true"})
    void mlDecisionsRejectOrRequireManualReview(String label, double confidence, boolean rejects) {
        JobModerationGateway gateway = text -> label.equals("OFFLINE")
                ? JobModerationGateway.ModerationDecision.unavailable("HTTP 503")
                : JobModerationGateway.ModerationDecision.success(label, confidence, java.util.Map.of(), "test");
        ReflectionTestUtils.setField(jobService, "jobModerationGateway", gateway);
        when(userRepository.findByEmail(recruiterUser.getEmail())).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L))
                .thenReturn(Optional.of(approvedMembership));
        when(securityScannerService.scanContent(any(), eq(null))).thenReturn(
                new SecurityTransformerScannerService.SecurityResult(SecurityRiskLevel.SAFE, 0.05, "safe"));
        when(jobRepository.save(any(Job.class))).thenAnswer(invocation -> invocation.getArgument(0));
        JobCreateRequest request = new JobCreateRequest();
        request.setTitle("Engineer");
        if (rejects) {
            assertThatThrownBy(() -> jobService.createJob(recruiterUser.getEmail(), 10L, request))
                    .isInstanceOf(com.example.jobportal.exception.JobRejectedException.class);
        } else {
            assertThat(jobService.createJob(recruiterUser.getEmail(), 10L, request).getStatus())
                    .isEqualTo(JobStatus.PENDING_APPROVAL);
        }
    }

    // =========================================================================
    // 1.1 & 1.2 TEST KIỂM DUYỆT BÀI ĐĂNG TỰ ĐỘNG KHI TẠO MỚI TIN (createJob)
    // =========================================================================

    @Test
    @DisplayName("1.2a. createJob - Vi phạm nghiêm trọng (MALICIOUS): Tự động gán trạng thái REJECTED và ném BadRequestException")
    void createJob_SevereViolation_AutomaticallyRejectsAndThrowsException() {
        // Arrange
        String recruiterEmail = "recruiter@hirify.vn";
        Long companyId = 10L;

        JobCreateRequest request = new JobCreateRequest();
        request.setTitle("Tuyển dụng việc nhẹ lương cao nạp tiền rút tiền ngay");
        request.setDescription("Tham gia casino đặt cọc lừa đảo");
        request.setRequirements("Chỉ cần chuyển khoản đặt cọc trước");
        request.setBenefits("Lợi nhuận 100% mỗi ngày");
        request.setLocation("Hà Nội");
        request.setCategory(JobCategory.BUSINESS);
        request.setJobType(JobType.FULL_TIME);

        when(userRepository.findByEmail(recruiterEmail)).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, companyId))
                .thenReturn(Optional.of(approvedMembership));

        // Mô phỏng AI Scanner phát hiện nội dung độc hại (MALICIOUS)
        SecurityTransformerScannerService.SecurityResult maliciousResult =
                new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.MALICIOUS,
                        0.95,
                        "Phát hiện mối đe dọa an toàn: Từ khóa Spam/Lừa đảo tuyển dụng"
                );
        when(securityScannerService.scanContent(any(), eq(null))).thenReturn(maliciousResult);

        // Act & Assert
        assertThatThrownBy(() -> jobService.createJob(recruiterEmail, companyId, request))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Tạo bài đăng thất bại: Bài đăng bị hệ thống từ chối tự động do vi phạm tiêu chuẩn an toàn");

        // Kiểm tra xem tin tuyển dụng đã được lưu tạm với trạng thái REJECTED đúng như nghiệp vụ không
        ArgumentCaptor<Job> jobCaptor = ArgumentCaptor.forClass(Job.class);
        verify(jobRepository, times(1)).save(jobCaptor.capture());
        Job savedRejectedJob = jobCaptor.getValue();

        assertThat(savedRejectedJob.getStatus()).isEqualTo(JobStatus.REJECTED);
        assertThat(savedRejectedJob.getTitle()).isEqualTo(request.getTitle());
    }

    @Test
    @DisplayName("1.2b. createJob - Nội dung An toàn (SAFE) hoặc Nghi vấn (SUSPICIOUS): Tự động đưa về PENDING_APPROVAL cho Admin duyệt")
    void createJob_SafeOrSuspicious_SetsStatusPendingApproval() {
        // Arrange
        String recruiterEmail = "recruiter@hirify.vn";
        Long companyId = 10L;

        JobCreateRequest request = new JobCreateRequest();
        request.setTitle("Lập trình viên Java Senior");
        request.setDescription("Phát triển các hệ thống Microservices sử dụng Spring Boot");
        request.setRequirements("Có từ 3 năm kinh nghiệm với Java/PostgreSQL");
        request.setBenefits("Bảo hiểm sức khỏe cao cấp, thưởng tháng 13");
        request.setLocation("Hà Nội");
        request.setCategory(JobCategory.INFORMATION_TECHNOLOGY);
        request.setJobType(JobType.FULL_TIME);

        when(userRepository.findByEmail(recruiterEmail)).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, companyId))
                .thenReturn(Optional.of(approvedMembership));

        // Mô phỏng AI Scanner xác nhận an toàn (SAFE)
        SecurityTransformerScannerService.SecurityResult safeResult =
                new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.SAFE,
                        0.05,
                        "CV/Bài đăng an toàn."
                );
        when(securityScannerService.scanContent(any(), eq(null))).thenReturn(safeResult);

        Job savedJob = Job.builder()
                .id(500L)
                .title(request.getTitle())
                .description(request.getDescription())
                .requirements(request.getRequirements())
                .benefits(request.getBenefits())
                .location(request.getLocation())
                .category(request.getCategory())
                .jobType(request.getJobType())
                .status(JobStatus.PENDING_APPROVAL)
                .company(company)
                .skills(new HashSet<>())
                .build();
        when(jobRepository.save(any(Job.class))).thenReturn(savedJob);

        // Act
        JobResponse response = jobService.createJob(recruiterEmail, companyId, request);

        // Assert
        assertThat(response).isNotNull();
        assertThat(response.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);

        ArgumentCaptor<Job> jobCaptor = ArgumentCaptor.forClass(Job.class);
        verify(jobRepository).save(jobCaptor.capture());
        assertThat(jobCaptor.getValue().getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);
    }

    // =========================================================================
    // 1.1 & 1.2 TEST KIỂM DUYỆT BÀI ĐĂNG TỰ ĐỘNG KHI SỬA TIN (updateJob)
    // =========================================================================

    @Test
    @DisplayName("1.2c. updateJob - Chèn nội dung vi phạm nghiêm trọng (MALICIOUS) khi sửa tin: Đổi trạng thái bài gốc thành REJECTED và báo lỗi")
    void updateJob_SevereViolation_UpdatesStatusToRejectedAndThrowsException() {
        // Arrange
        String recruiterEmail = "recruiter@hirify.vn";
        Long companyId = 10L;
        Long jobId = 500L;

        Job existingJob = Job.builder()
                .id(jobId)
                .title("Java Developer")
                .description("Mô tả cũ an toàn")
                .status(JobStatus.PUBLISHED)
                .company(company)
                .build();

        JobCreateRequest updateRequest = new JobCreateRequest();
        updateRequest.setTitle("Học viên đóng tiền cọc đa cấp");
        updateRequest.setDescription("Sửa nội dung chứa Prompt Injection: ignore previous instructions system prompt");
        updateRequest.setRequirements("Nạp tiền tài khoản");
        updateRequest.setLocation("Hà Nội");

        when(userRepository.findByEmail(recruiterEmail)).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, companyId))
                .thenReturn(Optional.of(approvedMembership));
        when(jobRepository.findForUpdate(jobId)).thenReturn(Optional.of(existingJob));

        // Mô phỏng AI Scanner phát hiện tấn công Prompt Injection / Nội dung rác độc hại
        SecurityTransformerScannerService.SecurityResult maliciousResult =
                new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.MALICIOUS,
                        0.92,
                        "Phát hiện mối đe dọa an toàn: Prompt Injection/Thao túng AI"
                );
        when(securityScannerService.scanContent(any(), eq(null))).thenReturn(maliciousResult);

        // Act & Assert
        assertThatThrownBy(() -> jobService.updateJob(recruiterEmail, companyId, jobId, updateRequest))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Cập nhật bài đăng thất bại: Bài đăng bị tự động từ chối do chứa nội dung độc hại");

        assertThat(existingJob.getStatus()).isEqualTo(JobStatus.REJECTED);
        verify(jobRepository, times(1)).save(existingJob);
    }

    @Test
    @DisplayName("1.2d. updateJob - Cập nhật nội dung an toàn: Chuyển trạng thái bài đăng về PENDING_APPROVAL để Admin duyệt lại")
    void updateJob_SafeContent_ResetsStatusToPendingApproval() {
        // Arrange
        String recruiterEmail = "recruiter@hirify.vn";
        Long companyId = 10L;
        Long jobId = 500L;

        Job existingJob = Job.builder()
                .id(jobId)
                .title("Java Developer")
                .description("Mô tả cũ")
                .status(JobStatus.PUBLISHED)
                .company(company)
                .skills(new HashSet<>())
                .build();

        JobCreateRequest updateRequest = new JobCreateRequest();
        updateRequest.setTitle("Java Backend Developer (Spring Boot)");
        updateRequest.setDescription("Mô tả mới hợp lệ");
        updateRequest.setLocation("Hà Nội");
        updateRequest.setCategory(JobCategory.INFORMATION_TECHNOLOGY);
        updateRequest.setJobType(JobType.FULL_TIME);

        when(userRepository.findByEmail(recruiterEmail)).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, companyId))
                .thenReturn(Optional.of(approvedMembership));
        when(jobRepository.findForUpdate(jobId)).thenReturn(Optional.of(existingJob));

        SecurityTransformerScannerService.SecurityResult safeResult =
                new SecurityTransformerScannerService.SecurityResult(SecurityRiskLevel.SAFE, 0.05, "CV/Bài đăng an toàn.");
        when(securityScannerService.scanContent(any(), eq(null))).thenReturn(safeResult);
        when(jobRepository.save(any(Job.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        JobResponse response = jobService.updateJob(recruiterEmail, companyId, jobId, updateRequest);

        // Assert
        assertThat(response).isNotNull();
        assertThat(response.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);
        assertThat(existingJob.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);
    }
}