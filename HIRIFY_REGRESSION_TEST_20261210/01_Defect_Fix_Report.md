# 01. Báo cáo Khắc phục Lỗi (Defect Fix Report)

- **Ngày thực hiện:** 2026-12-10
- **Nhánh thực hiện:** `fix/system-testing-defects` (tách từ `test/full-system-testing-20261210`)
- **Phạm vi:** Khắc phục **7/8 lỗi** đã ghi nhận trong [04_Defect_Report.md](../HIRIFY_FULL_SYSTEM_TEST_20261210/04_Defect_Report.md) (`DEF-FST-001` đến `DEF-FST-007`), đồng bộ script E2E Docker (`AUTO-05`) và xử lý **2 lỗi phát sinh** được phát hiện ngay trong quá trình chạy hồi quy. Riêng `DEF-FST-008` được giữ nguyên theo phạm vi chấp nhận.

---

## 1. Tổng hợp Danh sách Lỗi đã Khắc phục

| Mã lỗi | Mức độ | Trạng thái | Commit | Bằng chứng xác minh |
| --- | --- | --- | --- | --- |
| `DEF-FST-001` | **High** | **Đã khắc phục** | `934454e` | [seed_regression.txt](evidence/docker/seed_regression.txt) |
| `DEF-FST-006` | **High** | **Đã khắc phục** | `87158f7` | [reg_perf_resilience_results.json](evidence/performance/reg_perf_resilience_results.json) |
| `DEF-FST-002` | **Medium** | **Đã khắc phục** | `232ddaa` | [reg_api_security_results.json](evidence/api_security/reg_api_security_results.json) |
| `DEF-FST-003` | **Medium** | **Đã khắc phục** | `2f961cd`, `3f3ba5a` | [reg_api_security_results.json](evidence/api_security/reg_api_security_results.json), [reg_browser_e2e_results.json](evidence/browser/reg_browser_e2e_results.json) |
| `DEF-FST-004` | **Low** | **Đã khắc phục** | `88b4c72`, `3f3ba5a` | [companies_paginated_after.png](evidence/browser/companies_paginated_after.png), [reg_ai_ml_results.json](evidence/api_security/reg_ai_ml_results.json) |
| `DEF-FST-005` | **Low** | **Đã khắc phục** | `a81af7f` | [recommendations_a11y_after.png](evidence/browser/recommendations_a11y_after.png), [reg_browser_e2e_results.json](evidence/browser/reg_browser_e2e_results.json) |
| `DEF-FST-007` | **Low** | **Đã khắc phục** | `87fcf83` | [admin_drawer_risky_after.png](evidence/browser/admin_drawer_risky_after.png), [reg_api_security_results.json](evidence/api_security/reg_api_security_results.json) |
| `DEF-FST-008` | **Low** | **Chấp nhận chưa xử lý** | — | [frontend_test_build.txt](evidence/automated/frontend_test_build.txt) |

---

## 2. Chi tiết Nguyên nhân Gốc và Phương pháp Khắc phục

### 2.1. `DEF-FST-001` — Script seed PostgreSQL lỗi trên DB mới khởi tạo (`High`) — `934454e`
- **Nguyên nhân gốc:** `dataset/sql/seed_hirify_dataset_postgres.sql` chèn cứng `roles(id, name)` với `1=ROLE_ADMIN` ngược thứ tự khởi tạo của `DataInitializer`, bỏ sót cột bắt buộc `created_at`/`updated_at` trên các bảng kế thừa `BaseEntity`, gán cứng `id=1` cho `admin@hirify.vn` gây đụng độ với tài khoản Admin bootstrap khi khởi chạy Docker mới, và dùng `ON CONFLICT` chưa khớp khóa trên `applications`/`interviews`/`notifications`.
- **Phương pháp khắc phục:**
  - Upsert `roles` qua `ON CONFLICT (name)` và truy vấn động `SELECT id FROM roles WHERE name=...` khi nạp `users`.
  - Xử lý an toàn trường hợp `users.id = 1` đã tồn tại từ tài khoản Admin bootstrap.
  - Bổ sung `created_at`, `updated_at` (`CURRENT_TIMESTAMP`) cho tất cả bảng `BaseEntity` (`companies`, `users`, `company_recruiters`, `candidate_profiles`, `jobs`, `resumes`, `applications`).
  - Tra cứu động `application_id` cho `interviews` và `user_id` Admin cho `notifications`, chuẩn hóa `ON CONFLICT DO UPDATE` để script chạy lặp lại (idempotent) không sinh dữ liệu trùng.
