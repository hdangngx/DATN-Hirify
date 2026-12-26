package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.request.SkillRequest;
import com.example.jobportal.dto.response.AdminChatLogResponse;
import com.example.jobportal.dto.response.AdminDashboardResponse;
import com.example.jobportal.dto.response.CompanyPublicResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.dto.response.UserAdminResponse;
import com.example.jobportal.entity.ChatSession;
import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.Skill;
import com.example.jobportal.entity.User;
import com.example.jobportal.entity.ChatMessage;
import com.example.jobportal.entity.NotificationType;
import com.example.jobportal.entity.CompanyRecruiter;
import com.example.jobportal.entity.CompanyRecruiterStatus;
import com.example.jobportal.repository.ChatMessageRepository;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ConflictException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.ApplicationRepository;
import com.example.jobportal.repository.ChatSessionRepository;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.CompanyRepository;
import com.example.jobportal.repository.InterviewRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.SavedJobRepository;
import com.example.jobportal.repository.SkillRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.AdminService;
import com.example.jobportal.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import com.example.jobportal.service.SecurityTransformerScannerService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class AdminServiceImpl implements AdminService {

    private final SkillRepository skillRepository;
    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final CompanyRecruiterRepository companyRecruiterRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final SecurityTransformerScannerService securityScannerService;
    private final ObjectMapper objectMapper = new ObjectMapper();
    @Autowired(required = false)
    private NotificationService notificationService;
    @Autowired(required = false)
    private InterviewRepository interviewRepository;
    @Autowired(required = false)
    private SavedJobRepository savedJobRepository;

    private void notifyCompanyRecruiters(Company company, String title, String content,
                                         NotificationType type, Long referenceId, String referenceUrl) {
        if (notificationService == null || company == null) {
            return;
        }
        companyRecruiterRepository.findByCompany_IdAndStatus(company.getId(), CompanyRecruiterStatus.APPROVED)
                .stream()
                .map(CompanyRecruiter::getRecruiter)
                .distinct()
                .forEach(user -> notificationService.createNotification(user, title, content, type, referenceId, referenceUrl));
    }

    @Override
    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboardStats() {
        long totalUsers = userRepository.count();
        long totalCandidates = userRepository.countActiveUsersByRole(RoleName.ROLE_CANDIDATE);
        long totalRecruiters = userRepository.countActiveUsersByRole(RoleName.ROLE_RECRUITER);
        long totalCompanies = companyRepository.count();
        long totalJobs = jobRepository.count();
        long totalApplications = applicationRepository.count();
        long totalChatSessions = chatSessionRepository.count();

        return AdminDashboardResponse.builder()
                .totalUsers(totalUsers)
                .totalCandidates(totalCandidates)
                .totalRecruiters(totalRecruiters)
                .totalCompanies(totalCompanies)
                .totalJobs(totalJobs)
                .totalApplications(totalApplications)
                .totalChatSessions(totalChatSessions)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<UserAdminResponse> getAllUsers(int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by("createdAt").descending());
        return userRepository.findAll(pageable).map(this::mapToUserAdminResponse);
    }

    @Override
    @Transactional
    public UserAdminResponse toggleUserActiveStatus(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        if (user.getRole() != null && RoleName.ROLE_ADMIN.equals(user.getRole().getName()) && Boolean.TRUE.equals(user.getIsActive())) {
            throw new BadRequestException("Không thể khóa tài khoản Quản trị viên!");
        }

        user.setIsActive(!Boolean.TRUE.equals(user.getIsActive()));
        User savedUser = userRepository.save(user);

        if (notificationService != null) {
            String title = Boolean.TRUE.equals(savedUser.getIsActive()) ? "Tài khoản đã được mở khóa" : "Tài khoản đã bị tạm khóa";
            String content = Boolean.TRUE.equals(savedUser.getIsActive())
                    ? "Tài khoản của bạn đã được Quản trị viên kích hoạt lại. Bạn có thể sử dụng đầy đủ các tính năng."
                    : "Tài khoản của bạn đã bị Quản trị viên tạm khóa. Vui lòng liên hệ hỗ trợ nếu cần giải đáp.";
            notificationService.createNotification(
                    savedUser,
                    title,
                    content,
                    NotificationType.SYSTEM_ALERT,
                    savedUser.getId(),
                    null
            );
        }

        return mapToUserAdminResponse(savedUser);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SkillResponse> getAllSkills() {
        return skillRepository.findAll().stream()
                .map(this::mapToSkillResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public SkillResponse getSkillById(Long id) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Skill", "id", id));
        return mapToSkillResponse(skill);
    }

    @Override
    @Transactional
    public SkillResponse createSkill(SkillRequest request) {
        if (skillRepository.existsByName(request.getName().trim())) {
            throw new BadRequestException("Kỹ năng " + request.getName() + " đã tồn tại.");
        }

        Skill skill = Skill.builder()
                .name(request.getName().trim())
                .category(request.getCategory())
                .build();

        return mapToSkillResponse(skillRepository.save(skill));
    }

    @Override
    @Transactional
    public SkillResponse updateSkill(Long id, SkillRequest request) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Skill", "id", id));

        String newName = request.getName().trim();
        if (!skill.getName().equalsIgnoreCase(newName) && skillRepository.existsByName(newName)) {
            throw new BadRequestException("Kỹ năng " + request.getName() + " đã tồn tại.");
        }

        skill.setName(newName);
        skill.setCategory(request.getCategory());
        return mapToSkillResponse(skillRepository.save(skill));
    }

    @Override
    @Transactional
    public void deleteSkill(Long id) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Skill", "id", id));

        skillRepository.deleteCandidateSkillsBySkillId(id);
        skillRepository.deleteJobSkillsBySkillId(id);
        skillRepository.delete(skill);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobResponse> getJobs(String status, String keyword, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by("createdAt").descending());
        List<JobStatus> statuses = getAdminJobStatuses(status);
        String normalizedKeyword = keyword == null ? "" : keyword.trim();
        return jobRepository.searchForAdmin(statuses, normalizedKeyword, pageable)
                .map(this::mapToJobResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobResponse> getPendingJobs(int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by("createdAt").descending());
        List<JobStatus> pendingStatuses = List.of(JobStatus.PENDING_APPROVAL);
        return jobRepository.findByStatusIn(pendingStatuses, pageable).map(this::mapToJobResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CompanyPublicResponse> getAllCompanies(String keyword, String status, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by("name").ascending());
        String normalizedKeyword = keyword == null ? "" : keyword.trim();
        String normalizedStatus = status == null || "ALL".equalsIgnoreCase(status) ? "" : status.trim();
        Page<Company> companyPage = companyRepository.searchForAdmin(normalizedKeyword, normalizedStatus, pageable);
        return companyPage.map(this::mapToCompanyPublicResponse);
    }

    private List<JobStatus> getAdminJobStatuses(String status) {
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)) {
            return List.of(JobStatus.values());
        }

        String cleanStatus = status.trim().toUpperCase();
        if ("PENDING".equals(cleanStatus) || "PENDING_APPROVAL".equals(cleanStatus)) {
            return List.of(JobStatus.PENDING_APPROVAL);
        }
        if ("REJECTED_CLOSED".equals(cleanStatus) || "CLOSED_REJECTED".equals(cleanStatus)) {
            return List.of(JobStatus.REJECTED, JobStatus.CLOSED);
        }

        try {
            return List.of(JobStatus.valueOf(cleanStatus));
        } catch (IllegalArgumentException ignored) {
            return List.of(JobStatus.values());
        }
    }

    private Job requirePendingJob(Long jobId) {
        Job job = jobRepository.findForUpdate(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));
        if (job.getStatus() != JobStatus.PENDING_APPROVAL) {
            throw new BadRequestException("Chỉ có thể kiểm duyệt tin đang chờ phê duyệt.");
        }
        return job;
    }

    @Override
    @Transactional
    public JobResponse approveJob(Long jobId) {
        Job job = requirePendingJob(jobId);
        if (job.getCompany() != null && "REJECTED".equalsIgnoreCase(job.getCompany().getStatus())) {
            throw new BadRequestException("Không thể phê duyệt tin của doanh nghiệp đã bị từ chối.");
        }

        job.setStatus(JobStatus.PUBLISHED);
        Job saved = jobRepository.save(job);
        notifyCompanyRecruiters(job.getCompany(), "Tin tuyển dụng đã được duyệt",
                "Tin " + job.getTitle() + " đã được Admin duyệt.", NotificationType.JOB_STATUS,
                job.getId(), "/recruiter/jobs");
        return mapToJobResponse(saved);
    }

    @Override
    @Transactional
    public JobResponse rejectJob(Long jobId, String reason) {
        Job job = jobRepository.findForUpdate(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));
        if (job.getStatus() != JobStatus.PENDING_APPROVAL && job.getStatus() != JobStatus.PUBLISHED) {
            throw new BadRequestException("Chỉ có thể từ chối tin đang chờ phê duyệt hoặc gỡ tin đã xuất bản.");
        }

        String cleanReason = reason == null ? "" : reason.trim();
        String message = "Tin " + job.getTitle() + " đã bị Admin từ chối."
                + (cleanReason.isEmpty() ? "" : " Lý do: " + cleanReason);

        job.setStatus(JobStatus.REJECTED);
        Job saved = jobRepository.save(job);
        notifyCompanyRecruiters(job.getCompany(), "Tin tuyển dụng bị từ chối",
                message, NotificationType.JOB_STATUS,
                job.getId(), "/recruiter/jobs");
        return mapToJobResponse(saved);
    }

    @Override
    @Transactional
    public void deleteJob(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        if (interviewRepository != null && interviewRepository.existsByApplication_Job_Id(jobId)) {
            throw new ConflictException(ConflictException.JOB_HAS_RELATED_INTERVIEWS);
        }

        if (savedJobRepository != null) {
            savedJobRepository.deleteByJobId(jobId);
        }
        applicationRepository.deleteByJobId(jobId);
        job.getSkills().clear();
        jobRepository.save(job);
        jobRepository.delete(job);
    }

    @Override
    @Transactional
    public CompanyPublicResponse approveCompany(Long companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Company", "id", companyId));

        company.setStatus("APPROVED");
        Company saved = companyRepository.save(company);
        notifyCompanyRecruiters(company, "Công ty đã được duyệt",
                "Công ty " + company.getName() + " đã được Admin phê duyệt.", NotificationType.COMPANY_STATUS,
                company.getId(), "/recruiter/company");
        return mapToCompanyPublicResponse(saved);
    }

    @Override
    @Transactional
    public CompanyPublicResponse rejectCompany(Long companyId, String reason) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Company", "id", companyId));

        company.setStatus("REJECTED");
        Company saved = companyRepository.save(company);
        notifyCompanyRecruiters(company, "Công ty bị từ chối",
                "Công ty " + company.getName() + " đã bị Admin từ chối.", NotificationType.COMPANY_STATUS,
                company.getId(), "/recruiter/company");
        return mapToCompanyPublicResponse(saved);
    }

    @Override
    @Transactional
    public void deleteCompany(Long companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Company", "id", companyId));

        List<Job> companyJobs = jobRepository.findByCompanyId(companyId, Pageable.unpaged()).getContent();
        for (Job job : companyJobs) {
            applicationRepository.deleteByJobId(job.getId());
            job.getSkills().clear();
            jobRepository.save(job);
            jobRepository.delete(job);
        }

        companyRecruiterRepository.deleteByCompanyId(companyId);
        companyRepository.delete(company);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AdminChatLogResponse> getChatLogs(String keyword, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size));
        Page<ChatSession> chatSessionPage = chatSessionRepository.findAllChatLogs(keyword, pageable);
        return chatSessionPage.map(this::mapToAdminChatLogResponse);
    }

    private AdminChatLogResponse mapToAdminChatLogResponse(ChatSession session) {
        User user = session.getUser();
        List<Map<String, String>> parsedMessages = new ArrayList<>();

        // 1. Ưu tiên đọc từ bảng chuẩn hóa chat_messages
        List<ChatMessage> dbMessages = chatMessageRepository.findBySessionIdOrderByIdAsc(session.getId());
        if (dbMessages != null && !dbMessages.isEmpty()) {
            for (ChatMessage m : dbMessages) {
                Map<String, String> map = new HashMap<>();
                map.put("sender", m.getSender());
                map.put("content", m.getContent());
                parsedMessages.add(map);
            }
        } else if (session.getMessages() != null && !session.getMessages().isBlank()) {
            // 2. Fallback đọc dữ liệu JSON cũ
            try {
                parsedMessages = objectMapper.readValue(
                        session.getMessages(),
                        new TypeReference<List<Map<String, String>>>() {}
                );
            } catch (Exception ignored) {
            }
        }

        return AdminChatLogResponse.builder()
                .id(session.getId())
                .userId(user != null ? user.getId() : null)
                .userFullName(user != null ? user.getFullName() : "Không xác định")
                .userEmail(user != null ? user.getEmail() : "N/A")
                .userRole(user != null && user.getRole() != null ? user.getRole().getName().name() : "ROLE_CANDIDATE")
                .title(session.getTitle())
                .messages(parsedMessages)
                .createdAt(session.getCreatedAt())
                .updatedAt(session.getUpdatedAt())
                .build();
    }

    private SkillResponse mapToSkillResponse(Skill skill) {
        return SkillResponse.builder()
                .id(skill.getId())
                .name(skill.getName())
                .category(skill.getCategory())
                .build();
    }

    private UserAdminResponse mapToUserAdminResponse(User user) {
        return UserAdminResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phoneNumber(user.getPhoneNumber())
                .role(user.getRole() != null ? user.getRole().getName().name() : null)
                .isActive(user.getIsActive())
                .createdAt(user.getCreatedAt())
                .build();
    }

    private CompanyPublicResponse mapToCompanyPublicResponse(Company company) {
        long openJobs = jobRepository.countByCompanyIdAndStatus(company.getId(), JobStatus.PUBLISHED);

        String contentToScan = (company.getName() != null ? company.getName() : "") + " " + (company.getDescription() != null ? company.getDescription() : "");
        SecurityTransformerScannerService.SecurityResult result = 
                securityScannerService.scanContent(contentToScan, null);
        double trustScore = Math.round((1.0 - result.score()) * 100.0);

        return CompanyPublicResponse.builder()
                .id(company.getId())
                .name(company.getName())
                .logoUrl(company.getLogoUrl())
                .website(company.getWebsite())
                .address(company.getAddress())
                .description(company.getDescription())
                .companySize(company.getCompanySize())
                .status(company.getStatus() != null ? company.getStatus() : "PENDING")
                .openJobs(openJobs)
                .riskLevel(result.riskLevel() != null ? result.riskLevel().name() : "SAFE")
                .trustScore(trustScore)
                .aiWarning(result.details())
                .build();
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

    @org.springframework.beans.factory.annotation.Value("${app.ai.hybrid-moderation.enabled:false}")
    private boolean hybridModerationEnabled;

    private JobResponse mapToJobResponse(Job job) {
        Set<SkillResponse> skills = job.getSkills() == null ? new HashSet<>() :
                job.getSkills().stream()
                        .map(this::mapToSkillResponse)
                        .collect(Collectors.toSet());

        // Quét an toàn nội dung bài đăng để tính điểm tin cậy cho Admin
        SecurityTransformerScannerService.SecurityResult result = 
                hybridModerationEnabled
                    ? securityScannerService.scanJobForHybrid((job.getTitle() != null ? job.getTitle() : "") + " " + (job.getDescription() != null ? job.getDescription() : ""))
                    : securityScannerService.scanContent((job.getTitle() != null ? job.getTitle() : "") + " " + (job.getDescription() != null ? job.getDescription() : ""), null);
        double trustScore = Math.round((1.0 - result.score()) * 100.0);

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
                .riskLevel(result.riskLevel() != null ? result.riskLevel().name() : "SAFE")
                .trustScore(trustScore)
                .aiWarning(result.details())
                .build();
    }
}
