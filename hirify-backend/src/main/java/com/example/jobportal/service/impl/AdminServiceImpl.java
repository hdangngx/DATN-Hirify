package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.request.SkillRequest;
import com.example.jobportal.dto.response.AdminDashboardResponse;
import com.example.jobportal.dto.response.CompanyPublicResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.dto.response.UserAdminResponse;
import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.Skill;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.ApplicationRepository;
import com.example.jobportal.repository.CompanyRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.SkillRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class AdminServiceImpl implements AdminService {

    private final SkillRepository skillRepository;
    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;

    // --- 1. DASHBOARD STATS ---
    @Override
    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboardStats() {
        long totalUsers = userRepository.count();
        long totalCandidates = userRepository.countActiveUsersByRole(RoleName.ROLE_CANDIDATE);
        long totalRecruiters = userRepository.countActiveUsersByRole(RoleName.ROLE_RECRUITER);
        long totalCompanies = companyRepository.count();
        long totalJobs = jobRepository.count();
        long totalApplications = applicationRepository.count();

        return AdminDashboardResponse.builder()
                .totalUsers(totalUsers)
                .totalCandidates(totalCandidates)
                .totalRecruiters(totalRecruiters)
                .totalCompanies(totalCompanies)
                .totalJobs(totalJobs)
                .totalApplications(totalApplications)
                .build();
    }

    // --- 2. USER MANAGEMENT ---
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
        user.setIsActive(!Boolean.TRUE.equals(user.getIsActive()));
        return mapToUserAdminResponse(userRepository.save(user));
    }

    // --- 3. SKILL MANAGEMENT ---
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
            throw new BadRequestException("Kỹ năng '" + request.getName() + "' đã tồn tại.");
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
            throw new BadRequestException("Kỹ năng '" + request.getName() + "' đã tồn tại.");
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
        // Xóa các liên kết ở bảng trung gian (candidate_skills, job_skills)
        skillRepository.deleteCandidateSkillsBySkillId(id);
        skillRepository.deleteJobSkillsBySkillId(id);
        // Xóa bản ghi kỹ năng khỏi bảng skills
        skillRepository.delete(skill);
    }

    // --- 4. JOB & COMPANY MANAGEMENT & MODERATION ---
    @Override
    @Transactional(readOnly = true)
    public Page<JobResponse> getJobs(int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by("createdAt").descending());
        return jobRepository.findAll(pageable).map(this::mapToJobResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CompanyPublicResponse> getAllCompanies(int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by("name").ascending());
        return companyRepository.findAll(pageable).map(this::mapToCompanyPublicResponse);
    }

    @Override
    @Transactional
    public JobResponse approveJob(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));
        job.setStatus(JobStatus.PUBLISHED);
        return mapToJobResponse(jobRepository.save(job));
    }

    @Override
    @Transactional
    public JobResponse rejectJob(Long jobId, String reason) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));
        job.setStatus(JobStatus.CLOSED);
        return mapToJobResponse(jobRepository.save(job));
    }

    // --- MAPPER METHODS ---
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
        return CompanyPublicResponse.builder()
                .id(company.getId())
                .name(company.getName())
                .logoUrl(company.getLogoUrl())
                .website(company.getWebsite())
                .address(company.getAddress())
                .description(company.getDescription())
                .companySize(company.getCompanySize())
                .openJobs(openJobs)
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

    private JobResponse mapToJobResponse(Job job) {
        Set<SkillResponse> skills = job.getSkills() == null ? new HashSet<>() :
                job.getSkills().stream()
                        .map(this::mapToSkillResponse)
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
}