package com.example.jobportal.service;

import com.example.jobportal.entity.*;
import com.example.jobportal.repository.*;
import com.example.jobportal.exception.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.*;
import java.util.*;

/** PostgreSQL durable outbox. Lock order for job mutations/completion: job, then task.
 * Claims only lock tasks, and commit before any model HTTP call. Claim tokens fence
 * late results after lease recovery; no remote exactly-once guarantee is assumed.
 */
@Service
@SuppressWarnings("null")
public class HybridModerationQueue {
    public static final String POLICY = "input-v1:xlmr-emscad-virecax-2eb4a31d7812:v6.0.0:threshold-0.23:vi-text-rules-0.1.0:hybrid-queue-v6";
    private final JdbcTemplate jdbc;
    private final JobRepository jobs;
    private final JobModerationAssessmentRepository assessments;
    private final HybridModerationClient client;
    private final ObjectMapper mapper;
    private final TransactionTemplate tx;
    private final boolean automatic;
    private final int maxAttempts;
    private final long backoffSeconds;
    private final long leaseSeconds;

    public HybridModerationQueue(JdbcTemplate jdbc, JobRepository jobs,
            JobModerationAssessmentRepository assessments, HybridModerationClient client,
            ObjectMapper mapper, PlatformTransactionManager manager,
            @Value("${app.ai.hybrid-moderation.automatic-enabled:false}") boolean automatic,
            @Value("${app.ai.hybrid-moderation.max-attempts:3}") int maxAttempts,
            @Value("${app.ai.hybrid-moderation.retry-base-seconds:10}") long backoffSeconds,
            @Value("${app.ai.hybrid-moderation.lease-seconds:120}") long leaseSeconds,
            @Value("${app.ai.hybrid-moderation.read-timeout-ms:30000}") int readTimeout,
            @Value("${app.ai.hybrid-moderation.connect-timeout-ms:2000}") int connectTimeout) {
        this.jdbc=jdbc; this.jobs=jobs; this.assessments=assessments; this.client=client; this.mapper=mapper;
        this.tx=new TransactionTemplate(manager); this.automatic=automatic;
        if (maxAttempts < 1 || maxAttempts > 10 || backoffSeconds < 1 || backoffSeconds > 3600
                || leaseSeconds * 1000 <= (long) readTimeout + connectTimeout + 10000)
            throw new IllegalArgumentException("Invalid hybrid retry/lease configuration");
        this.maxAttempts=maxAttempts; this.backoffSeconds=backoffSeconds; this.leaseSeconds=leaseSeconds;
    }
    public boolean isEnabled() { return automatic && client.isEnabled(); }
    public record Automation(Long taskId, String state, int attemptCount, int retryCount, int maxAttempts,
            Instant requestedAt, Instant lastAttemptAt, Instant lastAnalyzedAt, Instant nextAttemptAt, String lastErrorCode,
            String lastError, String policyVersion) {}
    public record TaskKey(long jobId, String contentHash) {}
    public record Claim(long id, long jobId, String contentHash, String token, int attempt) {}
    private record Task(Automation view, Long assessmentId) {}

    /** MUST join the transaction saving the job; a rollback also rolls back this insert. */
    @Transactional(propagation=Propagation.MANDATORY)
    public void enqueue(Job job) { if (isEnabled()) enqueueLocked(job, false); }

