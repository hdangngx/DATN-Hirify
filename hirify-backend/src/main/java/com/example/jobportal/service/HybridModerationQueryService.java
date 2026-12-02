package com.example.jobportal.service;

import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.CompanyRecruiter;
import com.example.jobportal.entity.CompanyRecruiterRole;
import com.example.jobportal.entity.CompanyRecruiterStatus;
import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.entity.JobModerationAssessment;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.JobType;
import com.example.jobportal.entity.Skill;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.JobModerationAssessmentRepository;
import com.example.jobportal.repository.JobRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Read-only query service for Admin Hybrid Moderation Dashboard.
 * Uses batched queries (no N+1 SQL, no ML inference on read) and always keys
 * assessments/tasks by current job contentHash and active policy version.
 */
@Service
@SuppressWarnings("null")
public class HybridModerationQueryService {

    private final JobRepository jobs;
    private final JobModerationAssessmentRepository assessments;
    private final CompanyRecruiterRepository companyRecruiters;
    private final HybridModerationClient client;
    private final SecurityTransformerScannerService scanner;
    private final ObjectMapper mapper;
    @Autowired(required = false)
    private HybridModerationQueue queue;

    public HybridModerationQueryService(
            JobRepository jobs,
            JobModerationAssessmentRepository assessments,
            CompanyRecruiterRepository companyRecruiters,
            HybridModerationClient client,
            SecurityTransformerScannerService scanner,
            ObjectMapper mapper) {
        this.jobs = jobs;
        this.assessments = assessments;
        this.companyRecruiters = companyRecruiters;
        this.client = client;
        this.scanner = scanner;
        this.mapper = mapper;
    }

    public record CompanySummary(
            Long id,
            String name,
            String logoUrl,
            String website,
            String address,
            String companySize,
            String status
    ) {}

    public record ContactSummary(
            String name,
            String email,
            String phoneNumber,
            String role
    ) {}

    public record HybridSummary(
            String contentHash,
            boolean hybridEnabled,
            boolean automaticEnabled,
            String policyVersion,
            String analysisStatus,
            String analysisMessage,
            Double mlScore,
            String mlSignal,
            String reviewPriority,
            Integer ruleHitCount,
            List<String> ruleIds,
            List<HybridModerationClient.RuleHit> ruleHits,
            LocalDateTime analyzedAt,
            HybridModerationQueue.Automation automation,
            boolean manualReviewRequired,
            boolean automatedActionAllowed
    ) {}

    public record JobListItem(
            Long id,
            String title,
            String description,
            String requirements,
            String benefits,
            String level,
            String location,
            JobCategory category,
            JobType jobType,
            BigDecimal minSalary,
            BigDecimal maxSalary,
            JobStatus status,
            LocalDate deadline,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            CompanySummary company,
            ContactSummary contact,
            Set<SkillResponse> skills,
            String scannerRiskLevel,
            Double scannerTrustScore,
            String scannerWarning,
            HybridSummary hybrid
    ) {}

    public record ModerationSummaryStats(
            long pendingApprovalCount,
            long highPriorityCount,
            long elevatedPriorityCount,
            long standardPriorityCount,
            long notAnalyzedCount,
            long inProgressCount,
            long queuedCount,
            long processingCount,
            long retryingCount,
            long failedCount,
            long staleCount,
            long disabledCount,
            long publishedCount,
            long rejectedCount,
            long closedCount,
            long draftCount,
            long totalJobs,
            boolean hybridEnabled,
            boolean automaticEnabled,
            String policyVersion,
            Instant generatedAt
    ) {}

    private record JobResolved(Job job, String contentHash, HybridModerationService.View view) {}

