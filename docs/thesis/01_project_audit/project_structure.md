# Khảo sát Cấu trúc Dự án Hirify (Project Structure Audit)

**Vai trò thực hiện:** Technical Auditor  
**Ngày khảo sát:** 2026-12-02  
**Phạm vi:** Toàn bộ cây thư mục gốc của repository trên nhánh `main` tại thời điểm khảo sát `2026-12-02` (cấu trúc tài liệu & skill sau commit `5abc997`; toàn bộ mã nguồn ứng dụng, test, dataset và báo cáo QA giữ nguyên từ commit `ae5a057`, có đối chiếu thêm các tệp audit/kế hoạch tạo mới trong `docs/`).  
**Nguyên tắc:** Chỉ đọc và đối chiếu mã nguồn, cấu hình và tài liệu hiện có; không chỉnh sửa mã nguồn, không chạy migration, không thay đổi CSDL và ghi rõ những phần chưa thể xác minh từ mã nguồn trong repository.

---

## 1. Tổng quan cấu trúc project

Repository được tổ chức theo mô hình đa module trong cùng một thư mục gốc:

```text
./
├── .github/                  # CI workflow (verify-frontend-backend.yml) & nhật ký modernize java-upgrade
├── .agents/                  # Bộ skill phục vụ lập kế hoạch, viết và rà soát đồ án
├── .venv/                    # Môi trường ảo Python cục bộ (không thuộc source code)
├── dataset/                  # Bộ dữ liệu mẫu/thực nghiệm (CSV, JSON, XLSX, PDF/DOCX CV, SQL seed, báo cáo)
├── docs/                     # Tài liệu xác minh (verification/), PDF kế hoạch nhóm, tài liệu audit & lập kế hoạch
├── frontend/                 # Thư mục rỗng/tàn dư chỉ chứa 1 tệp package-lock.json (93 bytes) — KHÔNG phải mã nguồn UI
├── hirify-backend/           # Backend API chính (Java 17 + Spring Boot 3.5.6 + Maven)
├── hirify-frontend/          # Frontend Web chính (React + Vite + Tailwind CSS + Playwright)
├── hirify-ml/                # Dịch vụ ML kiểm duyệt Python/FastAPI (bootstrap PhoBERT)
├── HIRIFY_TEST_REPORT_FINAL/ # Bộ 6 báo cáo kết quả kiểm thử QA & defect checklist
├── scripts/                  # Bộ script chạy E2E cô lập (scripts/e2e/)
├── uploads/                  # Thư mục lưu tệp tải lên cục bộ (63 tệp)
├── docker-compose.yml        # Cấu hình hạ tầng PostgreSQL 16 và Redis 7
├── README.md                 # Tài liệu tổng quan dự án (đối chiếu ngày 26/11/2026)
├── HUONG_DAN_CHAY_DOCKER_VA_NHAP_OTP.md
├── start-all.bat / start-all.sh
└── update-dataset.ps1 / update-dataset.sh
```

---

## 2. Vị trí Frontend và Backend

