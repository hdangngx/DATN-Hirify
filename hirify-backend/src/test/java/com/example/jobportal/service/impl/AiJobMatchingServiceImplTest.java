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
}