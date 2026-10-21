-- =============================================================================
-- HIRIFY - DEVELOPMENT SEED DATA
-- =============================================================================

-- =============================================================================
-- 1. ROLES
-- =============================================================================

INSERT INTO roles (id, name, description) VALUES
(
    1,
    'ROLE_ADMIN',
    'Quản trị viên hệ thống'
),
(
    2,
    'ROLE_RECRUITER',
    'Nhà tuyển dụng'
),
(
    3,
    'ROLE_CANDIDATE',
    'Ứng viên tìm việc'
);

ALTER TABLE roles
ALTER COLUMN id RESTART WITH 4;

-- =============================================================================
-- 2. SKILLS
-- =============================================================================

INSERT INTO skills (id, name, category) VALUES
(1, 'Java', 'Backend'),
(2, 'Spring Boot', 'Backend'),
(3, 'PostgreSQL', 'Database'),
(4, 'ReactJS', 'Frontend'),
(5, 'Docker', 'DevOps'),
(6, 'Python', 'Backend'),
(7, 'RESTful API', 'Backend');

ALTER TABLE skills
ALTER COLUMN id RESTART WITH 8;

-- =============================================================================
-- 3. USERS
--
-- Mật khẩu của các tài khoản mẫu:
-- Password123!
-- =============================================================================

INSERT INTO users (
    id,
    email,
    password,
    full_name,
    phone_number,
    role_id,
    is_active
) VALUES
(
    1,
    'admin@gmail.com',
    '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.',
    'Hệ Thống Admin',
    '0901111111',
    1,
    TRUE
),
(
    2,
    'recruiter@gmail.com',
    '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.',
    'Nguyễn Văn Tuyển',
    '0902222222',
    2,
    TRUE
),
(
    3,
    'candidate@gmail.com',
    '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.',
    'Trần Văn Ứng',
    '0903333333',
    3,
    TRUE
);

ALTER TABLE users
ALTER COLUMN id RESTART WITH 4;

-- =============================================================================
-- 4. COMPANY
-- =============================================================================

INSERT INTO companies (
    id,
    name,
    website,
    address,
    description,
    company_size,
    status
) VALUES (
    1,
    'Công ty Công nghệ FPT',
    'https://fpt.com.vn',
    'Hòa Lạc, Hà Nội',
    'Tập đoàn công nghệ hàng đầu Việt Nam',
    '1000+ nhân viên',
    'APPROVED'
);
ALTER TABLE companies
ALTER COLUMN id RESTART WITH 2;

-- =============================================================================
-- 5. COMPANY RECRUITERS
--
-- recruiter@gmail.com là MAIN_HR của FPT.
-- Đây chỉ là tài khoản seed.
-- Recruiter đăng ký mới sẽ không tự động thuộc FPT.
-- =============================================================================

INSERT INTO company_recruiters (
    id,
    recruiter_id,
    company_id,
    role,
    status
) VALUES
(
    1,
    2,
    1,
    'MAIN_HR',
    'APPROVED'
);

ALTER TABLE company_recruiters
ALTER COLUMN id RESTART WITH 2;

-- =============================================================================
-- 6. CANDIDATE PROFILE
-- =============================================================================

INSERT INTO candidate_profiles (
    id,
    user_id,
    headline,
    summary,
    experience_years,
    location
) VALUES
(
    1,
    3,
    'Java Backend Developer',
    'Lập trình viên Java Backend có kinh nghiệm với Spring Boot và REST API.',
    2,
    'Hà Nội'
);

ALTER TABLE candidate_profiles
ALTER COLUMN id RESTART WITH 2;

-- =============================================================================
-- 7. CANDIDATE SKILLS
-- =============================================================================

INSERT INTO candidate_skills (
    candidate_id,
    skill_id
) VALUES
(1, 1),
(1, 2),
(1, 3);