    @Transactional(readOnly = true)
    public Page<JobListItem> listJobs(
            String status,
            String priority,
            String analysisState,
            String keyword,
            String sortBy,
            String sortDir,
            int page,
            int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(50, Math.max(1, size));
        List<JobStatus> statuses = resolveStatuses(status);
        String normalizedKeyword = keyword == null ? "" : keyword.trim();

        List<Job> candidates = jobs.findForAdminModeration(statuses, normalizedKeyword);
        List<JobResolved> resolved = resolveAll(candidates);

        String normalizedPriority = normalizeFilter(priority);
        String normalizedAnalysis = normalizeFilter(analysisState);

        List<JobResolved> filtered = resolved.stream()
                .filter(item -> matchesPriority(item.view(), normalizedPriority))
                .filter(item -> matchesAnalysisState(item.view(), normalizedAnalysis))
                .sorted(buildComparator(sortBy, sortDir))
                .toList();

        int total = filtered.size();
        int fromIndex = Math.min(safePage * safeSize, total);
        int toIndex = Math.min(fromIndex + safeSize, total);
        List<JobResolved> slice = filtered.subList(fromIndex, toIndex);

        if (slice.isEmpty()) {
            return new PageImpl<>(List.of(), PageRequest.of(safePage, safeSize), total);
        }

        List<Long> pageJobIds = slice.stream().map(r -> r.job().getId()).toList();
        Set<Long> pageCompanyIds = new HashSet<>();
        for (JobResolved r : slice) {
            if (r.job().getCompany() != null && r.job().getCompany().getId() != null) {
                pageCompanyIds.add(r.job().getCompany().getId());
            }
        }

        Map<Long, Set<SkillResponse>> skillsByJob = loadSkills(pageJobIds);
        Map<Long, ContactSummary> contactsByCompany = loadContacts(pageCompanyIds);

        List<JobListItem> items = slice.stream()
                .map(r -> toJobListItem(r, skillsByJob, contactsByCompany))
                .toList();

        return new PageImpl<>(items, PageRequest.of(safePage, safeSize), total);
    }

