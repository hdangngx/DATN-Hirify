package com.example.jobportal.config;

import jakarta.annotation.PostConstruct;
import jakarta.persistence.EntityManagerFactory;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.util.Locale;

/**
 * Applies additive, non-destructive PostgreSQL DDL/indexes after Hibernate schema update
 * and before scheduled background workers begin polling.
 */
@Component
@RequiredArgsConstructor
public class DatabaseSchemaInitializer {

    private static final Logger log = LoggerFactory.getLogger(DatabaseSchemaInitializer.class);

    // Ensure JPA EntityManagerFactory (and Hibernate ddl-auto) completes before @PostConstruct runs.
    @SuppressWarnings("unused")
    private final EntityManagerFactory entityManagerFactory;
    private final DataSource dataSource;
    private final JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void ensurePostgresAdditiveSchema() {
        if (!isPostgreSql()) {
            return;
        }

        log.info("Checking non-destructive PostgreSQL additive schema and indexes...");

        jdbcTemplate.execute("""
            ALTER TABLE candidate_profiles
            ADD COLUMN IF NOT EXISTS expected_salary NUMERIC(15, 2) NULL
            """);

        jdbcTemplate.execute("""
            ALTER TABLE resumes
            ADD COLUMN IF NOT EXISTS parsed_data TEXT NULL
            """);

        jdbcTemplate.execute("""
            ALTER TABLE job_moderation_assessments
            ADD COLUMN IF NOT EXISTS policy_version VARCHAR(160) NOT NULL DEFAULT 'legacy'
            """);

        jdbcTemplate.execute("""
            CREATE INDEX IF NOT EXISTS idx_job_moderation_policy
            ON job_moderation_assessments(job_id, content_hash, policy_version, id)
            """);

        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS job_moderation_tasks (
                id BIGSERIAL PRIMARY KEY,
                job_id BIGINT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
                content_hash VARCHAR(64) NOT NULL,
                policy_version VARCHAR(160) NOT NULL,
                state VARCHAR(24) NOT NULL CHECK (state IN ('PENDING','PROCESSING','COMPLETED','RETRY_PENDING','FAILED','STALE')),
                attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
                available_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                lease_until TIMESTAMPTZ,
                claim_token VARCHAR(36),
                last_error VARCHAR(255),
                last_error_code VARCHAR(64),
                assessment_id BIGINT REFERENCES job_moderation_assessments(id) ON DELETE SET NULL,
                requested_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                last_attempt_at TIMESTAMPTZ,
                UNIQUE(job_id, content_hash, policy_version)
            )
            """);

        jdbcTemplate.execute("""
            CREATE INDEX IF NOT EXISTS idx_moderation_tasks_due
            ON job_moderation_tasks(available_at, id)
            WHERE state IN ('PENDING', 'RETRY_PENDING')
            """);

        jdbcTemplate.execute("""
            CREATE INDEX IF NOT EXISTS idx_moderation_tasks_lease
            ON job_moderation_tasks(lease_until)
            WHERE state = 'PROCESSING'
            """);

        ensureUniqueApprovedMainHrIndex();
        ensureUniqueApplicationJobCandidateIndex();
    }

    private void ensureUniqueApprovedMainHrIndex() {
        Integer duplicateCount = jdbcTemplate.queryForObject("""
            SELECT COUNT(*) FROM (
                SELECT company_id
                FROM company_recruiters
                WHERE role = 'MAIN_HR' AND status = 'APPROVED'
                GROUP BY company_id
                HAVING COUNT(*) > 1
            ) dup
            """, Integer.class);

        if (duplicateCount != null && duplicateCount > 0) {
            log.warn("Skipped ux_company_main_hr_approved index creation because {} company(s) have multiple approved MAIN_HR records.", duplicateCount);
            return;
        }

        jdbcTemplate.execute("""
            CREATE UNIQUE INDEX IF NOT EXISTS ux_company_main_hr_approved
            ON company_recruiters (company_id)
            WHERE role = 'MAIN_HR' AND status = 'APPROVED'
            """);
    }

    private void ensureUniqueApplicationJobCandidateIndex() {
        Integer duplicateCount = jdbcTemplate.queryForObject("""
            SELECT COUNT(*) FROM (
                SELECT job_id, candidate_id
                FROM applications
                GROUP BY job_id, candidate_id
                HAVING COUNT(*) > 1
            ) dup
            """, Integer.class);

        if (duplicateCount != null && duplicateCount > 0) {
            log.warn("Skipped ux_applications_job_candidate index creation because {} (job_id, candidate_id) pair(s) have duplicate application records.", duplicateCount);
            return;
        }

        jdbcTemplate.execute("""
            CREATE UNIQUE INDEX IF NOT EXISTS ux_applications_job_candidate
            ON applications (job_id, candidate_id)
            """);
    }

    private boolean isPostgreSql() {
        try (Connection connection = dataSource.getConnection()) {
            DatabaseMetaData metaData = connection.getMetaData();
            String productName = metaData.getDatabaseProductName();
            return productName != null && productName.toLowerCase(Locale.ROOT).contains("postgresql");
        } catch (Exception ex) {
            log.warn("Could not inspect database product metadata; skipping PostgreSQL additive schema check: {}", ex.getMessage());
            return false;
        }
    }
}
