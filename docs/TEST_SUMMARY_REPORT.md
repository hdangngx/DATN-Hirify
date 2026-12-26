# Báo cáo tổng kết kiểm thử hệ thống Hirify

- **Cập nhật lần cuối:** 2026-12-26 (nhánh `refactor/repository-final-cleanup`)
- **Trạng thái hệ thống:** Đạt tiêu chuẩn nghiệm thu kỹ thuật; không còn lỗi `Critical`, `High` hoặc `Medium` mở.
- **Lưu trữ chi tiết:** Toàn bộ biên bản, bảng test case, log và ảnh minh chứng gốc của các đợt kiểm thử trước đây đã được lưu trữ ngoài repository tại `DATN-Hirify-Archive/test-reports/`.

---

## 1. Kết quả kiểm thử tự động mới nhất

| Thành phần | Lệnh kiểm thử | Kết quả | Ghi chú |
| --- | --- | --- | --- |
| **Backend (Spring Boot)** | `cd hirify-backend && mvn -B test -Dspring.profiles.active=dev` | **314 test tổng cộng: 286 PASS, 28 skipped, 0 failures, 0 errors** | Unit, Mockito, MockMvc và Spring Context trên H2 cô lập; 28 test bỏ qua là các test tích hợp PostgreSQL/Live ML yêu cầu cấu hình môi trường riêng. |
| **Frontend (Unit tests)** | `cd hirify-frontend && npm run test:unit` | **39/39 PASS** (`0 fail`, `0 skipped`) | Kiểm tra điều hướng theo vai trò, `BrandLogo`, kiểm duyệt AI 2 mức, tách `R01–R06` và bộ quét bảo mật, `jobFormHelpers`, `profileCompletion`, `dataIntegrity`, `ErrorBoundary`. |
| **Frontend (Production Build)** | `cd hirify-frontend && npm run build` | **PASS** (`573ms`) | `vite build` tạo gói production hoàn chỉnh (`dist/index.html` 0.79 kB, CSS `257.75 kB`, JS `983.89 kB`). |
| **Hybrid V6 ML (`pytest`)** | `python3 -m pytest -v hirify-ml-v6/tests/test_hybrid_v6.py` | **5/5 PASS** (`9.38s`) | Hằng số cấu hình & ngưỡng `0.23`, quy tắc `R01–R06`, phủ định cục bộ & phí do doanh nghiệp chi trả, Sliding Window (`512/128`), phản hồi `503` khi thiếu trọng số. |
| **Docker Compose Config** | `docker compose config --quiet` (CPU & `docker-compose.gpu.yml`) | **Hợp lệ (exit 0)** | Cả hai cấu hình CPU mặc định và GPU override hợp lệ. |
| **Playwright E2E (Docker cô lập)** | `bash scripts/e2e/run.sh` (5 container cô lập, Chrome headless) | **11 PASS, 1 skipped** *(live Gemini AI khi không bật `E2E_LIVE_AI=1`)* | Toàn bộ 11 luồng Auth/OTP, RBAC, Redis timeout 503, công ty, duyệt tin, CV PDF, ứng tuyển, phỏng vấn, thông báo, Hybrid V6 (`threshold = 0.23`), giao diện 3 vai trò đạt (`25.7s`); bảo toàn nguyên vẹn DB & volume demo. |
| **Cú pháp script & E2E spec** | `bash -n` các script khởi động/E2E & `node --check hirify-frontend/e2e/functional.spec.js` | **PASS** | Đã chuẩn hóa xử lý đường dẫn tương đối (`CALLER_PWD` / `$ROOT/.env` / Unicode) và đồng bộ cơ chế chờ Hybrid V6 với kịch bản HTTP `503`. |

---

## 2. Tổng kết xử lý lỗi từ đợt kiểm thử toàn hệ thống & hồi quy

Trong đợt kiểm thử toàn hệ thống và hồi quy ngày `2026-12-10` (66 test case ban đầu + 10 kịch bản hồi quy), toàn bộ **7/7 lỗi trong phạm vi khắc phục** đã được xử lý, bổ sung regression test và xác minh trên Docker stack cô lập, API, PostgreSQL và trình duyệt Chrome thật:

| Mã lỗi | Mức độ | Nội dung | Trạng thái |
| --- | :---: | --- | :---: |
| `DEF-FST-001` | High | Sửa lỗi khởi tạo/UPSERT trong `dataset/sql/seed_hirify_dataset_postgres.sql` | **Đã khắc phục** |
| `DEF-FST-006` | High | Khắc phục race condition ứng tuyển trùng lặp bằng ràng buộc duy nhất cấp DB (đã test đồng thời 5, 10, 20 request) | **Đã khắc phục** |
| `DEF-FST-002` | Medium | Trang chủ chỉ thống kê doanh nghiệp đã phê duyệt (`APPROVED`) | **Đã khắc phục** |
| `DEF-FST-003` | Medium | Tách quyền `MAIN_HR` xóa doanh nghiệp và `HR` rời doanh nghiệp | **Đã khắc phục** |
| `DEF-FST-004` | Low | Bổ sung phân trang phía backend và đồng bộ frontend cho danh sách doanh nghiệp công khai | **Đã khắc phục** |
| `DEF-FST-005` | Low | Bổ sung label / `aria-label` cho các trường lọc tại trang gợi ý việc làm ứng viên | **Đã khắc phục** |
| `DEF-FST-007` | Low | Chuẩn hóa thuật ngữ tiếng Việt trên giao diện và xác thực quyền sở hữu CV khi ứng tuyển | **Đã khắc phục** |
| `DEF-FST-008` | Low | Cảnh báo kích thước bundle JavaScript Vite (`> 500 kB`) | **Chấp nhận ngoài phạm vi** |

Ngoài ra, trong đợt hồi quy đã xử lý dứt điểm `TransientObjectException` khi `MAIN_HR` xóa doanh nghiệp và cách đọc phân trang `VIA_DTO` trên trang `/companies`.

---

## 3. Phạm vi xác minh trong đợt tinh gọn repository

- Giữ nguyên toàn bộ **unit test**, **integration test**, **E2E spec**, `JobModerationGateway` và **8 migration SQL**.
- Giữ nguyên **Hybrid V6** (XLM-RoBERTa Full-text, Sliding Window `512/128`, ngưỡng `0.23`, quy tắc `R01–R06`, kiểm tra doanh nghiệp `R07–R08`).
- Giữ nguyên toàn bộ **20 tệp CV PDF** tương ứng 1-1 với 20 hồ sơ ứng viên mẫu trong `dataset/sql/seed_hirify_dataset_postgres.sql`.
- Đã chạy thực tế `bash scripts/e2e/run.sh` trên môi trường Docker cô lập hoàn toàn: **11 PASS, 1 skipped (`live-ai.spec.js`), 0 failed** (`25.7s`), đối chiếu DB demo giữ nguyên (`users=57`, `jobs=97`, `applications=139`) và không để lại container/volume tạm.
