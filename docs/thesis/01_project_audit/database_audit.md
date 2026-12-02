# Báo cáo Kiểm toán Cấu trúc Cơ sở Dữ liệu — Hệ thống Hirify

**Vai trò thực hiện:** Technical Auditor  
**Ngày kiểm toán:** 2026-12-02  
**Phạm vi:** Nhánh `main` tại thời điểm kiểm toán `2026-12-02` (entity, SQL schema và migration giữ nguyên từ commit `ae5a057` qua commit tài liệu `5abc997`).  
**Nguồn đối chiếu trực tiếp:**
- 27 tệp trong `hirify-backend/src/main/java/com/example/jobportal/entity/` (16 `@Entity`, 1 `@MappedSuperclass` `BaseEntity`, 10 `enum`).
- `hirify-backend/src/main/resources/schema.sql` (dùng cho H2 dev / tham chiếu lược đồ).
- 8 tệp migration trong `hirify-backend/db/migrations/`.
- `application.yml`, `application-dev.yml` (trong `hirify-backend/src/main/resources/`) và lớp `HybridModerationQueue.java`.

**Nguyên tắc:** Chỉ mô tả những bảng, cột, khóa và quan hệ có bằng chứng trực tiếp trong mã nguồn và migration; không tự thêm bảng hoặc quan hệ suy đoán; không chỉnh sửa database.

---

## Tổng quan Công nghệ và Cơ chế Quản lý Lược đồ

- **Hệ quản trị CSDL chính:** **PostgreSQL** (`postgres:16-alpine` trong `docker-compose.yml`), `spring.jpa.hibernate.ddl-auto: update` trong `application.yml`.
- **CSDL phát triển/test nhanh:** **H2 In-Memory** (`MODE=PostgreSQL`), `ddl-auto: none`, khởi tạo lại từ `schema.sql` và `data.sql` (`application-dev.yml`).
- **Lưu trữ tạm thời (Key-Value):** **Redis 7** (`redis:7-alpine`) lưu OTP (`otp:*`), cooldown (`otp-cooldown:*`), đăng ký chờ (`registration:*`), reset token (`reset-token:*`) và sliding-window rate limit chatbot (`RATE_LIMIT:CHAT:*`).
- **Quản lý migration:** Không dùng Flyway/Liquibase; có **8 tệp SQL migration thủ công** trong `hirify-backend/db/migrations/`:
  1. `20261019_unique_main_hr.sql`: Partial unique index `ux_company_main_hr_approved` (mỗi công ty chỉ có tối đa 1 `MAIN_HR` ở trạng thái `APPROVED`).
  2. `20261022_add_desired_position_candidate_profiles.sql`: Thêm cột `desired_position` vào `candidate_profiles`.
  3. `20261022_add_resume_parsing_fields.sql`: Thêm `extracted_text`, `parsing_status` vào `resumes`.
  4. `20261026_update_job_status_check_constraint.sql`: Cập nhật check constraint `jobs_status_check` (`DRAFT`, `PENDING_APPROVAL`, `PUBLISHED`, `REJECTED`, `CLOSED`).
  5. `20261104_add_interviews_table.sql`: Tạo bảng `interviews` và 3 index.
  6. `20261105_add_saved_jobs.sql`: Tạo bảng `saved_jobs` và index `idx_saved_jobs_user_id`.
  7. `20261128_add_job_moderation_assessments.sql`: Tạo bảng `job_moderation_assessments` và index `idx_job_moderation_current`.
  8. `20261128_add_hybrid_moderation_tasks.sql`: Thêm `policy_version` + index `idx_job_moderation_policy` vào `job_moderation_assessments`; tạo bảng outbox `job_moderation_tasks` kèm check constraints và 2 partial index.

> **Lưu ý:** Toàn hệ thống hiện có **19 bảng vật lý** (`16` bảng ánh xạ `@Entity`, `2` bảng nối `@ManyToMany` là `candidate_skills` và `job_skills`, `1` bảng thao tác trực tiếp qua JDBC là `job_moderation_tasks`). Không có bảng `categories`, `recruiter_profiles`, `educations`, `experiences` hay `resume_skills` (trong `schema.sql` còn câu lệnh `DROP TABLE IF EXISTS recruiter_profiles CASCADE` để dọn schema legacy).

---

## 1. Danh sách 19 bảng trong Cơ sở dữ liệu

