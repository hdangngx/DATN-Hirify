# Báo cáo Kiểm toán Hệ thống Kiểm thử — Dự án Hirify

**Vai trò thực hiện:** Technical Auditor  
**Ngày kiểm toán:** 2026-12-02  
**Phạm vi kiểm tra:** Toàn bộ mã nguồn kiểm thử, script chạy test, báo cáo Surefire XML trên đĩa (`hirify-backend/target/surefire-reports/`), báo cáo xác minh (`docs/verification/`), bộ báo cáo QA (`HIRIFY_TEST_REPORT_FINAL/`) và workflow CI (`.github/workflows/`).  
**Nguyên tắc:** Không tự chạy test, không tự tạo số liệu, phân biệt rạch ròi giữa **số tệp test**, **số phương thức/khối test tĩnh trong mã nguồn**, **số lượt thực thi ghi trong báo cáo/XML**, và tách biệt hoàn toàn **kiểm thử phần mềm** với **đánh giá chất lượng mô hình ML**.

---

## Tổng quan nhanh hệ thống kiểm thử

| Nhóm kiểm thử | Framework | Số tệp | Số case tĩnh trong code | Bằng chứng thực thi gần nhất ghi nhận | Trạng thái / Lưu ý |
|---|---|---|---|---|---|
| **Backend Unit & MockMvc** | JUnit 5, Mockito, Spring Test (`@WebMvcTest`) | 52 tệp `.java` | 215 `@Test`/`@ParameterizedTest` | Surefire XML trên đĩa: `249` tests (`0` fail, `0` error, `0` skip) | Nhiều `@ParameterizedTest` mở rộng khi chạy |
| **Backend Integration (H2 `@SpringBootTest`)** | Spring Boot Test + H2 PostgreSQL-mode | 5 tệp `.java` | 12 `@Test`/`@ParameterizedTest` | Surefire XML trên đĩa: `16` tests (`0` fail, `0` error, `0` skip) | Khởi động context thật trên H2 |
| **Backend Integration (PostgreSQL Live)** | Spring Boot Test + PostgreSQL thật + FastAPI `:8001` | 2 tệp `.java` | 26 `@Test` (`11` + `15`, env-gated) | Surefire XML trên đĩa: `8` tests (`2` + `6`); báo cáo 9.7.1: full `26` ca trong tổng `249` | Kích hoạt bằng biến môi trường `HIRIFY_LIVE_*` |
| **Frontend Unit Tests** | Node.js `node:test` + `node:assert/strict` | 7 tệp `.test.js` | 21 `test()` | Báo cáo 9.7.1 & `05_Test_Evidence_Index`: `21/21 PASS` | Chạy qua `npm run test:unit` |
| **Frontend E2E (Playwright)** | `@playwright/test` (`1.64.1`) + Chrome | 2 tệp `.spec.js` (+ `helpers.js`) | 12 `test()` (chứa 12 `test.step`) | `P27E_REPORT.md` (27/11/2026): `12/12 PASS` (kèm `E2E_LIVE_AI=1`) | Yêu cầu chạy qua `scripts/e2e/run.sh` |
| **ML Python Tests** | `pytest` | 2 tệp `test_*.py` | 9 `def test_` | `05_Test_Evidence_Index.md` (`.venv`): `9/9 PASS` | Chỉ test API contract & stub/mock |
| **Báo cáo QA & Regression ngoài cây E2E** | Excel/Word/PDF/Playwright scripts | 6 tệp QA + 7 báo cáo `docs/verification/` | `114` test cases QA (`21912e1`); `15` E2E bước 9.6 | `05_Test_Evidence_Index` dẫn log ngoài repo; `06_Retest_and_Release_Checklist` còn `DEF-01..03`, `BLK-01..03` | Cần thống nhất chạy chốt trên 1 commit |

---

## 1. Backend Unit Test & MockMvc

