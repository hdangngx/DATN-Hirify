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
    private final CompanyRecruiterRepository companyRecruiterRepository;
    private final JobRepository jobRepository;
    private final ResumeRepository resumeRepository;
    private final ApplicationRepository applicationRepository;

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Người dùng",
                                "email",
                                email
                        )
                );
    }

    private void requireCompanyMembership(
            String recruiterEmail,
            Long companyId
    ) {
        User recruiter = getUserByEmail(recruiterEmail);

        CompanyRecruiter membership =
                companyRecruiterRepository
                        .findByRecruiter_IdAndCompany_Id(
                                recruiter.getId(),
                                companyId
                        )
                        .orElseThrow(() ->
                                new UnauthorizedException(
                                        "Bạn không thuộc công ty này!"
                                )
                        );

        if (membership.getStatus()
                != CompanyRecruiterStatus.APPROVED) {
            throw new UnauthorizedException(
                    "Bạn chưa được cấp quyền quản lý công ty này!"
            );
        }
    }

    private Job requireCompanyJob(
            Long companyId,
            Long jobId
    ) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Job",
                                "id",
                                jobId
                        )
                );

        if (job.getCompany() == null
                || !job.getCompany()
                        .getId()
                        .equals(companyId)) {
            throw new UnauthorizedException(
                    "Tin tuyển dụng không thuộc công ty này!"
            );
        }

        return job;
    }

    @Override
    @Transactional
    public ApplicationHistoryResponse applyJob(
            String candidateEmail,
            ApplyJobRequest request
    ) {
        User user = getUserByEmail(candidateEmail);

        CandidateInfo candidateInfo =
                candidateProfileRepository
                        .findByUserId(user.getId())
                        .orElseThrow(() ->
                                new BadRequestException(
                                        "Bạn cần cập nhật hồ sơ ứng viên trước khi nộp CV!"
                                )
                        );

        Job job = jobRepository
                .findById(request.getJobId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Job",
                                "id",
                                request.getJobId()
                        )
                );

        if (job.getStatus()
                != JobStatus.PUBLISHED) {
            throw new BadRequestException(
                    "Tin tuyển dụng này đã đóng hoặc chưa được xuất bản!"
            );
        }

        if (applicationRepository
                .existsByJobIdAndCandidateInfoId(
                        job.getId(),
                        candidateInfo.getId()
                )) {
            throw new BadRequestException(
                    "Bạn đã nộp CV cho vị trí tuyển dụng này rồi!"
            );
        }

        Resume resume = resumeRepository
                .findById(request.getResumeId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Resume",
                                "id",
                                request.getResumeId()
                        )
                );

        if (!resume.getCandidateInfo()
                .getId()
                .equals(candidateInfo.getId())) {
            throw new UnauthorizedException(
                    "Bạn chỉ có thể sử dụng CV của chính mình!"
            );
        }

        Application application =
                Application.builder()
                        .job(job)
                        .candidateInfo(candidateInfo)
                        .resumeUrl(resume.getFileUrl())
                        .coverLetter(
                                request.getCoverLetter()
                        )
                        .status(
                                ApplicationStatus.PENDING
                        )
                        .build();

        return mapToResponse(
                applicationRepository.save(application)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ApplicationHistoryResponse> getMyApplications(
            String candidateEmail,
            int page,
            int size
    ) {
        User user = getUserByEmail(candidateEmail);

        CandidateInfo candidateInfo =
                candidateProfileRepository
                        .findByUserId(user.getId())
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Hồ sơ ứng viên",
                                        "userId",
                                        user.getId()
                                )
                        );

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("createdAt").descending()
        );

        return applicationRepository
                .findByCandidateInfoId(
                        candidateInfo.getId(),
                        pageable
                )
                .map(this::mapToResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ApplicationHistoryResponse> getApplicationsByCompany(
            String recruiterEmail,
            Long companyId,
            int page,
            int size
    ) {
        requireCompanyMembership(
                recruiterEmail,
                companyId
        );

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.max(size, 1),
                Sort.by("createdAt").descending()
        );

        return applicationRepository
                .findByJob_Company_Id(
                        companyId,
                        pageable
                )
                .map(this::mapToResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ApplicationHistoryResponse> getApplicationsByJob(
            String recruiterEmail,
            Long companyId,
            Long jobId,
            int page,
            int size
    ) {
        requireCompanyMembership(
                recruiterEmail,
                companyId
        );

        requireCompanyJob(
                companyId,
                jobId
        );

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("createdAt").descending()
        );

        return applicationRepository
                .findByJobId(
                        jobId,
                        pageable
                )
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
        requireCompanyMembership(
                recruiterEmail,
                companyId
        );

        Application application =
                applicationRepository
                        .findById(applicationId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Application",
                                        "id",
                                        applicationId
                                )
                        );

        Job job = application.getJob();

        if (job == null
                || job.getCompany() == null
                || !job.getCompany()
                        .getId()
                        .equals(companyId)) {
            throw new UnauthorizedException(
                    "Hồ sơ ứng tuyển không thuộc công ty này!"
            );
        }

        application.setStatus(
                request.getStatus()
        );

        return mapToResponse(
                applicationRepository.save(application)
        );
    }

    private ApplicationHistoryResponse mapToResponse(
            Application application
    ) {
        CandidateInfo candidate =
                application.getCandidateInfo();

        User candidateUser =
                candidate != null
                        ? candidate.getUser()
                        : null;

        return ApplicationHistoryResponse.builder()
                .id(application.getId())
                .jobId(
                        application.getJob().getId()
                )
                .jobTitle(
                        application.getJob().getTitle()
                )
                .companyName(
                        application.getJob().getCompany() != null
                                ? application.getJob()
                                        .getCompany()
                                        .getName()
                                : null
                )
                .candidateName(
                        candidateUser != null
                                ? candidateUser.getFullName()
                                : null
                )
                .candidateEmail(
                        candidateUser != null
                                ? candidateUser.getEmail()
                                : null
                )
                .candidateExperienceYears(
                        candidate != null
                                ? candidate.getExperienceYears()
                                : null
                )
                .candidateLocation(
                        candidate != null
                                ? candidate.getLocation()
                                : null
                )
                .resumeUrl(application.getResumeUrl())
                .coverLetter(
                        application.getCoverLetter()
                )
                .status(application.getStatus())
                .appliedAt(
                        application.getCreatedAt()
                )
                .updatedAt(
                        application.getUpdatedAt()
                )
                .build();
    }
}