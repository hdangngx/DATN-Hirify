package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CandidateProfileRequest;
import com.example.jobportal.dto.request.ResumeRequest;
import com.example.jobportal.dto.response.CandidateProfileResponse;
import com.example.jobportal.dto.response.ResumeFileResponse;
import com.example.jobportal.dto.response.ResumeResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.CandidateService;
import com.example.jobportal.service.ResumeStorageService;
import com.example.jobportal.service.SecurityTransformerScannerService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class CandidateServiceImpl implements CandidateService {

    private final UserRepository userRepository;
    private final ApplicationRepository applicationRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final ResumeRepository resumeRepository;
    private final SkillRepository skillRepository;
    private final ResumeStorageService resumeStorageService;
    private final SecurityTransformerScannerService securityScannerService;
    private final CvSecurityCheckRepository cvSecurityCheckRepository;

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

        if (request.getFullName() != null && !request.getFullName().trim().isEmpty()) {
            user.setFullName(request.getFullName().trim());
        }

        user.setPhoneNumber(
                request.getPhoneNumber() == null || request.getPhoneNumber().trim().isEmpty()
                        ? null
                        : request.getPhoneNumber().trim()
        );

        userRepository.save(user);

        profile.setHeadline(request.getHeadline());
        profile.setSummary(request.getSummary());
        profile.setExperienceYears(request.getExperienceYears());
        profile.setResumeUrl(request.getResumeUrl());
        profile.setPortfolioUrl(request.getPortfolioUrl());
        profile.setLocation(request.getLocation());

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

        if (Boolean.TRUE.equals(request.getIsDefault())) {
            clearDefaultResumes(profile.getId());
        }

        Resume resume = Resume.builder()
                .title(request.getTitle())
                .fileUrl(request.getFileUrl())
                .isDefault(Boolean.TRUE.equals(request.getIsDefault()))
                .candidateInfo(profile)
                .build();

        Resume savedResume = resumeRepository.save(resume);
        return mapToResumeResponse(savedResume);
    }

    @Override
    @Transactional
    public ResumeResponse uploadResume(
            String userEmail,
            String title,
            Boolean isDefault,
            MultipartFile file
    ) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);

        String cleanTitle = title == null ? "" : title.trim();
        if (cleanTitle.isEmpty()) {
            throw new BadRequestException("Tiêu đề CV không được để trống");
        }

        String storedFileName = resumeStorageService.store(file);
        boolean defaultResume = Boolean.TRUE.equals(isDefault);

        try {
            if (defaultResume) {
                clearDefaultResumes(profile.getId());
            }

            Resume resume = Resume.builder()
                    .title(cleanTitle)
                    .fileUrl("/api/v1/resumes/files/" + storedFileName)
                    .originalFileName(file.getOriginalFilename())
                    .storedFileName(storedFileName)
                    .contentType(
                            file.getContentType() == null
                                    ? "application/pdf"
                                    : file.getContentType()
                    )
                    .fileSize(file.getSize())
                    .isDefault(defaultResume)
                    .candidateInfo(profile)
                    .build();

            Resume savedResume = resumeRepository.save(resume);

            // Quét an toàn tệp CV và lưu vết kiểm tra vào bảng cv_security_checks
            try {
                byte[] fileBytes = file.getBytes();
                SecurityTransformerScannerService.SecurityResult scanResult =
                        securityScannerService.scanContent(cleanTitle, fileBytes);

                CvSecurityCheck securityCheck = CvSecurityCheck.builder()
                        .resume(savedResume)
                        .riskLevel(scanResult.riskLevel())
                        .maliciousScore(scanResult.score())
                        .scanDetails(scanResult.details())
                        .isAutoBlocked(scanResult.riskLevel() == SecurityRiskLevel.MALICIOUS)
                        .build();

                cvSecurityCheckRepository.save(securityCheck);
            } catch (Exception e) {
                // Đảm bảo không ngắt luồng tải CV chính nếu bước quét lỗi phụ
            }

            return mapToResumeResponse(savedResume);
        } catch (RuntimeException exception) {
            resumeStorageService.delete(storedFileName);
            throw exception;
        }
    }

    @Override
    @Transactional(readOnly = true)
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

        if (Boolean.TRUE.equals(request.getIsDefault())) {
            clearDefaultResumes(profile.getId());
            resume.setIsDefault(true);
        } else if (request.getIsDefault() != null) {
            resume.setIsDefault(false);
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

        String storedFileName = resume.getStoredFileName();
        resumeRepository.delete(resume);

        if (storedFileName != null) {
            resumeStorageService.delete(storedFileName);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ResumeFileResponse getResumeFile(String storedFileName, String userEmail) {
        Resume resume = resumeRepository.findByStoredFileName(storedFileName)
                .orElseThrow(() -> new ResourceNotFoundException("CV", "file", storedFileName));

        User viewer = getUserByEmail(userEmail);
        boolean isOwner = resume.getCandidateInfo().getUser().getId().equals(viewer.getId());
        boolean canRecruiterView = !isOwner && applicationRepository.canRecruiterViewResume(
                resume.getFileUrl(),
                resume.getCandidateInfo().getId(),
                viewer.getId(),
                CompanyRecruiterStatus.APPROVED
        );

        if (!isOwner && !canRecruiterView) {
            throw new UnauthorizedException("Bạn không có quyền xem CV này.");
        }

        return ResumeFileResponse.builder()
                .resource(resumeStorageService.load(storedFileName))
                .fileName(resume.getOriginalFileName() != null ? resume.getOriginalFileName() : storedFileName)
                .contentType(resume.getContentType() != null ? resume.getContentType() : "application/pdf")
                .build();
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
                .location(profile.getLocation())
                .headline(profile.getHeadline())
                .summary(profile.getSummary())
                .experienceYears(profile.getExperienceYears())
                .resumeUrl(profile.getResumeUrl())
                .portfolioUrl(profile.getPortfolioUrl())
                .skills(skillResponses)
                .build();
    }

    private void clearDefaultResumes(Long candidateInfoId) {
        List<Resume> defaults = resumeRepository.findByCandidateInfoIdAndIsDefaultTrue(candidateInfoId);
        for (Resume item : defaults) {
            item.setIsDefault(false);
        }
        if (!defaults.isEmpty()) {
            resumeRepository.saveAll(defaults);
        }
    }

    private ResumeResponse mapToResumeResponse(Resume resume) {
        return ResumeResponse.builder()
                .id(resume.getId())
                .title(resume.getTitle())
                .fileUrl(resume.getFileUrl())
                .originalFileName(resume.getOriginalFileName())
                .contentType(resume.getContentType())
                .fileSize(resume.getFileSize())
                .isDefault(resume.getIsDefault())
                .createdAt(resume.getCreatedAt())
                .updatedAt(resume.getUpdatedAt())
                .build();
    }
}