- **Tệp đã sửa:** [seed_hirify_dataset_postgres.sql](../dataset/sql/seed_hirify_dataset_postgres.sql).
- **Xác minh:** Chạy 2 lần liên tiếp trên PostgreSQL mới từ Docker Compose đều không phát sinh lỗi (`roles=3, skills=70, companies=20, users=42, jobs=53, apps=7, ints=3, notifs=15`), và chạy sạch trên bản sao DB có sẵn dữ liệu (`3|70|21|44|78|7`).

### 2.2. `DEF-FST-006` — Race condition khi gửi đồng thời nhiều yêu cầu ứng tuyển (`High`) — `87158f7`
- **Nguyên nhân gốc:** Kiểm tra trùng lặp chỉ thực hiện ở tầng ứng dụng (`existsByJobIdAndCandidateInfoId`) trong transaction không khóa; bảng `applications` thiếu ràng buộc duy nhất ở mức PostgreSQL cho cặp `(job_id, candidate_id)`.
- **Phương pháp khắc phục:**
  - Bổ sung `@UniqueConstraint(name = "uk_applications_job_candidate", columnNames = {"job_id", "candidate_id"})` trên entity `Application`.
  - Bổ sung `ensureUniqueApplicationJobCandidateIndex()` trong `DatabaseSchemaInitializer` để tạo index duy nhất `ux_applications_job_candidate` an toàn trên DB đã có sẵn (không tự ý xóa dữ liệu nếu có bản ghi trùng trước đó, chỉ ghi cảnh báo).
  - Trong `ApplicationServiceImpl`, lưu bằng `saveAndFlush(application)` và bắt `DataIntegrityViolationException` chuyển thành `BadRequestException("Bạn đã nộp CV cho vị trí tuyển dụng này rồi!")` trước khi gửi thông báo/email; xử lý tương ứng tại `GlobalExceptionHandler`.
- **Tệp đã sửa:** `Application.java`, `DatabaseSchemaInitializer.java`, `ApplicationServiceImpl.java`, `GlobalExceptionHandler.java`, `ApplicationServiceImplTest.java`.
- **Xác minh:** Unit test mới đạt (`9/9`); bắn đồng thời **5, 10 và 20 luồng** trên Docker stack `hirify-reg` cho kết quả chính xác **1** HTTP `200`, phần còn lại HTTP `400`, PostgreSQL chỉ lưu đúng **1 bản ghi** cho mỗi cặp `(job_id, candidate_id)`.

### 2.3. `DEF-FST-002` — Thống kê trang chủ đếm cả doanh nghiệp chưa được duyệt (`Medium`) — `232ddaa`
- **Nguyên nhân gốc:** `PublicHomeServiceImpl.getHomeStats()` gọi `companyRepository.count()` thay vì lọc các doanh nghiệp đã được duyệt công khai.
- **Phương pháp khắc phục:** Thêm `countByStatusIgnoreCase(@Param("status") String status)` vào `CompanyRepository` và chuyển `getHomeStats()` sang `countByStatusIgnoreCase("APPROVED")`.
- **Tệp đã sửa:** `CompanyRepository.java`, `PublicHomeServiceImpl.java`, `PublicHomeServiceImplTest.java`.
- **Xác minh:** Unit test `2/2` PASS; API `GET /api/v1/home/stats` trên `hirify-reg` trả `companies=25` khớp tuyệt đối `25` doanh nghiệp `APPROVED` (trong khi tổng DB có `29` doanh nghiệp tính cả `PENDING`/`REJECTED`).

### 2.4. `DEF-FST-003` — Phân quyền xóa doanh nghiệp vs rời khỏi doanh nghiệp (`Medium`) — `2f961cd`, `3f3ba5a`
- **Nguyên nhân gốc:** Endpoint `DELETE /api/v1/recruiter/companies/{companyId}` cho phép `HR` thường tự gỡ thành viên của chính mình nhưng lại trả thông báo `"Xóa công ty thành công"`.
- **Phương pháp khắc phục:**
  - Chặn `HR` thường (và người ngoài công ty) gọi `DELETE /api/v1/recruiter/companies/{companyId}` với HTTP `403` (`UnauthorizedException`). Chỉ `MAIN_HR` đã được duyệt mới được xóa doanh nghiệp.
  - Bổ sung endpoint riêng `DELETE /api/v1/recruiter/companies/{companyId}/leave` dành cho `HR` thường rời doanh nghiệp (`200`), đồng thời trả `400` nếu `MAIN_HR` tự rời thay vì xóa/chuyển quyền.
  - Tách biệt nút **Xóa công ty** (`MAIN_HR`) và **Rời khỏi công ty** (`HR`) trên giao diện `Company.jsx`.
