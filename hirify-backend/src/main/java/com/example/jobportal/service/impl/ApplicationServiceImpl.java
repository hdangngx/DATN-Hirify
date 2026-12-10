package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.ApplicationStatusUpdateRequest;
import com.example.jobportal.dto.request.ApplyJobRequest;
import com.example.jobportal.dto.response.ApplicationHistoryResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.ApplicationService;
import com.example.jobportal.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class ApplicationServiceImpl implements ApplicationService {

    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final CompanyRecruiterRepository companyRecruiterRepository;
    private final JobRepository jobRepository;
    private final ResumeRepository resumeRepository;
    private final ApplicationRepository applicationRepository;
    @Autowired(required = false)
    private NotificationService notificationService;

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", email));
    }

    private void requireCompanyMembership(String recruiterEmail, Long companyId) {
        User recruiter = getUserByEmail(recruiterEmail);
        CompanyRecruiter membership = companyRecruiterRepository
                .findByRecruiter_IdAndCompany_Id(recruiter.getId(), companyId)
                .orElseThrow(() -> new UnauthorizedException("Bạn không thuộc công ty này!"));

        if (membership.getStatus() != CompanyRecruiterStatus.APPROVED) {
            throw new UnauthorizedException("Bạn chưa được cấp quyền quản lý công ty này!");
        }

        Company company = membership.getCompany();
        if (company == null || !"APPROVED".equalsIgnoreCase(company.getStatus())) {
            throw new UnauthorizedException("Công ty đang chờ Quản trị viên (Admin) phê duyệt hoặc đã bị từ chối. Không thể xem hoặc quản lý hồ sơ ứng viên!");
        }
    }

    private Job requireCompanyJob(Long companyId, Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        if (job.getCompany() == null || !job.getCompany().getId().equals(companyId)) {
            throw new UnauthorizedException("Tin tuyển dụng không thuộc công ty này!");
        }
        return job;
    }

    @Override
    @Transactional
    public ApplicationHistoryResponse applyJob(String candidateEmail, ApplyJobRequest request) {
        User user = getUserByEmail(candidateEmail);
        CandidateInfo candidateInfo = candidateProfileRepository.findByUserId(user.getId())
                .orElse(null);

        if (candidateInfo == null) {
            if (request.getResumeId() != null) {
                Resume requestedResume = resumeRepository.findById(request.getResumeId()).orElse(null);
                if (requestedResume != null
                        && (requestedResume.getCandidateInfo() == null
                        || requestedResume.getCandidateInfo().getUser() == null
                        || !requestedResume.getCandidateInfo().getUser().getId().equals(user.getId()))) {
                    throw new UnauthorizedException("Bạn không có quyền sử dụng CV này!");
                }
            }
            throw new BadRequestException("Bạn cần cập nhật hồ sơ ứng viên trước khi nộp CV!");
        }

        Job job = jobRepository.findById(request.getJobId())
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", request.getJobId()));

        if (job.getStatus() != JobStatus.PUBLISHED) {
            throw new BadRequestException("Tin tuyển dụng này đã đóng hoặc chưa được xuất bản!");
        }

        if (applicationRepository.existsByJobIdAndCandidateInfoId(job.getId(), candidateInfo.getId())) {
            throw new BadRequestException("Bạn đã nộp CV cho vị trí tuyển dụng này rồi!");
        }

        Resume resume = resumeRepository.findById(request.getResumeId())
                .orElseThrow(() -> new ResourceNotFoundException("Resume", "id", request.getResumeId()));

        if (resume.getCandidateInfo() == null || !resume.getCandidateInfo().getId().equals(candidateInfo.getId())) {
            throw new UnauthorizedException("Bạn không có quyền sử dụng CV này!");
        }

        Application application = Application.builder()
                .job(job)
                .candidateInfo(candidateInfo)
                .resumeUrl(resume.getFileUrl())
                .coverLetter(request.getCoverLetter())
                .status(ApplicationStatus.PENDING)
                .build();

        Application saved;
        try {
            saved = applicationRepository.saveAndFlush(application);
        } catch (DataIntegrityViolationException ex) {
            throw new BadRequestException("Bạn đã nộp CV cho vị trí tuyển dụng này rồi!");
        }
        if (notificationService != null) {
            // 1. Thông báo cho HR của công ty
            if (job.getCompany() != null) {
                companyRecruiterRepository.findByCompany_IdAndStatus(job.getCompany().getId(), CompanyRecruiterStatus.APPROVED)
                        .stream()
                        .map(CompanyRecruiter::getRecruiter)
                        .distinct()
                        .forEach(recruiter -> notificationService.createNotification(recruiter,
                                "Có ứng viên mới", user.getFullName() + " đã nộp hồ sơ cho vị trí " + job.getTitle(),
                                NotificationType.APPLICATION, saved.getId(), "/recruiter/applications"));
            }
            // 2. Thông báo xác nhận cho chính Ứng viên vừa nộp đơn
            notificationService.createNotification(
                    user,
                    "Ứng tuyển thành công",
                    "Bạn đã nộp hồ sơ thành công cho vị trí " + job.getTitle() + " tại " + (job.getCompany() != null ? job.getCompany().getName() : "công ty") + ".",
                    NotificationType.APPLICATION,
                    saved.getId(),
                    "/candidate/applications"
            );
        }
        return mapToResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ApplicationHistoryResponse> getMyApplications(String candidateEmail, int page, int size) {
        User user = getUserByEmail(candidateEmail);
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by("createdAt").descending());
        return candidateProfileRepository.findByUserId(user.getId())
                .map(candidateInfo -> applicationRepository.findByCandidateInfoId(candidateInfo.getId(), pageable)
                        .map(this::mapToResponse))
                .orElseGet(() -> Page.empty(pageable));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ApplicationHistoryResponse> getApplicationsByCompany(String recruiterEmail, Long companyId, int page, int size) {
        requireCompanyMembership(recruiterEmail, companyId);

        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by("createdAt").descending());
        return applicationRepository.findByJob_Company_Id(companyId, pageable)
                .map(this::mapToResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ApplicationHistoryResponse> getApplicationsByJob(String recruiterEmail, Long companyId, Long jobId, int page, int size) {
        requireCompanyMembership(recruiterEmail, companyId);
        requireCompanyJob(companyId, jobId);

        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by("createdAt").descending());
        return applicationRepository.findByJobId(jobId, pageable)
                .map(this::mapToResponse);
    }

    @Override
    @Transactional
    public ApplicationHistoryResponse updateApplicationStatus(
            String recruiterEmail,
            Long companyId,
            Long applicationId,
            ApplicationStatusUpdateRequest request
    ) {
        requireCompanyMembership(recruiterEmail, companyId);

        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", "id", applicationId));

        Job job = application.getJob();
        if (job == null || job.getCompany() == null || !job.getCompany().getId().equals(companyId)) {
            throw new UnauthorizedException("Hồ sơ ứng tuyển không thuộc công ty này!");
        }

        application.setStatus(request.getStatus());
        Application saved = applicationRepository.save(application);
        if (notificationService != null && application.getCandidateInfo() != null
                && application.getCandidateInfo().getUser() != null) {
            notificationService.createNotification(application.getCandidateInfo().getUser(),
                    "Cập nhật hồ sơ ứng tuyển", "Hồ sơ của bạn cho vị trí " + job.getTitle()
                            + " đã chuyển sang trạng thái " + request.getStatus(),
                    NotificationType.JOB_STATUS, application.getId(), "/candidate/applications");
        }
        return mapToResponse(saved);
    }

    private ApplicationHistoryResponse mapToResponse(Application application) {
        CandidateInfo candidate = application.getCandidateInfo();
        User candidateUser = candidate != null ? candidate.getUser() : null;

        return ApplicationHistoryResponse.builder()
                .id(application.getId())
                .jobId(application.getJob().getId())
                .jobTitle(application.getJob().getTitle())
                .companyName(
                        application.getJob().getCompany() != null
                                ? application.getJob().getCompany().getName()
                                : null
                )
                .candidateName(candidateUser != null ? candidateUser.getFullName() : null)
                .candidateEmail(candidateUser != null ? candidateUser.getEmail() : null)
                .candidateExperienceYears(candidate != null ? candidate.getExperienceYears() : null)
                .candidateLocation(candidate != null ? candidate.getLocation() : null)
                .resumeUrl(application.getResumeUrl())
                .coverLetter(application.getCoverLetter())
                .status(application.getStatus())
                .appliedAt(application.getCreatedAt())
                .updatedAt(application.getUpdatedAt())
                .build();
    }
}