    @Transactional(readOnly = true)
    public JobListItem getJobDetail(Long jobId) {
        Job job = jobs.findWithCompanyById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));
        JobResolved resolved = resolveAll(List.of(job)).get(0);
        Map<Long, Set<SkillResponse>> skillsByJob = loadSkills(List.of(jobId));
        Set<Long> companyIds = job.getCompany() != null && job.getCompany().getId() != null
                ? Set.of(job.getCompany().getId())
                : Set.of();
        Map<Long, ContactSummary> contactsByCompany = loadContacts(companyIds);
        return toJobListItem(resolved, skillsByJob, contactsByCompany);
    }

    @Transactional(readOnly = true)
    public ModerationSummaryStats getSummary() {
        List<Job> pendingJobs = jobs.findWithCompanyByStatus(JobStatus.PENDING_APPROVAL);
        List<JobResolved> resolvedPending = resolveAll(pendingJobs);

        long high = 0;
        long elevated = 0;
        long standard = 0;
        long notAnalyzed = 0;
        long queued = 0;
        long processing = 0;
        long retrying = 0;
        long failed = 0;
        long stale = 0;
        long disabled = 0;

        for (JobResolved item : resolvedPending) {
            HybridModerationService.View view = item.view();
            String autoState = view.automation() == null ? null : view.automation().state();
            if ("PENDING".equals(autoState)) {
                queued++;
            } else if ("PROCESSING".equals(autoState)) {
                processing++;
            } else if ("RETRY_PENDING".equals(autoState)) {
                retrying++;
            } else if ("FAILED".equals(autoState) || (autoState == null && "UNAVAILABLE".equals(view.analysisStatus()))) {
                failed++;
            } else if ("COMPLETED".equals(view.analysisStatus()) && view.assessment() != null) {
                String p = view.assessment().reviewPriority();
                if ("HIGH".equals(p)) {
                    high++;
                } else if ("ELEVATED".equals(p)) {
                    elevated++;
                } else if ("STANDARD".equals(p)) {
                    standard++;
                } else {
                    notAnalyzed++;
                }
            } else {
                notAnalyzed++;
                if ("STALE".equals(autoState)) {
                    stale++;
                } else if ("DISABLED".equals(view.analysisStatus())) {
                    disabled++;
                }
            }
        }

        long inProgress = queued + processing + retrying;

        Map<JobStatus, Long> statusCounts = new HashMap<>();
        for (Object[] row : jobs.countGroupedByStatus()) {
            if (row != null && row.length >= 2 && row[0] instanceof JobStatus st && row[1] instanceof Number num) {
                statusCounts.put(st, num.longValue());
            }
        }
        long pendingCount = statusCounts.getOrDefault(JobStatus.PENDING_APPROVAL, (long) pendingJobs.size());
        long publishedCount = statusCounts.getOrDefault(JobStatus.PUBLISHED, 0L);
        long rejectedCount = statusCounts.getOrDefault(JobStatus.REJECTED, 0L);
        long closedCount = statusCounts.getOrDefault(JobStatus.CLOSED, 0L);
        long draftCount = statusCounts.getOrDefault(JobStatus.DRAFT, 0L);
        long totalJobs = statusCounts.values().stream().mapToLong(Long::longValue).sum();

        return new ModerationSummaryStats(
                pendingCount,
                high,
                elevated,
                standard,
                notAnalyzed,
                inProgress,
                queued,
                processing,
                retrying,
                failed,
                stale,
                disabled,
                publishedCount,
                rejectedCount,
                closedCount,
                draftCount,
                totalJobs,
                client.isEnabled(),
                queue != null && queue.isEnabled(),
                HybridModerationQueue.POLICY,
                Instant.now(Clock.systemUTC())
        );
    }

    private List<JobResolved> resolveAll(List<Job> jobList) {
        if (jobList.isEmpty()) {
            return List.of();
        }
        List<Long> jobIds = jobList.stream().map(Job::getId).toList();
        Map<HybridModerationQueue.TaskKey, HybridModerationQueue.Automation> taskMap =
                queue == null ? Map.of() : queue.statuses(jobIds);
        Map<HybridModerationQueue.TaskKey, JobModerationAssessment> assessmentMap = loadLatestAssessments(jobIds);

        boolean clientEnabled = client.isEnabled();
        List<JobResolved> result = new ArrayList<>(jobList.size());
        for (Job job : jobList) {
            String hash = HybridModerationService.hash(HybridModerationService.text(job));
            HybridModerationQueue.TaskKey key = new HybridModerationQueue.TaskKey(job.getId(), hash);
            HybridModerationQueue.Automation automation = taskMap.get(key);
            JobModerationAssessment assessmentRow = (automation == null || "COMPLETED".equals(automation.state()))
                    ? assessmentMap.get(key)
                    : null;
            HybridModerationService.View view = HybridModerationService.resolveView(
                    job.getId(), hash, automation, assessmentRow, clientEnabled, mapper);
            result.add(new JobResolved(job, hash, view));
        }
        return result;
    }

    private Map<HybridModerationQueue.TaskKey, JobModerationAssessment> loadLatestAssessments(List<Long> jobIds) {
        if (jobIds.isEmpty()) {
            return Map.of();
        }
        Map<HybridModerationQueue.TaskKey, JobModerationAssessment> map = new HashMap<>();
        for (int start = 0; start < jobIds.size(); start += 500) {
            List<Long> batch = jobIds.subList(start, Math.min(start + 500, jobIds.size()));
            for (JobModerationAssessment row : assessments.findByPolicyVersionAndJob_IdInOrderByIdDesc(HybridModerationQueue.POLICY, batch)) {
                map.putIfAbsent(new HybridModerationQueue.TaskKey(row.getJob().getId(), row.getContentHash()), row);
            }
        }
        return map;
    }

    private Map<Long, Set<SkillResponse>> loadSkills(Collection<Long> jobIds) {
        if (jobIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, Set<SkillResponse>> map = new HashMap<>();
        for (Object[] row : jobs.findSkillPairsByJobIds(jobIds)) {
            Long jobId = ((Number) row[0]).longValue();
            Skill skill = (Skill) row[1];
            map.computeIfAbsent(jobId, k -> new HashSet<>()).add(
                    SkillResponse.builder()
                            .id(skill.getId())
                            .name(skill.getName())
                            .category(skill.getCategory())
                            .build()
            );
        }
        return map;
    }

    private Map<Long, ContactSummary> loadContacts(Collection<Long> companyIds) {
        if (companyIds.isEmpty()) {
            return Map.of();
        }
        List<CompanyRecruiter> members = companyRecruiters.findWithRecruiterByCompanyIdsAndStatus(
                companyIds, CompanyRecruiterStatus.APPROVED);
        Map<Long, CompanyRecruiter> bestByCompany = new HashMap<>();
        for (CompanyRecruiter cr : members) {
            if (cr.getCompany() == null || cr.getRecruiter() == null) {
                continue;
            }
            Long cid = cr.getCompany().getId();
            bestByCompany.merge(cid, cr, (existing, candidate) -> {
                boolean existingMain = existing.getRole() == CompanyRecruiterRole.MAIN_HR;
                boolean candidateMain = candidate.getRole() == CompanyRecruiterRole.MAIN_HR;
                if (candidateMain && !existingMain) return candidate;
                if (existingMain && !candidateMain) return existing;
                long existingId = existing.getId() == null ? Long.MAX_VALUE : existing.getId();
                long candidateId = candidate.getId() == null ? Long.MAX_VALUE : candidate.getId();
                return candidateId < existingId ? candidate : existing;
            });
        }
        Map<Long, ContactSummary> result = new HashMap<>();
        for (var entry : bestByCompany.entrySet()) {
            CompanyRecruiter cr = entry.getValue();
            User u = cr.getRecruiter();
            result.put(entry.getKey(), new ContactSummary(
                    u.getFullName(),
                    u.getEmail(),
                    u.getPhoneNumber(),
                    cr.getRole() != null ? cr.getRole().name() : null
            ));
        }
        return result;
    }

    private JobListItem toJobListItem(
            JobResolved resolved,
            Map<Long, Set<SkillResponse>> skillsByJob,
            Map<Long, ContactSummary> contactsByCompany) {
        Job job = resolved.job();
        HybridModerationService.View view = resolved.view();
        Company company = job.getCompany();

        String textForScan = (job.getTitle() != null ? job.getTitle() : "") + " "
                + (job.getDescription() != null ? job.getDescription() : "");
        SecurityTransformerScannerService.SecurityResult scanResult = client.isEnabled()
                ? scanner.scanJobForHybrid(textForScan)
                : scanner.scanContent(textForScan, null);
        double trustScore = Math.round((1.0 - scanResult.score()) * 100.0);

        HybridModerationClient.Assessment a = view.assessment();
        boolean completed = "COMPLETED".equals(view.analysisStatus()) && a != null;
        List<HybridModerationClient.RuleHit> ruleHits = completed ? a.ruleHits() : null;
        List<String> ruleIds = completed
                ? a.ruleHits().stream().map(HybridModerationClient.RuleHit::ruleId).toList()
                : null;

        HybridSummary hybrid = new HybridSummary(
                resolved.contentHash(),
                client.isEnabled(),
                queue != null && queue.isEnabled(),
                HybridModerationQueue.POLICY,
                view.analysisStatus(),
                view.message(),
                completed ? a.mlScore() : null,
                completed ? a.mlSignal() : null,
                completed ? a.reviewPriority() : null,
                completed ? a.ruleHits().size() : null,
                ruleIds,
                ruleHits,
                view.analyzedAt(),
                view.automation(),
                true,
                false
        );

        CompanySummary companySummary = company == null ? null : new CompanySummary(
                company.getId(),
                company.getName(),
                company.getLogoUrl(),
                company.getWebsite(),
                company.getAddress(),
                company.getCompanySize(),
                company.getStatus()
        );

        ContactSummary contact = company != null && company.getId() != null
                ? contactsByCompany.get(company.getId())
                : null;

        return new JobListItem(
                job.getId(),
                job.getTitle(),
                job.getDescription(),
                job.getRequirements(),
                job.getBenefits(),
                job.getLevel(),
                job.getLocation(),
                job.getCategory(),
                job.getJobType(),
                job.getMinSalary(),
                job.getMaxSalary(),
                job.getStatus(),
                job.getDeadline(),
                job.getCreatedAt(),
                job.getUpdatedAt(),
                companySummary,
                contact,
                skillsByJob.getOrDefault(job.getId(), Set.of()),
                scanResult.riskLevel() != null ? scanResult.riskLevel().name() : "SAFE",
                trustScore,
                scanResult.details(),
                hybrid
        );
    }

    private static List<JobStatus> resolveStatuses(String status) {
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)) {
            return List.of(JobStatus.values());
        }
        String clean = status.trim().toUpperCase(Locale.ROOT);
        if ("PENDING".equals(clean) || "PENDING_APPROVAL".equals(clean)) {
            return List.of(JobStatus.PENDING_APPROVAL);
        }
        if ("REJECTED_CLOSED".equals(clean) || "CLOSED_REJECTED".equals(clean)) {
            return List.of(JobStatus.REJECTED, JobStatus.CLOSED);
        }
        try {
            return List.of(JobStatus.valueOf(clean));
        } catch (IllegalArgumentException ignored) {
            return List.of(JobStatus.values());
        }
    }

    private static String normalizeFilter(String value) {
        if (value == null || value.isBlank()) {
            return "ALL";
        }
        return value.trim().toUpperCase(Locale.ROOT);
    }

    private static boolean matchesPriority(HybridModerationService.View view, String priority) {
        if ("ALL".equals(priority)) {
            return true;
        }
        boolean completed = "COMPLETED".equals(view.analysisStatus()) && view.assessment() != null;
        if ("NONE".equals(priority)) {
            return !completed;
        }
        return completed && priority.equalsIgnoreCase(view.assessment().reviewPriority());
    }

    private static boolean matchesAnalysisState(HybridModerationService.View view, String analysisState) {
        if ("ALL".equals(analysisState)) {
            return true;
        }
        String autoState = view.automation() == null ? null : view.automation().state();
        boolean inProgress = "PENDING".equals(autoState) || "PROCESSING".equals(autoState) || "RETRY_PENDING".equals(autoState);
        boolean failed = "FAILED".equals(autoState) || (autoState == null && "UNAVAILABLE".equals(view.analysisStatus()));
        boolean completed = "COMPLETED".equals(view.analysisStatus());

        return switch (analysisState) {
            case "COMPLETED" -> completed;
            case "IN_PROGRESS" -> inProgress;
            case "PENDING" -> "PENDING".equals(autoState);
            case "PROCESSING" -> "PROCESSING".equals(autoState);
            case "RETRY_PENDING" -> "RETRY_PENDING".equals(autoState);
            case "FAILED" -> failed;
            case "STALE" -> "STALE".equals(autoState);
            case "DISABLED" -> "DISABLED".equals(view.analysisStatus()) && !inProgress && !failed;
            case "NOT_ANALYZED" -> !completed && !inProgress && !failed;
            default -> true;
        };
    }

    private static Comparator<JobResolved> buildComparator(String sortBy, String sortDir) {
        String field = sortBy == null ? "createdAt" : sortBy.trim();
        boolean asc = "asc".equalsIgnoreCase(sortDir);

        Comparator<JobResolved> createdDesc = Comparator
                .<JobResolved, LocalDateTime>comparing(r -> r.job().getCreatedAt(), Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(r -> r.job().getId(), Comparator.nullsLast(Comparator.reverseOrder()));

        if ("priority".equalsIgnoreCase(field)) {
            return (a, b) -> {
                int rankA = priorityRank(a.view());
                int rankB = priorityRank(b.view());
                boolean hasA = rankA > 0;
                boolean hasB = rankB > 0;
                if (hasA != hasB) {
                    return hasA ? -1 : 1; // Always keep assessed priorities before unanalyzed rows.
                }
                if (hasA) {
                    int cmp = asc ? Integer.compare(rankA, rankB) : Integer.compare(rankB, rankA);
                    if (cmp != 0) return cmp;
                    double scoreA = a.view().assessment().mlScore();
                    double scoreB = b.view().assessment().mlScore();
                    int scoreCmp = asc ? Double.compare(scoreA, scoreB) : Double.compare(scoreB, scoreA);
                    if (scoreCmp != 0) return scoreCmp;
                }
                return createdDesc.compare(a, b);
            };
        }

        if ("analyzedAt".equalsIgnoreCase(field)) {
            return (a, b) -> {
                LocalDateTime tA = a.view().analyzedAt();
                LocalDateTime tB = b.view().analyzedAt();
                if (tA == null && tB == null) return createdDesc.compare(a, b);
                if (tA == null) return 1;
                if (tB == null) return -1;
                int cmp = asc ? tA.compareTo(tB) : tB.compareTo(tA);
                return cmp != 0 ? cmp : createdDesc.compare(a, b);
            };
        }

        if (asc) {
            return Comparator
                    .<JobResolved, LocalDateTime>comparing(r -> r.job().getCreatedAt(), Comparator.nullsLast(Comparator.naturalOrder()))
                    .thenComparing(r -> r.job().getId(), Comparator.nullsLast(Comparator.naturalOrder()));
        }
        return createdDesc;
    }

    private static int priorityRank(HybridModerationService.View view) {
        if (!"COMPLETED".equals(view.analysisStatus()) || view.assessment() == null) {
            return 0;
        }
        return switch (String.valueOf(view.assessment().reviewPriority())) {
            case "HIGH" -> 3;
            case "ELEVATED" -> 2;
            case "STANDARD" -> 1;
            default -> 0;
        };
    }
}
