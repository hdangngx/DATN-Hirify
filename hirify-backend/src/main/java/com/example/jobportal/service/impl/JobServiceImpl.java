package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.dto.request.JobFilterParams;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ConflictException;
import com.example.jobportal.exception.JobRejectedException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.ApplicationRepository;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.InterviewRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.SavedJobRepository;
import com.example.jobportal.repository.SkillRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.JobModerationGateway;
import com.example.jobportal.service.JobService;
import com.example.jobportal.service.NotificationService;
import com.example.jobportal.service.SecurityTransformerScannerService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class JobServiceImpl implements JobService {

    private static final BigDecimal DEFAULT_MIN_SALARY = BigDecimal.ZERO;
    private static final BigDecimal DEFAULT_MAX_SALARY = new BigDecimal("999999999999999");

    private final UserRepository userRepository;
    private final CompanyRecruiterRepository companyRecruiterRepository;
    private final JobRepository jobRepository;
    private final SkillRepository skillRepository;
    private final SecurityTransformerScannerService securityScannerService;

    // Cổng kết nối mở rộng tới Service ML nội bộ (hirify-ml) - Tự động autowire nếu có
    @Autowired(required = false)
    private JobModerationGateway jobModerationGateway;

    @Autowired(required = false)
    private com.example.jobportal.service.HybridModerationQueue hybridQueue;

    // Hybrid runs via a durable queue; never route its scores into legacy auto-rejection.
    @Value("${app.ai.hybrid-moderation.enabled:false}")
    private boolean hybridModerationEnabled;

    @Autowired(required = false)
    private NotificationService notificationService;

    @Autowired(required = false)
    private ApplicationRepository applicationRepository;

    @Autowired(required = false)
    private InterviewRepository interviewRepository;

    @Autowired(required = false)
    private SavedJobRepository savedJobRepository;

    private void notifyAdmins(String title, String content, NotificationType type, Long referenceId, String referenceUrl) {
        if (notificationService == null) return;
        List<User> admins = userRepository.findByRole_NameAndIsActiveTrue(RoleName.ROLE_ADMIN);
        if (admins != null) {
            for (User admin : admins) {
                notificationService.createNotification(admin, title, content, type, referenceId, referenceUrl);
            }
        }
    }

    private void notifyRecruiter(User recruiter, String title, String content, NotificationType type, Long referenceId, String referenceUrl) {
        if (notificationService == null || recruiter == null) return;
        notificationService.createNotification(recruiter, title, content, type, referenceId, referenceUrl);
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", email));
    }

    private CompanyRecruiter requireCompanyMembership(String recruiterEmail, Long companyId) {
        User recruiter = getUserByEmail(recruiterEmail);
        CompanyRecruiter membership = companyRecruiterRepository
                .findByRecruiter_IdAndCompany_Id(recruiter.getId(), companyId)
                .orElseThrow(() -> new UnauthorizedException("Bạn không thuộc công ty này!"));

        if (membership.getStatus() != CompanyRecruiterStatus.APPROVED) {
            throw new UnauthorizedException("Bạn chưa được cấp quyền quản lý công ty này!");
        }

        Company company = membership.getCompany();
        if (company == null || !"APPROVED".equalsIgnoreCase(company.getStatus())) {
            throw new UnauthorizedException("Công ty đang chờ Quản trị viên (Admin) phê duyệt hoặc đã bị từ chối. Không thể thực hiện thao tác quản lý tin tuyển dụng!");
        }

        return membership;
    }

    private Job requireCompanyJob(Long companyId, Long jobId, Optional<Job> result) {
        Job job = result
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        if (job.getCompany() == null || !job.getCompany().getId().equals(companyId)) {
            throw new UnauthorizedException("Tin tuyển dụng không thuộc công ty này!");
        }

        return job;
    }

    @Override
    @Transactional(noRollbackFor = JobRejectedException.class)
    public JobResponse createJob(String recruiterEmail, Long companyId, JobCreateRequest request) {
        validateSalaryRange(request.getMinSalary(), request.getMaxSalary());
        CompanyRecruiter membership = requireCompanyMembership(recruiterEmail, companyId);
        Company company = membership.getCompany();

        Set<Skill> skills = resolveSkills(request.getSkillIds());

        var scanResult = assess(request);

        boolean rejected = scanResult.riskLevel() == SecurityRiskLevel.MALICIOUS;
        Job job = Job.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .requirements(request.getRequirements())
                .benefits(request.getBenefits())
                .level(request.getLevel())
                .location(request.getLocation())
                .category(request.getCategory())
                .jobType(request.getJobType() != null ? request.getJobType() : JobType.FULL_TIME)
                .minSalary(request.getMinSalary())
                .maxSalary(request.getMaxSalary())
                .deadline(request.getDeadline())
                .status(rejected ? JobStatus.REJECTED : JobStatus.PENDING_APPROVAL)
                .company(company)
                .skills(skills)
                .build();

        Job savedJob = jobRepository.save(job);
        if (rejected) {
            throw new JobRejectedException("Tạo bài đăng thất bại: Bài đăng bị hệ thống từ chối tự động do vi phạm tiêu chuẩn an toàn ("
                    + scanResult.details() + ")");
        }

        if (hybridQueue != null) hybridQueue.enqueue(savedJob);

        // 1. Thông báo cho Quản trị viên (Admin) duyệt tin tuyển dụng mới
        notifyAdmins(
                "Tin tuyển dụng mới cần duyệt",
                "Công ty " + company.getName() + " vừa tạo tin tuyển dụng: " + savedJob.getTitle() + ". Vui lòng phê duyệt.",
                NotificationType.JOB_STATUS,
                savedJob.getId(),
                "/admin/jobs"
        );

        // 2. Thông báo xác nhận cho Recruiter vừa tạo tin
        notifyRecruiter(
                membership.getRecruiter(),
                "Đăng tin tuyển dụng thành công",
                "Tin tuyển dụng '" + savedJob.getTitle() + "' đã được gửi và đang chờ Admin phê duyệt.",
                NotificationType.JOB_STATUS,
                savedJob.getId(),
                "/recruiter/jobs"
        );

        return mapToJobResponse(savedJob);
    }

    @Override
    @Transactional(noRollbackFor = JobRejectedException.class)
    public JobResponse updateJob(String recruiterEmail, Long companyId, Long jobId, JobCreateRequest request) {
        validateSalaryRange(request.getMinSalary(), request.getMaxSalary());
        requireCompanyMembership(recruiterEmail, companyId);
        Job job = requireCompanyJob(companyId, jobId, jobRepository.findForUpdate(jobId));

        var scanResult = assess(request);

        if (scanResult.riskLevel() == SecurityRiskLevel.MALICIOUS) {
            // Chuyển bài đăng gốc sang REJECTED và lưu lại
            job.setStatus(JobStatus.REJECTED);
            jobRepository.save(job);

            throw new JobRejectedException("Cập nhật bài đăng thất bại: Bài đăng bị tự động từ chối do chứa nội dung độc hại ("
                    + scanResult.details() + ")");
        }

        job.setTitle(request.getTitle());
        job.setDescription(request.getDescription());
        job.setRequirements(request.getRequirements());
        job.setBenefits(request.getBenefits());
        job.setLevel(request.getLevel());
        job.setLocation(request.getLocation());
        job.setCategory(request.getCategory());
        job.setJobType(request.getJobType() != null ? request.getJobType() : JobType.FULL_TIME);
        job.setMinSalary(request.getMinSalary());
        job.setMaxSalary(request.getMaxSalary());
        job.setDeadline(request.getDeadline());

        if (request.getSkillIds() != null) {
            job.setSkills(resolveSkills(request.getSkillIds()));
        }

        // Đưa về PENDING_APPROVAL khi chỉnh sửa để chờ Admin kiểm duyệt lại
        job.setStatus(JobStatus.PENDING_APPROVAL);

        Job updatedJob = jobRepository.save(job);

        if (hybridQueue != null) hybridQueue.enqueue(updatedJob);

        // 1. Thông báo cho Admin duyệt lại tin đã chỉnh sửa
        notifyAdmins(
                "Tin tuyển dụng đã cập nhật",
                "Công ty " + job.getCompany().getName() + " vừa cập nhật tin: " + job.getTitle() + ". Vui lòng phê duyệt lại.",
                NotificationType.JOB_STATUS,
                updatedJob.getId(),
                "/admin/jobs"
        );

        // 2. Thông báo cho Recruiter
        notifyRecruiter(
                userRepository.findByEmail(recruiterEmail).orElse(null),
                "Cập nhật tin tuyển dụng",
                "Tin tuyển dụng '" + job.getTitle() + "' đã được cập nhật thành công và đang chờ Admin duyệt lại.",
                NotificationType.JOB_STATUS,
                updatedJob.getId(),
                "/recruiter/jobs"
        );

        return mapToJobResponse(updatedJob);
    }

    @Override
    @Transactional
    public JobResponse closeJob(String recruiterEmail, Long companyId, Long jobId) {
        return changeJobStatus(recruiterEmail, companyId, jobId, JobStatus.CLOSED);
    }

    @Override
    @Transactional
    public JobResponse publishJob(String recruiterEmail, Long companyId, Long jobId) {
        return changeJobStatus(recruiterEmail, companyId, jobId, JobStatus.PENDING_APPROVAL);
    }

    private JobResponse changeJobStatus(String recruiterEmail, Long companyId, Long jobId, JobStatus status) {
        requireCompanyMembership(recruiterEmail, companyId);
        Job job = requireCompanyJob(companyId, jobId, jobRepository.findForUpdate(jobId));

        boolean valid = switch (status) {
            case CLOSED -> job.getStatus() == JobStatus.PUBLISHED || job.getStatus() == JobStatus.DRAFT
                    || job.getStatus() == JobStatus.PENDING_APPROVAL;
            case PENDING_APPROVAL -> job.getStatus() == JobStatus.CLOSED;
            default -> false;
        };
        if (!valid) {
            throw new BadRequestException("Không thể chuyển trạng thái từ " + job.getStatus() + " sang " + status);
        }
        job.setStatus(status);
        Job updatedJob = jobRepository.save(job);

        if (status == JobStatus.PENDING_APPROVAL) {
            if (hybridQueue != null) hybridQueue.enqueue(updatedJob);
            // Recruiter mở lại tin -> Báo cho Admin duyệt
            notifyAdmins(
                    "Tin tuyển dụng yêu cầu mở lại",
                    "Công ty " + job.getCompany().getName() + " yêu cầu mở lại tin: " + job.getTitle() + ". Vui lòng phê duyệt.",
                    NotificationType.JOB_STATUS,
                    updatedJob.getId(),
                    "/admin/jobs"
            );
        } else if (status == JobStatus.CLOSED) {
            // Thông báo cho Recruiter xác nhận tin đã đóng
            notifyRecruiter(
                    userRepository.findByEmail(recruiterEmail).orElse(null),
                    "Đã đóng tin tuyển dụng",
                    "Tin tuyển dụng '" + job.getTitle() + "' đã được đóng thành công.",
                    NotificationType.JOB_STATUS,
                    updatedJob.getId(),
                    "/recruiter/jobs"
            );
        }

        return mapToJobResponse(updatedJob);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobResponse> getCompanyJobs(String recruiterEmail, Long companyId, int page, int size) {
        requireCompanyMembership(recruiterEmail, companyId);
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return jobRepository.findByCompanyId(companyId, pageable).map(this::mapToJobResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobResponse> getPublishedJobsByCompany(Long companyId, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = size <= 0 ? 10 : size;
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by("createdAt").descending());
        return jobRepository.findByCompanyIdAndStatus(companyId, JobStatus.PUBLISHED, pageable)
                .map(this::mapToJobResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobResponse> filterJobs(JobFilterParams params) {
        String keyword = normalizeText(params.getKeyword());
        String location = normalizeText(params.getLocation());

        boolean filterMinSalary = params.getMinSalary() != null;
        boolean filterMaxSalary = params.getMaxSalary() != null;
        BigDecimal minSalary = filterMinSalary ? params.getMinSalary() : DEFAULT_MIN_SALARY;
        BigDecimal maxSalary = filterMaxSalary ? params.getMaxSalary() : DEFAULT_MAX_SALARY;

        boolean filterJobTypes = params.getJobTypes() != null && !params.getJobTypes().isEmpty();
        Set<JobType> jobTypes = filterJobTypes ? EnumSet.copyOf(params.getJobTypes()) : EnumSet.allOf(JobType.class);

        // Quy ước: Khi bộ lọc bật và có chọn FULL_TIME, bao gồm cả các công việc legacy có jobType = NULL
        boolean includeNullAsFullTime = filterJobTypes && jobTypes.contains(JobType.FULL_TIME);

        int page = params.getPage() == null || params.getPage() < 0 ? 0 : params.getPage();
        int size = params.getSize() == null || params.getSize() <= 0 ? 10 : params.getSize();

        String sortBy = normalizeSortBy(params.getSortBy());
        Sort.Direction direction = "asc".equalsIgnoreCase(params.getSortDir()) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Sort.Order order = new Sort.Order(direction, sortBy).nullsLast();

        Pageable pageable = PageRequest.of(page, size, Sort.by(order));

        Page<Job> jobs = jobRepository.filterJobs(
                keyword,
                location,
                params.getCategory(),
                jobTypes,
                filterJobTypes,
                includeNullAsFullTime,
                minSalary,
                maxSalary,
                filterMinSalary,
                filterMaxSalary,
                JobStatus.PUBLISHED,
                pageable
        );

        return jobs.map(this::mapToJobResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public JobResponse getJobById(Long id) {
        Job job = jobRepository.findByIdAndStatus(id, JobStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", id));
        return mapToJobResponse(job);
    }

    @Override
    @Transactional(readOnly = true)
    public JobResponse getCompanyJob(String email, Long companyId, Long jobId) {
        requireCompanyMembership(email, companyId);
        return mapToJobResponse(requireCompanyJob(companyId, jobId, jobRepository.findById(jobId)));
    }

    private SecurityTransformerScannerService.SecurityResult assess(JobCreateRequest request) {
        String fullJobContent = (request.getTitle() != null ? request.getTitle() : "") + "\n"
                + (request.getDescription() != null ? request.getDescription() : "") + "\n"
                + (request.getRequirements() != null ? request.getRequirements() : "") + "\n"
                + (request.getBenefits() != null ? request.getBenefits() : "");

        SecurityTransformerScannerService.SecurityResult scanResult =
                hybridModerationEnabled ? securityScannerService.scanJobForHybrid(fullJobContent)
                    : securityScannerService.scanContent(fullJobContent, null);

        // 2. KẾT NỐI MỞ RỘNG VỚI MODULE ML NỘI BỘ (Mục 6.1)
        if (!hybridModerationEnabled && jobModerationGateway != null) {
            JobModerationGateway.ModerationDecision mlDecision = jobModerationGateway.checkJob(fullJobContent);
            if (mlDecision.available() && "SCAM".equalsIgnoreCase(mlDecision.label())
                    && mlDecision.confidence() != null && mlDecision.confidence() >= 0.80) {
                scanResult = new SecurityTransformerScannerService.SecurityResult(
                        SecurityRiskLevel.MALICIOUS,
                        mlDecision.confidence(),
                        "Phát hiện tin tuyển dụng lừa đảo từ mô hình ML (" + mlDecision.modelVersion() + ")"
                );
            } else if (mlDecision.available() && "SUSPICIOUS".equalsIgnoreCase(mlDecision.label())) {
                if (scanResult.riskLevel() == SecurityRiskLevel.SAFE) {
                    scanResult = new SecurityTransformerScannerService.SecurityResult(
                            SecurityRiskLevel.SUSPICIOUS,
                            mlDecision.confidence() != null ? mlDecision.confidence() : 0.60,
                            "Nội dung bị gắn cờ nghi vấn bởi mô hình ML (" + mlDecision.modelVersion() + "). Chờ Admin duyệt."
                    );
                }
            }
            // Nếu ML báo HTTP 503 hoặc chưa khởi động -> Giữ nguyên scanResult của Heuristics Scanner an toàn
        }

        return scanResult;
    }

    private Set<Skill> resolveSkills(Set<Long> skillIds) {
        if (skillIds == null || skillIds.isEmpty()) {
            return new HashSet<>();
        }
        return new HashSet<>(skillRepository.findAllById(skillIds));
    }

    private String normalizeText(String value) {
        return value == null ? "" : value.trim();
    }

    private String normalizeSortBy(String sortBy) {
        if (sortBy == null || sortBy.isBlank()) {
            return "createdAt";
        }

        return switch (sortBy) {
            case "createdAt", "updatedAt", "title", "minSalary", "maxSalary", "deadline" -> sortBy;
            default -> "createdAt";
        };
    }

    private CompanyDTO mapToCompanyDTO(Company company) {
        if (company == null) {
            return null;
        }

        return CompanyDTO.builder()
                .id(company.getId())
                .name(company.getName())
                .logoUrl(company.getLogoUrl())
                .website(company.getWebsite())
                .address(company.getAddress())
                .description(company.getDescription())
                .companySize(company.getCompanySize())
                .build();
    }

    private void validateSalaryRange(BigDecimal minSalary, BigDecimal maxSalary) {
        if (minSalary != null && minSalary.compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("Lương tối thiểu không được là số âm!");
        }
        if (maxSalary != null && maxSalary.compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("Lương tối đa không được là số âm!");
        }
        if (minSalary != null && maxSalary != null && minSalary.compareTo(maxSalary) > 0) {
            throw new BadRequestException("Lương tối thiểu luôn luôn phải nhỏ hơn hoặc bằng lương tối đa!");
        }
    }

    private JobResponse mapToJobResponse(Job job) {
        Set<SkillResponse> skills = job.getSkills() == null
                ? new HashSet<>()
                : job.getSkills().stream()
                .map(skill -> SkillResponse.builder()
                        .id(skill.getId())
                        .name(skill.getName())
                        .category(skill.getCategory())
                        .build())
                .collect(Collectors.toSet());

        return JobResponse.builder()
                .id(job.getId())
                .title(job.getTitle())
                .description(job.getDescription())
                .requirements(job.getRequirements())
                .benefits(job.getBenefits())
                .level(job.getLevel())
                .location(job.getLocation())
                .category(job.getCategory())
                .jobType(job.getJobType())
                .minSalary(job.getMinSalary())
                .maxSalary(job.getMaxSalary())
                .status(job.getStatus())
                .deadline(job.getDeadline())
                .company(mapToCompanyDTO(job.getCompany()))
                .skills(skills)
                .createdAt(job.getCreatedAt())
                .updatedAt(job.getUpdatedAt())
                .build();
    }

    @Override
    @Transactional
    public void deleteJob(String recruiterEmail, Long companyId, Long jobId) {
        requireCompanyMembership(recruiterEmail, companyId);
        Job job = requireCompanyJob(companyId, jobId, jobRepository.findById(jobId));

        if (interviewRepository != null && interviewRepository.existsByApplication_Job_Id(jobId)) {
            throw new ConflictException(ConflictException.JOB_HAS_RELATED_INTERVIEWS);
        }

        if (savedJobRepository != null) {
            savedJobRepository.deleteByJobId(jobId);
        }
        if (applicationRepository != null) {
            applicationRepository.deleteByJobId(jobId);
        }
        job.getSkills().clear();
        jobRepository.save(job);
        jobRepository.delete(job);
    }
}