package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.InterviewScheduleRequest;
import com.example.jobportal.dto.response.InterviewResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.ApplicationRepository;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.InterviewRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.EmailService;
import com.example.jobportal.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class InterviewServiceImplTest {

    @Mock private InterviewRepository interviewRepository;
    @Mock private ApplicationRepository applicationRepository;
    @Mock private UserRepository userRepository;
    @Mock private CompanyRecruiterRepository companyRecruiterRepository;
    @Mock private EmailService emailService;
    @Mock private NotificationService notificationService;

    @InjectMocks
    private InterviewServiceImpl interviewService;

    private User recruiter;
    private User candidate;
    private Company company;
    private CompanyRecruiter membership;
    private Job job;
    private Application application;
    private Interview interview;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(interviewService, "notificationService", notificationService);

        Role recruiterRole = Role.builder().id(2L).name(RoleName.ROLE_RECRUITER).build();
        Role candidateRole = Role.builder().id(1L).name(RoleName.ROLE_CANDIDATE).build();

        recruiter = User.builder().id(1L).email("hr@fpt.vn").fullName("HR FPT").role(recruiterRole).build();
        candidate = User.builder().id(2L).email("cand@hirify.vn").fullName("Nguyễn Văn A").role(candidateRole).build();
        company = Company.builder().id(10L).name("FPT Software").status("APPROVED").build();
        membership = CompanyRecruiter.builder().id(100L).recruiter(recruiter).company(company).status(CompanyRecruiterStatus.APPROVED).build();
        job = Job.builder().id(20L).title("Java Backend Developer").company(company).build();
        CandidateInfo candidateInfo = CandidateInfo.builder().id(30L).user(candidate).build();
        application = Application.builder().id(40L).job(job).candidateInfo(candidateInfo).status(ApplicationStatus.PENDING).build();
        interview = Interview.builder()
                .id(50L)
                .application(application)
                .interviewTime(LocalDateTime.of(2026, 12, 10, 9, 30))
                .locationOrLink("https://meet.google.com/abc-xyz")
                .interviewerName("Trần Lead")
                .status(InterviewStatus.SCHEDULED)
                .build();
    }

    @Test
    @DisplayName("Lên lịch phỏng vấn thành công, cập nhật đơn ứng tuyển và gửi email/thông báo")
    void scheduleInterview_Success() {
        InterviewScheduleRequest request = new InterviewScheduleRequest();
        request.setInterviewTime(LocalDateTime.of(2026, 12, 10, 9, 30));
        request.setLocationOrLink("https://meet.google.com/abc-xyz");
        request.setInterviewerName("Trần Lead");
        request.setNotes("Chuẩn bị laptop");

        when(userRepository.findByEmail("hr@fpt.vn")).thenReturn(Optional.of(recruiter));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(membership));
        when(applicationRepository.findById(40L)).thenReturn(Optional.of(application));
        when(interviewRepository.save(any(Interview.class))).thenReturn(interview);

        InterviewResponse response = interviewService.scheduleInterview("hr@fpt.vn", 10L, 40L, request);

        assertThat(response.getId()).isEqualTo(50L);
        assertThat(response.getStatus()).isEqualTo(InterviewStatus.SCHEDULED);
        assertThat(application.getStatus()).isEqualTo(ApplicationStatus.INTERVIEW);
        verify(notificationService).createNotification(eq(candidate), eq("Mời phỏng vấn"), anyString(), eq(NotificationType.INTERVIEW), eq(50L), eq("/candidate/applications"));
        verify(emailService).sendInterviewEmail(eq("cand@hirify.vn"), eq("Nguyễn Văn A"), eq("Java Backend Developer"), eq("FPT Software"), anyString(), eq("https://meet.google.com/abc-xyz"), isNull());
    }

    @Test
    @DisplayName("Chặn lên lịch phỏng vấn nếu đơn ứng tuyển thuộc công ty khác")
    void scheduleInterview_WrongCompany_ThrowsUnauthorized() {
        Company otherCompany = Company.builder().id(99L).name("Other Corp").status("APPROVED").build();
        job.setCompany(otherCompany);

        when(userRepository.findByEmail("hr@fpt.vn")).thenReturn(Optional.of(recruiter));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(membership));
        when(applicationRepository.findById(40L)).thenReturn(Optional.of(application));

        InterviewScheduleRequest request = new InterviewScheduleRequest();
        request.setInterviewTime(LocalDateTime.now().plusDays(1));
        request.setLocationOrLink("Meet");

        assertThatThrownBy(() -> interviewService.scheduleInterview("hr@fpt.vn", 10L, 40L, request))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    @DisplayName("Ứng viên xem danh sách lịch phỏng vấn của mình")
    void getCandidateInterviews_Success() {
        when(userRepository.findByEmail("cand@hirify.vn")).thenReturn(Optional.of(candidate));
        when(interviewRepository.findByCandidateUserId(2L)).thenReturn(List.of(interview));

        List<InterviewResponse> list = interviewService.getCandidateInterviews("cand@hirify.vn");

        assertThat(list).hasSize(1);
        assertThat(list.get(0).getJobTitle()).isEqualTo("Java Backend Developer");
    }

    @Test
    @DisplayName("Cập nhật trạng thái phỏng vấn và gửi thông báo cho ứng viên")
    void updateInterviewStatus_Success() {
        when(userRepository.findByEmail("hr@fpt.vn")).thenReturn(Optional.of(recruiter));
        when(companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(1L, 10L)).thenReturn(Optional.of(membership));
        when(interviewRepository.findById(50L)).thenReturn(Optional.of(interview));
        when(interviewRepository.save(interview)).thenReturn(interview);

        InterviewResponse response = interviewService.updateInterviewStatus("hr@fpt.vn", 10L, 50L, InterviewStatus.COMPLETED);

        assertThat(response.getStatus()).isEqualTo(InterviewStatus.COMPLETED);
        verify(notificationService).createNotification(eq(candidate), eq("Cập nhật lịch phỏng vấn"), contains("đã hoàn thành"), eq(NotificationType.INTERVIEW), eq(50L), eq("/candidate/applications"));
    }
}
