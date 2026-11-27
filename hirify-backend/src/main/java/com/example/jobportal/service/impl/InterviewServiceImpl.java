package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.InterviewScheduleRequest;
import com.example.jobportal.dto.response.InterviewResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.EmailService;
import com.example.jobportal.service.InterviewService;
import com.example.jobportal.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class InterviewServiceImpl implements InterviewService {

    private final InterviewRepository interviewRepository;
    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final CompanyRecruiterRepository companyRecruiterRepository;
    private final EmailService emailService;
    @Autowired(required = false)
    private NotificationService notificationService;

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("HH:mm - dd/MM/yyyy");

    private void verifyRecruiterAccess(String email, Long companyId) {
        User recruiter = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", email));
        CompanyRecruiter membership = companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(recruiter.getId(), companyId)
                .orElseThrow(() -> new UnauthorizedException("Bạn không thuộc công ty này!"));
        if (membership.getStatus() != CompanyRecruiterStatus.APPROVED) {
            throw new UnauthorizedException("Tài khoản chưa được phê duyệt quản lý công ty!");
        }

        Company company = membership.getCompany();
        if (company == null || !"APPROVED".equalsIgnoreCase(company.getStatus())) {
            throw new UnauthorizedException("Công ty đang chờ Quản trị viên (Admin) phê duyệt hoặc đã bị từ chối. Không thể quản lý lịch phỏng vấn!");
        }
    }

    @Override
    @Transactional
    public InterviewResponse scheduleInterview(String recruiterEmail, Long companyId, Long applicationId, InterviewScheduleRequest request) {
        verifyRecruiterAccess(recruiterEmail, companyId);

        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn ứng tuyển", "id", applicationId));

        if (!application.getJob().getCompany().getId().equals(companyId)) {
            throw new UnauthorizedException("Hồ sơ ứng tuyển không thuộc công ty này!");
        }

        // Tự động chuyển trạng thái đơn ứng tuyển sang INTERVIEW
        application.setStatus(ApplicationStatus.INTERVIEW);
        applicationRepository.save(application);

        Interview interview = Interview.builder()
                .application(application)
                .interviewTime(request.getInterviewTime())
                .locationOrLink(request.getLocationOrLink().trim())
                .interviewerName(request.getInterviewerName() != null ? request.getInterviewerName().trim() : null)
                .notes(request.getNotes() != null ? request.getNotes().trim() : null)
                .status(InterviewStatus.SCHEDULED)
                .build();

        Interview saved = interviewRepository.save(interview);

        // Gửi email thông báo tự động cho ứng viên
        User candidateUser = application.getCandidateInfo().getUser();
        if (notificationService != null && candidateUser != null) {
            notificationService.createNotification(candidateUser, "Mời phỏng vấn",
                    "Bạn được mời phỏng vấn cho vị trí " + application.getJob().getTitle()
                            + " vào " + saved.getInterviewTime().format(FORMATTER),
                    NotificationType.INTERVIEW, saved.getId(), "/candidate/applications");
        }
        if (candidateUser != null && candidateUser.getEmail() != null) {
            String timeFormatted = saved.getInterviewTime().format(FORMATTER);
            emailService.sendInterviewEmail(
                    candidateUser.getEmail(),
                    candidateUser.getFullName() != null ? candidateUser.getFullName() : "Bạn",
                    application.getJob().getTitle(),
                    application.getJob().getCompany().getName(),
                    timeFormatted,
                    saved.getLocationOrLink(),
                    saved.getNotes()
            );
        }

        return mapToResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public InterviewResponse getLatestInterviewByApplication(String userEmail, Long applicationId) {
        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn ứng tuyển", "id", applicationId));
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));
        boolean owner = application.getCandidateInfo().getUser().getId().equals(user.getId());
        if (!owner) {
            if (user.getRole().getName() != RoleName.ROLE_RECRUITER) {
                throw new UnauthorizedException("Bạn không có quyền xem lịch phỏng vấn này!");
            }
            verifyRecruiterAccess(userEmail, application.getJob().getCompany().getId());
        }
        return interviewRepository.findFirstByApplicationIdOrderByCreatedAtDesc(applicationId)
                .map(this::mapToResponse)
                .orElse(null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<InterviewResponse> getCompanyInterviews(String recruiterEmail, Long companyId) {
        verifyRecruiterAccess(recruiterEmail, companyId);
        return interviewRepository.findByCompanyId(companyId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<InterviewResponse> getCandidateInterviews(String candidateEmail) {
        User user = userRepository.findByEmail(candidateEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", candidateEmail));
        return interviewRepository.findByCandidateUserId(user.getId()).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional
    public InterviewResponse updateInterviewStatus(String recruiterEmail, Long companyId, Long interviewId, InterviewStatus newStatus) {
        verifyRecruiterAccess(recruiterEmail, companyId);
        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Lịch phỏng vấn", "id", interviewId));

        if (!interview.getApplication().getJob().getCompany().getId().equals(companyId)) {
            throw new UnauthorizedException("Lịch phỏng vấn không thuộc công ty của bạn!");
        }

        interview.setStatus(newStatus);
        Interview saved = interviewRepository.save(interview);

        if (notificationService != null && interview.getApplication() != null
                && interview.getApplication().getCandidateInfo() != null) {
            User candidateUser = interview.getApplication().getCandidateInfo().getUser();
            if (candidateUser != null) {
                String statusLabel = switch (newStatus) {
                    case COMPLETED -> "đã hoàn thành";
                    case CANCELLED -> "đã bị hủy";
                    default -> "được cập nhật sang " + newStatus.name();
                };
                notificationService.createNotification(
                        candidateUser,
                        "Cập nhật lịch phỏng vấn",
                        "Lịch phỏng vấn cho vị trí " + interview.getApplication().getJob().getTitle() + " " + statusLabel + ".",
                        NotificationType.INTERVIEW,
                        saved.getId(),
                        "/candidate/applications"
                );
            }
        }

        return mapToResponse(saved);
    }

    private InterviewResponse mapToResponse(Interview interview) {
        Application app = interview.getApplication();
        Job job = app.getJob();
        Company company = job.getCompany();
        User candidateUser = app.getCandidateInfo().getUser();

        return InterviewResponse.builder()
                .id(interview.getId())
                .applicationId(app.getId())
                .jobId(job.getId())
                .jobTitle(job.getTitle())
                .companyId(company.getId())
                .companyName(company.getName())
                .candidateName(candidateUser != null ? candidateUser.getFullName() : "N/A")
                .candidateEmail(candidateUser != null ? candidateUser.getEmail() : "N/A")
                .interviewTime(interview.getInterviewTime())
                .locationOrLink(interview.getLocationOrLink())
                .interviewerName(interview.getInterviewerName())
                .notes(interview.getNotes())
                .status(interview.getStatus())
                .createdAt(interview.getCreatedAt())
                .updatedAt(interview.getUpdatedAt())
                .build();
    }
}
