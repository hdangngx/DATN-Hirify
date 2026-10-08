# Hirify Frontend

> **Hirify** là giao diện website tuyển dụng trực tuyến, hướng đến ba nhóm người dùng: **Ứng viên (Candidate)**, **Nhà tuyển dụng (Recruiter)** và **Quản trị viên (Admin)**. Dự án có các màn hình tìm việc, quản lý tuyển dụng và mô phỏng trợ lý nghề nghiệp AI.

**Trạng thái hiện tại:** Frontend demo (V7, phiên bản ứng dụng `1.2.0`). Dự án chạy độc lập bằng dữ liệu mẫu; **chưa kết nối backend, cơ sở dữ liệu hay mô hình AI thực tế**.

## 1. Công nghệ sử dụng

| Thành phần | Công nghệ | Mục đích |
| --- | --- | --- |
| UI | React 19, JavaScript (JSX) | Xây dựng giao diện theo component |
| Build & development | Vite 8 | Development server, build production |
| Styling | Tailwind CSS 4, CSS | Responsive UI và bộ màu Jade |
| Routing | React Router 8 | Điều hướng và phân chia màn hình theo vai trò |
| HTTP client | Axios | Chuẩn bị sẵn client cho REST API |
| Icon | Lucide React | Hệ thống icon giao diện |
| Quản lý dữ liệu demo | React Context, `useState`, `mockData.js` | Trạng thái đăng nhập giả lập và dữ liệu hiển thị |

> Phiên bản trên được đọc từ `package-lock.json` đi kèm mã nguồn; các dependency trong `package.json` hiện khai báo `latest`. Khi cài đặt nên dùng `npm ci` để bám theo lockfile.

## 2. Các màn hình và chức năng hiện có

### Khu vực công khai

- **Trang chủ:** giới thiệu nền tảng, công việc nổi bật, nhóm ngành nghề, doanh nghiệp và liên kết đến các tính năng dành cho ứng viên.
- **Danh sách việc làm:** tìm kiếm trên dữ liệu mẫu theo từ khóa (tên vị trí, công ty, kỹ năng), địa điểm và ngành nghề; cập nhật query string trên URL.
- **Chi tiết việc làm:** mô tả công việc, yêu cầu, quyền lợi, kỹ năng, thông tin tuyển dụng và modal ứng tuyển demo.
- **Danh sách & chi tiết công ty:** hiển thị doanh nghiệp mẫu và các tin liên quan.
- **Đăng nhập / đăng ký:** màn hình biểu mẫu và chọn vai trò Candidate hoặc Recruiter; có nút truy cập Admin demo.
- **Trang 404:** hiển thị khi truy cập đường dẫn không khớp route.

**Lưu ý:** Bộ lọc hình thức làm việc, mức lương, lựa chọn sắp xếp, ô tìm công ty và một số nút như lưu việc/theo dõi công ty mới có giao diện, chưa có logic xử lý tương ứng.

### Candidate – Ứng viên

| Màn hình | Nội dung |
| --- | --- |
| Dashboard | Tổng quan hồ sơ, đơn ứng tuyển và việc làm gợi ý từ dữ liệu mẫu |
| Profile | Giao diện thông tin cá nhân, kỹ năng, kinh nghiệm và học vấn |
| CV | Danh sách CV mẫu, khu vực tải CV và chỉ số hồ sơ |
| Applications | Danh sách hồ sơ đã ứng tuyển cùng trạng thái tuyển dụng |
| Saved Jobs | Danh sách việc làm đã lưu mẫu |
| Recommendations | Danh sách việc làm gợi ý với điểm phù hợp và lý do có sẵn |
| AI Chat | Giao diện hội thoại; gửi câu hỏi và nhận phản hồi demo cố định |

### Recruiter – Nhà tuyển dụng

