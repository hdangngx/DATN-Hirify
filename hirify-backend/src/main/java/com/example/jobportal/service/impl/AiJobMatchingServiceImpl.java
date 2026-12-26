package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.response.*;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.AiJobMatchingService;
import com.example.jobportal.util.BoundedTtlCache;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.*;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.http.converter.StringHttpMessageConverter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import java.util.concurrent.ForkJoinPool;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class AiJobMatchingServiceImpl implements AiJobMatchingService {

    // HỆ SỐ TRỌNG SỐ 5 TIÊU CHÍ CHUẨN HÓA THEO KẾ HOẠCH MỤC 4.7
    private static final double SKILL_WEIGHT = 0.50;           // Kỹ năng: 50%
    private static final double LOCATION_WEIGHT = 0.20;        // Địa điểm: 20%
    private static final double CATEGORY_TITLE_WEIGHT = 0.15;  // Ngành nghề / Vị trí: 15%
    private static final double SALARY_WEIGHT = 0.10;          // Mức lương: 10%
    private static final double EXPERIENCE_WEIGHT = 0.05;      // Kinh nghiệm: 5%
    private static final double WEIGHT_WITHOUT_SALARY =
            SKILL_WEIGHT + LOCATION_WEIGHT + CATEGORY_TITLE_WEIGHT + EXPERIENCE_WEIGHT; // 0.90

    private static final String SALARY_INSUFFICIENT_DATA_LABEL = "Chưa đủ dữ liệu";
    private static final String SALARY_NOT_EVALUATED_SUFFIX = "Tiêu chí mức lương chưa được đánh giá.";
    private static final String SALARY_CLICHE_PHRASE = "mức lương minh bạch và cạnh tranh";

    record SalaryEvaluation(Double score, String reason, boolean evaluated) {}

    // Bộ nhớ Cache có TTL (3 giờ) và giới hạn tối đa 5.000 phần tử (Mục 2.2 - chống Memory Leak)
    private static final int MATCH_CACHE_MAX_ENTRIES = 5_000;
    private static final long MATCH_CACHE_TTL_MS = Duration.ofHours(3).toMillis();
    private static final BoundedTtlCache<String, JobRecommendationResponse> MATCH_CACHE =
            new BoundedTtlCache<>(MATCH_CACHE_MAX_ENTRIES, MATCH_CACHE_TTL_MS);

    @Value("${app.ai.gemini.api-key:${ai.gemini.api-key:}}")
    private String apiKey;

    @Value("${app.ai.gemini.model:${ai.gemini.model:gemini-3.5-flash-lite}}")
    private String primaryModel;

    @Value("${app.ai.gemini.fallback-models:${ai.gemini.fallback-models:gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite}}")
    private String fallbackModelsStr;

    @Value("${app.ai.matching.strategy:${ai.matching.strategy:BOTH}}")
    private String matchingStrategy;

    private final UserRepository userRepository;
    private final CandidateProfileRepository candidateProfileRepository;
    private final JobRepository jobRepository;
    private final CompanyRecruiterRepository companyRecruiterRepository;
    private final ApplicationRepository applicationRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired(required = false)
    @Qualifier("aiMatchingExecutor")
    private Executor aiMatchingExecutor;

    private final RestClient client = RestClient.builder()
            .requestFactory(new SimpleClientHttpRequestFactory() {{
                setConnectTimeout(3000);
                setReadTimeout(5000);
            }})
            .messageConverters(converters ->
                    converters.add(0, new StringHttpMessageConverter(StandardCharsets.UTF_8))
            )
            .build();

    private Executor resolveMatchingExecutor() {
        return (aiMatchingExecutor != null) ? aiMatchingExecutor : ForkJoinPool.commonPool();
    }

    private String buildDynamicCacheKey(CandidateInfo candidate, Job job) {
        long candId = (candidate != null && candidate.getId() != null) ? candidate.getId() : 0L;
        LocalDateTime cTime = (candidate != null && candidate.getUpdatedAt() != null) ? candidate.getUpdatedAt() : LocalDateTime.MIN;
        String expectedSal = (candidate != null && candidate.getExpectedSalary() != null)
                ? candidate.getExpectedSalary().stripTrailingZeros().toPlainString()
                : "null";
        long jobId = (job != null && job.getId() != null) ? job.getId() : 0L;
        LocalDateTime jTime = (job != null && job.getUpdatedAt() != null) ? job.getUpdatedAt() : LocalDateTime.MIN;
        String minSal = (job != null && job.getMinSalary() != null)
                ? job.getMinSalary().stripTrailingZeros().toPlainString()
                : "null";
        String maxSal = (job != null && job.getMaxSalary() != null)
                ? job.getMaxSalary().stripTrailingZeros().toPlainString()
                : "null";
        return "c" + candId + "_" + cTime.hashCode() + "_es" + expectedSal
                + "_j" + jobId + "_" + jTime.hashCode() + "_ms" + minSal + "_" + maxSal;
    }

    public static void invalidateCandidateCache(Long candidateId) {
        if (candidateId == null) return;
        MATCH_CACHE.removeIf(key -> key.startsWith("c" + candidateId + "_") || key.startsWith(candidateId + "_"));
        log.info("[Hirify AI Matching] Đã xóa cache matching của ứng viên candidateId={}", candidateId);
    }

    public static void invalidateJobCache(Long jobId) {
        if (jobId == null) return;
        MATCH_CACHE.removeIf(key -> key.contains("_j" + jobId + "_") || key.endsWith("_" + jobId));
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

    static double parseFlexibleDouble(JsonNode node, double defaultValue) {
        if (node == null || node.isMissingNode() || node.isNull()) {
            return defaultValue;
        }
        if (node.isNumber()) {
            return node.asDouble();
        }
        String raw = node.asText();
        if (raw == null || raw.isBlank()) {
            return defaultValue;
        }
        return parseFlexibleDouble(raw, defaultValue);
    }

    static double parseFlexibleDouble(String raw, double defaultValue) {
        if (raw == null || raw.isBlank()) {
            return defaultValue;
        }
        String cleaned = raw.trim();
        Matcher fractionMatcher =
                Pattern.compile("(?i)(\\d+(?:[.,]\\d+)?)\\s*/\\s*(\\d+(?:[.,]\\d+)?)").matcher(cleaned);
        if (fractionMatcher.find()) {
            try {
                double numerator = Double.parseDouble(fractionMatcher.group(1).replace(',', '.'));
                double denominator = Double.parseDouble(fractionMatcher.group(2).replace(',', '.'));
                if (denominator > 0) {
                    double normalized = (numerator / denominator) * 100.0;
                    return Math.max(0.0, Math.min(100.0, normalized));
                }
            } catch (NumberFormatException ignored) {}
        }

        Matcher numberMatcher =
                Pattern.compile("(\\d+(?:[.,]\\d+)?)").matcher(cleaned);
        if (numberMatcher.find()) {
            try {
                double val = Double.parseDouble(numberMatcher.group(1).replace(',', '.'));
                return Math.max(0.0, Math.min(100.0, val));
            } catch (NumberFormatException ignored) {}
        }
        return defaultValue;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobRecommendationResponse> getRecommendedJobs(String userEmail, int page, int size) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", userEmail));
        CandidateInfo candidateInfo = candidateProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> CandidateInfo.builder().user(user).skills(new HashSet<>()).build());

        List<Job> publishedJobs = jobRepository.findByStatus(JobStatus.PUBLISHED, Pageable.unpaged()).getContent();

        // TẦNG 1: Chấm điểm bằng Hybrid Heuristics 5 tiêu chí
        List<JobRecommendationResponse> fastScoredList = publishedJobs.stream()
                .map(job -> {
                    String cacheKey = buildDynamicCacheKey(candidateInfo, job);
                    JobRecommendationResponse cached = MATCH_CACHE.get(cacheKey);
                    if (cached != null) {
                        return cached;
                    }
                    JobRecommendationResponse scored = calculateMatchingByHybrid(candidateInfo, job);
                    MATCH_CACHE.put(cacheKey, scored);
                    return scored;
                })
                .sorted(Comparator.comparingInt(JobRecommendationResponse::getMatchScore).reversed())
                .collect(Collectors.toList());

        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? 10 : size;
        int start = Math.min(safePage * safeSize, fastScoredList.size());
        int end = Math.min(start + safeSize, fastScoredList.size());
        List<JobRecommendationResponse> pagedSubList = fastScoredList.subList(start, end);

        // TẦNG 2: Làm giàu bằng LLM Prompting nếu cấu hình yêu cầu
        List<JobRecommendationResponse> finalList = pagedSubList;
        if (isLlmStrategy() || isCombinedStrategy()) {
            Executor matchingExecutor = resolveMatchingExecutor();
            try {
                List<CompletableFuture<JobRecommendationResponse>> futures = pagedSubList.stream()
                        .map(item -> CompletableFuture.supplyAsync(() -> {
                            Job job = publishedJobs.stream()
                                    .filter(j -> j.getId().equals(item.getJob().getId()))
                                    .findFirst()
                                    .orElse(null);
                            if (job == null) return item;

                            String cacheKey = buildDynamicCacheKey(candidateInfo, job);
                            JobRecommendationResponse cachedEnriched = MATCH_CACHE.get(cacheKey + "_enriched");
                            if (cachedEnriched != null) {
                                return cachedEnriched;
                            }
                            JobRecommendationResponse enriched = calculateMatching(candidateInfo, job);
                            if (enriched != null) {
                                MATCH_CACHE.put(cacheKey + "_enriched", enriched);
                                return enriched;
                            }
                            return item;
                        }, matchingExecutor))
                        .toList();

                CompletableFuture<Void> allOf = CompletableFuture.allOf(
                        futures.toArray(CompletableFuture[]::new)
                );
                allOf.get(2500, TimeUnit.MILLISECONDS);
                finalList = futures.stream()
                        .map(CompletableFuture::join)
                        .sorted(Comparator.comparingInt(JobRecommendationResponse::getMatchScore).reversed())
                        .collect(Collectors.toList());
            } catch (Exception e) {
                log.info("[Hirify AI Matching] Sử dụng kết quả Tầng 1 Hybrid siêu tốc để đảm bảo phản hồi tức thì ({})",
                        e.getClass().getSimpleName());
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
        Job job = jobRepository.findByIdAndStatus(jobId, JobStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        String cacheKey = buildDynamicCacheKey(candidateInfo, job) + "_detail";
        JobRecommendationResponse cachedDetail = MATCH_CACHE.get(cacheKey);
        if (cachedDetail != null) {
            return cachedDetail;
        }

        JobRecommendationResponse result = calculateMatching(candidateInfo, job);
        MATCH_CACHE.put(cacheKey, result);
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CandidateRecommendationResponse> getRecommendedCandidatesForJob(
            String recruiterEmail, Long companyId, Long jobId, int page, int size) {
        return getRecommendedCandidatesForJob(recruiterEmail, companyId, jobId, page, size, null, null);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CandidateRecommendationResponse> getRecommendedCandidatesForJob(
            String recruiterEmail, Long companyId, Long jobId, int page, int size,
            String keyword, Integer minScore) {
        User recruiter = userRepository.findByEmail(recruiterEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", recruiterEmail));
        CompanyRecruiter membership = companyRecruiterRepository
                .findByRecruiter_IdAndCompany_Id(recruiter.getId(), companyId)
                .orElseThrow(() -> new UnauthorizedException("Bạn không thuộc công ty này!"));

        if (membership.getStatus() != CompanyRecruiterStatus.APPROVED) {
            throw new UnauthorizedException("Tài khoản HR chưa được phê duyệt quản lý công ty!");
        }

        Company company = membership.getCompany();
        if (company == null || !"APPROVED".equalsIgnoreCase(company.getStatus())) {
            throw new UnauthorizedException("Công ty đang chờ Quản trị viên (Admin) phê duyệt hoặc đã bị từ chối. Không thể xem danh sách ứng viên gợi ý!");
        }

        List<CandidateRecommendationResponse> recommendations;

        // 1. Trường hợp chọn "Tất cả bài đăng tuyển dụng" (jobId == null hoặc <= 0)
        if (jobId == null || jobId <= 0) {
            List<Application> applications = (applicationRepository != null)
                    ? applicationRepository.findByJob_Company_Id(companyId)
                    : List.of();

            // Chấm điểm toàn bộ đơn ứng tuyển rồi giữ lại hồ sơ có điểm phù hợp CAO NHẤT cho mỗi ứng viên
            Map<Long, CandidateRecommendationResponse> bestByCandidate = new LinkedHashMap<>();
            if (applications != null) {
                for (Application app : applications) {
                    CandidateInfo cand = app != null ? app.getCandidateInfo() : null;
                    if (cand == null || cand.getId() == null) {
                        continue;
                    }
                    CandidateRecommendationResponse rec = buildCandidateRecommendation(cand, app.getJob(), app);
                    CandidateRecommendationResponse existing = bestByCandidate.get(cand.getId());
                    if (existing == null || rec.getMatchScore() > existing.getMatchScore()) {
                        bestByCandidate.put(cand.getId(), rec);
                    }
                }
            }
            recommendations = new ArrayList<>(bestByCandidate.values());
        } else {
            // 2. Trường hợp chọn 1 bài đăng tuyển dụng cụ thể (jobId != null)
            Job job = jobRepository.findById(jobId)
                    .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

            if (job.getCompany() == null || !job.getCompany().getId().equals(companyId)) {
                throw new UnauthorizedException("Tin tuyển dụng không thuộc công ty này!");
            }

            // Lọc CHÍNH XÁC những ứng viên đã ứng tuyển vào tin này (không lấy lẫn tin khác)
            List<Application> applications = (applicationRepository != null)
                    ? applicationRepository.findByJobId(jobId)
                    : List.of();

            Map<Long, Application> candidateAppMap = new LinkedHashMap<>();
            if (applications != null) {
                for (Application app : applications) {
                    CandidateInfo cand = app != null ? app.getCandidateInfo() : null;
                    if (cand != null && cand.getId() != null && !candidateAppMap.containsKey(cand.getId())) {
                        candidateAppMap.put(cand.getId(), app);
                    }
                }
            }

            recommendations = candidateAppMap.values().stream()
                    .map(app -> buildCandidateRecommendation(app.getCandidateInfo(), job, app))
                    .collect(Collectors.toList());
        }

        // Lọc theo từ khóa và điểm phù hợp tối thiểu TRÊN TOÀN BỘ danh sách trước khi phân trang
        String normalizedKeyword = normalizeText(keyword);
        int effectiveMinScore = (minScore != null && minScore > 0) ? minScore : 0;

        List<CandidateRecommendationResponse> filteredAndSorted = recommendations.stream()
                .filter(rec -> rec.getMatchScore() != null && rec.getMatchScore() >= effectiveMinScore)
                .filter(rec -> matchesCandidateKeyword(rec, normalizedKeyword))
                .sorted(Comparator
                        .comparingInt((CandidateRecommendationResponse r) -> r.getMatchScore() != null ? r.getMatchScore() : 0)
                        .reversed()
                        .thenComparing(r -> (r.getCandidate() != null && r.getCandidate().getId() != null)
                                ? r.getCandidate().getId()
                                : Long.MAX_VALUE))
                .collect(Collectors.toList());

        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? 10 : size;
        int start = Math.min(safePage * safeSize, filteredAndSorted.size());
        int end = Math.min(start + safeSize, filteredAndSorted.size());
        List<CandidateRecommendationResponse> pagedList = filteredAndSorted.subList(start, end);

        Pageable pageable = PageRequest.of(safePage, safeSize);
        return new PageImpl<>(pagedList, pageable, filteredAndSorted.size());
    }

    private CandidateRecommendationResponse buildCandidateRecommendation(CandidateInfo cand, Job job, Application app) {
        JobRecommendationResponse matchResult = null;
        if (job != null) {
            String cacheKey = buildDynamicCacheKey(cand, job);
            matchResult = MATCH_CACHE.get(cacheKey);
            if (matchResult == null) {
                matchResult = calculateMatchingByHybrid(cand, job);
                MATCH_CACHE.put(cacheKey, matchResult);
            }
        }
        CandidateProfileResponse profile = mapToCandidateProfileResponse(cand);
        // Chỉ gắn đúng tệp CV đã nộp trong đơn ứng tuyển (không để lộ CV mặc định chưa từng nộp vào công ty)
        boolean hasAppResume = app != null && app.getResumeUrl() != null && !app.getResumeUrl().isBlank();
        profile.setResumeUrl(hasAppResume ? app.getResumeUrl() : null);

        return CandidateRecommendationResponse.builder()
                .candidate(profile)
                .matchScore(matchResult != null ? matchResult.getMatchScore() : 75)
                .matchReasons(matchResult != null ? matchResult.getMatchReasons() : List.of("Hồ sơ đã nộp vào công ty"))
                .skillMatchScore(matchResult != null ? matchResult.getSkillMatchScore() : 80.0)
                .locationMatchScore(matchResult != null ? matchResult.getLocationMatchScore() : 100.0)
                .experienceMatchScore(matchResult != null ? matchResult.getExperienceMatchScore() : 80.0)
                .titleCategoryMatchScore(matchResult != null ? matchResult.getTitleCategoryMatchScore() : 80.0)
                .salaryMatchScore(matchResult != null ? matchResult.getSalaryMatchScore() : null)
                .salaryEvaluated(matchResult != null && Boolean.TRUE.equals(matchResult.getSalaryEvaluated()))
                .salaryReason(matchResult != null
                        ? matchResult.getSalaryReason()
                        : "Mức lương: " + SALARY_INSUFFICIENT_DATA_LABEL + ". " + SALARY_NOT_EVALUATED_SUFFIX)
                .jobTitle(job != null ? job.getTitle() : null)
                .hasApplied(true)
                .canViewCv(hasAppResume)
                .build();
    }

    private boolean matchesCandidateKeyword(CandidateRecommendationResponse rec, String normalizedKeyword) {
        if (normalizedKeyword == null || normalizedKeyword.isBlank()) {
            return true;
        }
        CandidateProfileResponse candidate = rec.getCandidate();
        if (candidate == null) {
            return false;
        }
        if (normalizeText(candidate.getFullName()).contains(normalizedKeyword)
                || normalizeText(candidate.getHeadline()).contains(normalizedKeyword)
                || normalizeText(candidate.getDesiredPosition()).contains(normalizedKeyword)
                || normalizeText(candidate.getEmail()).contains(normalizedKeyword)
                || normalizeText(rec.getJobTitle()).contains(normalizedKeyword)) {
            return true;
        }
        if (candidate.getSkills() != null) {
            for (SkillResponse skill : candidate.getSkills()) {
                if (skill != null && normalizeText(skill.getName()).contains(normalizedKeyword)) {
                    return true;
                }
            }
        }
        return false;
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
                .expectedSalary(candidate.getExpectedSalary())
                .resumeUrl(candidate.getResumeUrl())
                .portfolioUrl(candidate.getPortfolioUrl())
                .skills(skillResponses)
                .build();
    }

    private boolean isLlmStrategy() {
        return "LLM_PROMPTING".equalsIgnoreCase(matchingStrategy) || "LLM".equalsIgnoreCase(matchingStrategy);
    }

    private boolean isCombinedStrategy() {
        return "BOTH".equalsIgnoreCase(matchingStrategy) || "COMBINED".equalsIgnoreCase(matchingStrategy);
    }

    private JobRecommendationResponse calculateMatching(CandidateInfo candidate, Job job) {
        if (isLlmStrategy()) {
            JobRecommendationResponse llmResult = calculateMatchingByLlmPrompting(candidate, job);
            if (llmResult != null) {
                return llmResult;
            }
            return calculateMatchingByHybrid(candidate, job);
        } else if (isCombinedStrategy()) {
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
        // Điểm lương luôn lấy thống nhất từ công thức backend, không trộn với điểm tự suy đoán của LLM
        Double backendSalaryScore = hybrid.getSalaryMatchScore();
        boolean salaryEvaluated = Boolean.TRUE.equals(hybrid.getSalaryEvaluated()) && backendSalaryScore != null;
        String salaryReason = hybrid.getSalaryReason();
        double combinedExp = clampScore((hybrid.getExperienceMatchScore() + llm.getExperienceMatchScore()) / 2.0);

        double calculatedTotal = calculateWeightedTotal(
                combinedSkill, combinedLoc, combinedCat,
                salaryEvaluated ? backendSalaryScore : null,
                combinedExp
        );

        int finalScore = (int) Math.round(clampScore(calculatedTotal));

        List<String> combinedReasons = new ArrayList<>();
        if (hybrid.getMatchReasons() != null) {
            combinedReasons.addAll(hybrid.getMatchReasons());
        }
        if (llm.getMatchReasons() != null) {
            for (String reason : llm.getMatchReasons()) {
                if (reason != null && !reason.isBlank()
                        && !isSalaryCliche(reason)
                        && !combinedReasons.contains(reason)) {
                    combinedReasons.add(reason);
                }
            }
        }
        if (salaryReason != null && !salaryReason.isBlank() && !combinedReasons.contains(salaryReason)) {
            combinedReasons.add(salaryReason);
        }

        return JobRecommendationResponse.builder()
                .job(hybrid.getJob())
                .matchScore(finalScore)
                .matchReasons(combinedReasons)
                .skillMatchScore(roundTwoDecimals(combinedSkill))
                .titleCategoryMatchScore(roundTwoDecimals(combinedCat))
                .locationMatchScore(roundTwoDecimals(combinedLoc))
                .salaryMatchScore(salaryEvaluated ? roundTwoDecimals(clampScore(backendSalaryScore)) : null)
                .salaryEvaluated(salaryEvaluated)
                .salaryReason(salaryReason)
                .experienceMatchScore(roundTwoDecimals(combinedExp))
                .build();
    }

    private JobRecommendationResponse calculateMatchingByHybrid(CandidateInfo candidate, Job job) {
        List<String> matchReasons = new ArrayList<>();

        // 1. KỸ NĂNG (50%) - XỬ LÝ ĐỐI SOÁT & QUÉT NỘI DUNG KHI THIẾU TAG (MỤC 2.2)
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
            // Bài tuyển dụng không gắn tag kỹ năng -> Quét từ khóa trong tiêu đề, mô tả và yêu cầu
            String jobFullContent = normalizeText(
                    (job.getTitle() != null ? job.getTitle() : "") + " " +
                    (job.getDescription() != null ? job.getDescription() : "") + " " +
                    (job.getRequirements() != null ? job.getRequirements() : "")
            );

            List<String> textMatchedSkills = new ArrayList<>();
            if (candidate.getSkills() != null) {
                for (Skill s : candidate.getSkills()) {
                    if (s.getName() != null && !s.getName().isBlank()) {
                        String normSkillName = normalizeText(s.getName());
                        if (normSkillName.length() >= 2) {
                            // So khớp theo ranh giới ký tự (hỗ trợ cả C#, C++, .NET, Node.js và tránh match giả go/ai/js)
                            String regex = "(?i)(?<![a-z0-9])" + Pattern.quote(normSkillName) + "(?![a-z0-9])";
                            if (Pattern.compile(regex).matcher(jobFullContent).find()) {
                                textMatchedSkills.add(s.getName());
                            }
                        }
                    }
                }
            }

            if (!textMatchedSkills.isEmpty()) {
                skillScore = Math.min(95.0, 50.0 + textMatchedSkills.size() * 15.0);
                matchReasons.add("Phát hiện " + textMatchedSkills.size() + " kỹ năng của bạn được đề cập trong bài tuyển (" +
                        String.join(", ", textMatchedSkills) + ")");
            } else {
                skillScore = 35.0;
                matchReasons.add("Bài đăng không gắn tag kỹ năng và chưa phát hiện kỹ năng nào của bạn trong mô tả công việc");
            }
        }
        skillScore = clampScore(skillScore);

        // 2. ĐỊA ĐIỂM (20%) - XỬ LÝ KHÁCH QUAN & MINH BẠCH (MỤC 2.3)
        String candLocation = normalizeText(candidate.getLocation() != null ? candidate.getLocation() : "");
        String jobLocation = normalizeText(job.getLocation() != null ? job.getLocation() : "");
        double locationScore;

        if (candLocation.isBlank()) {
            locationScore = 50.0;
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
                matchReasons.add("Khác biệt địa điểm làm việc: Hồ sơ tại " + candidate.getLocation() + ", bài đăng tại " + job.getLocation());
            }
        }
        locationScore = clampScore(locationScore);

        // 3. NGÀNH NGHỀ / VỊ TRÍ CHUYÊN MÔN (15%)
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

        // 4. MỨC LƯƠNG (10%) - SO SÁNH EXPECTED SALARY VỚI MỨC LƯƠNG TIN TUYỂN DỤNG
        SalaryEvaluation salaryEval = evaluateSalary(candidate, job);
        matchReasons.add(salaryEval.reason());

        // 5. KINH NGHIỆM (5%) - PHÂN CẤP MA TRẬN ĐIỂM & MINH BẠCH LÝ DO (MỤC 2.1 & 2.3)
        int candidateExp = candidate.getExperienceYears() != null ? candidate.getExperienceYears() : 0;
        String jobLevel = job.getLevel() != null ? job.getLevel().trim().toUpperCase() : "";
        double expScore = 75.0;

        if (jobLevel.contains("INTERN") || jobLevel.contains("FRESHER")) {
            if (candidateExp <= 1) {
                expScore = 100.0;
                matchReasons.add("Phù hợp với tiêu chuẩn thực tập sinh / sinh viên mới tốt nghiệp");
            } else {
                expScore = 90.0;
                matchReasons.add("Kinh nghiệm của bạn (" + candidateExp + " năm) vượt mức yêu cầu Thực tập/Fresher");
            }
        } else if (jobLevel.contains("JUNIOR")) {
            if (candidateExp >= 1 && candidateExp <= 3) {
                expScore = 100.0;
                matchReasons.add("Kinh nghiệm tích lũy (" + candidateExp + " năm) đáp ứng tốt cấp bậc Junior");
            } else if (candidateExp < 1) {
                expScore = 75.0;
                matchReasons.add("Vị trí Junior ưu tiên ứng viên đã có từ 1-2 năm kinh nghiệm thực chiến");
            } else {
                expScore = 90.0;
                matchReasons.add("Kinh nghiệm của bạn (" + candidateExp + " năm) cao hơn chuẩn tuyển dụng Junior");
            }
        } else if (jobLevel.contains("MIDDLE")) {
            if (candidateExp >= 2 && candidateExp <= 4) {
                expScore = 100.0;
                matchReasons.add("Kinh nghiệm tích lũy (" + candidateExp + " năm) đáp ứng chuẩn xác vị trí Middle");
            } else if (candidateExp >= 5) {
                expScore = 95.0;
                matchReasons.add("Kinh nghiệm chuyên môn (" + candidateExp + " năm) vượt mức yêu cầu vị trí Middle");
            } else {
                expScore = 55.0;
                matchReasons.add("Chưa đạt chuẩn kinh nghiệm của vị trí Middle (yêu cầu phổ biến từ 2-4 năm)");
            }
        } else if (jobLevel.contains("SENIOR") || jobLevel.contains("LEAD") || jobLevel.contains("MANAGER") || jobLevel.contains("ARCHITECT")) {
            if (candidateExp >= 5) {
                expScore = 100.0;
                matchReasons.add("Kinh nghiệm dày dặn (" + candidateExp + " năm) đáp ứng xuất sắc cấp bậc Senior/Lead");
            } else if (candidateExp >= 3) {
                expScore = 70.0;
                matchReasons.add("Kinh nghiệm (" + candidateExp + " năm) đang trong giai đoạn phát triển lên cấp bậc Senior");
            } else if (candidateExp == 2) {
                expScore = 60.0;
                matchReasons.add("Cần cân nhắc: Vị trí Senior thường yêu cầu từ 5 năm kinh nghiệm, hồ sơ hiện có 2 năm");
            } else {
                expScore = 40.0;
                matchReasons.add("Khoảng cách lớn về kinh nghiệm: Cấp bậc Senior yêu cầu tối thiểu từ 5 năm chuyên sâu");
            }
        } else {
            expScore = candidateExp > 0 ? 80.0 : 70.0;
            if (candidateExp > 0) {
                matchReasons.add("Kinh nghiệm (" + candidateExp + " năm) tương thích với tiêu chuẩn chung của bài đăng");
            }
        }
        expScore = clampScore(expScore);

        // TÍNH TỔNG ĐIỂM THEO ĐÚNG TRỌNG SỐ (chuẩn hóa khi thiếu dữ liệu lương)
        double totalWeightedScore = calculateWeightedTotal(
                skillScore, locationScore, finalCategoryScore,
                salaryEval.score(), expScore
        );

        int finalMatchScore = (int) Math.round(clampScore(totalWeightedScore));

        return JobRecommendationResponse.builder()
                .job(mapToJobResponse(job))
                .matchScore(finalMatchScore)
                .matchReasons(matchReasons)
                .skillMatchScore(roundTwoDecimals(skillScore))
                .locationMatchScore(roundTwoDecimals(locationScore))
                .titleCategoryMatchScore(roundTwoDecimals(finalCategoryScore))
                .salaryMatchScore(salaryEval.score())
                .salaryEvaluated(salaryEval.evaluated())
                .salaryReason(salaryEval.reason())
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

    private double calculateWeightedTotal(
            double skillScore,
            double locationScore,
            double categoryScore,
            Double salaryScore,
            double experienceScore
    ) {
        double baseWeighted = (skillScore * SKILL_WEIGHT)
                + (locationScore * LOCATION_WEIGHT)
                + (categoryScore * CATEGORY_TITLE_WEIGHT)
                + (experienceScore * EXPERIENCE_WEIGHT);

        if (salaryScore != null) {
            return clampScore(baseWeighted + (clampScore(salaryScore) * SALARY_WEIGHT));
        }
        return clampScore(baseWeighted / WEIGHT_WITHOUT_SALARY);
    }

    SalaryEvaluation evaluateSalary(CandidateInfo candidate, Job job) {
        BigDecimal expected = candidate != null ? candidate.getExpectedSalary() : null;
        BigDecimal minSal = job != null ? job.getMinSalary() : null;
        BigDecimal maxSal = job != null ? job.getMaxSalary() : null;

        boolean hasExpected = expected != null && expected.compareTo(BigDecimal.ZERO) > 0;
        boolean hasMin = minSal != null && minSal.compareTo(BigDecimal.ZERO) > 0;
        boolean hasMax = maxSal != null && maxSal.compareTo(BigDecimal.ZERO) > 0;

        if (hasMin && hasMax && maxSal.compareTo(minSal) < 0) {
            return new SalaryEvaluation(
                    null,
                    "Mức lương: " + SALARY_INSUFFICIENT_DATA_LABEL
                            + " (khoảng lương của tin tuyển dụng không hợp lệ). "
                            + SALARY_NOT_EVALUATED_SUFFIX,
                    false
            );
        }

        if (!hasExpected) {
            if (!hasMin && !hasMax) {
                return new SalaryEvaluation(
                        null,
                        "Mức lương: " + SALARY_INSUFFICIENT_DATA_LABEL
                                + " (ứng viên chưa cập nhật mức lương mong muốn và tin tuyển dụng chưa công bố mức lương). "
                                + SALARY_NOT_EVALUATED_SUFFIX,
                        false
                );
            }
            return new SalaryEvaluation(
                    null,
                    "Mức lương: " + SALARY_INSUFFICIENT_DATA_LABEL
                            + " (ứng viên chưa cập nhật mức lương mong muốn tối thiểu). "
                            + SALARY_NOT_EVALUATED_SUFFIX,
                    false
            );
        }

        String expectedFmt = formatVndPerMonth(expected);

        if (!hasMin && !hasMax) {
            return new SalaryEvaluation(
                    null,
                    "Mức lương: " + SALARY_INSUFFICIENT_DATA_LABEL
                            + " (tin tuyển dụng thỏa thuận hoặc chưa công bố mức lương so với kỳ vọng tối thiểu "
                            + expectedFmt + "). "
                            + SALARY_NOT_EVALUATED_SUFFIX,
                    false
            );
        }

        if (hasMax) {
            String jobRangeFmt = hasMin
                    ? formatVndRange(minSal, maxSal)
                    : "tối đa " + formatVndPerMonth(maxSal);

            if (maxSal.compareTo(expected) >= 0) {
                if (hasMin && minSal.compareTo(expected) >= 0) {
                    return new SalaryEvaluation(
                            100.0,
                            "Mức lương đáp ứng vượt kỳ vọng: Tin tuyển dụng " + jobRangeFmt
                                    + " cao hơn hoặc bằng mức mong muốn tối thiểu " + expectedFmt + ".",
                            true
                    );
                }
                return new SalaryEvaluation(
                        100.0,
                        "Mức lương đáp ứng kỳ vọng: Mức trần tin tuyển dụng (" + formatVndPerMonth(maxSal)
                                + ", khoảng lương " + jobRangeFmt + ") đạt hoặc vượt mức mong muốn tối thiểu "
                                + expectedFmt + ".",
                        true
                );
            }

            double ratioScore = maxSal
                    .multiply(BigDecimal.valueOf(100))
                    .divide(expected, 4, RoundingMode.HALF_UP)
                    .doubleValue();
            double finalScore = roundTwoDecimals(clampScore(ratioScore));
            BigDecimal shortfall = expected.subtract(maxSal);

            return new SalaryEvaluation(
                    finalScore,
                    "Mức lương thấp hơn kỳ vọng: Mức tối đa của tin tuyển dụng (" + formatVndPerMonth(maxSal)
                            + ", khoảng lương " + jobRangeFmt + ") thấp hơn mức mong muốn tối thiểu "
                            + expectedFmt + " là " + formatVndPerMonth(shortfall) + ".",
                    true
            );
        }

        // Trường hợp chỉ có minSalary (không có maxSalary) -> tham khảo minSalary và ghi rõ giới hạn dữ liệu
        String minFmt = formatVndPerMonth(minSal);
        if (minSal.compareTo(expected) >= 0) {
            return new SalaryEvaluation(
                    100.0,
                    "Mức lương tối thiểu tham khảo đáp ứng kỳ vọng: Tin tuyển dụng chỉ công bố mức lương tối thiểu "
                            + minFmt + " (chưa có mức trần), đạt hoặc vượt mức mong muốn tối thiểu " + expectedFmt + ".",
                    true
            );
        }

        double ratioScore = minSal
                .multiply(BigDecimal.valueOf(100))
                .divide(expected, 4, RoundingMode.HALF_UP)
                .doubleValue();
        double finalScore = roundTwoDecimals(clampScore(ratioScore));
        BigDecimal shortfall = expected.subtract(minSal);

        return new SalaryEvaluation(
                finalScore,
                "Mức lương tham khảo thấp hơn kỳ vọng: Tin tuyển dụng chỉ công bố mức lương tối thiểu "
                        + minFmt + " (chưa có mức trần), thấp hơn mức mong muốn tối thiểu "
                        + expectedFmt + " là " + formatVndPerMonth(shortfall) + ".",
                true
        );
    }

    private String formatVndPerMonth(BigDecimal amount) {
        if (amount == null) return "Chưa công bố";
        BigDecimal rounded = amount.setScale(0, RoundingMode.HALF_UP);
        return formatWithDots(rounded) + " VNĐ/tháng";
    }

    private String formatVndRange(BigDecimal minSal, BigDecimal maxSal) {
        BigDecimal minRounded = minSal.setScale(0, RoundingMode.HALF_UP);
        BigDecimal maxRounded = maxSal.setScale(0, RoundingMode.HALF_UP);
        return formatWithDots(minRounded) + " - " + formatWithDots(maxRounded) + " VNĐ/tháng";
    }

    private String formatWithDots(BigDecimal integerAmount) {
        String digits = integerAmount.abs().toPlainString();
        StringBuilder sb = new StringBuilder();
        int len = digits.length();
        for (int i = 0; i < len; i++) {
            if (i > 0 && (len - i) % 3 == 0) {
                sb.append('.');
            }
            sb.append(digits.charAt(i));
        }
        return integerAmount.signum() < 0 ? "-" + sb : sb.toString();
    }

    private boolean isSalaryCliche(String reason) {
        if (reason == null) return false;
        return reason.toLowerCase(Locale.ROOT).contains(SALARY_CLICHE_PHRASE);
    }

    private JobRecommendationResponse calculateMatchingByLlmPrompting(CandidateInfo candidate, Job job) {
        String cleanKey = resolveApiKey();
        if (cleanKey.isEmpty()) return null;

        try {
            SalaryEvaluation salaryEval = evaluateSalary(candidate, job);
            String prompt = buildLlmPromptingPrompt(candidate, job, salaryEval);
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

            double skillMatch = clampScore(parseFlexibleDouble(root.path("skillMatchScore"), 80.0));
            double locationMatch = clampScore(parseFlexibleDouble(root.path("locationMatchScore"), 80.0));
            double expMatch = clampScore(parseFlexibleDouble(root.path("experienceMatchScore"), 80.0));
            double titleCategoryMatch = clampScore(parseFlexibleDouble(root.path("titleCategoryMatchScore"), 80.0));

            // Điểm lương luôn tính thống nhất bằng công thức backend, không dùng điểm do Gemini tự suy đoán
            double calculatedTotal = calculateWeightedTotal(
                    skillMatch, locationMatch, titleCategoryMatch,
                    salaryEval.score(), expMatch
            );

            int matchScore = (int) Math.round(clampScore(calculatedTotal));

            List<String> matchReasons = new ArrayList<>();
            JsonNode reasonsNode = root.path("matchReasons");
            if (reasonsNode.isArray()) {
                for (JsonNode r : reasonsNode) {
                    if (r != null && !r.asText().isBlank()) {
                        String text = r.asText().trim();
                        if (!isSalaryCliche(text)) {
                            matchReasons.add(text);
                        }
                    }
                }
            }
            if (!matchReasons.contains(salaryEval.reason())) {
                matchReasons.add(salaryEval.reason());
            }

            return JobRecommendationResponse.builder()
                    .job(mapToJobResponse(job))
                    .matchScore(matchScore)
                    .matchReasons(matchReasons)
                    .skillMatchScore(roundTwoDecimals(skillMatch))
                    .locationMatchScore(roundTwoDecimals(locationMatch))
                    .experienceMatchScore(roundTwoDecimals(expMatch))
                    .titleCategoryMatchScore(roundTwoDecimals(titleCategoryMatch))
                    .salaryMatchScore(salaryEval.score())
                    .salaryEvaluated(salaryEval.evaluated())
                    .salaryReason(salaryEval.reason())
                    .build();
        } catch (Exception e) {
            log.warn("[LLM Prompting Error] Fallback về Hybrid Matching: {}", e.getMessage());
            return null;
        }
    }

    private String buildLlmPromptingPrompt(CandidateInfo candidate, Job job, SalaryEvaluation salaryEval) {
        String candidateSkillsStr = (candidate.getSkills() == null || candidate.getSkills().isEmpty())
                ? "Chưa cập nhật kỹ năng"
                : candidate.getSkills().stream().map(Skill::getName).collect(Collectors.joining(", "));

        String jobSkillsStr = (job.getSkills() == null || job.getSkills().isEmpty())
                ? "Không bắt buộc cụ thể"
                : job.getSkills().stream().map(Skill::getName).collect(Collectors.joining(", "));

        String expectedSalaryStr = (candidate.getExpectedSalary() != null && candidate.getExpectedSalary().compareTo(BigDecimal.ZERO) > 0)
                ? formatVndPerMonth(candidate.getExpectedSalary())
                : "Chưa cập nhật";

        String minSalaryStr = (job.getMinSalary() != null && job.getMinSalary().compareTo(BigDecimal.ZERO) > 0)
                ? formatVndPerMonth(job.getMinSalary())
                : "Chưa công bố";

        String maxSalaryStr = (job.getMaxSalary() != null && job.getMaxSalary().compareTo(BigDecimal.ZERO) > 0)
                ? formatVndPerMonth(job.getMaxSalary())
                : "Chưa công bố";

        String backendSalarySummary = salaryEval.evaluated()
                ? salaryEval.score() + "/100 - " + salaryEval.reason()
                : SALARY_INSUFFICIENT_DATA_LABEL + " - " + salaryEval.reason();

        return """
            Bạn là Hệ thống AI Phân tích & Đánh giá mức độ Phù hợp Tuyển dụng (Hirify AI Matching Engine).
            Hãy so sánh chi tiết giữa Hồ sơ Ứng viên và Bài đăng Tuyển dụng bên dưới:

            THÔNG TIN ỨNG VIÊN:
            - Chức danh / Headline: %s
            - Vị trí mong muốn: %s
            - Tóm tắt năng lực: %s
            - Số năm kinh nghiệm: %s
            - Mức lương mong muốn tối thiểu: %s
            - Địa điểm cư trú: %s
            - Danh sách kỹ năng: [%s]

            THÔNG TIN CÔNG VIỆC:
            - Tiêu đề công việc: %s
            - Yêu cầu công việc: %s
            - Cấp bậc yêu cầu: %s
            - Mức lương tối thiểu: %s
            - Mức lương tối đa: %s
            - Kết quả đối chiếu mức lương từ backend: %s
            - Địa điểm làm việc: %s
            - Danh sách kỹ năng yêu cầu: [%s]

            QUY TẮC PHÒNG CHỐNG BỊA ĐẶT DỮ LIỆU (ANTI-HALLUCINATION RULES):
            1. Dựa trên sự thật 100%%: Nếu Ứng viên chưa điền kỹ năng, địa điểm hoặc mức lương mong muốn, hãy thẳng thắn ghi trong matchReasons là hồ sơ chưa đủ dữ liệu.
            2. Tuyệt đối KHÔNG tự ý suy đoán ứng viên có kỹ năng hoặc kỳ vọng lương nếu họ chưa khai báo.
            3. Đảm bảo mọi điểm số thành phần bạn đánh giá là số thực trong khoảng từ 0.0 đến 100.0.
            4. ĐÁNH GIÁ MINH BẠCH & KHÁCH QUAN: Nếu bài tuyển dụng là cấp bậc Senior/Lead nhưng ứng viên chỉ có 1-3 năm kinh nghiệm, matchReasons BẮT BUỘC phải chỉ ra khoảng cách kinh nghiệm, tuyệt đối KHÔNG khen ngợi là "đáp ứng tốt" hay "hoàn hảo".
            5. VỀ MỨC LƯƠNG: KHÔNG tự suy đoán hay tạo điểm mức lương. Chỉ giải thích dựa trên dữ liệu thực tế (lương mong muốn của ứng viên, lương tối thiểu và tối đa của công việc). Tuyệt đối KHÔNG dùng cụm từ "Mức lương minh bạch và cạnh tranh".

            YÊU CẦU ĐẦU RA (STRICTLY JSON ONLY):
            Hãy trả về MỘT CHUỖI JSON DUY NHẤT (không markdown, không câu dẫn) với các trường:
            {
              "matchReasons": [<Mảng 2-4 chuỗi lý do ngắn gọn phù hợp và khách quan>],
              "skillMatchScore": <Số thực 0.0 - 100.0 điểm khớp kỹ năng>,
              "titleCategoryMatchScore": <Số thực 0.0 - 100.0 điểm khớp vị trí/chuyên môn>,
              "locationMatchScore": <Số thực 0.0 - 100.0 điểm khớp địa điểm>,
              "experienceMatchScore": <Số thực 0.0 - 100.0 điểm khớp kinh nghiệm/cấp bậc>
            }
            """.formatted(
                candidate.getHeadline() != null && !candidate.getHeadline().isBlank() ? candidate.getHeadline() : "Chưa cập nhật",
                candidate.getDesiredPosition() != null && !candidate.getDesiredPosition().isBlank() ? candidate.getDesiredPosition() : "Chưa cập nhật",
                candidate.getSummary() != null && !candidate.getSummary().isBlank() ? candidate.getSummary() : "Chưa có tóm tắt",
                candidate.getExperienceYears() != null ? candidate.getExperienceYears() + " năm" : "Chưa rõ kinh nghiệm",
                expectedSalaryStr,
                candidate.getLocation() != null && !candidate.getLocation().isBlank() ? candidate.getLocation() : "Chưa cập nhật",
                candidateSkillsStr,
                job.getTitle(),
                job.getRequirements() != null ? job.getRequirements() : "Theo mô tả công việc",
                job.getLevel() != null ? job.getLevel() : "Tất cả cấp bậc",
                minSalaryStr,
                maxSalaryStr,
                backendSalarySummary,
                job.getLocation() != null ? job.getLocation() : "Linh hoạt",
                jobSkillsStr
        );
    }

    String callGeminiRaw(String prompt, String key) {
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
        String normalized = Normalizer.normalize(text.trim().toLowerCase(), Normalizer.Form.NFD);
        return Pattern.compile("\\p{InCombiningDiacriticalMarks}+")
                .matcher(normalized)
                .replaceAll("")
                .replace('đ', 'd');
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