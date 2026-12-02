# Báo cáo Kiểm tra Chéo Bộ Tài liệu Kiểm toán Kỹ thuật — Hệ thống Hirify (`cross_audit.md`)

**Vai trò thực hiện:** Technical Auditor  
**Ngày kiểm tra chéo:** 2026-12-02  
**Đối tượng kiểm tra:** 6 tài liệu kiểm toán trong `docs/thesis/01_project_audit/`:
1. `project_structure.md`
2. `backend_audit.md`
3. `frontend_audit.md`
4. `database_audit.md`
5. `ai_audit.md`
6. `test_audit.md`

**Nguồn đối chiếu thực tế trong repository:** Mã nguồn `hirify-backend/`, `hirify-frontend/`, `hirify-ml/`, `hirify-backend/src/main/resources/schema.sql`, `hirify-backend/db/migrations/*.sql`, `hirify-backend/target/surefire-reports/TEST-*.xml`, `HIRIFY_TEST_REPORT_FINAL/05_Test_Evidence_Index.md` & `06_Retest_and_Release_Checklist.md`, và lịch sử commit Git trên nhánh `main` (tính tới `7e21053` / trước đó là `5abc997`, `ae5a057`).  
**Nguyên tắc:** Chỉ đối chiếu tài liệu với tài liệu và mã nguồn/XML/migration thực tế; không sửa source code, không tự chạy build/test mới, không tự tạo số liệu, không suy đoán, và không thay đổi các kết luận đã có bằng chứng.

---

## 1. Kết quả kiểm tra chi tiết theo 10 tiêu chí

### 1.1. Tính thống nhất về tên công nghệ và phiên bản
- **Đánh giá:** **Thống nhất cao và đã xác minh khớp tệp cấu hình.**
  - Backend được ghi nhất quán là **Java 17**, **Spring Boot `3.5.6`**, **Maven**, **JJWT `0.11.5`**, **Springdoc OpenAPI UI `2.8.5`**, **Apache Tika `2.9.2`**, **Apache PDFBox `2.0.31`**, **PostgreSQL JDBC `42.7.12`**, **Commons Codec `1.16.1`**, **BouncyCastle `1.78.1`**, **Commons IO `2.16.1`**, **Maven Surefire `3.5.4`**.
  - Hạ tầng dữ liệu thống nhất: **PostgreSQL** (`postgres:16-alpine`), **H2 In-Memory (`MODE=PostgreSQL`)**, **Redis 7** (`redis:7-alpine`), không dùng Flyway/Liquibase.
  - Frontend được kiểm chứng từ `hirify-frontend/package.json` (khai báo `"latest"` cho các gói chính) và `package-lock.json`: `react` `19.3.0`, `react-dom` `19.3.0`, `react-router` `8.4.0`, `axios` `1.20.0`, `lucide-react` `1.53.0`, `tailwindcss` `4.3.3`, `vite` `8.3.3`, `react-markdown` `10.1.0`, `remark-gfm` `4.0.1`, `node --test`, `@playwright/test` `1.64.1`.
  - AI/ML thống nhất: Chuỗi Gemini (`gemini-3.5-flash-lite` và các model fallback `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.1-flash-lite`), OpenAI fallback (`gpt-3.5-turbo`), FastAPI `hirify-ml/` (`vinai/phobert-base-v2`, `pytest`) và hợp đồng dịch vụ ML v3 ngoài repo (`FacebookAI/xlm-roberta-base`).
- **Khác biệt về độ chi tiết (không phải mâu thuẫn):** `project_structure.md` nhấn mạnh trạng thái `"latest"` trong `package.json` và nhắc tới `package-lock.json`, trong khi `frontend_audit.md` liệt kê đầy đủ các số phiên bản đã khóa trong `package-lock.json`. Tương tự, `backend_audit.md` (mục 13a) tóm tắt chuỗi model Gemini fallback, còn `ai_audit.md` (mục 1) ghi rõ đủ 3 tên model fallback (kiểm chứng code tại `GeminiChatService.java`, `CvParsingServiceImpl.java` và `AiJobMatchingServiceImpl.java` xác nhận cả 3 lớp đều chứa đúng 4 chuỗi `gemini-*` này).

