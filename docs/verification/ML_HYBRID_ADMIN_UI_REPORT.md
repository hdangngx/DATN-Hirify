# ML Hybrid Admin Dashboard Report — bước 9.6

Ngày thực hiện: 28/11/2026 (Asia/Ho_Chi_Minh).  
Worktree: `DATN-Hirify-ml-hybrid` · Branch: `feature/ml-hybrid-moderation` · Commit nền kế thừa: `1a14e84` (bước 9.4B & 9.5).

## 1. Tóm tắt kết quả

Đã hoàn thành triển khai giao diện quản trị kiểm duyệt Hybrid Risk Detection tại `/admin/jobs` cùng các API truy vấn danh sách, lọc/sắp xếp/phân trang phía server và thống kê toàn hệ thống trên Spring Boot, tích hợp trực tiếp với hạ tầng kiểm duyệt bước 9.4B và 9.5.

- **Backend tests:** `237/237` test đạt (`0` failure, `0` error, `0` skipped, `BUILD SUCCESS`), bao gồm `5` test mới cho query/controller bước 9.6, `15` test live tự động hóa 9.5, `11` test live 9.4B và toàn bộ regression H2/unit hiện có.
- **Frontend unit tests:** `18/18` test đạt (`node --test tests/*.test.js`), bao gồm các test mới cho helper trình bày/trạng thái Hybrid và `adminApi`.
- **Frontend production build:** `vite build` thành công (`484ms`, `0` lỗi).
- **End-to-end & trình duyệt thực tế:** `15/15` kịch bản E2E trên `jobportal_ml_test` + FastAPI thật (`127.0.0.1:8001`) + backend kiểm thử (`127.0.0.1:8082`) + Vite (`127.0.0.1:5174`) đạt; kiểm tra responsive trên `320px`, `390px`, `768px`, `1024px`, `1440px` không tràn ngang, điều hướng bàn phím/focus và `Esc` đóng drawer hoạt động đúng, `0` console error, `0` page error, `0` request N+1 `/hybrid` khi tải danh sách.
- **Ràng buộc an toàn:** không sửa worktree gốc `DATN-Hirify`, không thay đổi `jobportal_seed_test` (`120` jobs, không có bảng Hybrid), không chỉnh trọng số/ngưỡng XLM-R hay quy tắc R01–R06, không triển khai R07/R08, không push GitHub hoặc merge `main`.

## 2. Kiến trúc Frontend và Backend

```mermaid
flowchart LR
    UI["AdminJobs (/admin/jobs) + JobModerationDrawer"] -->|"GET /hybrid (list) · GET /hybrid/summary"| QRY["HybridModerationQueryService"]
    UI -->|"GET/POST /{jobId}/hybrid"| HYB["HybridModerationService + HybridModerationQueue"]
    UI -->|"PATCH /approve · /reject · DELETE"| ADM["AdminController"]
    QRY -->|"Batch queries (no N+1, no ML HTTP)"| PG[("PostgreSQL jobportal_ml_test")]
    HYB -->|"Outbox SKIP LOCKED + Lease"| PG
    HYB -->|"HTTP loopback"| ML["FastAPI v0.3.0 (127.0.0.1:8001)"]
```

### Backend
- Bổ sung [HybridModerationQueryService.java](hirify-backend/src/main/java/com/example/jobportal/service/HybridModerationQueryService.java) chỉ đọc (`@Transactional(readOnly = true)`), không bao giờ kích hoạt suy luận ML khi đọc danh sách hoặc thống kê.
- Tránh N+1 query bằng truy vấn theo lô:
  1. Tải `Job` kèm `Company` theo điều kiện `status` và `keyword` (`JobRepository.findForAdminModeration`).
  2. Tải theo lô các bản ghi `JobModerationAssessment` thuộc `policyVersion` hiện hành (`HybridModerationQueue.POLICY`).
  3. Khi chế độ tự động bật, tải theo lô `job_moderation_tasks` qua `HybridModerationQueue.statuses(jobIds)`.
  4. Chỉ nạp `skills` và thông tin liên hệ HR (`MAIN_HR` ưu tiên trong `company_recruiters` đã duyệt) cho đúng các bản ghi thuộc trang hiện tại.
