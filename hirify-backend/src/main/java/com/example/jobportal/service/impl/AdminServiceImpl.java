package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.SkillRequest;
import com.example.jobportal.dto.response.AdminDashboardResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.dto.response.UserAdminResponse;
import com.example.jobportal.entity.RoleName;
import com.example.jobportal.entity.Skill;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.AdminService;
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
public class AdminServiceImpl implements AdminService {

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final SkillRepository skillRepository;

    @Override
    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboardStats() {
        long totalUsers = userRepository.count();
        long totalCompanies = companyRepository.count();
        long totalJobs = jobRepository.count();
        long totalApplications = applicationRepository.count();

        long totalCandidates = userRepository.findAll().stream()
                .filter(u -> u.getRole() != null && u.getRole().getName() == RoleName.ROLE_CANDIDATE)
                .count();

        long totalRecruiters = userRepository.findAll().stream()
                .filter(u -> u.getRole() != null && u.getRole().getName() == RoleName.ROLE_RECRUITER)
                .count();

        return AdminDashboardResponse.builder()
                .totalUsers(totalUsers)
                .totalCandidates(totalCandidates)
                .totalRecruiters(totalRecruiters)
                .totalCompanies(totalCompanies)
                .totalJobs(totalJobs)
                .totalApplications(totalApplications)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<UserAdminResponse> getAllUsers(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return userRepository.findAll(pageable).map(this::mapToUserAdminResponse);
    }

    @Override
    @Transactional
    public UserAdminResponse toggleUserActiveStatus(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        // Đảo trạng thái active (Khóa / Mở khóa)
        user.setIsActive(!user.getIsActive());
        User updatedUser = userRepository.save(user);

        return mapToUserAdminResponse(updatedUser);
    }

    @Override
    @Transactional
    public SkillResponse createSkill(SkillRequest request) {
        Skill skill = Skill.builder()
                .name(request.getName())
                .category(request.getCategory())
                .build();

        Skill savedSkill = skillRepository.save(skill);
        return mapToSkillResponse(savedSkill);
    }

    @Override
    @Transactional
    public SkillResponse updateSkill(Long skillId, SkillRequest request) {
        Skill skill = skillRepository.findById(skillId)
                .orElseThrow(() -> new ResourceNotFoundException("Skill", "id", skillId));

        skill.setName(request.getName());
        skill.setCategory(request.getCategory());

        Skill updatedSkill = skillRepository.save(skill);
        return mapToSkillResponse(updatedSkill);
    }

    @Override
    @Transactional
    public void deleteSkill(Long skillId) {
        Skill skill = skillRepository.findById(skillId)
                .orElseThrow(() -> new ResourceNotFoundException("Skill", "id", skillId));
        skillRepository.delete(skill);
    }

    private UserAdminResponse mapToUserAdminResponse(User user) {
        return UserAdminResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phoneNumber(user.getPhoneNumber())
                .role(user.getRole() != null ? user.getRole().getName().name() : "N/A")
                .isActive(user.getIsActive())
                .createdAt(user.getCreatedAt())
                .build();
    }

    private SkillResponse mapToSkillResponse(Skill skill) {
        return SkillResponse.builder()
                .id(skill.getId())
                .name(skill.getName())
                .category(skill.getCategory())
                .build();
    }
}