### 2.1. Frontend
- **Thư mục chính:** `hirify-frontend/`
- **Lưu ý quan trọng:** Thư mục `frontend/` nằm ở gốc repository **chỉ chứa duy nhất tệp `package-lock.json` (93 bytes)**, không có mã nguồn. Toàn bộ giao diện web thực tế nằm trong `hirify-frontend/`.
- **Cấu trúc mã nguồn bên trong `hirify-frontend/src/`:**
  - `src/App.jsx`, `src/main.jsx`, `src/index.css`: Điểm khởi tạo ứng dụng và khai báo route theo vai trò (Public, Auth, Candidate, Recruiter, Admin).
  - `src/services/` (**19 tệp**): Tầng gọi REST API qua Axios (`api.js`, `adminApi.js`, `applicationApi.js`, `authService.js`, `candidateApi.js`, `candidateService.js`, `chatApi.js`, `companyService.js`, `interviewApi.js`, `jobService.js`, `notificationApi.js`, `publicApi.js`, `publicCompanyService.js`, `publicJobService.js`, `publicService.js`, `recommendationService.js`, `recruiterApi.js`, `resumeFileService.js`, `savedJobsApi.js`).
  - `src/components/` (**20 tệp**): Các thành phần giao diện dùng chung (`ProtectedRoute.jsx`, `GuestRoute.jsx`, `ErrorBoundary.jsx`, `JobCard.jsx`, `JobSearchForm.jsx`, `PublicFilterPanel.jsx`, `NotificationDropdown.jsx`, `Pagination.jsx`, `StatusBadge.jsx`, `AIMarkdown.jsx`, `CompanyApprovalGuard.jsx`, `DashboardDialog.jsx`, `Modal.jsx`, `EmptyState.jsx`, `StatCard.jsx`, `PageHeader.jsx`, `AuthStats.jsx`, `CareerNetwork.jsx`, `Logo.jsx`, `RouteEffects.jsx`).
  - `src/context/`: `AuthContext.jsx`, `CompanyContext.jsx`.
  - `src/layouts/`: `PublicLayout.jsx`, `DashboardLayout.jsx` cùng các tệp CSS giao diện.
  - `src/pages/`: Chia theo 5 nhóm:
    - `pages/public/`: `Home.jsx`, `Jobs.jsx`, `JobDetail.jsx`, `Companies.jsx`, `CompanyDetail.jsx`, `Login.jsx`, `Register.jsx`, `VerifyRegistration.jsx`, `ForgotPassword.jsx`, `InfoPages.jsx`, `NotFound.jsx`, `AuthShell.jsx`, `jobLabels.js`.
    - `pages/candidate/`: `Dashboard.jsx`, `Profile.jsx`, `CV.jsx`, `Applications.jsx`, `SavedJobs.jsx`, `Recommendations.jsx`.
    - `pages/recruiter/`: `Dashboard.jsx`, `Company.jsx`, `Jobs.jsx`, `JobForm.jsx`, `Applications.jsx`, `Statistics.jsx`, `CandidateRecommendations.jsx`.
    - `pages/admin/`: `Dashboard.jsx`, `Users.jsx`, `Companies.jsx`, `Jobs.jsx`, `JobModerationDrawer.jsx`, `CompanyVerificationSection.jsx`, `Categories.jsx`, `Skills.jsx`, `ChatLogs.jsx`, `DeleteDialog.jsx`.
    - `pages/shared/`: `AIChat.jsx`.
  - `src/utils/`: `authRoutes.js`, `candidateData.js`, `companyVerification.js`, `dataIntegrity.js`, `errorBoundary.js`, `hybridModeration.js`, `publicMotion.js`, `status.js`.

### 2.2. Backend
- **Thư mục chính:** `hirify-backend/`
- **Package gốc Java:** `hirify-backend/src/main/java/com/example/jobportal/`
- **Phân tầng chi tiết trong `com.example.jobportal`:**
  - `controller/` (**18 tệp**):
    - Công khai & Xác thực: `AuthController.java`, `PublicHomeController.java`, `PublicJobController.java`, `PublicCompanyController.java`.
    - Ứng viên & Hồ sơ: `CandidateController.java`, `ResumeFileController.java`, `SavedJobController.java`.
    - Ứng tuyển, Phỏng vấn & Thông báo: `ApplicationController.java`, `InterviewController.java`, `NotificationController.java`.
    - Nhà tuyển dụng: `RecruiterCompanyController.java`, `RecruiterController.java`.
    - AI & Gợi ý: `ChatbotController.java`, `JobRecommendationController.java`.
    - Quản trị & Kiểm duyệt: `AdminController.java`, `AdminCategoryController.java`, `AdminModerationController.java`, `AdminHybridModerationController.java`.
  - `service/` & `service/impl/` (**48 tệp** gồm interface và implementation):
    - Nghiệp vụ lõi: `AuthService*`, `CandidateService*`, `ResumeStorageService*`, `RecruiterCompanyService*`, `JobService*`, `ApplicationService*`, `InterviewService*`, `NotificationService*`, `PublicCompanyService*`, `PublicHomeService*`, `AdminService*`, `EmailService*`, `OtpStorageService*`.
    - AI/Matching/CV: `GeminiChatService`, `ChatPersistenceService*`, `ChatRateLimiterService*`, `CvExtractorService*`, `CvParsingService*`, `AiJobMatchingService*`.
    - Kiểm duyệt & Xác minh: `SecurityTransformerScannerService`, `JobModerationGateway*`, `HybridModerationClient`, `HybridModerationService`, `HybridModerationQueue`, `HybridModerationWorker`, `HybridModerationQueryService`, `CompanyVerificationService`, `CompanyReferenceSource`.
  - `repository/` (**16 tệp**): `ApplicationRepository`, `CandidateProfileRepository`, `ChatMessageRepository`, `ChatSessionRepository`, `CompanyRecruiterRepository`, `CompanyRepository`, `CvSecurityCheckRepository`, `InterviewRepository`, `JobModerationAssessmentRepository`, `JobRepository`, `NotificationRepository`, `ResumeRepository`, `RoleRepository`, `SavedJobRepository`, `SkillRepository`, `UserRepository`.
  - `entity/` (**27 tệp** gồm Entity & Enum): `User`, `Role`, `RoleName`, `CandidateInfo`, `Company`, `CompanyRecruiter`, `CompanyRecruiterRole`, `CompanyRecruiterStatus`, `Job`, `JobCategory`, `JobStatus`, `JobType`, `Skill`, `Resume`, `CvSecurityCheck`, `SecurityRiskLevel`, `SavedJob`, `Application`, `ApplicationStatus`, `Interview`, `InterviewStatus`, `Notification`, `NotificationType`, `ChatSession`, `ChatMessage`, `JobModerationAssessment`, `BaseEntity`.
  - `dto/` (**43 tệp**): Request và Response DTOs.
  - `config/` (**5 tệp**): `AiAsyncConfig.java`, `DataInitializer.java`, `JpaConfig.java`, `OpenAPIConfig.java`, `SecurityConfig.java`.
  - `security/` (**4 tệp**): `CustomUserDetailsService`, `JwtAuthenticationFilter`, `JwtTokenProvider`, `UserPrincipal`.
  - `exception/` (**7 tệp**): `GlobalExceptionHandler` và các custom exception (`BadRequestException`, `JobRejectedException`, `RateLimitExceededException`, `RedisUnavailableException`, `ResourceNotFoundException`, `UnauthorizedException`).
  - `util/` (**2 tệp**): `AppConstants.java`, `BoundedTtlCache.java`.