| # | Tên bảng | Phân hệ | Entity JPA tương ứng | Có trong `schema.sql`? | Có migration riêng? |
|---|---|---|---|---|---|
| 1 | `roles` | Tài khoản & Phân quyền | `Role` | Có | Không |
| 2 | `users` | Tài khoản & Phân quyền | `User` | Có | Không |
| 3 | `notifications` | Thông báo | `Notification` | Có | Không |
| 4 | `companies` | Công ty & Nhà tuyển dụng | `Company` | Có | Không |
| 5 | `company_recruiters` | Công ty & Nhà tuyển dụng | `CompanyRecruiter` | Có | `20261019_unique_main_hr.sql` |
| 6 | `candidate_profiles` | Ứng viên | `CandidateInfo` | Có | `20261022_add_desired_position...sql` |
| 7 | `skills` | Kỹ năng | `Skill` | Có | Không |
| 8 | `candidate_skills` | Ứng viên – Kỹ năng (N:N) | `@ManyToMany` trên `CandidateInfo` | Có | Không |
| 9 | `jobs` | Việc làm | `Job` | Có | `20261026_update_job_status...sql` |
| 10 | `job_skills` | Việc làm – Kỹ năng (N:N) | `@ManyToMany` trên `Job` | Có | Không |
| 11 | `saved_jobs` | Việc làm đã lưu | `SavedJob` | Có | `20261105_add_saved_jobs.sql` |
| 12 | `resumes` | Quản lý CV | `Resume` | Có | `20261022_add_resume_parsing_fields.sql` |
| 13 | `cv_security_checks` | Kiểm tra an toàn CV | `CvSecurityCheck` | Có | Không |
| 14 | `applications` | Ứng tuyển | `Application` | Có | Không |
| 15 | `interviews` | Phỏng vấn | `Interview` | Có | `20261104_add_interviews_table.sql` |
| 16 | `chat_sessions` | Chatbot AI | `ChatSession` | Có | Không |
| 17 | `chat_messages` | Chatbot AI | `ChatMessage` | Có | Không |
| 18 | `job_moderation_assessments` | Kiểm duyệt ML Hybrid | `JobModerationAssessment` | Có | `20261128_add_job_moderation_assessments.sql`, `...tasks.sql` |
| 19 | `job_moderation_tasks` | Hàng đợi Outbox ML Hybrid | **Không có `@Entity`** (`JdbcTemplate`) | **Không** | `20261128_add_hybrid_moderation_tasks.sql` |

---

## 2. Mô tả chi tiết từng bảng (PK, FK, Cột, Ràng buộc)

### 2.1. Nhóm Tài khoản, Phân quyền & Thông báo

1. **`roles`** (`Role.java`, không kế thừa `BaseEntity`)
   - **PK:** `id` (`BIGSERIAL`).
   - **Cột:** `name` (`VARCHAR(50) NOT NULL UNIQUE`, enum `RoleName`: `ROLE_ADMIN`, `ROLE_RECRUITER`, `ROLE_CANDIDATE`), `description` (`VARCHAR(255)`).
2. **`users`** (`User.java` kế thừa `BaseEntity`)
   - **PK:** `id` (`BIGSERIAL`).
   - **FK:** `role_id` -> `roles(id)` (`ON DELETE RESTRICT` trong `schema.sql`, `NOT NULL`).
   - **Cột:** `email` (`VARCHAR(100) NOT NULL UNIQUE`), `password` (`VARCHAR(255) NOT NULL`), `full_name` (`VARCHAR(100) NOT NULL`), `phone_number` (`VARCHAR(20)`), `avatar_url` (`VARCHAR(255)`), `is_active` (`BOOLEAN DEFAULT TRUE`), `refresh_token` (`VARCHAR(500)`), `created_at`, `updated_at`.
   - **Index (`schema.sql`):** `idx_users_email`.
3. **`notifications`** (`Notification.java` kế thừa `BaseEntity`)
   - **PK:** `id` (`BIGSERIAL`).
   - **FK:** `user_id` -> `users(id)` (`ON DELETE CASCADE`, `NOT NULL`).
   - **Cột:** `title` (`VARCHAR(255) NOT NULL`), `content` (`TEXT NOT NULL`), `type` (`VARCHAR(50) NOT NULL`, enum `NotificationType`: `APPLICATION`, `INTERVIEW`, `JOB_STATUS`, `COMPANY_STATUS`, `SYSTEM_ALERT`, `HR_REQUEST`), `reference_id` (`BIGINT`), `reference_url` (`VARCHAR(255)`), `is_read` (`BOOLEAN NOT NULL DEFAULT FALSE`), `created_at`, `updated_at`.
   - **Index (`Notification.java`):** `idx_notifications_user_created(user_id, created_at)`, `idx_notifications_user_read(user_id, is_read)`.

