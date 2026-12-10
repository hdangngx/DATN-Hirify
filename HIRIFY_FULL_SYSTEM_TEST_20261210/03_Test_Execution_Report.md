# 03. Báo cáo Kết quả Thực thi Kiểm thử (Test Execution Report)

- **Danh sách đầy đủ 66 Test Case:** [02_Test_Case_Report.md](02_Test_Case_Report.md) ([02_Test_Case_Report.csv](02_Test_Case_Report.csv))
- **Tổng quan thực thi:** Thực thi trực tiếp **65/66** kịch bản (`1` `SKIPPED` do môi trường `ENV-NOTE-01`), đạt **56 PASS**, **9 FAIL**, **0 BLOCKED**.

## 1. Kết quả theo Phân hệ Chức năng

### 1.1. Môi trường triển khai (`ENV-01`..`ENV-06`: 5 PASS / 1 FAIL)
- Cú pháp Docker Compose mặc định (CPU) và mở rộng GPU đều hợp lệ (`COMPOSE_CONFIG_VALID=true`). Toàn bộ 5 container (`frontend`, `backend`, `ml-v6`, `postgres`, `redis`) đạt trạng thái `Up (healthy)`, tự động tạo đủ **19 bảng**, **12 index trọng yếu** và tài khoản `ROLE_ADMIN` khởi tạo (`admin-fst@hirify.test`). Sau `docker compose restart`, cả 5 container phục hồi `healthy` trong ~17s với dữ liệu nguyên vẹn. Cơ sở dữ liệu chính (`78` việc làm, `44` tài khoản) không bị ảnh hưởng.
- **Lỗi phát hiện (`ENV-04` -> `DEF-FST-001` High):** Chạy `dataset/sql/seed_hirify_dataset_postgres.sql` trên cơ sở dữ liệu mới do Hibernate tạo gặp lỗi xung đột `roles` (`ROLE_ADMIN` vs `ROLE_CANDIDATE`), thiếu giá trị cho cột `NOT NULL created_at` ở nhiều bảng và lỗi `ON CONFLICT` trên bảng `applications` ([seed_output.txt](evidence/docker/seed_output.txt)).

### 1.2. Khu vực công khai (`PUB-01`..`PUB-05`: 4 PASS / 1 FAIL)
- Các luồng tìm kiếm kết hợp nhiều bộ lọc, kết quả rỗng, chi tiết tin/công ty, phân trang `/jobs`, trang tĩnh (`/about`, `/terms`, `/privacy`) và điều hướng `/404` đều hoạt động chính xác.
- **Lỗi phát hiện (`PUB-01` -> `DEF-FST-002` Medium):** API `GET /api/v1/home/stats` trả `companies = 5` (tổng tất cả doanh nghiệp gồm cả `PENDING`), trong khi chỉ có `3` doanh nghiệp đạt `APPROVED`.
- **Ghi nhận cải tiến (`PUB-03` -> `DEF-FST-004` Low):** `GET /api/v1/companies` trả về danh sách phẳng (`List`), chưa hỗ trợ phân trang phía server.

### 1.3. Xác thực & Phân quyền (`AUTH-01`..`AUTH-06`: 6/6 PASS)
- Toàn bộ vòng đời đăng ký + OTP Redis (TTL `180s`, cooldown `60s`, xóa key sau 5 lần nhập sai, hết hạn OTP), refresh token, logout vô hiệu hóa refresh token, đổi/đặt lại mật khẩu (`resetSessionToken` chỉ dùng một lần), khóa/mở khóa tài khoản (chặn cả đăng nhập lẫn JWT đang lưu hành với HTTP `401`) và ma trận RBAC 4 vai trò đều **PASS 100%** ([suite_api_security_results.json](evidence/api_security/suite_api_security_results.json)).