    @Transactional
    public void request(Long jobId) {
        Job job=jobs.findForUpdate(jobId).orElseThrow(() -> new ResourceNotFoundException("Job","id",jobId));
        if (job.getStatus()!=JobStatus.PENDING_APPROVAL) throw new BadRequestException("Only jobs pending approval can be analyzed.");
        if (isEnabled()) enqueueLocked(job,true);
    }
    private void enqueueLocked(Job job, boolean force) {
        if (job.getStatus()!=JobStatus.PENDING_APPROVAL) return;
        // Flush managed edits before JDBC writes (new identity ids already exist).
        jobs.flush();
        String hash=HybridModerationService.hash(HybridModerationService.text(job));
        jdbc.update("""
            UPDATE job_moderation_tasks SET state='STALE',claim_token=NULL,lease_until=NULL,updated_at=clock_timestamp()
            WHERE job_id=? AND (content_hash<>? OR policy_version<>?)
              AND state IN ('PENDING','RETRY_PENDING','PROCESSING')
            """,job.getId(),hash,POLICY);
        var reusable = force ? null : assessments.findFirstByJob_IdAndContentHashAndPolicyVersionOrderByIdDesc(job.getId(),hash,POLICY)
            .filter(a -> "COMPLETED".equals(a.getAnalysisStatus())).orElse(null);
        jdbc.update("""
            INSERT INTO job_moderation_tasks(job_id,content_hash,policy_version,state,assessment_id)
            VALUES (?,?,?,?,?) ON CONFLICT (job_id,content_hash,policy_version) DO NOTHING
            """,job.getId(),hash,POLICY,reusable==null?"PENDING":"COMPLETED",reusable==null?null:reusable.getId());
        // An active request is coalesced even for explicit Admin requests. A new manual
        // request after terminal failure starts a separate bounded retry cycle.
        jdbc.update("""
            UPDATE job_moderation_tasks SET state='PENDING',attempt_count=0,available_at=clock_timestamp(),
              requested_at=clock_timestamp(),updated_at=clock_timestamp(),assessment_id=NULL,
              last_error=NULL,last_error_code=NULL,last_attempt_at=NULL,claim_token=NULL,lease_until=NULL
            WHERE job_id=? AND content_hash=? AND policy_version=?
              AND (state='STALE' OR (? AND state IN ('COMPLETED','FAILED')))
            """,job.getId(),hash,POLICY,force);
    }
    public Automation status(Long jobId, String hash) {
        if (!isEnabled()) return null;
        var rows=jdbc.query("""
            SELECT t.*,a.created_at AS last_analyzed_at FROM job_moderation_tasks t
            LEFT JOIN job_moderation_assessments a ON a.id=t.assessment_id
            WHERE t.job_id=? AND t.content_hash=? AND t.policy_version=?
            """,(r,n)->task(r),jobId,hash,POLICY);
        return rows.isEmpty()?null:rows.get(0).view();
    }

