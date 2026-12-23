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
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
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
}