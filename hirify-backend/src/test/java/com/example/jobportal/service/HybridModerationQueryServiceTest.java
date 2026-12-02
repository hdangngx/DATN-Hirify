package com.example.jobportal.service;

import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.CompanyRecruiter;
import com.example.jobportal.entity.CompanyRecruiterRole;
import com.example.jobportal.entity.CompanyRecruiterStatus;
import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.entity.JobModerationAssessment;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.JobType;
import com.example.jobportal.entity.SecurityRiskLevel;
import com.example.jobportal.entity.Skill;
import com.example.jobportal.entity.User;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.JobModerationAssessmentRepository;
import com.example.jobportal.repository.JobRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SuppressWarnings("null")
class HybridModerationQueryServiceTest {

    private JobRepository jobs;
    private JobModerationAssessmentRepository assessments;
    private CompanyRecruiterRepository companyRecruiters;
    private HybridModerationClient client;
    private SecurityTransformerScannerService scanner;
    private HybridModerationQueue queue;
    private ObjectMapper mapper;
    private HybridModerationQueryService service;

    private Company company;
    private Job highJob;
    private Job elevatedJob;
    private Job standardJob;
    private Job staleEditedJob;
    private Job processingJob;
    private Job failedJob;
    private Job publishedJob;

    @BeforeEach
    void setUp() throws Exception {
        jobs = mock(JobRepository.class);
        assessments = mock(JobModerationAssessmentRepository.class);
        companyRecruiters = mock(CompanyRecruiterRepository.class);
        client = mock(HybridModerationClient.class);
        scanner = mock(SecurityTransformerScannerService.class);
        queue = mock(HybridModerationQueue.class);
        mapper = new ObjectMapper();

        service = new HybridModerationQueryService(jobs, assessments, companyRecruiters, client, scanner, mapper);
        ReflectionTestUtils.setField(service, "queue", queue);

        when(client.isEnabled()).thenReturn(true);
        when(queue.isEnabled()).thenReturn(true);
        when(scanner.scanJobForHybrid(anyString())).thenReturn(
                new SecurityTransformerScannerService.SecurityResult(SecurityRiskLevel.SAFE, 0.05, "An toàn")
        );
        when(scanner.scanContent(anyString(), any())).thenReturn(
                new SecurityTransformerScannerService.SecurityResult(SecurityRiskLevel.SAFE, 0.05, "An toàn")
        );

        company = Company.builder().id(10L).name("Hirify Corp").status("APPROVED").website("https://hirify.vn").address("Hà Nội").build();
        highJob = makeJob(1L, "High Risk Job", "Thu phí đào tạo", LocalDateTime.of(2026, 11, 28, 1, 0), JobStatus.PENDING_APPROVAL);
        elevatedJob = makeJob(2L, "Elevated Job", "Mô tả cần chú ý", LocalDateTime.of(2026, 11, 28, 2, 0), JobStatus.PENDING_APPROVAL);
        standardJob = makeJob(3L, "Standard Job", "Java Engineer", LocalDateTime.of(2026, 11, 28, 3, 0), JobStatus.PENDING_APPROVAL);
        staleEditedJob = makeJob(4L, "Edited Job", "Nội dung đã chỉnh sửa mới", LocalDateTime.of(2026, 11, 28, 4, 0), JobStatus.PENDING_APPROVAL);
        processingJob = makeJob(5L, "Processing Job", "Đang phân tích", LocalDateTime.of(2026, 11, 28, 5, 0), JobStatus.PENDING_APPROVAL);
        failedJob = makeJob(6L, "Failed Job", "Lỗi dịch vụ ML", LocalDateTime.of(2026, 11, 28, 6, 0), JobStatus.PENDING_APPROVAL);
        publishedJob = makeJob(7L, "Published Job", "Đã duyệt", LocalDateTime.of(2026, 11, 28, 0, 30), JobStatus.PUBLISHED);

        var highAssessment = assessmentRow(101L, highJob, 0.88, "HIGH", List.of(
                new HybridModerationClient.RuleHit("R01", "HIGH", "Thu phí tuyển dụng", "Kiểm tra thu phí", 1)
        ), LocalDateTime.of(2026, 11, 28, 1, 5));
        var elevatedAssessment = assessmentRow(102L, elevatedJob, 0.64, "ELEVATED", List.of(), LocalDateTime.of(2026, 11, 28, 2, 5));
        var standardAssessment = assessmentRow(103L, standardJob, 0.12, "STANDARD", List.of(), LocalDateTime.of(2026, 11, 28, 3, 5));
        // Old hash assessment for staleEditedJob must NEVER be matched after content edit
        var oldHashAssessment = JobModerationAssessment.builder()
                .id(104L)
                .job(staleEditedJob)
                .contentHash("0000000000000000000000000000000000000000000000000000000000000000")
                .policyVersion(HybridModerationQueue.POLICY)
                .analysisStatus("COMPLETED")
                .message("Old hash")
                .mlScore(0.95)
                .reviewPriority("HIGH")
                .analysisVersion("0.3.0")
                .resultJson(highAssessment.getResultJson())
                .createdAt(LocalDateTime.of(2026, 11, 28, 4, 1))
                .build();

        when(assessments.findByPolicyVersionAndJob_IdInOrderByIdDesc(eq(HybridModerationQueue.POLICY), anyCollection()))
                .thenReturn(List.of(highAssessment, elevatedAssessment, standardAssessment, oldHashAssessment));

        String processingHash = HybridModerationService.hash(HybridModerationService.text(processingJob));
        String failedHash = HybridModerationService.hash(HybridModerationService.text(failedJob));
        when(queue.statuses(anyCollection())).thenReturn(Map.of(
                new HybridModerationQueue.TaskKey(processingJob.getId(), processingHash),
                new HybridModerationQueue.Automation(501L, "PROCESSING", 1, 0, 3, Instant.now(), Instant.now(), null, null, null, null, HybridModerationQueue.POLICY),
                new HybridModerationQueue.TaskKey(failedJob.getId(), failedHash),
                new HybridModerationQueue.Automation(502L, "FAILED", 3, 2, 3, Instant.now(), Instant.now(), null, null, "HTTP_503", "ML offline", HybridModerationQueue.POLICY)
        ));
    }