- **Framework:** JUnit 5, Mockito, Spring Boot Test (`@WebMvcTest`, MockMvc), thư viện HTTP loopback (`com.sun.net.httpserver.HttpServer`), chạy qua Maven Surefire `3.5.4`.
- **Vị trí file test:** `hirify-backend/src/test/java/` (gói `com.example.jobportal`) — **52 tệp** không dùng `@SpringBootTest`:
  - `config/`: `AiAsyncConfigTest` (1), `ConfigurationBindingRegressionTest` (7).
  - `controller/` (`@WebMvcTest`): `AdminCategoryControllerTest` (1), `AdminControllerTest` (2), `ApplicationControllerTest` (2), `AuthControllerTest` (2), `CandidateControllerTest` (4), `ChatbotControllerTest` (8), `InterviewControllerTest` (2), `JobRecommendationControllerTest` (2), `NotificationControllerTest` (3), `PublicCompanyControllerTest` (1), `PublicHomeControllerTest` (1), `ResumeFileControllerTest` (1). *(Lưu ý: `SavedJobControllerTest` (5) là unit test thuần không dùng `@WebMvcTest`)* — tổng 12 tệp controller unit/MockMvc.
  - `dto/response/`: `ApiResponseTest` (4).
  - `exception/`: `BadRequestExceptionTest` (1), `ResourceNotFoundExceptionTest` (2), `UnauthorizedExceptionTest` (1).
  - `security/`: `JwtTokenProviderTest` (4), `UserPrincipalTest` (2).
  - `service/` & `service/impl/`: 31 tệp kiểm tra nghiệp vụ, matching, CV parsing/extraction, Gemini chat/rate limiter/persistence, OTP, thông báo, company verification `R07/R08` (`CompanyVerificationServiceTest`: 9), Hybrid client/queue/worker/query/scanner (`HybridModerationClientTest`: 6, `HybridModerationServiceTest`: 4, `HybridModerationWorkerTest`: 3, `HybridModerationQueryServiceTest`: 3, `HybridScannerPolicyTest`: 3 tĩnh / 9 XML, `JobModerationGatewayTest`: 4 tĩnh / 12 XML, `SecurityTransformerScannerServiceTest`: 6 tĩnh / 12 XML, `JobModerationSecurityRegressionTest`: 8 tĩnh / 12 XML, `JobServiceImplModerationTest`: 5 tĩnh / 9 XML, `GeminiChatServiceTest`: 14 tĩnh / 20 XML).
  - `util/`: `BoundedTilCacheTest` (3).
- **Chức năng được kiểm tra:** Ánh xạ config (`app.ai.*`), JWT & `UserPrincipal`, HTTP status/RBAC ở MockMvc controller, quy tắc nghiệp vụ các service (dùng Mockito mock repository), tính điểm matching heuristic, logic cache TTL, kiểm tra hợp đồng JSON `HybridModerationClient`, retry/stale/lease logic, và quy tắc `R07/R08`.
- **Số lượng & Kết quả có bằng chứng:**
  - Tổng mã nguồn tĩnh: **215** annotation `@Test`/`@ParameterizedTest` trên 52 tệp.
  - Trên đĩa tại `hirify-backend/target/surefire-reports/`: **249** lượt thực thi XML (`0` failures, `0` errors, `0` skipped), ghi nhận thời gian sửa đổi tệp XML từ **`2026-12-01 23:40:47` đến `2026-12-02 10:20:30`** (ngay trước commit `7a028f9` lúc `10:30:23` ngày `2026-12-02`).

---

## 2. Backend Integration Test

### 2.1. H2 `@SpringBootTest` (5 tệp)
- **Framework:** `@SpringBootTest` trên H2 In-Memory (`profile=dev` / `schema.sql` + `data.sql`).
- **Vị trí & Chức năng:**
  - `config/ApplicationStartupSmokeTest.java` (1): Kiểm tra khởi động Spring context.
  - `controller/AdminCompanyVerificationControllerTest.java` (2): RBAC và phản hồi endpoint `/company-verification`.
  - `controller/AdminHybridModerationControllerTest.java` (2): RBAC và phản hồi endpoint `/hybrid*`.
  - `controller/JobLifecycleIntegrationTest.java` (5 tĩnh / 9 XML): Vòng đời tạo, duyệt, từ chối, đóng, mở lại tin tuyển dụng.
  - `controller/ModerationControllerSecurityIntegrationTest.java` (2): Phân quyền API kiểm duyệt.
- **Số lượng & Kết quả có bằng chứng:** `12` annotation tĩnh -> **16** lượt thực thi trong Surefire XML (`0` fail, `0` error, `0` skip, timestamp `2026-12-01`–`2026-12-02`).

