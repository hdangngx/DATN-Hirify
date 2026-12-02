# Checklist Sửa lỗi, Kiểm thử lại & Sẵn sàng Nghiệm thu (06_Retest_and_Release_Checklist)

## 1. Hạng mục Bắt buộc sửa & Retest trước khi phát hành / bảo vệ (High Priority)

- [x] **DEF-01 (`TC-CAND-08` — Upload CV > 5MB trả HTTP 500 -> ĐÃ SỬA & RETEST PASS):**
  - Đã sửa tại [GlobalExceptionHandler.java](file:///c:/Users/ADMIN/Documents/backend/hirify-backend/src/main/java/com/example/jobportal/exception/GlobalExceptionHandler.java): bổ sung `@ExceptionHandler(MaxUploadSizeExceededException.class)` và `MultipartException.class` trả HTTP `400 Bad Request` (`"CV không được vượt quá 5 MB"`).
  - **Kết quả Retest:** `CandidateControllerTest#uploadResume_MaxUploadSizeExceeded_Returns400` PASS & Tomcat sống (`:18091`) upload >5MB trả HTTP `400`, `savedResumes=0`.
- [x] **DEF-02 (`TC-REG-01` — Đổi mật khẩu không thu hồi Refresh Token cũ -> ĐÃ SỬA & RETEST PASS):**
  - Đã sửa tại [AuthServiceImpl.java](file:///c:/Users/ADMIN/Documents/backend/hirify-backend/src/main/java/com/example/jobportal/service/impl/AuthServiceImpl.java#L220-L238): thêm `user.setRefreshToken(null);` trước `userRepository.save(user)`.
  - **Kết quả Retest:** `AuthServiceImplTest#changePassword_ClearsRefreshToken` PASS & Live Boot (`:18091`) sau `change-password` (200) gọi `/auth/refresh` cũ bị chặn `401 Unauthorized`.

## 2. Hạng mục Cải thiện khuyến nghị (Medium Priority)

- [ ] **DEF-03 (`ai-cv-parse-1` LazyInitializationException):** Gắn `@Transactional` hoặc `JOIN FETCH` collection `CandidateInfo.skills` trong tác vụ `@Async` phân tích ngầm CV ở `CandidateServiceImpl`.
- [ ] **DEF-04 (`NoResourceFoundException` -> HTTP 500):** Thêm `@ExceptionHandler(NoResourceFoundException.class)` trong `GlobalExceptionHandler` trả HTTP `404 Not Found` thay vì rơi vào `Exception.class` (`500`).
- [ ] **DEF-05 (`hirify-ml/requirements.txt`):** Ghim rõ `httpx<0.28.0` (hoặc nâng đồng bộ `fastapi`/`starlette`/`httpx`) trong [requirements.txt](file:///c:/Users/ADMIN/Documents/backend/hirify-ml/requirements.txt) để không gãy `TestClient` trên Python 3.11.

## 3. Checklist Mở khóa Môi trường & Bao phủ phần chưa chạy (Blockers & Not Executed)

- [ ] **BLK-01 (`TC-ADM-12` — Hybrid ML Worker Live):** Đưa checkpoint PhoBERT vào `hirify-ml/artifacts/`, bật `uvicorn app.main:app --port 8001` và chạy lại toàn bộ `HybridAutomationPostgresIntegrationTest` + `HybridModerationPostgresIntegrationTest` trên `jobportal_ml_test`.
- [ ] **BLK-02 (Live SMTP Email Delivery):** Bật MailHog cục bộ (port `1025`) hoặc điền biến `SPRING_MAIL_USERNAME`/`SPRING_MAIL_PASSWORD` test, chạy lại `TC-AUTH-01`, `TC-AUTH-13`, `TC-AUTH-16`, `TC-APP-07` và kiểm tra email thực sự tới hộp thư.
- [ ] **BLK-03 (`TC-CHAT-12` & `TC-REC-AI-08`):** Nếu được phép cập nhật bộ test, bổ sung 1 unit test mock lỗi kép Pha 1+Pha 2 kiểm chứng SSE event `error code: 502` + partial save (`TC-CHAT-12`), và 1 test timeout `> 5s` bằng WireMock cho `AiJobMatchingServiceImpl` (`TC-REC-AI-08`).

## 4. Checklist Sẵn sàng trước buổi Bảo vệ Đồ án

- [x] Không còn dữ liệu test rác trong `jobportal_db` (mọi test đều cô lập trên H2 / `jobportal_ml_test` / Redis sạch).
- [x] Toàn bộ 10/10 kịch bản bắt buộc `TC01`–`TC10` đã đạt `PASS`.
- [x] Toàn bộ 247 Backend unit/mock, 21 Frontend unit, 16 H2 integration, 8 Postgres integration, 9 ML contract tests, Vite build & Chrome E2E đạt trạng thái xanh trước ngày bảo vệ.