- **Tệp đã sửa:** `RecruiterCompanyController.java`, `RecruiterCompanyService.java`, `RecruiterCompanyServiceImpl.java`, `CompanyRecruiterRepository.java`, `RecruiterCompanyServiceImplTest.java`, `companyService.js`, `Company.jsx`.
- **Xác minh:** Unit test `9/9` PASS; API `REG-05` (`hr_del=403, main_leave=400, out=(403,403), hr_leave=200, main_del=200`) và Chrome E2E `E2E-03` đều PASS.

### 2.5. `DEF-FST-004` — Bổ sung phân trang phía máy chủ cho danh sách doanh nghiệp công khai (`Low`) — `88b4c72`, `3f3ba5a`
- **Nguyên nhân gốc:** `GET /api/v1/companies` trước đây trả toàn bộ `List<CompanyPublicResponse>` không hỗ trợ phân trang `page`/`size`.
- **Phương pháp khắc phục:** Bổ sung `findApprovedByNameContainingIgnoreCase` với `Pageable` mặc định `page=0, size=12` (sắp xếp `name ASC`) trên `PublicCompanyController`/`PublicCompanyServiceImpl`, đồng bộ `publicService.js`, `companyService.js`, `publicCompanyService.js`, `Companies.jsx` và `Home.jsx`.
- **Tệp đã sửa:** `CompanyRepository.java`, `PublicCompanyService.java`, `PublicCompanyServiceImpl.java`, `PublicCompanyController.java`, `PublicCompanyServiceImplTest.java`, `PublicCompanyControllerTest.java`, `Companies.jsx`, `Home.jsx`, `companyService.js`, `publicCompanyService.js`, `publicService.js`.
- **Xác minh:** Unit test `4/4` PASS; `PUB-03` (`page=0` & `page=1` không giao nhau, `totalElements=25, totalPages=13`) và chuyển trang trên Chrome (`/companies`) hoạt động bình thường.

### 2.6. `DEF-FST-005` — Nhãn Accessibility cho trang Gợi ý việc làm (`/candidate/recommendations`) (`Low`) — `a81af7f`
- **Nguyên nhân gốc:** 3 điều khiển chọn/lọc tại `/candidate/recommendations` chưa có `<label htmlFor>` gắn với `id` điều khiển.
- **Phương pháp khắc phục:** Dùng `useId()` của React gắn `<label htmlFor={...} className="sr-only">` khớp `id` cho toàn bộ 4 trường tìm kiếm/lọc (`search` + 3 `<select>`), thêm `aria-hidden="true"` cho icon `<Search />`, giữ nguyên giao diện trực quan.
- **Tệp đã sửa:** `Recommendations.jsx`.
- **Xác minh:** Quét DOM trên 19 route × 6 viewport (114 lượt) đạt `unlabeledInputs = 0`, kiểm thử phím `Tab` chuyển focus đúng tới `<select aria/label="Lọc theo ngành nghề">`.

### 2.7. `DEF-FST-007` — Thuật ngữ hiển thị kiểm duyệt & HTTP 403 khi dùng CV người khác (`Low`) — `87fcf83`
- **Nguyên nhân gốc:**
  1. `JobModerationDrawer.jsx` hiển thị chuỗi tên phiên bản kỹ thuật nội bộ `"Mức phân loại gốc Hybrid V6"` (và một vài nhãn `"Hybrid"`/`"Hybrid ML"` trong ngăn chi tiết và helper).
  2. `ApplicationServiceImpl.applyJob()` kiểm tra hồ sơ ứng viên trước khi kiểm tra quyền sở hữu `resumeId`, khiến ứng viên chưa có hồ sơ dùng CV người khác nhận HTTP `400` thay vì `403`.