### 1.4. Phân hệ Ứng viên, Nhà tuyển dụng & Quản trị viên
- **Ứng viên (`CAND-01`..`CAND-06`: 4 PASS / 2 FAIL):** Cập nhật hồ sơ và 70 kỹ năng, tải lên/xem raw/base64/sửa/xóa CV PDF, từ chối tệp giả mạo EXE/sai định dạng/rỗng/>5MB, lưu/bỏ lưu việc làm đều **PASS**.
  - `CAND-06` (**`DEF-FST-006` High**): Gửi đồng thời 5 yêu cầu `POST /api/v1/applications/apply` bằng `ThreadPoolExecutor(5)` tạo ra **5 bản ghi trùng lặp** trong bảng `applications` (cả 5 đều trả HTTP `200`).
  - `CAND-05` (**`DEF-FST-007` Low**): Nộp đơn với `resumeId` của ứng viên khác bị chặn nhưng trả HTTP `400` thay vì `403` trong trường hợp hồ sơ người gửi chưa hoàn thiện.
- **Nhà tuyển dụng (`REC-01`..`REC-07`: 6 PASS / 1 FAIL):** Tạo công ty (`PENDING`) -> Admin duyệt (`APPROVED`) -> sửa quay lại `PENDING`; mời/duyệt/từ chối/gỡ thành viên giữa `MAIN_HR` và `HR`; vòng đời tin tuyển dụng (chặn self-publish, sửa tin quay về `PENDING_APPROVAL`, đóng/mở lại, xóa tin, chặn công ty `REJECTED`); cô lập dữ liệu chéo công ty (`403`); quản lý đơn và lịch phỏng vấn đều **PASS**.
  - `REC-03` (**`DEF-FST-003` Medium**): Tài khoản `HR` thường gọi `DELETE /api/v1/recruiter/companies/{companyId}` nhận HTTP `200 ("Xóa công ty thành công")` nhưng thực chất chỉ xóa tư cách thành viên của chính tài khoản `HR` đó.
- **Quản trị viên (`ADM-01`..`ADM-03`: 2 PASS / 1 FAIL):** Đối chiếu số liệu Dashboard khớp 100% PostgreSQL (`17` user, `10` candidate, `6` recruiter, `5` company, `2` job, `1` application); CRUD kỹ năng, 7 danh mục chuẩn và nhật ký chat đều **PASS**.
  - `ADM-03` (**`DEF-FST-007` Low**): Ngăn chi tiết tin tuyển dụng trong trang kiểm duyệt vẫn hiển thị chuỗi nội bộ `"Mức phân loại gốc Hybrid V6: HIGH"` ([admin_drawer_risky.png](evidence/browser/admin_drawer_risky.png)).

### 1.5. AI & Học máy (`AI-01`..`AI-08`: 8/8 PASS)
- **Chatbot (Google Gemini API thật + SSE + Redis Rate Limit):** Trả lời đa lượt giữ ngữ cảnh (`1463.9ms`), feedback (`200`), chặn đọc phiên người khác (`403`), SSE (`text/event-stream`), chặn rỗng/`>2000` ký tự (`400`), prompt injection không lộ API key, Redis rate limit trả HTTP `429` từ lượt thứ 11 ([suite_ai_ml_results.json](evidence/api_security/suite_ai_ml_results.json)).
- **Phân tích CV (PDFBox/Tika + Gemini):** Phân tích CV tiếng Việt và tiếng Anh thành công, lần gọi thứ hai trúng cache (`8.0ms -> 6.6ms`), PDF scan rỗng và PDF hỏng bị từ chối `400`, chặn auto-fill chéo (`403`).
- **Gợi ý & Xếp hạng:** Tin phù hợp đạt điểm `95`, tin không phù hợp đạt `26`, xếp hạng giảm dần chính xác; cập nhật hồ sơ làm xóa cache và nâng điểm tin mục tiêu lên `90`.
- **Phát hiện rủi ro (XLM-RoBERTa + Sliding Window + R01–R08):**
  - Dịch vụ ML nạp đủ trọng số với ngưỡng `0.03`, cửa sổ trượt `512/128`, cờ `automated_action_allowed=false`.
  - Bắt đủ toàn bộ `R01`–`R06`; ngữ cảnh phủ định không gắn nhầm quy tắc (`[]`); văn bản dài **1068 token** được phủ qua **3 cửa sổ trượt** và phát hiện đúng `R02` ở cuối văn bản (`919.8ms`); kiểm tra `R07/R08` trả HTTP `200`; hàng đợi bất đồng bộ lưu kết quả vào `job_moderation_assessments`/`job_moderation_tasks`, sửa tin sạch tự động phân tích lại `HIGH -> STANDARD`, và bài đăng vẫn ở `PENDING_APPROVAL` chờ Admin quyết định thủ công.

