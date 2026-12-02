# Báo cáo Kiểm toán Kỹ thuật Frontend — Hệ thống Hirify (`hirify-frontend`)

**Vai trò thực hiện:** Technical Auditor  
**Ngày kiểm toán:** 2026-12-02  
**Phạm vi:** Toàn bộ mã nguồn tại `hirify-frontend/` trên nhánh `main` tại thời điểm kiểm toán `2026-12-02` (mã nguồn giữ nguyên từ commit `ae5a057` qua commit tài liệu `5abc997`), đối chiếu với Backend API (`hirify-backend`) và các báo cáo kiểm thử (`docs/verification/`, `HIRIFY_TEST_REPORT_FINAL/`).  
**Nguyên tắc:** Chỉ đọc và đối chiếu mã nguồn thực tế; không mặc định có giao diện là đã có đầy đủ backend hoặc dữ liệu thực nghiệm; không chỉnh sửa code.

---

## 1. Framework, Thư viện và Cấu hình Build

Xác minh từ `hirify-frontend/package.json`, `package-lock.json`, `vite.config.js` và `playwright.config.js`:

- **Core UI & Routing:** `react` (`19.3.0`), `react-dom` (`19.3.0`), `react-router` (`8.4.0`).
- **Build & Styling:** `vite` (`8.3.3`), `@vitejs/plugin-react`, `tailwindcss` (`4.3.3`), `@tailwindcss/vite`, `lucide-react` (`1.53.0`).
- **HTTP & Markdown:** `axios` (`1.20.0`), `react-markdown` (`10.1.0`), `remark-gfm` (`4.0.1`).
- **Kiểm thử:** `node --test` (`tests/*.test.js` — 7 tệp unit test), `@playwright/test` (`1.64.1` — `e2e/functional.spec.js`, `e2e/live-ai.spec.js`).
- **Lưu ý cấu hình:** `package.json` khai báo `"latest"` cho các gói chính (`react`, `react-router`, `axios`, `vite`, `tailwindcss`), nên phải dùng `npm ci` theo `package-lock.json` để bảo đảm tái lập phiên bản. `hirify-frontend/README.md` mô tả bản demo cũ (V7, nút Admin demo) không còn khớp với mã nguồn hiện tại.

---

## 2. Cấu trúc Layout, Context và Component dùng chung

- **Điểm khởi tạo (`src/main.jsx` (`hirify-frontend`)):** `StrictMode` -> `ErrorBoundary (scope="global")` -> `BrowserRouter` -> `AuthProvider` -> `App`.
- **Layouts (`src/layouts/`):**
  - `PublicLayout.jsx`: Header điều hướng công khai, menu người dùng đã đăng nhập, footer và `<Outlet />`.
  - `DashboardLayout.jsx`: Sidebar theo từng vai trò (`candidate`, `recruiter`, `admin`), thanh chuyển đổi doanh nghiệp (Recruiter), `NotificationDropdown`, hộp thoại đổi mật khẩu (`DashboardDialog`), thanh tab di động (`mobileTabRoutes`), bọc `<Outlet />` trong `<ErrorBoundary scope="page" resetKey={location.pathname} />`.
- **Route Guards & Context (`src/context/`, `src/components/`):**
  - `AuthContext.jsx`: Khôi phục phiên khi F5 bằng `hirify_access_token` + `GET /auth/me`, cung cấp `login`, `register`, `logout` và các luồng OTP/quên mật khẩu.
  - `CompanyContext.jsx`: Tự nạp `GET /recruiter/companies` cho Recruiter, lưu `companyId` hiện chọn, tính `companyStatus` (`NO_COMPANY` / `PENDING` / `APPROVED` / `REJECTED`) và `isApproved`.
  - `ProtectedRoute.jsx`: Chờ `isAuthLoading`, chưa đăng nhập chuyển về `/login` (kèm `state.from`), sai role chuyển về dashboard tương ứng (`getDashboardPath`).
  - `GuestRoute.jsx`: Nếu đã đăng nhập, tự điều hướng về dashboard theo vai trò.
- **20 Component dùng chung (`src/components/`):** `AIMarkdown`, `AuthStats`, `CareerNetwork`, `CompanyApprovalGuard`, `DashboardDialog`, `EmptyState`, `ErrorBoundary`, `GuestRoute`, `JobCard`, `JobSearchForm`, `Logo`, `Modal`, `NotificationDropdown`, `PageHeader`, `Pagination`, `ProtectedRoute`, `PublicFilterPanel`, `RouteEffects`, `StatCard`, `StatusBadge`.

