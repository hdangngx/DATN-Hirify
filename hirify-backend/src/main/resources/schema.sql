-- =============================================================================
-- HIRIFY - DATABASE SCHEMA
-- Dùng cho profile dev với H2 PostgreSQL Mode hoặc khởi tạo CSDL mới
-- =============================================================================

-- Xóa bảng theo thứ tự phụ thuộc khóa ngoại
DROP TABLE IF EXISTS applications CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS resumes CASCADE;
DROP TABLE IF EXISTS job_skills CASCADE;
DROP TABLE IF EXISTS saved_jobs CASCADE;
DROP TABLE IF EXISTS job_moderation_assessments CASCADE;
DROP TABLE IF EXISTS jobs CASCADE;
DROP TABLE IF EXISTS company_recruiters CASCADE;
DROP TABLE IF EXISTS candidate_skills CASCADE;
DROP TABLE IF EXISTS skills CASCADE;

-- Bảng cũ, giữ DROP để dọn schema legacy
DROP TABLE IF EXISTS recruiter_profiles CASCADE;
DROP TABLE IF EXISTS candidate_profiles CASCADE;
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS chat_sessions CASCADE;
DROP TABLE IF EXISTS companies CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- =============================================================================
-- 1. ROLES
-- =============================================================================
CREATE TABLE roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255)
);

-- =============================================================================
-- 2. USERS
-- =============================================================================
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20),
    avatar_url VARCHAR(255),
    role_id BIGINT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    refresh_token VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE RESTRICT
);

CREATE TABLE notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,
    reference_id BIGINT,
    reference_url VARCHAR(255),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP
);

