package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CandidateProfileRequest;
import com.example.jobportal.dto.request.ResumeRequest;
import com.example.jobportal.dto.response.CandidateProfileResponse;
import com.example.jobportal.dto.response.ResumeResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.entity.CandidateInfo;
import com.example.jobportal.entity.Resume;
import com.example.jobportal.entity.Skill;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.CandidateProfileRepository;
import com.example.jobportal.repository.ResumeRepository;
import com.example.jobportal.repository.SkillRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.CandidateService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class CandidateServiceImpl implements CandidateService {

    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final ResumeRepository resumeRepository;
    private final SkillRepository skillRepository;

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", email));
    }

    private CandidateInfo getOrCreateCandidateProfile(User user) {
        return candidateProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    CandidateInfo newProfile = CandidateInfo.builder()
                            .user(user)
                            .skills(new HashSet<>())
                            .build();
                    return candidateProfileRepository.save(newProfile);
                });
    }

    @Override
    @Transactional
    public CandidateProfileResponse getMyProfile(String userEmail) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);
        return mapToProfileResponse(profile, user);
    }

    @Override
    @Transactional
    public CandidateProfileResponse updateMyProfile(String userEmail, CandidateProfileRequest request) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);

        // 1. Cập nhật thông tin tài khoản
        if (request.getFullName() != null && !request.getFullName().trim().isEmpty()) {
            user.setFullName(request.getFullName().trim());
        }

        user.setPhoneNumber(
                request.getPhoneNumber() == null || request.getPhoneNumber().trim().isEmpty()
                        ? null
                        : request.getPhoneNumber().trim()
        );

        userRepository.save(user);

        // 2. Cập nhật các thông tin cơ bản của Profile
        profile.setHeadline(request.getHeadline());
        profile.setSummary(request.getSummary());
        profile.setExperienceYears(request.getExperienceYears());
        profile.setResumeUrl(request.getResumeUrl());
        profile.setPortfolioUrl(request.getPortfolioUrl());
        profile.setLocation(request.getLocation());

        // 3. Cập nhật danh sách Kỹ năng (Skills)
        if (request.getSkillIds() != null && !request.getSkillIds().isEmpty()) {
            List<Skill> existingSkills = skillRepository.findAllById(request.getSkillIds());
            profile.setSkills(new HashSet<>(existingSkills));
        } else {
            if (profile.getSkills() != null) {
                profile.getSkills().clear();
            } else {
                profile.setSkills(new HashSet<>());
            }
        }

        CandidateInfo updatedProfile = candidateProfileRepository.save(profile);
        return mapToProfileResponse(updatedProfile, user);
    }

    @Override
    @Transactional
    public ResumeResponse createResume(String userEmail, ResumeRequest request) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);
        Resume resume = Resume.builder()
                .title(request.getTitle())
                .fileUrl(request.getFileUrl())
                .isDefault(request.getIsDefault() != null ? request.getIsDefault() : false)
                .candidateInfo(profile)
                .build();
        Resume savedResume = resumeRepository.save(resume);
        return mapToResumeResponse(savedResume);
    }

    @Override
    @Transactional
    public List<ResumeResponse> getMyResumes(String userEmail) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);
        return resumeRepository.findByCandidateInfoId(profile.getId())
                .stream()
                .map(this::mapToResumeResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ResumeResponse updateResume(String userEmail, Long resumeId, ResumeRequest request) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume", "id", resumeId));
        if (!resume.getCandidateInfo().getId().equals(profile.getId())) {
            throw new UnauthorizedException("Bạn không có quyền sửa CV này!");
        }
        resume.setTitle(request.getTitle());
        resume.setFileUrl(request.getFileUrl());
        if (request.getIsDefault() != null) {
            resume.setIsDefault(request.getIsDefault());
        }
        Resume updatedResume = resumeRepository.save(resume);
        return mapToResumeResponse(updatedResume);
    }

    @Override
    @Transactional
    public void deleteResume(String userEmail, Long resumeId) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume", "id", resumeId));
        if (!resume.getCandidateInfo().getId().equals(profile.getId())) {
            throw new UnauthorizedException("Bạn không có quyền xóa CV này!");
        }
        resumeRepository.delete(resume);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SkillResponse> getAllSkills() {
        return skillRepository.findAll().stream()
                .map(skill -> SkillResponse.builder()
                        .id(skill.getId())
                        .name(skill.getName())
                        .category(skill.getCategory())
                        .build())
                .collect(Collectors.toList());
    }

    private CandidateProfileResponse mapToProfileResponse(CandidateInfo profile, User user) {
    Set<SkillResponse> skillResponses = (profile.getSkills() != null && !profile.getSkills().isEmpty())
            ? profile.getSkills().stream()
            .map(s -> SkillResponse.builder()
                    .id(s.getId())
                    .name(s.getName())
                    .category(s.getCategory())
                    .build())
            .collect(Collectors.toSet())
            : new HashSet<>();

    return CandidateProfileResponse.builder()
            .id(profile.getId())
            .userId(user.getId())
            .fullName(user.getFullName())
            .email(user.getEmail())
            .phoneNumber(user.getPhoneNumber())
            .location(profile.getLocation()) // 👈 BỔ SUNG DÒNG NÀY ĐỂ MAP ĐỊA CHỈ
            .headline(profile.getHeadline())
            .summary(profile.getSummary())
            .experienceYears(profile.getExperienceYears())
            .resumeUrl(profile.getResumeUrl())
            .portfolioUrl(profile.getPortfolioUrl())
            .skills(skillResponses)
            .build();
}

    private ResumeResponse mapToResumeResponse(Resume resume) {
        return ResumeResponse.builder()
                .id(resume.getId())
                .title(resume.getTitle())
                .fileUrl(resume.getFileUrl())
                .isDefault(resume.getIsDefault())
                .createdAt(resume.getCreatedAt())
                .updatedAt(resume.getUpdatedAt())
                .build();
    }
}