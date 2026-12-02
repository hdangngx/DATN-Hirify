# Báo cáo Kiểm toán Kỹ thuật Backend — Hệ thống Hirify (`hirify-backend`)

**Vai trò thực hiện:** Technical Auditor  
**Ngày kiểm toán:** 2026-12-02  
**Phạm vi:** `hirify-backend/` trên nhánh `main` tại thời điểm kiểm toán `2026-12-02` (mã nguồn và bộ test chốt từ commit `ae5a057` sau `7a028f9` và `21912e1`; không thay đổi ở commit tài liệu `5abc997`), đối chiếu cùng bằng chứng test trong `src/test/`, `docs/verification/` và `HIRIFY_TEST_REPORT_FINAL/`.  
**Quy ước phân loại trạng thái:**
- **Đã triển khai và có bằng chứng:** Có code xử lý đầy đủ ở Controller/Service/Repository/Entity và có test tự động (`src/test/`) hoặc báo cáo E2E đã lưu (`docs/verification/`, `HIRIFY_TEST_REPORT_FINAL/`). *(Lưu ý: Audit này chỉ đọc code/báo cáo, chưa trực tiếp chạy lại `mvn test` trên commit `ae5a057`.)*
- **Đã triển khai một phần:** Đã có code chạy được nhưng còn defect mở, thiếu dữ liệu/nguồn phụ thuộc ngoài, hoặc chưa phủ hết kịch bản test.
- **Chỉ có khai báo hoặc giao diện:** Có định nghĩa enum/interface/code nhưng chưa nối luồng hoạt động thực tế hoặc bị bỏ qua.
- **Chưa xác minh:** Chưa có bằng chứng thực thi thực tế trong môi trường thật (ví dụ OpenAI live, SMTP bên ngoài, ML v3 ngoài repo).

---

## 1. Ngôn ngữ và Framework

Kiểm chứng tại `hirify-backend/pom.xml`:
- **Ngôn ngữ & Build:** Java `17`, Apache Maven.
- **Framework cốt lõi:** Spring Boot `3.5.6` (`spring-boot-starter-parent`), gồm:
  - `spring-boot-starter-web` (REST API & SSE `SseEmitter`).
  - `spring-boot-starter-data-jpa` (Hibernate ORM).
  - `spring-boot-starter-security` (Spring Security filter chain & BCrypt).
  - `spring-boot-starter-validation` (Bean Validation `@Valid`).
  - `spring-boot-starter-data-redis` (Redis OTP, reset token, chat rate limiter).
  - `spring-boot-starter-mail` (Spring Mail SMTP).
- **Thư viện bổ trợ:** JJWT `0.11.5`, Springdoc OpenAPI UI `2.8.5` (`/swagger-ui.html`, `/v3/api-docs`), PostgreSQL JDBC `42.7.12`, H2 Database (runtime dev/test), Lombok, Apache Tika `2.9.2` + Apache PDFBox `2.0.31`, Jackson Databind, Commons Codec `1.16.1`, BouncyCastle `1.78.1`, Commons IO `2.16.1`.
- **Kiểm thử:** `spring-boot-starter-test`, `spring-security-test`, `maven-surefire-plugin` `3.5.4`.

---

## 2. Cấu trúc các module trong `com.example.jobportal`

- `config/` (5 lớp): `SecurityConfig`, `AiAsyncConfig`, `DataInitializer`, `JpaConfig`, `OpenAPIConfig`.
- `security/` (4 lớp): `JwtAuthenticationFilter`, `JwtTokenProvider`, `CustomUserDetailsService`, `UserPrincipal`.
- `controller/` (18 lớp): Các REST controller dưới tiền tố `/api/v1/...`.
- `service/` & `service/impl/` (48 tệp): Giao diện và cài đặt nghiệp vụ, AI, lưu trữ tệp, hàng đợi kiểm duyệt.
- `repository/` (16 interface): Spring Data JPA repositories.
- `entity/` (27 lớp/enum): Mô hình dữ liệu ORM ánh xạ bảng CSDL.
- `dto/` (43 tệp): Request & Response DTO tách biệt khỏi entity.
- `exception/` (7 lớp): `GlobalExceptionHandler` và các exception nghiệp vụ.
- `util/` (2 lớp): `AppConstants`, `BoundedTtlCache`.

---

## 3. Controller và API Endpoint (18 Controllers)

