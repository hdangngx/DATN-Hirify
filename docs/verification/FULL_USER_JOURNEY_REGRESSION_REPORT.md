# STEP 9.7.1 – FULL USER JOURNEY REGRESSION REPORT

**Ngày kiểm thử:** 2026-11-28  
**Worktree được sửa & kiểm thử:** `/Users/hdangngx/Desktop/ACA/ĐỒ ÁN TỐT NGHIỆP/DATN-Hirify-ml-hybrid` (branch `feature/ml-hybrid-moderation`)  
**Worktree gốc (chỉ đọc, không chỉnh sửa):** `/Users/hdangngx/Desktop/ACA/ĐỒ ÁN TỐT NGHIỆP/DATN-Hirify` (branch `feature/p35a-phobert-readiness`, commit `ba24f70`)

---

## 1. Xác định môi trường cổng 5173 & nguyên nhân gốc lỗi trang trắng

### Kết quả kiểm tra tiến trình thực tế (`lsof` & `ps`)
- **Frontend `http://localhost:5173` (PID `70867`):** chạy Vite từ worktree gốc `/Users/hdangngx/Desktop/ACA/ĐỒ ÁN TỐT NGHIỆP/DATN-Hirify/hirify-frontend` (`ba24f70`), **không phải** `DATN-Hirify-ml-hybrid`.
- **Backend `http://localhost:8080` (PID `70830`):** chạy `spring-boot:run` từ `/Users/hdangngx/Desktop/ACA/ĐỒ ÁN TỐT NGHIỆP/DATN-Hirify/hirify-backend`.
- **Database kết nối trên `:8080`:** `jobportal_seed_test`.
- **FastAPI `127.0.0.1:8001` (PID `4423`):** `uvicorn app:app`.

### Nguyên nhân gốc của lỗi trang trắng tại `http://localhost:5173/recruiter/jobs/new`
Khi tái hiện trực tiếp trong Chrome Playwright trên `:5173` với phiên `ROLE_RECRUITER`, `<div id="root">` bị unmount hoàn toàn (`rootLen: 0`, `bodyText: ""`) kèm `pageerror`:

```
ReferenceError: isApproved is not defined
```

Đối chiếu mã nguồn `DATN-Hirify/hirify-frontend/src/pages/recruiter/JobForm.jsx` (dòng 54–198) với `DATN-Hirify-ml-hybrid/hirify-frontend/src/pages/recruiter/JobForm.jsx`:
1. Trên **worktree gốc (`DATN-Hirify`)**, `RecruiterJobForm` render `<CompanyJobForm key={...} selectedCompany={selectedCompany} id={id} />` nhưng **quên truyền prop `isApproved` và `reload`**, đồng thời trong `CompanyJobForm` lại gọi `setCompany(selectedCompany || null)`, `if (!isApproved)`, và `<CompanyApprovalGuard reload={reload} />` -> gây `ReferenceError` ngay pha render.
2. Trên **worktree `DATN-Hirify-ml-hybrid`**, `JobForm.jsx` **đã có bản vá sẵn** truyền đủ `selectedCompany`, `isApproved`, `reload`, kiểm tra `companyLoading` và bỏ `setCompany`. Tuy nhiên, cả hai worktree trước đó đều **chưa có React Error Boundary** tại `main.jsx` và `<Outlet />` của `DashboardLayout.jsx`, nên bất kỳ lỗi render nào ở component con đều làm sập toàn trang thành trang trắng.

---

## 2. Các lỗi bổ sung phát hiện trong quá trình kiểm thử toàn trình & tệp đã sửa (trên `DATN-Hirify-ml-hybrid`)

Không sửa worktree gốc `DATN-Hirify`. Trên `DATN-Hirify-ml-hybrid`, đã bổ sung và khắc phục:

1. **Bổ sung React Error Boundary toàn cục & theo từng route workspace:**
   - Tạo [ErrorBoundary.jsx](../../hirify-frontend/src/components/ErrorBoundary.jsx) và helper [errorBoundary.js](../../hirify-frontend/src/utils/errorBoundary.js) (tự động reset khi đổi route qua `resetKey`, hiển thị UI khôi phục tiếng Việt thay vì trang trắng).
   - Bọc `<App />` trong [main.jsx](../../hirify-frontend/src/main.jsx) (`scope="global"`).
   - Bọc `<Outlet />` trong [DashboardLayout.jsx](../../hirify-frontend/src/layouts/DashboardLayout.jsx) (`scope="page"`, `resetKey={location.pathname}`).
2. **Sửa lỗi HTTP 404 console khi ứng viên mới vào `/candidate` (`ApplicationServiceImpl.getMyApplications`):**
   - Trong [ApplicationServiceImpl.java](../../hirify-backend/src/main/java/com/example/jobportal/service/impl/ApplicationServiceImpl.java), ứng viên mới chưa tạo `candidate_profiles` khi vào Dashboard `/candidate` gọi `GET /api/v1/applications/my-applications?page=0&size=5` bị ném `ResourceNotFoundException` (`404`). Đã sửa trả về `Page.empty(pageable)` hợp lệ khi chưa có `CandidateInfo`.
3. **Sửa nút thao tác sai trạng thái trên tin `REJECTED` (`RecruiterJobs`):**
   - Trong [Jobs.jsx](../../hirify-frontend/src/pages/recruiter/Jobs.jsx), ẩn nút `Đóng tin` đối với tin đang ở trạng thái `REJECTED` (chỉ hiện `Đóng tin` cho `PUBLISHED`, `DRAFT`, `PENDING_APPROVAL` và `Mở lại` cho `CLOSED`), tránh gọi `close` lên tin bị từ chối gây lỗi `400 BadRequestException`.
4. **Kiểm thử hồi quy bổ sung:**
   - [ApplicationServiceMyAppsRegressionTest.java](../../hirify-backend/src/test/java/com/example/jobportal/service/impl/ApplicationServiceMyAppsRegressionTest.java)
   - [errorBoundary.test.js](../../hirify-frontend/tests/errorBoundary.test.js)

---

## 3. Kết quả kiểm thử hồi quy (`jobportal_ml_test` + `:8082` + `:8001` + `:5174`)

### A. Kiểm tra route, reload (`F5`), điều hướng & phân quyền (Playwright Chrome `1440x900`)
- **Deep link chưa đăng nhập -> Đăng nhập -> Khôi phục URL:** truy cập trực tiếp `/recruiter/jobs/new` chuyển hướng về `/login`, sau khi Recruiter đăng nhập tự động quay lại `/recruiter/jobs/new` và hiển thị form `"Đăng tin tuyển dụng mới"` đầy đủ (`step971-recruiter-job-new-1440.png`).
- **Tất cả 8 route Recruiter (`/recruiter`, `/recruiter/company`, `/recruiter/jobs`, `/recruiter/jobs/new`, `/recruiter/applications`, `/recruiter/statistics`, `/recruiter/recommendations`, `/recruiter/ai`):** tải giao diện đầy đủ và giữ nguyên route khi reload (`F5`).
- **Tất cả 7 route Admin (`/admin`, `/admin/users`, `/admin/companies`, `/admin/jobs`, `/admin/categories`, `/admin/skills`, `/admin/chat-logs`):** tải đầy đủ và giữ nguyên route khi reload (`F5`).
- **Tất cả 7 route Candidate (`/candidate`, `/candidate/profile`, `/candidate/cv`, `/candidate/applications`, `/candidate/saved`, `/candidate/recommendations`, `/candidate/ai`):** tải đầy đủ và giữ nguyên route khi reload (`F5`), không còn lỗi `404` trên `/candidate`.
- **Cross-role guard:** Recruiter vào `/admin/jobs` tự chuyển về `/recruiter`; Candidate vào `/recruiter/jobs/new` tự chuyển về `/candidate`.