### 1.2. Khớp nối kiến trúc Backend và Frontend
- **Đánh giá:** **Khớp giữa các tài liệu và phản ánh đúng kiến trúc thực tế.**
  - Cả `project_structure.md`, `backend_audit.md` và `frontend_audit.md` đều thống nhất kiến trúc 3 tầng tách biệt: SPA `hirify-frontend/` (`AuthContext`, `CompanyContext`, Axios `/api/v1` + `fetch` SSE, JWT lưu `localStorage`) <-> REST/SSE `hirify-backend/` (18 controller, 48 file service, 16 repository, 27 file entity/enum, 43 dto, 5 config, 4 security, 7 exception, 2 util) <-> PostgreSQL / Redis / LLM API ngoài / Dịch vụ ML HTTP nội bộ (`:8091` hoặc `:8001`).
  - Đều ghi nhận nhất quán: thư mục `frontend/` tại gốc repository chỉ là thư mục rỗng tàn dư chứa duy nhất `package-lock.json` (`93 bytes`); toàn bộ UI nằm trong `hirify-frontend/`.
  - Đều ghi nhận khớp về màn hình Admin Chat: `backend_audit.md` (bảng mục 3) và `ai_audit.md` (mục 3) xác nhận `ChatbotController` mở cho `ROLE_ADMIN`, còn `frontend_audit.md` (mục 5 điểm 4) chỉ rõ `AIChat.jsx` có nhánh giao diện cho `'admin'` nhưng `src/App.jsx` và `DashboardLayout.jsx` chưa mở route `/admin/ai` (Admin chỉ có `/admin/chat-logs`).
- **[ĐÃ HIỆU ĐÍNH] Sai sót nhỏ từng phát hiện trong `frontend_audit.md`:** Mục 5 điểm 1 trước đó viết nhầm tên component gợi ý của Candidate thành `"Giao diện CandidateRecommendations và CandidateRecommendations (Recruiter)"`; đã sửa lại thành **`Recommendations`** (Candidate, `pages/candidate/Recommendations.jsx`) và **`CandidateRecommendations`** (Recruiter, `pages/recruiter/CandidateRecommendations.jsx`).

### 1.3. Đối chiếu toàn bộ API mô tả trong Frontend với Backend
Kiểm tra trực tiếp toàn bộ 19 tệp trong `hirify-frontend/src/services/*.js`, các tệp JSX gọi API trực tiếp và toàn bộ 18 `@RestController` trong `hirify-backend/`:
- **Tất cả API đang được màn hình UI gọi đều tồn tại thật trong Backend:**
  - Nhóm Public & Auth (`/home/stats`, `/jobs*`, `/companies*`, `/auth/*`): khớp 100% giữa `publicApi.js` / `publicService.js` / `publicJobService.js` / `publicCompanyService.js` / `authService.js` với `PublicHomeController`, `PublicJobController`, `PublicCompanyController`, `AuthController`.
  - Nhóm Candidate (`/candidate/profile`, `/candidate/skills`, `/candidate/resumes*`, `/resumes/files/{storedFileName:.+}`, `/candidate/saved-jobs*`, `/candidate/recommendations*`, `/applications/apply`, `/applications/my-applications`, `/candidate/interviews`, `/applications/{id}/interview`): khớp 100% với `CandidateController`, `ResumeFileController`, `SavedJobController`, `JobRecommendationController`, `ApplicationController`, `InterviewController`.
  - Nhóm Recruiter (`/recruiter/companies*`, `/recruiter/companies/{companyId}/jobs*`, `/recruiter/companies/{companyId}/[jobs/{jobId}/]recommended-candidates`, `/applications/companies/{companyId}*`, `/recruiter/companies/{companyId}/.../interview*`): khớp 100%, bao gồm cả 2 biến thể gợi ý theo công ty và theo từng job trong `RecruiterController` mà `CandidateRecommendations.jsx` thực tế có gọi.
  - Nhóm Chat & Notification (`/chat/sessions*`, `/chat/stream`, `/chat/messages/{messageId}/feedback`, `/notifications*`): khớp 100% với `ChatbotController` và `NotificationController`.
  - Nhóm Admin (`/admin/dashboard/stats`, `/admin/users*`, `/admin/companies*`, `/admin/jobs*`, `/admin/skills*`, `/admin/categories`, `/admin/chat-logs`, `/admin/moderation/jobs/hybrid*`, `/admin/moderation/jobs/{jobId}/hybrid`, `/admin/moderation/jobs/{jobId}/company-verification*`): khớp 100% với `AdminController`, `AdminCategoryController`, `AdminHybridModerationController`.
