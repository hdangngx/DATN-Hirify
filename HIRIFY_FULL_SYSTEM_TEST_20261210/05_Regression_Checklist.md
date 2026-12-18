# 05. Danh sách Kiểm thử Hồi quy sau Sửa lỗi (Regression Checklist)

Tài liệu này dùng để kiểm tra lại toàn bộ các khu vực bị tác động sau khi đội phát triển khắc phục 8 lỗi đã ghi nhận trong [04_Defect_Report.md](04_Defect_Report.md).

| ID Hồi quy | Liên kết Lỗi | Nội dung cần kiểm thử lại | Điều kiện Đạt (Pass Criteria) |
| --- | --- | --- | --- |
| `REG-01` | `DEF-FST-001` | Chạy `dataset/sql/seed_hirify_dataset_postgres.sql` trên PostgreSQL trống mới khởi tạo bằng Docker Backend | Toàn bộ 17 bảng dữ liệu mẫu chèn thành công, **0 lỗi SQL**, thứ tự `roles` khớp với backend và số liệu đăng nhập tài khoản mẫu hoạt động bình thường |
| `REG-02` | `DEF-FST-006` | Dùng `ThreadPoolExecutor(10)` bắn đồng thời 10 yêu cầu `POST /api/v1/applications/apply` cho cùng 1 cặp `(candidate, job)` | Chỉ tối đa **1** yêu cầu thành công (`200`), 9 yêu cầu còn lại trả `400`/`409`, bảng `applications` chỉ có **1 bản ghi** |
| `REG-03` | `DEF-FST-006` | Kiểm tra lại toàn bộ luồng ứng tuyển đơn lẻ (`CAND-05`), ứng tuyển tin đã đóng và thống kê số lượng đơn ở Dashboard NTD/Admin | Chức năng ứng tuyển bình thường không bị regression; số liệu Dashboard khớp chính xác |
| `REG-04` | `DEF-FST-002` | Tạo thêm công ty `PENDING` và `REJECTED`, gọi `GET /api/v1/home/stats` và kiểm tra trang chủ `/` | Trường `companies` chỉ đếm các doanh nghiệp có trạng thái `APPROVED`, khớp với `SELECT COUNT(*) FROM companies WHERE status='APPROVED'` |
| `REG-05` | `DEF-FST-003` | Dùng tài khoản `HR` thường gọi `DELETE /api/v1/recruiter/companies/{id}`; dùng `MAIN_HR` gọi xóa công ty; kiểm tra luồng rời công ty mới (nếu tách endpoint) | `HR` thường bị từ chối `403` trên endpoint xóa công ty; thông điệp API khớp hoàn toàn với hành động thực tế trong DB |
| `REG-06` | `DEF-FST-004` | Gọi `GET /api/v1/companies` với tham số phân trang (nếu bổ sung) và kiểm tra giao diện `/companies` trên Chrome | Danh sách doanh nghiệp công khai hiển thị đúng, hỗ trợ tìm kiếm/phân trang không gãy API frontend |
| `REG-07` | `DEF-FST-005` | Chạy lại audit DOM Chrome trên `/candidate/recommendations` ở 6 viewport | `unlabeledInputs = 0` trên toàn bộ **19/19 route** |
| `REG-08` | `DEF-FST-007` | Mở ngăn chi tiết kiểm duyệt ở `/admin/jobs` và thử nộp CV người khác bởi ứng viên mới/đã có hồ sơ | Ngăn chi tiết không còn chuỗi tên phiên bản nội bộ; hành vi chặn dùng CV người khác trả mã lỗi nhất quán |
| `REG-09` | `DEF-FST-008` | Chạy `cd hirify-frontend && npm run build` và duyệt tất cả route trong điều kiện tắt CDN ngoài (nếu self-host font) | Không còn chunk JS vượt `500 kB` (hoặc giảm rõ rệt nhờ code-splitting); `console.error = 0` |
| `REG-10` | Toàn hệ thống | Chạy lại toàn bộ bộ test tự động: `mvn test`, `npm test`, `pytest` và `E2E-01`..`E2E-05` | 100% unit/integration/E2E test đạt trước khi merge và nghiệm thu |