| Controller | Base Path | Nhóm endpoint chính | Quyền truy cập (theo `SecurityConfig`) |
|---|---|---|---|
| `AuthController` | `/api/v1/auth` | `POST /register`, `/login`, `/refresh`, `/logout`, `/forgot-password`, `/resend-password-otp`, `/resend-registration-otp`, `/change-password`, `/verify-otp`, `/reset-password`, `/verify-registration-otp`; `GET /me` | `permitAll` trên `/api/v1/auth/**` (riêng `/me`, `/logout`, `/change-password` kiểm tra `@AuthenticationPrincipal` trong controller) |
| `PublicHomeController` | `/api/v1/home` | `GET /stats` | `permitAll` |
| `PublicJobController` | `/api/v1/jobs` | `GET /` (filter/search/page), `GET /{id}` | `permitAll` |
| `PublicCompanyController` | `/api/v1/companies` | `GET /`, `GET /{companyId}`, `GET /{companyId}/jobs` | `permitAll` |
| `CandidateController` | `/api/v1/candidate` | `GET/PUT /profile`, `POST /resumes`, `POST /resumes/upload`, `GET /resumes`, `PUT/DELETE /resumes/{id}`, `GET /skills`, `POST /resumes/{id}/parse`, `POST /profile/auto-fill-from-cv/{resumeId}`, `GET /recommendations`, `GET /recommendations/jobs/{jobId}` | `ROLE_CANDIDATE` (ngoại trừ `GET /skills` cho mọi tài khoản `.authenticated()`) |
| `SavedJobController` | `/api/v1/candidate/saved-jobs` | `GET /`, `POST /{jobId}`, `DELETE /{jobId}` | `ROLE_CANDIDATE` |
| `JobRecommendationController` | `/api/v1/recommendations` | `GET /`, `GET /jobs/{jobId}` | `ROLE_CANDIDATE` |
| `ResumeFileController` | `/api/v1/resumes` | `GET /files/{storedFileName:.+}` (hỗ trợ `?base64=true/false`) | `.authenticated()` + kiểm tra quyền chủ sở hữu / Admin / HR có đơn ứng tuyển |
| `ApplicationController` | `/api/v1/applications` | `POST /apply`, `GET /my-applications`; `GET /companies/{companyId}`, `GET /companies/{companyId}/jobs/{jobId}`, `PUT /companies/{companyId}/{applicationId}/status` | `/apply` & `/my-applications`: `ROLE_CANDIDATE`; `/companies/**`: `ROLE_RECRUITER` |
| `InterviewController` | `/api/v1` | `POST /recruiter/companies/{companyId}/applications/{applicationId}/interview`, `GET /recruiter/companies/{companyId}/interviews`, `PATCH /recruiter/companies/{companyId}/interviews/{interviewId}/status`, `GET /candidate/interviews`, `GET /applications/{applicationId}/interview` | `/recruiter/**`: `ROLE_RECRUITER`; `/candidate/**`: `ROLE_CANDIDATE`; `/applications/{id}/interview`: `.authenticated()` + check ownership trong service |
| `RecruiterCompanyController` | `/api/v1/recruiter/companies` | `GET/POST /`, `PUT/DELETE /{companyId}`, `GET /{companyId}/members`, `DELETE /{companyId}/members/{membershipId}`, `GET /search`, `POST /{companyId}/join`, `GET /{companyId}/join-requests`, `PATCH .../{membershipId}/approve\|reject` | `ROLE_RECRUITER` + kiểm tra thành viên `APPROVED` (và vai trò `MAIN_HR` cho thao tác quản trị thành viên/công ty) |
| `RecruiterController` | `/api/v1/recruiter` | `GET/POST /companies/{companyId}/jobs`, `GET/PUT/DELETE /companies/{companyId}/jobs/{jobId}`, `PATCH .../close`, `PATCH .../publish`, `GET .../jobs/{jobId}/recommended-candidates`, `GET /companies/{companyId}/recommended-candidates` | `ROLE_RECRUITER` |
| `ChatbotController` | `/api/v1/chat` | `POST /message`, `POST /stream` (`TEXT_EVENT_STREAM_VALUE`), `GET /sessions`, `GET/DELETE /sessions/{id}`, `POST /messages/{messageId}/feedback` | `ROLE_CANDIDATE`, `ROLE_RECRUITER`, `ROLE_ADMIN`, `ADMIN` |
| `NotificationController` | `/api/v1/notifications` | `GET /`, `GET /unread-count`, `PATCH /{id}/read`, `PATCH /read-all`, `DELETE /{id}` | `.authenticated()` + kiểm tra sở hữu theo `UserPrincipal` |
| `AdminController` | `/api/v1/admin` | `GET /jobs`, `PATCH /jobs/{jobId}/approve\|reject`, `DELETE /jobs/{jobId}`, `GET /companies`, `PATCH /companies/{companyId}/approve\|reject`, `DELETE /companies/{companyId}`, `GET /users`, `PATCH /users/{userId}/toggle-status`, `GET/POST /skills`, `PUT/DELETE /skills/{id}`, `GET /dashboard/stats`, `GET /chat-logs` | `ROLE_ADMIN`, `ADMIN` |
| `AdminCategoryController` | `/api/v1/admin/categories` | `GET /` (trả thống kê `JobCategory` enum, chỉ đọc) | `ROLE_ADMIN`, `ADMIN` |
| `AdminModerationController` | `/api/v1/admin/moderation` | `GET /jobs`, `PATCH /jobs/{jobId}/approve\|reject` | `ROLE_ADMIN`, `ADMIN` |
| `AdminHybridModerationController` | `/api/v1/admin/moderation/jobs` | `GET /hybrid`, `GET /hybrid/summary`, `GET /hybrid/{jobId}`, `GET/POST /{jobId}/hybrid`, `GET /{jobId}/company-verification`, `POST /{jobId}/company-verification/refresh` | `ROLE_ADMIN`, `ADMIN` |