- **Các điểm lệch / endpoint không dùng (đã được kiểm chứng):**
  1. **10 hàm thừa trong `adminApi.js`** (`getAnalyticsData` -> `/admin/dashboard/analytics`, `getCompanyById` -> `/admin/companies/${id}`, `updateCompanyStatus` -> `/admin/companies/${companyId}/status`, `getUserById` -> `/admin/users/${id}`, `createUser` -> `POST /admin/users`, `updateUser` -> `PUT /admin/users/${id}`, `deleteUser` -> `DELETE /admin/users/${userId}`, `getJobById` -> `/admin/jobs/${id}`, `toggleJobStatus` -> `/admin/jobs/${jobId}/toggle-status`, `getApplications` -> `/admin/applications`): đúng như `frontend_audit.md` đã cảnh báo, 10 hàm này **không có endpoint tương ứng trong `AdminController.java`** và **không được gọi từ bất kỳ tệp `src/pages/admin/*.jsx` nào**.
  2. **Endpoint Backend không được UI gọi:**
     - `AdminModerationController` (`/api/v1/admin/moderation/jobs`, `PATCH .../approve|reject`): giao diện `admin/Jobs.jsx` hiện gọi qua `AdminController` (`/admin/jobs/{jobId}/approve|reject`) và `AdminHybridModerationController` (`/admin/moderation/jobs/hybrid*`), không gọi `AdminModerationController`.
     - `GET /api/v1/candidate/recommendations/jobs/{jobId}` & `GET /api/v1/recommendations/jobs/{jobId}` (`getJobMatchDetail`): đã khai báo trong `candidateService.js` và `recommendationService.js`, nhưng `Recommendations.jsx` không gọi (khớp ghi chú trong `frontend_audit.md` mục 4.2).
     - `POST /api/v1/chat/message` (`sendMessage`): có trong `chatApi.js` và `ChatbotController`, nhưng `AIChat.jsx` chỉ dùng `streamMessage` (`/chat/stream`).
- **Lưu ý ký hiệu rút gọn trong `frontend_audit.md`:** Đường dẫn `GET /recruiter/companies/{cId}/[jobs/{jId}/]recommended-candidates` (dòng 97) và `GET/POST /admin/moderation/jobs/{jobId}/company-verification*` (dòng 107) là cách viết gộp cho 4 endpoint thực tế có đủ ở Backend.

### 1.4. Đối chiếu Entity, Bảng, Schema và Migration (`database_audit.md` vs `backend_audit.md` vs Source code)
- **Đánh giá:** **Khớp chính xác với mã nguồn Java, `schema.sql` và 8 tệp `db/migrations/*.sql`.**
  - Thư mục `entity/` có đúng **27 tệp Java**: **16 `@Entity`**, **1 `@MappedSuperclass` (`BaseEntity`)** và **10 `enum`** (`ApplicationStatus`, `CompanyRecruiterRole`, `CompanyRecruiterStatus`, `InterviewStatus`, `JobCategory`, `JobStatus`, `JobType`, `NotificationType`, `RoleName`, `SecurityRiskLevel`).
  - **19 bảng vật lý** được mô tả thống nhất ở cả `backend_audit.md` và `database_audit.md`:
    - `18` bảng có `CREATE TABLE` trong `schema.sql` (`16` entity + `2` bảng nối `@ManyToMany` `candidate_skills` và `job_skills`).
    - `1` bảng outbox (`job_moderation_tasks`) **không có `@Entity`**, **không có trong `schema.sql`**, chỉ được tạo bởi `db/migrations/20261128_add_hybrid_moderation_tasks.sql` và truy cập qua `JdbcTemplate` trong `HybridModerationQueue.java`.
  - Xác minh thực tế các điểm lệch Entity–SQL nêu trong `database_audit.md` mục 3:
    - `Application.java` quả thực chưa có `@UniqueConstraint` trong `@Table`, dù `schema.sql` có `uk_application_job_candidate`.
    - `ux_company_main_hr_approved` và `idx_job_moderation_policy` chỉ nằm trong `db/migrations/`, không có trong `schema.sql` (cột `policy_version` của `job_moderation_assessments` đã có trong cả `schema.sql` và `JobModerationAssessment.java`).
    - `applications` chỉ lưu cột `resume_url`, không có FK tới `resumes(id)`.
- **[ĐÃ HIỆU ĐÍNH] Thiếu sót chi tiết nhỏ trong `database_audit.md`:** Đã bổ sung ghi chú *"không kế thừa `BaseEntity`"* cho `Role` (mục 2.1) và `Skill` (mục 2.3) đồng bộ với `JobModerationAssessment` (mục 2.6).

