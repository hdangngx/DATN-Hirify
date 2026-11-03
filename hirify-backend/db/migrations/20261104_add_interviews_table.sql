-- =============================================================================
-- HIRIFY MIGRATION: Bổ sung bảng quản lý lịch phỏng vấn (Interview Scheduling)
-- =============================================================================

CREATE TABLE IF NOT EXISTS interviews (
    id BIGSERIAL PRIMARY KEY,
    application_id BIGINT NOT NULL,
    interview_time TIMESTAMP NOT NULL,
    location_or_link VARCHAR(500) NOT NULL,
    interviewer_name VARCHAR(150),
    notes TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_interviews_application
        FOREIGN KEY (application_id)
        REFERENCES applications(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_interviews_application ON interviews(application_id);
CREATE INDEX IF NOT EXISTS idx_interviews_time ON interviews(interview_time);
CREATE INDEX IF NOT EXISTS idx_interviews_status ON interviews(status);