# STEP 9.7 – COMPANY CONSISTENCY (R07) & IMPERSONATION RISK (R08) VERIFICATION REPORT

**Ngày thực hiện:** 2026-11-28  
**Worktree:** `/Users/hdangngx/Desktop/ACA/ĐỒ ÁN TỐT NGHIỆP/DATN-Hirify-ml-hybrid`  
**Branch:** `feature/ml-hybrid-moderation`  
**Cơ sở dữ liệu kiểm thử:** PostgreSQL `jobportal_ml_test` (không thay đổi schema DDL; giữ nguyên `jobportal_seed_test` và cơ sở dữ liệu chính)

---

## 1. Phạm vi & Kiến trúc triển khai

Lớp xác minh doanh nghiệp **R07 – Company Consistency** và **R08 – Impersonation Risk** được triển khai độc lập tại Spring Boot nơi lưu trữ dữ liệu `Company`, `CompanyRecruiter`, `User` và `Job`, giữ nguyên 100%:

- Mô hình XLM-R, Sliding Window và ngưỡng tham chiếu ML.
- FastAPI service `v0.3.0` (`http://127.0.0.1:8001`) và hợp đồng phản hồi `ruleHits` cho `R01–R06`.
- Cơ chế phân quyền/sở hữu và quy trình phê duyệt thủ công của Admin (`automatedDecisionAllowed = false`, không tự động `APPROVE`/`REJECT` tin hay gán nhãn `SAFE`/`SCAM`).

### Thành phần Backend mới & cập nhật

1. `CompanyRecruiterRepository.findWithRecruiterByCompanyIds(...)`: truy vấn batch toàn bộ quan hệ `CompanyRecruiter` (`APPROVED`, `PENDING`, `REJECTED`) kèm `JOIN FETCH cr.recruiter` để kiểm tra tính hợp lệ của quyền đại diện HR mà không gây N+1 query.
2. `CompanyReferenceSource` (`ConfiguredCompanyReferenceSource` gắn với prefix `app.ai.company-verification`): mặc định trả về danh sách tham chiếu rỗng và `referenceSource = "NONE"`. Không hardcode danh sách thương hiệu nổi tiếng và không gọi crawler ra website bên ngoài.
3. `CompanyVerificationService`:
   - Chuẩn hóa tên miền (`IDN.toASCII` / `IDN.toUnicode`, bỏ `http(s)://`, `www.`, port/path, xử lý public suffix đa cấp `.com.vn`, `.co.uk`, kiểm tra subdomain hợp lệ).
   - Nhận diện webmail cá nhân miễn phí (`gmail.com`, `outlook.com`, `yahoo.com`, `icloud.com`, ...) để không đánh dấu sai người dùng dùng email cá nhân là giả mạo.
   - Đánh giá **R07** (`company-consistency-0.1.0`): kiểm tra quan hệ `CompanyRecruiter`, trạng thái `user.isActive`, trạng thái nội bộ `Company.status`, đối chiếu tên miền website doanh nghiệp với tên miền email công vụ của HR và thông tin tham chiếu nếu có.
   - Đánh giá **R08** (`impersonation-risk-0.1.0`): chỉ đánh giá khi có nguồn tham chiếu tin cậy trong `CompanyReferenceSource`; phát hiện lookalike bằng ký tự đồng dạng homoglyph/IDN, khoảng cách chính tả Levenshtein, hậu tố/tiền tố tuyển dụng (`-careers`, `-jobs`, `-tuyendung`, ...), hoặc mâu thuẫn tên miền chính thức; không dùng riêng độ tương đồng tên công ty để kết luận giả mạo. Trả về `NOT_EVALUATED` khi thiếu nguồn tham chiếu và `INSUFFICIENT_DATA` khi thiếu dữ liệu tên miền.
   - Tính `contextFingerprint` (SHA-256 trên thông tin job, company, danh sách thành viên `CompanyRecruiter` + trạng thái tài khoản + email, và nguồn tham chiếu) kèm cache TTL có giới hạn để phát hiện thay đổi (`staleInvalidated = true`) và làm mới kết quả R07/R08 mà không chạy lại XLM-R.
4. `AdminHybridModerationController`:
   - `GET /api/v1/admin/moderation/jobs/{jobId}/company-verification`
   - `POST /api/v1/admin/moderation/jobs/{jobId}/company-verification/refresh`
   - Bảo vệ chặt bởi `ROLE_ADMIN` (`401` khi chưa đăng nhập, `403` với `ROLE_RECRUITER`/`ROLE_CANDIDATE`).

### Thành phần Frontend mới & cập nhật

1. `hirify-frontend/src/utils/companyVerification.js`: ánh xạ 4 trạng thái chuẩn (`NO_CONFLICT_FOUND`, `NEEDS_REVIEW`, `INSUFFICIENT_DATA`, `NOT_EVALUATED`), nhãn trạng thái đại diện HR, mức độ finding và nguồn tham chiếu.
2. `hirify-frontend/src/pages/admin/CompanyVerificationSection.jsx` & `JobModerationDrawer.jsx`: hiển thị rõ 4 nhóm thông tin tách biệt trong drawer kiểm duyệt:
   - **Nhóm 1:** Tín hiệu ML (XLM-R).
   - **Nhóm 2:** Dấu hiệu rủi ro tuyển dụng (`R01–R06`).
   - **Nhóm 3:** Xác minh doanh nghiệp (`R07 / R08`) kèm nút `Kiểm tra lại` độc lập và danh sách thành viên `CompanyRecruiter`.
   - **Nhóm 4:** Cảnh báo bảo mật kỹ thuật (Heuristic Scanner).