### 1.5. Đối chiếu các chức năng AI với luồng tích hợp thực tế
- **Đánh giá:** **Khớp nhất quán giữa `ai_audit.md`, `backend_audit.md`, `frontend_audit.md` và source code.**
  - **CV Parsing:** Upload PDF -> `CvExtractorServiceImpl` (PDFBox -> fallback Tika) -> `SecurityTransformerScannerService.scanContent` -> `@Async CompletableFuture` (`cvParsingExecutor`) -> `CvParsingServiceImpl` (cache `CV_CACHE`, trả rỗng nếu thiếu `GEMINI_API_KEY`, fallback regex nếu mọi model Gemini lỗi). Bug `DEF-01` (`LazyInitializationException` khi `applyParsedDataToProfile` chạm vào lazy collection `skills`) được phản ánh đồng nhất giữa `backend_audit.md`, `frontend_audit.md` và `ai_audit.md`.
  - **Job Matching:** `AiJobMatchingServiceImpl` dùng Tầng 1 heuristic 5 tiêu chí (`50/20/15/10/5`, `BoundedTtlCache` 5.000 mục / TTL 3h, tiêu chí lương `10%` chỉ chấm độ minh bạch của tin tuyển dụng) + Tầng 2 Gemini (`AI_MATCHING_STRATEGY=BOTH` mặc định, `aiMatchingExecutor`, timeout `2.500 ms`), tính trung bình `(hybrid + llm)/2.0`; luồng Recruiter chỉ xếp hạng ứng viên **đã nộp đơn** bằng Tầng 1.
  - **Chatbot AI:** `ChatRateLimiterServiceImpl` (Redis Lua `10`/`60s` user, `20`/`60s` IP, fallback in-memory) -> `GeminiChatService` (lọc XML tags, sliding window `8` tin, system prompt ứng viên **không** nạp danh sách job công khai hay `extractedText` của CV, fallback OpenAI `gpt-3.5-turbo`).
  - **Moderation & Verification:** `JobModerationGatewayImpl` (`ML_MODERATION_ENABLED=false`, `:8091/v1/moderation/jobs`) bị bỏ qua khi `ML_HYBRID_ENABLED=true`; luồng Hybrid outbox (`HybridModerationQueue` + `HybridModerationWorker` + `HybridModerationClient` -> `:8001/v3/analyze`, bắt buộc `manual_review_required=true`, `automated_action_allowed=false`) + `CompanyVerificationService` (`R07` nhất quán nội bộ, `R08` mặc định `NOT_EVALUATED`).

### 1.6. Phân biệt API AI bên ngoài, Pretrained Model, Mô hình Tự huấn luyện và Rule-based
- **Đánh giá:** **Phân biệt chính xác, nhất quán tuyệt đối trên toàn bộ 6 tài liệu.**
  - Không có chỗ nào gán nhầm `SecurityTransformerScannerService` là mô hình Transformer/ML (cả `project_structure.md`, `backend_audit.md` và `ai_audit.md` đều chỉ rõ đây là regex/heuristic thuần túy).
  - Không có chỗ nào đánh đồng `GeminiChatService`, `CvParsingServiceImpl`, `AiJobMatchingServiceImpl` (gọi REST API bên ngoài + heuristic) với mô hình tự huấn luyện.
  - Tách bạch rõ giữa **khung tự huấn luyện chưa có checkpoint/dataset** trên `vinai/phobert-base-v2` trong `hirify-ml/` (`train.py`) với **dịch vụ ML v3 ngoài repo** sử dụng `FacebookAI/xlm-roberta-base` fine-tune trên dữ liệu tiếng Anh (`EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`).
  - Xác định rõ `CompanyVerificationService` (`R07/R08`) là logic đối chiếu dữ liệu & so khớp chuỗi tại Spring Boot, không phải ML và không crawl web ngoài.

### 1.7. Bằng chứng kiểm thử và tách biệt Kiểm thử Phần mềm vs. Đánh giá Mô hình ML
- **Đánh giá về tách biệt bản chất:** Rất chặt chẽ. Cả `test_audit.md` (Mục 8) và `ai_audit.md` đều khẳng định mọi kết quả chạy Maven/Playwright/`pytest`/`HIRIFY_TEST_REPORT_FINAL` chỉ là **kiểm thử phần mềm**, không phải đánh giá chất lượng mô hình ML (`Accuracy`, `Precision`, `Recall`, `Macro-F1`, `PR-AUC`, `Confusion Matrix`).
- **Kiểm chứng số liệu kiểm thử trực tiếp trên đĩa và source code:**
  - `hirify-backend/src/test/java/com/example/jobportal/`: đúng **59 tệp `.java`** (`52` unit/MockMvc có `215` `@Test`/`@ParameterizedTest`; `5` H2 `@SpringBootTest` có `12` annotations; `2` Live PG `@SpringBootTest` có `26` annotations).
  - `hirify-backend/target/surefire-reports/`: đúng **59 tệp `TEST-*.xml`**, tổng **`273` tests (`0` failures, `0` errors, `0` skipped)**, phân bổ `249` (unit/MockMvc) + `16` (H2 `@SpringBootTest`) + `8` (Live PG `@SpringBootTest`). *(Xác minh thêm lý do khớp: tệp mã nguồn `util/BoundedTilCacheTest.java` bị typo chữ `Til` nhưng class bên trong tên `BoundedTtlCacheTest`, sinh XML `TEST-...BoundedTtlCacheTest.xml` có `3` tests, ghép với `246` của 51 lớp còn lại thành đúng `249`.)*
  - `hirify-frontend/tests/`: đúng **7 tệp** (`21` `test()`). `hirify-ml/tests/`: đúng **2 tệp** (`9` `def test_`).
  - `hirify-frontend/e2e/`: `functional.spec.js` có **11 `test()`** (trong đó `FLOW-01` chứa **8 `test.step()`**) và `live-ai.spec.js` có **1 `test()`** (chứa **4 `test.step()`**).