| Màn hình | Nội dung |
| --- | --- |
| Dashboard | Tổng quan tuyển dụng, ứng viên gần đây và chỉ số minh họa |
| Company | Biểu mẫu hồ sơ doanh nghiệp |
| Jobs | Danh sách tin tuyển dụng, liên kết xem chi tiết và sửa tin |
| Job Form | Biểu mẫu tạo/sửa tin tuyển dụng từ dữ liệu mẫu |
| Applications | Danh sách ứng viên và thao tác đổi trạng thái hồ sơ trên state của trang |
| Statistics | Dashboard thống kê, biểu đồ cột và tỷ lệ minh họa |

### Admin – Quản trị viên

| Màn hình | Nội dung |
| --- | --- |
| Dashboard | Tổng quan người dùng, công ty, tin tuyển dụng, chatbot và trạng thái dịch vụ mô phỏng |
| Users | Danh sách người dùng và giao diện thao tác quản lý |
| Companies | Danh sách công ty và giao diện xác minh |
| Jobs | Danh sách tin tuyển dụng và giao diện duyệt/ẩn |
| Categories | Danh mục ngành nghề và giao diện thêm/sửa/xóa |
| Chat Logs | Danh sách phiên hội thoại mẫu và nút xem phiên |

**Phân biệt UI với nghiệp vụ:** Phần lớn các nút chỉnh sửa, lưu, tải tệp, phê duyệt, quản trị và tìm kiếm trong các dashboard chưa kết nối xử lý lưu trữ. Riêng thay đổi trạng thái ứng viên ở màn hình Recruiter Applications có cập nhật React state tạm thời và sẽ mất khi tải lại trang.

## 3. Cài đặt và chạy local

### Yêu cầu

- **Node.js 22.22.0 trở lên** (khuyến nghị Node.js 22 phiên bản mới hoặc phiên bản mới hơn đáp ứng yêu cầu của dependency).
- npm đi kèm Node.js.

> Phiên bản React Router được khóa trong `package-lock.json` yêu cầu Node.js `>=22.22.0`; phiên bản Node thấp hơn có thể gặp lỗi cài đặt hoặc chạy dự án.

### Bước 1 – Mở thư mục frontend

Giải nén source code, mở terminal tại thư mục chứa `package.json`:

```bash
cd hirify-frontend-v7
```

### Bước 2 – Cài đặt dependencies

```bash
npm ci
```

Nếu phát triển có chủ đích thay đổi dependencies, có thể dùng `npm install` và commit lại `package-lock.json` tương ứng.

### Bước 3 – Chạy development server

```bash
npm run dev
```

Mở trình duyệt tại:

```text
http://localhost:5173
```

Port `5173` được cấu hình trong `vite.config.js` (Vite có thể chọn port khác nếu port này đã được sử dụng).

### Bước 4 – Build production

```bash
npm run build
```

Kết quả build nằm trong thư mục `dist/`.

Để xem bản build trong môi trường preview:

```bash
npm run preview
```

> Khi triển khai SPA lên hosting, cần cấu hình fallback về `index.html` cho các đường dẫn được React Router xử lý, ví dụ `/jobs/1` hoặc `/candidate/profile`.

### Scripts

| Lệnh | Chức năng |
| --- | --- |
| `npm run dev` | Khởi chạy Vite development server |
| `npm run build` | Tạo bản build production |
| `npm run preview` | Chạy preview cho bản build |

Source hiện chưa khai báo script test, lint hoặc typecheck trong `package.json`.

## 4. Tài khoản demo

| Vai trò | Email hiển thị sẵn trên trang đăng nhập | Truy cập |
| --- | --- | --- |
| Candidate | `candidate@hirify.vn` | Chọn **Ứng viên** → **Đăng nhập** |
| Recruiter | `recruiter@hirify.vn` | Chọn **Nhà tuyển dụng** → **Đăng nhập** |
| Admin | `admin@hirify.vn` (trong dữ liệu mẫu) | Chọn **Mở tài khoản Admin demo** |