- Tái sử dụng logic phân giải trạng thái dùng chung `HybridModerationService.resolveView(...)` theo đúng `SHA-256(title, description, requirements, benefits)` và `policyVersion`, bảo đảm kết quả của nội dung cũ không bao giờ hiển thị như kết quả hiện hành.
- Toàn bộ endpoint nằm dưới `/api/v1/admin/**` (chỉ `ROLE_ADMIN` được phép truy cập theo `SecurityConfig`).

### Frontend
- Nâng cấp trực tiếp trang [Jobs.jsx](hirify-frontend/src/pages/admin/Jobs.jsx) thay vì tạo màn hình quản lý trùng lặp, giữ nguyên các thao tác phê duyệt, từ chối (kèm lý do) và xóa tin.
- Tách drawer kiểm tra chi tiết thành [JobModerationDrawer.jsx](hirify-frontend/src/pages/admin/JobModerationDrawer.jsx) dùng phần tử `<dialog>` gốc (`showModal()`, hỗ trợ `Esc`, click backdrop, chứa cuộn `overscroll-behavior: contain`).
- Chuẩn hóa toàn bộ hàm xử lý hiển thị điểm 0–100, phân tách trạng thái hàng đợi và mức ưu tiên, chuẩn hóa múi giờ UTC cho `analyzedAt`, lọc chuỗi lỗi an toàn và kiểm tra đổi `contentHash` trong [hybridModeration.js](hirify-frontend/src/utils/hybridModeration.js).
- Polling giới hạn: chỉ chạy khi có tác vụ active (`PENDING`, `PROCESSING`, `RETRY_PENDING`), tạm dừng khi tab ẩn (`document.hidden`), hủy `AbortController` và dọn dẹp interval khi đóng drawer hoặc unmount, đồng thời dùng biến đếm thứ tự yêu cầu để response cũ không ghi đè response mới.

## 3. Thiết kế giao diện trước và sau

- **Trước bước 9.6:** Trang `/admin/jobs` dùng `collectPages` tải toàn bộ trang `/admin/jobs` rồi lọc phía client theo nhãn `SAFE / SUSPICIOUS / MALICIOUS` của scanner heuristic cũ; chưa có khu vực thống kê toàn hệ thống, chưa hiển thị trạng thái hàng đợi ML, điểm XLM-R, mức ưu tiên Hybrid, rule hits R01–R06 hay thao tác yêu cầu phân tích lại; modal chi tiết chỉ hiện mô tả, yêu cầu và `aiWarning` dạng text đơn.
- **Sau bước 9.6:**
  - **Khu vực tổng quan kiểm duyệt:** Hiển thị 7 chỉ số thực tế từ DB (`Chờ phê duyệt`, `Ưu tiên cao (HIGH)`, `Cần chú ý (ELEVATED)`, `Thông thường (STANDARD)`, `Chưa phân tích`, `Đang chờ / phân tích`, `Phân tích thất bại`) kèm số tin đã duyệt và từ chối/đóng. Mỗi thẻ đóng vai trò bộ lọc nhanh có `aria-pressed`.
  - **Thanh lọc và bảng dữ liệu:** Tìm kiếm từ khóa (debounce 250ms), tab trạng thái tin, lọc mức ưu tiên Hybrid, lọc trạng thái phân tích ML, sắp xếp server-side theo mức ưu tiên (`HIGH → ELEVATED → STANDARD`), thời gian đăng và thời điểm phân tích gần nhất; phân trang server-side 10 bản ghi/trang.
  - **Drawer kiểm duyệt phải (`JobModerationDrawer`):** Giữ thanh thao tác cố định (`Làm mới`, `Phân tích lại`, `Từ chối`, `Phê duyệt tin`) kèm ghi chú bắt buộc kiểm duyệt thủ công (`manualReviewRequired=true`, `automatedActionAllowed=false`), tách rõ 3 nhóm độc lập:
    1. *Tín hiệu học máy (XLM-R):* thang 0–100, ngưỡng tham chiếu tiếng Anh, giải thích đây là điểm tín hiệu chưa hiệu chỉnh và không phải xác suất lừa đảo, số token gốc/được phủ, số cửa sổ Sliding Window (`256` token/cửa sổ), phiên bản model & chính sách.
    2. *Dấu hiệu rủi ro tuyển dụng (Rule-based R01–R06):* mã quy tắc, nhãn, mức độ, số lần phát hiện, hướng dẫn xác minh cho Admin; ghi rõ R07–R08 chưa triển khai và rule hits độc lập với dự đoán XLM-R.
    3. *Cảnh báo bảo mật kỹ thuật (Heuristic Scanner):* hiển thị tách biệt cho XSS/SQLi/Prompt Injection.
  - **Ảnh chụp kiểm chứng đã lưu ngoài repo:** `step96-jobs-1440.png`, `step96-drawer-1440.png`, `step96-jobs-390.png`, `step96-jobs-320.png` trong thư mục artifact phiên làm việc. Trong quá trình kiểm tra ảnh chụp ban đầu đã phát hiện và khắc phục 3 lỗi CSS (ép chiều rộng 2 cột đầu bảng ở 1440px, căn lệch thanh tìm kiếm và cắt dọc card trong `.hybrid-drawer-body` do `display: grid` + `overflow: hidden`).

