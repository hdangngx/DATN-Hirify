package com.example.jobportal.service;

import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobModerationAssessment;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.JobModerationAssessmentRepository;
import com.example.jobportal.repository.JobRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Objects;
import java.util.Set;

@Service
@SuppressWarnings("null")
public class HybridModerationService {
    @org.springframework.beans.factory.annotation.Autowired
    private HybridModerationQueue queue;
    private final JobRepository jobs;
    private final JobModerationAssessmentRepository assessments;
    private final HybridModerationClient client;
    private final ObjectMapper mapper;
    private final TransactionTemplate read;
    private final TransactionTemplate write;

    public HybridModerationService(JobRepository jobs, JobModerationAssessmentRepository assessments,
            HybridModerationClient client, ObjectMapper mapper, PlatformTransactionManager transactionManager) {
        this.jobs = jobs;
        this.assessments = assessments;
        this.client = client;
        this.mapper = mapper;
        this.read = new TransactionTemplate(transactionManager);
        this.read.setReadOnly(true);
        this.read.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.write = new TransactionTemplate(transactionManager);
        this.write.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public record View(Long assessmentId, Long jobId, String contentHash, String analysisStatus, String message,
                       HybridModerationClient.Assessment assessment, LocalDateTime analyzedAt,
                       boolean manualReviewRequired, boolean automatedActionAllowed, HybridModerationQueue.Automation automation) {}
    private record Snapshot(String text, String hash) {}

    /** No database lock or transaction while waiting for HTTP. */
    public View analyzePendingJob(Long jobId) {
        if (queue != null && queue.isEnabled()) { queue.request(jobId); return latest(jobId); }
        Snapshot snapshot = Objects.requireNonNull(read.execute(tx -> {
            Job job = find(jobId);
            requirePending(job);
            String text = text(job);
            return new Snapshot(text, hash(text));
        }));
        if (!client.isEnabled()) return empty(jobId, snapshot.hash(), "DISABLED", "Hybrid moderation is disabled.");
        HybridModerationClient.Result result = client.analyze(snapshot.text());
        // Recheck both status and exact model input under the existing job lock before committing.
        return Objects.requireNonNull(write.execute(tx -> {
            Job current = jobs.findForUpdate(jobId).orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));
            requirePending(current);
            if (!snapshot.hash().equals(hash(text(current)))) {
                throw new BadRequestException("Job content changed during analysis. Please analyze again.");
            }
            var a = result.assessment();
            JobModerationAssessment row = JobModerationAssessment.builder()
                    .job(current).contentHash(snapshot.hash()).policyVersion(HybridModerationQueue.POLICY).analysisStatus(result.status()).message(result.message())
                    .mlScore(a == null ? null : a.mlScore()).reviewPriority(a == null ? null : a.reviewPriority())
                    .analysisVersion(a == null ? null : a.analysisVersion()).resultJson(serialize(a))
                    .createdAt(LocalDateTime.now(Clock.systemUTC())).build();
            return view(assessments.save(row), jobId);
        }));
    }

    /** Never returns an assessment for a different model input. */
    public View latest(Long jobId) {
        return Objects.requireNonNull(read.execute(tx -> {
            Job job = find(jobId);
            String contentHash = hash(text(job));
            var automation = queue == null ? null : queue.status(jobId, contentHash);
            JobModerationAssessment assessmentRow = (automation == null || "COMPLETED".equals(automation.state()))
                    ? assessments.findFirstByJob_IdAndContentHashAndPolicyVersionOrderByIdDesc(jobId, contentHash, HybridModerationQueue.POLICY).orElse(null)
                    : null;
            return resolveView(jobId, contentHash, automation, assessmentRow, client.isEnabled(), mapper);
        }));
    }

    static View resolveView(Long jobId, String contentHash, HybridModerationQueue.Automation automation,
                            JobModerationAssessment assessmentRow, boolean clientEnabled, ObjectMapper mapper) {
        if (automation != null && !"COMPLETED".equals(automation.state())) {
            String status = Set.of("FAILED", "RETRY_PENDING").contains(automation.state()) ? "UNAVAILABLE" : "NOT_ANALYZED";
            return new View(null, jobId, contentHash, status,
                    automation.lastError() == null
                            ? ("STALE".equals(automation.state()) ? "Analysis no longer applies; manual decision is unchanged." : "Analysis queued; manual review remains available.")
                            : automation.lastError(),
                    null, automation.lastAnalyzedAt() == null ? null : LocalDateTime.ofInstant(automation.lastAnalyzedAt(), java.time.ZoneOffset.UTC),
                    true, false, automation);
        }
        if (assessmentRow != null) {
            View parsed = view(assessmentRow, jobId, mapper);
            return new View(parsed.assessmentId(), parsed.jobId(), parsed.contentHash(), parsed.analysisStatus(),
                    parsed.message(), parsed.assessment(), parsed.analyzedAt(), true, false, automation);
        }
        return empty(jobId, contentHash, clientEnabled ? "NOT_ANALYZED" : "DISABLED",
                "No assessment for the current job content.");
    }

    private Job find(Long id) {
        return jobs.findById(id).orElseThrow(() -> new ResourceNotFoundException("Job", "id", id));
    }
    private static void requirePending(Job job) {
        if (job.getStatus() != JobStatus.PENDING_APPROVAL) {
            throw new BadRequestException("Only jobs pending approval can be analyzed.");
        }
    }
    static String text(Job job) {
        return String.join("\n", Objects.toString(job.getTitle(), ""), Objects.toString(job.getDescription(), ""),
                Objects.toString(job.getRequirements(), ""), Objects.toString(job.getBenefits(), "")).strip();
    }
    static String hash(String text) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) { throw new IllegalStateException("SHA-256 unavailable", ex); }
    }
    private String serialize(HybridModerationClient.Assessment a) {
        if (a == null) return null;
        try { return mapper.writeValueAsString(a); }
        catch (JsonProcessingException ex) { throw new IllegalStateException("Cannot serialize hybrid assessment"); }
    }
    private View view(JobModerationAssessment row, Long jobId) {
        return view(row, jobId, mapper);
    }

    private static View view(JobModerationAssessment row, Long jobId, ObjectMapper mapper) {
        try {
            var a = row.getResultJson() == null ? null : mapper.readValue(row.getResultJson(), HybridModerationClient.Assessment.class);
            return new View(row.getId(), jobId, row.getContentHash(), row.getAnalysisStatus(), row.getMessage(),
                    a, row.getCreatedAt(), true, false, null);
        } catch (JsonProcessingException ex) { throw new IllegalStateException("Stored hybrid assessment is invalid"); }
    }
    private static View empty(Long id, String hash, String status, String message) {
        return new View(null, id, hash, status, message, null, null, true, false, null);
    }
}