### 2.2. Live PostgreSQL + FastAPI `:8001` `@SpringBootTest` (2 tệp, env-gated)
- **Framework:** `@SpringBootTest` kết hợp PostgreSQL thật (`jobportal_ml_test`) và dịch vụ FastAPI `:8001` thật; chỉ chạy khi bật biến môi trường `HIRIFY_LIVE_HYBRID_TEST=true` / `HIRIFY_LIVE_AUTOMATION_TEST=true`.
- **Vị trí & Chức năng:**
  - `service/HybridModerationPostgresIntegrationTest.java` (**11** `@Test`): Kiểm tra 10 ca + Admin duyệt/từ chối cho luồng `POST/GET /{jobId}/hybrid`, lỗi kết nối, timeout, JSON hỏng, đổi hash.
  - `service/HybridAutomationPostgresIntegrationTest.java` (**15** `@Test`): Kiểm tra outbox `SKIP LOCKED`, lease, retry backoff, `STALE` khi sửa tin/duyệt giữa chừng, worker concurrency.
- **Kết quả có bằng chứng:**
  - Trong `target/surefire-reports/` hiện có trên đĩa (`2026-12-02 10:20`): ghi nhận **8** lượt thực thi (`2` từ `HybridModerationPostgresIntegrationTest` + `6` từ `HybridAutomationPostgresIntegrationTest`, `0` fail, `0` error, `0` skip — khớp mục Pha 3 `8/8 PASS` trong `05_Test_Evidence_Index.md`).
  - Trong báo cáo cũ hơn ở `docs/verification/FULL_USER_JOURNEY_REGRESSION_REPORT.md` (2026-11-28, nhánh `feature/ml-hybrid-moderation`): báo cáo chạy đủ `249/249` bao gồm cả `11` + `15` test live.

---

## 3. Frontend Unit Test

- **Framework:** Node.js built-in test runner (`node --test tests/*.test.js` qua script `npm run test:unit`).
- **Vị trí file test:** `hirify-frontend/tests/` (**7 tệp**):
  - `adminHybridService.test.js` (1): Kiểm tra `adminApi` gọi đúng route Hybrid & unwrap `ApiResponse`.
  - `authRoutes.test.js` (3): Điều hướng theo role, bảo toàn deep link, chặn open-redirect / cross-role.
  - `companyVerification.test.js` (2): Ánh xạ trạng thái `R07/R08` & mức độ finding.
  - `dataIntegrity.test.js` (6): `collectPages`, chống trùng trang, request lỗi thời, tính `getRecruiterMetrics`, `countRisks`.
  - `errorBoundary.test.js` (1): Reset `ErrorBoundary` theo route key.
  - `hybridModeration.test.js` (3): Định dạng điểm 0–100, UTC timestamp, `sanitizeErrorMessage`, `isContentHashChanged`.
  - `profileCompletion.test.js` (5): Tính phần trăm hoàn thiện hồ sơ & checklist ứng viên.
- **Số lượng & Kết quả có bằng chứng:** **21** `test()` cases. Báo cáo `docs/verification/FULL_USER_JOURNEY_REGRESSION_REPORT.md` (28/11/2026) và `HIRIFY_TEST_REPORT_FINAL/05_Test_Evidence_Index.md` (`pha1-frontend-unit.log`) ghi nhận **`21/21 PASS`**.

---

## 4. E2E Test & Playwright Test

- **Framework:** `@playwright/test` (`1.64.1`), trình duyệt Chrome/Chromium thật, cấu hình tại `hirify-frontend/playwright.config.js` (`workers: 1`, `retries: 0`, bắt buộc biến môi trường cô lập từ `scripts/e2e/run.sh`).
- **Vị trí file test trong repo:** `hirify-frontend/e2e/`:
  - `functional.spec.js`: **11** `test()` (`AUTH-01`, `AUTH-02`, `SEC-01`, `CV-00`, `ERR-01` pause Redis 3.5s, `COMP-01`, `FLOW-01` gồm **8 `test.step`** cho moderation/CV/apply/interview/notifications, `JOB-04`, `AI-01` fallback khi thiếu key & ML 503, `UI-01` duyệt tất cả page 3 role, `UI-02` abort mạng saved-jobs, `UI-03` luồng giao diện Recruiter -> Admin -> Candidate -> Recruiter).
  - `live-ai.spec.js`: **1** `test()` opt-in (`E2E_LIVE_AI=1`) gồm **4 `test.step`** (`LIVE-CHAT`, `LIVE-CV`, `LIVE-STREAM`, `LIVE-MATCH`) gọi Gemini thật và so sánh với backend control không key.
  - `helpers.js`: Helper tạo tài khoản test `.test`, đọc Redis OTP, SQL promotion cho Admin duy nhất, tạo PDF tổng hợp.