3. `hirify-frontend/src/utils/hybridModeration.js`: điều chỉnh nhãn trạng thái nội bộ `Company.status = APPROVED` thành `Hồ sơ DN đã duyệt nội bộ` để không gây hiểu nhầm rằng toàn bộ thông tin tự khai đã được xác minh từ bên ngoài.

---

## 2. Kết quả kiểm thử

### Backend (Maven + Spring Boot H2 + PostgreSQL `jobportal_ml_test` + FastAPI `:8001`)

Lệnh chạy:

```sh
HIRIFY_LIVE_AUTOMATION_TEST=true HIRIFY_LIVE_HYBRID_TEST=true HIRIFY_TEST_DB_USER=hdangngx JAVA_HOME=/opt/homebrew/opt/openjdk@17 mvn -f hirify-backend/pom.xml test
```

- **Tổng kết:** `248/248` test pass (`Failures: 0`, `Errors: 0`, `Skipped: 0`), bao gồm:
  - `CompanyVerificationServiceTest` (`9/9`): thông tin nhất quán (`NO_CONFLICT_FOUND`), HR không hợp lệ (`NEEDS_REVIEW`), mâu thuẫn domain tham chiếu, domain lookalike/homoglyph IDN, HR dùng Gmail/Outlook cá nhân không bị gắn cờ lừa đảo, thiếu website (`INSUFFICIENT_DATA`), không có nguồn tham chiếu (`NOT_EVALUATED`), tên công ty tương tự nhưng domain hợp lệ khác nhau không bị báo mạo danh, chuẩn hóa subdomain/IDN Punycode `.com.vn`, cập nhật doanh nghiệp hoặc thu hồi quyền HR làm vô hiệu fingerprint (`staleInvalidated = true`) mà không đụng XLM-R.
  - `AdminCompanyVerificationControllerTest` (`2/2`): RBAC (`401`/`403`/`200`/`404`), giữ nguyên `mlScore`, `reviewPriority` và trạng thái `PENDING_APPROVAL` của tin tuyển dụng.
  - `HybridModerationPostgresIntegrationTest` (`11/11`) và toàn bộ 226 test nền tảng trước đó.

### Frontend (`node --test` + `vite build`)

- `npm --prefix hirify-frontend run test:unit`: **20/20** test pass (`companyVerification.test.js`, `adminHybridService.test.js`, `hybridModeration.test.js` cùng toàn bộ unit test hiện có).
- `npm --prefix hirify-frontend run build`: build production thành công trong `499ms`.

### Live E2E trên trình duyệt (`jobportal_ml_test` + Spring Boot `:8082` + FastAPI `:8001` + Vite `:5174`)

Thực thi kịch bản Playwright (`verify-step97.mjs`) với Chrome `1440x900` (desktop) và `390x844` (mobile):

- **RBAC:** `401` (ẩn danh), `403` (Recruiter / Candidate).
- **Dữ liệu thực thiếu website (`jobId = 119`):** `R07 = INSUFFICIENT_DATA`, `R08 = NOT_EVALUATED`, `referenceSource = NONE`, `externallyVerified = false`.
- **Doanh nghiệp & HR nhất quán (`jobId = 319`):** `R07 = NO_CONFLICT_FOUND`, `R08 = NOT_EVALUATED`.
- **Doanh nghiệp thiếu website + HR Gmail (`jobId = 320`):** `R07 = INSUFFICIENT_DATA`, không bao giờ gán cờ `NEEDS_REVIEW`/lừa đảo.
- **Cập nhật hồ sơ doanh nghiệp & thu hồi quyền HR:** thay đổi website kích hoạt `staleInvalidated = true` -> `R07 = NEEDS_REVIEW` (`EMAIL_WEBSITE_DOMAIN_MISMATCH`), trong khi `mlScore`, `reviewPriority` và `status = PENDING_APPROVAL` không đổi; nút `Kiểm tra lại` trên UI cập nhật ngay `NO_APPROVED_ACTIVE_RECRUITER` khi HR chuyển sang `REJECTED`.
- **Kiểm tra live R08 với nguồn tham chiếu cấu hình (`LIVE_TEST_REGISTRY`):** domain `novatech-careers.vn` so với `novatech.vn` trả về `R08 = NEEDS_REVIEW` (`DOMAIN_LOOKALIKE_DETECTED`).
- **Console / Page Errors:** `0` lỗi ứng dụng trên trình duyệt.

---

## 3. Giới hạn hiện tại

- Cơ sở dữ liệu PostgreSQL hiện tại chưa lưu mã số thuế doanh nghiệp hay hồ sơ xác thực độc lập từ bên thứ ba nên ở cấu hình mặc định, `referenceSource = NONE` và `R08` trả về `NOT_EVALUATED` đúng theo thiết kế trung thực.
- `R07`/`R08` mang tính hỗ trợ rà soát cho quản trị viên, không thay thế quyết định kiểm duyệt thủ công và không tự động đánh dấu an toàn hay lừa đảo.
