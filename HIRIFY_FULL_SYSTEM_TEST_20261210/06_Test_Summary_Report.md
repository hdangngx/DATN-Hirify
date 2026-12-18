# 06. Báo cáo Tổng hợp Kiểm thử Toàn diện (Test Summary Report)

- **Ngày hoàn thành:** 2026-12-10
- **Nhánh kiểm thử:** `test/full-system-testing-20261210` (mô hình hệ thống trên nhánh `main` tại commit gốc kiểm thử)
- **Phạm vi:** 15 phân hệ chức năng & phi chức năng với **66 Test Case** (65 kịch bản được thực thi trực tiếp trên Docker stack cô lập `hirify-fst`, 1 kịch bản `SKIPPED` do môi trường host).

## 1. Bảng Tổng hợp Số lượng Test Case theo từng Phân hệ

| Phân hệ | Tổng TC | PASS | FAIL | BLOCKED | SKIPPED | Tỷ lệ đạt (trên số TC đã chạy) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Môi trường triển khai | 6 | 5 | 1 | 0 | 0 | 83.3% |
| Khu vực công khai | 5 | 4 | 1 | 0 | 0 | 80.0% |
| Xác thực & Phân quyền | 6 | 6 | 0 | 0 | 0 | 100.0% |
| Ứng viên | 6 | 4 | 2 | 0 | 0 | 66.7% |
| Nhà tuyển dụng | 7 | 6 | 1 | 0 | 0 | 85.7% |
| Quản trị viên | 3 | 2 | 1 | 0 | 0 | 66.7% |
| AI & Học máy (Chatbot) | 3 | 3 | 0 | 0 | 0 | 100.0% |
| AI & Học máy (Phân tích CV) | 1 | 1 | 0 | 0 | 0 | 100.0% |
| AI & Học máy (Gợi ý & Xếp hạng) | 1 | 1 | 0 | 0 | 0 | 100.0% |
| AI & Học máy (Phát hiện rủi ro) | 3 | 3 | 0 | 0 | 0 | 100.0% |
| End-to-End (Chrome) | 5 | 5 | 0 | 0 | 0 | 100.0% |
| Giao diện & Trải nghiệm | 5 | 3 | 2 | 0 | 0 | 60.0% |
| Bảo mật | 5 | 5 | 0 | 0 | 0 | 100.0% |
| Hiệu năng & Ổn định | 5 | 4 | 1 | 0 | 0 | 80.0% |
| Kiểm thử tự động | 5 | 4 | 0 | 0 | 1 | 100.0% |
| **Tổng cộng** | **66** | **56** | **9** | **0** | **1** | **86.2% (56/65)** |

> Ghi chú: Tỷ lệ đạt tính trên tổng toàn bộ danh mục (bao gồm 1 case `SKIPPED` do môi trường `AUTO-05`) là **84.8% (56/66)**.

## 2. Danh sách Lỗi theo Mức độ Nghiêm trọng

| Mã lỗi | Mức độ | Phân hệ / TC | Tóm tắt lỗi |
| --- | --- | --- | --- |
| `DEF-FST-001` | **High** | Môi trường (`ENV-04`) | Script `dataset/sql/seed_hirify_dataset_postgres.sql` thất bại trên PostgreSQL mới khởi tạo bằng Hibernate (`roles` sai thứ tự ID, thiếu `created_at` NOT NULL, sai khóa `ON CONFLICT` trên `applications`). |
| `DEF-FST-006` | **High** | Ứng viên (`CAND-06`) | Race condition khi gửi đồng thời 5 request `POST /api/v1/applications/apply` tạo 5 bản ghi trùng lặp trong bảng `applications` do thiếu ràng buộc `UNIQUE (job_id, candidate_id)` ở PostgreSQL. |
| `DEF-FST-002` | **Medium** | Công khai (`PUB-01`) | `GET /api/v1/home/stats` đếm cả doanh nghiệp `PENDING`/`REJECTED` vào số liệu `companies` trên trang chủ. |
| `DEF-FST-003` | **Medium** | Nhà tuyển dụng (`REC-03`) | `HR` thường gọi `DELETE /api/v1/recruiter/companies/{id}` nhận HTTP `200 ("Xóa công ty thành công")` nhưng thực tế chỉ xóa tư cách thành viên cá nhân. |
| `DEF-FST-004` | **Low** | Công khai (`PUB-03`) | `GET /api/v1/companies` chưa hỗ trợ phân trang phía máy chủ như `GET /api/v1/jobs`. |
| `DEF-FST-005` | **Low** | UI/UX (`UI-04`) | Trang `/candidate/recommendations` còn 3 phần tử nhập liệu/chọn lọc thiếu nhãn Accessibility (`<label>`/`aria-label`). |
| `DEF-FST-007` | **Low** | Admin (`ADM-03`) & Ứng viên (`CAND-05`) | Ngăn chi tiết kiểm duyệt còn chuỗi nội bộ `"Mức phân loại gốc Hybrid V6: HIGH"`; trường hợp ứng viên chưa có hồ sơ nộp CV người khác trả HTTP `400` thay vì `403`. |
| `DEF-FST-008` | **Low** | Hiệu năng (`PERF-05`) & UI (`UI-03`) | Bundle JS sản phẩm đạt `978.24 kB` (> ngưỡng cảnh báo `500 kB` của Vite) và phát sinh lỗi console CDN ngoài khi mạng máy test gián đoạn. |

