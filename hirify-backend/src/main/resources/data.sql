-- 1. Thêm Roles
INSERT INTO roles (id, name, description) VALUES 
(1, 'ROLE_ADMIN', 'Quản trị viên hệ thống'),
(2, 'ROLE_RECRUITER', 'Nhà tuyển dụng'),
(3, 'ROLE_CANDIDATE', 'Ứng viên tìm việc');

-- 2. Thêm Skills mẫu
INSERT INTO skills (id, name, category) VALUES
(1, 'Java', 'Backend'),
(2, 'Spring Boot', 'Backend'),
(3, 'PostgreSQL', 'Database'),
(4, 'ReactJS', 'Frontend'),
(5, 'Docker', 'DevOps'),
(6, 'Python', 'Backend'),
(7, 'RESTful API', 'Backend');

-- 3. Thêm Tài khoản Mẫu (Mật khẩu mặc định là Password123! đã mã hóa BCrypt)
-- Hash BCrypt: $2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xD0m1bC.I8S/2C46
INSERT INTO users (id, email, password, full_name, phone_number, role_id, is_active) VALUES
(1, 'admin@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Hệ Thống Admin', '0901111111', 1, TRUE),
(2, 'recruiter@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Nguyễn Văn Tuyển', '0902222222', 2, TRUE),
(3, 'candidate@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Trần Văn Ứng', '0903333333', 3, TRUE);
ALTER TABLE users ALTER COLUMN id RESTART WITH 4;
-- 4. Thêm Công ty mẫu
INSERT INTO companies (id, name, website, address, description, company_size) VALUES
(1, 'Công ty Công nghệ FPT', 'https://fpt.com.vn', 'Hòa Lạc, Hà Nội', 'Tập đoàn công nghệ hàng đầu Việt Nam', '1000+ nhân viên');

-- 5. Thêm Hồ sơ mẫu
INSERT INTO recruiter_profiles (id, user_id, company_id, position) VALUES
(1, 2, 1, 'Trưởng phòng Nhân sự');

INSERT INTO candidate_profiles (id, user_id, title, experience_years, education, bio) VALUES
(1, 3, 'Lập trình viên Java Backend', 2, 'Cử nhân Công nghệ Thông tin', 'Lập trình viên Java tâm huyết với Spring Boot và REST API.');

-- 6. Gán Skill cho Candidate
INSERT INTO candidate_skills (candidate_profile_id, skill_id) VALUES
(1, 1),
(1, 2),
(1, 3);