package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.dto.request.JobFilterParams;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ConflictException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.ApplicationRepository;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.InterviewRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.SavedJobRepository;
import com.example.jobportal.repository.SkillRepository;
import com.example.jobportal.repository.UserRepository;
import org.springframework.test.util.ReflectionTestUtils;
import com.example.jobportal.service.SecurityTransformerScannerService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class JobServiceImplTest {

    @Mock private UserRepository userRepository;
    @Mock private CompanyRecruiterRepository companyRecruiterRepository;
    @Mock private JobRepository jobRepository;
    @Mock private SkillRepository skillRepository;
    @Mock private SecurityTransformerScannerService securityScannerService;
    @Mock private ApplicationRepository applicationRepository;
    @Mock private InterviewRepository interviewRepository;
    @Mock private SavedJobRepository savedJobRepository;

    @InjectMocks
    private JobServiceImpl jobService;

    private User recruiterUser;
    private Company company;
    private CompanyRecruiter membership;
    private Skill skillJava;
    private Job sampleJob;
    private JobCreateRequest jobRequest;

    @BeforeEach
    void setUp() {
        // Mock phản hồi mặc định an toàn cho Security Scanner để tránh NullPointerException khi gọi scanContent
        lenient().when(securityScannerService.scanContent(anyString(), any()))
                .thenReturn(new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.SAFE, 0.05, "CV/Bài đăng an toàn."
                ));

        recruiterUser = User.builder()
                .id(1L)
                .email("recruiter@hirify.vn")
                .fullName("Nguyễn Văn Tuyển")
                .build();

        company = Company.builder()
                .id(100L)
                .name("FPT Software")
                .status("APPROVED")
                .build();

        membership = CompanyRecruiter.builder()
                .id(10L)
                .recruiter(recruiterUser)
                .company(company)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();

        skillJava = Skill.builder()
                .id(5L)
                .name("Java")
                .category("Backend")
                .build();

        sampleJob = Job.builder()
                .id(50L)
                .title("Java Backend Developer")
                .description("Mô tả công việc Java Developer")
                .requirements("Spring Boot, PostgreSQL")
                .benefits("Bảo hiểm, thưởng tháng 13")
                .level("Middle")
                .location("Hà Nội")
                .category(JobCategory.INFORMATION_TECHNOLOGY)
                .jobType(JobType.FULL_TIME)
                .minSalary(new BigDecimal("15000000"))
                .maxSalary(new BigDecimal("25000000"))
                .status(JobStatus.PUBLISHED)
                .deadline(LocalDate.now().plusDays(30))
                .company(company)
                .skills(Set.of(skillJava))
                .build();

        jobRequest = new JobCreateRequest();
        jobRequest.setTitle("Java Backend Developer");
        jobRequest.setDescription("Mô tả công việc Java Developer");
        jobRequest.setRequirements("Spring Boot, PostgreSQL");
        jobRequest.setBenefits("Bảo hiểm, thưởng tháng 13");
        jobRequest.setLevel("Middle");
        jobRequest.setLocation("Hà Nội");
        jobRequest.setCategory(JobCategory.INFORMATION_TECHNOLOGY);
        jobRequest.setJobType(JobType.FULL_TIME);
        jobRequest.setMinSalary(new BigDecimal("15000000"));
        jobRequest.setMaxSalary(new BigDecimal("25000000"));
        jobRequest.setDeadline(LocalDate.now().plusDays(30));
        jobRequest.setSkillIds(Set.of(5L));
    }

    // =========================================================================
    // 1. TẠO TIN TUYỂN DỤNG (createJob)
    // =========================================================================

    @Test
    @DisplayName("Tạo bài đăng tuyển dụng thành công với trạng thái PENDING_APPROVAL")
    void createJob_Success() {
        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 100L)).thenReturn(Optional.of(membership));
        when(skillRepository.findAllById(Set.of(5L))).thenReturn(List.of(skillJava));
        when(jobRepository.save(any(Job.class))).thenAnswer(invocation -> {
            Job saved = invocation.getArgument(0);
            saved.setId(50L);
            return saved;
        });

        JobResponse response = jobService.createJob("recruiter@hirify.vn", 100L, jobRequest);

        assertThat(response).isNotNull();
        assertThat(response.getId()).isEqualTo(50L);
        assertThat(response.getTitle()).isEqualTo("Java Backend Developer");
        assertThat(response.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);
        verify(jobRepository, times(1)).save(any(Job.class));
    }

    @Test
    @DisplayName("Tạo bài đăng thất bại và gắn trạng thái REJECTED khi nội dung vi phạm an toàn (MALICIOUS)")
    void createJob_MaliciousContent_ThrowsException() {
        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 100L)).thenReturn(Optional.of(membership));
        when(skillRepository.findAllById(Set.of(5L))).thenReturn(List.of(skillJava));
        when(securityScannerService.scanContent(anyString(), eq(null)))
                .thenReturn(new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.MALICIOUS, 0.95, "Phát hiện từ khóa lừa đảo tuyển dụng!"
                ));

        assertThatThrownBy(() -> jobService.createJob("recruiter@hirify.vn", 100L, jobRequest))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Bài đăng bị hệ thống từ chối tự động do vi phạm tiêu chuẩn an toàn");

        verify(jobRepository, times(1)).save(argThat(job -> job.getStatus() == JobStatus.REJECTED));
    }

    @Test
    @DisplayName("Tạo bài đăng thất bại nếu tài khoản HR chưa được phê duyệt trong công ty")
    void createJob_UnapprovedHR_ThrowsUnauthorizedException() {
        membership.setStatus(CompanyRecruiterStatus.PENDING);
        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 100L)).thenReturn(Optional.of(membership));

        assertThatThrownBy(() -> jobService.createJob("recruiter@hirify.vn", 100L, jobRequest))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Bạn chưa được cấp quyền quản lý công ty này!");
    }

    // =========================================================================
    // 2. CẬP NHẬT TIN TUYỂN DỤNG (updateJob)
    // =========================================================================

    @Test
    @DisplayName("Cập nhật bài đăng tuyển dụng thành công và trả về trạng thái PENDING_APPROVAL")
    void updateJob_Success() {
        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 100L)).thenReturn(Optional.of(membership));
        when(jobRepository.findForUpdate(50L)).thenReturn(Optional.of(sampleJob));
        when(skillRepository.findAllById(Set.of(5L))).thenReturn(List.of(skillJava));
        when(jobRepository.save(any(Job.class))).thenAnswer(i -> i.getArgument(0));

        jobRequest.setTitle("Senior Java Developer");
        JobResponse response = jobService.updateJob("recruiter@hirify.vn", 100L, 50L, jobRequest);

        assertThat(response).isNotNull();
        assertThat(response.getTitle()).isEqualTo("Senior Java Developer");
        assertThat(response.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);
    }

    @Test
    @DisplayName("Cập nhật bài đăng thất bại nếu tin tuyển dụng không thuộc công ty")
    void updateJob_NotCompanyJob_ThrowsUnauthorizedException() {
        Company anotherCompany = Company.builder().id(999L).name("Other Corp").build();
        sampleJob.setCompany(anotherCompany);

        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 100L)).thenReturn(Optional.of(membership));
        when(jobRepository.findForUpdate(50L)).thenReturn(Optional.of(sampleJob));

        assertThatThrownBy(() -> jobService.updateJob("recruiter@hirify.vn", 100L, 50L, jobRequest))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Tin tuyển dụng không thuộc công ty này!");
    }

    // =========================================================================
    // 3. ĐÓNG VÀ XUẤT BẢN TIN TUYỂN DỤNG (closeJob & publishJob)
    // =========================================================================

    @Test
    @DisplayName("Đóng bài đăng tuyển dụng (closeJob) thành công")
    void closeJob_Success() {
        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 100L)).thenReturn(Optional.of(membership));
        when(jobRepository.findForUpdate(50L)).thenReturn(Optional.of(sampleJob));
        when(jobRepository.save(any(Job.class))).thenAnswer(i -> i.getArgument(0));

        JobResponse response = jobService.closeJob("recruiter@hirify.vn", 100L, 50L);

        assertThat(response).isNotNull();
        assertThat(response.getStatus()).isEqualTo(JobStatus.CLOSED);
    }

    @Test
    @DisplayName("Mở lại / Xuất bản tin tuyển dụng (publishJob) thành công")
    void publishJob_Success() {
        sampleJob.setStatus(JobStatus.CLOSED);

        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 100L)).thenReturn(Optional.of(membership));
        when(jobRepository.findForUpdate(50L)).thenReturn(Optional.of(sampleJob));
        when(jobRepository.save(any(Job.class))).thenAnswer(i -> i.getArgument(0));

        JobResponse response = jobService.publishJob("recruiter@hirify.vn", 100L, 50L);

        assertThat(response).isNotNull();
        assertThat(response.getStatus()).isEqualTo(JobStatus.PENDING_APPROVAL);
    }

    // =========================================================================
    // 4. LẤY DANH SÁCH & TÌM KIẾM CÔNG VIỆC
    // =========================================================================

    @Test
    @DisplayName("Lấy bài đăng theo ID (getJobById) thành công")
    void getJobById_Success() {
        when(jobRepository.findByIdAndStatus(50L, JobStatus.PUBLISHED)).thenReturn(Optional.of(sampleJob));

        JobResponse response = jobService.getJobById(50L);

        assertThat(response).isNotNull();
        assertThat(response.getId()).isEqualTo(50L);
        assertThat(response.getTitle()).isEqualTo("Java Backend Developer");
    }

    @Test
    @DisplayName("Lấy bài đăng theo ID thất bại khi không tìm thấy công việc")
    void getJobById_NotFound_ThrowsResourceNotFoundException() {
        when(jobRepository.findByIdAndStatus(99L, JobStatus.PUBLISHED)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> jobService.getJobById(99L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Job không tìm thấy với id: '99'");
    }

    @Test
    @DisplayName("Lọc danh sách tin tuyển dụng công khai (filterJobs) thành công")
    void filterJobs_Success() {
        JobFilterParams params = new JobFilterParams();
        params.setKeyword("Java");
        params.setLocation("Hà Nội");
        params.setPage(0);
        params.setSize(10);

        // Khớp chính xác 12 tham số của phương thức filterJobs trong JobRepository
        when(jobRepository.filterJobs(
                anyString(), anyString(), any(), any(), anyBoolean(), anyBoolean(),
                any(), any(), anyBoolean(), anyBoolean(), eq(JobStatus.PUBLISHED), any(Pageable.class)
        )).thenReturn(new PageImpl<>(List.of(sampleJob)));

        Page<JobResponse> pageResponse = jobService.filterJobs(params);

        assertThat(pageResponse).isNotNull();
        assertThat(pageResponse.getContent()).hasSize(1);
        assertThat(pageResponse.getContent().get(0).getTitle()).isEqualTo("Java Backend Developer");
    }

    @Test
    @DisplayName("Xóa tin tuyển dụng có lịch phỏng vấn liên quan ném ConflictException (HTTP 409) và không xóa dữ liệu")
    void deleteJob_WithRelatedInterviews_ThrowsConflictException() {
        ReflectionTestUtils.setField(jobService, "applicationRepository", applicationRepository);
        ReflectionTestUtils.setField(jobService, "interviewRepository", interviewRepository);
        ReflectionTestUtils.setField(jobService, "savedJobRepository", savedJobRepository);

        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 100L)).thenReturn(Optional.of(membership));
        when(jobRepository.findById(50L)).thenReturn(Optional.of(sampleJob));
        when(interviewRepository.existsByApplication_Job_Id(50L)).thenReturn(true);

        assertThatThrownBy(() -> jobService.deleteJob("recruiter@hirify.vn", 100L, 50L))
                .isInstanceOf(ConflictException.class)
                .hasMessage(ConflictException.JOB_HAS_RELATED_INTERVIEWS);

        verify(savedJobRepository, never()).deleteByJobId(anyLong());
        verify(applicationRepository, never()).deleteByJobId(anyLong());
        verify(jobRepository, never()).delete(any(Job.class));
    }

    @Test
    @DisplayName("Xóa tin tuyển dụng không có lịch phỏng vấn thực hiện xóa bình thường")
    void deleteJob_WithoutRelatedInterviews_DeletesSuccessfully() {
        ReflectionTestUtils.setField(jobService, "applicationRepository", applicationRepository);
        ReflectionTestUtils.setField(jobService, "interviewRepository", interviewRepository);
        ReflectionTestUtils.setField(jobService, "savedJobRepository", savedJobRepository);

        sampleJob.setSkills(new java.util.HashSet<>(Set.of(skillJava)));
        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 100L)).thenReturn(Optional.of(membership));
        when(jobRepository.findById(50L)).thenReturn(Optional.of(sampleJob));
        when(interviewRepository.existsByApplication_Job_Id(50L)).thenReturn(false);

        jobService.deleteJob("recruiter@hirify.vn", 100L, 50L);

        verify(savedJobRepository).deleteByJobId(50L);
        verify(applicationRepository).deleteByJobId(50L);
        verify(jobRepository).delete(sampleJob);
    }
}