- **Phương pháp khắc phục:**
  - Chuyển nhãn hiển thị sang thuật ngữ nghiệp vụ tiếng Việt rõ ràng (`"Mức ưu tiên phân tích AI: Cao/Trung bình/Tiêu chuẩn"`, `"Phân tích bằng AI"`, `"Phân tích AI đang tắt"`, `"Trạng thái xử lý & hàng đợi phân tích AI"`), bổ sung unit test ngăn tái xuất hiện chuỗi phiên bản nội bộ.
  - Kiểm tra quyền sở hữu `resumeRepository.findById(request.getResumeId())` ngay cả khi ứng viên chưa có `CandidateInfo`, trả HTTP `403` (`UnauthorizedException("Bạn không có quyền sử dụng CV này!")`) không làm lộ thông tin người sở hữu CV.
- **Tệp đã sửa:** `JobModerationDrawer.jsx`, `hybridModeration.js`, `hybridModeration.test.js`, `ApplicationServiceImpl.java`, `ApplicationServiceImplTest.java`.
- **Xác minh:** Chrome E2E `E2E-04` xác nhận ngăn chi tiết sạch thuật ngữ nội bộ; API `CAND-05` xác nhận cả hai trường hợp (chưa có hồ sơ và đã có hồ sơ) nộp CV người khác đều trả HTTP `403`.

---

## 3. Lỗi Phát sinh Phát hiện & Khắc phục Ngay trong Quá trình Hồi quy (`3f3ba5a`) & Đồng bộ E2E (`fcf9e7b`, `ed90623`)

1. **`TransientObjectException` khi `MAIN_HR` xóa doanh nghiệp (`CompanyRecruiterRepository.deleteByCompanyId`):**
   - Trong lần chạy hồi quy đầu tiên cho `REG-05`, khi `MAIN_HR` gọi `DELETE /api/v1/recruiter/companies/{id}`, Hibernate ném lỗi 500 `object references an unsaved transient instance` do bulk query `deleteByCompanyId` chạy sau khi `membership` đã nằm trong persistence context. Đã bổ sung `@Modifying(flushAutomatically = true, clearAutomatically = true)` để đồng bộ bộ nhớ đệm EntityManager; kiểm thử lại `MAIN_HR` xóa công ty đạt `200`.
2. **Siêu dữ liệu phân trang lồng trong trường `page` (`Spring Data VIA_DTO`):**
   - Backend Spring Boot 3.5 cấu hình `VIA_DTO` bọc `totalElements`/`totalPages` bên trong `data.page.*` thay vì cấp gốc của `data`. Đã bổ sung đọc tương thích `data?.totalElements ?? data?.page?.totalElements` (tương tự `totalPages` và `number`) tại `Companies.jsx`.
3. **Đồng bộ bộ kiểm thử Playwright Docker (`AUTO-05` — `fcf9e7b`, `ed90623`):**
   - Cập nhật [scripts/e2e/run.sh](../scripts/e2e/run.sh) mặc định chế độ `docker` cô lập hoàn toàn, tự dò đường dẫn trọng số XLM-RoBERTa mà không nạp tệp bí mật `.env.local`, cập nhật [helpers.js](../hirify-frontend/e2e/helpers.js) và [functional.spec.js](../hirify-frontend/e2e/functional.spec.js) khớp quy định hiện hành (công ty `PENDING` chưa thể đăng tin, kiểm tra schema `POST /v6/analyze` với trường `text`, tự duyệt lại công ty sau thao tác sửa thông tin). Kết quả `11/11` kịch bản Playwright E2E đạt `PASS`.

---

## 4. Ghi nhận Ngoại lệ `DEF-FST-008` (Chấp nhận chưa xử lý theo Phạm vi Yêu cầu)
- **Nội dung:** `vite build` đóng gói tệp JS chính [frontend_test_build.txt](evidence/automated/frontend_test_build.txt) kích thước `980.70 kB` (`gzip: 269.01 kB`, > ngưỡng cảnh báo `500 kB` của Vite) và vẫn giữ cơ chế tải font/CDN ngoài theo thiết kế hiện tại.
- **Quyết định:** Không thực hiện code-splitting/lazy-loading hay thay đổi CDN/dependencies theo đúng yêu cầu nghiệm thu; được ghi nhận là vấn đề tối ưu hiệu năng mức `Low` đã biết và **không phải điều kiện cản trở nghiệm thu**.
