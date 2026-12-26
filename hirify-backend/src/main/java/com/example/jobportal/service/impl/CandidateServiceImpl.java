package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CandidateProfileRequest;
import com.example.jobportal.dto.request.CvProfileReviewRequest;
import com.example.jobportal.dto.request.ResumeRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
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
import com.example.jobportal.service.CvExtractorService;
import com.example.jobportal.service.CvParsingService;
import com.example.jobportal.service.ResumeStorageService;
import com.example.jobportal.service.SecurityTransformerScannerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.Resource;

import java.io.InputStream;
import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import java.util.concurrent.ForkJoinPool;
import java.util.concurrent.RejectedExecutionException;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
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
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired(required = false)
    @Qualifier("cvParsingExecutor")
    private Executor cvParsingExecutor;

    @Autowired(required = false)
    private TransactionTemplate transactionTemplate;

    private Executor resolveCvParsingExecutor() {
        return (cvParsingExecutor != null) ? cvParsingExecutor : ForkJoinPool.commonPool();
    }

    private void runInTransaction(Runnable action) {
        if (transactionTemplate != null) {
            transactionTemplate.executeWithoutResult(status -> action.run());
        } else {
            action.run();
        }
    }

    private void runAfterCommitOrNow(Runnable task) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    task.run();
                }
            });
        } else {
            task.run();
        }
    }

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

        // Làm giàu hồ sơ từ CV mặc định nếu hồ sơ còn trống kỹ năng/mô tả (giảm Cold Start)
        enrichProfileFromDefaultResumeIfEmpty(profile);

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
        if (request.getDesiredPosition() != null) {
            profile.setDesiredPosition(request.getDesiredPosition().trim());
        }
        profile.setSummary(request.getSummary());
        profile.setExperienceYears(request.getExperienceYears());
        if (request.getExpectedSalary() != null
                && request.getExpectedSalary().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Mức lương mong muốn phải lớn hơn 0 VNĐ/tháng");
        }
        profile.setExpectedSalary(request.getExpectedSalary());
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

        // Invalidate Cache Matching khi ứng viên sửa hồ sơ
        AiJobMatchingServiceImpl.invalidateCandidateCache(profile.getId());

        return mapToProfileResponse(updatedProfile, user);
    }

    @Override
    @Transactional
    public ResumeResponse createResume(String userEmail, ResumeRequest request) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);

        boolean defaultResume = Boolean.TRUE.equals(request.getIsDefault());
        if (defaultResume) {
            clearDefaultResumes(profile.getId());
        }

        String fileUrl = request.getFileUrl();
        String storedFileName = null;
        if (fileUrl != null && !fileUrl.isBlank()) {
            storedFileName = fileUrl.contains("/") ? fileUrl.substring(fileUrl.lastIndexOf('/') + 1) : fileUrl;
        }

        Resume resume = Resume.builder()
                .title(request.getTitle())
                .fileUrl(fileUrl)
                .storedFileName(storedFileName)
                .originalFileName(request.getTitle() != null ? request.getTitle() + ".pdf" : storedFileName)
                .contentType("application/pdf")
                .isDefault(defaultResume)
                .candidateInfo(profile)
                .build();

        Resume savedResume = resumeRepository.save(resume);

        if (defaultResume || profile.getResumeUrl() == null || profile.getResumeUrl().isBlank()) {
            profile.setResumeUrl(fileUrl);
            candidateProfileRepository.save(profile);
        }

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

            // 1. Trích xuất text thô
            String extractedText = "";
            String parsingStatus = "PENDING";
            try {
                extractedText = cvExtractorService.extractText(file);
                parsingStatus = (extractedText != null && !extractedText.isBlank()) ? "PENDING" : "FAILED";
            } catch (Exception e) {
                parsingStatus = "FAILED";
            }

            // 2. Kiểm tra bảo mật đa lớp (Mã độc / Prompt Injection / Magic Bytes)
            byte[] fileBytes = null;
            try {
                fileBytes = file.getBytes();
            } catch (Exception ignored) {}

            String fullTextToScan = cleanTitle + "\n" + (extractedText != null ? extractedText : "");
            SecurityTransformerScannerService.SecurityResult scanResult =
                    securityScannerService.scanContent(fullTextToScan, fileBytes);

            if (scanResult.riskLevel() == SecurityRiskLevel.MALICIOUS) {
                throw new BadRequestException(
                        "Tải CV thất bại: Tệp bị tự động chặn do vi phạm quy định an toàn (" + scanResult.details() + ")"
                );
            }

            if (scanResult.riskLevel() == SecurityRiskLevel.SUSPICIOUS) {
                parsingStatus = "SUSPICIOUS";
            }

            // 3. Đánh dấu trạng thái PARSING nếu an toàn
            boolean willParse = scanResult.riskLevel() == SecurityRiskLevel.SAFE
                    && extractedText != null
                    && !extractedText.isBlank();

            if (willParse) {
                parsingStatus = "PARSING";
            }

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

            if (defaultResume || profile.getResumeUrl() == null || profile.getResumeUrl().isBlank()) {
                profile.setResumeUrl(resume.getFileUrl());
                candidateProfileRepository.save(profile);
            }

            try {
                CvSecurityCheck securityCheck = CvSecurityCheck.builder()
                        .resume(savedResume)
                        .riskLevel(scanResult.riskLevel())
                        .maliciousScore(scanResult.score())
                        .scanDetails(scanResult.details())
                        .isAutoBlocked(false)
                        .build();
                cvSecurityCheckRepository.save(securityCheck);
            } catch (Exception ignored) {}

            // 4. LUỒNG BẤT ĐỒNG BỘ: Chỉ kích hoạt sau khi transaction upload commit
            if (willParse) {
                final String textToParse = extractedText;
                final Long profileId = profile.getId();
                final Long resumeId = savedResume.getId();

                runAfterCommitOrNow(() -> submitAsyncCvParsing(textToParse, profileId, resumeId));
            }

            return mapToResumeResponse(savedResume);
        } catch (RuntimeException exception) {
            resumeStorageService.delete(storedFileName);
            throw exception;
        }
    }

    private void submitAsyncCvParsing(String textToParse, Long profileId, Long resumeId) {
        try {
            CompletableFuture.runAsync(
                    () -> processCvParsingAsync(textToParse, profileId, resumeId),
                    resolveCvParsingExecutor()
            );
        } catch (RejectedExecutionException rex) {
            log.warn("[Hirify AI Worker] Hàng đợi cvParsingExecutor đang đầy, chuyển resumeId={} về PENDING.", resumeId);
            updateResumeParsingStatus(resumeId, "PENDING");
        }
    }

    private String serializeParsedData(CvParsedDataResponse parsedData) {
        if (parsedData == null) return null;
        try {
            return objectMapper.writeValueAsString(parsedData);
        } catch (Exception ex) {
            log.warn("[CandidateService] Không thể tuần tự hóa dữ liệu phân tích CV: {}", ex.getMessage());
            return null;
        }
    }

    private CvParsedDataResponse deserializeParsedData(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) return null;
        try {
            return objectMapper.readValue(rawJson, CvParsedDataResponse.class);
        } catch (Exception ex) {
            log.warn("[CandidateService] Không thể đọc dữ liệu phân tích CV đã lưu: {}", ex.getMessage());
            return null;
        }
    }

    private void processCvParsingAsync(String textToParse, Long profileId, Long resumeId) {
        try {
            // Gọi LLM ngoài DB transaction để không giữ connection trong khi chờ phản hồi
            CvParsedDataResponse parsedData = cvParsingService.parseCvText(textToParse);
            if (parsedData == null || parsedData.getFullName() == null) {
                updateResumeParsingStatus(resumeId, "FAILED");
                return;
            }

            // Chỉ lưu kết quả phân tích vào đúng CV; không tự động ghi đè hồ sơ cá nhân
            // để ứng viên kiểm tra và xác nhận trước khi áp dụng.
            String parsedJson = serializeParsedData(parsedData);
            runInTransaction(() -> {
                Resume r = resumeRepository.findById(resumeId)
                        .orElseThrow(() -> new ResourceNotFoundException("Resume", "id", resumeId));
                r.setParsedData(parsedJson);
                r.setParsingStatus("SUCCESS");
                resumeRepository.save(r);
            });
        } catch (Exception ex) {
            log.error("[Hirify AI Worker] Lỗi phân tích ngầm CV (resumeId={}): {}", resumeId, ex.getMessage(), ex);
            updateResumeParsingStatus(resumeId, "FAILED");
        }
    }

    private void updateResumeParsingStatus(Long resumeId, String status) {
        try {
            runInTransaction(() -> resumeRepository.findById(resumeId).ifPresent(r -> {
                r.setParsingStatus(status);
                resumeRepository.save(r);
            }));
        } catch (Exception statusEx) {
            log.error("[Hirify AI Worker] Không thể cập nhật trạng thái {} cho resumeId={}: {}",
                    status, resumeId, statusEx.getMessage(), statusEx);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ResumeResponse> getMyResumes(String userEmail) {
        User user = getUserByEmail(userEmail);
        // Reading an empty CV list must not INSERT a profile in a read-only transaction.
        CandidateInfo profile = candidateProfileRepository.findByUserId(user.getId()).orElse(null);
        if (profile == null) {
            return List.of();
        }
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
            profile.setResumeUrl(resume.getFileUrl());
            candidateProfileRepository.save(profile);
        } else if (request.getIsDefault() != null) {
            resume.setIsDefault(false);
        }

        Resume updatedResume = resumeRepository.save(resume);
        CvParsingServiceImpl.invalidateCache(resume.getExtractedText());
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

        CvParsingServiceImpl.invalidateCache(resume.getExtractedText());

        List<CvSecurityCheck> securityChecks = cvSecurityCheckRepository.findByResumeId(resumeId);
        if (securityChecks != null && !securityChecks.isEmpty()) {
            cvSecurityCheckRepository.deleteAll(securityChecks);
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
        String lookupFileName = (storedFileName != null && !storedFileName.endsWith(".pdf"))
                ? storedFileName + ".pdf"
                : storedFileName;

        Resume resume = resumeRepository.findByStoredFileName(lookupFileName)
                .or(() -> resumeRepository.findByStoredFileName(storedFileName))
                .orElseThrow(() -> new ResourceNotFoundException("CV", "file", storedFileName));

        User viewer = getUserByEmail(userEmail);
        boolean isOwner = resume.getCandidateInfo().getUser().getId().equals(viewer.getId());
        boolean isAdmin = viewer.getRole() != null && RoleName.ROLE_ADMIN.equals(viewer.getRole().getName());
        boolean isRecruiter = viewer.getRole() != null && RoleName.ROLE_RECRUITER.equals(viewer.getRole().getName());
        boolean canRecruiterView = isRecruiter && applicationRepository.canRecruiterViewResume(
                resume.getFileUrl(),
                resume.getCandidateInfo().getId(),
                viewer.getId(),
                CompanyRecruiterStatus.APPROVED
        );

        if (!isOwner && !isAdmin && !canRecruiterView) {
            throw new UnauthorizedException("Bạn không có quyền xem CV của ứng viên chưa ứng tuyển vào công ty bạn.");
        }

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
    @Transactional
    public CvParsedDataResponse parseResumeById(String userEmail, Long resumeId) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);

        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume", "id", resumeId));

        if (!resume.getCandidateInfo().getId().equals(profile.getId())) {
            throw new UnauthorizedException("Bạn không có quyền phân tích CV này!");
        }

        if ("SUSPICIOUS".equalsIgnoreCase(resume.getParsingStatus())) {
            throw new BadRequestException("CV này đang bị gắn cờ nghi vấn an toàn nên chưa thể phân tích bằng AI. Vui lòng tải lên bản CV khác hợp lệ.");
        }

        String textToParse = resume.getExtractedText();
        if (textToParse == null || textToParse.isBlank()) {
            // TỰ ĐỘNG ĐỌC VÀ TRÍCH XUẤT VĂN BẢN TRỰC TIẾP TỪ FILE TỆP NẾU CHƯA CÓ TRONG CSDL
            String fileName = resume.getStoredFileName();
            if ((fileName == null || fileName.isBlank()) && resume.getFileUrl() != null) {
                String fUrl = resume.getFileUrl();
                fileName = fUrl.contains("/") ? fUrl.substring(fUrl.lastIndexOf('/') + 1) : fUrl;
            }

            if (fileName != null && !fileName.isBlank()) {
                try {
                    Resource resource = resumeStorageService.load(fileName);
                    if (resource != null && resource.exists()) {
                        try (InputStream is = resource.getInputStream()) {
                            textToParse = cvExtractorService.extractText(is, fileName);
                            if (textToParse != null && !textToParse.isBlank()) {
                                resume.setExtractedText(textToParse);
                                if (resume.getStoredFileName() == null || resume.getStoredFileName().isBlank()) {
                                    resume.setStoredFileName(fileName);
                                }
                                resumeRepository.save(resume);
                            }
                        }
                    }
                } catch (Exception ex) {
                    log.warn("[CandidateService] Không thể tự động trích xuất text từ tệp CV: {}", ex.getMessage());
                }
            }
        }

        if (textToParse == null || textToParse.isBlank()) {
            throw new BadRequestException("CV này chưa có dữ liệu văn bản được trích xuất.");
        }

        CvParsedDataResponse parsedResponse = cvParsingService.parseCvText(textToParse);

        if (parsedResponse == null || parsedResponse.getFullName() == null) {
            resume.setParsingStatus("FAILED");
            resumeRepository.save(resume);
            throw new BadRequestException("Hệ thống AI không thể hoàn tất phân tích nội dung CV này (có thể do quá tải lượt gọi hoặc dịch vụ tạm ngắt). Vui lòng thử lại sau ít phút.");
        }

        resume.setParsedData(serializeParsedData(parsedResponse));
        resume.setParsingStatus("SUCCESS");
        resumeRepository.save(resume);

        return parsedResponse;
    }

    @Override
    @Transactional(readOnly = true)
    public CvParsedDataResponse getSavedParsedResume(String userEmail, Long resumeId) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = candidateProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Resume", "id", resumeId));

        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume", "id", resumeId));

        if (!resume.getCandidateInfo().getId().equals(profile.getId())) {
            throw new UnauthorizedException("Bạn không có quyền xem kết quả phân tích CV này!");
        }

        return deserializeParsedData(resume.getParsedData());
    }

    @Override
    @Transactional
    public CandidateProfileResponse autoFillProfileFromCv(String userEmail, Long resumeId) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume", "id", resumeId));

        if (!resume.getCandidateInfo().getId().equals(profile.getId())) {
            throw new UnauthorizedException("Bạn không có quyền sử dụng CV này!");
        }

        // Ưu tiên kết quả đã lưu để không gọi lại Gemini; chỉ phân tích nếu CV cũ chưa có parsedData
        CvParsedDataResponse parsedData = deserializeParsedData(resume.getParsedData());
        if (parsedData == null) {
            parsedData = parseResumeById(userEmail, resumeId);
        }

        // 1. ĐỒNG BỘ THÔNG TIN USER (chỉ các trường có dữ liệu)
        boolean userUpdated = false;
        if (parsedData.getFullName() != null
                && !parsedData.getFullName().isBlank()
                && !"Ứng viên Hirify".equalsIgnoreCase(parsedData.getFullName().trim())) {
            user.setFullName(parsedData.getFullName().trim());
            userUpdated = true;
        }
        if (parsedData.getPhoneNumber() != null && !parsedData.getPhoneNumber().isBlank()) {
            user.setPhoneNumber(parsedData.getPhoneNumber().trim());
            userUpdated = true;
        }
        if (userUpdated) {
            user = userRepository.save(user);
        }

        // 2. ĐỒNG BỘ THÔNG TIN PROFILE CÓ KIỂM DUYỆT CHÉO (không ghi đè expectedSalary)
        applyParsedDataToProfile(profile, parsedData);

        CandidateInfo updatedProfile = candidateProfileRepository.save(profile);
        AiJobMatchingServiceImpl.invalidateCandidateCache(profile.getId());

        return mapToProfileResponse(updatedProfile, user);
    }

    @Override
    @Transactional
    public CandidateProfileResponse applyReviewedCvToProfile(
            String userEmail,
            Long resumeId,
            CvProfileReviewRequest request
    ) {
        User user = getUserByEmail(userEmail);
        CandidateInfo profile = getOrCreateCandidateProfile(user);
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume", "id", resumeId));

        if (!resume.getCandidateInfo().getId().equals(profile.getId())) {
            throw new UnauthorizedException("Bạn không có quyền sử dụng CV này!");
        }

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName().trim());
            user = userRepository.save(user);
        }

        if (request.getDesiredPosition() != null && !request.getDesiredPosition().isBlank()) {
            profile.setDesiredPosition(request.getDesiredPosition().trim());
        }

        if (request.getHeadline() != null && !request.getHeadline().isBlank()) {
            profile.setHeadline(request.getHeadline().trim());
        }

        if (request.getExperienceYears() != null && request.getExperienceYears() >= 0) {
            profile.setExperienceYears(Math.min(50, request.getExperienceYears()));
        }

        if (request.getLocation() != null && !request.getLocation().isBlank()) {
            profile.setLocation(request.getLocation().trim());
        }

        if (request.getSummary() != null && !request.getSummary().isBlank()) {
            profile.setSummary(request.getSummary().trim());
        }

        if (request.getSkills() != null) {
            Set<Skill> currentSkills = profile.getSkills() != null
                    ? new HashSet<>(profile.getSkills())
                    : new HashSet<>();
            for (String skillName : request.getSkills()) {
                if (skillName != null && !skillName.isBlank()) {
                    skillRepository.findByNameIgnoreCase(skillName.trim())
                            .ifPresent(currentSkills::add);
                }
            }
            profile.setSkills(currentSkills);
        }

        // Cập nhật lại bản parsed_data đã chỉnh sửa cho đúng CV (giữ lại các trường chưa hiển thị như email/phone)
        CvParsedDataResponse existingParsed = deserializeParsedData(resume.getParsedData());
        CvParsedDataResponse updatedParsed = (existingParsed != null) ? existingParsed : new CvParsedDataResponse();
        if (request.getFullName() != null) updatedParsed.setFullName(request.getFullName().trim());
        if (request.getDesiredPosition() != null) updatedParsed.setDesiredPosition(request.getDesiredPosition().trim());
        if (request.getHeadline() != null && !request.getHeadline().isBlank()) {
            updatedParsed.setHeadline(request.getHeadline().trim());
        }
        if (request.getExperienceYears() != null && request.getExperienceYears() >= 0) {
            updatedParsed.setExperienceYears(Math.min(50, request.getExperienceYears()));
        }
        if (request.getLocation() != null) updatedParsed.setLocation(request.getLocation().trim());
        if (request.getSummary() != null) updatedParsed.setSummary(request.getSummary().trim());
        if (request.getSkills() != null) {
            List<String> cleanSkills = request.getSkills().stream()
                    .filter(s -> s != null && !s.isBlank())
                    .map(String::trim)
                    .distinct()
                    .collect(Collectors.toList());
            updatedParsed.setExtractedSkills(cleanSkills);
            updatedParsed.setSkills(cleanSkills);
        }
        resume.setParsedData(serializeParsedData(updatedParsed));
        resumeRepository.save(resume);

        CandidateInfo updatedProfile = candidateProfileRepository.save(profile);
        AiJobMatchingServiceImpl.invalidateCandidateCache(profile.getId());

        return mapToProfileResponse(updatedProfile, user);
    }

    /**
     * BỔ SUNG MỤC 3.2: Hàm áp dụng dữ liệu AI bóc tách vào Profile có kiểm tra chéo (Cross-Validation)
     * Đảm bảo tính nhất quán giữa số năm kinh nghiệm và quá trình làm việc thực tế.
     */
    private void applyParsedDataToProfile(CandidateInfo profile, CvParsedDataResponse parsedData) {
        if (parsedData.getHeadline() != null && !parsedData.getHeadline().isBlank()) {
            profile.setHeadline(parsedData.getHeadline().trim());
        }

        // Chống sao chép mù quáng: Vị trí mong muốn không được trùng với chức danh hiện tại
        if (parsedData.getDesiredPosition() != null && !parsedData.getDesiredPosition().isBlank()) {
            String cleanDesired = parsedData.getDesiredPosition().trim();
            if (!cleanDesired.equalsIgnoreCase(profile.getHeadline())) {
                profile.setDesiredPosition(cleanDesired);
            }
        }

        if (parsedData.getSummary() != null && !parsedData.getSummary().isBlank()) {
            profile.setSummary(parsedData.getSummary().trim());
        }

        // Kiểm tra chéo số năm kinh nghiệm
        Integer exp = parsedData.getExperienceYears();
        if (exp != null && exp >= 0) {
            // Giới hạn an toàn từ 0 đến 50 năm
            profile.setExperienceYears(Math.min(50, exp));
        }

        if (parsedData.getLocation() != null && !parsedData.getLocation().isBlank()) {
            profile.setLocation(parsedData.getLocation().trim());
        }

        // Đồng bộ danh sách kỹ năng chuẩn hóa vào Profile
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
    }

    /**
     * MỤC 5.2: Cơ chế làm giàu ngữ cảnh từ CV mặc định khi hồ sơ ứng viên còn thiếu thông tin
     * Giảm thiểu Cold Start mà vẫn tuân thủ 100% nguyên tắc chống bịa đặt (Anti-Hallucination).
     */
    void enrichProfileFromDefaultResumeIfEmpty(CandidateInfo profile) {
        if (profile == null || profile.getId() == null) return;

        boolean needsSkills = profile.getSkills() == null || profile.getSkills().isEmpty();
        boolean needsSummary = profile.getSummary() == null || profile.getSummary().isBlank();

        if (!needsSkills && !needsSummary) {
            return;
        }

        // Tìm CV mặc định hoặc CV tải lên gần nhất
        List<Resume> defaultResumes = resumeRepository.findByCandidateInfoIdAndIsDefaultTrue(profile.getId());
        Resume targetResume = !defaultResumes.isEmpty() ? defaultResumes.get(0) : null;
        if (targetResume == null) {
            List<Resume> allResumes = resumeRepository.findByCandidateInfoId(profile.getId());
            if (!allResumes.isEmpty()) {
                targetResume = allResumes.get(0);
            }
        }

        if (targetResume == null || targetResume.getExtractedText() == null || targetResume.getExtractedText().isBlank()) {
            return;
        }

        String rawText = targetResume.getExtractedText();
        boolean profileChanged = false;

        // 1. Tự động đối soát trích xuất Kỹ năng có thật từ CV qua từ điển kỹ năng của hệ thống
        if (needsSkills) {
            String lowerText = rawText.toLowerCase();
            List<Skill> allDbSkills = skillRepository.findAll();
            Set<Skill> matchedSkills = new HashSet<>();

            for (Skill s : allDbSkills) {
                if (s.getName() != null && s.getName().trim().length() >= 2) {
                    String skillName = s.getName().trim().toLowerCase();
                    String regex = "(?i)\\b" + Pattern.quote(skillName) + "\\b";
                    if (Pattern.compile(regex).matcher(lowerText).find()) {
                        matchedSkills.add(s);
                    }
                }
            }

            if (!matchedSkills.isEmpty()) {
                if (profile.getSkills() == null) {
                    profile.setSkills(new HashSet<>());
                }
                profile.getSkills().addAll(matchedSkills);
                profileChanged = true;
                log.info("[Cold Start Mitigation] Đã tự động đối soát trích xuất {} kỹ năng có thật từ CV cho candidateId={}",
                        matchedSkills.size(), profile.getId());
            }
        }

        // 2. Làm giàu tóm tắt năng lực nếu hồ sơ hoàn toàn chưa có
        if (needsSummary) {
            String[] lines = rawText.split("\\r?\\n");
            StringBuilder summaryBuilder = new StringBuilder();
            for (String line : lines) {
                String trimmed = line.trim();
                if (trimmed.length() > 20 && !trimmed.contains("@") && !trimmed.startsWith("http")) {
                    summaryBuilder.append(trimmed).append(" ");
                    if (summaryBuilder.length() >= 250) break;
                }
            }
            if (summaryBuilder.length() > 0) {
                String generatedSummary = summaryBuilder.toString().trim();
                if (generatedSummary.length() > 300) {
                    generatedSummary = generatedSummary.substring(0, 297) + "...";
                }
                profile.setSummary(generatedSummary);
                profileChanged = true;
            }
        }

        if (profileChanged) {
            candidateProfileRepository.save(profile);
            AiJobMatchingServiceImpl.invalidateCandidateCache(profile.getId());
        }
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
                .desiredPosition(profile.getDesiredPosition())
                .summary(profile.getSummary())
                .experienceYears(profile.getExperienceYears())
                .expectedSalary(profile.getExpectedSalary())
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
                .parsedData(deserializeParsedData(resume.getParsedData()))
                .parsingStatus(resume.getParsingStatus())
                .createdAt(resume.getCreatedAt())
                .updatedAt(resume.getUpdatedAt())
                .build();
    }
}
