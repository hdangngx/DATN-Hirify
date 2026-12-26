package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.CandidateRecommendationResponse;
import com.example.jobportal.dto.response.JobRecommendationResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class AiJobMatchingServiceImplTest {

    @Mock private UserRepository userRepository;
    @Mock private CandidateProfileRepository candidateProfileRepository;
    @Mock private JobRepository jobRepository;
    @Mock private CompanyRecruiterRepository companyRecruiterRepository;
    @Mock private ApplicationRepository applicationRepository;

    @InjectMocks
    private AiJobMatchingServiceImpl aiJobMatchingService;

    private User candidateUser;
    private User recruiterUser;
    private CandidateInfo candidateInfo;
    private Company company;
    private Job job;

    @BeforeEach
    void setUp() {
        AiJobMatchingServiceImpl.clearAllMatchCache();
        ReflectionTestUtils.setField(aiJobMatchingService, "apiKey", "");
        ReflectionTestUtils.setField(aiJobMatchingService, "matchingStrategy", "HYBRID");

        candidateUser = User.builder().id(1L).email("candidate@hirify.vn").fullName("Trần Văn Ứng").build();
        recruiterUser = User.builder().id(2L).email("recruiter@hirify.vn").fullName("Nguyễn Văn Tuyển").build();

        Skill skillJava = Skill.builder().id(10L).name("Java").category("Backend").build();
        Skill skillSpring = Skill.builder().id(11L).name("Spring Boot").category("Backend").build();

        candidateInfo = CandidateInfo.builder()
                .id(100L)
                .user(candidateUser)
                .headline("Java Backend Developer")
                .desiredPosition("Java Engineer")
                .experienceYears(2)
                .location("Hà Nội")
                .skills(Set.of(skillJava, skillSpring))
                .build();

        company = Company.builder().id(200L).name("FPT Software").status("APPROVED").build();

        job = Job.builder()
                .id(300L)
                .title("Java Backend Developer")
                .level("Middle")
                .location("Hà Nội")
                .company(company)
                .status(JobStatus.PUBLISHED)
                .skills(Set.of(skillJava, skillSpring))
                .build();
    }

    @Test
    @DisplayName("Lấy danh sách việc làm gợi ý cho Ứng viên thành công & sắp xếp theo điểm phù hợp")
    void getRecommendedJobs_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(candidateUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findByStatus(eq(JobStatus.PUBLISHED), any(Pageable.class)))
                .thenReturn(new org.springframework.data.domain.PageImpl<>(List.of(job)));

        Page<JobRecommendationResponse> result = aiJobMatchingService.getRecommendedJobs("candidate@hirify.vn", 0, 10);

        assertThat(result).isNotNull();
        assertThat(result.getContent()).hasSize(1);

        JobRecommendationResponse recommendation = result.getContent().get(0);
        assertThat(recommendation.getJob().getTitle()).isEqualTo("Java Backend Developer");
        assertThat(recommendation.getMatchScore()).isGreaterThan(70);
        assertThat(recommendation.getMatchReasons()).isNotEmpty();
        assertThat(recommendation.getSkillMatchScore()).isEqualTo(100.0);
    }

    @Test
    @DisplayName("Xem chi tiết điểm matching của Ứng viên với một Công việc cụ thể")
    void getJobMatchDetail_Success() {
        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(candidateUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findByIdAndStatus(300L, JobStatus.PUBLISHED)).thenReturn(Optional.of(job));

        JobRecommendationResponse detail = aiJobMatchingService.getJobMatchDetail("candidate@hirify.vn", 300L);

        assertThat(detail).isNotNull();
        assertThat(detail.getMatchScore()).isGreaterThan(80);
        assertThat(detail.getLocationMatchScore()).isEqualTo(100.0);
        assertThat(detail.getExperienceMatchScore()).isEqualTo(100.0);
    }

    @Test
    @DisplayName("Nhà tuyển dụng lấy danh sách Ứng viên phù hợp gợi ý bởi AI thành công")
    void getRecommendedCandidatesForJob_Success() {
        CompanyRecruiter membership = CompanyRecruiter.builder()
                .recruiter(recruiterUser)
                .company(company)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();

        Application sampleApp = Application.builder()
                .id(500L)
                .job(job)
                .candidateInfo(candidateInfo)
                .resumeUrl("/api/v1/resumes/files/cv.pdf")
                .status(ApplicationStatus.PENDING)
                .build();

        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 200L)).thenReturn(Optional.of(membership));
        when(jobRepository.findById(300L)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJobId(300L)).thenReturn(List.of(sampleApp));

        Page<CandidateRecommendationResponse> candidates = aiJobMatchingService.getRecommendedCandidatesForJob(
                "recruiter@hirify.vn", 200L, 300L, 0, 10
        );

        assertThat(candidates).isNotNull();
        assertThat(candidates.getContent()).hasSize(1);
        CandidateRecommendationResponse candRec = candidates.getContent().get(0);
        assertThat(candRec.getCandidate().getFullName()).isEqualTo("Trần Văn Ứng");
        assertThat(candRec.getMatchScore()).isGreaterThan(70);
        assertThat(candRec.getJobTitle()).isEqualTo("Java Backend Developer");
    }

    @Test
    @DisplayName("Nhà tuyển dụng xem gợi ý Tất cả ứng viên đã nộp vào công ty (jobId = null)")
    void getRecommendedCandidatesForJob_AllJobs_Success() {
        CompanyRecruiter membership = CompanyRecruiter.builder()
                .recruiter(recruiterUser)
                .company(company)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();

        Application sampleApp = Application.builder()
                .id(500L)
                .job(job)
                .candidateInfo(candidateInfo)
                .resumeUrl("/api/v1/resumes/files/cv.pdf")
                .status(ApplicationStatus.PENDING)
                .build();

        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 200L)).thenReturn(Optional.of(membership));
        when(applicationRepository.findByJob_Company_Id(200L)).thenReturn(List.of(sampleApp));

        Page<CandidateRecommendationResponse> candidates = aiJobMatchingService.getRecommendedCandidatesForJob(
                "recruiter@hirify.vn", 200L, null, 0, 10
        );

        assertThat(candidates).isNotNull();
        assertThat(candidates.getContent()).hasSize(1);
        CandidateRecommendationResponse candRec = candidates.getContent().get(0);
        assertThat(candRec.getCandidate().getFullName()).isEqualTo("Trần Văn Ứng");
        assertThat(candRec.getJobTitle()).isEqualTo("Java Backend Developer");
    }

    @Test
    @DisplayName("Gợi ý ứng viên thất bại nếu HR chưa thuộc công ty hoặc chưa được phê duyệt")
    void getRecommendedCandidatesForJob_Unauthorized_ThrowsException() {
        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 200L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> aiJobMatchingService.getRecommendedCandidatesForJob("recruiter@hirify.vn", 200L, 300L, 0, 10))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Bạn không thuộc công ty này");
    }

    @Test
    @DisplayName("Phân trang đầy đủ > 10 ứng viên theo thứ tự điểm từ cao xuống thấp, không trùng lặp")
    void getRecommendedCandidatesForJob_PaginationAcrossMoreThanTen_SortedDescending() {
        CompanyRecruiter membership = CompanyRecruiter.builder()
                .recruiter(recruiterUser)
                .company(company)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();

        Skill javaSkill = Skill.builder().id(10L).name("Java").category("Backend").build();
        Skill springSkill = Skill.builder().id(11L).name("Spring Boot").category("Backend").build();

        List<Application> apps = new java.util.ArrayList<>();
        for (int i = 1; i <= 25; i++) {
            User u = User.builder().id(1000L + i).email("cand" + i + "@hirify.vn").fullName("Ứng viên " + i).build();
            Set<Skill> skills = (i % 3 == 0)
                    ? Set.of(javaSkill, springSkill)
                    : (i % 3 == 1 ? Set.of(javaSkill) : Set.of());
            CandidateInfo cand = CandidateInfo.builder()
                    .id(2000L + i)
                    .user(u)
                    .headline(i % 2 == 0 ? "Java Backend Developer" : "Intern")
                    .desiredPosition(i % 3 == 0 ? "Java Backend Developer" : "Other")
                    .experienceYears(i % 5)
                    .location(i % 2 == 0 ? "Ha Noi" : "TP.HCM")
                    .skills(skills)
                    .build();
            apps.add(Application.builder()
                    .id(3000L + i)
                    .job(job)
                    .candidateInfo(cand)
                    .resumeUrl("/api/v1/resumes/files/cv_" + i + ".pdf")
                    .status(ApplicationStatus.PENDING)
                    .build());
        }

        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 200L)).thenReturn(Optional.of(membership));
        when(jobRepository.findById(300L)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJobId(300L)).thenReturn(apps);

        Page<CandidateRecommendationResponse> p0 = aiJobMatchingService.getRecommendedCandidatesForJob("recruiter@hirify.vn", 200L, 300L, 0, 10);
        Page<CandidateRecommendationResponse> p1 = aiJobMatchingService.getRecommendedCandidatesForJob("recruiter@hirify.vn", 200L, 300L, 1, 10);
        Page<CandidateRecommendationResponse> p2 = aiJobMatchingService.getRecommendedCandidatesForJob("recruiter@hirify.vn", 200L, 300L, 2, 10);

        assertThat(p0.getTotalElements()).isEqualTo(25);
        assertThat(p0.getTotalPages()).isEqualTo(3);
        assertThat(p0.getContent()).hasSize(10);
        assertThat(p1.getContent()).hasSize(10);
        assertThat(p2.getContent()).hasSize(5);

        List<CandidateRecommendationResponse> all = new java.util.ArrayList<>();
        all.addAll(p0.getContent());
        all.addAll(p1.getContent());
        all.addAll(p2.getContent());

        // Không trùng ứng viên giữa các trang
        List<Long> ids = all.stream().map(r -> r.getCandidate().getId()).toList();
        assertThat(ids).doesNotHaveDuplicates().hasSize(25);

        // Sắp xếp điểm giảm dần liên tục trên tất cả các trang
        for (int i = 1; i < all.size(); i++) {
            assertThat(all.get(i).getMatchScore()).isLessThanOrEqualTo(all.get(i - 1).getMatchScore());
        }
    }

    @Test
    @DisplayName("Chế độ Tất cả tin tuyển dụng giữ lại đơn có điểm khớp cao nhất của cùng 1 ứng viên")
    void getRecommendedCandidatesForJob_AllJobs_KeepsHighestScorePerCandidate() {
        CompanyRecruiter membership = CompanyRecruiter.builder()
                .recruiter(recruiterUser)
                .company(company)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();

        Skill accountingSkill = Skill.builder().id(99L).name("Accounting").category("Finance").build();
        Job lowMatchJob = Job.builder()
                .id(301L)
                .title("Kế toán trưởng")
                .level("Senior")
                .location("Cần Thơ")
                .company(company)
                .status(JobStatus.PUBLISHED)
                .skills(Set.of(accountingSkill))
                .build();

        Application lowApp = Application.builder()
                .id(501L)
                .job(lowMatchJob)
                .candidateInfo(candidateInfo)
                .resumeUrl("/api/v1/resumes/files/low.pdf")
                .status(ApplicationStatus.PENDING)
                .build();
        Application highApp = Application.builder()
                .id(502L)
                .job(job)
                .candidateInfo(candidateInfo)
                .resumeUrl("/api/v1/resumes/files/high.pdf")
                .status(ApplicationStatus.PENDING)
                .build();

        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 200L)).thenReturn(Optional.of(membership));
        when(applicationRepository.findByJob_Company_Id(200L)).thenReturn(List.of(lowApp, highApp));

        Page<CandidateRecommendationResponse> result = aiJobMatchingService.getRecommendedCandidatesForJob(
                "recruiter@hirify.vn", 200L, null, 0, 10
        );

        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().get(0).getJobTitle()).isEqualTo("Java Backend Developer");
        assertThat(result.getContent().get(0).getCandidate().getResumeUrl()).isEqualTo("/api/v1/resumes/files/high.pdf");
    }

    @Test
    @DisplayName("Chuẩn hóa tiếng Việt không dấu khi chấm điểm địa điểm và lọc theo từ khóa kỹ năng / minScore")
    void getRecommendedCandidatesForJob_VietnameseNormalizationAndFiltering() {
        CompanyRecruiter membership = CompanyRecruiter.builder()
                .recruiter(recruiterUser)
                .company(company)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();

        Skill javaSkill = Skill.builder().id(10L).name("Java").category("Backend").build();
        Skill pythonSkill = Skill.builder().id(12L).name("Python").category("Backend").build();
        Job daNangJob = Job.builder()
                .id(302L)
                .title("Java Developer")
                .level("Middle")
                .location("Đà Nẵng")
                .company(company)
                .status(JobStatus.PUBLISHED)
                .skills(Set.of(javaSkill))
                .build();

        CandidateInfo matchCand = CandidateInfo.builder()
                .id(401L)
                .user(User.builder().id(401L).email("minh@hirify.vn").fullName("Nguyễn Đức Minh").build())
                .headline("Backend Engineer")
                .location("Da Nang")
                .experienceYears(3)
                .resumeUrl("/api/v1/resumes/files/private_default.pdf")
                .skills(Set.of(javaSkill))
                .build();
        CandidateInfo lowCand = CandidateInfo.builder()
                .id(402L)
                .user(User.builder().id(402L).email("lan@hirify.vn").fullName("Lê Thị Lan").build())
                .headline("Data Analyst")
                .location("TP.HCM")
                .experienceYears(1)
                .skills(Set.of(pythonSkill))
                .build();

        Application app1 = Application.builder().id(601L).job(daNangJob).candidateInfo(matchCand).resumeUrl("").status(ApplicationStatus.PENDING).build();
        Application app2 = Application.builder().id(602L).job(daNangJob).candidateInfo(lowCand).resumeUrl("/api/v1/resumes/files/lan.pdf").status(ApplicationStatus.PENDING).build();

        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 200L)).thenReturn(Optional.of(membership));
        when(jobRepository.findById(302L)).thenReturn(Optional.of(daNangJob));
        when(applicationRepository.findByJobId(302L)).thenReturn(List.of(app1, app2));

        Page<CandidateRecommendationResponse> filteredByKeyword = aiJobMatchingService.getRecommendedCandidatesForJob(
                "recruiter@hirify.vn", 200L, 302L, 0, 10, "duc minh", 80
        );
        assertThat(filteredByKeyword.getContent()).hasSize(1);
        CandidateRecommendationResponse found = filteredByKeyword.getContent().get(0);
        assertThat(found.getLocationMatchScore()).isEqualTo(100.0);
        assertThat(found.getCanViewCv()).isFalse();
        assertThat(found.getCandidate().getResumeUrl()).isNull();

        Page<CandidateRecommendationResponse> filteredBySkill = aiJobMatchingService.getRecommendedCandidatesForJob(
                "recruiter@hirify.vn", 200L, 302L, 0, 10, "python", 0
        );
        assertThat(filteredBySkill.getContent()).hasSize(1);
        assertThat(filteredBySkill.getContent().get(0).getCandidate().getId()).isEqualTo(402L);
    }

    // ══════════════════════════════════════════════════════════════
    // KIỂM THỬ TIÊU CHÍ MỨC LƯƠNG (10%) & ĐỒNG BỘ CHIẾN LƯỢC
    // ══════════════════════════════════════════════════════════════

    @Test
    @DisplayName("Lương tin tuyển dụng đáp ứng kỳ vọng (16-28 triệu vs 20 triệu) -> 100 điểm, không dùng câu sáo rỗng")
    void evaluateSalary_MeetsExpectation_Returns100() {
        candidateInfo.setExpectedSalary(new BigDecimal("20000000"));
        job.setMinSalary(new BigDecimal("16000000"));
        job.setMaxSalary(new BigDecimal("28000000"));

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(candidateUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findByIdAndStatus(300L, JobStatus.PUBLISHED)).thenReturn(Optional.of(job));

        JobRecommendationResponse detail = aiJobMatchingService.getJobMatchDetail("candidate@hirify.vn", 300L);

        assertThat(detail.getSalaryMatchScore()).isEqualTo(100.0);
        assertThat(detail.getSalaryEvaluated()).isTrue();
        assertThat(detail.getSalaryReason()).contains("đáp ứng kỳ vọng").contains("20.000.000 VNĐ/tháng");
        assertThat(detail.getMatchReasons()).noneMatch(r -> r.toLowerCase().contains("minh bạch và cạnh tranh"));
    }

    @Test
    @DisplayName("Lương tin tuyển dụng cao hơn kỳ vọng (25-35 triệu vs 20 triệu) -> 100 điểm")
    void evaluateSalary_ExceedsExpectation_Returns100() {
        candidateInfo.setExpectedSalary(new BigDecimal("20000000"));
        job.setMinSalary(new BigDecimal("25000000"));
        job.setMaxSalary(new BigDecimal("35000000"));

        AiJobMatchingServiceImpl.SalaryEvaluation eval = aiJobMatchingService.evaluateSalary(candidateInfo, job);

        assertThat(eval.score()).isEqualTo(100.0);
        assertThat(eval.evaluated()).isTrue();
        assertThat(eval.reason()).contains("vượt kỳ vọng").contains("25.000.000 - 35.000.000 VNĐ/tháng");
    }

    @Test
    @DisplayName("Lương tin tuyển dụng thấp hơn kỳ vọng (15-18 triệu -> 90, 8-10 triệu -> 50) và ghi rõ thiếu hụt")
    void evaluateSalary_BelowExpectation_CalculatesExactRatio() {
        candidateInfo.setExpectedSalary(new BigDecimal("20000000"));

        job.setMinSalary(new BigDecimal("15000000"));
        job.setMaxSalary(new BigDecimal("18000000"));
        AiJobMatchingServiceImpl.SalaryEvaluation eval90 = aiJobMatchingService.evaluateSalary(candidateInfo, job);
        assertThat(eval90.score()).isEqualTo(90.0);
        assertThat(eval90.evaluated()).isTrue();
        assertThat(eval90.reason()).contains("2.000.000 VNĐ/tháng");

        job.setMinSalary(new BigDecimal("8000000"));
        job.setMaxSalary(new BigDecimal("10000000"));
        AiJobMatchingServiceImpl.SalaryEvaluation eval50 = aiJobMatchingService.evaluateSalary(candidateInfo, job);
        assertThat(eval50.score()).isEqualTo(50.0);
        assertThat(eval50.evaluated()).isTrue();
        assertThat(eval50.reason()).contains("10.000.000 VNĐ/tháng");
    }

    @Test
    @DisplayName("Ứng viên chưa nhập lương mong muốn -> null score, Chưa đủ dữ liệu, chuẩn hóa tổng điểm theo 90% trọng số")
    void evaluateSalary_CandidateMissingExpectedSalary_NormalizesTotalOver90Percent() {
        candidateInfo.setExpectedSalary(null);
        job.setMinSalary(new BigDecimal("16000000"));
        job.setMaxSalary(new BigDecimal("28000000"));

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(candidateUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findByIdAndStatus(300L, JobStatus.PUBLISHED)).thenReturn(Optional.of(job));

        JobRecommendationResponse detail = aiJobMatchingService.getJobMatchDetail("candidate@hirify.vn", 300L);

        assertThat(detail.getSalaryMatchScore()).isNull();
        assertThat(detail.getSalaryEvaluated()).isFalse();
        assertThat(detail.getSalaryReason()).contains("Chưa đủ dữ liệu").contains("chưa được đánh giá");

        double expectedNormalized = ((detail.getSkillMatchScore() * 0.50)
                + (detail.getLocationMatchScore() * 0.20)
                + (detail.getTitleCategoryMatchScore() * 0.15)
                + (detail.getExperienceMatchScore() * 0.05)) / 0.90;
        assertThat(detail.getMatchScore()).isEqualTo((int) Math.round(expectedNormalized));
    }

    @Test
    @DisplayName("Tin tuyển dụng thỏa thuận lương -> null score, Chưa đủ dữ liệu, chuẩn hóa tổng điểm theo 90% trọng số")
    void evaluateSalary_NegotiableJob_NormalizesTotalOver90Percent() {
        candidateInfo.setExpectedSalary(new BigDecimal("20000000"));
        job.setMinSalary(null);
        job.setMaxSalary(null);

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(candidateUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findByIdAndStatus(300L, JobStatus.PUBLISHED)).thenReturn(Optional.of(job));

        JobRecommendationResponse detail = aiJobMatchingService.getJobMatchDetail("candidate@hirify.vn", 300L);

        assertThat(detail.getSalaryMatchScore()).isNull();
        assertThat(detail.getSalaryEvaluated()).isFalse();
        assertThat(detail.getSalaryReason()).contains("Chưa đủ dữ liệu").contains("thỏa thuận");

        double expectedNormalized = ((detail.getSkillMatchScore() * 0.50)
                + (detail.getLocationMatchScore() * 0.20)
                + (detail.getTitleCategoryMatchScore() * 0.15)
                + (detail.getExperienceMatchScore() * 0.05)) / 0.90;
        assertThat(detail.getMatchScore()).isEqualTo((int) Math.round(expectedNormalized));
    }

    @Test
    @DisplayName("Tin chỉ có mức lương tối thiểu hoặc chỉ có tối đa -> tính tham khảo chính xác và nêu giới hạn dữ liệu")
    void evaluateSalary_MinOnlyAndMaxOnly() {
        candidateInfo.setExpectedSalary(new BigDecimal("20000000"));

        // Chỉ có minSalary thấp hơn kỳ vọng
        job.setMinSalary(new BigDecimal("16000000"));
        job.setMaxSalary(null);
        AiJobMatchingServiceImpl.SalaryEvaluation minBelow = aiJobMatchingService.evaluateSalary(candidateInfo, job);
        assertThat(minBelow.score()).isEqualTo(80.0);
        assertThat(minBelow.evaluated()).isTrue();
        assertThat(minBelow.reason()).contains("chỉ công bố mức lương tối thiểu").contains("chưa có mức trần");

        // Chỉ có minSalary đáp ứng kỳ vọng
        job.setMinSalary(new BigDecimal("22000000"));
        job.setMaxSalary(null);
        AiJobMatchingServiceImpl.SalaryEvaluation minMeet = aiJobMatchingService.evaluateSalary(candidateInfo, job);
        assertThat(minMeet.score()).isEqualTo(100.0);
        assertThat(minMeet.evaluated()).isTrue();

        // Chỉ có maxSalary thấp hơn kỳ vọng
        job.setMinSalary(null);
        job.setMaxSalary(new BigDecimal("15000000"));
        AiJobMatchingServiceImpl.SalaryEvaluation maxBelow = aiJobMatchingService.evaluateSalary(candidateInfo, job);
        assertThat(maxBelow.score()).isEqualTo(75.0);
        assertThat(maxBelow.evaluated()).isTrue();
        assertThat(maxBelow.reason()).contains("5.000.000 VNĐ/tháng");
    }

    @Test
    @DisplayName("Dữ liệu lương không hợp lệ (<= 0 hoặc max < min) -> không chấm điểm giả, giữ khoảng 0-100")
    void evaluateSalary_InvalidValues_ReturnsNotEvaluated() {
        candidateInfo.setExpectedSalary(BigDecimal.ZERO);
        job.setMinSalary(new BigDecimal("15000000"));
        job.setMaxSalary(new BigDecimal("25000000"));
        assertThat(aiJobMatchingService.evaluateSalary(candidateInfo, job).evaluated()).isFalse();
        assertThat(aiJobMatchingService.evaluateSalary(candidateInfo, job).score()).isNull();

        candidateInfo.setExpectedSalary(new BigDecimal("-5000000"));
        assertThat(aiJobMatchingService.evaluateSalary(candidateInfo, job).evaluated()).isFalse();

        // Khoảng lương tin tuyển dụng ngược (max < min)
        candidateInfo.setExpectedSalary(new BigDecimal("20000000"));
        job.setMinSalary(new BigDecimal("30000000"));
        job.setMaxSalary(new BigDecimal("15000000"));
        AiJobMatchingServiceImpl.SalaryEvaluation inverted = aiJobMatchingService.evaluateSalary(candidateInfo, job);
        assertThat(inverted.evaluated()).isFalse();
        assertThat(inverted.score()).isNull();
        assertThat(inverted.reason()).contains("Chưa đủ dữ liệu").contains("không hợp lệ");
    }

    @Test
    @DisplayName("Tổng điểm đúng trọng số 50/20/15/10/5 khi có đủ dữ liệu lương")
    void totalWeightedScore_UsesExactWeights() {
        candidateInfo.setExpectedSalary(new BigDecimal("20000000"));
        job.setMinSalary(new BigDecimal("8000000"));
        job.setMaxSalary(new BigDecimal("10000000")); // salaryScore = 50.0

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(candidateUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findByIdAndStatus(300L, JobStatus.PUBLISHED)).thenReturn(Optional.of(job));

        JobRecommendationResponse detail = aiJobMatchingService.getJobMatchDetail("candidate@hirify.vn", 300L);
        assertThat(detail.getSalaryMatchScore()).isEqualTo(50.0);

        double expectedTotal = (detail.getSkillMatchScore() * 0.50)
                + (detail.getLocationMatchScore() * 0.20)
                + (detail.getTitleCategoryMatchScore() * 0.15)
                + (detail.getSalaryMatchScore() * 0.10)
                + (detail.getExperienceMatchScore() * 0.05);
        assertThat(detail.getMatchScore()).isEqualTo((int) Math.round(expectedTotal));
    }

    @Test
    @DisplayName("Vô hiệu hóa cache AI Matching khi ứng viên thay đổi mức lương mong muốn")
    void cacheInvalidation_WhenCandidateSalaryChanges() {
        candidateInfo.setUpdatedAt(LocalDateTime.of(2026, 12, 1, 10, 0));
        candidateInfo.setExpectedSalary(new BigDecimal("20000000"));
        job.setMinSalary(new BigDecimal("8000000"));
        job.setMaxSalary(new BigDecimal("10000000"));

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(candidateUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findByIdAndStatus(300L, JobStatus.PUBLISHED)).thenReturn(Optional.of(job));

        JobRecommendationResponse first = aiJobMatchingService.getJobMatchDetail("candidate@hirify.vn", 300L);
        assertThat(first.getSalaryMatchScore()).isEqualTo(50.0);

        // Thay đổi lương mong muốn (kể cả khi updatedAt chưa đổi) + invalidateCandidateCache
        candidateInfo.setExpectedSalary(new BigDecimal("10000000"));
        AiJobMatchingServiceImpl.invalidateCandidateCache(candidateInfo.getId());

        JobRecommendationResponse second = aiJobMatchingService.getJobMatchDetail("candidate@hirify.vn", 300L);
        assertThat(second.getSalaryMatchScore()).isEqualTo(100.0);
        assertThat(second.getMatchScore()).isGreaterThan(first.getMatchScore());
    }

    @Test
    @DisplayName("Đồng bộ HYBRID, LLM và BOTH: bỏ qua điểm lương giả từ Gemini, lọc câu sáo rỗng và truyền đúng dữ liệu vào prompt")
    void strategies_HybridLlmBoth_UseBackendSalaryFormulaAndCleanPrompt() {
        candidateInfo.setExpectedSalary(new BigDecimal("20000000"));
        job.setMinSalary(new BigDecimal("8000000"));
        job.setMaxSalary(new BigDecimal("10000000")); // backend salary = 50.0

        when(userRepository.findByEmail("candidate@hirify.vn")).thenReturn(Optional.of(candidateUser));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findByIdAndStatus(300L, JobStatus.PUBLISHED)).thenReturn(Optional.of(job));

        String fakeGeminiJson = """
            {
              "skillMatchScore": 100,
              "locationMatchScore": 100,
              "titleCategoryMatchScore": 100,
              "experienceMatchScore": 100,
              "salaryMatchScore": 99,
              "matchReasons": [
                "Kỹ năng Java và Spring Boot trùng khớp hoàn toàn",
                "Mức lương minh bạch và cạnh tranh (8 - 10 triệu VNĐ)"
              ]
            }
            """;

        AiJobMatchingServiceImpl spyService = Mockito.spy(aiJobMatchingService);
        ReflectionTestUtils.setField(spyService, "apiKey", "fake-test-key");
        ArgumentCaptor<String> promptCaptor = ArgumentCaptor.forClass(String.class);
        doReturn(fakeGeminiJson).when(spyService).callGeminiRaw(promptCaptor.capture(), anyString());

        // 1. HYBRID
        ReflectionTestUtils.setField(spyService, "matchingStrategy", "HYBRID");
        AiJobMatchingServiceImpl.clearAllMatchCache();
        JobRecommendationResponse hybridRes = spyService.getJobMatchDetail("candidate@hirify.vn", 300L);
        assertThat(hybridRes.getSalaryMatchScore()).isEqualTo(50.0);
        assertThat(hybridRes.getSalaryEvaluated()).isTrue();

        // 2. LLM
        ReflectionTestUtils.setField(spyService, "matchingStrategy", "LLM");
        AiJobMatchingServiceImpl.clearAllMatchCache();
        JobRecommendationResponse llmRes = spyService.getJobMatchDetail("candidate@hirify.vn", 300L);
        assertThat(llmRes.getSalaryMatchScore()).isEqualTo(50.0);
        assertThat(llmRes.getSalaryEvaluated()).isTrue();
        assertThat(llmRes.getMatchScore()).isEqualTo(95); // 100*0.90 + 50*0.10 = 95
        assertThat(llmRes.getMatchReasons()).noneMatch(r -> r.toLowerCase().contains("minh bạch và cạnh tranh"));
        assertThat(llmRes.getMatchReasons()).anyMatch(r -> r.contains("10.000.000 VNĐ/tháng"));

        // Prompt gửi sang Gemini phải chứa đầy đủ lương mong muốn, min và max của job
        String capturedPrompt = promptCaptor.getValue();
        assertThat(capturedPrompt).contains("20.000.000 VNĐ/tháng");
        assertThat(capturedPrompt).contains("8.000.000 VNĐ/tháng");
        assertThat(capturedPrompt).contains("10.000.000 VNĐ/tháng");

        // 3. BOTH / COMBINED
        ReflectionTestUtils.setField(spyService, "matchingStrategy", "BOTH");
        AiJobMatchingServiceImpl.clearAllMatchCache();
        JobRecommendationResponse bothRes = spyService.getJobMatchDetail("candidate@hirify.vn", 300L);
        assertThat(bothRes.getSalaryMatchScore()).isEqualTo(50.0);
        assertThat(bothRes.getSalaryEvaluated()).isTrue();
        assertThat(bothRes.getMatchReasons()).noneMatch(r -> r.toLowerCase().contains("minh bạch và cạnh tranh"));
        assertThat(bothRes.getSalaryMatchScore()).isEqualTo(hybridRes.getSalaryMatchScore());
        assertThat(bothRes.getSalaryMatchScore()).isEqualTo(llmRes.getSalaryMatchScore());
    }
}