---

## 3. Quản lý trạng thái đăng nhập và Cách gọi API Backend

### 3.1. Quản lý phiên đăng nhập (`AuthContext.jsx` & `api.js`)
- Token lưu ở `localStorage` (`hirify_access_token`, `hirify_token`, `hirify_refresh_token`, `hirify_user`). *(Rủi ro bảo mật chuẩn trình duyệt: token lưu ở `localStorage` chịu ảnh hưởng nếu có XSS, không phải `HttpOnly` cookie).*
- Khi tải lại trang, `AuthContext` gọi `GET /api/v1/auth/me` để xác thực lại thông tin & trạng thái hoạt động từ backend thay vì chỉ tin `localStorage`.

### 3.2. Tầng gọi API Backend (`src/services/` — 19 tệp)
1. **Axios Client chuẩn (`src/services/api.js` (`hirify-frontend`)):**
   - `baseURL`: `import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'`, `timeout: 30000`.
   - Request interceptor tự gắn `Authorization: Bearer <token>`.
   - Response interceptor bắt `401` (loại trừ các endpoint `/auth/*`), dùng `isRefreshing` + `failedQueue` gọi `POST /auth/refresh` để cấp lại token và chạy lại request lỗi; nếu refresh thất bại thì `clearAllTokens()` và chuyển hướng `/login`.
2. **SSE Streaming (`src/services/chatApi.js` (`hirify-frontend`)):**
   - Riêng `streamMessage` dùng `fetch()` trực tiếp + `response.body.getReader()` (`Accept: text/event-stream`), tự xử lý refresh token khi `401`, `AbortController` để dừng stream, parse từng dòng SSE (`meta`, `chunk`, `error`, `done`) và phát hiện ngắt luồng trước khi nhận `done`.
3. **Đọc tệp CV PDF an toàn (`src/services/resumeFileService.js` (`hirify-frontend`)):**
   - Gọi `/resumes/files/{file}?base64=true` qua Axios (có JWT), giải mã Base64 thành `Blob URL` để mở tab/modal xem PDF, tránh mất header Authorization hoặc bị trình quản lý tải xuống (như IDM) chặn.
4. **Phát hiện lệch hợp đồng ở `adminApi.js`:**
   - `src/services/adminApi.js` (`hirify-frontend`) khai báo sẵn 10 hàm client (`getAnalyticsData`, `getCompanyById`, `updateCompanyStatus`, `getUserById`, `createUser`, `updateUser`, `deleteUser`, `getJobById`, `toggleJobStatus`, `getApplications`) trỏ tới endpoint **không tồn tại** trong `AdminController.java` của backend. Tuy nhiên, kiểm tra toàn bộ `src/pages/admin/*.jsx` cho thấy các màn hình Admin hiện tại **không gọi** 10 hàm thừa này.

---

## 4. Danh mục toàn bộ Màn hình theo Route (`App.jsx`)

### 4.1. Giao diện Công khai & Xác thực (Public & Auth)