### B. Quy trình nghiệp vụ đầy đủ qua giao diện thật (UI End-to-End)
1. **Luồng Happy Path:**
   - Recruiter đăng nhập qua `/login` -> mở `Tin tuyển dụng` -> `Đăng tin mới` -> nhập liệu và bấm `Đăng tin` -> hiển thị tin mới với trạng thái `Chờ duyệt`.
   - Worker nền tự động xử lý xong hàng đợi Hybrid qua FastAPI `:8001`.
   - Admin đăng nhập -> mở `/admin/jobs` -> mở drawer kiểm duyệt xem đầy đủ 4 lớp: `Nhóm 1 (XLM-R)`, `Nhóm 2 (R01–R06)`, `Nhóm 3 (R07/R08)`, `Nhóm 4 (Heuristic Scanner)` (`step971-admin-drawer-1440.png`) -> bấm `Phê duyệt tin` -> nhận thông báo `"Đã phê duyệt tin tuyển dụng thành công."`.
   - Candidate đăng nhập -> vào `/candidate/cv` tải lên file PDF thật -> vào `/jobs` tìm theo từ khóa -> mở trang chi tiết `/jobs/:id` -> bấm `Ứng tuyển ngay` -> chọn CV, nhập lời nhắn, bấm `Xác nhận ứng tuyển` (`step971-candidate-applied-1440.png`) -> kiểm tra hồ sơ hiển thị trong `/candidate/applications`.
   - Recruiter đăng xuất và đăng nhập lại -> vào `/recruiter/applications` xác nhận nhìn thấy đơn ứng tuyển của Candidate (`Step971 Candidate` ứng tuyển đúng tin vừa duyệt).
2. **Luồng Admin từ chối -> Recruiter sửa & gửi duyệt lại:**
   - Recruiter tạo tin chứa dấu hiệu đặt cọc qua `/recruiter/jobs/new` UI.
   - Admin xem drawer, bấm `Từ chối`, nhập lý do từ chối và xác nhận (`"Đã từ chối tin tuyển dụng."`).
   - Recruiter vào `/recruiter/jobs` thấy badge `Từ chối` (không hiện nút `Đóng tin` sai ngữ cảnh) -> bấm `Chỉnh sửa` -> reload `F5` trực tiếp tại `/recruiter/jobs/:id/edit` -> chỉnh sửa nội dung sạch và bấm `Lưu thay đổi` -> tin quay về `Chờ duyệt` -> Admin duyệt lại thành công.
3. **Lỗi runtime / console / network:**
   - `pageErrors`: `0`
   - `consoleErrors`: `0` (bỏ qua `/favicon.ico` trên dev server)
   - `http5xxErrors`: `0`
   - Không có spinner loading vô hạn trên tất cả các trang đã kiểm thử.

### C. Bộ test tự động sau lần sửa cuối cùng
- **Backend (`mvn test` với `HIRIFY_LIVE_AUTOMATION_TEST=true HIRIFY_LIVE_HYBRID_TEST=true HIRIFY_TEST_DB_USER=hdangngx`):** `249/249` test pass (`Failures: 0`, `Errors: 0`, `Skipped: 0`).
- **Frontend (`npm run test:unit`):** `21/21` test pass (`fail: 0`, `skipped: 0`).
- **Frontend build (`npm run build`):** `vite build` thành công (`541ms`).

---

## 4. Ảnh minh chứng

- Trang trắng tái hiện trên worktree gốc `:5173/recruiter/jobs/new` (`ReferenceError: isApproved is not defined`): `step971-5173-blank-bug.png`
- Trang `/recruiter/jobs/new` hoạt động bình thường trên `DATN-Hirify-ml-hybrid`: `step971-recruiter-job-new-1440.png`
- Drawer kiểm duyệt Admin hiển thị đủ XLM-R, `R01–R06`, `R07/R08` và Heuristic Scanner: `step971-admin-drawer-1440.png`
- Modal ứng tuyển thành công của Candidate từ trang chi tiết việc làm: `step971-candidate-applied-1440.png`

---

## 5. Commit mới trên branch `feature/ml-hybrid-moderation`

- `27867f6`: `fix(regression): add ErrorBoundary, empty applications fallback and rejected job action guard`
- Commit tài liệu báo cáo này được tạo ngay sau `27867f6` (không push hoặc merge `main`).