## 3. Đánh giá Mức độ Sẵn sàng trước khi Nghiệm thu

- **Mức độ sẵn sàng hiện tại:** **Đạt có điều kiện (Chưa khuyến nghị nghiệm thu chính thức cho tới khi vá xong 2 lỗi `High` và 2 lỗi `Medium`).**
- **Điểm mạnh đã được chứng minh thực tế:**
  - Kiến trúc Docker Compose 5 thành phần khởi chạy ổn định, sức khỏe dịch vụ tốt, bền vững dữ liệu khi restart và phục hồi tốt khi gián đoạn Redis/PostgreSQL hoặc dừng tạm thời dịch vụ học máy (không mặc định đánh nhãn *An toàn* khi thiếu phân tích ML).
  - Lớp bảo mật và phân quyền RBAC hoạt động chắc chắn (chống IDOR, SQLi, XSS, Path Traversal, JWT giả mạo/`alg:none`, Mass Assignment, khóa tài khoản vô hiệu hóa cả JWT cũ, rate limit Chatbot bằng Redis).
  - Toàn bộ chức năng AI & Học máy (Chatbot Google Gemini đa lượt + SSE, Phân tích CV PDFBox/Tika + Gemini, Gợi ý/Xếp hạng 5 tiêu chí + tự làm mới cache, và XLM-RoBERTa + Sliding Window + Quy tắc R01–R08) hoạt động chính xác với độ trễ tốt (`~300–610ms` suy luận CPU, `p50 < 10ms` cho các API đọc chính).
  - Giao diện tương thích responsive sạch sẽ trên toàn bộ 19 route × 6 kích thước màn hình (`0` tràn ngang, `0` ảnh hỏng, `0` lỗi JS `pageerror`), hỗ trợ đầy đủ 5 luồng End-to-End đa vai trò trên Chrome thực tế.
- **Khuyến nghị trước nghiệm thu:**
  1. **Ưu tiên bắt buộc (High):** Bổ sung ràng buộc duy nhất `(job_id, candidate_id)` trên bảng `applications` và xử lý exception để chặn triệt để trùng lặp khi bấm đúp (`DEF-FST-006`); sửa `seed_hirify_dataset_postgres.sql` để chạy sạch 100% trên database Docker mới (`DEF-FST-001`).
  2. **Ưu tiên quan trọng (Medium):** Lọc theo trạng thái `APPROVED` trong `PublicHomeServiceImpl.getHomeStats()` (`DEF-FST-002`) và tách quyền `MAIN_HR` vs `HR` rõ ràng trên endpoint xóa/rời doanh nghiệp (`DEF-FST-003`).
  3. **Hoàn thiện trải nghiệm (Low):** Chuẩn hóa nhãn hiển thị trong ngăn chi tiết kiểm duyệt (`DEF-FST-007`), bổ sung `aria-label` ở trang gợi ý (`DEF-FST-005`), phân trang `/companies` (`DEF-FST-004`) và code-splitting giảm bundle JS (`DEF-FST-008`).

## 4. Danh mục Tài liệu & Bằng chứng Đính kèm
- [01_Test_Plan.md](01_Test_Plan.md) — Kế hoạch & môi trường kiểm thử cô lập.
- [02_Test_Case_Report.md](02_Test_Case_Report.md) & [02_Test_Case_Report.csv](02_Test_Case_Report.csv) — Chi tiết 66 test case.
- [03_Test_Execution_Report.md](03_Test_Execution_Report.md) — Kết quả thực thi, benchmark hiệu năng và bộ test tự động.
- [04_Defect_Report.md](04_Defect_Report.md) — Chi tiết 8 lỗi và 1 ghi nhận môi trường.
- [05_Regression_Checklist.md](05_Regression_Checklist.md) — Danh sách kiểm thử lại sau sửa lỗi.
- Thư mục bằng chứng `evidence/`: [docker/](evidence/docker/), [api_security/](evidence/api_security/), [browser/](evidence/browser/), [performance/](evidence/performance/), [automated/](evidence/automated/).
