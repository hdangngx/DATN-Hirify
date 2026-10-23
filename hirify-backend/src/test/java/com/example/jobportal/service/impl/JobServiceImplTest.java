package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.dto.request.JobFilterParams;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.SkillRepository;
import com.example.jobportal.repository.UserRepository;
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

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class JobServiceImplTest {

    @Mock private UserRepository userRepository;
    @Mock private CompanyRecruiterRepository companyRecruiterRepository;
    @Mock private JobRepository jobRepository;
    @Mock private SkillRepository skillRepository;

    @InjectMocks
    private JobServiceImpl jobService;

    private User recruiterUser;
    private Company company;
    private CompanyRecruiter approvedMembership;
    private Job sampleJob;

    @BeforeEach
    void setUp() {
        recruiterUser = User.builder().id(2L).email("recruiter@hirify.vn").build();
        company = Company.builder().id(10L).name("FPT Software").status("APPROVED").build();
        approvedMembership = CompanyRecruiter.builder()
                .id(50L)
                .recruiter(recruiterUser)
                .company(company)
                .role(CompanyRecruiterRole.MAIN_HR)
                .status(CompanyRecruiterStatus.APPROVED)
                .build();

        sampleJob = Job.builder()
                .id(200L)
                .title("Java Developer")
                .description("Tuyển Lập trình viên Java")
                .company(company)
                .status(JobStatus.PUBLISHED)
                .build();
    }

    @Test
    @DisplayName("Tạo tin tuyển dụng mới thành công (trạng thái chuyển thành PENDING_APPROVAL)")
    void createJob_Success() {
        JobCreateRequest request = new JobCreateRequest();
        request.setTitle("Backend Engineer");
        request.setDescription("Phát triển REST API");
        request.setLocation("Hà Nội");
        request.setCategory(JobCategory.INFORMATION_TECHNOLOGY);
        request.setJobType(JobType.FULL_TIME);

        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 10L)).thenReturn(Optional.of(approvedMembership));
        when(jobRepository.save(any(Job.class))).thenReturn(sampleJob);

        JobResponse response = jobService.createJob("recruiter@hirify.vn", 10L, request);

        assertThat(response).isNotNull();
        verify(jobRepository).save(argThat(job -> job.getStatus() == JobStatus.PENDING_APPROVAL));
    }

    @Test
    @DisplayName("Tạo tin tuyển dụng thất bại nếu Recruiter không thuộc công ty")
    void createJob_NotCompanyMember_ThrowsUnauthorizedException() {
        JobCreateRequest request = new JobCreateRequest();

        when(userRepository.findByEmail("recruiter@hirify.vn")).thenReturn(Optional.of(recruiterUser));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 10L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> jobService.createJob("recruiter@hirify.vn", 10L, request))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Bạn không thuộc công ty này");
    }

    @Test
    @DisplayName("Lọc danh sách tin tuyển dụng (filterJobs)")
    void filterJobs_Success() {
        JobFilterParams params = new JobFilterParams();
        params.setKeyword("Java");
        params.setPage(0);
        params.setSize(10);

        Page<Job> jobPage = new PageImpl<>(List.of(sampleJob));

        when(jobRepository.filterJobs(any(), any(), any(), any(), anyBoolean(), any(), any(), anyBoolean(), anyBoolean(), eq(JobStatus.PUBLISHED), any(Pageable.class)))
                .thenReturn(jobPage);

        Page<JobResponse> result = jobService.filterJobs(params);

        assertThat(result).isNotNull();
        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().get(0).getTitle()).isEqualTo("Java Developer");
    }
}