---

## 3. Công nghệ tìm thấy

Xác minh trực tiếp từ `hirify-backend/pom.xml`, `hirify-frontend/package.json`, `hirify-ml/requirements.txt` và `docker-compose.yml`:

| Thành phần | Công nghệ & phiên bản ghi nhận trong file cấu hình | Nguồn kiểm chứng |
|---|---|---|
| **Backend Runtime & Web** | Java 17, Spring Boot `3.5.6` (`spring-boot-starter-web`, `data-jpa`, `security`, `validation`, `mail`, `data-redis`), Maven, Lombok | `hirify-backend/pom.xml` |
| **Xác thực & Tài liệu API** | JJWT `0.11.5`, Springdoc OpenAPI UI `2.8.5` | `hirify-backend/pom.xml` |
| **Trích xuất CV & Mã hóa** | Apache Tika `2.9.2`, Apache PDFBox `2.0.31`, Commons Codec `1.16.1`, BouncyCastle `1.78.1`, Commons IO `2.16.1` | `hirify-backend/pom.xml` |
| **Frontend** | `react`, `react-dom`, `react-router`, `axios`, `lucide-react`, `tailwindcss`, `@tailwindcss/vite`, `@vitejs/plugin-react`, `vite` (khai báo `"latest"` trong `package.json`; bản khóa thực tế nằm trong `package-lock.json`); `react-markdown` `^10.1.0`, `remark-gfm` `^4.0.1` | `hirify-frontend/package.json` |
| **Cơ sở dữ liệu & Cache** | PostgreSQL (`postgresql` `42.7.12`, Docker image `postgres:16-alpine`), H2 In-Memory (`com.h2database:h2` cho profile `dev`), Redis (`redis:7-alpine`) | `pom.xml`, `application.yml`, `application-dev.yml`, `docker-compose.yml` |
| **ML Python (`hirify-ml`)** | FastAPI `>=0.110,<1`, Uvicorn `>=0.30,<1`, Pydantic `>=2,<3`, PyTorch `>=2.2,<3`, Transformers `>=4.46,<5`, Accelerate, Datasets, scikit-learn, NumPy, pytest, httpx | `hirify-ml/requirements.txt` |
| **Kiểm thử & CI** | JUnit / Spring Boot Test / Spring Security Test (`maven-surefire-plugin` `3.5.4`), `node --test`, `@playwright/test` `^1.64.1`, GitHub Actions (Node 22 + Java 17 Temurin) | `pom.xml`, `package.json`, `.github/workflows/verify-frontend-backend.yml` |

---

## 4. Vị trí Database và cấu trúc lưu trữ dữ liệu