### 2.2. Nhóm Công ty & Nhà tuyển dụng

4. **`companies`** (`Company.java` kế thừa `BaseEntity`)
   - **PK:** `id` (`BIGSERIAL`).
   - **Cột:** `name` (`VARCHAR(150) NOT NULL`), `logo_url` (`VARCHAR(255)`), `website` (`VARCHAR(255)`), `address` (`VARCHAR(255)`), `description` (`TEXT`), `company_size` (`VARCHAR(50)`), `status` (`VARCHAR(20)`, mặc định `'PENDING'`; lưu kiểu `String`, không dùng Java enum), `created_at`, `updated_at`.
5. **`company_recruiters`** (`CompanyRecruiter.java` kế thừa `BaseEntity`)
   - **PK:** `id` (`BIGSERIAL`).
   - **FK:** `recruiter_id` -> `users(id)` (`ON DELETE CASCADE`, `NOT NULL`); `company_id` -> `companies(id)` (`ON DELETE CASCADE`, `NOT NULL`).
   - **Cột:** `role` (`VARCHAR(20) NOT NULL`, enum `CompanyRecruiterRole`: `MAIN_HR`, `HR`), `status` (`VARCHAR(20) NOT NULL DEFAULT 'PENDING'`, enum `CompanyRecruiterStatus`: `PENDING`, `APPROVED`, `REJECTED`), `created_at`, `updated_at`.
   - **Ràng buộc & Index:** `uk_company_recruiter UNIQUE (company_id, recruiter_id)`; `idx_company_recruiters_company`, `idx_company_recruiters_recruiter`, `idx_company_recruiters_status`; và partial unique index `ux_company_main_hr_approved` trên `(company_id) WHERE role = 'MAIN_HR' AND status = 'APPROVED'` (trong migration `20261019_unique_main_hr.sql`).

### 2.3. Nhóm Ứng viên & CV

6. **`candidate_profiles`** (`CandidateInfo.java` kế thừa `BaseEntity`)
   - **PK:** `id` (`BIGSERIAL`).
   - **FK:** `user_id` -> `users(id)` (`UNIQUE NOT NULL`, `ON DELETE CASCADE`).
   - **Cột:** `headline` (`VARCHAR(255)`), `desired_position` (`VARCHAR(150)`), `summary` (`TEXT`), `experience_years` (`INT`), `location` (`VARCHAR(150)`), `resume_url` (`VARCHAR(255)`), `portfolio_url` (`VARCHAR(255)`), `created_at`, `updated_at`.
7. **`skills`** (`Skill.java`, không kế thừa `BaseEntity`)
   - **PK:** `id` (`BIGSERIAL`).
   - **Cột:** `name` (`VARCHAR(100) NOT NULL UNIQUE`), `category` (`VARCHAR(50)`).
8. **`candidate_skills`** (bảng nối N:N khai báo trên `CandidateInfo`)
   - **PK tổ hợp:** `(candidate_id, skill_id)`.
   - **FK:** `candidate_id` -> `candidate_profiles(id)` (`ON DELETE CASCADE`), `skill_id` -> `skills(id)` (`ON DELETE CASCADE`).
9. **`resumes`** (`Resume.java` kế thừa `BaseEntity`)
   - **PK:** `id` (`BIGSERIAL`).
   - **FK:** `candidate_id` -> `candidate_profiles(id)` (`ON DELETE CASCADE`, `NOT NULL`).
   - **Cột:** `title` (`VARCHAR(150) NOT NULL`), `file_url` (`VARCHAR(255) NOT NULL`), `original_file_name` (`VARCHAR(255)`), `stored_file_name` (`VARCHAR(255)`), `content_type` (`VARCHAR(100)`), `file_size` (`BIGINT`), `is_default` (`BOOLEAN DEFAULT FALSE`), `extracted_text` (`TEXT`), `parsing_status` (`VARCHAR(20) DEFAULT 'PENDING'`), `created_at`, `updated_at`.