| Tên màn hình | Route | Vai trò | Chức năng chính | Component chính | API liên quan | Trạng thái thực tế |
|---|---|---|---|---|---|---|
| Trang chủ | `/` | Public / Tất cả | Thống kê tổng quan, tìm kiếm nhanh, việc làm & công ty nổi bật | `Home.jsx`, `PublicLayout`, `JobSearchForm`, `JobCard`, `CareerNetwork` | `GET /jobs`, `GET /companies`, `GET /home/stats` | **Đã triển khai & có E2E** (`P27E`) |
| Danh sách việc làm | `/jobs` | Public / Tất cả | Tìm kiếm, lọc đa tiêu chí, phân trang | `Jobs.jsx`, `PublicFilterPanel`, `JobSearchForm`, `JobCard`, `Pagination` | `GET /jobs` | **Đã triển khai & có E2E** |
| Chi tiết việc làm | `/jobs/:id` | Public (Lưu/Nộp: Candidate) | Xem JD, lưu tin, chọn CV PDF và nộp đơn ứng tuyển | `JobDetail.jsx`, `Modal`, `JobCard` | `GET /jobs/{id}`, `GET /jobs`, `GET/POST/DELETE /candidate/saved-jobs`, `GET /candidate/resumes`, `POST /applications/apply` | **Đã triển khai & có E2E** (`UI-03`, `FLOW-01`) |
| Danh sách công ty | `/companies` | Public / Tất cả | Tìm kiếm doanh nghiệp đã duyệt | `Companies.jsx`, `Pagination` | `GET /companies` | **Đã triển khai & có kiểm thử** |
| Chi tiết công ty | `/companies/:id` | Public / Tất cả | Thông tin doanh nghiệp và danh sách tin đang tuyển | `CompanyDetail.jsx`, `JobCard`, `Pagination` | `GET /companies/{id}`, `GET /companies/{id}/jobs` | **Đã triển khai & có kiểm thử** |
| Giới thiệu / Điều khoản / Bảo mật | `/about`, `/terms`, `/privacy` | Public | Trang thông tin tĩnh | `InfoPages.jsx` | Không có | **Đã triển khai** (tĩnh) |
| Đăng nhập | `/login` | Guest | Form email/mật khẩu thật, điều hướng theo role / `state.from` | `Login.jsx`, `GuestRoute`, `AuthShell` | `POST /auth/login`, `GET /auth/me` | **Đã triển khai & có E2E** (lưu ý `README` cũ ghi nút Admin demo không còn tồn tại) |
| Đăng ký | `/register` | Guest | Đăng ký `ROLE_CANDIDATE` hoặc `ROLE_RECRUITER`, gửi OTP | `Register.jsx`, `GuestRoute`, `AuthShell` | `POST /auth/register` | **Đã triển khai & có E2E** (`AUTH-01`) |
| Xác thực OTP đăng ký | `/verify-registration` | Guest | Nhập OTP 6 số, gửi lại OTP theo cooldown | `VerifyRegistration.jsx`, `AuthShell` | `POST /auth/verify-registration-otp`, `POST /auth/resend-registration-otp` | **Đã triển khai & có E2E** (`AUTH-01`, SMTP thật ngoài chưa xác minh) |
| Quên mật khẩu | `/forgot-password` | Guest | Gửi OTP -> xác thực OTP -> đặt mật khẩu mới | `ForgotPassword.jsx`, `AuthShell` | `POST /auth/forgot-password`, `/resend-password-otp`, `/verify-otp`, `/reset-password` | **Đã triển khai & có E2E** (`AUTH-02`) |
| Trang không tìm thấy | `/404`, `*` | Tất cả | Fallback 404 | `NotFound.jsx` | Không có | **Đã triển khai** |

### 4.2. Giao diện Ứng viên (Candidate — yêu cầu `ProtectedRoute role="candidate"`)