- **Công nghệ CSDL sử dụng:**
  - **PostgreSQL** (mặc định trong `application.yml`, `jdbc:postgresql://localhost:5432/jobportal_db`, `hibernate.ddl-auto: update`).
  - **H2 In-Memory (PostgreSQL Mode)** khi chạy profile `dev` (`application-dev.yml`: `jdbc:h2:mem:recruitment_db...;MODE=PostgreSQL`, `ddl-auto: none`, `sql.init.mode: always`).
  - **Redis** (`localhost:6379`) phục vụ lưu mã OTP, reset token và giới hạn tần suất chatbot.
- **Vị trí các tệp SQL, Schema và Migration:**
  - Hạ tầng container: `docker-compose.yml` (khai báo service `postgres` và `redis`).
  - Khởi tạo H2 & PostgreSQL trong backend: `hirify-backend/src/main/resources/schema.sql`, `data.sql`, `seed-postgres.sql`.
  - Các tệp migration bổ sung thủ công (không thấy Flyway/Liquibase trong `pom.xml`): `hirify-backend/db/migrations/` (**8 tệp** SQL từ `20261019_unique_main_hr.sql` đến `20261128_add_job_moderation_assessments.sql` và `20261128_add_hybrid_moderation_tasks.sql`).
  - Dữ liệu mẫu và SQL seed bổ sung: `dataset/sql/` (`seed_hirify_dataset_postgres.sql`, `seed_hirify_dataset_h2.sql`, `seed_interviews.sql`, `seed_notifications.sql`, `full_reset_and_seed_postgres.sql`, `clean_orphaned_records.sql`).
  - Lưu trữ tệp CV tải lên: Thư mục cục bộ `uploads/` (mặc định `uploads/resumes`, hiện có **63 tệp**).

---

## 5. Vị trí và nhận diện các module AI / ML

Trong repository ghi nhận 4 nhóm thành phần liên quan đến AI/ML hoặc kiểm duyệt:

1. **Module Python ML trong repository (`hirify-ml/`):**
   - Gồm `app/main.py` (FastAPI `v0.1.0`, endpoint `GET /health` và `POST /v1/moderation/jobs`), `app/classifier.py` (mặc định load checkpoint local theo `HIRIFY_ML_MODEL_DIR`, `MAX_TOKENS=512`, `smart_slice_text`), `train.py` (fine-tune `vinai/phobert-base-v2`), `data/README.md` (contract CSV `text,label,split`).
   - **Tình trạng xác minh:** Trong repository **không có** checkpoint đã huấn luyện và **không có** file CSV dataset gắn nhãn.
2. **Tích hợp dịch vụ Hybrid ML v3 ngoài repository (trong `hirify-backend/`):**
   - Các lớp Java: `HybridModerationClient.java`, `HybridModerationService.java`, `HybridModerationQueue.java`, `HybridModerationWorker.java`, `HybridModerationQueryService.java`, `AdminHybridModerationController.java`.
   - Gọi HTTP tới `http://127.0.0.1:8001/v3/analyze` khi bật `ML_HYBRID_ENABLED=true`.
   - **Điểm chưa thể xác minh từ repo:** Theo `hirify-backend/docs/hybrid-moderation.md` và `docs/verification/ML_HYBRID_INTEGRATION_REPORT.md`, mã nguồn dịch vụ FastAPI `v0.3.0` (chạy `FacebookAI/xlm-roberta-base` + Sliding Window `256` token + bộ luật `R01–R06`) **nằm ở thư mục bên ngoài repository** (`HỌC MÁY/outputs/step9_3_clean/hirify_step9_3`), không có trong workspace hiện tại.
3. **Gateway ML cũ (`JobModerationGatewayImpl.java`):**
   - Kết nối tới `hirify-ml` (`http://127.0.0.1:8091/v1/moderation/jobs`, mặc định `ML_MODERATION_ENABLED=false`), bị bỏ qua khi `ML_HYBRID_ENABLED=true`.
4. **Dịch vụ LLM & Heuristic trong `hirify-backend/`:**
   - **Chatbot AI:** `GeminiChatService.java` (gọi API Gemini, có nhánh fallback OpenAI), `ChatPersistenceServiceImpl.java`, `ChatRateLimiterServiceImpl.java`, `ChatbotController.java`.
   - **Trích xuất & Phân tích CV:** `CvExtractorServiceImpl.java` (Tika/PDFBox) + `CvParsingServiceImpl.java` (Gemini + fallback theo quy tắc).
   - **Gợi ý việc làm & ứng viên:** `AiJobMatchingServiceImpl.java` (5 tiêu chí trọng số `50/20/15/10/5` + tùy chọn gọi Gemini theo `AI_MATCHING_STRATEGY`) + `JobRecommendationController.java`.
   - **Bộ quét quy tắc & xác minh doanh nghiệp (không phải ML):** `SecurityTransformerScannerService.java` (tên lớp có chữ `Transformer` nhưng mã nguồn thực tế là regex/heuristic) và `CompanyVerificationService.java` (`R07`/`R08`).

