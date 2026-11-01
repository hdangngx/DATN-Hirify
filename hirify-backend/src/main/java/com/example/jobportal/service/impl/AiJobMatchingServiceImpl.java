package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.response.*;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.AiJobMatchingService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.*;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.http.converter.StringHttpMessageConverter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class AiJobMatchingServiceImpl implements AiJobMatchingService {

    private static final double SKILL_WEIGHT = 0.40;
    private static final double AI_CONTEXT_WEIGHT = 0.30;
    private static final double LOCATION_WEIGHT = 0.15;
    private static final double EXPERIENCE_WEIGHT = 0.15;

    @Value("${ai.gemini.api-key:}")
    private String apiKey;

    @Value("${ai.gemini.model:gemini-3.5-flash-lite}")
    private String primaryModel;

    @Value("${ai.gemini.fallback-models:gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite}")
    private String fallbackModelsStr;

    @Value("${ai.matching.strategy:BOTH}")
    private String matchingStrategy;

    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final JobRepository jobRepository;
    private final CompanyRecruiterRepository companyRecruiterRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private final RestClient client = RestClient.builder()
            .requestFactory(new SimpleClientHttpRequestFactory() {{
                setConnectTimeout(8000);
                setReadTimeout(20000);
            }})
            .messageConverters(converters ->
                    converters.add(0, new StringHttpMessageConverter(StandardCharsets.UTF_8))
            )
            .build();

    /**
     * Cơ chế tự động giải quyết API Key an toàn: nạp từ @Value, System Property hoặc OS Environment
     */
    private String resolveApiKey() {
        String key = apiKey != null ? apiKey.trim().replace("\"", "").replace("*", "") : "";
        if (key.isEmpty()) {
            String prop = System.getProperty("GEMINI_API_KEY");
            if (prop != null && !prop.isBlank()) {
                key = prop.trim().replace("\"", "").replace("*", "");
            }
        }
        if (key.isEmpty()) {
            String env = System.getenv("GEMINI_API_KEY");
            if (env != null && !env.isBlank()) {
                key = env.trim().replace("\"", "").replace("*", "");
            }
        }
        return key;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobRecommendationResponse> getRecommendedJobs(String userEmail, int page, int size) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));

        CandidateInfo candidateInfo = candidateProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> CandidateInfo.builder().user(user).skills(new HashSet<>()).build());

        List<Job> publishedJobs = jobRepository.findByStatus(JobStatus.PUBLISHED, Pageable.unpaged()).getContent();

        List<JobRecommendationResponse> recommendations = publishedJobs.stream()
                .map(job -> calculateMatching(candidateInfo, job))
                .sorted(Comparator.comparingInt(JobRecommendationResponse::getMatchScore).reversed())
                .collect(Collectors.toList());

        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? 10 : size;
        int start = Math.min(safePage * safeSize, recommendations.size());
        int end = Math.min(start + safeSize, recommendations.size());

        List<JobRecommendationResponse> pagedList = recommendations.subList(start, end);
        Pageable pageable = PageRequest.of(safePage, safeSize);

        return new PageImpl<>(pagedList, pageable, recommendations.size());
    }

    @Override
    @Transactional(readOnly = true)
    public JobRecommendationResponse getJobMatchDetail(String userEmail, Long jobId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));

        CandidateInfo candidateInfo = candidateProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> CandidateInfo.builder().user(user).skills(new HashSet<>()).build());

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        return calculateMatching(candidateInfo, job);
    }

    // =========================================================================
    // BƯỚC 2.4: THIẾT LẬP GỢI Ý ỨNG VIÊN PHÙ HỢP CHO NHÀ TUYỂN DỤNG
    // =========================================================================
    @Override
    @Transactional(readOnly = true)
    public Page<CandidateRecommendationResponse> getRecommendedCandidatesForJob(
            String recruiterEmail, Long companyId, Long jobId, int page, int size) {

        // 1. Kiểm tra quyền truy cập công ty của Recruiter
        User recruiter = userRepository.findByEmail(recruiterEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", recruiterEmail));

        CompanyRecruiter membership = companyRecruiterRepository
                .findByRecruiter_IdAndCompany_Id(recruiter.getId(), companyId)
                .orElseThrow(() -> new UnauthorizedException("Bạn không thuộc công ty này!"));

        if (membership.getStatus() != CompanyRecruiterStatus.APPROVED) {
            throw new UnauthorizedException("Tài khoản HR chưa được phê duyệt quản lý công ty!");
        }

        // 2. Lấy thông tin bài đăng
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        if (job.getCompany() == null || !job.getCompany().getId().equals(companyId)) {
            throw new UnauthorizedException("Tin tuyển dụng không thuộc công ty này!");
        }

        // 3. Lấy tất cả các ứng viên trong hệ thống
        List<CandidateInfo> candidates = candidateProfileRepository.findAll();

        // 4. Đánh giá thuật toán AI Matching cho từng ứng viên với bài đăng
        List<CandidateRecommendationResponse> recommendations = candidates.stream()
                .map(cand -> {
                    JobRecommendationResponse matchResult = calculateMatching(cand, job);
                    return CandidateRecommendationResponse.builder()
                            .candidate(mapToCandidateProfileResponse(cand))
                            .matchScore(matchResult.getMatchScore())
                            .matchReasons(matchResult.getMatchReasons())
                            .skillMatchScore(matchResult.getSkillMatchScore())
                            .locationMatchScore(matchResult.getLocationMatchScore())
                            .experienceMatchScore(matchResult.getExperienceMatchScore())
                            .titleCategoryMatchScore(matchResult.getTitleCategoryMatchScore())
                            .build();
                })
                .sorted(Comparator.comparingInt(CandidateRecommendationResponse::getMatchScore).reversed())
                .collect(Collectors.toList());

        // 5. Phân trang
        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? 10 : size;
        int start = Math.min(safePage * safeSize, recommendations.size());
        int end = Math.min(start + safeSize, recommendations.size());

        List<CandidateRecommendationResponse> pagedList = recommendations.subList(start, end);
        Pageable pageable = PageRequest.of(safePage, safeSize);

        return new PageImpl<>(pagedList, pageable, recommendations.size());
    }

    private CandidateProfileResponse mapToCandidateProfileResponse(CandidateInfo candidate) {
        User user = candidate.getUser();
        Set<SkillResponse> skillResponses = (candidate.getSkills() != null && !candidate.getSkills().isEmpty())
                ? candidate.getSkills().stream()
                .map(s -> SkillResponse.builder()
                        .id(s.getId())
                        .name(s.getName())
                        .category(s.getCategory())
                        .build())
                .collect(Collectors.toSet())
                : new HashSet<>();

        return CandidateProfileResponse.builder()
                .id(candidate.getId())
                .userId(user != null ? user.getId() : null)
                .fullName(user != null ? user.getFullName() : null)
                .email(user != null ? user.getEmail() : null)
                .phoneNumber(user != null ? user.getPhoneNumber() : null)
                .location(candidate.getLocation())
                .headline(candidate.getHeadline())
                .desiredPosition(candidate.getDesiredPosition())
                .summary(candidate.getSummary())
                .experienceYears(candidate.getExperienceYears())
                .resumeUrl(candidate.getResumeUrl())
                .portfolioUrl(candidate.getPortfolioUrl())
                .skills(skillResponses)
                .build();
    }

    private JobRecommendationResponse calculateMatching(CandidateInfo candidate, Job job) {
        if ("LLM_PROMPTING".equalsIgnoreCase(matchingStrategy)) {
            JobRecommendationResponse llmResult = calculateMatchingByLlmPrompting(candidate, job);
            if (llmResult != null) {
                return llmResult;
            }
            return calculateMatchingByHybrid(candidate, job);
        } else if ("BOTH".equalsIgnoreCase(matchingStrategy) || "COMBINED".equalsIgnoreCase(matchingStrategy)) {
            JobRecommendationResponse hybridResult = calculateMatchingByHybrid(candidate, job);
            JobRecommendationResponse llmResult = calculateMatchingByLlmPrompting(candidate, job);
            if (llmResult == null) {
                return hybridResult;
            }
            return combineMatchingResults(hybridResult, llmResult);
        }
        return calculateMatchingByHybrid(candidate, job);
    }

    private JobRecommendationResponse combineMatchingResults(JobRecommendationResponse hybrid, JobRecommendationResponse llm) {
        int combinedMatchScore = (int) Math.round((hybrid.getMatchScore() + llm.getMatchScore()) / 2.0);
        List<String> combinedReasons = new ArrayList<>(hybrid.getMatchReasons());
        if (llm.getMatchReasons() != null) {
            for (String reason : llm.getMatchReasons()) {
                if (!combinedReasons.contains(reason)) {
                    combinedReasons.add(reason);
                }
            }
        }

        return JobRecommendationResponse.builder()
                .job(hybrid.getJob())
                .matchScore(combinedMatchScore)
                .matchReasons(combinedReasons)
                .skillMatchScore(roundTwoDecimals((hybrid.getSkillMatchScore() + llm.getSkillMatchScore()) / 2.0))
                .titleCategoryMatchScore(roundTwoDecimals((hybrid.getTitleCategoryMatchScore() + llm.getTitleCategoryMatchScore()) / 2.0))
                .locationMatchScore(roundTwoDecimals((hybrid.getLocationMatchScore() + llm.getLocationMatchScore()) / 2.0))
                .experienceMatchScore(roundTwoDecimals((hybrid.getExperienceMatchScore() + llm.getExperienceMatchScore()) / 2.0))
                .build();
    }

    private JobRecommendationResponse calculateMatchingByHybrid(CandidateInfo candidate, Job job) {
        List<String> matchReasons = new ArrayList<>();

        Set<String> candidateSkillNames = candidate.getSkills() == null ? new HashSet<>() :
                candidate.getSkills().stream()
                        .map(s -> normalizeText(s.getName()))
                        .filter(s -> !s.isBlank())
                        .collect(Collectors.toSet());

        String candLocation = normalizeText(candidate.getLocation() != null ? candidate.getLocation() : "");
        int candidateExp = candidate.getExperienceYears() != null ? candidate.getExperienceYears() : 0;
        String candidateTarget = normalizeText(
                (candidate.getDesiredPosition() != null && !candidate.getDesiredPosition().isBlank())
                        ? candidate.getDesiredPosition()
                        : (candidate.getHeadline() != null ? candidate.getHeadline() : "")
        );

        String jobTitle = normalizeText(job.getTitle() != null ? job.getTitle() : "");
        Set<String> jobSkillNames = job.getSkills() == null ? new HashSet<>() :
                job.getSkills().stream()
                        .map(s -> normalizeText(s.getName()))
                        .filter(s -> !s.isBlank())
                        .collect(Collectors.toSet());

        String jobLocation = normalizeText(job.getLocation() != null ? job.getLocation() : "");
        String jobLevel = job.getLevel() != null ? job.getLevel().trim().toUpperCase() : "";

        double skillScore = 100.0;
        if (!jobSkillNames.isEmpty()) {
            Set<String> matchedSkills = new HashSet<>(candidateSkillNames);
            matchedSkills.retainAll(jobSkillNames);
            int matchedCount = matchedSkills.size();
            int totalRequired = jobSkillNames.size();
            skillScore = Math.min(100.0, ((double) matchedCount / totalRequired) * 100.0);
            if (matchedCount > 0) {
                matchReasons.add("Trùng khớp " + matchedCount + "/" + totalRequired + " kỹ năng yêu cầu (" +
                        String.join(", ", getOriginalSkillNames(matchedSkills, job.getSkills())) + ")");
            } else {
                matchReasons.add("Chưa ghi nhận kỹ năng trùng khớp trực tiếp với yêu cầu bài đăng");
            }
        } else {
            matchReasons.add("Công việc không yêu cầu kỹ năng bắt buộc cụ thể");
        }

        double titleCategoryScore = 50.0;
        if (!candidateTarget.isBlank() && !jobTitle.isBlank()) {
            if (candidateTarget.equalsIgnoreCase(jobTitle)) {
                titleCategoryScore = 100.0;
                matchReasons.add("Vị trí mong muốn khớp hoàn toàn với tiêu đề công việc");
            } else if (jobTitle.contains(candidateTarget) || candidateTarget.contains(jobTitle)) {
                titleCategoryScore = 85.0;
                matchReasons.add("Tiêu đề công việc sát với vị trí chuyên môn mong muốn của bạn");
            } else {
                Set<String> targetWords = new HashSet<>(Arrays.asList(candidateTarget.split("\\s+")));
                Set<String> jobWords = new HashSet<>(Arrays.asList(jobTitle.split("\\s+")));
                targetWords.retainAll(jobWords);
                if (!targetWords.isEmpty()) {
                    titleCategoryScore = 65.0;
                    matchReasons.add("Chứa các từ khóa chuyên môn tương đồng với vị trí ứng tuyển");
                } else {
                    titleCategoryScore = 40.0;
                }
            }
        }

        double aiContextScore = evaluateContextWithGemini(candidate, job);

        double locationScore = 50.0;
        if (!candLocation.isBlank() && !jobLocation.isBlank()) {
            if (candLocation.equalsIgnoreCase(jobLocation) || jobLocation.contains(candLocation) || candLocation.contains(jobLocation)) {
                locationScore = 100.0;
                matchReasons.add("Địa điểm làm việc phù hợp tại " + job.getLocation());
            } else if (jobLocation.contains("remote") || candLocation.contains("remote")) {
                locationScore = 90.0;
                matchReasons.add("Công việc hỗ trợ hình thức làm việc từ xa (Remote)");
            } else {
                locationScore = 30.0;
            }
        } else {
            locationScore = 70.0;
        }

        double expScore = 80.0;
        if (jobLevel.contains("JUNIOR") || jobLevel.contains("INTERN")) {
            expScore = candidateExp <= 2 ? 100.0 : 85.0;
            if (expScore == 100.0) matchReasons.add("Cấp bậc công việc (" + job.getLevel() + ") phù hợp với số năm kinh nghiệm");
        } else if (jobLevel.contains("MIDDLE") || jobLevel.contains("SENIOR")) {
            if (candidateExp >= 2) {
                expScore = 100.0;
                matchReasons.add("Kinh nghiệm tích lũy (" + candidateExp + " năm) đáp ứng tốt yêu cầu vị trí " + job.getLevel());
            } else {
                expScore = 50.0;
            }
        }

        double combinedTitleScore = (titleCategoryScore + aiContextScore) / 2.0;

        double totalWeightedScore = (skillScore * SKILL_WEIGHT) +
                (aiContextScore * AI_CONTEXT_WEIGHT) +
                (locationScore * LOCATION_WEIGHT) +
                (expScore * EXPERIENCE_WEIGHT);

        int finalMatchScore = (int) Math.round(totalWeightedScore);

        return JobRecommendationResponse.builder()
                .job(mapToJobResponse(job))
                .matchScore(finalMatchScore)
                .matchReasons(matchReasons)
                .skillMatchScore(roundTwoDecimals(skillScore))
                .titleCategoryMatchScore(roundTwoDecimals(combinedTitleScore))
                .locationMatchScore(roundTwoDecimals(locationScore))
                .experienceMatchScore(roundTwoDecimals(expScore))
                .build();
    }

    private double evaluateContextWithGemini(CandidateInfo candidate, Job job) {
        String cleanKey = resolveApiKey();
        if (cleanKey.isEmpty()) return 70.0;

        try {
            String prompt = """
                    Bạn là chuyên gia Tuyển dụng AI. Hãy đánh giá độ phù hợp ngữ cảnh giữa Ứng viên và Công việc (Thang điểm 0 - 100).
                    ỨNG VIÊN: Headline: %s | Tóm tắt: %s | Số năm KN: %d
                    CÔNG VIỆC: Tiêu đề: %s | Yêu cầu: %s | Cấp bậc: %s
                    YÊU CẦU: CHỈ TRẢ VỀ MỘT SỐ NGUYÊN DUY NHẤT TỪ 0 ĐẾN 100, KHÔNG KÈM CHỮ HOẶC GIẢI THÍCH.
                    """.formatted(
                    candidate.getHeadline() != null ? candidate.getHeadline() : "",
                    candidate.getSummary() != null ? candidate.getSummary() : "",
                    candidate.getExperienceYears() != null ? candidate.getExperienceYears() : 0,
                    job.getTitle(), job.getRequirements(), job.getLevel()
            );

            String responseText = callGeminiRaw(prompt, cleanKey);
            if (responseText != null) {
                String cleanNumber = responseText.replaceAll("[^0-9]", "");
                if (!cleanNumber.isBlank()) {
                    int score = Integer.parseInt(cleanNumber);
                    return Math.min(100, Math.max(0, score));
                }
            }
        } catch (Exception e) {
            log.debug("[AI Context Error] Fallback điểm ngữ cảnh: {}", e.getMessage());
        }
        return 70.0;
    }

    private JobRecommendationResponse calculateMatchingByLlmPrompting(CandidateInfo candidate, Job job) {
        String cleanKey = resolveApiKey();
        if (cleanKey.isEmpty()) return null;

        try {
            String prompt = buildLlmPromptingPrompt(candidate, job);
            String rawJson = callGeminiRaw(prompt, cleanKey);
            if (rawJson == null || rawJson.isBlank()) return null;

            String cleanJson = rawJson.trim();
            if (cleanJson.startsWith("```json")) cleanJson = cleanJson.substring(7);
            if (cleanJson.startsWith("```")) cleanJson = cleanJson.substring(3);
            if (cleanJson.endsWith("```")) cleanJson = cleanJson.substring(0, cleanJson.length() - 3);
            cleanJson = cleanJson.trim();

            JsonNode root = objectMapper.readTree(cleanJson);
            int matchScore = root.path("matchScore").asInt(75);

            List<String> matchReasons = new ArrayList<>();
            JsonNode reasonsNode = root.path("matchReasons");
            if (reasonsNode.isArray()) {
                for (JsonNode r : reasonsNode) {
                    matchReasons.add(r.asText());
                }
            }

            double skillMatch = root.path("skillMatchScore").asDouble(80.0);
            double locationMatch = root.path("locationMatchScore").asDouble(80.0);
            double expMatch = root.path("experienceMatchScore").asDouble(80.0);
            double titleCategoryMatch = root.path("titleCategoryMatchScore").asDouble(80.0);

            return JobRecommendationResponse.builder()
                    .job(mapToJobResponse(job))
                    .matchScore(matchScore)
                    .matchReasons(matchReasons)
                    .skillMatchScore(roundTwoDecimals(skillMatch))
                    .locationMatchScore(roundTwoDecimals(locationMatch))
                    .experienceMatchScore(roundTwoDecimals(expMatch))
                    .titleCategoryMatchScore(roundTwoDecimals(titleCategoryMatch))
                    .build();
        } catch (Exception e) {
            log.error("[LLM Prompting Error] Lỗi khi xử lý kịch bản LLM: {}", e.getMessage());
            return null;
        }
    }

    private String buildLlmPromptingPrompt(CandidateInfo candidate, Job job) {
        String candidateSkillsStr = candidate.getSkills() == null ? "" :
                candidate.getSkills().stream().map(Skill::getName).collect(Collectors.joining(", "));
        String jobSkillsStr = job.getSkills() == null ? "" :
                job.getSkills().stream().map(Skill::getName).collect(Collectors.joining(", "));

        return """
                Bạn là Hệ thống AI Phân tích & Đánh giá mức độ Phù hợp Tuyển dụng (Hirify AI Matching Engine).
                Hãy so sánh chi tiết giữa Hồ sơ Ứng viên và Bài đăng Tuyển dụng bên dưới:
                
                THÔNG TIN ỨNG VIÊN:
                - Chức danh / Headline: %s
                - Vị trí mong muốn: %s
                - Tóm tắt năng lực: %s
                - Số năm kinh nghiệm: %d năm
                - Địa điểm cư trú: %s
                - Danh sách kỹ năng: [%s]
                
                THÔNG TIN CÔNG VIỆC:
                - Tiêu đề công việc: %s
                - Yêu cầu công việc: %s
                - Cấp bậc yêu cầu: %s
                - Địa điểm làm việc: %s
                - Danh sách kỹ năng yêu cầu: [%s]
                
                YÊU CẦU ĐẦU RA (STRICTLY JSON ONLY):
                Hãy trả về MỘT CHUỖI JSON DUY NHẤT (không markdown, không câu dẫn) với các trường:
                {
                  "matchScore": <Số nguyên 0 - 100 thể hiện tổng điểm>,
                  "matchReasons": [<Mảng 2-4 chuỗi lý do ngắn gọn phù hợp>],
                  "skillMatchScore": <Số thực 0.0 - 100.0 điểm khớp kỹ năng>,
                  "titleCategoryMatchScore": <Số thực 0.0 - 100.0 điểm khớp vị trí/chuyên môn>,
                  "locationMatchScore": <Số thực 0.0 - 100.0 điểm khớp địa điểm>,
                  "experienceMatchScore": <Số thực 0.0 - 100.0 điểm khớp kinh nghiệm/cấp bậc>
                }
                """.formatted(
                candidate.getHeadline() != null ? candidate.getHeadline() : "",
                candidate.getDesiredPosition() != null ? candidate.getDesiredPosition() : "",
                candidate.getSummary() != null ? candidate.getSummary() : "",
                candidate.getExperienceYears() != null ? candidate.getExperienceYears() : 0,
                candidate.getLocation() != null ? candidate.getLocation() : "",
                candidateSkillsStr,
                job.getTitle(), job.getRequirements(), job.getLevel(), job.getLocation(), jobSkillsStr
        );
    }

    private String callGeminiRaw(String prompt, String key) {
        List<String> models = buildModelChain();
        Map<String, Object> body = Map.of(
                "contents", List.of(
                        Map.of("role", "user", "parts", List.of(Map.of("text", prompt)))
                )
        );

        for (String model : models) {
            try {
                URI uri = URI.create("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + key);
                JsonNode response = client.post()
                        .uri(uri)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(JsonNode.class);

                if (response != null) {
                    JsonNode parts = response.path("candidates").path(0).path("content").path("parts");
                    if (parts.isArray() && parts.size() > 0) {
                        return parts.get(0).path("text").asText();
                    }
                }
            } catch (Exception e) {
                log.debug("[Gemini Model Call Failed] Model {}: {}", model, e.getMessage());
            }
        }
        return null;
    }

    private List<String> buildModelChain() {
        List<String> models = new ArrayList<>();
        if (primaryModel != null && !primaryModel.isBlank()) {
            models.add(primaryModel.trim());
        }
        if (fallbackModelsStr != null && !fallbackModelsStr.isBlank()) {
            for (String f : fallbackModelsStr.split(",")) {
                String clean = f.trim();
                if (!clean.isEmpty() && !models.contains(clean)) {
                    models.add(clean);
                }
            }
        }
        return models;
    }

    private Set<String> getOriginalSkillNames(Set<String> normalizedMatched, Set<Skill> jobSkills) {
        if (jobSkills == null) return Collections.emptySet();
        return jobSkills.stream()
                .filter(s -> normalizedMatched.contains(normalizeText(s.getName())))
                .map(Skill::getName)
                .collect(Collectors.toSet());
    }

    private String normalizeText(String text) {
        if (text == null || text.isBlank()) return "";
        String normalized = Normalizer.normalize(text.trim().toLowerCase(), Normalizer.Form.NFC);
        return Pattern.compile("\\p{InCombiningDiacriticalMarks}+").matcher(normalized).replaceAll("");
    }

    private double roundTwoDecimals(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    private JobResponse mapToJobResponse(Job job) {
        Set<SkillResponse> skills = job.getSkills() == null ? new HashSet<>() :
                job.getSkills().stream()
                        .map(s -> SkillResponse.builder().id(s.getId()).name(s.getName()).category(s.getCategory()).build())
                        .collect(Collectors.toSet());

        CompanyDTO companyDTO = job.getCompany() == null ? null : CompanyDTO.builder()
                .id(job.getCompany().getId())
                .name(job.getCompany().getName())
                .logoUrl(job.getCompany().getLogoUrl())
                .website(job.getCompany().getWebsite())
                .address(job.getCompany().getAddress())
                .description(job.getCompany().getDescription())
                .companySize(job.getCompany().getCompanySize())
                .build();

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
                .company(companyDTO)
                .skills(skills)
                .createdAt(job.getCreatedAt())
                .updatedAt(job.getUpdatedAt())
                .build();
    }
}