    private Job makeJob(Long id, String title, String desc, LocalDateTime createdAt, JobStatus status) {
        Job j = Job.builder()
                .id(id)
                .title(title)
                .description(desc)
                .requirements("Java 17")
                .benefits("BHXH")
                .location("Hà Nội")
                .category(JobCategory.INFORMATION_TECHNOLOGY)
                .jobType(JobType.FULL_TIME)
                .status(status)
                .company(company)
                .build();
        j.setCreatedAt(createdAt);
        return j;
    }

    private JobModerationAssessment assessmentRow(
            Long id, Job job, double score, String priority, List<HybridModerationClient.RuleHit> hits, LocalDateTime at) throws Exception {
        var modelInfo = new HybridModerationClient.ModelInfo(
                "FacebookAI/xlm-roberta-base", "xlm-roberta-base", 3, 256, 0.5,
                "weighted_softmax_uncalibrated", "EXPLORATORY_EN_TRAINED_VI_UNVALIDATED", "mps"
        );
        var assessment = new HybridModerationClient.Assessment(
                "0.3.0", score, score >= 0.5 ? "WINDOW_SIGNAL_FOR_REVIEW" : "NO_WINDOW_SIGNAL",
                1, 120, 118, true, modelInfo, "vi-text-rules-0.1.0", hits, priority, List.of("test"), "hybrid-queue-0.1.0"
        );
        return JobModerationAssessment.builder()
                .id(id)
                .job(job)
                .contentHash(HybridModerationService.hash(HybridModerationService.text(job)))
                .policyVersion(HybridModerationQueue.POLICY)
                .analysisStatus("COMPLETED")
                .message("Experimental review signal only.")
                .mlScore(score)
                .reviewPriority(priority)
                .analysisVersion("0.3.0")
                .resultJson(mapper.writeValueAsString(assessment))
                .createdAt(at)
                .build();
    }

    @Test
    void summaryComputesExactSystemWidePartitionsWithoutTruncation() {
        List<Job> pending = List.of(highJob, elevatedJob, standardJob, staleEditedJob, processingJob, failedJob);
        when(jobs.findWithCompanyByStatus(JobStatus.PENDING_APPROVAL)).thenReturn(pending);
        when(jobs.countGroupedByStatus()).thenReturn(List.of(
                new Object[]{JobStatus.PENDING_APPROVAL, 6L},
                new Object[]{JobStatus.PUBLISHED, 1L}
        ));

        var summary = service.getSummary();
        assertThat(summary.pendingApprovalCount()).isEqualTo(6);
        assertThat(summary.highPriorityCount()).isEqualTo(1);
        assertThat(summary.elevatedPriorityCount()).isEqualTo(1);
        assertThat(summary.standardPriorityCount()).isEqualTo(1);
        assertThat(summary.notAnalyzedCount()).isEqualTo(1); // staleEditedJob
        assertThat(summary.inProgressCount()).isEqualTo(1);  // processingJob
        assertThat(summary.processingCount()).isEqualTo(1);
        assertThat(summary.failedCount()).isEqualTo(1);      // failedJob
        assertThat(summary.publishedCount()).isEqualTo(1);
        assertThat(summary.totalJobs()).isEqualTo(7);
        assertThat(summary.hybridEnabled()).isTrue();
        assertThat(summary.automaticEnabled()).isTrue();
    }