---

## 6. Các module chức năng chính của hệ thống

Đối chiếu theo controllers, services và routes frontend:

1. **Public & Authentication:** Trang chủ, tìm kiếm/lọc việc làm, xem chi tiết doanh nghiệp, đăng ký/xác thực OTP qua Redis/SMTP, đăng nhập JWT, refresh token, quên/đặt lại mật khẩu.
2. **Candidate Workspace:** Quản lý hồ sơ cá nhân & kỹ năng, tải lên/tải xuống CV PDF, trích xuất & phân tích CV bằng AI, lưu việc làm (`saved_jobs`), ứng tuyển, theo dõi đơn ứng tuyển & lịch phỏng vấn, nhận gợi ý việc làm, sử dụng Chatbot AI.
3. **Recruiter Workspace:** Tạo/cập nhật/xóa doanh nghiệp, gửi yêu cầu tham gia & duyệt thành viên HR (`company_recruiters`), đăng/sửa/đóng/mở lại/xóa tin tuyển dụng, xem đơn ứng tuyển, cập nhật trạng thái ứng tuyển, lên lịch phỏng vấn, xem thống kê, xếp hạng ứng viên đã nộp đơn, sử dụng Chatbot AI.
4. **Admin & Moderation Workspace:** Thống kê dashboard, quản lý tài khoản (khóa/mở), duyệt/từ chối/xóa doanh nghiệp & tin tuyển dụng, CRUD kỹ năng, xem danh mục (`JobCategory` chỉ đọc), xem nhật ký chat, kiểm duyệt Hybrid (hàng đợi bất đồng bộ, Drawer 4 nhóm tín hiệu + xác minh doanh nghiệp `R07`/`R08`).
5. **Notification Subsystem:** Tạo, liệt kê, đếm chưa đọc, đánh dấu đã đọc và xóa thông báo cho các sự kiện ứng tuyển, phỏng vấn và kiểm duyệt.

---

## 7. Các file cấu hình quan trọng

- **Hạ tầng & CI:**
  - `docker-compose.yml`
  - `.github/workflows/verify-frontend-backend.yml`
  - `start-all.bat`, `start-all.sh`, `update-dataset.ps1`, `update-dataset.sh`
- **Backend (`hirify-backend/`):**
  - `pom.xml`
  - `src/main/resources/application.yml`, `src/main/resources/application-dev.yml`
  - `src/main/resources/schema.sql`, `data.sql`, `seed-postgres.sql`
  - `db/migrations/*.sql` (8 tệp)
  - `.env.example`, `.env.local` *(tồn tại trên máy cục bộ; không đọc nội dung để giữ an toàn thông tin bí mật)*
  - `run-local.sh`, `run-local.ps1`, `run-hybrid-postgres-test.sh`, `run-hybrid-postgres-test.ps1`
- **Frontend (`hirify-frontend/`):**
  - `package.json`, `package-lock.json`
  - `vite.config.js`, `playwright.config.js`
  - `.env.example`, `.env` *(tệp cục bộ)*
- **ML (`hirify-ml/`):**
  - `requirements.txt`

---

## 8. Các thư mục và file kiểm thử

| Nhóm kiểm thử | Đường dẫn | Nội dung quan sát được |
|---|---|---|
| **Backend Unit, MockMvc & Postgres Integration** | `hirify-backend/src/test/java/com/example/jobportal/` | **59 tệp** `.java` (bao phủ `config/`, `controller/`, `dto/`, `exception/`, `security/`, `service/`, `service/impl/`, `util/`) + `src/test/resources/hybrid-response.json` |
| **Kết quả chạy Surefire XML (đã build trước đó)** | `hirify-backend/target/surefire-reports/` | Báo cáo XML Surefire lưu từ lần chạy test trước |
| **Frontend Unit Tests** | `hirify-frontend/tests/` | **7 tệp** `*.test.js` (`adminHybridService`, `authRoutes`, `companyVerification`, `dataIntegrity`, `errorBoundary`, `hybridModeration`, `profileCompletion`) chạy qua `node --test` |
| **Frontend E2E (Playwright)** | `hirify-frontend/e2e/` | **3 tệp**: `functional.spec.js`, `live-ai.spec.js`, `helpers.js` |
| **Script chạy E2E cô lập** | `scripts/e2e/` | `run.sh`, `live_backend.py`, `smtp_sink.py`, `README.md` |
| **ML Python Tests** | `hirify-ml/tests/` | **2 tệp**: `test_dataset.py`, `test_service.py` (dùng `pytest`) |