    public Map<TaskKey, Automation> statuses(Collection<Long> jobIds) {
        if (!isEnabled() || jobIds == null || jobIds.isEmpty()) return Map.of();
        NamedParameterJdbcTemplate named = new NamedParameterJdbcTemplate(jdbc);
        List<Long> ids = new ArrayList<>(jobIds);
        Map<TaskKey, Automation> result = new HashMap<>();
        for (int start = 0; start < ids.size(); start += 500) {
            List<Long> batch = ids.subList(start, Math.min(start + 500, ids.size()));
            var params = new MapSqlParameterSource()
                    .addValue("policy", POLICY)
                    .addValue("jobIds", batch);
            named.query("""
                    SELECT t.*, a.created_at AS last_analyzed_at
                    FROM job_moderation_tasks t
                    LEFT JOIN job_moderation_assessments a ON a.id = t.assessment_id
                    WHERE t.policy_version = :policy AND t.job_id IN (:jobIds)
                    """, params, r -> {
                result.put(new TaskKey(r.getLong("job_id"), r.getString("content_hash")), task(r).view());
            });
        }
        return result;
    }
    private Task task(ResultSet r) throws SQLException {
        return new Task(new Automation(r.getLong("id"),r.getString("state"),r.getInt("attempt_count"),
            Math.max(0,r.getInt("attempt_count")-1),maxAttempts,instant(r,"requested_at"),instant(r,"last_attempt_at"),
            r.getTimestamp("last_analyzed_at")==null?null:r.getTimestamp("last_analyzed_at").toLocalDateTime().toInstant(ZoneOffset.UTC),
            Set.of("PENDING","RETRY_PENDING").contains(r.getString("state"))?instant(r,"available_at"):null,
            r.getString("last_error_code"),r.getString("last_error"),r.getString("policy_version")),
            r.getObject("assessment_id",Long.class));
    }
    private static Instant instant(ResultSet r,String key) throws SQLException {
        var value=r.getTimestamp(key); return value==null?null:value.toInstant();
    }
    /** Database clock determines leases across JVMs. Recovery never resets attempt_count. */
    public Claim claim() {
        if (!isEnabled()) return null;
        return tx.execute(s -> {
            jdbc.update("""
                UPDATE job_moderation_tasks SET state=CASE WHEN attempt_count>=? THEN 'FAILED' ELSE 'RETRY_PENDING' END,
                  claim_token=NULL,lease_until=NULL,available_at=clock_timestamp()+ (LEAST(3600, ? * power(2,GREATEST(attempt_count-1,0))) * interval '1 second'),
                  last_error='Worker lease expired; manual review remains available.',last_error_code='LEASE_EXPIRED',updated_at=clock_timestamp()
                WHERE state='PROCESSING' AND lease_until<clock_timestamp()
                """,maxAttempts,backoffSeconds);
            var rows=jdbc.query("""
                SELECT id,job_id,content_hash,attempt_count FROM job_moderation_tasks
                WHERE state IN ('PENDING','RETRY_PENDING') AND available_at<=clock_timestamp()
                  AND policy_version=? AND attempt_count<?
                ORDER BY available_at,id LIMIT 1 FOR UPDATE SKIP LOCKED
                """,(r,n)->new Claim(r.getLong(1),r.getLong(2),r.getString(3),UUID.randomUUID().toString(),r.getInt(4)+1),POLICY,maxAttempts);
            if (rows.isEmpty()) return null;
            Claim c=rows.get(0);
            jdbc.update("""
                UPDATE job_moderation_tasks SET state='PROCESSING',attempt_count=?,claim_token=?,
                  lease_until=clock_timestamp()+(? * interval '1 second'),last_attempt_at=clock_timestamp(),updated_at=clock_timestamp()
                WHERE id=?
                """,c.attempt(),c.token(),leaseSeconds,c.id());
            return c;
        });
    }
    /** Public for deterministic recovery tests; invocation owns no database transaction. */
    @Transactional(propagation=Propagation.NEVER)
    public void process(Claim claim) {
        if (claim==null) return;
        String text=tx.execute(s -> {
            Integer owned=jdbc.queryForObject("SELECT count(*) FROM job_moderation_tasks WHERE id=? AND claim_token=? AND state='PROCESSING' AND lease_until>clock_timestamp()",Integer.class,claim.id(),claim.token());
            if (owned==null || owned==0) return null;
            var job=jobs.findById(claim.jobId()).orElse(null);
            return job!=null && job.getStatus()==JobStatus.PENDING_APPROVAL
                && claim.contentHash().equals(HybridModerationService.hash(HybridModerationService.text(job)))
                ?HybridModerationService.text(job):null;
        });
        if (text==null) { finish(claim,null); return; }
        finish(claim,client.analyze(text));
    }
    private void finish(Claim c, HybridModerationClient.Result result) {
        tx.executeWithoutResult(s -> {
            var job=jobs.findForUpdate(c.jobId()).orElse(null);
            var owned=jdbc.queryForList("""
                SELECT id FROM job_moderation_tasks WHERE id=? AND claim_token=? AND state='PROCESSING'
                  AND lease_until>clock_timestamp() FOR UPDATE
                """,c.id(),c.token());
            if (owned.isEmpty()) return; // Deleted, edited, or recovered by a newer worker.
            if (job==null || result==null || job.getStatus()!=JobStatus.PENDING_APPROVAL
                    || !c.contentHash().equals(HybridModerationService.hash(HybridModerationService.text(job)))) {
                jdbc.update("UPDATE job_moderation_tasks SET state='STALE',claim_token=NULL,lease_until=NULL,updated_at=clock_timestamp() WHERE id=?",c.id());
                return;
            }
            var a=result.assessment();
            String json=null;
            try { if (a!=null) json=mapper.writeValueAsString(a); }
            catch (Exception e) { throw new IllegalStateException("Cannot serialize hybrid assessment",e); }
            var row=assessments.saveAndFlush(JobModerationAssessment.builder().job(job).contentHash(c.contentHash())
                .policyVersion(POLICY).analysisStatus(result.status()).message(result.message())
                .mlScore(a==null?null:a.mlScore()).reviewPriority(a==null?null:a.reviewPriority())
                .analysisVersion(a==null?null:a.analysisVersion()).resultJson(json).createdAt(LocalDateTime.now(Clock.systemUTC())).build());
            String state=a!=null?"COMPLETED":result.retryable() && c.attempt()<maxAttempts?"RETRY_PENDING":"FAILED";
            long delay=Math.min(3600,backoffSeconds*(1L << Math.min(c.attempt()-1,10)));
            jdbc.update("""
                UPDATE job_moderation_tasks SET state=?,assessment_id=?,claim_token=NULL,lease_until=NULL,
                  last_error=?,last_error_code=?,available_at=clock_timestamp()+(? * interval '1 second'),updated_at=clock_timestamp()
                WHERE id=? AND claim_token=?
                """,state,row.getId(),a==null?result.message():null,a==null?result.errorCode():null,delay,c.id(),c.token());
        });
    }
}