- **Số lượng & Kết quả có bằng chứng:**
  - `P27E_REPORT.md` & `P27E_RESULTS.json` (27/11/2026, nhánh `feature/p27e-e2e-verification`, commit base `026da89`): **`12/12 PASS`** (`61,7` giây) trên hạ tầng cô lập hoàn toàn; các mục OpenAI fallback, SMTP bên ngoài và checkpoint ML đã train được ghi nhận **`BLOCKED`**.
  - `ML_HYBRID_ADMIN_UI_REPORT.md` (28/11/2026, bước 9.6): Báo cáo chạy `15/15` kịch bản Playwright trên `jobportal_ml_test` + `:8001` + `:8082` + `:5174` (kèm kiểm tra responsive `320px..1440px`), nhưng **file script Playwright cho bước 9.6 và `verify-step97.mjs` không lưu trong repo**.
  - `05_Test_Evidence_Index.md` (Pha 5): Báo cáo `3/3 PASS` Playwright Chrome (`TC-PUB-09`, `TC-E2E-01`, Auto-fill CV) từ script ngoài repo tại `scratch/phase5_playwright_e2e.mjs`.

---

## 5. ML Python Test (`hirify-ml/`)

- **Framework:** `pytest`.
- **Vị trí:** `hirify-ml/tests/` (**2 tệp**, **9 `def test_`**):
  - `test_dataset.py` (1): Kiểm tra `read_records` đọc CSV 3 split và từ chối trùng văn bản chính xác (dữ liệu giả 3 dòng).
  - `test_service.py` (8): Kiểm tra HTTP `503` khi thiếu model, `401` thiếu/sai API key, `422` văn bản quá ngắn, `MAX_TOKENS == 512`, `smart_slice_text`, và mock `classify_text` trả `SUSPICIOUS`.
- **Kết quả có bằng chứng:** `9/9 PASS` trong `.venv` (`pha4-ml-pytest-venv.log` theo `05_Test_Evidence_Index.md`, `0.42s`; `P27E_REPORT.md`). Trên Python global từng gặp lỗi xung đột `httpx`/`starlette` (`DEF-03`).

---

## 6. Các Script Test và Cấu hình CI

| Tệp script / workflow | Đường dẫn | Mục đích |
|---|---|---|
| Runner E2E cô lập | `scripts/e2e/run.sh`, `live_backend.py`, `smtp_sink.py`, `README.md` | Khởi tạo PostgreSQL cluster tạm (`55437`), Redis tạm (`56387`), SMTP sink (`18025`), `hirify-ml` (`18091`), 2 backend (`18087`/`18088`), Vite preview (`5178`) rồi chạy Playwright |
| Runner Hybrid Postgres | `hirify-backend/run-hybrid-postgres-test.sh`, `run-hybrid-postgres-test.ps1` | Khởi chạy backend ở `:8082` nối `jobportal_ml_test` với `ddl-auto=validate`, bật `ML_HYBRID_ENABLED=true`, gọi FastAPI `:8001` |
| Runner local dev | `hirify-backend/run-local.sh`, `run-local.ps1` | Chạy backend local theo `.env.local` hoặc profile `dev` |
| GitHub Actions CI | `.github/workflows/verify-frontend-backend.yml` | Chạy trên PR vào `main`: `npm ci` + `npm run test:unit` + `npm run build` (Node 22); `mvn -B test -Dspring.profiles.active=dev` (Java 17). **Chưa chạy `hirify-ml` pytest hay Playwright E2E** |

---

## 7. Các Báo cáo Test và File Log hiện có

### 7.1. Bên trong Repository
- **`hirify-backend/target/surefire-reports/`:** Chứa **59 tệp `TEST-*.xml`** và tệp `.txt` tương ứng (tổng `273` tests, `0` fail/error/skip, thời điểm `2026-12-01 23:40` – `2026-12-02 10:20`).
- **`docs/verification/` (7 tệp):**
  - `P27E_REPORT.md` & `P27E_RESULTS.json` (27/11/2026 — tổng hợp `170` Maven dev test + `14` frontend unit + `12/12` Playwright + `9` ML pytest).
  - `ML_HYBRID_INTEGRATION_REPORT.md` (28/11/2026 — bước 9.4B: 11 ca tích hợp HTTP + `193/204` Maven).
  - `ML_HYBRID_AUTOMATION_REPORT.md` (28/11/2026 — bước 9.5: `232/232` Maven).
  - `ML_HYBRID_ADMIN_UI_REPORT.md` (28/11/2026 — bước 9.6: `237/237` Maven, `18/18` frontend, `15/15` E2E).
  - `ML_HYBRID_COMPANY_VERIFICATION_REPORT.md` (28/11/2026 — bước 9.7: `248/248` Maven, `20/20` frontend).
  - `FULL_USER_JOURNEY_REGRESSION_REPORT.md` (28/11/2026 — bước 9.7.1: `249/249` Maven, `21/21` frontend).
