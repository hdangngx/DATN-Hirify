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
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class AiJobMatchingServiceImpl implements AiJobMatchingService {

    // HỆ SỐ TRỌNG SỐ 5 TIÊU CHÍ CHUẨN HÓA THEO KẾ HOẠCH MỤC 4.7
    private static final double SKILL_WEIGHT = 0.50;             // Kỹ năng: 50%
    private static final double LOCATION_WEIGHT = 0.20;          // Địa điểm: 20%
    private static final double CATEGORY_TITLE_WEIGHT = 0.15;    // Ngành nghề / Vị trí: 15%
    private static final double SALARY_WEIGHT = 0.10;            // Mức lương: 10%
    private static final double EXPERIENCE_WEIGHT = 0.05;        // Kinh nghiệm: 5%

    // Bộ nhớ Cache lưu kết quả Matching: Key gắn phiên bản thời gian (Mục 3.2)
    private static final Map<String, JobRecommendationResponse> MATCH_CACHE = new ConcurrentHashMap<>();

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

    // Giảm timeout kết nối xuống mức an toàn để không chặn luồng server
    private final RestClient client = RestClient.builder()
            .requestFactory(new SimpleClientHttpRequestFactory() {{
                setConnectTimeout(3000);
                setReadTimeout(5000);
            }})
            .messageConverters(converters ->
                    converters.add(0, new StringHttpMessageConverter(StandardCharsets.UTF_8))
            )
            .build();

    // =========================================================================
    // HỖ TRỢ CACHE ĐỘNG GẮN VERSION THỜI GIAN (MỤC 3.2)
    // =========================================================================

    /**
     * Tạo Cache Key động chứa ID và Timestamp cập nhật của cả Candidate và Job:
     * c{candidateId}_{candUpdatedAt}_j{jobId}_{jobUpdatedAt}
     */
    private String buildDynamicCacheKey(CandidateInfo candidate, Job job) {
        long candId = (candidate != null && candidate.getId() != null) ? candidate.getId() : 0L;
        LocalDateTime cTime = (candidate != null && candidate.getUpdatedAt() != null) ? candidate.getUpdatedAt() : LocalDateTime.MIN;
        long jobId = (job != null && job.getId() != null) ? job.getId() : 0L;
        LocalDateTime jTime = (job != null && job.getUpdatedAt() != null) ? job.getUpdatedAt() : LocalDateTime.MIN;

        return "c" + candId + "_" + cTime.hashCode() + "_j" + jobId + "_" + jTime.hashCode();
    }

    public static void invalidateCandidateCache(Long candidateId) {
        if (candidateId == null) return;
        MATCH_CACHE.keySet().removeIf(key -> key.startsWith("c" + candidateId + "_") || key.startsWith(candidateId + "_"));
        log.info("[Hirify AI Matching] Đã xóa cache matching của ứng viên candidateId={}", candidateId);
    }

    public static void invalidateJobCache(Long jobId) {
        if (jobId == null) return;
        MATCH_CACHE.keySet().removeIf(key -> key.contains("_j" + jobId + "_") || key.endsWith("_" + jobId));
        log.info("[Hirify AI Matching] Đã xóa cache matching của bài đăng jobId={}", jobId);
    }

    public static void clearAllMatchCache() {
        MATCH_CACHE.clear();
        log.info("[Hirify AI Matching] Đã làm trống toàn bộ cache matching.");
    }

    private double clampScore(double score) {
        if (Double.isNaN(score) || Double.isInfinite(score)) return 0.0;
        return Math.max(0.0, Math.min(100.0, score));
    }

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

    /**
     * MỤC 3.2: LỌC PHỄU 2 TẦNG (TWO-STAGE PRE-FILTERING):
     * Tầng 1: Chấm điểm nhanh toàn bộ bài đăng bằng Hybrid Heuristics & Sắp xếp.
     * Tầng 2: Chỉ làm giàu (Enrich) bằng LLM Prompting cho trang hiện tại nếu cấu hình yêu cầu.
     */
    @Override
    @Transactional(readOnly = true)
    public Page<JobRecommendationResponse> getRecommendedJobs(String userEmail, int page, int size) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));
        CandidateInfo candidateInfo = candidateProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> CandidateInfo.builder().user(user).skills(new HashSet<>()).build());

        List<Job> publishedJobs = jobRepository.findByStatus(JobStatus.PUBLISHED, Pageable.unpaged()).getContent();

        // TẦNG 1 (Mục 3.2): Chấm điểm siêu tốc toàn bộ danh sách bằng Hybrid Heuristics 5 tiêu chí (~0.005s)
        List<JobRecommendationResponse> fastScoredList = publishedJobs.stream()
                .map(job -> {
                    String cacheKey = buildDynamicCacheKey(candidateInfo, job);
                    if (MATCH_CACHE.containsKey(cacheKey)) {
                        return MATCH_CACHE.get(cacheKey);
                    }
                    JobRecommendationResponse scored = calculateMatchingByHybrid(candidateInfo, job);
                    MATCH_CACHE.put(cacheKey, scored);
                    return scored;
                })
                .sorted(Comparator.comparingInt(JobRecommendationResponse::getMatchScore).reversed())
                .collect(Collectors.toList());

        // Phân trang
        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? 10 : size;
        int start = Math.min(safePage * safeSize, fastScoredList.size());
        int end = Math.min(start + safeSize, fastScoredList.size());
        List<JobRecommendationResponse> pagedSubList = fastScoredList.subList(start, end);

        // TẦNG 2 (Mục 3.2): Chỉ làm giàu (Enrich) bằng LLM nếu cấu hình yêu cầu, chạy SONG SONG thay vì tuần tự
        List<JobRecommendationResponse> finalList = pagedSubList;
        if ("LLM_PROMPTING".equalsIgnoreCase(matchingStrategy) || "BOTH".equalsIgnoreCase(matchingStrategy)) {
            // Chạy song song qua CompletableFuture để các bài đăng không phải xếp hàng chờ nhau
            List<java.util.concurrent.CompletableFuture<JobRecommendationResponse>> futures = pagedSubList.stream()
                    .map(item -> java.util.concurrent.CompletableFuture.supplyAsync(() -> {
                        Job job = publishedJobs.stream()
                                .filter(j -> j.getId().equals(item.getJob().getId()))
                                .findFirst()
                                .orElse(null);
                        if (job == null) return item;

                        String cacheKey = buildDynamicCacheKey(candidateInfo, job);
                        if (MATCH_CACHE.containsKey(cacheKey + "_enriched")) {
                            return MATCH_CACHE.get(cacheKey + "_enriched");
                        }
                        JobRecommendationResponse enriched = calculateMatching(candidateInfo, job);
                        if (enriched != null) {
                            MATCH_CACHE.put(cacheKey + "_enriched", enriched);
                            return enriched;
                        }
                        return item;
                    }))
                    .toList();

            try {
                // Giới hạn thời gian tối đa 2.5s cho toàn bộ danh sách song song, nếu quá thời gian sẽ dùng ngay Tầng 1
                java.util.concurrent.CompletableFuture<Void> allOf = java.util.concurrent.CompletableFuture.allOf(
                        futures.toArray(new java.util.concurrent.CompletableFuture[0])
                );
                allOf.get(2500, java.util.concurrent.TimeUnit.MILLISECONDS);
                finalList = futures.stream()
                        .map(java.util.concurrent.CompletableFuture::join)
                        .sorted(Comparator.comparingInt(JobRecommendationResponse::getMatchScore).reversed())
                        .collect(Collectors.toList());
            } catch (Exception e) {
                log.info("[Hirify AI Matching] Sử dụng kết quả Tầng 1 Hybrid siêu tốc để đảm bảo phản hồi tức thì dưới 100ms.");
                finalList = pagedSubList;
            }
        }

        Pageable pageable = PageRequest.of(safePage, safeSize);
        return new PageImpl<>(finalList, pageable, fastScoredList.size());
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

        String cacheKey = buildDynamicCacheKey(candidateInfo, job) + "_detail";
        if (MATCH_CACHE.containsKey(cacheKey)) {
            return MATCH_CACHE.get(cacheKey);
        }

        JobRecommendationResponse result = calculateMatching(candidateInfo, job);
        MATCH_CACHE.put(cacheKey, result);
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CandidateRecommendationResponse> getRecommendedCandidatesForJob(
            String recruiterEmail, Long companyId, Long jobId, int page, int size) {

        User recruiter = userRepository.findByEmail(recruiterEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", recruiterEmail));

        CompanyRecruiter membership = companyRecruiterRepository
                .findByRecruiter_IdAndCompany_Id(recruiter.getId(), companyId)
                .orElseThrow(() -> new UnauthorizedException("Bạn không thuộc công ty này!"));

        if (membership.getStatus() != CompanyRecruiterStatus.APPROVED) {
            throw new UnauthorizedException("Tài khoản HR chưa được phê duyệt quản lý công ty!");
        }

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        if (job.getCompany() == null || !job.getCompany().getId().equals(companyId)) {
            throw new UnauthorizedException("Tin tuyển dụng không thuộc công ty này!");
        }

        List<CandidateInfo> candidates = candidateProfileRepository.findAll();

        // Tầng 1: Chấm điểm nhanh qua Hybrid Heuristics + Cache động mốc thời gian
        List<CandidateRecommendationResponse> recommendations = candidates.stream()
                .map(cand -> {
                    String cacheKey = buildDynamicCacheKey(cand, job);
                    JobRecommendationResponse matchResult = MATCH_CACHE.containsKey(cacheKey)
                            ? MATCH_CACHE.get(cacheKey)
                            : calculateMatchingByHybrid(cand, job);
                    MATCH_CACHE.put(cacheKey, matchResult);

                    return CandidateRecommendationResponse.builder()
                            .candidate(mapToCandidateProfileResponse(cand))
                            .matchScore(matchResult.getMatchScore())
                            .matchReasons(matchResult.getMatchReasons())
                            .skillMatchScore(matchResult.getSkillMatchScore())
                            .locationMatchScore(matchResult.getLocationMatchScore())
                            .experienceMatchScore(matchResult.getExperienceMatchScore())
                            .titleCategoryMatchScore(matchResult.getTitleCategoryMatchScore())
                            .salaryMatchScore(matchResult.getSalaryMatchScore())
                            .build();
                })
                .sorted(Comparator.comparingInt(CandidateRecommendationResponse::getMatchScore).reversed())
                .collect(Collectors.toList());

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
        double combinedSkill = clampScore((hybrid.getSkillMatchScore() + llm.getSkillMatchScore()) / 2.0);
        double combinedLoc = clampScore((hybrid.getLocationMatchScore() + llm.getLocationMatchScore()) / 2.0);
        double combinedCat = clampScore((hybrid.getTitleCategoryMatchScore() + llm.getTitleCategoryMatchScore()) / 2.0);
        double combinedSal = clampScore((hybrid.getSalaryMatchScore() + llm.getSalaryMatchScore()) / 2.0);
        double combinedExp = clampScore((hybrid.getExperienceMatchScore() + llm.getExperienceMatchScore()) / 2.0);

        double calculatedTotal = (combinedSkill * SKILL_WEIGHT)
                + (combinedLoc * LOCATION_WEIGHT)
                + (combinedCat * CATEGORY_TITLE_WEIGHT)
                + (combinedSal * SALARY_WEIGHT)
                + (combinedExp * EXPERIENCE_WEIGHT);
        int finalScore = (int) Math.round(clampScore(calculatedTotal));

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
                .matchScore(finalScore)
                .matchReasons(combinedReasons)
                .skillMatchScore(roundTwoDecimals(combinedSkill))
                .titleCategoryMatchScore(roundTwoDecimals(combinedCat))
                .locationMatchScore(roundTwoDecimals(combinedLoc))
                .salaryMatchScore(roundTwoDecimals(combinedSal))
                .experienceMatchScore(roundTwoDecimals(combinedExp))
                .build();
    }

    private JobRecommendationResponse calculateMatchingByHybrid(CandidateInfo candidate, Job job) {
        List<String> matchReasons = new ArrayList<>();

        // 1. KỸ NĂNG (50%) - XỬ LÝ COLD START / THIẾU KỸ NĂNG (MỤC 3.3)
        Set<String> candidateSkillNames = (candidate.getSkills() == null || candidate.getSkills().isEmpty())
                ? Collections.emptySet()
                : candidate.getSkills().stream()
                        .map(s -> normalizeText(s.getName()))
                        .filter(s -> !s.isBlank())
                        .collect(Collectors.toSet());

        Set<String> jobSkillNames = (job.getSkills() == null || job.getSkills().isEmpty())
                ? Collections.emptySet()
                : job.getSkills().stream()
                        .map(s -> normalizeText(s.getName()))
                        .filter(s -> !s.isBlank())
                        .collect(Collectors.toSet());

        double skillScore;
        if (candidateSkillNames.isEmpty()) {
            // Trường hợp ứng viên chưa cập nhật kỹ năng (Cold start)
            skillScore = 30.0;
            matchReasons.add("Hồ sơ chưa cập nhật kỹ năng. Hãy bổ sung kỹ năng chuyên môn để AI so khớp chính xác hơn.");
        } else if (!jobSkillNames.isEmpty()) {
            Set<String> matchedSkills = new HashSet<>(candidateSkillNames);
            matchedSkills.retainAll(jobSkillNames);
            int matchedCount = matchedSkills.size();
            int totalRequired = jobSkillNames.size();
            skillScore = clampScore(((double) matchedCount / totalRequired) * 100.0);
            if (matchedCount > 0) {
                matchReasons.add("Trùng khớp " + matchedCount + "/" + totalRequired + " kỹ năng yêu cầu (" +
                        String.join(", ", getOriginalSkillNames(matchedSkills, job.getSkills())) + ")");
            } else {
                matchReasons.add("Chưa ghi nhận kỹ năng nào trong hồ sơ trùng với danh sách yêu cầu của bài đăng.");
            }
        } else {
            skillScore = 80.0;
            matchReasons.add("Công việc không yêu cầu danh sách kỹ năng bắt buộc cụ thể.");
        }

        // 2. ĐỊA ĐIỂM (20%) - XỬ LÝ THIẾU ĐỊA ĐIỂM (MỤC 3.3)
        String candLocation = normalizeText(candidate.getLocation() != null ? candidate.getLocation() : "");
        String jobLocation = normalizeText(job.getLocation() != null ? job.getLocation() : "");
        double locationScore;

        if (candLocation.isBlank()) {
            locationScore = 50.0; // Điểm trung tính khi chưa rõ địa điểm
            matchReasons.add("Chưa cập nhật địa điểm cư trú trong hồ sơ cá nhân.");
        } else if (jobLocation.isBlank()) {
            locationScore = 60.0;
        } else {
            if (candLocation.equalsIgnoreCase(jobLocation) || jobLocation.contains(candLocation) || candLocation.contains(jobLocation)) {
                locationScore = 100.0;
                matchReasons.add("Địa điểm làm việc phù hợp tại " + job.getLocation());
            } else if (jobLocation.contains("remote") || candLocation.contains("remote")) {
                locationScore = 90.0;
                matchReasons.add("Công việc hỗ trợ hình thức làm việc từ xa (Remote)");
            } else {
                locationScore = 30.0;
            }
        }
        locationScore = clampScore(locationScore);

        // 3. NGÀNH NGHỀ / VỊ TRÍ CHUYÊN MÔN (15%) - XỬ LÝ THIẾU VỊ TRÍ MONG MUỐN (MỤC 3.3)
        String candidateTarget = normalizeText(
                (candidate.getDesiredPosition() != null && !candidate.getDesiredPosition().isBlank())
                        ? candidate.getDesiredPosition()
                        : (candidate.getHeadline() != null ? candidate.getHeadline() : "")
        );
        String jobTitle = normalizeText(job.getTitle() != null ? job.getTitle() : "");
        double titleCategoryScore;

        if (candidateTarget.isBlank()) {
            titleCategoryScore = 40.0;
            matchReasons.add("Chưa thiết lập vị trí mong muốn hoặc tiêu đề nghề nghiệp.");
        } else if (jobTitle.isBlank()) {
            titleCategoryScore = 50.0;
        } else {
            if (candidateTarget.equalsIgnoreCase(jobTitle)) {
                titleCategoryScore = 100.0;
                matchReasons.add("Vị trí mong muốn khớp hoàn toàn với tiêu đề công việc");
            } else if (jobTitle.contains(candidateTarget) || candidateTarget.contains(jobTitle)) {
                titleCategoryScore = 85.0;
                matchReasons.add("Tiêu đề công việc sát với định hướng chuyên môn của bạn");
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
        double aiContextScore = evaluateContextScoreFast(candidate, job, titleCategoryScore);
        double finalCategoryScore = clampScore((titleCategoryScore + aiContextScore) / 2.0);

        // 4. MỨC LƯƠNG (10%)
        double salaryScore = clampScore(evaluateSalaryScore(job, matchReasons));

        // 5. KINH NGHIỆM (5%)
        int candidateExp = candidate.getExperienceYears() != null ? candidate.getExperienceYears() : 0;
        String jobLevel = job.getLevel() != null ? job.getLevel().trim().toUpperCase() : "";
        double expScore = 75.0;
        if (jobLevel.contains("JUNIOR") || jobLevel.contains("INTERN")) {
            expScore = candidateExp <= 2 ? 100.0 : 85.0;
            if (expScore == 100.0) matchReasons.add("Cấp bậc tuyển dụng (" + job.getLevel() + ") phù hợp với kinh nghiệm của bạn");
        } else if (jobLevel.contains("MIDDLE") || jobLevel.contains("SENIOR")) {
            if (candidateExp >= 2) {
                expScore = 100.0;
                matchReasons.add("Kinh nghiệm tích lũy (" + candidateExp + " năm) đáp ứng tốt vị trí " + job.getLevel());
            } else {
                expScore = 50.0;
                matchReasons.add("Vị trí yêu cầu cấp bậc " + job.getLevel() + ", cần bổ sung thêm kinh nghiệm thực chiến");
            }
        }
        expScore = clampScore(expScore);

        // TÍNH TỔNG ĐIỂM THEO ĐÚNG TRỌNG SỐ MỤC 4.7
        double totalWeightedScore = (skillScore * SKILL_WEIGHT) +
                (locationScore * LOCATION_WEIGHT) +
                (finalCategoryScore * CATEGORY_TITLE_WEIGHT) +
                (salaryScore * SALARY_WEIGHT) +
                (expScore * EXPERIENCE_WEIGHT);

        int finalMatchScore = (int) Math.round(clampScore(totalWeightedScore));

        return JobRecommendationResponse.builder()
                .job(mapToJobResponse(job))
                .matchScore(finalMatchScore)
                .matchReasons(matchReasons)
                .skillMatchScore(roundTwoDecimals(skillScore))
                .locationMatchScore(roundTwoDecimals(locationScore))
                .titleCategoryMatchScore(roundTwoDecimals(finalCategoryScore))
                .salaryMatchScore(roundTwoDecimals(salaryScore))
                .experienceMatchScore(roundTwoDecimals(expScore))
                .build();
    }

    private double evaluateContextScoreFast(CandidateInfo candidate, Job job, double fallbackScore) {
        String summary = candidate.getSummary() != null ? candidate.getSummary().toLowerCase() : "";
        String desc = job.getDescription() != null ? job.getDescription().toLowerCase() : "";

        if (!summary.isBlank() && !desc.isBlank()) {
            String[] summaryWords = summary.split("\\s+");
            long matchCount = Arrays.stream(summaryWords)
                    .filter(w -> w.length() > 3 && desc.contains(w))
                    .count();
            if (matchCount > 3) return Math.min(95.0, fallbackScore + 15.0);
            if (matchCount > 0) return Math.min(90.0, fallbackScore + 5.0);
        }
        return fallbackScore;
    }

    private double evaluateSalaryScore(Job job, List<String> matchReasons) {
        if (job.getMinSalary() != null && job.getMaxSalary() != null
                && job.getMinSalary().compareTo(java.math.BigDecimal.ZERO) > 0) {
            String minMil = job.getMinSalary().divide(new java.math.BigDecimal("1000000")).setScale(0, java.math.RoundingMode.HALF_UP).toString();
            String maxMil = job.getMaxSalary().divide(new java.math.BigDecimal("1000000")).setScale(0, java.math.RoundingMode.HALF_UP).toString();
            matchReasons.add("Mức lương minh bạch và cạnh tranh (" + minMil + " - " + maxMil + " triệu VNĐ)");
            return 100.0;
        } else if (job.getMinSalary() != null && job.getMinSalary().compareTo(java.math.BigDecimal.ZERO) > 0) {
            matchReasons.add("Mức lương khởi điểm rõ ràng");
            return 95.0;
        } else {
            matchReasons.add("Chính sách đãi ngộ thỏa thuận linh hoạt theo năng lực ứng viên");
            return 85.0;
        }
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

            int firstBrace = cleanJson.indexOf('{');
            int lastBrace = cleanJson.lastIndexOf('}');
            if (firstBrace != -1 && lastBrace != -1 && lastBrace > firstBrace) {
                cleanJson = cleanJson.substring(firstBrace, lastBrace + 1);
            }

            JsonNode root = objectMapper.readTree(cleanJson);

            double skillMatch = clampScore(root.path("skillMatchScore").asDouble(80.0));
            double locationMatch = clampScore(root.path("locationMatchScore").asDouble(80.0));
            double expMatch = clampScore(root.path("experienceMatchScore").asDouble(80.0));
            double titleCategoryMatch = clampScore(root.path("titleCategoryMatchScore").asDouble(80.0));
            double salaryMatch = clampScore(root.path("salaryMatchScore").asDouble(90.0));

            double calculatedTotal = (skillMatch * SKILL_WEIGHT)
                    + (locationMatch * LOCATION_WEIGHT)
                    + (titleCategoryMatch * CATEGORY_TITLE_WEIGHT)
                    + (salaryMatch * SALARY_WEIGHT)
                    + (expMatch * EXPERIENCE_WEIGHT);
            int matchScore = (int) Math.round(clampScore(calculatedTotal));

            List<String> matchReasons = new ArrayList<>();
            JsonNode reasonsNode = root.path("matchReasons");
            if (reasonsNode.isArray()) {
                for (JsonNode r : reasonsNode) {
                    if (r != null && !r.asText().isBlank()) {
                        matchReasons.add(r.asText().trim());
                    }
                }
            }
            if (matchReasons.isEmpty()) {
                matchReasons.add("Hồ sơ đáp ứng cơ bản các tiêu chuẩn của bài đăng");
            }

            return JobRecommendationResponse.builder()
                    .job(mapToJobResponse(job))
                    .matchScore(matchScore)
                    .matchReasons(matchReasons)
                    .skillMatchScore(roundTwoDecimals(skillMatch))
                    .locationMatchScore(roundTwoDecimals(locationMatch))
                    .experienceMatchScore(roundTwoDecimals(expMatch))
                    .titleCategoryMatchScore(roundTwoDecimals(titleCategoryMatch))
                    .salaryMatchScore(roundTwoDecimals(salaryMatch))
                    .build();
        } catch (Exception e) {
            log.warn("[LLM Prompting Error] Fallback về Hybrid Matching: {}", e.getMessage());
            return null;
        }
    }

    private String buildLlmPromptingPrompt(CandidateInfo candidate, Job job) {
        String candidateSkillsStr = (candidate.getSkills() == null || candidate.getSkills().isEmpty()) 
                ? "Chưa cập nhật kỹ năng" 
                : candidate.getSkills().stream().map(Skill::getName).collect(Collectors.joining(", "));
        String jobSkillsStr = (job.getSkills() == null || job.getSkills().isEmpty()) 
                ? "Không bắt buộc cụ thể" 
                : job.getSkills().stream().map(Skill::getName).collect(Collectors.joining(", "));

        return """
                Bạn là Hệ thống AI Phân tích & Đánh giá mức độ Phù hợp Tuyển dụng (Hirify AI Matching Engine).
                Hãy so sánh chi tiết giữa Hồ sơ Ứng viên và Bài đăng Tuyển dụng bên dưới:

                THÔNG TIN ỨNG VIÊN:
                - Chức danh / Headline: %s
                - Vị trí mong muốn: %s
                - Tóm tắt năng lực: %s
                - Số năm kinh nghiệm: %s
                - Địa điểm cư trú: %s
                - Danh sách kỹ năng: [%s]

                THÔNG TIN CÔNG VIỆC:
                - Tiêu đề công việc: %s
                - Yêu cầu công việc: %s
                - Cấp bậc yêu cầu: %s
                - Địa điểm làm việc: %s
                - Danh sách kỹ năng yêu cầu: [%s]

                QUY TẮC PHÒNG CHỐNG BỊA ĐẶT DỮ LIỆU (ANTI-HALLUCINATION RULES):
                1. Dựa trên sự thật 100%%: Nếu Ứng viên chưa điền kỹ năng hoặc địa điểm, hãy thẳng thắn ghi trong matchReasons là hồ sơ chưa đủ dữ liệu.
                2. Tuyệt đối KHÔNG tự ý suy đoán ứng viên có kỹ năng nếu họ chưa khai báo.
                3. Đảm bảo mọi điểm số thành phần là số thực trong khoảng từ 0.0 đến 100.0.

                YÊU CẦU ĐẦU RA (STRICTLY JSON ONLY):
                Hãy trả về MỘT CHUỖI JSON DUY NHẤT (không markdown, không câu dẫn) với các trường:
                {
                  "matchReasons": [<Mảng 2-4 chuỗi lý do ngắn gọn phù hợp và khách quan>],
                  "skillMatchScore": <Số thực 0.0 - 100.0 điểm khớp kỹ năng>,
                  "titleCategoryMatchScore": <Số thực 0.0 - 100.0 điểm khớp vị trí/chuyên môn>,
                  "locationMatchScore": <Số thực 0.0 - 100.0 điểm khớp địa điểm>,
                  "salaryMatchScore": <Số thực 0.0 - 100.0 điểm khớp mức lương>,
                  "experienceMatchScore": <Số thực 0.0 - 100.0 điểm khớp kinh nghiệm/cấp bậc>
                }
                """.formatted(
                candidate.getHeadline() != null && !candidate.getHeadline().isBlank() ? candidate.getHeadline() : "Chưa cập nhật",
                candidate.getDesiredPosition() != null && !candidate.getDesiredPosition().isBlank() ? candidate.getDesiredPosition() : "Chưa cập nhật",
                candidate.getSummary() != null && !candidate.getSummary().isBlank() ? candidate.getSummary() : "Chưa có tóm tắt",
                candidate.getExperienceYears() != null ? candidate.getExperienceYears() + " năm" : "Chưa rõ kinh nghiệm",
                candidate.getLocation() != null && !candidate.getLocation().isBlank() ? candidate.getLocation() : "Chưa cập nhật",
                candidateSkillsStr,
                job.getTitle(), 
                job.getRequirements() != null ? job.getRequirements() : "Theo mô tả công việc", 
                job.getLevel() != null ? job.getLevel() : "Tất cả cấp bậc", 
                job.getLocation() != null ? job.getLocation() : "Linh hoạt", 
                jobSkillsStr
        );
    }

    private String callGeminiRaw(String prompt, String key) {
        List<String> models = buildModelChain();
        
        Map<String, Object> generationConfig = new HashMap<>();
        generationConfig.put("responseMimeType", "application/json");
        generationConfig.put("temperature", 0.2);
        generationConfig.put("maxOutputTokens", 1200);
        generationConfig.put("thinkingConfig", Map.of("thinkingBudget", 0));

        Map<String, Object> body = Map.of(
                "contents", List.of(
                        Map.of("role", "user", "parts", List.of(Map.of("text", prompt)))
                ),
                "generationConfig", generationConfig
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