10. **`cv_security_checks`** (`CvSecurityCheck.java` kế thừa `BaseEntity`)
    - **PK:** `id` (`BIGSERIAL`).
    - **FK:** `resume_id` -> `resumes(id)` (`ON DELETE CASCADE`, `NOT NULL`).
    - **Cột:** `risk_level` (`VARCHAR(20) NOT NULL`, enum `SecurityRiskLevel`: `SAFE`, `SUSPICIOUS`, `MALICIOUS`), `malicious_score` (`DOUBLE PRECISION`), `scan_details` (`TEXT`), `is_auto_blocked` (`BOOLEAN DEFAULT FALSE`), `created_at`, `updated_at`.
    - **Index:** `idx_cv_security_checks_resume`.

### 2.4. Nhóm Việc làm

11. **`jobs`** (`Job.java` kế thừa `BaseEntity`)
    - **PK:** `id` (`BIGSERIAL`).
    - **FK:** `company_id` -> `companies(id)` (`ON DELETE CASCADE`, `NOT NULL`).
    - **Cột:** `title` (`VARCHAR(200) NOT NULL`), `description` (`TEXT NOT NULL`), `requirements` (`TEXT`), `benefits` (`TEXT`), `level` (`VARCHAR(50)`), `location` (`VARCHAR(100)`), `category` (`VARCHAR(50)`, enum `JobCategory`), `job_type` (`VARCHAR(30)`, enum `JobType`: `FULL_TIME`, `PART_TIME`, `INTERNSHIP`, `REMOTE`), `min_salary` (`NUMERIC(15,2)`), `max_salary` (`NUMERIC(15,2)`), `status` (`VARCHAR(20) NOT NULL`, enum `JobStatus`: `DRAFT`, `PENDING_APPROVAL`, `PUBLISHED`, `REJECTED`, `CLOSED`), `deadline` (`DATE`), `created_at`, `updated_at`.
    - **Ràng buộc & Index:** `jobs_status_check` (migration `20261026`), `idx_jobs_company`, `idx_jobs_status`, `idx_jobs_location`.
12. **`job_skills`** (bảng nối N:N khai báo trên `Job`)
    - **PK tổ hợp:** `(job_id, skill_id)`.
    - **FK:** `job_id` -> `jobs(id)` (`ON DELETE CASCADE`), `skill_id` -> `skills(id)` (`ON DELETE CASCADE`).
13. **`saved_jobs`** (`SavedJob.java` kế thừa `BaseEntity`)
    - **PK:** `id` (`BIGSERIAL`).
    - **FK:** `user_id` -> `users(id)` (`ON DELETE CASCADE`, `NOT NULL`), `job_id` -> `jobs(id)` (`ON DELETE CASCADE`, `NOT NULL`).
    - **Ràng buộc & Index:** `uk_saved_jobs_user_job UNIQUE (user_id, job_id)`, `idx_saved_jobs_user_id`.

### 2.5. Nhóm Ứng tuyển & Phỏng vấn

14. **`applications`** (`Application.java` kế thừa `BaseEntity`)
    - **PK:** `id` (`BIGSERIAL`).
    - **FK:** `job_id` -> `jobs(id)` (`ON DELETE CASCADE`, `NOT NULL`), `candidate_id` -> `candidate_profiles(id)` (`ON DELETE CASCADE`, `NOT NULL`).
    - **Cột:** `cover_letter` (`TEXT`), `resume_url` (`VARCHAR(255)`), `status` (`VARCHAR(20) NOT NULL DEFAULT 'PENDING'`, enum `ApplicationStatus`: `PENDING`, `REVIEWING`, `INTERVIEW`, `ACCEPTED`, `REJECTED`), `created_at`, `updated_at`.
    - **Ràng buộc & Index:** `uk_application_job_candidate UNIQUE (job_id, candidate_id)` *(lưu ý chỉ khai báo trong `schema.sql`, chưa có trong annotation `@Table` của `Application.java`)*; `idx_applications_job`, `idx_applications_candidate`.