- **`HIRIFY_TEST_REPORT_FINAL/` (6 tệp, commit `7a028f9` & `21912e1` ngày 02/12/2026):**
  - `01_Test_Case_Execution_Report.xlsx`, `02_Test_Execution_Report.docx`, `03_Test_Summary.pdf`, `04_Defect_and_Blocker_Log.xlsx`, `05_Test_Evidence_Index.md`, `06_Retest_and_Release_Checklist.md`.
  - Ghi chú tổng hợp `114` ca QA (bao gồm `TC01`–`TC10` từ kế hoạch PDF), `271` Surefire tests, và các mục mở `DEF-01`..`DEF-03`, `BLK-01`..`BLK-03`.

### 7.2. Bên ngoài Repository (tham chiếu từ `05_Test_Evidence_Index.md`)
- Toàn bộ file `.log`, `.json`, `.png` và test runner Python/Playwright (`phase2_h2_api_runner.py`, `phase3_redis_idor_runner.py`, `phase4_live_ai_runner.py`, `phase5_playwright_e2e.mjs`, `tc_pub_09_guest_redirect.png`, v.v.) trong `05_Test_Evidence_Index.md` trỏ tới thư mục scratch cục bộ nằm ngoài repository.
- **Khoảng trống đối chiếu:** Có sự chênh lệch con số giữa `target/surefire-reports` trên đĩa (`273` XML tests, 59 file, chạy lúc `10:20` ngày `02/12/2026`) với `05_Test_Evidence_Index.md` (`271` tests) và các báo cáo trước đó (`170`, `232`, `237`, `248`, `249`) do các đợt kiểm thử diễn ra qua nhiều nhánh/thời điểm và các lần chạy `-Dtest` riêng lẻ.

---

## 8. Phân biệt rạch ròi: Kiểm thử Phần mềm vs. Đánh giá Chất lượng Mô hình ML

| Tiêu chí | Kiểm thử phần mềm (đã có trong Hirify) | Đánh giá chất lượng mô hình ML (CHƯA có trong repo) |
|---|---|---|
| **Câu hỏi trả lời** | API, RBAC, outbox queue, transaction, UI, fallback timeout/503 có chạy đúng thiết kế kỹ thuật không? | Mô hình phân loại có dự đoán đúng tin hợp lệ / nghi vấn / lừa đảo trên dữ liệu thực tế tiếng Việt không? |
| **Dữ liệu đầu vào** | Dữ liệu tổng hợp (synthetic fixtures, mock JSON `hybrid-response.json`, hoặc vài mẫu thử nghiệm) | Tập `test` độc lập có nhãn chuẩn từ con người, phân bố rõ từng lớp, chống rò rỉ dữ liệu |
| **Chỉ số đo** | Pass/Fail test cases, HTTP status `200/400/401/403/503`, `0` console/page errors | Accuracy, Precision, Recall, F1 theo từng lớp & Macro-F1, PR-AUC, Confusion Matrix, phân tích lỗi |
| **Bằng chứng hiện tại của Hirify** | **Đã có phong phú** (`273` Surefire XML, `21` frontend unit, `12` Playwright P2.7E, báo cáo 9.4B–9.7.1, `HIRIFY_TEST_REPORT_FINAL`) | **Chưa có bằng chứng trong repository** (`0` file dataset gắn nhãn ML, `0` checkpoint, `0` `evaluation.json`, `SCOPE=EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`) |

> **Kết luận kiểm toán:** Khi viết Chương Kiểm thử & Đánh giá của đồ án, chỉ được phép trích dẫn các số liệu kiểm thử phần mềm theo đúng phạm vi từng lượt chạy (và khuyến nghị chạy lại 1 lượt thống nhất trên commit cuối), **tuyệt đối không** dùng tỷ lệ pass kiểm thử phần mềm (`100%`, `249/249`, `273/273`) làm bằng chứng độ chính xác của mô hình học máy hay thuật toán gợi ý.
