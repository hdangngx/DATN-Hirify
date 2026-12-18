# 04. Báo cáo Danh sách Lỗi (Defect Report)

Toàn bộ lỗi dưới đây được phát hiện qua kiểm thử thực tế trên hệ thống cô lập `hirify-fst`, phân loại theo mức độ nghiêm trọng (`Critical` / `High` / `Medium` / `Low`) và đính kèm vị trí mã nguồn liên quan để đội phát triển xử lý ở bước kế tiếp. **Không có lỗi nào bị tự ý sửa trong quá trình kiểm thử.**

## Tổng quan Phân bố Lỗi

| Mức độ | Số lượng | Mã lỗi |
| --- | --- | --- |
| **Critical** | **0** | — |
| **High** | **2** | `DEF-FST-001`, `DEF-FST-006` |
| **Medium** | **2** | `DEF-FST-002`, `DEF-FST-003` |
| **Low** | **4** | `DEF-FST-004`, `DEF-FST-005`, `DEF-FST-007`, `DEF-FST-008` |
| **Ghi nhận môi trường** | **1** | `ENV-NOTE-01` (Không tính là lỗi hệ thống) |

---

## Chi tiết từng Lỗi

### DEF-FST-001 — Script seed PostgreSQL lỗi trên cơ sở dữ liệu mới khởi tạo bằng Hibernate (`High`)
- **Test Case liên quan:** `ENV-04`
- **Vị trí liên quan:** [seed_hirify_dataset_postgres.sql](file:///Users/hdangngx/%C4%90%E1%BB%92%20%C3%81N%20T%E1%BB%90T%20NGHI%E1%BB%86P/DATN-Hirify/dataset/sql/seed_hirify_dataset_postgres.sql)
- **Các bước tái hiện:**
  1. Khởi tạo PostgreSQL sạch thông qua backend Docker (`ddl-auto: update`).
  2. Chạy `psql -f dataset/sql/seed_hirify_dataset_postgres.sql` vào database mới.
- **Kết quả thực tế:** Script thất bại tại bảng `roles` do trùng tên `ROLE_ADMIN` với thứ tự ID khác (`DataInitializer` sinh `1=ROLE_CANDIDATE, 2=ROLE_RECRUITER, 3=ROLE_ADMIN` trong khi script gán `1=ROLE_ADMIN`), vi phạm `NOT NULL` cột `created_at` trên nhiều bảng (`companies`, `users`, `company_recruiters`, `candidate_profiles`, `jobs`, `resumes`) và lỗi `ON CONFLICT` trên `applications`; chỉ nạp được `70` dòng vào bảng `skills` ([seed_output.txt](evidence/docker/seed_output.txt)).
- **Đề xuất khắc phục:** Đồng bộ tra cứu `role_id` theo cột `name` thay vì hardcode ID cố định, bổ sung `created_at` mặc định `NOW()` cho tất cả bảng chèn dữ liệu mẫu và cập nhật khóa xung đột phù hợp.

### DEF-FST-006 — Race Condition khi gửi đồng thời nhiều yêu cầu ứng tuyển tạo bản ghi trùng lặp (`High`)
- **Test Case liên quan:** `CAND-06`
- **Vị trí liên quan:** [Application.java](file:///Users/hdangngx/%C4%90%E1%BB%92%20%C3%81N%20T%E1%BB%90T%20NGHI%E1%BB%86P/DATN-Hirify/hirify-backend/src/main/java/com/example/jobportal/entity/Application.java#L7) và [ApplicationServiceImpl.java](file:///Users/hdangngx/%C4%90%E1%BB%92%20%C3%81N%20T%E1%BB%90T%20NGHI%E1%BB%86P/DATN-Hirify/hirify-backend/src/main/java/com/example/jobportal/service/impl/ApplicationServiceImpl.java#L81-L83)
- **Các bước tái hiện:**
  1. Chuẩn bị 1 tài khoản ứng viên hợp lệ đã có hồ sơ & CV, chưa nộp đơn vào tin tuyển dụng mục tiêu.
  2. Gửi đồng thời 5 request `POST /api/v1/applications/apply` cùng lúc bằng 5 luồng song song.
- **Kết quả thực tế:** Cả 5 request đều trả HTTP `200` và chèn thành công **5 bản ghi trùng cặp `(job_id, candidate_id)`** vào bảng `applications` ([rapid_duplicate_apply_evidence.txt](evidence/performance/rapid_duplicate_apply_evidence.txt)).
- **Nguyên nhân gốc:** Kiểm tra trùng lặp chỉ thực hiện ở tầng ứng dụng (`existsByJobIdAndCandidateInfoId`) trong transaction không khóa; entity `Application` chưa có `UniqueConstraint(columnNames = {"job_id", "candidate_id"})`.
- **Đề xuất khắc phục:** Thêm `@UniqueConstraint` ở mức PostgreSQL cho cặp `(job_id, candidate_id)` trên bảng `applications` (sau khi dọn dữ liệu trùng nếu có) và bắt `DataIntegrityViolationException` trả HTTP `400` hoặc `409`.

### DEF-FST-002 — Thống kê trang chủ `/api/v1/home/stats` đếm cả doanh nghiệp chưa được duyệt (`Medium`)
- **Test Case liên quan:** `PUB-01`
- **Vị trí liên quan:** [PublicHomeServiceImpl.java](file:///Users/hdangngx/%C4%90%E1%BB%92%20%C3%81N%20T%E1%BB%90T%20NGHI%E1%BB%86P/DATN-Hirify/hirify-backend/src/main/java/com/example/jobportal/service/impl/PublicHomeServiceImpl.java#L57)
- **Các bước tái hiện:**
  1. Tạo 3 doanh nghiệp `APPROVED` và 2 doanh nghiệp `PENDING`/`REJECTED` trong database.
  2. Gọi `GET /api/v1/home/stats`.
- **Kết quả thực tế:** Trường `companies` trả về `5` thay vì `3`, làm số liệu hiển thị trang chủ cao hơn số doanh nghiệp công khai thực tế ([suite_api_security_results.json](evidence/api_security/suite_api_security_results.json)).
- **Đề xuất khắc phục:** Thay `companyRepository.count()` bằng truy vấn đếm theo trạng thái `APPROVED` (ví dụ `countByStatus("APPROVED")`).

### DEF-FST-003 — HR thường gọi `DELETE /api/v1/recruiter/companies/{id}` nhận thông báo "Xóa công ty thành công" (`Medium`)
- **Test Case liên quan:** `REC-03`
- **Vị trí liên quan:** [RecruiterCompanyServiceImpl.java](file:///Users/hdangngx/%C4%90%E1%BB%92%20%C3%81N%20T%E1%BB%90T%20NGHI%E1%BB%86P/DATN-Hirify/hirify-backend/src/main/java/com/example/jobportal/service/impl/RecruiterCompanyServiceImpl.java#L499-L524)
- **Các bước tái hiện:**
  1. Đăng nhập bằng tài khoản `HR` thường (đã được `MAIN_HR` duyệt vào công ty).
  2. Gọi `DELETE /api/v1/recruiter/companies/{companyId}`.
- **Kết quả thực tế:** Backend không từ chối quyền xóa công ty (`403`), mà xóa bản ghi thành viên của chính `HR` đó trong `company_recruiters` rồi trả về HTTP `200` với thông điệp `"Xóa công ty thành công"` ở tầng controller ([suite_api_security_results.json](evidence/api_security/suite_api_security_results.json)).
- **Đề xuất khắc phục:** Hạn chế `DELETE /recruiter/companies/{id}` chỉ dành cho `MAIN_HR` (trả HTTP `403` cho `HR` thường) và tách nghiệp vụ tự rời khỏi doanh nghiệp thành endpoint riêng như `POST/DELETE /recruiter/companies/{id}/leave` với thông báo rõ ràng.

### DEF-FST-004 — API công khai `/api/v1/companies` chưa hỗ trợ phân trang (`Low`)
- **Test Case liên quan:** `PUB-03`
- **Vị trí liên quan:** [PublicCompanyController.java](file:///Users/hdangngx/%C4%90%E1%BB%92%20%C3%81N%20T%E1%BB%90T%20NGHI%E1%BB%86P/DATN-Hirify/hirify-backend/src/main/java/com/example/jobportal/controller/PublicCompanyController.java)
- **Kết quả thực tế:** Endpoint `GET /api/v1/companies` trả toàn bộ danh sách dạng `List` thay vì `PageResponse` có `page`/`size`/`totalElements` như `GET /api/v1/jobs`. Khi số lượng doanh nghiệp tăng lớn sẽ ảnh hưởng hiệu năng tải trang.
- **Đề xuất khắc phục:** Chuẩn hóa phân trang phía backend cho danh sách doanh nghiệp hoặc bổ sung endpoint phân trang tương ứng.

### DEF-FST-005 — 3 phần tử nhập liệu trên trang Gợi ý việc làm thiếu nhãn Accessibility (`Low`)
- **Test Case liên quan:** `UI-04`
- **Kết quả thực tế:** Kết quả quét DOM trên Chrome tại `/candidate/recommendations` phát hiện **3 phần tử** (`input`/`select`) chưa có `<label>`, `aria-label` hoặc `placeholder` đi kèm trên cả 6 kích thước màn hình ([browser_e2e_ui_audit.json](evidence/browser/browser_e2e_ui_audit.json)).
- **Đề xuất khắc phục:** Bổ sung `aria-label` hoặc thẻ `<label htmlFor=...>` tường minh cho các điều khiển lọc/nhập tại trang gợi ý việc làm.

### DEF-FST-007 — Chi tiết kiểm duyệt hiển thị tên phiên bản nội bộ & mã HTTP 400 thay vì 403 khi dùng CV người khác (`Low`)
- **Test Case liên quan:** `ADM-03`, `CAND-05`
- **Kết quả thực tế:**
  1. Trong ngăn chi tiết kiểm duyệt tin tuyển dụng của Admin ([admin_drawer_risky.png](evidence/browser/admin_drawer_risky.png)), giao diện vẫn hiển thị chuỗi kỹ thuật nội bộ `"Mức phân loại gốc Hybrid V6: HIGH"` thay vì mô tả mức độ rủi ro bằng ngôn ngữ nghiệp vụ.
  2. Khi ứng viên chưa cập nhật hồ sơ gửi `POST /applications/apply` kèm `resumeId` của ứng viên khác, backend kiểm tra hồ sơ trước nên trả HTTP `400` (`BadRequestException` tại [ApplicationServiceImpl.java](file:///Users/hdangngx/%C4%90%E1%BB%92%20%C3%81N%20T%E1%BB%90T%20NGHI%E1%BB%86P/DATN-Hirify/hirify-backend/src/main/java/com/example/jobportal/service/impl/ApplicationServiceImpl.java#L71-L72)) thay vì kiểm tra quyền sở hữu CV (`403`).
- **Đề xuất khắc phục:** Đổi nhãn hiển thị trong ngăn chi tiết sang `"Mức ưu tiên phân tích AI: Cao (HIGH)"` (hoặc tương đương), đồng thời cân nhắc kiểm tra quyền sở hữu CV sớm hơn hoặc đảm bảo `UnauthorizedException` trả `403`.

### DEF-FST-008 — Bundle JS sản phẩm vượt 500 kB & cảnh báo mạng CDN ngoài trên console (`Low`)
- **Test Case liên quan:** `UI-03`, `PERF-05`
- **Kết quả thực tế:**
  1. `vite build` đóng gói tệp chính đạt `978.24 kB` (`gzip: 268.55 kB`), phát sinh cảnh báo vượt ngưỡng `500 kB` ([frontend_test_build.txt](evidence/automated/frontend_test_build.txt)).
  2. Trên phiên Chrome khi mạng cục bộ gián đoạn thoáng qua, console ghi nhận lỗi `net::ERR_INTERNET_DISCONNECTED` / `net::ERR_NAME_NOT_RESOLVED` khi tải phông chữ/tài nguyên ngoài CDN ([browser_e2e_results.json](evidence/browser/browser_e2e_results.json)).
- **Đề xuất khắc phục:** Áp dụng `React.lazy`/`Suspense` code-splitting theo từng phân hệ (Public, Candidate, Recruiter, Admin) và cân nhắc tự lưu trữ font chữ cục bộ nếu cần hoạt động ổn định trong môi trường offline/mạng nội bộ.

---

## Ghi nhận Môi trường (`ENV-NOTE-01` — Không phải lỗi mã nguồn)
- Script [scripts/e2e/run.sh](file:///Users/hdangngx/%C4%90%E1%BB%92%20%C3%81N%20T%E1%BB%90T%20NGHI%E1%BB%86P/DATN-Hirify/scripts/e2e/run.sh) yêu cầu `initdb`, `pg_ctl` và `redis-server` cài trực tiếp trên host macOS và gọi dịch vụ ML cũ, trong khi máy kiểm thử chỉ chạy PostgreSQL/Redis/ML qua Docker. Vì vậy `AUTO-05` được đánh dấu `SKIPPED` và toàn bộ kiểm thử E2E thực tế đã được thực hiện đầy đủ qua `E2E-01`..`E2E-05` trên Docker stack.