15. **`interviews`** (`Interview.java` kế thừa `BaseEntity`)
    - **PK:** `id` (`BIGSERIAL`).
    - **FK:** `application_id` -> `applications(id)` (`ON DELETE CASCADE`, `NOT NULL`).
    - **Cột:** `interview_time` (`TIMESTAMP NOT NULL`), `location_or_link` (`VARCHAR(500) NOT NULL`), `interviewer_name` (`VARCHAR(150)`), `notes` (`TEXT`), `status` (`VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED'`, enum `InterviewStatus`: `SCHEDULED`, `RESCHEDULED`, `COMPLETED`, `CANCELLED`), `created_at`, `updated_at`.
    - **Index:** `idx_interviews_application`, `idx_interviews_time`, `idx_interviews_status`.

### 2.6. Nhóm AI Chatbot & Kiểm duyệt Hybrid

16. **`chat_sessions`** (`ChatSession.java` kế thừa `BaseEntity`)
    - **PK:** `id` (`BIGSERIAL`).
    - **FK:** `user_id` -> `users(id)` (`ON DELETE CASCADE`, `NOT NULL`).
    - **Cột:** `title` (`VARCHAR(200)`), `messages` (`TEXT` — cột lưu văn bản cũ trước khi tách bảng `chat_messages`), `created_at`, `updated_at`.
    - **Index:** `idx_chat_sessions_user`.
17. **`chat_messages`** (`ChatMessage.java` kế thừa `BaseEntity`)
    - **PK:** `id` (`BIGSERIAL`).
    - **FK:** `session_id` -> `chat_sessions(id)` (`ON DELETE CASCADE`, `NOT NULL`).
    - **Cột:** `sender` (`VARCHAR(20) NOT NULL`), `content` (`TEXT NOT NULL`), `feedback` (`VARCHAR(20)`), `feedback_note` (`TEXT`), `created_at`, `updated_at`.
    - **Index:** `idx_chat_messages_session`.
18. **`job_moderation_assessments`** (`JobModerationAssessment.java`, không kế thừa `BaseEntity`)
    - **PK:** `id` (`BIGSERIAL`).
    - **FK:** `job_id` -> `jobs(id)` (`ON DELETE CASCADE`, `NOT NULL`).
    - **Cột:** `content_hash` (`VARCHAR(64) NOT NULL`), `policy_version` (`VARCHAR(160) NOT NULL DEFAULT 'legacy'`), `analysis_status` (`VARCHAR(24) NOT NULL`), `message` (`VARCHAR(255) NOT NULL`), `ml_score` (`DOUBLE PRECISION`), `review_priority` (`VARCHAR(16)`), `analysis_version` (`VARCHAR(32)`), `result_json` (`TEXT`), `created_at` (`TIMESTAMP NOT NULL`).
    - **Index:** `idx_job_moderation_current(job_id, content_hash, id)`, `idx_job_moderation_policy(job_id, content_hash, policy_version, id)`.
19. **`job_moderation_tasks`** *(Không có `@Entity`; tạo bởi `20261128_add_hybrid_moderation_tasks.sql`, thao tác bằng `JdbcTemplate` trong `HybridModerationQueue`)*
    - **PK:** `id` (`BIGSERIAL`).
    - **FK:** `job_id` -> `jobs(id)` (`ON DELETE CASCADE`, `NOT NULL`); `assessment_id` -> `job_moderation_assessments(id)` (`ON DELETE SET NULL`).
    - **Cột:** `content_hash` (`VARCHAR(64) NOT NULL`), `policy_version` (`VARCHAR(160) NOT NULL`), `state` (`VARCHAR(24) NOT NULL` CHECK IN `PENDING`, `PROCESSING`, `COMPLETED`, `RETRY_PENDING`, `FAILED`, `STALE`), `attempt_count` (`INTEGER NOT NULL DEFAULT 0 CHECK >= 0`), `available_at` (`TIMESTAMPTZ NOT NULL`), `lease_until` (`TIMESTAMPTZ`), `claim_token` (`VARCHAR(36)`), `last_error` (`VARCHAR(255)`), `last_error_code` (`VARCHAR(64)`), `requested_at` (`TIMESTAMPTZ NOT NULL`), `updated_at` (`TIMESTAMPTZ NOT NULL`), `last_attempt_at` (`TIMESTAMPTZ`).
    - **Ràng buộc & Partial Index:** `UNIQUE(job_id, content_hash, policy_version)`; `idx_moderation_tasks_due` (`WHERE state IN ('PENDING','RETRY_PENDING')`), `idx_moderation_tasks_lease` (`WHERE state='PROCESSING'`).