---

## 4. Service và Nghiệp vụ (48 tệp)

- **Nhóm Xác thực & Hạ tầng:** `AuthServiceImpl`, `OtpStorageServiceImpl` (Redis TTL + attempt counter + cooldown), `EmailServiceImpl` (SMTP), `NotificationServiceImpl`.
- **Nhóm Công khai:** `PublicHomeServiceImpl`, `PublicCompanyServiceImpl`, `JobServiceImpl` (phần `filterJobs`, `getJobById`, `getPublishedJobsByCompany`).
- **Nhóm Ứng viên & CV:** `CandidateServiceImpl`, `ResumeStorageServiceImpl`, `CvExtractorServiceImpl` (Apache Tika/PDFBox), `CvParsingServiceImpl` (Gemini + fallback).
- **Nhóm Tuyển dụng & Ứng tuyển:** `RecruiterCompanyServiceImpl`, `JobServiceImpl`, `ApplicationServiceImpl`, `InterviewServiceImpl`.
- **Nhóm Quản trị:** `AdminServiceImpl`.
- **Nhóm AI & Gợi ý:** `AiJobMatchingServiceImpl`, `GeminiChatService`, `ChatPersistenceServiceImpl`, `ChatRateLimiterServiceImpl`.
- **Nhóm Kiểm duyệt & Xác minh:** `SecurityTransformerScannerService`, `JobModerationGatewayImpl`, `HybridModerationClient`, `HybridModerationService`, `HybridModerationQueue`, `HybridModerationWorker`, `HybridModerationQueryService`, `CompanyVerificationService`, `CompanyReferenceSource`.

---

## 5. Repository (16 Interfaces)

| Repository | Vai trò chính |
|---|---|
| `UserRepository`, `RoleRepository` | Truy vấn tài khoản theo email/id, đếm user hoạt động theo vai trò, tìm role |
| `CompanyRepository`, `CompanyRecruiterRepository` | Quản lý công ty, tìm kiếm phân trang Admin, kiểm tra quan hệ HR–Công ty (`APPROVED`/`PENDING`/`REJECTED`, `JOIN FETCH` tránh N+1) |
| `CandidateProfileRepository`, `SkillRepository` | Truy vấn hồ sơ ứng viên theo `userId`, CRUD kỹ năng & dọn bảng nối `candidate_skills`/`job_skills` |
| `ResumeRepository`, `CvSecurityCheckRepository` | Quản lý CV theo ứng viên/`storedFileName` và lưu vết quét bảo mật CV |
| `JobRepository`, `SavedJobRepository` | Lọc động tin công khai, `findForUpdate` (pessimistic lock khi sửa/duyệt), query batch cho Admin Hybrid, đếm theo `JobCategory`, lưu việc làm |
| `ApplicationRepository`, `InterviewRepository` | Kiểm tra trùng `(jobId, candidateId)`, kiểm tra quyền HR xem CV qua `canRecruiterViewResume`, lịch phỏng vấn |
| `ChatSessionRepository`, `ChatMessageRepository` | Lưu và truy vấn lịch sử hội thoại, feedback tin nhắn |
| `NotificationRepository` | Phân trang thông báo theo user, đếm chưa đọc |
| `JobModerationAssessmentRepository` | Lưu/truy vấn lịch sử phân tích ML Hybrid theo `(job_id, content_hash, policy_version)` |

---

## 6. Entity và Database

- **Công nghệ CSDL:** PostgreSQL (chính, cấu hình `ddl-auto: update` trong `hirify-backend/src/main/resources/application.yml`) và H2 In-Memory PostgreSQL-mode (`ddl-auto: none`, chạy `schema.sql` + `data.sql` trong `application-dev.yml`).
- **19 bảng thực tế trong lược đồ (`hirify-backend/src/main/resources/schema.sql` + `hirify-backend/db/migrations/`):**
  - `roles`, `users`, `notifications`
  - `companies`, `company_recruiters`
  - `candidate_profiles`, `skills`, `candidate_skills`, `resumes`, `cv_security_checks`
  - `jobs`, `job_skills`, `saved_jobs`
  - `applications`, `interviews`
  - `chat_sessions`, `chat_messages`
  - `job_moderation_assessments`, `job_moderation_tasks` *(bảng outbox được `HybridModerationQueue` thao tác trực tiếp bằng `JdbcTemplate`, tạo bởi migration `20261128_add_hybrid_moderation_tasks.sql` — không có `@Entity` JPA riêng)*.
- **Lưu ý thiết kế dữ liệu:** Danh mục nghề nghiệp không có bảng `categories` mà dùng enum `JobCategory` (`INFORMATION_TECHNOLOGY`, `BUSINESS`, `MARKETING`, `FINANCE`, `DESIGN`, `HUMAN_RESOURCES`, `OTHER`).