    @Test
    void listFiltersSortsPaginatesAndExcludesStaleHashResults() {
        List<Job> pending = List.of(highJob, elevatedJob, standardJob, staleEditedJob, processingJob, failedJob);
        when(jobs.findForAdminModeration(List.of(JobStatus.PENDING_APPROVAL), "")).thenReturn(pending);

        var hrSecondary = CompanyRecruiter.builder()
                .id(1L)
                .company(company)
                .role(CompanyRecruiterRole.HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .recruiter(User.builder().id(11L).fullName("HR Staff").email("hr@hirify.vn").phoneNumber("0901").build())
                .build();
        var hrMain = CompanyRecruiter.builder()
                .id(2L)
                .company(company)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .recruiter(User.builder().id(12L).fullName("Main HR").email("main@hirify.vn").phoneNumber("0902").build())
                .build();
        when(companyRecruiters.findWithRecruiterByCompanyIdsAndStatus(anyCollection(), eq(CompanyRecruiterStatus.APPROVED)))
                .thenReturn(List.of(hrSecondary, hrMain));
        when(jobs.findSkillPairsByJobIds(anyCollection()))
                .thenReturn(List.<Object[]>of(new Object[]{1L, Skill.builder().id(50L).name("Java").build()}));

        // 1. Sort by priority desc, page size 2 -> HIGH then ELEVATED
        var page0 = service.listJobs("PENDING_APPROVAL", "ALL", "ALL", "", "priority", "desc", 0, 2);
        assertThat(page0.getTotalElements()).isEqualTo(6);
        assertThat(page0.getTotalPages()).isEqualTo(3);
        assertThat(page0.getContent()).extracting(HybridModerationQueryService.JobListItem::id).containsExactly(1L, 2L);
        assertThat(page0.getContent().get(0).hybrid().reviewPriority()).isEqualTo("HIGH");
        assertThat(page0.getContent().get(0).hybrid().ruleHitCount()).isEqualTo(1);
        assertThat(page0.getContent().get(0).hybrid().ruleIds()).containsExactly("R01");
        assertThat(page0.getContent().get(0).contact().email()).isEqualTo("main@hirify.vn");
        assertThat(page0.getContent().get(0).skills()).extracting("name").containsExactly("Java");

        // 2. Edited job must NOT leak old-hash HIGH assessment
        var notAnalyzedPage = service.listJobs("PENDING_APPROVAL", "ALL", "NOT_ANALYZED", "", "createdAt", "desc", 0, 10);
        assertThat(notAnalyzedPage.getContent()).hasSize(1);
        var editedItem = notAnalyzedPage.getContent().get(0);
        assertThat(editedItem.id()).isEqualTo(staleEditedJob.getId());
        assertThat(editedItem.hybrid().analysisStatus()).isEqualTo("NOT_ANALYZED");
        assertThat(editedItem.hybrid().mlScore()).isNull();
        assertThat(editedItem.hybrid().reviewPriority()).isNull();

        // 3. Filter IN_PROGRESS & FAILED
        assertThat(service.listJobs("PENDING_APPROVAL", "ALL", "IN_PROGRESS", "", "createdAt", "desc", 0, 10).getContent())
                .extracting(HybridModerationQueryService.JobListItem::id).containsExactly(processingJob.getId());
        assertThat(service.listJobs("PENDING_APPROVAL", "ALL", "FAILED", "", "createdAt", "desc", 0, 10).getContent())
                .extracting(HybridModerationQueryService.JobListItem::id).containsExactly(failedJob.getId());

        // 4. Read endpoints never invoke ML HTTP client
        verify(client, never()).analyze(anyString());
    }

    @Test
    void disabledFeatureFlagReturnsDisabledStateWithoutBreakingAdminList() {
        when(client.isEnabled()).thenReturn(false);
        when(queue.isEnabled()).thenReturn(false);
        when(jobs.findForAdminModeration(anyList(), anyString())).thenReturn(List.of(publishedJob));
        when(assessments.findByPolicyVersionAndJob_IdInOrderByIdDesc(eq(HybridModerationQueue.POLICY), anyCollection()))
                .thenReturn(List.of());
        when(companyRecruiters.findWithRecruiterByCompanyIdsAndStatus(anyCollection(), eq(CompanyRecruiterStatus.APPROVED)))
                .thenReturn(List.of());
        when(jobs.findSkillPairsByJobIds(anyCollection())).thenReturn(List.of());

        var page = service.listJobs("ALL", "ALL", "ALL", "", "createdAt", "desc", 0, 10);
        assertThat(page.getContent()).hasSize(1);
        assertThat(page.getContent().get(0).hybrid().hybridEnabled()).isFalse();
        assertThat(page.getContent().get(0).hybrid().analysisStatus()).isEqualTo("DISABLED");
        assertThat(page.getContent().get(0).hybrid().reviewPriority()).isNull();
    }
}
