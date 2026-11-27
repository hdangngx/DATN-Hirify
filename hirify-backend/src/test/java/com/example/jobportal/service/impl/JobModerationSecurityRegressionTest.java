package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.JobModerationGateway;
import com.example.jobportal.service.NotificationService;
import com.example.jobportal.service.SecurityTransformerScannerService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class JobModerationSecurityRegressionTest {

    @Mock private UserRepository userRepository;
    @Mock private CompanyRecruiterRepository companyRecruiterRepository;
    @Mock private JobRepository jobRepository;
    @Mock private SkillRepository skillRepository;
    @Mock private SecurityTransformerScannerService securityScannerService;
    @Mock private JobModerationGateway jobModerationGateway;

    @Mock private SkillRepository adminSkillRepository;
    @Mock private UserRepository adminUserRepository;
    @Mock private CompanyRepository companyRepository;
    @Mock private CompanyRecruiterRepository adminCompanyRecruiterRepository;
    @Mock private JobRepository adminJobRepository;
    @Mock private ApplicationRepository applicationRepository;
    @Mock private ChatSessionRepository chatSessionRepository;
    @Mock private ChatMessageRepository chatMessageRepository;
    @Mock private SecurityTransformerScannerService adminScannerService;
    @Mock private NotificationService notificationService;

    private JobServiceImpl jobService;

    private AdminServiceImpl adminService;

    private User recruiterA;
    private Company companyA;
    private Company companyB;
    private CompanyRecruiter membershipA;

    @BeforeEach
    void setUp() {
        jobService = new JobServiceImpl(
                userRepository,
                companyRecruiterRepository,
                jobRepository,
                skillRepository,
                securityScannerService
        );
        ReflectionTestUtils.setField(jobService, "jobModerationGateway", jobModerationGateway);

        adminService = new AdminServiceImpl(
                adminSkillRepository,
                adminUserRepository,
                companyRepository,
                adminCompanyRecruiterRepository,
                adminJobRepository,
                applicationRepository,
                chatSessionRepository,
                chatMessageRepository,
                adminScannerService
        );
        ReflectionTestUtils.setField(adminService, "notificationService", notificationService);

        recruiterA = User.builder().id(1L).email("hr-a@hirify.vn").fullName("HR A").build();
        companyA = Company.builder().id(10L).name("Company A").status("APPROVED").build();
        companyB = Company.builder().id(20L).name("Company B").status("APPROVED").build();
        membershipA = CompanyRecruiter.builder()
                .id(100L)
                .recruiter(recruiterA)
                .company(companyA)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();

        lenient().when(securityScannerService.scanContent(anyString(), any()))
                .thenReturn(new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.SAFE, 0.05, "An toàn"
                ));
        lenient().when(adminScannerService.scanContent(anyString(), any()))
                .thenReturn(new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.SAFE, 0.05, "An toàn"
                ));
        lenient().when(jobModerationGateway.checkJob(anyString()))
                .thenReturn(JobModerationGateway.ModerationDecision.unavailable("Service ML nội bộ đang tắt"));
    }

    private Job buildJob(Long id, Company company, JobStatus status) {
        return Job.builder()
                .id(id)
                .title("Senior Java Developer")
                .description("Spring Boot microservices")
                .status(status)
                .company(company)
                .skills(new HashSet<>())
                .build();
    }

    private JobCreateRequest safeRequest() {
        JobCreateRequest req = new JobCreateRequest();
        req.setTitle("Senior Java Developer");
        req.setDescription("Build resilient Spring Boot backend APIs");
        req.setRequirements("Java 17, PostgreSQL");
        req.setBenefits("Health insurance");
        req.setLocation("Hà Nội");
        req.setCategory(JobCategory.INFORMATION_TECHNOLOGY);
        req.setJobType(JobType.FULL_TIME);
        return req;
    }

    @ParameterizedTest
    @EnumSource(value = JobStatus.class, names = {"DRAFT", "PENDING_APPROVAL", "REJECTED"})
    @DisplayName("Recruiter publishJob cannot bypass Admin approval from DRAFT, PENDING_APPROVAL, or REJECTED")
    void publishJob_InvalidStatus_ThrowsBadRequestAndNeverSaves(JobStatus initialStatus) {
        Job job = buildJob(500L, companyA, initialStatus);
        when(userRepository.findByEmail("hr-a@hirify.vn")).thenReturn(Optional.of(recruiterA));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(membershipA));
        when(jobRepository.findForUpdate(500L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> jobService.publishJob("hr-a@hirify.vn", 10L, 500L))
                .isInstanceOf(BadRequestException.class);
        assertThat(job.getStatus()).isEqualTo(initialStatus);
        verify(jobRepository, never()).save(any(Job.class));
    }

    @Test
    @DisplayName("Reopening a CLOSED job submits it for Admin review")
    void publishJob_Closed_SubmitsForModeration() {
        Job closed = buildJob(501L, companyA, JobStatus.CLOSED);
        when(userRepository.findByEmail("hr-a@hirify.vn")).thenReturn(Optional.of(recruiterA));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(membershipA));
        when(jobRepository.findForUpdate(501L)).thenReturn(Optional.of(closed));
        when(jobRepository.save(any(Job.class))).thenAnswer(i -> i.getArgument(0));

        assertThat(jobService.publishJob("hr-a@hirify.vn", 10L, 501L).getStatus())
                .isEqualTo(JobStatus.PENDING_APPROVAL);
        verify(jobRepository).save(closed);
    }

    @Test
    @DisplayName("Cross-company access: Recruiter in Company A cannot close or publish Company B jobs")
    void crossCompanyAccess_RejectedWithUnauthorizedException() {
        Job foreignJob = buildJob(600L, companyB, JobStatus.PUBLISHED);
        when(userRepository.findByEmail("hr-a@hirify.vn")).thenReturn(Optional.of(recruiterA));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(membershipA));
        when(jobRepository.findForUpdate(600L)).thenReturn(Optional.of(foreignJob));

        assertThatThrownBy(() -> jobService.closeJob("hr-a@hirify.vn", 10L, 600L))
                .isInstanceOf(UnauthorizedException.class);
        assertThatThrownBy(() -> jobService.publishJob("hr-a@hirify.vn", 10L, 600L))
                .isInstanceOf(UnauthorizedException.class);
        verify(jobRepository, never()).save(any(Job.class));
    }

    @Test
    @DisplayName("Valid and invalid recruiter closeJob transitions: REJECTED and CLOSED cannot transition to CLOSED")
    void closeJob_StatusTransitionRulesEnforced() {
        when(userRepository.findByEmail("hr-a@hirify.vn")).thenReturn(Optional.of(recruiterA));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(membershipA));
        when(jobRepository.save(any(Job.class))).thenAnswer(i -> i.getArgument(0));

        Job published = buildJob(1L, companyA, JobStatus.PUBLISHED);
        when(jobRepository.findForUpdate(1L)).thenReturn(Optional.of(published));
        assertThat(jobService.closeJob("hr-a@hirify.vn", 10L, 1L).getStatus()).isEqualTo(JobStatus.CLOSED);

        Job pending = buildJob(2L, companyA, JobStatus.PENDING_APPROVAL);
        when(jobRepository.findForUpdate(2L)).thenReturn(Optional.of(pending));
        assertThat(jobService.closeJob("hr-a@hirify.vn", 10L, 2L).getStatus()).isEqualTo(JobStatus.CLOSED);

        Job rejected = buildJob(3L, companyA, JobStatus.REJECTED);
        when(jobRepository.findForUpdate(3L)).thenReturn(Optional.of(rejected));
        assertThatThrownBy(() -> jobService.closeJob("hr-a@hirify.vn", 10L, 3L))
                .isInstanceOf(BadRequestException.class);

        Job alreadyClosed = buildJob(4L, companyA, JobStatus.CLOSED);
        when(jobRepository.findForUpdate(4L)).thenReturn(Optional.of(alreadyClosed));
        assertThatThrownBy(() -> jobService.closeJob("hr-a@hirify.vn", 10L, 4L))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("Editing previously approved PUBLISHED job resets status to PENDING_APPROVAL and blocks self-publish")
    void updatePreviouslyApprovedJob_RequiresAdminReApproval() {
        Job publishedJob = buildJob(700L, companyA, JobStatus.PUBLISHED);
        when(userRepository.findByEmail("hr-a@hirify.vn")).thenReturn(Optional.of(recruiterA));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(membershipA));
        when(jobRepository.findForUpdate(700L)).thenReturn(Optional.of(publishedJob));
        when(jobRepository.save(any(Job.class))).thenAnswer(i -> i.getArgument(0));

        JobResponse updated = jobService.updateJob("hr-a@hirify.vn", 10L, 700L, safeRequest());
        assertThat(updated.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);

        assertThatThrownBy(() -> jobService.publishJob("hr-a@hirify.vn", 10L, 700L))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("ML unavailable or suspicious content preserves PENDING_APPROVAL manual review; ML SCAM triggers REJECTED")
    void mlModeration_UnavailableAndSuspiciousPreserveManualReview() {
        when(userRepository.findByEmail("hr-a@hirify.vn")).thenReturn(Optional.of(recruiterA));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(membershipA));
        when(jobRepository.save(any(Job.class))).thenAnswer(i -> i.getArgument(0));

        // 1. ML unavailable + heuristic SUSPICIOUS -> stays PENDING_APPROVAL
        when(securityScannerService.scanContent(anyString(), eq(null)))
                .thenReturn(new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.SUSPICIOUS, 0.55, "Nội dung cần Admin kiểm tra"
                ));
        when(jobModerationGateway.checkJob(anyString()))
                .thenReturn(JobModerationGateway.ModerationDecision.unavailable("HTTP 503"));

        JobResponse res1 = jobService.createJob("hr-a@hirify.vn", 10L, safeRequest());
        assertThat(res1.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);

        // 2. Heuristic SAFE + ML SUSPICIOUS -> stays PENDING_APPROVAL
        when(securityScannerService.scanContent(anyString(), eq(null)))
                .thenReturn(new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.SAFE, 0.05, "An toàn"
                ));
        when(jobModerationGateway.checkJob(anyString()))
                .thenReturn(JobModerationGateway.ModerationDecision.success(
                        "SUSPICIOUS", 0.72, Map.of("SUSPICIOUS", 0.72), "phobert-v2"
                ));

        JobResponse res2 = jobService.createJob("hr-a@hirify.vn", 10L, safeRequest());
        assertThat(res2.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);

        // 3. ML SCAM >= 0.80 -> saved as REJECTED and throws BadRequestException
        when(jobModerationGateway.checkJob(anyString()))
                .thenReturn(JobModerationGateway.ModerationDecision.success(
                        "SCAM", 0.91, Map.of("SCAM", 0.91), "phobert-v2"
                ));

        assertThatThrownBy(() -> jobService.createJob("hr-a@hirify.vn", 10L, safeRequest()))
                .isInstanceOf(BadRequestException.class);
        verify(jobRepository, atLeastOnce()).save(argThat(j -> j.getStatus() == JobStatus.REJECTED));
    }

    @Test
    @DisplayName("Admin approveJob & rejectJob enforce valid transitions, company check and include rejection reason")
    void adminApprovalAndRejection_EnforceTransitionsAndReasons() {
        Job pending = buildJob(801L, companyA, JobStatus.PENDING_APPROVAL);
        when(adminJobRepository.findForUpdate(801L)).thenReturn(Optional.of(pending));
        when(adminJobRepository.save(any(Job.class))).thenAnswer(i -> i.getArgument(0));
        when(adminCompanyRecruiterRepository.findByCompany_IdAndStatus(10L, CompanyRecruiterStatus.APPROVED))
                .thenReturn(List.of(membershipA));

        JobResponse approved = adminService.approveJob(801L);
        assertThat(approved.getStatus()).isEqualTo(JobStatus.PUBLISHED);

        // Duplicate approve on already PUBLISHED -> BadRequestException
        assertThatThrownBy(() -> adminService.approveJob(801L))
                .isInstanceOf(BadRequestException.class);

        // Reject PUBLISHED -> REJECTED with reason propagated in notification
        JobResponse rejected = adminService.rejectJob(801L, "Thiếu thông tin mức lương rõ ràng");
        assertThat(rejected.getStatus()).isEqualTo(JobStatus.REJECTED);
        verify(notificationService).createNotification(
                eq(recruiterA),
                anyString(),
                contains("Thiếu thông tin mức lương rõ ràng"),
                eq(NotificationType.JOB_STATUS),
                eq(801L),
                eq("/recruiter/jobs")
        );

        // Duplicate reject on already REJECTED -> BadRequestException
        assertThatThrownBy(() -> adminService.rejectJob(801L, "Lặp lại"))
                .isInstanceOf(BadRequestException.class);

        // Approve job belonging to REJECTED company -> BadRequestException
        Company rejectedCompany = Company.builder().id(30L).name("Scam Co").status("REJECTED").build();
        Job jobOfRejectedCo = buildJob(802L, rejectedCompany, JobStatus.PENDING_APPROVAL);
        when(adminJobRepository.findForUpdate(802L)).thenReturn(Optional.of(jobOfRejectedCo));
        assertThatThrownBy(() -> adminService.approveJob(802L))
                .isInstanceOf(BadRequestException.class);
    }
    @ParameterizedTest
    @EnumSource(value = SecurityRiskLevel.class, names = {"SAFE", "SUSPICIOUS", "MALICIOUS"})
    @DisplayName("Hybrid bypasses only legacy ML; independent security scanner stays authoritative")
    void hybridPreservesIndependentSecurityScanner(SecurityRiskLevel risk) {
        ReflectionTestUtils.setField(jobService, "hybridModerationEnabled", true);
        var scan = new SecurityTransformerScannerService.SecurityResult(risk, 0.8, "Existing scanner");
        when(securityScannerService.scanContent(anyString(), isNull())).thenReturn(scan);
        SecurityTransformerScannerService.SecurityResult result =
                ReflectionTestUtils.invokeMethod(jobService, "assess", safeRequest());
        assertThat(result).isSameAs(scan);
        verify(securityScannerService).scanContent(anyString(), isNull());
        verifyNoInteractions(jobModerationGateway);
    }
}