---

## 7–15. Kiểm toán chi tiết theo từng nhóm chức năng

### 7. Authentication và Authorization
- **File code:** `SecurityConfig.java`, `JwtAuthenticationFilter.java`, `JwtTokenProvider.java`, `AuthController.java`, `AuthServiceImpl.java`, `OtpStorageServiceImpl.java` (`hirify-backend`).
- **Class / Method quan trọng:** `SecurityConfig.filterChain`, `JwtAuthenticationFilter.doFilterInternal`, `JwtTokenProvider.generateAccessToken` / `generateRefreshToken` / `validateToken`, `AuthController.authenticateUser` / `registerUser`, `OtpStorageServiceImpl.saveOtp` / `verifyOtp`.
- **API liên quan:** `/api/v1/auth/register`, `/verify-registration-otp`, `/resend-registration-otp`, `/login`, `/refresh`, `/logout`, `/me`, `/forgot-password`, `/verify-otp`, `/reset-password`, `/change-password`.
- **Quy trình hoạt động:**
  1. Đăng ký: kiểm tra email trùng -> chặn tự đăng ký `ROLE_ADMIN` (chỉ nhận `ROLE_CANDIDATE` hoặc `ROLE_RECRUITER`) -> sinh OTP 6 số (`SecureRandom`) + băm mật khẩu BCrypt lưu vào Redis (`otp:` TTL 3 phút, `registration:`, `otp-cooldown:` 60s, giới hạn 5 lần sai) -> gửi email qua `EmailService`. Chỉ tạo bản ghi `User` sau khi `verify-registration-otp` thành công.
  2. Đăng nhập: `AuthController.authenticateUser` kiểm tra email, mật khẩu BCrypt, trạng thái `isActive` -> cấp JWT Access Token (`HS256`, mặc định 24h) + Refresh Token (lưu DB).
  3. Mỗi request: `JwtAuthenticationFilter` đọc `Bearer <token>`, xác thực chữ ký, load `UserDetails`, kiểm tra `isEnabled() && isAccountNonLocked() && isAccountNonExpired() && isCredentialsNonExpired()` trước khi gắn `SecurityContextHolder`.
- **Phát hiện kiểm toán:**
  - `AuthController.authenticateUser` xử lý login trực tiếp với `UserRepository`, làm cho method `AuthServiceImpl.login()` (vẫn ném `RuntimeException`) trở thành **mã thừa không được gọi**.
  - `JwtTokenProvider.REFRESH_TOKEN_EXPIRATION` đang gán cứng `10L * 365 * 24 * 60 * 60 * 1000L` (10 năm), và `getSigningKey()` gọi `jwtSecret.getBytes()` theo charset mặc định của hệ điều hành.
- **Trạng thái triển khai:** **Đã triển khai và có bằng chứng** cho luồng Auth/JWT/OTP trên Redis test (`AuthControllerTest`, `AuthServiceImplTest`, `OtpStorageServiceImplTest`, `JwtTokenProviderTest`, `P27E` `AUTH-01`/`AUTH-02`); **Chưa xác minh** gửi email OTP qua SMTP thật ra ngoài (`BLK-02` mới test qua SMTP sink nội bộ).

### 8. Phân quyền Candidate, Employer (Recruiter) và Admin
- **File code:** `SecurityConfig.java`, `DataInitializer.java`, `RecruiterCompanyServiceImpl.java`, `JobServiceImpl.java`, `ApplicationServiceImpl.java`, `InterviewServiceImpl.java`, `CandidateServiceImpl.java`, `AdminController.java`.
- **Quy trình hoạt động:**
  - **Tầng URL (`SecurityConfig`):** Tách `/api/v1/candidate/**` + `/api/v1/recommendations/**` + `/api/v1/applications/apply|my-applications` (`ROLE_CANDIDATE`, ngoại trừ `GET /api/v1/candidate/skills` mở cho mọi user đăng nhập); `/api/v1/recruiter/**` + `/api/v1/applications/companies/**` (`ROLE_RECRUITER`); `/api/v1/admin/**` (`ROLE_ADMIN`/`ADMIN`); `/api/v1/chat/**` (cả 3 role).
  - **Tầng Ownership trong Service:** Recruiter phải có `CompanyRecruiter` ở trạng thái `APPROVED` và `Company.status == "APPROVED"` mới được tạo/sửa/xem tin, xem ứng viên, lên lịch phỏng vấn (`requireCompanyMembership`); `MAIN_HR` mới quản lý thành viên/xóa công ty; Candidate chỉ đọc/sửa/ứng tuyển/phân tích CV thuộc `candidate_profiles` của chính mình; xem lịch phỏng vấn `/applications/{applicationId}/interview` kiểm tra chủ sở hữu đơn hoặc HR `APPROVED` của công ty.
- **Trạng thái triển khai:** **Đã triển khai và có bằng chứng** (`P27E` `SEC-01`, `AdminHybridModerationControllerTest`, `AdminCompanyVerificationControllerTest`, `InterviewControllerTest`).