### 1.6. End-to-End trên Chrome thật (`E2E-01`..`E2E-05`: 5/5 PASS)
- Cả 5 luồng đa vai trò chạy hoàn chỉnh qua giao diện người dùng trên Google Chrome Headless ([browser_e2e_results.json](evidence/browser/browser_e2e_results.json)).
- Ở `E2E-05`, khi dừng container dịch vụ học máy, tin mới tạo hiển thị trạng thái chưa phân tích/lỗi rõ ràng và **tuyệt đối không bị mặc định là An toàn** ([admin_ml_failed_state.png](evidence/browser/admin_ml_failed_state.png)); sau khi khởi động lại, dịch vụ ML phục hồi `healthy`.

### 1.7. Giao diện & Trải nghiệm người dùng (`UI-01`..`UI-05`: 3 PASS / 2 FAIL)
- **114 lượt kiểm tra responsive** (19 route × 6 kích thước `375px`, `390px`, `768px`, `1024px`, `1440px`, `1920px`): **0 lỗi tràn ngang**, **0 ảnh hỏng**, **0 pageerror**, **0 HTTP 5xx**, điều hướng phím `Tab` hoạt động hợp lệ ([browser_e2e_ui_audit.json](evidence/browser/browser_e2e_ui_audit.json)).
- **Lỗi phát hiện:**
  - `UI-04` (**`DEF-FST-005` Low**): Route `/candidate/recommendations` có 3 phần tử nhập liệu/chọn lọc thiếu `<label>` / `aria-label`.
  - `UI-03` (**`DEF-FST-008` Low**): Console trình duyệt ghi nhận lỗi `ERR_INTERNET_DISCONNECTED` / `ERR_NAME_NOT_RESOLVED` đối với tài nguyên CDN ngoài khi kết nối mạng máy test gián đoạn.

### 1.8. Bảo mật (`SEC-01`..`SEC-05`: 5/5 PASS)
- Bảo vệ IDOR (`403`/`404`), SQL Injection không gây lỗi 500 và không ảnh hưởng dữ liệu, Path Traversal bị chặn (`400`), JWT giả mạo và `alg:none` bị từ chối (`401`), XSS trong tin tuyển dụng bị chặn (`400`), Mass Assignment `role` bị bỏ qua, cấu hình CORS và ẩn stack trace hợp lệ, gói bundle frontend Nginx không rò rỉ bí mật (`CLEAN`).

## 2. Kết quả Đo Hiệu năng & Khả năng Tự phục hồi (`PERF-01`..`PERF-05`)

Nguồn dữ liệu: [perf_resilience_results.json](evidence/performance/perf_resilience_results.json), [docker_stats.txt](evidence/docker/docker_stats.txt) và [frontend_test_build.txt](evidence/automated/frontend_test_build.txt).