| Tên màn hình | Route | Vai trò | Chức năng chính | Component chính | API liên quan | Trạng thái thực tế |
|---|---|---|---|---|---|---|
| Tổng quan ứng viên | `/candidate` | Candidate | Tóm tắt mức hoàn thiện hồ sơ, đơn gần đây, việc đã lưu, top gợi ý AI | `candidate/Dashboard.jsx`, `DashboardLayout`, `StatusBadge` | `GET /candidate/profile`, `GET /applications/my-applications`, `GET /candidate/saved-jobs`, `GET /candidate/resumes`, `GET /candidate/recommendations` | **Đã triển khai & có E2E** (đã sửa lỗi 404 cho ứng viên mới ở 9.7.1) |
| Hồ sơ cá nhân | `/candidate/profile` | Candidate | Cập nhật thông tin cá nhân, vị trí mong muốn, năm kinh nghiệm, địa điểm, chọn kỹ năng | `candidate/Profile.jsx` | `GET/PUT /candidate/profile`, `GET /candidate/skills`, `GET /candidate/resumes` | **Đã triển khai & có E2E** |
| Quản lý CV & Hồ sơ AI | `/candidate/cv` | Candidate | Upload CV PDF (`<= 5 MB`), đặt CV mặc định, xem PDF, xóa CV, gọi AI parse CV & auto-fill hồ sơ | `candidate/CV.jsx`, `DashboardFormDialog`, `EmptyState`, `PageHeader` | `GET /candidate/resumes`, `POST /candidate/resumes/upload`, `PUT/DELETE /candidate/resumes/{id}`, `GET /resumes/files/{file}?base64=true`, `POST /candidate/resumes/{id}/parse`, `POST /candidate/profile/auto-fill-from-cv/{resumeId}` | **Đã triển khai một phần:** UI & E2E chạy (`UI-03`, `phase5`), nhưng backend còn `DEF-01` ở tác vụ parse ngầm sau upload và chưa kiểm chứng parse trên toàn bộ 20 CV PDF dataset |
| Việc đã ứng tuyển | `/candidate/applications` | Candidate | Xem lịch sử đơn đã nộp, xem CV đã nộp, xem chi tiết lịch phỏng vấn | `candidate/Applications.jsx`, `DashboardDialog`, `StatusBadge`, `Pagination` | `GET /applications/my-applications`, `GET /applications/{id}/interview`, `GET /resumes/files/...` | **Đã triển khai & có E2E** (`TC-E2E-01`, `FLOW-01`) |
| Việc làm đã lưu | `/candidate/saved` | Candidate | Xem danh sách tin đã lưu, bỏ lưu | `candidate/SavedJobs.jsx`, `JobCard`, `Pagination` | `GET /candidate/saved-jobs`, `GET /jobs/{id}`, `DELETE /candidate/saved-jobs/{id}` | **Đã triển khai & có E2E** (`UI-02` kiểm tra hiển thị lỗi khi mất mạng) |
| Gợi ý việc làm AI | `/candidate/recommendations` | Candidate | Xem danh sách việc làm xếp hạng theo `matchScore`, xem chi tiết 5 điểm thành phần (`50/20/15/10/5`) và `reasons` | `candidate/Recommendations.jsx`, `DashboardDialog`, `PageHeader` | `GET /candidate/recommendations?page=&size=10` | **Đã triển khai một phần:** Hiển thị điểm & lý do từ backend; bộ lọc tìm kiếm/danh mục/điểm tối thiểu chạy **client-side trên trang 10 tin hiện tại**; không gọi endpoint chi tiết `/recommendations/jobs/{jobId}`; phụ thuộc Gemini key cho Tầng 2 (`BOTH`) |
| Trợ lý nghề nghiệp AI | `/candidate/ai` | Candidate | Chat streaming SSE, quản lý phiên hội thoại, dừng stream, sao chép, feedback `GOOD`/`BAD` | `shared/AIChat.jsx`, `AIMarkdown` | `GET/DELETE /chat/sessions*`, `POST /chat/stream`, `POST /chat/messages/{id}/feedback` | **Đã triển khai một phần:** SSE & lưu lịch sử chạy (`LIVE-CHAT`, `LIVE-STREAM`); nếu thiếu Gemini/OpenAI key trả lỗi cấu hình; không đọc danh sách job công khai |

### 4.3. Giao diện Nhà tuyển dụng (Employer / Recruiter — yêu cầu `ProtectedRoute role="recruiter"`)