- **[ĐÃ HIỆU ĐÍNH] Các điểm từng đếm lệch / trình bày chưa rõ trong `test_audit.md`:**
  1. Dòng liệt kê 12 lớp `@WebMvcTest` + `SavedJobControllerTest` đã được sửa từ `"tổng 12"` thành **`13` tệp controller unit/MockMvc** (cộng `4` `@SpringBootTest` thành `17` tệp trong `controller/`).
  2. Mục `functional.spec.js` đã tách rạch ròi **`11` `test()` cấp ngoài** khỏi `8` `test.step()` bên trong `FLOW-01` (nêu rõ `JOB-04` là `test.step()` thứ 8 của `FLOW-01`, không đếm `test.step()` thành test độc lập).
  3. Đã giải trình rõ `BoundedTilCacheTest.java` -> `BoundedTtlCacheTest.xml` (`246 + 3 = 249` unit/MockMvc), và phân tách rõ **`273`** XML trên đĩa ngày `02/12/2026` (`249 = 224 + 19 + 6`) so với số liệu lịch sử **`271`** (`247 = 222 + 19 + 6`) trong `05_Test_Evidence_Index.md`.

### 1.8. Chức năng ghi nhận "Hoàn thiện" nhưng chưa đủ bằng chứng đầy đủ
Nhìn chung 6 tài liệu phân loại thận trọng, nhưng khi đối chiếu chéo cần lưu ý 3 điểm có độ trễ về bằng chứng:
1. **Kiểm duyệt tin Hybrid Admin (`/admin/jobs`) và Outbox Worker (`backend_audit.md` dòng 221, `frontend_audit.md` dòng 107):** Được gán nhãn *"Đã triển khai và có bằng chứng (Backend/Queue/UI)"* hoặc *"Đã triển khai & có E2E UI"*, dù có ghi chú thêm ở cạnh. Tuy nhiên đối chiếu với `test_audit.md` (dòng 20, 89) và `HIRIFY_TEST_REPORT_FINAL/06_Retest_and_Release_Checklist.md` cho thấy: (a) script Playwright 15 kịch bản bước 9.6 (`ML_HYBRID_ADMIN_UI_REPORT.md`) và `verify-step97.mjs` **không nằm trong repo**, và (b) blocker **`BLK-01` (`TC-ADM-12` — Hybrid ML Worker Live với checkpoint thật)** vẫn còn đánh dấu **chưa đóng (`[ ]`)**. Do đó phần **tích hợp backend/UI và hàng đợi outbox** có bằng chứng tốt, nhưng luồng **Hybrid ML Worker đầu-cuối gắn với dịch vụ ML được quản lý trong repo** chưa hoàn thiện.
2. **Xác thực OTP / Phỏng vấn gửi email (`backend_audit.md` dòng 125, 172, 213; `frontend_audit.md` dòng 71–72):** Được phân loại *"Đã triển khai và có bằng chứng"*, kèm chú thích riêng về `BLK-02`. Khi đưa vào báo cáo phải nêu rõ E2E mới kiểm chứng gửi mail qua `smtp_sink.py` cục bộ, **chưa có bằng chứng gửi email qua máy chủ SMTP thật bên ngoài (`BLK-02`)**.
3. **Các màn hình dựa vào dữ liệu thực nghiệm `dataset/` (`frontend_audit.md` dòng 81, 84; `ai_audit.md` dòng 42, 66):** Tuy cả 2 tài liệu đã phân loại đúng là *"Đã triển khai một phần"*, vẫn cần lưu ý thêm rằng các bài test E2E (`LIVE-CV`, `LIVE-MATCH`) mới kiểm chứng trên PDF tổng hợp / 1 cặp mẫu; còn toàn bộ **20 CV PDF** và **30 ca gợi ý** trong `dataset/` chưa được đánh giá tự động qua API backend thật.

### 1.9. Mâu thuẫn / Không nhất quán giữa các tài liệu
*(Xem chi tiết và trạng thái sau hiệu đính tại Mục 3 bên dưới.)* Cả **4 điểm không nhất quán biên tập** giữa 6 tài liệu kiểm toán (`C1` mốc commit `ae5a057` vs `5abc997`/`7a028f9`/`21912e1`, `C2`–`C3` đếm trong `test_audit.md`, `C4` typo trong `frontend_audit.md`, `C5`–`C6` giải trình `271` vs `273` và `BoundedTilCacheTest`) **đều đã được hiệu đính trực tiếp**. Riêng sự khác nhau về mặt lịch sử giữa `271` (`05_Test_Evidence_Index.md`) và `273` (Surefire XML trên đĩa ngày `02/12/2026`) vẫn được bảo toàn nguyên vẹn theo đúng từng lần chạy.