| Đối tượng đo | Số lượt | Min (ms) | p50 (ms) | p95 (ms) | Max (ms) | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- |
| `GET /api/v1/home/stats` | 20 | 1.9 | 2.6 | 8.8 | 9.0 | Tốc độ rất tốt |
| `GET /api/v1/jobs` | 20 | 4.0 | 6.4 | 9.9 | 22.8 | Truy vấn phân trang ổn định |
| `GET /api/v1/companies` | 20 | 1.7 | 2.2 | 3.5 | 5.5 | Chưa phân trang |
| `POST /api/v1/auth/login` | 10 | 70.4 | 71.4 | 73.2 | 73.2 | Bao gồm xác thực BCrypt + JWT |
| `GET /api/v1/candidate/recommendations` | 15 | 4.4 | 8.4 | 2517.0 | 2528.7 | Lần đầu gọi LLM ~2.5s; các lần sau hit cache <10ms |
| `GET /api/v1/admin/moderation/jobs/hybrid` | 15 | 5.3 | 8.8 | 16.4 | 17.5 | Truy vấn hàng đợi mượt |
| `GET /api/v1/admin/dashboard/stats` | 15 | 2.6 | 3.7 | 5.7 | 5.8 | Ổn định |
| ML `POST /v6/analyze` (văn bản ngắn 1 cửa sổ) | 5 | 294.2 | 301.8 | 454.1 | 454.1 | CPU inference |
| ML `POST /v6/analyze` (văn bản dài nhiều cửa sổ) | 3 | 602.1 | 606.6 | 613.2 | 613.2 | CPU inference |
| Tải đồng thời `GET /jobs` (15 luồng) | 15 | 10.1 | 20.5 | 24.1 | 25.6 | 15/15 trả HTTP `200` |
| Tải đồng thời ML `/v6/analyze` (5 luồng) | 5 | 304.2 | 1053.0 | 1785.8 | 1785.8 | 5/5 trả HTTP `200` |

- **Khả năng chịu lỗi:** Khi tạm dừng Redis (`CLIENT PAUSE 3500`), `POST /auth/register` trả HTTP `503` sạch sẽ với `0` bản ghi user rác trong PostgreSQL; sau `3.8s`, Redis phản hồi `PONG`. Khi restart container PostgreSQL, HikariCP tự phục hồi kết nối và `/jobs`, `/actuator/health` trả HTTP `200`.
- **Cảnh báo build Frontend (`PERF-05` -> `DEF-FST-008` Low):** Bundle JS chính sau build đạt `978.24 kB` (`gzip: 268.55 kB`), vượt ngưỡng cảnh báo `500 kB` của Vite do chưa cấu hình `code-splitting` theo tuyến trang.

## 3. Kết quả Bộ Kiểm thử Tự động (`AUTO-01`..`AUTO-05`)

| Bộ kiểm thử | Lệnh chạy | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| Backend Maven (`mvn test`) | `cd hirify-backend && mvn test` | **301** test run, **0** failures, **0** errors, **28** skipped (nhóm test Postgres/live env có điều kiện) | [backend_mvn_test.txt](evidence/automated/backend_mvn_test.txt) |
| Frontend Unit & Build | `cd hirify-frontend && npm test && npm run build` | **25/25** unit test PASS (`139.8ms`), `vite build` thành công (`483ms`, 1 cảnh báo chunk size) | [frontend_test_build.txt](evidence/automated/frontend_test_build.txt) |
| Dịch vụ ML chính (bổ sung R01–R06 & 503) | `pytest -v hirify-ml-v6/tests/test_hybrid_v6.py` | **5/5** test PASS (`5.40s`) | [ml_v6_pytest.txt](evidence/automated/ml_v6_pytest.txt) |
| Dịch vụ ML thử nghiệm | `cd hirify-ml && PYTHONPATH=. pytest -v tests/` | **9/9** test PASS (`0.21s`) | [ml_legacy_pytest.txt](evidence/automated/ml_legacy_pytest.txt) |
| Script E2E cục bộ cũ | [scripts/e2e/run.sh](file:///Users/hdangngx/%C4%90%E1%BB%92%20%C3%81N%20T%E1%BB%90T%20NGHI%E1%BB%86P/DATN-Hirify/scripts/e2e/run.sh) | **SKIPPED (`ENV-NOTE-01`)** — thiếu `redis-server` native trên host; đã thay bằng E2E Docker | — |