### 9. Quản lý hồ sơ ứng viên
- **File code:** `CandidateController.java`, `CandidateServiceImpl.java`, `CandidateProfileRepository.java`, `CandidateInfo.java`.
- **Class / Method quan trọng:** `CandidateServiceImpl.getMyProfile`, `updateMyProfile`, `autoFillProfileFromCv`, `getAllSkills`.
- **API liên quan:** `GET/PUT /api/v1/candidate/profile`, `POST /api/v1/candidate/profile/auto-fill-from-cv/{resumeId}`, `GET /api/v1/candidate/skills`.
- **Quy trình hoạt động:** Tự động tạo `CandidateInfo` nếu chưa có khi gọi `getMyProfile` / `updateMyProfile`, hỗ trợ làm giàu hồ sơ từ CV mặc định (`enrichProfileFromDefaultResumeIfEmpty`), cập nhật thông tin user + kỹ năng (`candidate_skills`), và vô hiệu hóa cache matching của ứng viên khi cập nhật.
- **Trạng thái triển khai:** **Đã triển khai và có bằng chứng** (`CandidateControllerTest`, `CandidateServiceImplTest`, `P27E` `UI-01`).

### 10. Quản lý CV
- **File code:** `CandidateController.java`, `ResumeFileController.java`, `CandidateServiceImpl.java`, `ResumeStorageServiceImpl.java`, `CvExtractorServiceImpl.java`, `CvSecurityCheckRepository.java`.
- **Class / Method quan trọng:** `CandidateServiceImpl.uploadResume`, `createResume`, `getMyResumes`, `updateResume`, `deleteResume`, `getResumeFile`; `ResumeStorageServiceImpl.store` / `load` / `validatePdfMagicBytes`.
- **API liên quan:** `POST /api/v1/candidate/resumes`, `POST /api/v1/candidate/resumes/upload`, `GET /api/v1/candidate/resumes`, `PUT/DELETE /api/v1/candidate/resumes/{id}`, `GET /api/v1/resumes/files/{storedFileName}`.
- **Quy trình hoạt động:**
  1. Upload PDF: kiểm tra dung lượng `<= 5 MB`, đuôi `.pdf`, content-type `application/pdf`, magic bytes `%PDF-`, đổi tên bằng `UUID.randomUUID() + ".pdf"`, chống path traversal (`destination.getParent().equals(storageDirectory)`).
  2. Trích xuất text bằng `CvExtractorServiceImpl` (Tika/PDFBox), quét an toàn bằng `SecurityTransformerScannerService.scanContent` (nếu `MALICIOUS` thì chặn; lưu vết `cv_security_checks`).
  3. Nếu `SAFE` và có text -> chạy bất đồng bộ `CompletableFuture.runAsync(..., cvParsingExecutor)` gọi `CvParsingService` để parse và tự cập nhật hồ sơ.
  4. Tải/xem tệp (`ResumeFileController`): chỉ chủ sở hữu CV, `ROLE_ADMIN`, hoặc Recruiter `APPROVED` có ứng viên đã nộp đơn vào công ty mình (`applicationRepository.canRecruiterViewResume`) mới được đọc; hỗ trợ trả JSON Base64 (`?base64=true`).
- **Phát hiện kiểm toán (`DEF-01` còn mở):** Trong `CandidateServiceImpl.uploadResume` (dòng 276–285), luồng `CompletableFuture.runAsync` tải `CandidateInfo` ngoài transaction rồi gọi `applyParsedDataToProfile(p, parsedData)` truy cập `p.getSkills()`, dễ gây `LazyInitializationException` khi `skills` là lazy collection.
- **Trạng thái triển khai:** **Đã triển khai một phần** (luồng upload, magic bytes, tách text, lưu file, phân quyền xem & read-only `getMyResumes` đã có test `CV-00`/`CV-01`/`CandidateControllerTest`; nhưng còn defect mở `DEF-01` ở tác vụ parse ngầm sau upload).