| Tên màn hình | Route | Vai trò | Chức năng chính | Component chính | API liên quan | Trạng thái thực tế |
|---|---|---|---|---|---|---|
| Tổng quan nhà tuyển dụng | `/recruiter` | Recruiter | Thống kê tin và hồ sơ ứng tuyển của công ty đang chọn | `recruiter/Dashboard.jsx`, `StatCard`, `CompanyApprovalGuard` | `GET /recruiter/companies/{companyId}/jobs`, `GET /applications/companies/{companyId}` | **Đã triển khai & có E2E** (yêu cầu công ty `APPROVED`) |
| Công ty của tôi | `/recruiter/company` | Recruiter | Tạo công ty, sửa thông tin, xóa công ty, tìm & gửi yêu cầu gia nhập công ty khác, duyệt/từ chối/xóa thành viên (`MAIN_HR`) | `recruiter/Company.jsx`, `PageHeader` | `GET/POST /recruiter/companies`, `PUT/DELETE /recruiter/companies/{id}`, `/search`, `/join`, `/members*`, `/join-requests*` | **Đã triển khai & có E2E** (`COMP-01`) |
| Danh sách tin tuyển dụng | `/recruiter/jobs` | Recruiter | Xem tin công ty, đóng tin, mở lại tin (`CLOSED` -> `PENDING_APPROVAL`), xóa tin | `recruiter/Jobs.jsx`, `StatusBadge`, `Pagination`, `CompanyApprovalGuard` | `GET /recruiter/companies/{cId}/jobs`, `PATCH .../close`, `PATCH .../publish`, `DELETE ...` | **Đã triển khai & có E2E** (đã ẩn nút `Đóng tin` với tin `REJECTED` ở bước 9.7.1) |
| Đăng / Sửa tin tuyển dụng | `/recruiter/jobs/new`, `/recruiter/jobs/:id/edit` | Recruiter | Form tạo mới hoặc sửa tin (khi sửa tin quay về `PENDING_APPROVAL`) | `recruiter/JobForm.jsx`, `CompanyApprovalGuard`, `PageHeader` | `GET /recruiter/companies/{cId}/jobs/{jobId}`, `POST/PUT /recruiter/companies/{cId}/jobs*` | **Đã triển khai & có E2E** (đã sửa lỗi `ReferenceError: isApproved` ở bản `main`) |
| Hồ sơ ứng viên | `/recruiter/applications` | Recruiter | Xem danh sách đơn ứng tuyển theo công ty/tin, xem CV PDF, đổi trạng thái (`REVIEWING`/`ACCEPTED`/`REJECTED`...), lên lịch phỏng vấn | `recruiter/Applications.jsx`, `DashboardDialog`, `Pagination`, `CompanyApprovalGuard` | `GET /applications/companies/{cId}`, `PUT .../status`, `POST .../interview`, `GET .../interview`, `GET /resumes/files/...` | **Đã triển khai & có E2E** (`FLOW-01`, `UI-03`) |
| Thống kê tuyển dụng | `/recruiter/statistics` | Recruiter | Tính và hiển thị chỉ số từ dữ liệu tin & đơn ứng tuyển | `recruiter/Statistics.jsx`, `StatCard`, `CompanyApprovalGuard` | `GET /recruiter/companies/{cId}/jobs`, `GET /applications/companies/{cId}` | **Đã triển khai** (tổng hợp client-side từ `collectPages` qua API thật) |
| Gợi ý ứng viên AI | `/recruiter/recommendations` | Recruiter | Chọn công ty/tin (hoặc tất cả tin), xem xếp hạng ứng viên **đã nộp hồ sơ** theo 5 tiêu chí, mở modal xem CV | `recruiter/CandidateRecommendations.jsx`, `CompanyApprovalGuard`, `DashboardDialog` | `GET /recruiter/companies`, `GET /recruiter/companies/{cId}/jobs`, `GET /recruiter/companies/{cId}/[jobs/{jId}/]recommended-candidates`, `GET /resumes/files/...` | **Đã triển khai một phần:** Chỉ xếp hạng ứng viên *đã nộp đơn* (không tìm ứng viên ngoài hệ thống); bộ lọc tên/điểm tối thiểu chạy client-side trên trang hiện tại |
| Trợ lý tuyển dụng AI | `/recruiter/ai` | Recruiter | Chat streaming SSE tư vấn soạn JD, câu hỏi phỏng vấn | `shared/AIChat.jsx`, `AIMarkdown` | `/chat/sessions*`, `/chat/stream`, `/chat/messages/{id}/feedback` | **Đã triển khai một phần** (phụ thuộc API key LLM) |

### 4.4. Giao diện Quản trị viên (Admin — yêu cầu `ProtectedRoute role="admin"`)