## 4. API mới và API giữ nguyên

| Phương thức & Đường dẫn | Vai trò | Quyền |
|---|---|---|
| `GET /api/v1/admin/moderation/jobs/hybrid` | Danh sách phân trang (`status`, `priority`, `analysisState`, `keyword`, `sortBy`, `sortDir`, `page`, `size`) kèm tóm tắt Hybrid, thông tin liên hệ HR và scanner | `ROLE_ADMIN` |
| `GET /api/v1/admin/moderation/jobs/hybrid/summary` | Thống kê toàn bộ hàng đợi `PENDING_APPROVAL` theo 7 chỉ số bước 9.6 và trạng thái feature flag | `ROLE_ADMIN` |
| `GET /api/v1/admin/moderation/jobs/hybrid/{jobId}` | Lấy thông tin chi tiết một tin (nội dung, công ty, liên hệ, kỹ năng, scanner, tóm tắt Hybrid) | `ROLE_ADMIN` |
| `GET /api/v1/admin/moderation/jobs/{jobId}/hybrid` | Giữ nguyên hợp đồng bước 9.4B/9.5: trả `HybridModerationService.View` đầy đủ (`assessment`, `automation`) | `ROLE_ADMIN` |
| `POST /api/v1/admin/moderation/jobs/{jobId}/hybrid` | Giữ nguyên hợp đồng bước 9.4B/9.5: enqueue hoặc phân tích lại cho tin `PENDING_APPROVAL` | `ROLE_ADMIN` |

## 5. Migration

- Không thêm file SQL migration mới trong bước 9.6.
- Hệ thống tái sử dụng 2 migration cộng thêm của bước 9.4B và 9.5 đã áp dụng trên `jobportal_ml_test`:
  - `hirify-backend/db/migrations/20261128_add_job_moderation_assessments.sql`
  - `hirify-backend/db/migrations/20261128_add_hybrid_moderation_tasks.sql`

## 6. Danh sách file thay đổi

### Backend
- `hirify-backend/src/main/java/com/example/jobportal/controller/AdminHybridModerationController.java`
- `hirify-backend/src/main/java/com/example/jobportal/service/HybridModerationQueryService.java` (mới)
- `hirify-backend/src/main/java/com/example/jobportal/service/HybridModerationService.java`
- `hirify-backend/src/main/java/com/example/jobportal/service/HybridModerationQueue.java`
- `hirify-backend/src/main/java/com/example/jobportal/repository/JobRepository.java`
- `hirify-backend/src/main/java/com/example/jobportal/repository/JobModerationAssessmentRepository.java`
- `hirify-backend/src/main/java/com/example/jobportal/repository/CompanyRecruiterRepository.java`
- `hirify-backend/run-hybrid-postgres-test.sh` (hỗ trợ ghi đè `ML_HYBRID_ENABLED:-true`)
- `hirify-backend/src/test/java/com/example/jobportal/service/HybridModerationQueryServiceTest.java` (mới)
- `hirify-backend/src/test/java/com/example/jobportal/controller/AdminHybridModerationControllerTest.java` (mới)