### 11. Quản lý việc làm & Doanh nghiệp
- **File code:** `RecruiterController.java`, `RecruiterCompanyController.java`, `PublicJobController.java`, `PublicCompanyController.java`, `AdminController.java`, `AdminModerationController.java`, `JobServiceImpl.java`, `RecruiterCompanyServiceImpl.java`, `AdminServiceImpl.java`.
- **Class / Method quan trọng:** `JobServiceImpl.createJob`, `updateJob`, `closeJob`, `publishJob`, `filterJobs`, `deleteJob`; `RecruiterCompanyServiceImpl.createCompany`, `joinCompany`, `approveJoinRequest`, `removeMember`; `AdminServiceImpl.approveJob`, `rejectJob`, `approveCompany`, `rejectCompany`.
- **API liên quan:** `/api/v1/jobs/**`, `/api/v1/companies/**`, `/api/v1/recruiter/companies/**`, `/api/v1/recruiter/companies/{companyId}/jobs/**`, `/api/v1/admin/jobs/**`, `/api/v1/admin/moderation/jobs/**`.
- **Quy trình hoạt động:**
  - Tạo công ty mặc định `PENDING`; công ty `APPROVED` mới được đăng tin; hỗ trợ xin gia nhập và duyệt thành viên HR.
  - Tạo/sửa tin qua `SecurityTransformerScannerService` (nếu `MALICIOUS` -> lưu `REJECTED` với `@Transactional(noRollbackFor = JobRejectedException.class)` và ném `JobRejectedException`; ngược lại lưu `PENDING_APPROVAL` và enqueue `hybridQueue.enqueue(savedJob)`).
  - Recruiter gọi `publishJob` (mở lại tin từ `CLOSED`) hiện chuyển về `PENDING_APPROVAL` (khác với cảnh báo cũ ở `README.md` mục 11 rằng có đường đổi thẳng `PUBLISHED` — đã kiểm chứng trong `JobServiceImpl.java` dòng 254–265 rằng chỉ chuyển từ `CLOSED` sang `PENDING_APPROVAL`).
  - Admin duyệt (`PENDING_APPROVAL -> PUBLISHED`) hoặc từ chối (`PENDING_APPROVAL/PUBLISHED -> REJECTED`).
  - Trạng thái `JobStatus.DRAFT` có trong enum và quy tắc `closeJob`, nhưng luồng `createJob` luôn tạo `PENDING_APPROVAL` — `DRAFT` thuộc loại **chỉ có khai báo** ở phía tạo tin.
- **Trạng thái triển khai:** **Đã triển khai và có bằng chứng** (`JobLifecycleIntegrationTest`, `JobServiceImplTest`, `RecruiterCompanyServiceImplTest`, `P27E` `COMP-01`, `JOB-01..04`, `FULL_USER_JOURNEY_REGRESSION_REPORT.md`).

### 12. Quản lý đơn ứng tuyển & Phỏng vấn
- **File code:** `ApplicationController.java`, `InterviewController.java`, `SavedJobController.java`, `ApplicationServiceImpl.java`, `InterviewServiceImpl.java`, `NotificationServiceImpl.java`.
- **Class / Method quan trọng:** `ApplicationServiceImpl.applyJob`, `getMyApplications`, `getApplicationsByCompany`, `getApplicationsByJob`, `updateApplicationStatus`; `InterviewServiceImpl.scheduleInterview`, `getInterviewByApplication`, `updateStatus`.
- **API liên quan:** `/api/v1/applications/**`, `/api/v1/.../interview*`, `/api/v1/candidate/saved-jobs/**`, `/api/v1/notifications/**`.
- **Quy trình hoạt động:**
  - Ứng tuyển yêu cầu có `CandidateInfo`, tin phải `PUBLISHED`, không trùng `(job_id, candidate_id)` (kiểm tra ở service + ràng buộc unique DB), CV phải thuộc chính ứng viên; tạo đơn `PENDING` và gửi notification cho HR + ứng viên.
  - Recruiter cập nhật trạng thái đơn hoặc lên lịch phỏng vấn (tự động chuyển đơn sang `INTERVIEW`, gửi notification + email mời phỏng vấn).
- **Trạng thái triển khai:** **Đã triển khai và có bằng chứng** (`ApplicationControllerTest`, `ApplicationServiceImplTest`, `ApplicationServiceMyAppsRegressionTest`, `InterviewControllerTest`, `InterviewServiceImplTest`, `NotificationControllerTest`, `SavedJobControllerTest`, `P27E` `APP-01`, `INT-01`, `NOTIF-01`), ngoại trừ gửi email phỏng vấn ra SMTP ngoài (`BLK-02` **chưa xác minh**).

### 13. Các chức năng AI & Kiểm duyệt nội dung
- **13a. Chatbot AI (`GeminiChatService`, `ChatPersistenceServiceImpl`, `ChatRateLimiterServiceImpl`, `ChatbotController`):**
  - **Quy trình:** Kiểm tra rate limit (Redis Lua sliding window, fallback in-memory `user=10/60s`, `ip=20/60s`) -> lọc XML delimiter tags -> tạo system prompt theo role (ứng viên gửi hồ sơ cá nhân, recruiter gửi thông tin công ty + 3 job gần nhất, admin gửi tên; **không** nạp danh sách job công khai hay text CV vào prompt ứng viên) -> nạp 8 tin nhắn gần nhất -> gọi Gemini chain (`gemini-3.5-flash-lite` + fallbacks) qua HTTP/1.1 streaming SSE hoặc JSON, fallback OpenAI `gpt-3.5-turbo` nếu có key -> lưu `chat_sessions`/`chat_messages`.
  - **Trạng thái:** **Đã triển khai một phần** (Gemini JSON/SSE & persistence/rate-limit có unit test + `P27E` `LIVE-CHAT`/`LIVE-STREAM`; OpenAI fallback **chưa xác minh** live; `BLK-03` `TC-CHAT-12` lỗi kép SSE chưa có test).
