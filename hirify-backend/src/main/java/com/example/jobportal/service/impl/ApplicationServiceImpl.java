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
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final JobRepository jobRepository;
    private final ResumeRepository resumeRepository;
    private final ApplicationRepository applicationRepository;

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", email));
    }

    @Override
    @Transactional
    public ApplicationHistoryResponse applyJob(String candidateEmail, ApplyJobRequest request) {
        User user = getUserByEmail(candidateEmail);
        CandidateInfo candidateInfo = candidateProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new BadRequestException("Bạn cần cập nhật hồ sơ ứng viên trước khi nộp CV!"));

        Job job = jobRepository.findById(request.getJobId())
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", request.getJobId()));

        if (job.getStatus() != JobStatus.PUBLISHED) {
            throw new BadRequestException("Tin tuyển dụng này đã đóng hoặc chưa được xuất bản!");
        }

        // Validation chống nộp trùng
        if (applicationRepository.existsByJobIdAndCandidateInfoId(job.getId(), candidateInfo.getId())) {
            throw new BadRequestException("Bạn đã nộp CV cho vị trí tuyển dụng này rồi!");
        }

        Resume resume = resumeRepository.findById(request.getResumeId())
                .orElseThrow(() -> new ResourceNotFoundException("Resume", "id", request.getResumeId()));

        if (!resume.getCandidateInfo().getId().equals(candidateInfo.getId())) {
            throw new UnauthorizedException("Bạn chỉ có thể sử dụng CV của chính mình!");
        }

        Application application = Application.builder()
                .job(job)
                .candidateInfo(candidateInfo)
                .resumeUrl(resume.getFileUrl())
                .coverLetter(request.getCoverLetter())
                .status(ApplicationStatus.PENDING)
                .build();

        Application savedApp = applicationRepository.save(application);
        return mapToResponse(savedApp);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ApplicationHistoryResponse> getMyApplications(String candidateEmail, int page, int size) {
        User user = getUserByEmail(candidateEmail);
        CandidateInfo candidateInfo = candidateProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Hồ sơ ứng viên", "userId", user.getId()));

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Application> applications = applicationRepository.findByCandidateInfoId(candidateInfo.getId(), pageable);

        return applications.map(this::mapToResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ApplicationHistoryResponse> getApplicationsByJob(String recruiterEmail, Long jobId, int page, int size) {
        User user = getUserByEmail(recruiterEmail);
        RecruiterInfo recruiterInfo = recruiterProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Hồ sơ nhà tuyển dụng", "userId", user.getId()));

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        if (!job.getCompany().getId().equals(recruiterInfo.getCompany().getId())) {
            throw new UnauthorizedException("Bạn không có quyền xem danh sách ứng viên của công ty khác!");
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Application> applications = applicationRepository.findByJobId(jobId, pageable);

        return applications.map(this::mapToResponse);
    }

    @Override
    @Transactional
    public ApplicationHistoryResponse updateApplicationStatus(String recruiterEmail, Long applicationId, ApplicationStatusUpdateRequest request) {
        User user = getUserByEmail(recruiterEmail);
        RecruiterInfo recruiterInfo = recruiterProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Hồ sơ nhà tuyển dụng", "userId", user.getId()));

        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", "id", applicationId));

        if (!application.getJob().getCompany().getId().equals(recruiterInfo.getCompany().getId())) {
            throw new UnauthorizedException("Bạn không có quyền xử lý hồ sơ này!");
        }

        application.setStatus(request.getStatus());
        Application updatedApp = applicationRepository.save(application);

        return mapToResponse(updatedApp);
    }

    private ApplicationHistoryResponse mapToResponse(Application app) {
        CandidateInfo candidate = app.getCandidateInfo();
        User candidateUser = candidate != null ? candidate.getUser() : null;

        return ApplicationHistoryResponse.builder()
                .id(app.getId())
                .jobId(app.getJob().getId())
                .jobTitle(app.getJob().getTitle())
                .companyName(app.getJob().getCompany() != null ? app.getJob().getCompany().getName() : null)
                .candidateName(candidateUser != null ? candidateUser.getFullName() : null)
                .candidateEmail(candidateUser != null ? candidateUser.getEmail() : null)
                .resumeUrl(app.getResumeUrl())
                .coverLetter(app.getCoverLetter())
                .status(app.getStatus())
                .appliedAt(app.getCreatedAt())
                .updatedAt(app.getUpdatedAt())
                .build();
    }
}