-- =============================================================================
-- 3. COMPANIES
-- =============================================================================
CREATE TABLE companies (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    logo_url VARCHAR(255),
    website VARCHAR(255),
    address VARCHAR(255),
    description TEXT,
    company_size VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================================
-- 4. CANDIDATE PROFILES
-- =============================================================================
CREATE TABLE candidate_profiles (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    headline VARCHAR(255),
    desired_position VARCHAR(150), -- Bổ sung trường vị trí mong muốn cho AI tự động điền
    summary TEXT,
    experience_years INT,          -- Đã có: Số năm kinh nghiệm
    expected_salary NUMERIC(15, 2), -- Mức lương mong muốn tối thiểu (VNĐ/tháng)
    location VARCHAR(150),
    resume_url VARCHAR(255),
    portfolio_url VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_candidate_profiles_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

-- =============================================================================
-- 5. SKILLS
-- =============================================================================
CREATE TABLE skills (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    category VARCHAR(50)
);

-- =============================================================================
-- 6. CANDIDATE SKILLS
-- =============================================================================
CREATE TABLE candidate_skills (
    candidate_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    PRIMARY KEY (candidate_id, skill_id),
    CONSTRAINT fk_candidate_skills_candidate
        FOREIGN KEY (candidate_id)
        REFERENCES candidate_profiles(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_candidate_skills_skill
        FOREIGN KEY (skill_id)
        REFERENCES skills(id)
        ON DELETE CASCADE
);

-- =============================================================================
-- 7. COMPANY RECRUITERS
-- =============================================================================
CREATE TABLE company_recruiters (
    id BIGSERIAL PRIMARY KEY,
    recruiter_id BIGINT NOT NULL,
    company_id BIGINT NOT NULL,
    role VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_company_recruiter
        UNIQUE (company_id, recruiter_id),
    CONSTRAINT fk_company_recruiters_user
        FOREIGN KEY (recruiter_id)
        REFERENCES users(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_company_recruiters_company
        FOREIGN KEY (company_id)
        REFERENCES companies(id)
        ON DELETE CASCADE
);

-- =============================================================================
-- 8. JOBS
-- =============================================================================
CREATE TABLE jobs (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT,
    benefits TEXT,
    level VARCHAR(50),
    location VARCHAR(100),
    category VARCHAR(50),
    job_type VARCHAR(30),
    min_salary NUMERIC(15, 2),
    max_salary NUMERIC(15, 2),
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    deadline DATE,
    company_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_jobs_company
        FOREIGN KEY (company_id)
        REFERENCES companies(id)
        ON DELETE CASCADE
);

-- Experimental job review assessments; no automated job decisions.
CREATE TABLE IF NOT EXISTS job_moderation_assessments (
    id BIGSERIAL PRIMARY KEY,
    job_id BIGINT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    content_hash VARCHAR(64) NOT NULL,
    policy_version VARCHAR(160) NOT NULL DEFAULT 'legacy',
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

-- Saved jobs belong to the authenticated user, not the browser.
CREATE TABLE saved_jobs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id BIGINT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_saved_jobs_user_job UNIQUE (user_id, job_id)
);
CREATE INDEX idx_saved_jobs_user_id ON saved_jobs(user_id);

-- =============================================================================
-- 9. JOB SKILLS
-- =============================================================================
CREATE TABLE job_skills (
    job_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    PRIMARY KEY (job_id, skill_id),
    CONSTRAINT fk_job_skills_job
        FOREIGN KEY (job_id)
        REFERENCES jobs(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_job_skills_skill
        FOREIGN KEY (skill_id)
        REFERENCES skills(id)
        ON DELETE CASCADE
);

-- =============================================================================
-- 10. RESUMES (Đã bổ sung extracted_text và parsing_status)
-- =============================================================================
CREATE TABLE resumes (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    file_url VARCHAR(255) NOT NULL,
    original_file_name VARCHAR(255),
    stored_file_name VARCHAR(255),
    content_type VARCHAR(100),
    file_size BIGINT,
    is_default BOOLEAN DEFAULT FALSE,
    candidate_id BIGINT NOT NULL,
    extracted_text TEXT,                       -- Bổ sung lưu văn bản trích xuất
    parsed_data TEXT,                          -- Bổ sung lưu JSON kết quả phân tích CV
    parsing_status VARCHAR(20) DEFAULT 'PENDING',-- Bổ sung trạng thái parse (PENDING, PARSING, SUCCESS, FAILED, SUSPICIOUS)
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_resumes_candidate
        FOREIGN KEY (candidate_id)
        REFERENCES candidate_profiles(id)
        ON DELETE CASCADE
);

-- =============================================================================
-- 11. APPLICATIONS
-- =============================================================================
CREATE TABLE applications (
    id BIGSERIAL PRIMARY KEY,
    job_id BIGINT NOT NULL,
    candidate_id BIGINT NOT NULL,
    cover_letter TEXT,
    resume_url VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_applications_job
        FOREIGN KEY (job_id)
        REFERENCES jobs(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_applications_candidate
        FOREIGN KEY (candidate_id)
        REFERENCES candidate_profiles(id)
        ON DELETE CASCADE,
    CONSTRAINT uk_application_job_candidate
        UNIQUE (job_id, candidate_id)
);

-- =============================================================================
-- 12. CHAT SESSIONS
-- =============================================================================
CREATE TABLE chat_sessions (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    title VARCHAR(200),
    messages TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_chat_sessions_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

-- =============================================================================
-- 12.1. CHAT MESSAGES (Chuẩn hóa lưu trữ từng tin nhắn)
-- =============================================================================
CREATE TABLE chat_messages (
    id BIGSERIAL PRIMARY KEY,
    session_id BIGINT NOT NULL,
    sender VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    feedback VARCHAR(20),
    feedback_note TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_chat_messages_session
        FOREIGN KEY (session_id)
        REFERENCES chat_sessions(id)
        ON DELETE CASCADE
);

CREATE INDEX idx_chat_messages_session ON chat_messages(session_id);

-- =============================================================================
-- 13. CV SECURITY CHECKS (Bổ sung lưu vết kiểm tra an toàn tệp)
-- =============================================================================
CREATE TABLE IF NOT EXISTS cv_security_checks (
    id BIGSERIAL PRIMARY KEY,
    resume_id BIGINT NOT NULL,
    risk_level VARCHAR(20) NOT NULL,
    malicious_score DOUBLE PRECISION,
    scan_details TEXT,
    is_auto_blocked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cv_security_checks_resume
        FOREIGN KEY (resume_id)
        REFERENCES resumes(id)
        ON DELETE CASCADE
);

-- =============================================================================
-- 14. INTERVIEWS (Bảng quản lý lịch phỏng vấn)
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

CREATE INDEX IF NOT EXISTS idx_cv_security_checks_resume ON cv_security_checks(resume_id);

-- =============================================================================
-- INDEXES
-- =============================================================================
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_company_recruiters_company ON company_recruiters(company_id);
CREATE INDEX idx_company_recruiters_recruiter ON company_recruiters(recruiter_id);
CREATE INDEX idx_company_recruiters_status ON company_recruiters(status);
CREATE INDEX idx_jobs_company ON jobs(company_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_location ON jobs(location);
CREATE INDEX idx_applications_job ON applications(job_id);
CREATE INDEX idx_applications_candidate ON applications(candidate_id);
CREATE INDEX idx_chat_sessions_user ON chat_sessions(user_id);