### 1.10. Kết luận chưa có bằng chứng source code trực tiếp hỗ trợ
- **Hành vi và huấn luyện của dịch vụ ML v3 (`:8001/v3/analyze`):** Mọi thông số về kiến trúc bên trong và quá trình train (`FacebookAI/xlm-roberta-base`, Sliding Window `256` token với overlap `64`, `best_epoch=3`, `threshold_from_english_validation = 0.5122622847557068`, nguồn ngoài repo `HỌC MÁY/outputs/step9_3_clean/hirify_step9_3`) chỉ xuất hiện gián tiếp qua JSON mẫu `hybrid-response.json`, parser `HybridModerationClient.java` và `ML_HYBRID_INTEGRATION_REPORT.md` — **không có mã nguồn Python hoặc checkpoint trong repo để xác minh trực tiếp**.
- **Tính tái lập trực tiếp của kết quả test:** Cả 6 tài liệu audit đều chỉ đọc mã nguồn, Surefire XML và báo cáo sẵn có; **chưa tự chạy lại** `mvn test`, `npm run test:unit`, `playwright test` hay `pytest` tại thời điểm kiểm toán.
- **Bằng chứng log thô & script QA ngoài repo:** Các log, JSON, ảnh chụp màn hình và runner Python/Playwright trỏ trong `05_Test_Evidence_Index.md` (như `phase2_h2_api_runner.py`, `phase5_playwright_e2e.mjs`), cũng như script Playwright bước 9.6 (`ML_HYBRID_ADMIN_UI_REPORT.md`) và `verify-step97.mjs`, đều không lưu trong repository nên không thể đọc kiểm chứng trực tiếp từ workspace.
- **Các luồng phụ thuộc môi trường/chưa có test:** Nhánh OpenAI fallback (`gpt-3.5-turbo`), SMTP gửi email thực tế ra ngoài (`BLK-02`), lỗi kép SSE (`TC-CHAT-12` / `BLK-03`), timeout Matching (`TC-REC-AI-08` / `BLK-03`), thực nghiệm `dataset/recommendations/` (30 ca) và độ chính xác bóc tách `dataset/cvs/pdf/` (20 CV).

---

## 2. Các điểm thống nhất giữa 6 tài liệu

1. **Danh mục và quy mô thành phần mã nguồn:** Thống nhất chính xác giữa `project_structure.md`, `backend_audit.md`, `frontend_audit.md` và `database_audit.md` về số lượng module (Backend: `18` controllers, `48` file service/impl, `16` repositories, `27` file entity/enum, `43` DTOs, `5` configs, `4` security, `7` exceptions, `2` utils; Frontend: `19` services, `20` components, `2` context, `5` nhóm pages; Database: `19` bảng vật lý = `18` bảng `schema.sql` + `1` bảng JDBC migration `job_moderation_tasks`).
2. **Nhận diện chính xác vị trí Frontend thật:** Cả `project_structure.md` và `frontend_audit.md` đều cảnh báo thống nhất rằng mã nguồn UI nằm tại `hirify-frontend/`, còn `frontend/` ở gốc chỉ là thư mục dư chứa `package-lock.json` (`93 bytes`).
3. **Thống nhất về hành vi thực tế của Backend khác với tài liệu cũ (`README.md` / kế hoạch PDF):**
   - `JobServiceImpl.publishJob` chuyển tin từ `CLOSED` về `PENDING_APPROVAL` (không set thẳng `PUBLISHED`), đồng thời `JobStatus.DRAFT` mới chỉ có khai báo ở tạo tin (`createJob` luôn gán `PENDING_APPROVAL`).
   - Không có bảng `categories`, `recruiter_profiles`, `educations`, `experiences`, `resume_skills`; danh mục dùng enum `JobCategory` chỉ đọc.
   - `AuthServiceImpl.login()` là dead code không được `AuthController.authenticateUser` gọi; `adminApi.js` có 10 hàm không có endpoint backend nhưng UI không gọi.
   - `AIChat.jsx` phía Candidate không đọc danh sách `jobs` hay `extractedText` của CV; `AiJobMatchingServiceImpl` không đối chiếu lương kỳ vọng của ứng viên và bên Recruiter chỉ chấm ứng viên đã nộp đơn.
4. **Thống nhất về thực trạng AI/ML & các defect/blocker đang mở:** Cả 6 tài liệu đều ghi nhận đầy đủ và đồng bộ: không có dataset ML gắn nhãn và không có checkpoint trong repo; dịch vụ XLM-R v3 nằm ngoài repo với nhãn `EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`; `SecurityTransformerScannerService` là rule-based regex; `CompanyVerificationService` `R08` mặc định `NOT_EVALUATED`; các hạng mục mở `DEF-01`..`DEF-03` và `BLK-01`..`BLK-03`.

---

## 3. Các điểm mâu thuẫn / không đồng nhất đã phát hiện và trạng thái xử lý