Giao diện đăng nhập điền sẵn mật khẩu mẫu `12345678` cho Candidate/Recruiter.

**Quan trọng:** Đây không phải tài khoản được xác thực từ server. Form đăng nhập hiện gọi `login(role)` trong `AuthContext.jsx` mà **không kiểm tra email/mật khẩu**. Form đăng ký cũng chỉ chọn tài khoản demo theo vai trò, **chưa tạo người dùng mới**.

Phiên đăng nhập demo lưu trong trình duyệt bằng:

```text
localStorage:
  hirify_user
  hirify_token = "demo-jwt-token"
```

`demo-jwt-token` chỉ là chuỗi minh họa, **không phải JWT thật**. Không dùng cơ chế đăng nhập/kiểm tra role trên frontend này như một biện pháp bảo mật production.

## 5. Cấu trúc thư mục

```text
hirify-frontend-v7/
├── index.html                   # HTML entry
├── package.json                 # Dependencies và npm scripts
├── package-lock.json            # Dependency lockfile
├── vite.config.js               # React, Tailwind plugin; dev server port
├── .env.example                 # Ví dụ biến môi trường API
├── .gitignore
├── public/                      # Thư mục public (chưa có asset trong bản ZIP)
└── src/
    ├── main.jsx                # React root, BrowserRouter, AuthProvider
    ├── App.jsx                 # Định nghĩa toàn bộ routes
    ├── index.css               # Tailwind 4, theme Jade, global styles
    ├── components/             # UI components dùng chung
    │   ├── EmptyState.jsx
    │   ├── JobCard.jsx
    │   ├── Logo.jsx
    │   ├── Modal.jsx
    │   ├── PageHeader.jsx
    │   ├── ProtectedRoute.jsx
    │   ├── RouteEffects.jsx
    │   ├── StatCard.jsx
    │   └── StatusBadge.jsx
    ├── context/
    │   └── AuthContext.jsx      # Auth demo bằng React Context/localStorage
    ├── data/
    │   └── mockData.js         # Jobs, companies, categories, applications...
    ├── layouts/
    │   ├── PublicLayout.jsx    # Header/footer website công khai
    │   └── DashboardLayout.jsx # Sidebar/header theo role
    ├── services/
    │   └── api.js              # Axios instance, interceptors (chưa sử dụng)
    ├── utils/
    │   └── status.js           # Cấu hình nhãn/màu trạng thái ứng tuyển
    └── pages/
        ├── public/             # Home, Jobs, JobDetail, Companies,
        │                       # CompanyDetail, Login, Register, NotFound
        ├── candidate/          # Dashboard, Profile, CV, Applications,
        │                       # SavedJobs, Recommendations, AIChat
        ├── recruiter/          # Dashboard, Company, Jobs, JobForm,
        │                       # Applications, Statistics
        └── admin/              # Dashboard, Users, Companies, Jobs,
                                # Categories, ChatLogs
```

## 6. Hệ thống routes

Các route được khai báo tập trung trong `src/App.jsx`.

