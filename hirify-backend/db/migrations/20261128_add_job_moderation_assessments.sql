-- Additive migration: do not run destructive dev schema against PostgreSQL.
CREATE TABLE IF NOT EXISTS job_moderation_assessments (
    id BIGSERIAL PRIMARY KEY,
    job_id BIGINT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    content_hash VARCHAR(64) NOT NULL,
    analysis_status VARCHAR(24) NOT NULL,
    message VARCHAR(255) NOT NULL,
    ml_score DOUBLE PRECISION,
    review_priority VARCHAR(16),
    analysis_version VARCHAR(32),
    result_json TEXT,
    created_at TIMESTAMP NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_job_moderation_current
    ON job_moderation_assessments(job_id, content_hash, id);