---

## 9. Các tài liệu README và tài liệu kỹ thuật

- **Tài liệu gốc:** `README.md`, `HUONG_DAN_CHAY_DOCKER_VA_NHAP_OTP.md`.
- **Tài liệu kỹ thuật theo module:**
  - `hirify-backend/docs/hybrid-moderation.md` *(lưu ý `hirify-backend/` chưa có tệp `README.md` riêng ở cấp module)*.
  - `hirify-frontend/README.md` *(mô tả bản demo V7 cũ)*.
  - `hirify-ml/README.md` & `hirify-ml/data/README.md` *(ghi chú `hirify-ml/README.md` còn ghi Backend chưa gọi dịch vụ ML)*.
  - `scripts/e2e/README.md`.
- **Tài liệu Dataset:** `dataset/HUONG_DAN_SU_DUNG.md`, `dataset/reports/{DATASET_DOCUMENTATION.md, HUONG_DAN_SU_DUNG_VA_NAP_DATABASE.md, THESIS_DATASET_REPORT.md}`.
- **Tài liệu xác minh & QA:**
  - `docs/verification/` (**7 tệp**: `P27E_REPORT.md`, `P27E_RESULTS.json`, `ML_HYBRID_INTEGRATION_REPORT.md`, `ML_HYBRID_AUTOMATION_REPORT.md`, `ML_HYBRID_ADMIN_UI_REPORT.md`, `ML_HYBRID_COMPANY_VERIFICATION_REPORT.md`, `FULL_USER_JOURNEY_REGRESSION_REPORT.md`).
  - `HIRIFY_TEST_REPORT_FINAL/` (**6 tệp**: `01_Test_Case_Execution_Report.xlsx`, `02_Test_Execution_Report.docx`, `03_Test_Summary.pdf`, `04_Defect_and_Blocker_Log.xlsx`, `05_Test_Evidence_Index.md`, `06_Retest_and_Release_Checklist.md`).
- **Tài liệu đồ án & audit đã tạo trong phiên làm việc:** `docs/Ke_hoach_phan_chia_cong_viec_do_an_tuyen_dung_AI_nhom_2_nguoi.pdf`, `docs/plan.md`, `docs/decisions.md`, `docs/ml_thesis_audit.md`.

---

## 10. Những phần cần phân tích sâu hơn ở các bước kiểm tra tiếp theo

1. **Kiểm tra chi tiết API & Bảo mật (`SecurityConfig`, Controllers, Services):** Đối chiếu toàn bộ endpoint giữa backend controllers và `hirify-frontend/src/services/`, kiểm tra phân quyền theo vai trò và quyền sở hữu tài nguyên (ownership), rà soát các cảnh báo còn mở như `DEF-01`, `DEF-02` và đường chuyển trạng thái của `JobServiceImpl`.
2. **Kiểm tra chi tiết Lược đồ CSDL thực tế:** Đối chiếu các Java `@Entity` (27 tệp), `schema.sql` và 8 tệp `db/migrations/*.sql` để xác nhận đầy đủ bảng, cột, khóa ngoại và ràng buộc hiện hành khi chạy với PostgreSQL `ddl-auto: update`.
3. **Phân tích sâu luồng AI/LLM & Matching:** Kiểm tra chi tiết logic xử lý, fallback và giới hạn của `AiJobMatchingServiceImpl`, `GeminiChatService`, `CvParsingServiceImpl` và so khớp với bộ `dataset/recommendations/`.
4. **Xử lý khoảng trống tài liệu & thành phần ngoài repository:**
   - Làm rõ nguồn gốc và khả năng truy cập mã nguồn dịch vụ ML v3 (`:8001/v3/analyze`) hiện nằm ngoài repository.
   - Xác định trạng thái cập nhật của các tài liệu đang lệch với `main` (`README.md`, `hirify-frontend/README.md`, `hirify-ml/README.md`, thư mục `frontend/` rỗng).
   - Chưa kiểm chứng trực tiếp bằng việc chạy lệnh build/test mới trong phạm vi khảo sát cấu trúc này (chỉ ghi nhận sự tồn tại của các bộ test và báo cáo sẵn có).