| Route | Màn hình | Quyền truy cập |
| --- | --- | --- |
| `/` | Trang chủ | Công khai |
| `/jobs` | Danh sách việc làm | Công khai |
| `/jobs/:id` | Chi tiết việc làm | Công khai |
| `/companies` | Danh sách doanh nghiệp | Công khai |
| `/companies/:id` | Chi tiết doanh nghiệp | Công khai |
| `/login` | Đăng nhập demo | Công khai |
| `/register` | Đăng ký demo | Công khai |
| `/candidate` | Dashboard ứng viên | Candidate |
| `/candidate/profile` | Hồ sơ cá nhân | Candidate |
| `/candidate/cv` | Quản lý CV | Candidate |
| `/candidate/applications` | Việc đã ứng tuyển | Candidate |
| `/candidate/saved` | Việc đã lưu | Candidate |
| `/candidate/recommendations` | Gợi ý việc làm | Candidate |
| `/candidate/ai` | Chatbot demo | Candidate |
| `/recruiter` | Dashboard nhà tuyển dụng | Recruiter |
| `/recruiter/company` | Hồ sơ công ty | Recruiter |
| `/recruiter/jobs` | Danh sách tin tuyển dụng | Recruiter |
| `/recruiter/jobs/new` | Tạo tin tuyển dụng | Recruiter |
| `/recruiter/jobs/:id/edit` | Sửa tin tuyển dụng | Recruiter |
| `/recruiter/applications` | Hồ sơ ứng viên | Recruiter |
| `/recruiter/statistics` | Thống kê tuyển dụng | Recruiter |
| `/admin` | Dashboard quản trị | Admin |
| `/admin/users` | Quản lý người dùng | Admin |
| `/admin/companies` | Quản lý công ty | Admin |
| `/admin/jobs` | Quản lý tin | Admin |
| `/admin/categories` | Quản lý ngành nghề | Admin |
| `/admin/chat-logs` | Lịch sử Chatbot | Admin |
| `/404` | Không tìm thấy trang | Công khai |

Các đường dẫn không khớp được chuyển hướng đến `/404`.

### Điều hướng và quản lý quyền ở frontend

- `BrowserRouter` trong `src/main.jsx` quản lý client-side navigation.
- `PublicLayout` bao gồm header, navigation và footer.
- `DashboardLayout` có sidebar theo vai trò và menu responsive cho mobile.
- `ProtectedRoute` chuyển người chưa đăng nhập về `/login`; người đã đăng nhập nhưng sai role được đưa về dashboard ứng với role trong dữ liệu demo.
- `RouteEffects` cập nhật tiêu đề trang, đưa màn hình về đầu trang và bổ sung hiệu ứng chuyển route.

**Giới hạn:** `ProtectedRoute` chỉ kiểm tra trạng thái phía trình duyệt. Kiểm tra quyền thực sự phải được thực hiện bởi backend khi tích hợp.

## 7. Dữ liệu và luồng xử lý hiện tại

```text
                     ┌────────────────────────────┐
                     │        React UI            │
                     │  Public / Candidate /      │
                     │  Recruiter / Admin         │
                     └─────────────┬──────────────┘
                                   │
              ┌────────────────────┼────────────────────┐
              │                    │                    │
              ▼                    ▼                    ▼
     src/data/mockData.js  src/context/AuthContext.jsx  React local state
       Dữ liệu hiển thị       User/role demo              Form/chat/tạm thời
                                   │
                                   ▼
                              localStorage

     src/services/api.js ─── Axios client chuẩn bị sẵn
                                  (chưa được các trang gọi)
```

Các mảng dữ liệu mẫu hiện bao gồm `categories`, `companies`, `jobs`, `applications`, `recruiterApplications`, `recommendationJobs` và `adminUsers`.

Luồng tìm kiếm việc làm trong `src/pages/public/Jobs.jsx` dùng `useMemo()` để lọc mảng `jobs` ngay trên trình duyệt. Luồng chat tại `src/pages/candidate/AIChat.jsx` thêm tin nhắn bằng `useState()` và phản hồi bằng văn bản mẫu. Điểm matching/recommendation trong `mockData.js` là dữ liệu cố định, **không có thuật toán đánh giá CV hoặc lời gọi LLM trong phiên bản frontend này**.

## 8. Cấu hình kết nối API

File `.env.example` cung cấp biến:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

Để chuẩn bị kết nối backend, có thể tạo file `.env` tại thư mục gốc:

```bash
cp .env.example .env
```

Sau đó thay đổi `VITE_API_BASE_URL` theo địa chỉ backend và khởi động lại development server khi cập nhật cấu hình.

File `src/services/api.js` đã tạo một Axios instance với:

- `baseURL` lấy từ `VITE_API_BASE_URL` (mặc định `http://localhost:8080/api`).
- Header mặc định `Content-Type: application/json`.
- Request interceptor đọc token từ `localStorage` và gắn header `Authorization: Bearer <token>`.
- Response interceptor xóa một số khóa đăng nhập demo khi server trả HTTP `401`.

**Hiện chưa có lời gọi Axios từ các trang**. Vì vậy, chỉ thêm `.env` hoặc chạy backend sẽ **không tự động biến dữ liệu demo thành dữ liệu thật**. Cần viết thêm các service theo nghiệp vụ và tích hợp chúng vào từng trang.

> Không lưu API key, secret hoặc khóa của nhà cung cấp AI trong biến môi trường `VITE_*`: các biến này được đưa vào mã frontend khi build. Các khóa bí mật cần được giữ ở backend.

## 9. Ghi chú kỹ thuật và giới hạn phiên bản

| Hạng mục | Hiện trạng trong source |
| --- | --- |
| Tìm việc theo từ khóa/địa điểm/ngành | **Có logic lọc local** trên dữ liệu mẫu |
| Lọc lương/hình thức, sắp xếp | **Chưa có logic xử lý** |
| Đăng nhập/đăng ký | **Demo theo role**, chưa xác thực/tạo tài khoản thật |
| Lưu việc làm | **UI mẫu**, chưa có danh sách lưu động |
| Ứng tuyển | **Modal và thông báo thành công demo**, chưa tạo bản ghi |
| Hồ sơ ứng viên/doanh nghiệp | **UI có thể nhập liệu**, chưa lưu thay đổi |
| Upload/download CV | **UI mẫu**, chưa xử lý file |
| Tạo/sửa/xóa tin tuyển dụng | **UI tạo/sửa đã có**, chưa lưu lên backend |
| Đổi trạng thái ứng viên | **State local** tại Recruiter Applications, chưa đồng bộ dữ liệu |
| Admin quản trị/kiểm duyệt | **UI mẫu**, chưa thao tác dữ liệu thật |
| Chatbot AI | **Phản hồi văn bản demo**, chưa gọi AI API |
| Gợi ý việc làm | **Điểm và lý do mẫu**, chưa có AI matching động |
| Dashboard và trạng thái hệ thống | **Số liệu minh họa**, không phản ánh backend/service thật |
| REST API | **Có Axios client**, chưa tích hợp vào pages |
| Automated tests | **Chưa có script test** trong `package.json` |

### Khi tích hợp backend

Ưu tiên thay thế lần lượt các phần đang demo, dựa trên cấu trúc source hiện tại:

1. Thay `AuthContext` demo bằng luồng xác thực thực tế và cập nhật cơ chế quản lý phiên.
2. Tách các module service cho users/profile, companies, jobs, applications và CV, rồi kết nối các trang qua `src/services/api.js`.
3. Thay `mockData.js` trong các trang bằng dữ liệu API; bổ sung loading, empty state, thông báo lỗi và phân trang khi cần.
4. Kết nối biểu mẫu tạo/sửa, ứng tuyển, quản lý ứng viên và kiểm duyệt với các API phù hợp.
5. Kết nối chatbot và hệ thống gợi ý việc làm với endpoint backend đã triển khai; không gọi mô hình AI bằng secret từ frontend.
6. Bổ sung kiểm thử, kiểm soát quyền tại server và cấu hình deployment thực tế.

Các đầu việc trên là **hướng tích hợp**, không phải chức năng được khẳng định là đã có trong bản frontend.

---

**Phạm vi tài liệu:** README này chỉ dựa trên mã nguồn **Hirify Frontend V7** hiện tại. Chưa mô tả cấu trúc, endpoint, cơ sở dữ liệu hay triển khai backend vì các phần đó chưa có trong source được cung cấp.