| Tên màn hình | Route | Vai trò | Chức năng chính | Component chính | API liên quan | Trạng thái thực tế |
|---|---|---|---|---|---|---|
| Tổng quan quản trị | `/admin` | Admin | Thống kê số lượng user, công ty, việc làm, ứng tuyển, tin chờ duyệt, phiên chat | `admin/Dashboard.jsx`, `PageHeader`, `StatusBadge` | `GET /admin/dashboard/stats`, `GET /admin/users`, `GET /admin/jobs`, `GET /admin/companies` | **Đã triển khai & có E2E** |
| Quản lý người dùng | `/admin/users` | Admin | Danh sách phân trang người dùng, khóa/mở khóa tài khoản (`toggle-status`) | `admin/Users.jsx`, `Pagination`, `StatusBadge`, `EmptyState` | `GET /admin/users`, `PATCH /admin/users/{id}/toggle-status` | **Đã triển khai & có E2E** (`AUTH-02`) |
| Quản lý doanh nghiệp | `/admin/companies` | Admin | Lọc/tìm kiếm, phê duyệt (`APPROVED`), từ chối (`REJECTED` kèm lý do), xóa doanh nghiệp | `admin/Companies.jsx`, `DashboardDialog`, `Pagination`, `StatusBadge` | `GET /admin/companies`, `PATCH /admin/companies/{id}/approve\|reject`, `DELETE /admin/companies/{id}` | **Đã triển khai & có E2E** (`COMP-01`) |
| Kiểm duyệt tin tuyển dụng & Hybrid Drawer | `/admin/jobs` | Admin | 7 thẻ tổng quan hàng đợi kiểm duyệt, lọc theo trạng thái tin/mức ưu tiên (`HIGH`/`ELEVATED`/`STANDARD`)/trạng thái phân tích ML, polling tự động khi có task active; mở Drawer 4 lớp (XLM-R, `R01–R06`, `R07–R08`, Heuristic Scanner), yêu cầu phân tích lại, phê duyệt hoặc từ chối | `admin/Jobs.jsx`, `JobModerationDrawer.jsx`, `CompanyVerificationSection.jsx`, `DeleteDialog.jsx`, `Pagination`, `StatusBadge` | `GET /admin/moderation/jobs/hybrid/summary`, `GET /admin/moderation/jobs/hybrid`, `GET /admin/moderation/jobs/hybrid/{jobId}`, `GET/POST /admin/moderation/jobs/{jobId}/hybrid`, `GET/POST /admin/moderation/jobs/{jobId}/company-verification*`, `PATCH /admin/jobs/{jobId}/approve\|reject`, `DELETE /admin/jobs/{jobId}` | **Đã triển khai & có E2E UI** (`ML_HYBRID_ADMIN_UI_REPORT.md`, `ML_HYBRID_COMPANY_VERIFICATION_REPORT.md`, `FULL_USER_JOURNEY_REGRESSION_REPORT.md`). **Lưu ý:** Khi backend tắt `ML_HYBRID_ENABLED`, drawer hiển thị trạng thái tắt (`DISABLED`); kết quả ML phụ thuộc dịch vụ `:8001` ngoài repo; `R08` mặc định `NOT_EVALUATED` khi thiếu nguồn registry |
| Ngành nghề | `/admin/categories` | Admin | Xem & tìm kiếm thống kê số tin đang tuyển theo 7 mã `JobCategory` (**chế độ chỉ đọc**) | `admin/Categories.jsx`, `EmptyState` | `GET /admin/categories` | **Đã triển khai** (chỉ đọc; khác với kế hoạch PDF cũ đòi CRUD danh mục) |
| Quản lý kỹ năng | `/admin/skills` | Admin | Tìm kiếm, tạo mới, sửa và xóa kỹ năng (`skills`) | `admin/Skills.jsx`, `DashboardDialog`, `Pagination` | `GET/POST /admin/skills`, `PUT/DELETE /admin/skills/{id}` | **Đã triển khai** |
| Nhật ký trò chuyện AI | `/admin/chat-logs` | Admin | Xem danh sách phiên hội thoại & nội dung chi tiết tin nhắn chat của người dùng | `admin/ChatLogs.jsx`, `AIMarkdown`, `DashboardDialog`, `Pagination` | `GET /admin/chat-logs` | **Đã triển khai** (kiểm tra bằng `AdminControllerTest` / UI) |

---

## 5. Tổng hợp các điểm cần lưu ý khi đưa vào báo cáo tốt nghiệp

1. **Không đồng nhất giao diện với chức năng tự động hoàn toàn:**
   - Giao diện `Recommendations` (Candidate, `pages/candidate/Recommendations.jsx`) và `CandidateRecommendations` (Recruiter, `pages/recruiter/CandidateRecommendations.jsx`) hiển thị điểm AI nhưng thực tế ở tầng backend phụ thuộc `AI_MATCHING_STRATEGY` và `GEMINI_API_KEY`; bộ lọc trên giao diện chỉ lọc trên trang hiện tại (10 bản ghi).
   - Giao diện `JobModerationDrawer` hiển thị điểm `XLM-R` (0–100) và `R01–R08`, nhưng trên giao diện đã ghi rõ lưu ý khoa học rằng điểm ML chưa hiệu chỉnh từ mô hình huấn luyện tiếng Anh và dịch vụ `:8001` là tùy chọn ngoài repo.
2. **Tài liệu cũ trong Frontend chưa cập nhật:** `hirify-frontend/README.md` vẫn mô tả bản demo V7 có nút Admin demo tại `/login` — trái ngược với `Login.jsx` hiện tại dùng đăng nhập JWT thật.
3. **Hàm thừa trong `adminApi.js`:** Có 10 method CRUD nâng cao trong `adminApi.js` chưa có endpoint tương ứng tại `AdminController.java` và không được gọi từ giao diện.
4. **Hành vi `AIChat.jsx` cho Quản trị viên:** Dù `AIChat.jsx` có cấu hình giao diện cho `role === 'admin'`, file `src/App.jsx` (`hirify-frontend`) và menu `DashboardLayout.jsx` hiện **chỉ gắn route `/candidate/ai` và `/recruiter/ai`**, chưa mở route `/admin/ai` (Admin chỉ có `/admin/chat-logs` để xem nhật ký).
