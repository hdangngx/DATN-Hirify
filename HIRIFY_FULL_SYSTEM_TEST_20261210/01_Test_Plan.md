# 01. Kế hoạch Kiểm thử Toàn diện Hệ thống (Test Plan)

## 1. Mục tiêu và Phạm vi Kiểm thử
- **Dự án:** Hệ thống Cổng thông tin Việc làm và Tuyển dụng Thông minh **Hirify**.
- **Nhánh thực hiện:** `test/full-system-testing-20261210` (tách từ `main` để kiểm thử cô lập, không chỉnh sửa mã nguồn sản phẩm).
- **Mục tiêu:** Đánh giá toàn diện tính đúng đắn chức năng, luồng nghiệp vụ đa vai trò, bảo mật, giao diện/trải nghiệm người dùng (UI/UX), cơ sở dữ liệu, dịch vụ AI/Học máy, hiệu năng và khả năng tự phục hồi của hệ thống trước khi nghiệm thu đồ án tốt nghiệp.
- **Phạm vi:**
  1. Môi trường triển khai Docker Compose (`frontend`, `backend`, `ml-v6`, `postgres`, `redis`).
  2. Khu vực công khai (`/`, `/jobs`, `/jobs/:id`, `/companies`, `/companies/:id`, `/about`, `/terms`, `/privacy`, `/404`).
  3. Xác thực, vòng đời OTP qua Redis, JWT, Refresh Token, khóa tài khoản và phân quyền RBAC (`ROLE_CANDIDATE`, `ROLE_RECRUITER`, `ROLE_ADMIN`, `MAIN_HR`/`HR`).
  4. Phân hệ Ứng viên, Nhà tuyển dụng và Quản trị viên.
  5. Toàn bộ chức năng AI & Học máy: Chatbot tư vấn nghề nghiệp (Google Gemini API + SSE streaming), Phân tích CV PDF (Apache PDFBox/Tika + Gemini), Gợi ý & Xếp hạng (công thức 5 tiêu chí), và Phát hiện tin tuyển dụng có dấu hiệu rủi ro (XLM-RoBERTa với Sliding Window + Bộ quy tắc R01–R08).
  6. 5 luồng nghiệp vụ End-to-End đa vai trò trên trình duyệt Chrome thực tế.
  7. Kiểm toán giao diện trên 6 kích thước màn hình (`375px`, `390px`, `768px`, `1024px`, `1440px`, `1920px`).
  8. Kiểm thử bảo mật (IDOR, SQL Injection, XSS, Path Traversal, JWT giả mạo/`alg:none`, Mass Assignment, CORS, Rate Limiting, lộ bí mật trên bundle).
  9. Kiểm thử hiệu năng, tải đồng thời, gián đoạn Redis/PostgreSQL và các bộ kiểm thử tự động (JUnit/MockMvc, Node test/Vite build, Pytest, Playwright).

## 2. Môi trường Kiểm thử Cô lập
Để bảo toàn tuyệt đối dữ liệu hiện hữu trên hệ thống chính (`datn-hirify`: 78 tin tuyển dụng, 44 tài khoản), toàn bộ quá trình kiểm thử động được triển khai trên một Docker Compose project cô lập hoàn toàn:
- **Project Name:** `hirify-fst` (`HIRIFY_CONTAINER_PREFIX=hirify-fst`)
- **Cổng ánh xạ cô lập:** Frontend Nginx `25173`, Backend Spring Boot `28080`, ML FastAPI `28006`, PostgreSQL 16 `25432`, Redis 7 `26379`.
- **Volume riêng:** Sử dụng PostgreSQL và Redis volume riêng của project `hirify-fst`, được dọn sạch (`docker compose -p hirify-fst down -v`) sau khi thu thập đầy đủ bằng chứng.

## 3. Phân loại Cấp độ Kiểm thử
| Loại kiểm thử | Phương pháp & Công cụ | Phạm vi áp dụng |
| --- | --- | --- |
| **Unit Test** | JUnit 5, Mockito (`mvn test`), Node `--test`, Pytest | Service/Util Backend, Logic Frontend (`tests/*.test.js`), Quy tắc R01–R08 & Sliding Window ML |
| **Integration Test** | `@SpringBootTest` / MockMvc, FastAPI `TestClient` | Controller–Service–Security Backend, Hợp đồng `/health` & `/v6/analyze` của dịch vụ ML |
| **API & DB Test** | Python `requests` + truy vấn trực tiếp PostgreSQL & Redis | Kiểm tra HTTP status, payload, ràng buộc DB, khóa ngoại, đồng bộ bộ đếm và TTL Redis |
| **System Test** | Docker Compose 5 container, `CLIENT PAUSE`, `docker restart/stop` | Khởi tạo DB, persistence sau restart, chịu lỗi khi Redis/PostgreSQL/ML gián đoạn |
| **End-to-End & UI Test** | Google Chrome Headless (Playwright/CDP) trên 6 viewport | 5 luồng nghiệp vụ đa vai trò và 114 lượt kiểm toán responsive/accessibility |
| **Performance Test** | Python `time.perf_counter()`, `ThreadPoolExecutor` (5–15 luồng) | Đo `p50`/`p95`/`max` API, tốc độ suy luận ML ngắn/dài và đồng thời |

## 4. Tuyên bố Minh bạch về Dịch vụ Bên ngoài & Dữ liệu
- **Google Gemini API (`AI-01`..`AI-05`, `E2E-05`, `PERF-01`):** Sử dụng **API thật (Live Gemini API)** thông qua biến môi trường runtime không lưu trữ trên đĩa và không commit lên Git.
- **Mô hình XLM-RoBERTa (`AI-06`..`AI-08`, `E2E-01`, `E2E-04`, `PERF-02`, `PERF-03`):** Chạy **suy luận thật trên CPU** với trọng số đã huấn luyện được mount trực tiếp vào container `hirify-fst-ml-v6` (ngưỡng phân loại `0.03`, cửa sổ trượt `512/128`).
- **Dịch vụ Email (SMTP):** Không gửi email ra ngoài mạng; mã OTP đăng ký và quên mật khẩu được sinh bởi backend, lưu trong Redis (`hirify-fst-redis`) và đọc trực tiếp từ Redis cô lập để xác thực luồng OTP.
- **Giới hạn môi trường (`AUTO-05`):** Máy kiểm thử cục bộ (macOS) không cài `redis-server` native ngoài Docker nên script E2E cục bộ cũ [scripts/e2e/run.sh](file:///Users/hdangngx/%C4%90%E1%BB%92%20%C3%81N%20T%E1%BB%90T%20NGHI%E1%BB%86P/DATN-Hirify/scripts/e2e/run.sh) được ghi nhận `SKIPPED (ENV-NOTE-01)` và thay thế bằng kịch bản Chrome End-to-End chạy trực tiếp trên Docker stack (`E2E-01`..`E2E-05`).