---

## 3. Quan hệ dữ liệu chính và Điểm lệch giữa Entity với SQL

- **Quan hệ 1:1:** `users` — `candidate_profiles` (`user_id` UNIQUE).
- **Quan hệ 1:N:**
  - `roles` 1:N `users`
  - `users` 1:N `notifications`, `chat_sessions`, `saved_jobs`, `company_recruiters`
  - `companies` 1:N `company_recruiters`, `jobs`
  - `candidate_profiles` 1:N `resumes`, `applications`
  - `resumes` 1:N `cv_security_checks`
  - `jobs` 1:N `applications`, `saved_jobs`, `job_moderation_assessments`, `job_moderation_tasks`
  - `applications` 1:N `interviews`
  - `chat_sessions` 1:N `chat_messages`
  - `job_moderation_assessments` 1:N `job_moderation_tasks` (`ON DELETE SET NULL`)
- **Quan hệ N:N:** `candidate_profiles` N:N `skills` (qua `candidate_skills`); `jobs` N:N `skills` (qua `job_skills`).
- **Điểm không đồng nhất cần lưu ý khi bảo vệ:**
  1. `Application.java` chưa khai báo `@UniqueConstraint(columnNames = {"job_id", "candidate_id"})` trong JPA dù `schema.sql` có `uk_application_job_candidate`.
  2. `job_moderation_tasks` và partial index `ux_company_main_hr_approved` chỉ có trong SQL migration PostgreSQL (`db/migrations/`), **không** nằm trong `schema.sql` và không có JPA `@Entity`.
  3. Không có liên kết khóa ngoại từ `applications` sang `resumes(id)`; `applications` chỉ lưu chuỗi `resume_url` (nên khi kiểm tra quyền HR đọc CV, `ApplicationRepository.canRecruiterViewResume` so khớp theo `resume_url` + `candidate_id`).

---

## 4. Những bảng nghiệp vụ quan trọng

1. **`users` & `roles`:** Gốc xác thực, kiểm soát trạng thái khóa (`is_active`), refresh token và vai trò RBAC.
2. **`companies` & `company_recruiters`:** Hỗ trợ mô hình một công ty có nhiều HR (`MAIN_HR` duy nhất được duyệt + nhiều `HR`), là đầu vào dữ liệu cho xác minh doanh nghiệp `R07`.
3. **`candidate_profiles`, `resumes`, `skills`, `candidate_skills`:** Trung tâm dữ liệu cho quản lý CV, trích xuất/parse AI và chấm điểm matching.
4. **`jobs`, `job_skills`, `applications`, `interviews`:** Luồng lõi tuyển dụng từ đăng/duyệt tin -> ứng tuyển -> phỏng vấn.
5. **`job_moderation_assessments` & `job_moderation_tasks`:** Cặp bảng outbox và audit bất đồng bộ cho hệ thống kiểm duyệt Hybrid ML (`SKIP LOCKED`, SHA-256 `content_hash`, `policy_version`).

---

## 5. Đề xuất sơ đồ ERD dựa trên bằng chứng mã nguồn (19 bảng)

```mermaid
erDiagram
    roles ||--o{ users : "has"
    users ||--o| candidate_profiles : "profile"
    users ||--o{ notifications : "receives"
    users ||--o{ chat_sessions : "owns"
    users ||--o{ saved_jobs : "saves"
    users ||--o{ company_recruiters : "recruiter"

    chat_sessions ||--o{ chat_messages : "contains"

    companies ||--o{ company_recruiters : "members"
    companies ||--o{ jobs : "posts"

    candidate_profiles ||--o{ resumes : "uploads"
    resumes ||--o{ cv_security_checks : "scanned_by"
    candidate_profiles ||--o{ candidate_skills : "has"
    skills ||--o{ candidate_skills : "mapped_to"

    jobs ||--o{ job_skills : "requires"
    skills ||--o{ job_skills : "tagged_in"
    jobs ||--o{ saved_jobs : "saved_in"
    jobs ||--o{ applications : "receives"
    candidate_profiles ||--o{ applications : "submits"
    applications ||--o{ interviews : "schedules"

    jobs ||--o{ job_moderation_assessments : "assessed_by"
    jobs ||--o{ job_moderation_tasks : "queued_for"
    job_moderation_assessments o|--o{ job_moderation_tasks : "referenced_by"
```