| # | Hai tài liệu / nguồn liên quan | Nội dung mâu thuẫn hoặc sai lệch cụ thể | Thực tế kiểm chứng từ mã nguồn & Git | Trạng thái sau hiệu đính (`2026-12-02`) |
|---|---|---|---|---|
| **C1** | `project_structure.md` (dòng 5 vs dòng 17, 192), `backend_audit.md` (dòng 5), `frontend_audit.md` (dòng 5) **vs** `test_audit.md` & Git `main` | 3 file đầu trước đó đều ghi phạm vi là `commit ae5a057`, nhưng `project_structure.md` lại liệt kê `.agents/` và tài liệu sau `5abc997`; còn `test_audit.md` dẫn `7a028f9` và `21912e1`. | `7a028f9` (`10:30:23`) & `21912e1` (`11:05:12`) nằm trong `ae5a057` (`11:12:09`); `5abc997` (`13:48:44`) chỉ thêm `.agents/` & `docs/`, **không đổi** mã nguồn ứng dụng/test/dataset/QA (`git diff --stat ae5a057 7e21053` trống). | **Đã hiệu đính** ở cả 6 file audit (phân biệt rõ phạm vi tài liệu sau `5abc997` vs mã nguồn giữ từ `ae5a057`, kèm timestamp XML `10:20:30`). |
| **C2** | `test_audit.md` nội bộ (mục 1) **vs** `hirify-backend/src/test/java/.../controller/` | Trước đó liệt kê **12** tệp `@WebMvcTest` cộng thêm `SavedJobControllerTest` nhưng kết luận `"tổng 12 tệp controller unit/MockMvc"`. | Thư mục `controller/` có **`17` tệp test**: **`13` tệp unit/MockMvc** (`12` `@WebMvcTest` + `1` `SavedJobControllerTest`) và **`4` tệp `@SpringBootTest`**. | **Đã hiệu đính** thành **`13` tệp** controller unit/MockMvc (+ `4` `@SpringBootTest` = `17`). |
| **C3** | `test_audit.md` nội bộ (mục 4) **vs** `hirify-frontend/e2e/functional.spec.js` | Trước đó viết `functional.spec.js: 11 test()`, nhưng trong ngoặc liệt kê **12** mã vì gộp `JOB-04` ngang hàng với `test()`. | `functional.spec.js` có **`11` `test()`** cấp ngoài; **`JOB-04` là `test.step()` thứ 8 bên trong `FLOW-01`** (cùng `JOB-01`, `CV-01`, `JOB-02`, `JOB-03`, `APP-01`, `INT-01`, `NOTIF-01`). | **Đã hiệu đính**: tách rõ `11` `test()` cấp ngoài và `8` `test.step()` con trong `FLOW-01`. |
| **C4** | `frontend_audit.md` mục 5 điểm 1 **vs** `frontend_audit.md` mục 4.2 & `project_structure.md` | Trước đó viết *"Giao diện `CandidateRecommendations` và `CandidateRecommendations` (Recruiter)"*, lặp tên component của Recruiter. | Màn hình của Candidate là **`pages/candidate/Recommendations.jsx`**, của Recruiter mới là **`pages/recruiter/CandidateRecommendations.jsx`**. | **Đã hiệu đính** thành `Recommendations` (Candidate) và `CandidateRecommendations` (Recruiter). |
| **C5** | `test_audit.md` (bảng tổng quan, mục 1, mục 7) **vs** `HIRIFY_TEST_REPORT_FINAL/05_Test_Evidence_Index.md` & `06_Retest_and_Release_Checklist.md` | Surefire XML trên đĩa có **`273`** (`249` unit/MockMvc + `16` H2 + `8` Live PG), còn `05_Test_Evidence_Index.md` & `06_Retest` ghi **`271`** (`247` + `16` + `8`). | Trên đĩa ngày `02/12/2026` (`10:20:30`), 49 lớp pure unit đạt **`224`** (`224+19+6=249`); Pha 1 trong `05_Test_Evidence_Index.md` ghi **`222`** (`222+19+6=247`). | **Đã hiệu đính & giữ nguyên lịch sử**: tách rõ `273` (`249` unit) trên đĩa ngày `02/12/2026` và bảo toàn số liệu `271` (`247` unit) cùng `170`..`249` của các đợt chạy trước. |
| **C6** | `test_audit.md` mục 1 **vs** `project_structure.md` (`BoundedTtlCache`) | Ghi `BoundedTilCacheTest`, dễ nhầm là typo so với `BoundedTtlCache`. | File vật lý thực tế tên `util/BoundedTilCacheTest.java`, nhưng class bên trong tên `BoundedTtlCacheTest` -> Surefire xuất `TEST-...BoundedTtlCacheTest.xml` (`3` tests; `246+3=249`). | **Đã hiệu đính**: bổ sung giải trình trực tiếp trong `test_audit.md`. |

*(Lưu ý: Ngoài 6 mục trên, `database_audit.md` cũng đã được bổ sung ghi chú không kế thừa `BaseEntity` cho `Role` và `Skill` để nhất quán với `JobModerationAssessment`.)*

---

## 4. Các thông tin chưa xác minh

