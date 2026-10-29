package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CandidateProfileRequest;
import com.example.jobportal.dto.request.ResumeRequest;
import com.example.jobportal.dto.response.CandidateProfileResponse;
import com.example.jobportal.dto.response.CvParsedDataResponse;
import com.example.jobportal.dto.response.ResumeFileResponse;
import com.example.jobportal.dto.response.ResumeResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.CandidateService;
import com.example.jobportal.service.CvParsingService;
import com.example.jobportal.service.CvExtractorService;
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
    private final CvExtractorService cvExtractorService;
    private final CvParsingService cvParsingService;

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

        // Lưu tệp vật lý lên đĩa
        String storedFileName = resumeStorageService.store(file);
        boolean defaultResume = Boolean.TRUE.equals(isDefault);

        try {
            if (defaultResume) {
                clearDefaultResumes(profile.getId());
            }

            // 1. Trích xuất nội dung văn bản thô từ CV (cực nhanh bằng PDFBox, chỉ mất ~0.1s)
            String extractedText = "";
            String parsingStatus = "PENDING";
            try {
                extractedText = cvExtractorService.extractText(file);
                parsingStatus = (extractedText != null && !extractedText.isBlank()) ? "PENDING" : "FAILED";
            } catch (Exception e) {
                parsingStatus = "FAILED";
            }

            // 2. Kiểm tra an toàn tệp qua SecurityTransformerScannerService (~0.05s)
            byte[] fileBytes = null;
            try {
                fileBytes = file.getBytes();
            } catch (Exception ignored) {
            }

            String fullTextToScan = cleanTitle + "\n" + (extractedText != null ? extractedText : "");
            SecurityTransformerScannerService.SecurityResult scanResult =
                    securityScannerService.scanContent(fullTextToScan, fileBytes);

            // 3. XỬ LÝ PHÂN CẤP RỦI RO
            if (scanResult.riskLevel() == SecurityRiskLevel.MALICIOUS) {
                throw new BadRequestException(
                        "Tải CV thất bại: Tệp bị tự động chặn do vi phạm quy định an toàn (" + scanResult.details() + ")"
                );
            }
            if (scanResult.riskLevel() == SecurityRiskLevel.SUSPICIOUS) {
                parsingStatus = "SUSPICIOUS";
            }

            // 4. LƯU BẢN GHI RESUME NGAY LẬP TỨC VÀO CSDL
            Resume resume = Resume.builder()
                    .title(cleanTitle)
                    .fileUrl("/api/v1/resumes/files/" + storedFileName)
                    .originalFileName(file.getOriginalFilename())
                    .storedFileName(storedFileName)
                    .contentType(file.getContentType() == null ? "application/pdf" : file.getContentType())
                    .fileSize(file.getSize())
                    .isDefault(defaultResume)
                    .extractedText(extractedText)
                    .parsingStatus(parsingStatus)
                    .candidateInfo(profile)
                    .build();

            Resume savedResume = resumeRepository.save(resume);

            // Lưu bản ghi kiểm tra an toàn vào cv_security_checks
            try {
                CvSecurityCheck securityCheck = CvSecurityCheck.builder()
                        .resume(savedResume)
                        .riskLevel(scanResult.riskLevel())
                        .maliciousScore(scanResult.score())
                        .scanDetails(scanResult.details())
                        .isAutoBlocked(false)
                        .build();
                cvSecurityCheckRepository.save(securityCheck);
            } catch (Exception ignored) {
            }

            // 5. ĐƯA TÁC VỤ GỌI AI VÀO BACKGROUND (BẤT ĐỒNG BỘ - ASYNC WORKER)
            // Không bắt người dùng chờ, HTTP request sẽ trả về ngay trong 0.3 giây!
            if (scanResult.riskLevel() == SecurityRiskLevel.SAFE && extractedText != null && !extractedText.isBlank()) {
                final String textToParse = extractedText;
                final Long profileId = profile.getId();
                final Long resumeId = savedResume.getId();

                java.util.concurrent.CompletableFuture.runAsync(() -> {
                    try {
                        CvParsedDataResponse parsedData = cvParsingService.parseCvText(textToParse);
                        if (parsedData != null) {
                            // Cập nhật Profile trong database ngầm
                            candidateProfileRepository.findById(profileId).ifPresent(p -> {
                                if (parsedData.getHeadline() != null && !parsedData.getHeadline().isBlank()) {
                                    p.setHeadline(parsedData.getHeadline());
                                }
                                if (parsedData.getDesiredPosition() != null && !parsedData.getDesiredPosition().isBlank()) {
                                    p.setDesiredPosition(parsedData.getDesiredPosition());
                                }
                                if (parsedData.getSummary() != null && !parsedData.getSummary().isBlank()) {
                                    p.setSummary(parsedData.getSummary());
                                }
                                if (parsedData.getExperienceYears() != null && parsedData.getExperienceYears() >= 0) {
                                    p.setExperienceYears(parsedData.getExperienceYears());
                                }
                                if (parsedData.getLocation() != null && !parsedData.getLocation().isBlank()) {
                                    p.setLocation(parsedData.getLocation());
                                }
                                List<String> extractedSkills = parsedData.getExtractedSkills();
                                if (extractedSkills != null && !extractedSkills.isEmpty()) {
                                    Set<Skill> currentSkills = p.getSkills() != null ? p.getSkills() : new HashSet<>();
                                    for (String skillName : extractedSkills) {
                                        if (skillName != null && !skillName.isBlank()) {
                                            skillRepository.findByNameIgnoreCase(skillName.trim())
                                                    .ifPresent(currentSkills::add);
                                        }
                                    }
                                    p.setSkills(currentSkills);
                                }
                                candidateProfileRepository.save(p);
                            });

                            // Đánh dấu CV đã bóc tách AI thành công
                            resumeRepository.findById(resumeId).ifPresent(r -> {
                                r.setParsingStatus("SUCCESS");
                                resumeRepository.save(r);
                            });
                        }
                    } catch (Exception ex) {
                        System.err.println("[Hirify AI Worker] Lỗi phân tích ngầm CV: " + ex.getMessage());
                    }
                });
            }

            // Trả kết quả về ngay lập tức cho Frontend (< 0.5s)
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

        // 1. Xóa các bản ghi liên kết trong cv_security_checks trước để không vi phạm ràng buộc khóa ngoại
        List<CvSecurityCheck> securityChecks = cvSecurityCheckRepository.findByResumeId(resumeId);
        if (securityChecks != null && !securityChecks.isEmpty()) {
            cvSecurityCheckRepository.deleteAll(securityChecks);
        }

        // 2. Xóa bản ghi CV trong database
        String storedFileName = resume.getStoredFileName();
        resumeRepository.delete(resume);

        // 3. Xóa file vật lý lưu trên đĩa
        if (storedFileName != null) {
            resumeStorageService.delete(storedFileName);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ResumeFileResponse getResumeFile(String storedFileName, String userEmail) {
        // Tự động đối soát cả có đuôi .pdf hoặc không có đuôi để khớp chính xác trong CSDL
        String lookupFileName = (storedFileName != null && !storedFileName.endsWith(".pdf"))
                ? storedFileName + ".pdf"
                : storedFileName;

        Resume resume = resumeRepository.findByStoredFileName(lookupFileName)
                .or(() -> resumeRepository.findByStoredFileName(storedFileName))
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

        // Luôn sử dụng đúng tên file lưu thực tế (đầy đủ .pdf) để đọc từ ổ đĩa
        return ResumeFileResponse.builder()
                .resource(resumeStorageService.load(resume.getStoredFileName()))
                .fileName(resume.getOriginalFileName() != null ? resume.getOriginalFileName() : resume.getStoredFileName())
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

    @Override
    @Transactional(readOnly = true)
    public CvParsedDataResponse parseResumeById(String userEmail, Long resumeId) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);

        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume", "id", resumeId));

        if (!resume.getCandidateInfo().getId().equals(profile.getId())) {
            throw new UnauthorizedException("Bạn không có quyền phân tích CV này!");
        }

        String textToParse = resume.getExtractedText();
        if (textToParse == null || textToParse.isBlank()) {
            throw new BadRequestException("CV này chưa có dữ liệu văn bản được trích xuất.");
        }

        return cvParsingService.parseCvText(textToParse);
    }

    @Override
    @Transactional
    public CandidateProfileResponse autoFillProfileFromCv(String userEmail, Long resumeId) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);

        CvParsedDataResponse parsedData = parseResumeById(userEmail, resumeId);

        // 1. Cập nhật headline, desiredPosition, summary, experienceYears, location
        if (parsedData.getHeadline() != null && !parsedData.getHeadline().isBlank()) {
            profile.setHeadline(parsedData.getHeadline());
        }
        if (parsedData.getDesiredPosition() != null && !parsedData.getDesiredPosition().isBlank()) {
            profile.setDesiredPosition(parsedData.getDesiredPosition());
        }
        if (parsedData.getSummary() != null && !parsedData.getSummary().isBlank()) {
            profile.setSummary(parsedData.getSummary());
        }
        if (parsedData.getExperienceYears() != null && parsedData.getExperienceYears() >= 0) {
            profile.setExperienceYears(parsedData.getExperienceYears());
        }
        if (parsedData.getLocation() != null && !parsedData.getLocation().isBlank()) {
            profile.setLocation(parsedData.getLocation());
        }

        // 2. Tự động ghép nối kỹ năng trích xuất được vào candidate_skills
        List<String> extractedSkills = parsedData.getExtractedSkills();
        if (extractedSkills != null && !extractedSkills.isEmpty()) {
            Set<Skill> currentSkills = profile.getSkills() != null ? profile.getSkills() : new HashSet<>();
            for (String skillName : extractedSkills) {
                if (skillName != null && !skillName.isBlank()) {
                    skillRepository.findByNameIgnoreCase(skillName.trim())
                            .ifPresent(currentSkills::add);
                }
            }
            profile.setSkills(currentSkills);
        }

        CandidateInfo updatedProfile = candidateProfileRepository.save(profile);
        return mapToProfileResponse(updatedProfile, user);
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
                .extractedText(resume.getExtractedText())
                .parsingStatus(resume.getParsingStatus())
                .createdAt(resume.getCreatedAt())
                .updatedAt(resume.getUpdatedAt())
                .build();
    }
}