### Frontend
- `hirify-frontend/src/pages/admin/Jobs.jsx`
- `hirify-frontend/src/pages/admin/JobModerationDrawer.jsx` (mới)
- `hirify-frontend/src/pages/admin/admin-p26c.css`
- `hirify-frontend/src/components/DashboardDialog.jsx`
- `hirify-frontend/src/layouts/dashboard.css`
- `hirify-frontend/src/services/adminApi.js`
- `hirify-frontend/src/services/api.js`
- `hirify-frontend/src/utils/hybridModeration.js` (mới)
- `hirify-frontend/tests/hybridModeration.test.js` (mới)
- `hirify-frontend/tests/adminHybridService.test.js` (mới)

### Tài liệu
- `docs/verification/ML_HYBRID_ADMIN_UI_REPORT.md` (mới)

## 7. Kết quả kiểm thử Backend

Lệnh thực thi:

```bash
HIRIFY_LIVE_AUTOMATION_TEST=true HIRIFY_LIVE_HYBRID_TEST=true \
HIRIFY_TEST_DB_USER=hdangngx JAVA_HOME=/opt/homebrew/opt/openjdk@17 \
mvn -f hirify-backend/pom.xml test
```

- Kết quả: **`237` tests run, `0` failures, `0` errors, `0` skipped — `BUILD SUCCESS` (`53.844 s`)**.
- Bao gồm `HybridModerationQueryServiceTest` (3 test: thống kê phân hoạch không cắt trang, lọc/sắp xếp/phân trang + loại trừ hash cũ + chọn `MAIN_HR`, và chế độ feature flag tắt) và `AdminHybridModerationControllerTest` (2 test: phân quyền 401/403/200 trên H2 và bỏ qua bản ghi `legacy` / hash cũ), cùng toàn bộ 11 test 9.4B và 15 test 9.5 trên PostgreSQL thật.

## 8. Kết quả kiểm thử Frontend

```bash
npm --prefix hirify-frontend run test:unit
# 18/18 tests passed (0 failed, 130.5 ms)

npm --prefix hirify-frontend run build
# vite build succeeded (2374 modules transformed, 484 ms)
```

## 9. Kết quả End-to-End trên PostgreSQL `jobportal_ml_test`

Chạy qua Playwright Chrome thật trên stack live (`127.0.0.1:5174` → `127.0.0.1:8082` → PostgreSQL `jobportal_ml_test` + FastAPI `127.0.0.1:8001`):

| Ca | Mô tả | Kết quả |
|---|---|---|
| 1–4 | Recruiter tạo tin → xuất hiện hàng chờ Admin → polling cập nhật trạng thái tự động → hoàn tất hiển thị trong UI | PASS (`jobId=268`) |
| 5 | Tin thu phí/đặt cọc hiển thị R01, R02 và mức `HIGH`; giữ nguyên mẫu gián tiếp *"Chuyển khoản đặt cọc 2 triệu đồng trước khi nhận việc."* không sửa quy tắc R02 | PASS (`jobId=269`) |
| 6 | Tin dài (>256 token) hiển thị số cửa sổ Sliding Window (`256 token/cửa sổ`) và `Bao phủ 100% nội dung` | PASS |
| 7 | Admin nhấn `Phân tích lại` trong drawer, nút khóa trong lúc gửi/đang chạy và cập nhật kết quả mới | PASS |
| 8 | Recruiter sửa tin → hash thay đổi, kết quả hash cũ không còn hiển thị như kết quả hiện tại | PASS |
| 9 | FastAPI offline (chạy backend test trỏ tới cổng không mở `65439`, giữ nguyên FastAPI `:8001`) → hiển thị `Phân tích thất bại`, không có điểm 0 giả, nút phê duyệt vẫn khả dụng | PASS (`jobId=272`) |
| 10 | Admin nhấn `Phê duyệt tin` trong drawer → `PUBLISHED` trong DB | PASS (`jobId=268`) |
| 11 | Admin nhấn `Từ chối` kèm lý do → `REJECTED` trong DB | PASS (`jobId=269`) |
| 12 | Recruiter và Candidate bị chặn `403` ở API và chuyển hướng khỏi `/admin/jobs` trên UI; ẩn danh `401` | PASS |
| 13 | Bộ lọc mức ưu tiên, trạng thái phân tích, tìm kiếm từ khóa, sắp xếp và phân trang trang 1 → trang 2 | PASS |
| 14 | Đối chiếu `/hybrid/summary` với truy vấn `psql` trực tiếp trên `jobportal_ml_test` (`pending=126`, `high=21`, `elevated=6`, `standard=40`, `notAnalyzed=37`, `inProgress=0`, `failed=22`) | PASS |
| 15 | Khởi động với `ML_HYBRID_ENABLED=false` và `ML_HYBRID_AUTOMATIC_ENABLED=false` → hiển thị banner thông báo tắt, tin mới hiển thị `Hybrid ML đang tắt`, khóa nút phân tích, phê duyệt thủ công vẫn hoạt động bình thường | PASS |

