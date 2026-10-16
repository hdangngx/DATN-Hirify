package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.SkillRequest;
import com.example.jobportal.dto.response.AdminDashboardResponse;
import com.example.jobportal.dto.response.CompanyPublicResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.dto.response.UserAdminResponse;
import com.example.jobportal.dto.response.UserResponse;
import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.Skill;
import com.example.jobportal.entity.User;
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
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class AdminServiceImpl implements AdminService {

    private final UserRepository userRepository;
    private final JobRepository jobRepository;
    private final SkillRepository skillRepository;
    private final CompanyRepository companyRepository;
    private final ApplicationRepository applicationRepository;

    // 1. Dashboard Thống kê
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

    // 2. Quản lý Người dùng (Sửa Null-safe tránh lỗi 500)
    @Override
    @Transactional(readOnly = true)
    public Page<UserAdminResponse> getAllUsers(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return userRepository.findAll(pageable).map(user -> {
            String roleStr = "ROLE_CANDIDATE";
            if (user.getRole() != null && user.getRole().getName() != null) {
                roleStr = user.getRole().getName().name();
            }
            return UserAdminResponse.builder()
                    .id(user.getId())
                    .email(user.getEmail())
                    .fullName(user.getFullName())
                    .phoneNumber(user.getPhoneNumber())
                    .role(roleStr)
                    .isActive(Boolean.TRUE.equals(user.getIsActive()))
                    .createdAt(user.getCreatedAt())
                    .build();
        });
    }

    @Override
    @Transactional
    public UserAdminResponse toggleUserActiveStatus(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "id", userId));
        user.setIsActive(!Boolean.TRUE.equals(user.getIsActive()));
        User updatedUser = userRepository.save(user);

        String roleStr = "ROLE_CANDIDATE";
        if (updatedUser.getRole() != null && updatedUser.getRole().getName() != null) {
            roleStr = updatedUser.getRole().getName().name();
        }

        return UserAdminResponse.builder()
                .id(updatedUser.getId())
                .email(updatedUser.getEmail())
                .fullName(updatedUser.getFullName())
                .phoneNumber(updatedUser.getPhoneNumber())
                .role(roleStr)
                .isActive(updatedUser.getIsActive())
                .createdAt(updatedUser.getCreatedAt())
                .build();
    }

    // 3. Quản lý Skills / Danh mục
    @Override
    @Transactional
    public SkillResponse createSkill(SkillRequest request) {
        Skill skill = Skill.builder()
                .name(request.getName())
                .category(request.getCategory())
                .build();
        Skill saved = skillRepository.save(skill);
        return new SkillResponse(saved.getId(), saved.getName(), saved.getCategory());
    }

    @Override
    @Transactional
    public SkillResponse updateSkill(Long id, SkillRequest request) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Kỹ năng", "id", id));
        skill.setName(request.getName());
        skill.setCategory(request.getCategory());
        Skill updated = skillRepository.save(skill);
        return new SkillResponse(updated.getId(), updated.getName(), updated.getCategory());
    }

    @Override
    @Transactional
    public void deleteSkill(Long id) {
        if (!skillRepository.existsById(id)) {
            throw new ResourceNotFoundException("Kỹ năng", "id", id);
        }
        skillRepository.deleteById(id);
    }

    // 4. Quản lý Tin tuyển dụng & Kiểm duyệt
    @Override
    @Transactional(readOnly = true)
    public Page<JobResponse> getJobs(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return jobRepository.findAll(pageable).map(job -> JobResponse.builder()
                .id(job.getId())
                .title(job.getTitle())
                .description(job.getDescription())
                .requirements(job.getRequirements())
                .location(job.getLocation())
                .status(job.getStatus())
                .minSalary(job.getMinSalary())
                .maxSalary(job.getMaxSalary())
                .createdAt(job.getCreatedAt())
                .build());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CompanyPublicResponse> getAllCompanies(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return companyRepository.findAll(pageable).map(company -> CompanyPublicResponse.builder()
                .id(company.getId())
                .name(company.getName())
                .logoUrl(company.getLogoUrl())
                .website(company.getWebsite())
                .address(company.getAddress())
                .description(company.getDescription())
                .companySize(company.getCompanySize())
                .openJobs(jobRepository.countByCompanyIdAndStatus(company.getId(), JobStatus.PUBLISHED))
                .build());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<UserResponse> getUsers(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return userRepository.findAll(pageable).map(user -> UserResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole() != null ? user.getRole().getName().name() : null)
                .build());
    }

    @Override
    @Transactional
    public UserResponse toggleUserStatus(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "id", userId));
        user.setIsActive(!Boolean.TRUE.equals(user.getIsActive()));
        User updated = userRepository.save(user);
        return UserResponse.builder()
                .id(updated.getId())
                .email(updated.getEmail())
                .fullName(updated.getFullName())
                .role(updated.getRole() != null ? updated.getRole().getName().name() : null)
                .build();
    }

    @Override
    @Transactional
    public JobResponse approveJob(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));
        job.setStatus(JobStatus.PUBLISHED);
        Job saved = jobRepository.save(job);
        return JobResponse.builder()
                .id(saved.getId())
                .title(saved.getTitle())
                .status(saved.getStatus())
                .build();
    }

    @Override
    @Transactional
    public JobResponse rejectJob(Long jobId, String reason) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));
        job.setStatus(JobStatus.CLOSED);
        Job saved = jobRepository.save(job);
        return JobResponse.builder()
                .id(saved.getId())
                .title(saved.getTitle())
                .status(saved.getStatus())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Object> getSecurityAlerts(int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        return Page.empty(pageable);
    }
}