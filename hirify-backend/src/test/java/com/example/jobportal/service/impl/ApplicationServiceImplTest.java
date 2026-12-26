package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.ApplicationStatusUpdateRequest;
import com.example.jobportal.dto.request.ApplyJobRequest;
import com.example.jobportal.dto.response.ApplicationHistoryResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class ApplicationServiceImplTest {

    @Mock private UserRepository userRepository;
    @Mock private CandidateProfileRepository candidateProfileRepository;
    @Mock private CompanyRecruiterRepository companyRecruiterRepository;
    @Mock private JobRepository jobRepository;
    @Mock private ResumeRepository resumeRepository;
    @Mock private ApplicationRepository applicationRepository;
    @Mock private NotificationService notificationService;

    @InjectMocks
    private ApplicationServiceImpl applicationService;

    private User candidate;
    private User recruiter;
    private CandidateInfo candidateInfo;
    private Company company;
    private CompanyRecruiter membership;
    private Job job;
    private Resume resume;
    private Application application;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(applicationService, "notificationService", notificationService);

        candidate = User.builder().id(1L).email("cand@hirify.vn").fullName("Nguyễn Văn A").build();
        recruiter = User.builder().id(2L).email("hr@fpt.vn").fullName("HR FPT").build();
        candidateInfo = CandidateInfo.builder().id(10L).user(candidate).location("Hà Nội").experienceYears(2).build();
        company = Company.builder().id(20L).name("FPT Software").status("APPROVED").build();
        membership = CompanyRecruiter.builder().id(30L).recruiter(recruiter).company(company).status(CompanyRecruiterStatus.APPROVED).build();
        job = Job.builder().id(40L).title("Java Developer").company(company).status(JobStatus.PUBLISHED).build();
        resume = Resume.builder().id(50L).candidateInfo(candidateInfo).fileUrl("/api/v1/resumes/files/cv.pdf").build();
        application = Application.builder()
                .id(60L)
                .job(job)
                .candidateInfo(candidateInfo)
                .resumeUrl(resume.getFileUrl())
                .status(ApplicationStatus.PENDING)
                .build();
    }

    @Test
    @DisplayName("Ứng tuyển thành công và gửi thông báo cho HR và ứng viên")
    void applyJob_Success() {
        ApplyJobRequest request = new ApplyJobRequest();
        request.setJobId(40L);
        request.setResumeId(50L);
        request.setCoverLetter("Cover letter");

        when(userRepository.findByEmail("cand@hirify.vn")).thenReturn(Optional.of(candidate));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findById(40L)).thenReturn(Optional.of(job));
        when(applicationRepository.existsByJobIdAndCandidateInfoId(40L, 10L)).thenReturn(false);
        when(resumeRepository.findById(50L)).thenReturn(Optional.of(resume));
        when(applicationRepository.saveAndFlush(any(Application.class))).thenReturn(application);
        when(companyRecruiterRepository.findByCompany_IdAndStatus(20L, CompanyRecruiterStatus.APPROVED))
                .thenReturn(List.of(membership));

        ApplicationHistoryResponse response = applicationService.applyJob("cand@hirify.vn", request);

        assertThat(response.getId()).isEqualTo(60L);
        assertThat(response.getStatus()).isEqualTo(ApplicationStatus.PENDING);
        verify(notificationService, times(2)).createNotification(any(), anyString(), anyString(), eq(NotificationType.APPLICATION), eq(60L), anyString());
    }

    @Test
    @DisplayName("Chặn ứng tuyển trùng lặp vào cùng một vị trí")
    void applyJob_Duplicate_ThrowsBadRequest() {
        ApplyJobRequest request = new ApplyJobRequest();
        request.setJobId(40L);
        request.setResumeId(50L);

        when(userRepository.findByEmail("cand@hirify.vn")).thenReturn(Optional.of(candidate));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findById(40L)).thenReturn(Optional.of(job));
        when(applicationRepository.existsByJobIdAndCandidateInfoId(40L, 10L)).thenReturn(true);

        assertThatThrownBy(() -> applicationService.applyJob("cand@hirify.vn", request))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("đã nộp CV");
    }

    @Test
    @DisplayName("Xử lý race condition khi DB ném DataIntegrityViolationException ở saveAndFlush")
    void applyJob_ConcurrentDuplicateConstraintViolation_ThrowsBadRequestWithoutNotifications() {
        ApplyJobRequest request = new ApplyJobRequest();
        request.setJobId(40L);
        request.setResumeId(50L);

        when(userRepository.findByEmail("cand@hirify.vn")).thenReturn(Optional.of(candidate));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findById(40L)).thenReturn(Optional.of(job));
        when(applicationRepository.existsByJobIdAndCandidateInfoId(40L, 10L)).thenReturn(false);
        when(resumeRepository.findById(50L)).thenReturn(Optional.of(resume));
        when(applicationRepository.saveAndFlush(any(Application.class)))
                .thenThrow(new DataIntegrityViolationException("uk_applications_job_candidate"));

        assertThatThrownBy(() -> applicationService.applyJob("cand@hirify.vn", request))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("đã nộp CV");
        verifyNoInteractions(notificationService);
    }

    @Test
    @DisplayName("Chặn ứng tuyển bằng CV của người khác")
    void applyJob_ForeignResume_ThrowsUnauthorized() {
        CandidateInfo otherCandidate = CandidateInfo.builder().id(99L).build();
        resume.setCandidateInfo(otherCandidate);

        ApplyJobRequest request = new ApplyJobRequest();
        request.setJobId(40L);
        request.setResumeId(50L);

        when(userRepository.findByEmail("cand@hirify.vn")).thenReturn(Optional.of(candidate));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.of(candidateInfo));
        when(jobRepository.findById(40L)).thenReturn(Optional.of(job));
        when(applicationRepository.existsByJobIdAndCandidateInfoId(40L, 10L)).thenReturn(false);
        when(resumeRepository.findById(50L)).thenReturn(Optional.of(resume));

        assertThatThrownBy(() -> applicationService.applyJob("cand@hirify.vn", request))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessage("Bạn không có quyền sử dụng CV này!");
    }

    @Test
    @DisplayName("Chặn ứng tuyển bằng CV người khác ngay cả khi ứng viên chưa tạo hồ sơ cá nhân")
    void applyJob_NoProfileWithForeignResume_ThrowsUnauthorized() {
        User otherUser = User.builder().id(99L).email("other@hirify.vn").build();
        CandidateInfo otherCandidate = CandidateInfo.builder().id(99L).user(otherUser).build();
        resume.setCandidateInfo(otherCandidate);

        ApplyJobRequest request = new ApplyJobRequest();
        request.setJobId(40L);
        request.setResumeId(50L);

        when(userRepository.findByEmail("cand@hirify.vn")).thenReturn(Optional.of(candidate));
        when(candidateProfileRepository.findByUserId(1L)).thenReturn(Optional.empty());
        when(resumeRepository.findById(50L)).thenReturn(Optional.of(resume));

        assertThatThrownBy(() -> applicationService.applyJob("cand@hirify.vn", request))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessage("Bạn không có quyền sử dụng CV này!");
    }

    @Test
    @DisplayName("Cập nhật trạng thái đơn ứng tuyển thành công và thông báo ứng viên")
    void updateApplicationStatus_Success() {
        ApplicationStatusUpdateRequest request = new ApplicationStatusUpdateRequest();
        request.setStatus(ApplicationStatus.ACCEPTED);

        when(userRepository.findByEmail("hr@fpt.vn")).thenReturn(Optional.of(recruiter));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 20L)).thenReturn(Optional.of(membership));
        when(applicationRepository.findById(60L)).thenReturn(Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);

        ApplicationHistoryResponse response = applicationService.updateApplicationStatus("hr@fpt.vn", 20L, 60L, request);

        assertThat(response.getStatus()).isEqualTo(ApplicationStatus.ACCEPTED);
        verify(notificationService).createNotification(eq(candidate), eq("Cập nhật hồ sơ ứng tuyển"), contains("ACCEPTED"), eq(NotificationType.JOB_STATUS), eq(60L), eq("/candidate/applications"));
    }

    @Test
    @DisplayName("Lấy danh sách ứng viên theo tin tuyển dụng thành công với phân trang")
    void getApplicationsByJob_Success() {
        when(userRepository.findByEmail("hr@fpt.vn")).thenReturn(Optional.of(recruiter));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 20L)).thenReturn(Optional.of(membership));
        when(jobRepository.findById(40L)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJobId(eq(40L), any(org.springframework.data.domain.Pageable.class)))
                .thenReturn(new org.springframework.data.domain.PageImpl<>(List.of(application)));

        var page = applicationService.getApplicationsByJob("hr@fpt.vn", 20L, 40L, 0, 10);

        assertThat(page.getTotalElements()).isEqualTo(1);
        assertThat(page.getContent().get(0).getJobId()).isEqualTo(40L);
        assertThat(page.getContent().get(0).getCandidateName()).isEqualTo("Nguyễn Văn A");
    }

    @Test
    @DisplayName("Lấy danh sách ứng viên theo tin tuyển dụng chưa có hồ sơ trả về trang rỗng")
    void getApplicationsByJob_Empty_ReturnsEmptyPage() {
        when(userRepository.findByEmail("hr@fpt.vn")).thenReturn(Optional.of(recruiter));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 20L)).thenReturn(Optional.of(membership));
        when(jobRepository.findById(40L)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJobId(eq(40L), any(org.springframework.data.domain.Pageable.class)))
                .thenReturn(org.springframework.data.domain.Page.empty());

        var page = applicationService.getApplicationsByJob("hr@fpt.vn", 20L, 40L, 0, 10);

        assertThat(page.getContent()).isEmpty();
        assertThat(page.getTotalElements()).isZero();
    }

    @Test
    @DisplayName("Chặn xem danh sách ứng viên của tin thuộc công ty khác (UnauthorizedException / 403)")
    void getApplicationsByJob_OtherCompanyJob_ThrowsUnauthorized() {
        Company otherCompany = Company.builder().id(999L).name("Other Corp").status("APPROVED").build();
        Job otherJob = Job.builder().id(41L).title("Other Job").company(otherCompany).build();

        when(userRepository.findByEmail("hr@fpt.vn")).thenReturn(Optional.of(recruiter));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(2L, 20L)).thenReturn(Optional.of(membership));
        when(jobRepository.findById(41L)).thenReturn(Optional.of(otherJob));

        assertThatThrownBy(() -> applicationService.getApplicationsByJob("hr@fpt.vn", 20L, 41L, 0, 10))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessage("Tin tuyển dụng không thuộc công ty này!");
    }
}