- **13b. Phân tích CV (`CvExtractorServiceImpl`, `CvParsingServiceImpl`):**
  - **Quy trình:** Tika/PDFBox trích xuất text (tối đa `5.000` ký tự gửi LLM) -> gọi Gemini `generateContent` JSON (có `CV_CACHE` `ConcurrentHashMap`) và fallback quy tắc khi lỗi.
  - **Trạng thái:** **Đã triển khai một phần** (có `CvExtractorServiceImplTest`, `CvParsingServiceImplTest`, `P27E` `LIVE-CV`; còn `DEF-01` khi chạy ngầm và chưa đánh giá định lượng trên 20 CV PDF của `dataset/`).
- **13c. Gợi ý việc làm & ứng viên (`AiJobMatchingServiceImpl`, `JobRecommendationController`, `RecruiterController`):**
  - **Quy trình:** Tầng 1 tính 5 tiêu chí (`50%` kỹ năng, `20%` địa điểm, `15%` tiêu đề + overlap summary/desc, `10%` độ minh bạch lương của job, `5%` kinh nghiệm theo level) trên `BoundedTtlCache` (5.000 mục, TTL 3h). Với ứng viên (`AI_MATCHING_STRATEGY=BOTH` mặc định), Tầng 2 chạy song song trên `aiMatchingExecutor` (timeout `2.500 ms`) gọi Gemini cho từng job trên trang hiện tại rồi lấy trung bình `(hybrid + llm) / 2.0`. Với nhà tuyển dụng, chỉ xếp hạng ứng viên **đã nộp đơn** bằng Tầng 1.
  - **Trạng thái:** **Đã triển khai một phần** (có `AiJobMatchingServiceImplTest`, `JobRecommendationControllerTest`, 1 ca `LIVE-MATCH`; chưa test 30 ca trong `dataset/recommendations/` qua API thật và còn `BLK-03` `TC-REC-AI-08` timeout).
- **13d. Kiểm duyệt ML & Xác minh doanh nghiệp (`SecurityTransformerScannerService`, `JobModerationGatewayImpl`, `HybridModeration*`, `CompanyVerificationService`):**
  - **Quy trình:** Tách 2 đường flag (đều `false` mặc định): gateway cũ `JobModerationGatewayImpl` -> `hirify-ml` (`:8091/v1/moderation/jobs`, PhoBERT chưa có checkpoint); đường mới `HybridModerationClient` -> dịch vụ ML v3 (`:8001/v3/analyze`, XLM-R + R01–R06, nằm ngoài repo) luôn giữ `manualReviewRequired=true`, `automatedActionAllowed=false`. `CompanyVerificationService` đối chiếu R07/R08 tại Spring Boot (R08 mặc định `NOT_EVALUATED` khi thiếu nguồn `CompanyReferenceSource`).
  - **Trạng thái:** Kiến trúc backend + tích hợp HTTP/DB/UI **Đã triển khai và có bằng chứng** (`ML_HYBRID_INTEGRATION_REPORT.md`, `ML_HYBRID_AUTOMATION_REPORT.md`, `ML_HYBRID_ADMIN_UI_REPORT.md`, `ML_HYBRID_COMPANY_VERIFICATION_REPORT.md`); nhánh gateway `hirify-ml` PhoBERT mặc định tắt và không có checkpoint (**Chỉ có khai báo/khung kết nối**); hiệu năng ML v3 trên dữ liệu tiếng Việt **Chưa xác minh**.

### 14. Background Job, Queue và Outbox
- **File code:** `AiAsyncConfig.java`, `CandidateServiceImpl.java` (`CompletableFuture` trên `cvParsingExecutor`), `AiJobMatchingServiceImpl.java` (`CompletableFuture` trên `aiMatchingExecutor`), `GeminiChatService.java` (`aiStreamExecutor`), `HybridModerationQueue.java`, `HybridModerationWorker.java`.
- **Class / Method quan trọng:**
  - `HybridModerationWorker.poll()` (`@EnableScheduling`, `@Scheduled(fixedDelayString="${app.ai.hybrid-moderation.poll-ms:1000}")`, kích hoạt khi `app.ai.hybrid-moderation.automatic-enabled=true`, `Semaphore` pool `1..4`).
  - `HybridModerationQueue`: `enqueue()` (`Propagation.MANDATORY` chung transaction lưu Job), `claim()` (`FOR UPDATE SKIP LOCKED`, cấp UUID `claim_token` + `lease_seconds=120`), `process()` (`Propagation.NEVER`, gọi HTTP ngoài transaction, khóa theo thứ tự `job -> task`, kiểm tra hash SHA-256 + status `PENDING_APPROVAL` + `claim_token` trước khi lưu `COMPLETED`/`RETRY_PENDING`/`FAILED`/`STALE`, backoff `10s * 2^(attempt-1)` tối đa 3 lần).
- **Trạng thái triển khai:** Outbox Hybrid **Đã triển khai và có bằng chứng** (`HybridModerationWorkerTest`, `HybridAutomationPostgresIntegrationTest`, `ML_HYBRID_AUTOMATION_REPORT.md`); luồng async CV parsing `cvParsingExecutor` **Đã triển khai một phần** (còn `DEF-01`).