1. **Mã nguồn, dữ liệu huấn luyện, quy trình gán nhãn và trọng số của dịch vụ ML v3 (`:8001/v3/analyze`):** Thuộc thư mục bên ngoài repository (`HỌC MÁY/outputs/step9_3_clean/hirify_step9_3`), chưa kiểm chứng trực tiếp được trong workspace hiện tại.
2. **Hiệu năng dự đoán của mô hình ML (`hirify-ml/` PhoBERT v1 & dịch vụ XLM-R v3):** Chưa có tập dữ liệu kiểm duyệt có nhãn (`SAFE`/`SUSPICIOUS`/`SCAM`), chưa có checkpoint trong repo và chưa có bảng/tệp `evaluation.json` (Precision, Recall, F1, PR-AUC, Confusion Matrix), đặc biệt trên tiếng Việt (`EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`).
3. **Tính tái lập trực tiếp khi chạy toàn bộ test từ workspace hiện tại:** Các audit chưa chạy lại lệnh thực thi thực tế (`mvn test`, `npm run test:unit`, `npx playwright test`, `pytest`); mọi số liệu pass đều đối chiếu từ báo cáo và Surefire XML lưu sẵn.
4. **Độ chính xác thực nghiệm của Chatbot, CV Parsing và Job Matching trên bộ `dataset/`:** Chưa có kết quả chạy 30 ca `dataset/recommendations/` qua endpoint thật của `AiJobMatchingServiceImpl` (đồng thời có sai lệch số liệu với bảng minh họa trong `THESIS_DATASET_REPORT.md`), và chưa có đánh giá định lượng độ chính xác bóc tách trên 20 CV PDF của `dataset/cvs/pdf/`.
5. **Các luồng phụ thuộc môi trường ngoài chưa chạy:** Gửi email thật qua SMTP ngoài (`BLK-02`), fallback LLM OpenAI (`gpt-3.5-turbo`), lỗi kép SSE (`TC-CHAT-12` / `BLK-03`), và timeout LLM Matching (`TC-REC-AI-08` / `BLK-03`).
6. **File script và log thô kiểm thử QA ngoài repo:** Các log/runner tham chiếu trong `05_Test_Evidence_Index.md` và script Playwright 15 ca bước 9.6 / `verify-step97.mjs` không nằm trong repository.

---

## 5. Các nội dung cần kiểm tra bổ sung trước khi viết báo cáo

1. **Trạng thái hiệu đính nội bộ bộ tài liệu kiểm toán:** **Đã hoàn tất** việc sửa các lỗi biên tập `C1`–`C6` trong `project_structure.md`, `backend_audit.md`, `frontend_audit.md`, `database_audit.md`, `ai_audit.md` và `test_audit.md`.
2. **Thực thi 1 lượt kiểm thử thống nhất trên commit chốt cuối (nếu cần số liệu Chương 5 sạch & lưu vết trong repo):** Chạy lại Backend Maven (`dev` + Postgres live), Frontend `node --test` + `vite build`, Playwright `e2e/` (`scripts/e2e/run.sh`) và ML `pytest`, lưu kết quả vào cùng 1 báo cáo tổng hợp trong repo thay vì phụ thuộc vào thư mục scratch ngoài repo.
3. **Xử lý hoặc chốt giới hạn cho `DEF-01..03` và `BLK-01..03`:** Đặc biệt xác nhận với GVHD phạm vi trình bày đối với dịch vụ ML v3 (`BLK-01` và nguồn `hirify_step9_3` ngoài repo) và kết quả đối chiếu `dataset/recommendations/` (30 ca) + `dataset/cvs/pdf/` (20 CV).

---

## 6. Đánh giá mức độ sẵn sàng sử dụng tài liệu để viết báo cáo

- **Mức độ sẵn sàng tổng thể:** **Đã thống nhất và sẵn sàng cao để làm căn cứ biên soạn Chương 2, Chương 3, Chương 4 (phần hệ thống web & tích hợp) và khung Chương 5.**
- **Các điều kiện bắt buộc khi sử dụng cho Chương 4 (ML) và Chương 5 (Kiểm thử & Đánh giá):**
  - Tuân thủ ranh giới trung thực đã khóa trong `ai_audit.md` và `test_audit.md`: không đánh đồng `273/273` Surefire XML hay `114` QA test cases với độ chính xác mô hình ML; không gán `SecurityTransformerScannerService` là Transformer; không khẳng định `hirify-ml/` đã train hoặc ML v3 đã kiểm định trên tiếng Việt.
  - Phản ánh đúng các khoảng trống còn tồn tại (đặc biệt `BLK-01`–`BLK-03`, `DEF-01`–`DEF-03`, mã nguồn ML v3 ngoài repo và thiếu đánh giá định lượng trên `dataset/recommendations/` & `dataset/cvs/pdf/`) theo đúng quyết định phạm vi của giảng viên hướng dẫn.
