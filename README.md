# Hirify — Recruitment Portal & AI Matching Engine

> Đồ án tốt nghiệp: Website tuyển dụng trực tuyến tích hợp chatbot AI hỗ trợ tư vấn nghề nghiệp, gợi ý việc làm và ứng viên, phân tích CV và kiểm duyệt nội dung tuyển dụng.

Hirify là hệ thống tuyển dụng **full-stack**, phục vụ ba nhóm người dùng: ứng viên (Candidate), nhà tuyển dụng (Recruiter) và quản trị viên (Admin). Giao diện React kết nối REST API của Spring Boot; dữ liệu nghiệp vụ được lưu trong PostgreSQL hoặc H2 khi chạy profile dev. Hệ thống kết hợp thuật toán matching, dịch vụ LLM và một dịch vụ ML kiểm duyệt tin tuyển dụng độc lập.

**Trạng thái:** Đang phát triển và kiểm thử phục vụ đồ án. Tài liệu được đối chiếu với nhánh `main` tại commit [`8e67f42`](https://github.com/hdangngx/DATN-Hirify/commit/8e67f4244f5ce5a2dc4274f66d3baad5e4a7fb08), sau khi tích hợp P2.7B (ổn định cấu hình backend), ngày 26/11/2026. Đây không còn là bản frontend demo V7. Các tích hợp bên ngoài phụ thuộc vào cấu hình và không phải tất cả tính năng đã sẵn sàng production.

## Mục lục

- [Chức năng](#1-chức-năng)
- [Kiến trúc](#2-kiến-trúc)
- [Công nghệ](#3-công-nghệ)
- [Cấu trúc repository](#4-cấu-trúc-repository)
- [Khởi chạy local](#5-khởi-chạy-local)
- [Cấu hình](#6-cấu-hình)
- [AI, matching và kiểm duyệt ML](#7-ai-matching-và-kiểm-duyệt-ml)
- [Cơ sở dữ liệu và dataset](#8-cơ-sở-dữ-liệu-và-dataset)
- [API và điều hướng](#9-api-và-điều-hướng)
- [Kiểm thử](#10-kiểm-thử)
- [Giới hạn và hướng phát triển](#11-giới-hạn-và-hướng-phát-triển)

## 1. Chức năng

### Công khai và xác thực

- Trang chủ, danh sách và chi tiết việc làm, danh sách và chi tiết doanh nghiệp.
- Tìm kiếm, phân trang, lọc việc làm theo các tham số API (từ khóa, địa điểm, mức lương, loại công việc, v.v.).
- Đăng nhập bằng tài khoản backend; đăng ký và xác thực OTP, quên mật khẩu, đổi mật khẩu, refresh token và đăng xuất.
- Giao diện responsive, workspace theo vai trò, trạng thái tải dữ liệu, lỗi và danh sách trống.

### Ứng viên (Candidate)

- Dashboard, cập nhật hồ sơ cá nhân, kỹ năng và thông tin nghề nghiệp.
- Quản lý CV, tải lên PDF, trích xuất nội dung, phân tích CV bằng Gemini và hỗ trợ điền thông tin vào hồ sơ.
- Ứng tuyển, theo dõi trạng thái hồ sơ, lịch phỏng vấn, thông báo và danh sách việc làm đã lưu.
- Gợi ý việc làm theo mức phù hợp của hồ sơ; xem điểm matching và lý do gợi ý.
- Chatbot tư vấn nghề nghiệp với lịch sử hội thoại, phản hồi streaming và đánh giá câu trả lời.

### Nhà tuyển dụng (Recruiter)

- Dashboard, hồ sơ doanh nghiệp, tìm và gửi yêu cầu tham gia doanh nghiệp, quản lý thành viên theo quyền.
- Tạo, sửa, đóng, đăng lại hoặc xóa tin tuyển dụng qua API; tin mới hoặc được sửa đi qua luồng kiểm tra nội dung.
- Quản lý hồ sơ ứng tuyển, cập nhật trạng thái, lên lịch phỏng vấn và theo dõi thông báo.
- Gợi ý ứng viên cho từng tin tuyển dụng, xem thống kê và sử dụng chatbot dành cho nhà tuyển dụng.

### Quản trị viên (Admin)

- Dashboard tổng quan; quản lý người dùng và trạng thái tài khoản.
- Duyệt, từ chối hoặc xóa doanh nghiệp và tin tuyển dụng.
- Xem nhãn rủi ro/điểm tin cậy hỗ trợ kiểm duyệt, quản lý kỹ năng và xem danh mục.
- Theo dõi nhật ký chatbot.

> Danh mục có API đọc riêng; CRUD kỹ năng là nghiệp vụ khác. Điểm tin cậy nội dung không đồng nghĩa với xác minh pháp lý của doanh nghiệp. Xem giới hạn kiểm duyệt ở mục 7 và 11.

## 2. Kiến trúc

```mermaid
flowchart TD
    U["Public / Candidate / Recruiter / Admin"] --> FE["React + Vite"]
    FE -->|"REST JSON / JWT / SSE"| BE["Spring Boot · /api/v1"]
    BE --> DB[("PostgreSQL / H2 dev")]
    BE --> FS["Lưu trữ CV PDF"]
    BE --> R[("Redis · OTP / rate limit")]
    BE --> SMTP["SMTP · Email OTP / phỏng vấn"]
    BE --> LLM["Gemini / OpenAI (chat fallback)"]
    BE --> MATCH["Hybrid matching · heuristic + LLM tùy cấu hình"]
    BE --> HEUR["Security scanner · quy tắc"]
    BE -.->|"HTTP nội bộ · tùy chọn"| ML["FastAPI · phân loại tin tuyển dụng"]
    ML --> MODEL["Checkpoint Transformer đã fine-tune"]
```

- Frontend dùng Axios và các service theo nghiệp vụ; chatbot có luồng SSE (Server-Sent Events).
- Backend tổ chức theo controller, service, repository, entity và DTO; Spring Security kiểm soát truy cập, JWT quản lý xác thực.
- Dữ liệu CV lưu ở thư mục cục bộ của backend, không nằm trong browser.
- LLM được gọi từ backend; ML là dịch vụ Python nội bộ, frontend không gọi trực tiếp.

## 3. Công nghệ

| Thành phần | Công nghệ |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 8, Tailwind CSS 4, Axios, Lucide React, React Markdown |
| Backend | Java 17, Spring Boot 3.5.6, Maven, Spring Web, Spring Data JPA, Hibernate |
| Xác thực và bảo mật | Spring Security, JWT (JJWT), Bean Validation |
| Database | PostgreSQL; H2 in-memory cho profile dev |
| OTP / email / rate limit | Redis, Spring Mail SMTP |
| Xử lý CV | Apache Tika, Apache PDFBox |
| LLM | Gemini, OpenAI (fallback cho chat khi được cấu hình) |
| Matching | Chấm điểm theo quy tắc, LLM bổ sung tùy chiến lược, cache TTL |
| ML | Python, FastAPI, Uvicorn, PyTorch, Transformers, scikit-learn |
| Kiểm thử | Maven/JUnit, Spring Boot Test, pytest; Playwright được khai báo ở frontend |
| CI | GitHub Actions — build frontend và test backend |

Phiên bản frontend chính xác được khóa trong [package-lock.json](hirify-frontend/package-lock.json). Dùng Node.js **22.22.0 trở lên** phù hợp với yêu cầu React Router hiện tại; dùng `npm ci` thay vì tự động nâng dependency.

## 4. Cấu trúc repository

```text
DATN-Hirify/
├── README.md
├── .github/workflows/
│   └── verify-frontend-backend.yml
├── hirify-frontend/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       ├── context/           # Auth và ngữ cảnh doanh nghiệp
│       ├── layouts/           # Public và workspace theo vai trò
│       ├── pages/
│       │   ├── public/
│       │   ├── candidate/
│       │   ├── recruiter/
│       │   ├── admin/
│       │   └── shared/        # AIChat
│       ├── services/          # REST API clients
│       └── utils/
├── hirify-backend/
│   ├── .env.example
│   ├── pom.xml
│   ├── run-local.sh
│   ├── run-local.ps1
│   ├── db/migrations/         # SQL migration theo phiên bản
│   └── src/
│       ├── main/java/com/example/jobportal/
│       │   ├── config/
│       │   ├── controller/
│       │   ├── dto/
│       │   ├── entity/
│       │   ├── repository/
│       │   ├── security/
│       │   └── service/
│       ├── main/resources/    # Cấu hình, schema và seed SQL
│       └── test/
├── hirify-ml/
│   ├── app/                   # FastAPI và classifier
│   ├── data/README.md         # Dataset contract
│   ├── requirements.txt
│   ├── train.py
│   └── tests/
└── dataset/
    ├── candidates/
    ├── categories/
    ├── companies/
    ├── cvs/
    ├── jobs/
    ├── recommendations/
    ├── skills/
    ├── sql/
    └── reports/
```

Cấu trúc trên là phần mã nguồn và tài liệu chính, không liệt kê mọi tệp asset.

## 5. Khởi chạy local

### 5.1. Chuẩn bị

- Git và quyền truy cập repository riêng tư.
- Node.js >= 22.22.0, npm.
- JDK 17 và Maven (lệnh `mvn`).
- PostgreSQL nếu cần lưu dữ liệu lâu dài; Redis và SMTP nếu cần các luồng OTP/email.
- Python 3.10+ (khuyến nghị 3.11) nếu chạy dịch vụ ML. ML không bắt buộc để chạy website.

```bash
git clone https://github.com/hdangngx/DATN-Hirify.git
cd DATN-Hirify
```

### 5.2. Backend — chạy nhanh với H2

Mở terminal ở thư mục gốc repository:

```bash
cd hirify-backend
SPRING_PROFILES_ACTIVE=dev bash run-local.sh
```

Trên Windows PowerShell:

```powershell
cd hirify-backend
$env:SPRING_PROFILES_ACTIVE = "dev"
mvn spring-boot:run
```

Profile dev sử dụng H2 in-memory, nạp `schema.sql` và `data.sql`. Dữ liệu không tồn tại sau khi dừng ứng dụng. Script macOS/Linux có thể chạy profile dev khi chưa có `.env.local`; nếu tệp đã tồn tại, kiểm tra giá trị profile trong đó để tránh ghi đè thiết lập mong muốn.

### 5.3. Backend — PostgreSQL

Tạo database local, ví dụ khi PostgreSQL đang chạy và người dùng hiện tại có quyền tạo database:

```bash
createdb jobportal_db
```

Từ thư mục gốc repository:

```bash
cd hirify-backend
cp .env.example .env.local
```

Mở `.env.local` và cập nhật các giá trị thực tế trên máy:

```dotenv
POSTGRES_URL=jdbc:postgresql://localhost:5432/jobportal_db
POSTGRES_USER=your_local_database_user
POSTGRES_PASSWORD=your_local_database_password
JWT_SECRET=replace_with_a_strong_random_secret
```

Không đặt `SPRING_PROFILES_ACTIVE=dev` khi muốn dùng PostgreSQL. Kiểm tra Redis/SMTP và các API key theo nhu cầu, sau đó chạy:

```bash
bash run-local.sh
```

Windows: sao chép template sang `.env.local`, chỉnh cấu hình rồi dùng `./run-local.ps1` theo chính sách thực thi PowerShell trên máy.

Backend mặc định sử dụng Hibernate `ddl-auto: update` với PostgreSQL. Trên database đã có dữ liệu, cần rà soát các migration thủ công trước khi thay đổi schema.

### 5.4. Frontend

Mở terminal thứ hai tại thư mục gốc repository:

```bash
cd hirify-frontend
cp .env.example .env
npm ci
npm run dev
```

Giữ `VITE_API_BASE_URL=http://localhost:8080/api/v1` nếu backend chạy cổng mặc định.

| Địa chỉ local | Mục đích |
| --- | --- |
| http://localhost:5173 | Website |
| http://localhost:8080/swagger-ui.html | Swagger UI |
| http://localhost:8080/v3/api-docs | OpenAPI JSON |
| http://localhost:8080/h2-console | H2 Console, chỉ profile dev |
| http://127.0.0.1:8091/health | Dịch vụ ML, nếu đã chạy |

Tài khoản đăng nhập phải tồn tại trong database đang sử dụng. Profile dev có dữ liệu khởi tạo; profile PostgreSQL mặc định tạo các role cần thiết qua `DataInitializer`, không nên giả định tài khoản demo tự xuất hiện. Xem mục 8 để chuẩn bị dữ liệu kiểm thử.

### 5.5. Redis và email

Redis mặc định ở `localhost:6379`. OTP đăng ký, OTP đặt lại mật khẩu và reset token cần Redis; cấu hình SMTP để gửi email thật. Khi SMTP chưa cấu hình mật khẩu, backend có thể bỏ qua gửi mail, do đó không thể coi việc không phát sinh lỗi là đã gửi OTP thành công.

Ví dụ nếu đã cài Redis bằng Homebrew trên macOS:

```bash
brew services start redis
redis-cli ping
```

Kết quả mong đợi của lệnh kiểm tra là `PONG`.

### 5.6. Chạy dịch vụ ML (tùy chọn)

Từ thư mục gốc repository:

```bash
cd hirify-ml
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Chuẩn bị dữ liệu đã gắn nhãn và tách tập theo [dataset contract](hirify-ml/data/README.md). Để fine-tune mô hình mặc định:

```bash
python train.py --data data/jobs-labelled.csv --output models/job-moderation-phobert
```

Lệnh yêu cầu CSV thật đã chuẩn bị, có quyền sử dụng mô hình/dữ liệu và tài nguyên tính toán phù hợp. Đây không phải lệnh tự tải dataset đã gắn nhãn của Hirify.

Sau khi có checkpoint hợp lệ:

```bash
export HIRIFY_ML_ENV=production
export HIRIFY_ML_API_KEY="replace_with_internal_secret"
export HIRIFY_ML_MODEL_DIR=models/job-moderation-phobert
uvicorn app.main:app --host 127.0.0.1 --port 8091
```

Trong `hirify-backend/.env.local`, bật tích hợp và sử dụng cùng khóa nội bộ:

```dotenv
ML_MODERATION_ENABLED=true
ML_MODERATION_BASE_URL=http://127.0.0.1:8091
ML_MODERATION_API_KEY=replace_with_internal_secret
ML_MODERATION_TIMEOUT_MS=2000
```

Khởi động lại backend sau khi chỉnh cấu hình. Nếu chưa có mô hình, giữ ML tắt; website vẫn dùng cơ chế kiểm tra theo quy tắc. `GET /health` chỉ báo cấu hình thư mục mô hình, không chứng minh checkpoint đã load thành công.

## 6. Cấu hình

Template chuẩn: [frontend/.env.example](hirify-frontend/.env.example) và [backend/.env.example](hirify-backend/.env.example).

| Biến / nhóm biến | Vai trò |
| --- | --- |
| `VITE_API_BASE_URL` | URL REST API frontend, mặc định kết thúc bằng `/api/v1` |
| `POSTGRES_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Kết nối PostgreSQL |
| `SPRING_PROFILES_ACTIVE`, `SERVER_PORT` | Profile và cổng backend |
| `JWT_SECRET`, `JWT_EXPIRATION_MS` | Khóa ký và thời hạn JWT |
| `RESUME_UPLOAD_DIR` | Nơi lưu CV, mặc định `uploads/resumes` |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Redis |
| `OTP_*`, `RESET_TOKEN_EXPIRATION_MS` | Thời hạn OTP/reset token, giới hạn thử và gửi lại |
| `SPRING_MAIL_*` | SMTP |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS` | Chat, phân tích CV và matching có LLM |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Chat fallback |
| `AI_MATCHING_STRATEGY` | Chiến lược matching; mặc định `BOTH` |
| `CHAT_RATE_LIMIT_*` | Giới hạn tần suất chatbot |
| `AI_EXECUTOR_*` | Thread pool cho streaming, matching và CV parsing |
| `ML_MODERATION_*` | Bật/tắt, URL, khóa và timeout của dịch vụ ML |
| `HIRIFY_ML_ENV`, `HIRIFY_ML_API_KEY`, `HIRIFY_ML_MODEL_DIR` | Môi trường, khóa nội bộ và checkpoint phía Python |

P2.7B thống nhất namespace cấu hình `app.ai.*` và vẫn có các placeholder tương thích cấu hình cũ tại một số service. Model ID của nhà cung cấp có thể thay đổi hoặc không có quyền sử dụng; kiểm tra model được cấp quyền và thiết lập biến môi trường tương ứng. Không coi tên mặc định là xác nhận model đang hoạt động.

Không commit `.env.local`, API key, mật khẩu, JWT secret, CV thật hoặc dữ liệu cá nhân. Không đưa secret vào biến `VITE_*` vì các giá trị đó đi vào frontend build. Thay các giá trị mặc định/local bằng secret mạnh trước khi triển khai.

## 7. AI, matching và kiểm duyệt ML

### 7.1. Chatbot AI

`GeminiChatService` sử dụng Gemini theo model chính và danh sách fallback; có đường gọi OpenAI khi được cấu hình. Chat có endpoint JSON và streaming SSE, lưu session/message vào database và kiểm tra quyền sở hữu phiên qua `ChatPersistenceService`.

Rate limiter dùng Redis khi khả dụng, có fallback in-memory cho chatbot. Nếu thiếu API key phù hợp, ứng dụng trả thông báo cấu hình thay vì khẳng định đã sinh câu trả lời AI.

### 7.2. CV parsing

Backend nhận CV PDF tối đa 5 MB, kiểm tra định dạng và magic bytes, trích xuất text và phân tích thông tin nghề nghiệp. `CvParsingServiceImpl` gọi Gemini, có cơ chế fallback theo quy tắc khi đường gọi AI không thành công; trường hợp thiếu Gemini key có thể trả DTO rỗng. Người dùng cần kiểm tra thông tin trước khi tự động điền hồ sơ.

### 7.3. Gợi ý việc làm và ứng viên

`AiJobMatchingServiceImpl` dùng điểm heuristic làm tầng cơ sở:

| Tiêu chí | Trọng số |
| --- | ---: |
| Kỹ năng | 50% |
| Địa điểm | 20% |
| Ngành nghề / vị trí | 15% |
| Mức lương | 10% |
| Kinh nghiệm | 5% |

Luồng gợi ý việc làm có thể bổ sung LLM cho kết quả được chọn/phân trang tùy chiến lược và cấu hình key; khi không có Gemini vẫn có điểm theo quy tắc. Nhà tuyển dụng có endpoint xếp hạng ứng viên theo từng tin. Cache matching có giới hạn 5.000 phần tử và TTL 3 giờ, kèm cơ chế invalidation theo ứng viên/tin.

Điểm matching là độ phù hợp theo thuật toán, không phải xác suất được tuyển. Các trọng số là thiết kế hiện tại, cần được đánh giá trên dữ liệu kiểm thử trước khi kết luận hiệu quả.

### 7.4. Kiểm duyệt nội dung tuyển dụng

Có hai lớp riêng biệt:

1. `SecurityTransformerScannerService` là bộ kiểm tra **heuristic/regex**, phát hiện các dấu hiệu như nội dung chèn lệnh, script, phishing và tệp đáng ngờ. Tên class không có nghĩa đây là mô hình Transformer đã huấn luyện.
2. `JobModerationGateway` gọi dịch vụ FastAPI tại `POST /v1/moderation/jobs` khi feature flag được bật. Dịch vụ trả về nhãn `SAFE`, `SUSPICIOUS` hoặc `SCAM`, confidence, scores theo lớp và model_version.

```mermaid
flowchart TD
    A["Recruiter tạo/sửa tin"] --> B["Quét heuristic"]
    B --> C{"ML bật và khả dụng?"}
    C -->|"Có"| D["Phân loại bằng checkpoint"]
    C -->|"Không / lỗi / timeout"| E["Giữ kết quả heuristic"]
    D --> F["Kết hợp kết quả với heuristic"]
    E --> G{"Mức rủi ro cuối"}
    F --> G
    G -->|"MALICIOUS"| H["Từ chối theo logic hiện tại"]
    G -->|"SAFE / SUSPICIOUS"| I["PENDING_APPROVAL"]
    I --> J["Admin xét duyệt"]
```

Trong luồng tạo/sửa hiện tại, ML có thể nâng rủi ro lên MALICIOUS khi nhãn SCAM có confidence >= 0.80, hoặc lên SUSPICIOUS khi phù hợp với điều kiện kết hợp. Tin không bị chặn chuyển sang PENDING_APPROVAL để xét duyệt. Dịch vụ lỗi, thiếu checkpoint hoặc timeout không sinh điểm SAFE giả: gateway báo không khả dụng và backend giữ kết quả heuristic.

**Tình trạng thực tế:** Java gateway đã tích hợp; ML mặc định tắt. Repo cung cấp pipeline fine-tune với model mặc định `vinai/phobert-base-v2`, API inference và test, nhưng không chứa checkpoint đã fine-tune hoặc CSV huấn luyện production. Không có căn cứ để khẳng định độ chính xác của mô hình. Admin hiện tính lại riskLevel/trustScore bằng scanner theo quy tắc; chưa có bảng lưu đầy đủ kết quả ML và lịch sử quyết định. Không dùng confidence làm bằng chứng duy nhất rằng doanh nghiệp/tin tuyển dụng gian lận.

## 8. Cơ sở dữ liệu và dataset

- Profile mặc định: PostgreSQL, schema do Hibernate cập nhật. Các SQL migration nằm ở [hirify-backend/db/migrations/](hirify-backend/db/migrations/); rà soát và áp dụng phù hợp với phiên bản database, không giả định được tự động chạy bởi Flyway.
- Profile dev: H2 in-memory, khởi tạo từ `schema.sql` và `data.sql`.
- [dataset/](dataset/) cung cấp dữ liệu mẫu/kiểm thử nghiệp vụ: công ty, tin tuyển dụng, kỹ năng, danh mục, hồ sơ ứng viên, CV PDF/DOCX và test case matching.
- Dataset nghiệp vụ này khác với dataset gắn nhãn SAFE/SUSPICIOUS/SCAM dùng huấn luyện ML. Các CV DOCX trong dataset không có nghĩa API upload hiện hỗ trợ DOCX; API hiện chỉ nhận PDF.

Các tài liệu bổ sung: [Hướng dẫn nạp dataset](dataset/HUONG_DAN_SU_DUNG.md), [tài liệu dataset](dataset/reports/DATASET_DOCUMENTATION.md), [dataset contract cho ML](hirify-ml/data/README.md).

Các script chính:

| Tệp | Mục đích |
| --- | --- |
| `hirify-backend/src/main/resources/seed-postgres.sql` | Seed dành cho PostgreSQL |
| `dataset/sql/seed_hirify_dataset_postgres.sql` | Seed dataset PostgreSQL |
| `dataset/sql/seed_hirify_dataset_h2.sql` | Seed dataset H2 |
| `dataset/sql/seed_interviews.sql` | Dữ liệu phỏng vấn |
| `dataset/sql/seed_notifications.sql` | Dữ liệu thông báo |
| `dataset/sql/full_reset_and_seed_postgres.sql` | Reset toàn bộ schema và seed lại (**phá hủy dữ liệu**) |

Chỉ chạy seed trên database local/kiểm thử sau khi đọc script, kiểm tra database đích và sao lưu. Không chạy script reset trên database đang chứa dữ liệu cần giữ. Không dùng tài khoản/mật khẩu mẫu trong production.

## 9. API và điều hướng

### REST API

Base URL: `http://localhost:8080/api/v1`. Bảng dưới liệt kê các nhóm endpoint tiêu biểu; xem Swagger UI để biết HTTP method, tham số, body và response chi tiết.

| Nhóm | Endpoint tiêu biểu |
| --- | --- |
| Auth | `/auth/login`, `/auth/register`, `/auth/verify-registration-otp`, `/auth/refresh`, `/auth/me` |
| Public | `/home/stats`, `/jobs`, `/jobs/{id}`, `/companies` |
| Candidate | `/candidate/profile`, `/candidate/resumes`, `/candidate/saved-jobs` |
| CV file / parsing | `/resumes/files/{storedFileName}`, `/candidate/resumes/{id}/parse` |
| Applications | `/applications/apply`, `/applications/my-applications`, `/applications/companies/{companyId}` |
| Recruiter | `/recruiter/companies`, `/recruiter/companies/{companyId}/jobs` |
| Matching | `/candidate/recommendations`, `/recommendations`, `/recruiter/companies/{companyId}/jobs/{jobId}/recommended-candidates` |
| Interviews | `/candidate/interviews`, `/applications/{applicationId}/interview` |
| Chat | `/chat/message`, `/chat/stream`, `/chat/sessions`, `/chat/messages/{messageId}/feedback` |
| Notifications | `/notifications`, `/notifications/unread-count` |
| Admin | `/admin/dashboard/stats`, `/admin/users`, `/admin/companies`, `/admin/jobs`, `/admin/categories`, `/admin/skills`, `/admin/chat-logs` |
| Moderation | `/admin/moderation/jobs` và các thao tác approve/reject |

Endpoint riêng của FastAPI không có prefix `/api/v1`: `GET /health` và `POST /v1/moderation/jobs`.

### Frontend routes

Khai báo tại [src/App.jsx](hirify-frontend/src/App.jsx).

| Khu vực | Routes |
| --- | --- |
| Public | `/`, `/jobs`, `/jobs/:id`, `/companies`, `/companies/:id` |
| Auth | `/login`, `/register`, `/verify-registration`, `/forgot-password` |
| Candidate | `/candidate`, `/candidate/profile`, `/candidate/cv`, `/candidate/applications`, `/candidate/saved`, `/candidate/recommendations`, `/candidate/ai` |
| Recruiter | `/recruiter`, `/recruiter/company`, `/recruiter/jobs`, `/recruiter/jobs/new`, `/recruiter/jobs/:id/edit`, `/recruiter/applications`, `/recruiter/statistics`, `/recruiter/recommendations`, `/recruiter/ai` |
| Admin | `/admin`, `/admin/users`, `/admin/companies`, `/admin/jobs`, `/admin/categories`, `/admin/skills`, `/admin/chat-logs` |
| Fallback | `/404` |

ProtectedRoute hỗ trợ điều hướng theo role trên frontend; quyền truy cập thực sự phải được thực thi và kiểm tra tại backend.

## 10. Kiểm thử

Chạy các nhóm lệnh từ từng thư mục tương ứng.

**Frontend**

```bash
cd hirify-frontend
npm ci
npm run build
npm run preview
```

`npm run test:e2e` và `npm run test:e2e:ui` đã được khai báo, nhưng snapshot được rà soát chưa có bộ test/spec Playwright trong cây nguồn; không coi chúng là bộ E2E hoàn chỉnh.

**Backend**

```bash
cd hirify-backend
mvn -B test -Dspring.profiles.active=dev
```

Repo có test cho xác thực/JWT, controller, chat session ownership, rate limit, matching, CV, saved jobs, moderation gateway, cấu hình và startup smoke test.

**ML**

```bash
cd hirify-ml
source .venv/bin/activate
PYTHONPATH=. pytest -q
```

Các test hiện tập trung vào contract dataset và inference API; không chứng minh hiệu năng phân loại của checkpoint thực tế.

**CI:** [verify-frontend-backend.yml](.github/workflows/verify-frontend-backend.yml) chạy `npm ci`, frontend build và Maven test profile dev cho PR vào main. Chưa bao gồm kiểm thử ML hoặc E2E. Các lệnh trên được đối chiếu từ source/CI; tài liệu này không tự chứng nhận một lần chạy build/test mới thành công.

## 11. Giới hạn và hướng phát triển

| Hạng mục | Trạng thái / việc cần tiếp tục |
| --- | --- |
| Full-stack nghiệp vụ | Đã có API, database và giao diện kết nối; cần kiểm thử end-to-end với dữ liệu thật ở môi trường thử nghiệm |
| LLM | Phụ thuộc API key, model khả dụng, quota và mạng; cần test với cấu hình hợp lệ |
| Matching | Đã có heuristic và tích hợp LLM tùy cấu hình; cần đánh giá thực nghiệm, chất lượng xếp hạng và sai lệch |
| PhoBERT | Đã có code training/inference và gateway; cần dataset Việt Nam hợp lệ, phân đoạn từ nhất quán, kiểm soát leakage, fine-tune, đánh giá và cung cấp checkpoint |
| Audit kiểm duyệt | Cần lưu nhãn, scores, confidence, model_version, timestamp và quyết định reviewer một cách bền vững; Admin hiện hiển thị risk score theo scanner |
| Quyền đăng lại tin | Cần kiểm tra/ràng buộc chuyển trạng thái recruiter publish, vì service hiện có đường đổi trực tiếp sang PUBLISHED; không khẳng định admin approval được cưỡng chế mọi đường |
| Transaction khi từ chối | Cần xác nhận bản ghi REJECTED/audit không bị rollback khi service ném exception trong transaction |
| Bảo mật triển khai | Rà soát CORS, JWT secret, log, lưu token, phân quyền, quyền truy cập CV và bảo vệ dữ liệu cá nhân trước production |
| Vận hành và kiểm thử | Bổ sung E2E, kiểm thử ML trong CI, giám sát, backup/restore và cấu hình triển khai |

Ưu tiên tiếp theo là hoàn thiện pipeline dữ liệu tiếng Việt và đánh giá ML một cách có thể tái lập, khắc phục các khoảng trống kiểm duyệt/phân quyền và tăng độ bao phủ kiểm thử. Không công bố metric của mô hình khi chưa có kết quả chạy thực nghiệm được xác minh.

---

**Hirify** — Đồ án tốt nghiệp về hệ thống tuyển dụng trực tuyến và AI hỗ trợ tuyển dụng. README gốc là tài liệu tổng quan cập nhật cho toàn bộ hệ thống; các README module cũ có thể mô tả giai đoạn triển khai trước.