## 10. Kết quả kiểm thử Responsive & Trình duyệt

- **Viewports đã kiểm tra:** `320px`, `390px`, `768px`, `1024px`, `1440px` (`document.documentElement.scrollWidth <= clientWidth`, không tràn ngang; drawer tại `320px` không tràn ngang).
- **Bàn phím & Focus:** kiểm tra focus vào nút sắp xếp với `:focus-visible`, kích hoạt bằng `Enter`, và đóng `<dialog>` drawer bằng phím `Esc`.
- **Reduced motion:** xác nhận với `prefers-reduced-motion: reduce`.
- **Lỗi API / Timeout UI:** giả lập phản hồi `503` cho `GET /hybrid` trong phiên kiểm tra riêng — hiển thị thông báo lỗi sạch sẽ trong drawer, không crash và không sinh điểm giả.
- **Console & Network:** `0` lỗi JavaScript console ngoài lượt giả lập 503 có chủ đích, `0` uncaught `pageerror`, `0` request N+1 `/jobs/{id}/hybrid` khi tải danh sách.

## 11. Hạn chế còn tồn tại

- **Redis:** `redis-server` chưa được cài/chạy trên máy local nên các chức năng phụ thuộc Redis (OTP đăng ký, reset mật khẩu, rate limiter chatbot) chưa được kiểm thử live trong bước này.
- **Quy tắc R02 & đánh giá tiếng Việt:** giữ nguyên bộ quy tắc R01–R06 theo ràng buộc (mẫu gián tiếp *"Chuyển khoản đặt cọc..."* vẫn không kích hoạt R02); chưa có đánh giá độ chính xác độc lập trên tập kiểm thử tiếng Việt có nhãn.
- **Xác minh doanh nghiệp:** quy tắc R07/R08 chưa được triển khai.
- **Database nguồn:** giữ nguyên `jobportal_seed_test` (`120` jobs, chưa áp dụng migration Hybrid); mọi kiểm thử bước 9.4B, 9.5 và 9.6 chỉ chạy trên `jobportal_ml_test`.

## 12. Hướng dẫn khởi động toàn hệ thống trên Mac (môi trường kiểm thử)

1. **PostgreSQL & FastAPI ML:**
   - Đảm bảo PostgreSQL đang chạy trên `localhost:5432` với database `jobportal_ml_test` đã chạy đủ 2 migration 9.4B và 9.5.
   - Đảm bảo FastAPI v0.3.0 đang lắng nghe tại `http://127.0.0.1:8001`.
2. **Backend kiểm thử (cổng 8082):**
   ```bash
   cd hirify-backend
   POSTGRES_USER=hdangngx JAVA_HOME=/opt/homebrew/opt/openjdk@17 bash run-hybrid-postgres-test.sh
   ```
3. **Frontend (cổng 5174, trỏ về backend kiểm thử 8082):**
   ```bash
   cd hirify-frontend
   npm ci
   VITE_API_BASE_URL=http://127.0.0.1:8082/api/v1 npx vite --host 127.0.0.1 --port 5174
   ```
4. Truy cập `http://127.0.0.1:5174/admin/jobs` và đăng nhập bằng tài khoản có `ROLE_ADMIN`.

## 13. Đề xuất bước tiếp theo

- Chuẩn bị tập dữ liệu tiếng Việt được gắn nhãn độc lập để hiệu chuẩn điểm XLM-R, rà soát ngưỡng và bổ sung mẫu phủ định/gián tiếp cho R01–R06.
- Thiết kế và triển khai quy tắc xác minh doanh nghiệp R07/R08 cùng luồng lưu trữ lịch sử quyết định kiểm duyệt (audit decision log).
- Khởi động Redis và đánh giá đầy đủ các luồng OTP/rate-limit trước khi tích hợp lên môi trường staging hoặc merge vào `main`.