### 15. Xử lý lỗi và Bảo mật
- **File code:** `GlobalExceptionHandler.java` (`hirify-backend`), `SecurityConfig.java`, `JwtAuthenticationFilter.java`, `SecurityTransformerScannerService.java`, `ResumeStorageServiceImpl.java`.
- **Cơ chế đã có:**
  - `GlobalExceptionHandler` ánh xạ `ResourceNotFoundException` (`404`), `BadRequestException` (`400`), `MethodArgumentTypeMismatchException` (`400`), `MethodArgumentNotValidException` (`400` + map field errors), `DataIntegrityViolationException` (`400`), `MaxUploadSizeExceededException` & `MultipartException` (`400`), `UnauthorizedException` (`403`), `RedisUnavailableException` (`503`), `RateLimitExceededException` (`429` + header `Retry-After`), fallback `Exception` (`500`).
  - `SecurityConfig`: `STATELESS` session, custom JSON 401/403, `BCryptPasswordEncoder`, `DispatcherType.ASYNC/ERROR` cho SSE.
  - Bảo mật tệp & input: magic bytes `%PDF-`, path normalization chống traversal, regex chặn XSS/SQLi/Prompt Injection, chặn XML delimiter tags ở Chatbot, khóa tài khoản kiểm tra trực tiếp trong `JwtAuthenticationFilter`.
- **Lỗ hổng / điểm yếu kỹ thuật phát hiện khi kiểm toán:**
  1. `DEF-02` còn mở: `GlobalExceptionHandler` **chưa có** handler cho `NoResourceFoundException` (Spring Boot 3 ném khi gọi sai đường dẫn REST), nên các request sai URL bị rơi vào `handleGlobalException` trả `500`.
  2. `SecurityConfig.corsConfigurationSource()` cấu hình `setAllowedOriginPatterns(List.of("*"))` đi kèm `setAllowCredentials(true)` — quá rộng cho môi trường production.
  3. `JwtTokenProvider` có chuỗi secret fallback cứng trong `@Value`, thời hạn refresh token `10 năm`, và `application.yml` bật `spring.jpa.show-sql: true` cùng `logging.level.org.springframework.web: DEBUG` mặc định.
- **Trạng thái triển khai:** **Đã triển khai một phần** (các cơ chế bảo mật chính & exception handler cốt lõi hoạt động và có test, nhưng còn `DEF-02` và các cấu hình bảo mật mặc định cần siết trước production).

---

## Bảng tổng hợp trạng thái triển khai Backend

| Phân hệ Backend | Trạng thái | Ghi chú chính từ mã nguồn & bằng chứng |
|---|---|---|
| Auth, JWT, OTP Redis | **Đã triển khai và có bằng chứng** | Còn `AuthServiceImpl.login()` là dead code; SMTP ngoài chưa test thật (`BLK-02`); refresh token TTL 10 năm |
| Phân quyền RBAC & Ownership | **Đã triển khai và có bằng chứng** | Đã kiểm chứng cho 3 vai trò và sở hữu công ty/CV/interview |
| Hồ sơ Ứng viên & Kỹ năng | **Đã triển khai và có bằng chứng** | Tự tạo profile khi GET/PUT, invalidate matching cache |
| Quản lý CV & Trích xuất PDF | **Đã triển khai một phần** | Upload/PDF magic bytes/ownership đạt; còn `DEF-01` (`LazyInitializationException` trong async parse) |
| Quản lý Doanh nghiệp & Việc làm | **Đã triển khai và có bằng chứng** | `publishJob` đã chuyển về `PENDING_APPROVAL`; `JobStatus.DRAFT` chỉ mới khai báo enum |
| Đơn ứng tuyển, Phỏng vấn, Saved Jobs, Thông báo | **Đã triển khai và có bằng chứng** | Đầy đủ CRUD & luồng trạng thái; email mời phỏng vấn ngoài chưa xác minh SMTP thật |
| Chatbot AI & CV Parsing (LLM) | **Đã triển khai một phần** | Gemini SSE/JSON hoạt động; OpenAI fallback chưa xác minh live; thiếu `BLK-03` (`TC-CHAT-12`) |
| AI Matching (`AiJobMatchingServiceImpl`) | **Đã triển khai một phần** | Heuristic + Gemini `BOTH` đã chạy; chưa test 30 ca dataset qua API thật; thiếu `BLK-03` (`TC-REC-AI-08`) |
| Hybrid Moderation Queue & R07/R08 | **Đã triển khai và có bằng chứng** *(Backend/Queue/UI)* | Outbox `SKIP LOCKED` & R07/R08 có test; ML v3 nằm ngoài repo; R08 mặc định `NOT_EVALUATED`; `hirify-ml` PhoBERT tắt mặc định |
| Xử lý lỗi & Bảo mật | **Đã triển khai một phần** | Còn `DEF-02` (`NoResourceFoundException` -> 500), CORS `*` + credentials, debug logging mặc định |
