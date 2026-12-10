# 04. Bảng So sánh Trước và Sau khi Sửa lỗi (Before vs After Comparison)

So sánh trực tiếp giữa đợt Kiểm thử Toàn diện ban đầu ([HIRIFY_FULL_SYSTEM_TEST_20261210](../HIRIFY_FULL_SYSTEM_TEST_20261210/06_Test_Summary_Report.md)) và đợt Kiểm thử Hồi quy (`HIRIFY_REGRESSION_TEST_20261210`).

---

## 1. So sánh Tổng quan Chỉ số Kiểm thử

| Chỉ số | Trước khi sửa (`2026-12-10` — `main`) | Sau khi sửa (`fix/system-testing-defects`) | Thay đổi |
| --- | --- | --- | --- |
| Test case gốc đạt (`PASS`) | **56 / 66** (`86.2%` số đã chạy) | **65 / 66** (`100%` phạm vi sửa lỗi; `1` `PERF-05` giữ ngoại lệ bundle `DEF-FST-008`) | **+9 TC chuyển sang PASS** |
| Test case `FAIL` trong phạm vi xử lý | **9 FAIL** | **0 FAIL** | **-9 FAIL** |
| Test case `SKIPPED` | **1** (`AUTO-05`) | **0** (`AUTO-05` đạt `11/11` trên Docker) | **-1 SKIPPED** |
| Lỗi `Critical` đang mở | **0** | **0** | Không đổi (`0`) |
| Lỗi `High` đang mở | **2** (`DEF-FST-001`, `DEF-FST-006`) | **0** | **Đã đóng 2/2** |
| Lỗi `Medium` đang mở | **2** (`DEF-FST-002`, `DEF-FST-003`) | **0** | **Đã đóng 2/2** |
| Lỗi `Low` đang mở | **4** (`DEF-FST-004`, `005`, `007`, `008`) | **1** (`DEF-FST-008` — chấp nhận không xử lý) | **Đã đóng 3/4** |
| Unit tests Backend (`mvn test`) | `301` run, `0` fail, `28` skipped | `309` run, `0` fail, `28` skipped | **+8 unit tests PASS** |
| Unit tests Frontend (`npm test`) | `25/25` PASS | `26/26` PASS | **+1 unit test PASS** |
| Playwright E2E Docker (`scripts/e2e/run.sh`) | Chưa chạy được nếu thiếu dịch vụ native trên host | Chạy cô lập hoàn toàn bằng Docker Compose: **11/11 PASS** | **Khôi phục & đạt 100%** |

---

## 2. So sánh Chi tiết Theo từng Mã lỗi

| Mã lỗi | Mức độ | Trạng thái Trước khi sửa | Trạng thái Sau khi sửa & Bằng chứng |
| --- | --- | --- | --- |
| `DEF-FST-001` | High | `seed_hirify_dataset_postgres.sql` thất bại trên Hibernate DB mới (`roles` lệch ID, thiếu `created_at`, lỗi `ON CONFLICT`) | **PASS (`REG-01`)** — Nạp thành công 17 bảng trên DB mới lẫn DB có sẵn, chạy lặp 2 lần idempotent không lỗi/trùng ([seed_regression.txt](evidence/docker/seed_regression.txt)) |
| `DEF-FST-006` | High | 5 request đồng thời tạo 5 dòng trùng lặp trong `applications` | **PASS (`REG-02`)** — Ràng buộc `uk_applications_job_candidate` + `saveAndFlush` chặn triệt để ở mức **5, 10 và 20 luồng đồng thời**: chỉ 1 HTTP `200`, DB đúng `1` dòng ([concurrent_apply_5_10_20.json](evidence/performance/concurrent_apply_5_10_20.json)) |
| `DEF-FST-002` | Medium | `GET /api/v1/home/stats` đếm cả công ty `PENDING`/`REJECTED` (`5` thay vì `3`) | **PASS (`REG-04`)** — Chỉ đếm `APPROVED`: trả `25` khớp `25` công ty `APPROVED` (DB tổng `29`) ([reg_api_security_results.json](evidence/api_security/reg_api_security_results.json)) |
| `DEF-FST-003` | Medium | `HR` gọi `DELETE /companies/{id}` trả `200 "Xóa công ty thành công"` nhưng chỉ xóa thành viên cá nhân | **PASS (`REG-05`, `E2E-03`)** — `HR` xóa bị chặn `403`; thêm endpoint `/leave` cho `HR` (`200`); `MAIN_HR` xóa công ty (`200`) sau khi dọn bộ đệm Persistence Context ([reg_api_security_results.json](evidence/api_security/reg_api_security_results.json)) |
| `DEF-FST-004` | Low | `GET /api/v1/companies` trả `List` không phân trang | **PASS (`REG-06`, `PUB-03`)** — Hỗ trợ `page`/`size`/`keyword`, đọc chuẩn cả `VIA_DTO` `page.totalElements` trên UI `/companies` ([companies_paginated_after.png](evidence/browser/companies_paginated_after.png)) |
| `DEF-FST-005` | Low | `/candidate/recommendations` còn 3 điều khiển thiếu `<label>`/`aria-label` | **PASS (`REG-07`, `UI-04`)** — `0` phần tử thiếu nhãn trên toàn bộ **19/19 route × 6 viewport**; phím `Tab` focus chuẩn ([recommendations_a11y_after.png](evidence/browser/recommendations_a11y_after.png)) |
| `DEF-FST-007` | Low | Ngăn chi tiết Admin lộ chuỗi `"Mức phân loại gốc Hybrid V6"`; ứng viên chưa có hồ sơ dùng CV người khác trả `400` | **PASS (`REG-08`, `E2E-04`, `CAND-05`)** — Đổi sang thuật ngữ tiếng Việt rõ ràng; nộp CV người khác trả đồng nhất HTTP `403` dù có hay chưa có hồ sơ ([admin_drawer_risky_after.png](evidence/browser/admin_drawer_risky_after.png)) |
| `DEF-FST-008` | Low | Bundle Vite `978.24 kB > 500 kB` & phụ thuộc CDN ngoài khi offline | **Chấp nhận chưa xử lý** (`980.70 kB`, `0` console error trong phiên chạy có mạng) — Giữ nguyên theo chỉ đạo không sửa ngoài phạm vi ([frontend_test_build.txt](evidence/automated/frontend_test_build.txt)) |
