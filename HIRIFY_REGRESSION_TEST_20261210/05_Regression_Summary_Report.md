# 05. Báo cáo Tổng hợp Kiểm thử Hồi quy & Đánh giá Nghiệm thu (Regression Summary Report)

- **Ngày hoàn thành:** 2026-12-10
- **Nhánh hiện tại:** `fix/system-testing-defects` (chưa merge/push vào `main` theo quy định)
- **Mục tiêu:** Đóng toàn bộ **7 lỗi** thuộc phạm vi khắc phục (`DEF-FST-001` đến `DEF-FST-007`), kiểm thử hồi quy toàn hệ thống trên Docker stack cô lập, giữ nguyên `DEF-FST-008` (ngoại lệ đã chấp nhận) và bảo toàn dữ liệu gốc trong `hirify-postgres`.

---

## 1. Tổng hợp Trạng thái Lỗi

| Nhóm lỗi | Số lượng | Trạng thái sau Hồi quy | Chi tiết |
| --- | ---: | --- | --- |
| **Critical** | 0 | — | Không có |
| **High** | 2 | **Đã xử lý 2/2 (100%)** | `DEF-FST-001` (`934454e`), `DEF-FST-006` (`87158f7`) |
| **Medium** | 2 | **Đã xử lý 2/2 (100%)** | `DEF-FST-002` (`232ddaa`), `DEF-FST-003` (`2f961cd`, `3f3ba5a`) |
| **Low (trong phạm vi sửa)** | 3 | **Đã xử lý 3/3 (100%)** | `DEF-FST-004` (`88b4c72`, `3f3ba5a`), `DEF-FST-005` (`a81af7f`), `DEF-FST-007` (`87fcf83`) |
| **Low (ngoài phạm vi — Chấp nhận)** | 1 | **Chấp nhận chưa xử lý** | `DEF-FST-008` (Bundle JS `980.70 kB > 500 kB` & CDN ngoài khi offline — không cản trở nghiệm thu) |

> **Phát hiện bổ sung đã xử lý triệt để trong quá trình hồi quy:** Lỗi `TransientObjectException` khi `MAIN_HR` xóa doanh nghiệp (`CompanyRecruiterRepository.deleteByCompanyId` thiếu `clearAutomatically = true`) và cách đọc trường phân trang lồng `page.*` của Spring Data `VIA_DTO` trên trang `/companies` (`3f3ba5a`), cùng với việc khôi phục hoàn chỉnh script E2E Docker [scripts/e2e/run.sh](../scripts/e2e/run.sh) đạt `11/11` PASS (`fcf9e7b`, `ed90623`).

---

## 2. Xác nhận Tính Toàn vẹn Môi trường & Dữ liệu

1. **Dữ liệu hiện hữu được bảo toàn 100%:** `hirify-postgres` sau khi dọn dẹp sạch các stack kiểm thử cô lập vẫn giữ nguyên chính xác **`78` việc làm, `44` tài khoản người dùng, `7` đơn ứng tuyển** ([hirify_postgres_integrity.txt](evidence/docker/hirify_postgres_integrity.txt)).
2. **Môi trường kiểm thử sạch sẽ:** Các container tạm `hirify-reg-*` và `hirify-e2e-*` đều đã được dọn (`down -v`), không để lại tài khoản hay dữ liệu rác.
3. **Bảo mật dữ liệu nhạy cảm:** Không commit mật khẩu, API key, JWT hay trọng số mô hình; kiểm tra gói build phục vụ bởi Nginx đạt `CLEAN`.

---

## 3. Đánh giá Mức độ Sẵn sàng Nghiệm thu Hệ thống

- **KẾT LUẬN: HỆ THỐNG ĐẠT TIÊU CHUẨN VÀ SẴN SÀNG NGHIỆM THU.**
- **Cơ sở đánh giá:**
  1. **Không còn bất kỳ lỗi `Critical`, `High` hay `Medium` nào chưa xử lý** (`7/7` lỗi mục tiêu và `2` lỗi phát sinh hồi quy đều đã được sửa, bổ sung unit test và xác minh lại trên API, cơ sở dữ liệu PostgreSQL, Docker và trình duyệt Chrome thật).
  2. **Các quy trình nghiệp vụ cốt lõi hoạt động chính xác và nhất quán:** Đăng ký/OTP Redis, phân quyền 4 vai trò + phân cấp `MAIN_HR` vs `HR`, quản trị doanh nghiệp & tin tuyển dụng qua hàng đợi duyệt thủ công của Admin, ứng tuyển chống trùng lặp kể cả dưới tải đồng thời 20 luồng, lịch phỏng vấn và thông báo real-time.
  3. **Toàn bộ chức năng AI & Học máy vận hành ổn định, đúng nguyên tắc an toàn:** Chatbot Google Gemini + SSE + giới hạn tần suất Redis, phân tích CV đa ngôn ngữ kèm cache, gợi ý/xếp hạng 5 tiêu chí và phân tích rủi ro tin tuyển dụng bằng XLM-RoBERTa (ngưỡng `0.03`, cửa sổ trượt `512/128`, quy tắc `R01`–`R08`, không tự động duyệt/từ chối và không mặc định *An toàn* khi dịch vụ ML gặp sự cố).
  4. **Kiểm thử tự động đạt đồng bộ 100% các bài chạy trong phạm vi:** Backend Maven (`309` test, `0` lỗi), Frontend Unit (`26/26`), dịch vụ ML (`5/5` & `9/9`) và Playwright Docker E2E (`11/11`). Riêng `DEF-FST-008` (kích thước bundle Vite `980.70 kB`) thuộc nhóm tối ưu hiệu năng nâng cao đã được chấp nhận cho giai đoạn tiếp theo.

---

## 4. Danh mục Tài liệu & Bằng chứng trong Thư mục

- [01_Defect_Fix_Report.md](01_Defect_Fix_Report.md) — Chi tiết nguyên nhân gốc, phương án sửa và commit cho từng lỗi.
- [02_Additional_Test_Cases.md](02_Additional_Test_Cases.md) — Danh sách unit test mới và 10 kịch bản hồi quy `REG-01`..`REG-10`.
- [03_Regression_Execution_Report.md](03_Regression_Execution_Report.md) — Kết quả thực thi hồi quy 66 test case, benchmark độ trễ và độ ổn định.
- [04_Before_After_Comparison.md](04_Before_After_Comparison.md) — Bảng đối chiếu trước và sau khi sửa lỗi.
- Thư mục bằng chứng `evidence/`:
  - [automated/](evidence/automated/): `backend_mvn_test.txt`, `frontend_test_build.txt`, `ml_v6_pytest.txt`, `ml_legacy_pytest.txt`, `playwright_docker_e2e.txt`.
  - [docker/](evidence/docker/): `compose_ps.txt`, `compose_ps_after_restart.txt`, `schema_check.txt`, `docker_stats.txt`, `seed_regression.txt`, `hirify_postgres_integrity.txt`.
  - [api_security/](evidence/api_security/): `reg_api_security_results.json`, `reg_ai_ml_results.json`.
  - [performance/](evidence/performance/): `reg_perf_resilience_results.json`, `concurrent_apply_5_10_20.json`.
  - [browser/](evidence/browser/): `reg_browser_e2e_results.json`, `companies_paginated_after.png`, `recommendations_a11y_after.png`, `admin_drawer_risky_after.png`.
