-- Additive PostgreSQL migration. Step 9.5 verification: jobportal_ml_test ONLY.
-- Existing assessments remain audit records; policy_version=legacy is not reused.
ALTER TABLE job_moderation_assessments ADD COLUMN IF NOT EXISTS policy_version VARCHAR(160) NOT NULL DEFAULT 'legacy';
CREATE INDEX IF NOT EXISTS idx_job_moderation_policy ON job_moderation_assessments(job_id, content_hash, policy_version, id);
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
);
CREATE INDEX IF NOT EXISTS idx_moderation_tasks_due ON job_moderation_tasks(available_at,id)
    WHERE state IN ('PENDING','RETRY_PENDING');
CREATE INDEX IF NOT EXISTS idx_moderation_tasks_lease ON job_moderation_tasks(lease_until)
    WHERE state='PROCESSING';
