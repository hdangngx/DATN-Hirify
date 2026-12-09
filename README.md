# Hirify — Recruitment Portal & AI Matching Engine

> Đồ án tốt nghiệp: Xây dựng nền tảng tuyển dụng trực tuyến tích hợp chatbot AI, gợi ý việc làm và ứng viên, phân tích CV và hỗ trợ kiểm duyệt tin tuyển dụng.

Hirify kết nối ứng viên (Candidate), nhà tuyển dụng (Recruiter) và quản trị viên (Admin) trên một ứng dụng web full-stack. Hệ thống sử dụng React, Spring Boot, PostgreSQL, Redis; kết hợp thuật toán gợi ý theo quy tắc với dịch vụ LLM và tích hợp thử nghiệm Hybrid Moderation dựa trên XLM-R.

**Mốc đối chiếu mã nguồn:** nhánh `main` tại commit [`ee35aaf`](https://github.com/hdangngx/DATN-Hirify/commit/ee35aaf6a957498160263570853c06a4b8461212), sau PR #60 ngày 03/12/2026. README được cập nhật ngày 04/12/2026. Đây là hệ thống đang phát triển và kiểm thử phục vụ đồ án, không phải bản công bố production. Kết quả kiểm thử bên dưới là số liệu từ các báo cáo đã lưu, không phải một lần chạy mới trên commit này.

## Mục lục

- [1. Chức năng](#1-chức-năng)
- [2. Kiến trúc](#2-kiến-trúc)
- [3. Công nghệ](#3-công-nghệ)
- [4. Cấu trúc repository](#4-cấu-trúc-repository)
- [5. Triển khai bằng Docker & Khởi chạy local](#5-triển-khai-bằng-docker--khởi-chạy-local)
- [6. Cấu hình](#6-cấu-hình)
- [7. AI, matching và kiểm duyệt ML](#7-ai-matching-và-kiểm-duyệt-ml)
- [8. Cơ sở dữ liệu và dataset](#8-cơ-sở-dữ-liệu-và-dataset)
- [9. API và điều hướng](#9-api-và-điều-hướng)
- [10. Kiểm thử và QA](#10-kiểm-thử-và-qa)
- [11. Tài liệu kỹ thuật và đồ án](#11-tài-liệu-kỹ-thuật-và-đồ-án)
- [12. Giới hạn và hướng phát triển](#12-giới-hạn-và-hướng-phát-triển)

## 1. Chức năng

### Công khai và xác thực

- Trang chủ với thống kê, danh sách và chi tiết việc làm, danh sách và chi tiết doanh nghiệp; tìm kiếm, lọc và phân trang.
- Các trang giới thiệu, điều khoản và chính sách riêng tư (`/about`, `/terms`, `/privacy`).
- Đăng ký, xác thực OTP, đăng nhập, refresh token, đăng xuất, quên/đặt lại và đổi mật khẩu.
- Giao diện responsive; điều hướng theo vai trò, hiển thị trạng thái tải, lỗi và dữ liệu trống.

### Ứng viên (Candidate)

- Dashboard, hồ sơ nghề nghiệp và kỹ năng.
- Quản lý CV; upload PDF tối đa 5 MB, trích xuất văn bản, phân tích AI và hỗ trợ điền thông tin vào hồ sơ.
- Tìm kiếm, lưu/bỏ lưu việc làm, ứng tuyển và theo dõi trạng thái hồ sơ.
- Xem lịch phỏng vấn, thông báo, gợi ý việc làm và điểm phù hợp.
- Chatbot tư vấn nghề nghiệp, lịch sử phiên chat, phản hồi streaming và đánh giá câu trả lời.

### Nhà tuyển dụng (Recruiter)

- Dashboard, quản lý hồ sơ doanh nghiệp, gửi yêu cầu gia nhập và quản lý thành viên theo quyền.
- Phân biệt vai trò nội bộ `MAIN_HR` và `HR`; quan hệ thành viên có trạng thái `PENDING`, `APPROVED`, `REJECTED`.
- Tạo, sửa, đóng, mở lại hoặc xóa tin tuyển dụng. Tin được tiếp nhận đi qua quy trình kiểm duyệt; nhà tuyển dụng không tự chuyển tin sang `PUBLISHED`.
- Quản lý hồ sơ ứng tuyển, cập nhật trạng thái, lên lịch phỏng vấn và theo dõi thông báo.
- Thống kê tuyển dụng; xếp hạng ứng viên đã nộp đơn theo từng tin và chatbot hỗ trợ nhà tuyển dụng.

### Quản trị viên (Admin)

- Dashboard tổng quan, quản lý người dùng và khóa/mở tài khoản.
- Duyệt, từ chối hoặc xóa doanh nghiệp/tin tuyển dụng; quản lý kỹ năng; xem danh mục và nhật ký chatbot.
- Bảng kiểm duyệt Hybrid: thống kê, bộ lọc theo trạng thái/mức ưu tiên, chi tiết kết quả ML, dấu hiệu rủi ro, cảnh báo bảo mật, trạng thái hàng đợi và yêu cầu phân tích lại.
- Kiểm tra tính nhất quán doanh nghiệp (R07) và nguy cơ mạo danh (R08) độc lập với điểm ML.

Danh mục nghề nghiệp hiện là enum `JobCategory` gồm 7 giá trị, không phải bảng CRUD danh mục. API quản lý kỹ năng hỗ trợ CRUD riêng. Hồ sơ doanh nghiệp được duyệt nội bộ không đồng nghĩa với xác minh pháp lý độc lập.

## 2. Kiến trúc

```mermaid
flowchart TD
    U["Khách / Candidate / Recruiter / Admin"] --> FE["React + Vite"]
    FE -->|"REST JSON / JWT / SSE"| BE["Spring Boot - /api/v1"]
    BE --> DB[("PostgreSQL / H2 dev")]
    BE --> FS["Lưu trữ CV PDF"]
    BE --> R[("Redis - OTP / rate limit")]
    BE --> SMTP["SMTP - OTP / phỏng vấn"]
    BE --> LLM["Gemini / OpenAI fallback cho chat"]
    BE --> MATCH["Matching - heuristic + LLM"]
    BE --> SCAN["Security scanner - regex / heuristic"]
    BE --> CV["CV extractor / parser"]
    CV --> LLM
    BE --> VER["Company verification - R07 / R08"]
    BE --> Q[("PostgreSQL moderation tasks")]
    Q --> W["Hybrid worker"]
    BE -.->|"Phân tích thủ công"| XLM["FastAPI v0.3.0 - XLM-R ngoài repo"]
    W -.->|"POST /v3/analyze"| XLM
    XLM -->|"Tín hiệu ML + R01-R06"| W
    W --> DB
    BE -.->|"Legacy khi Hybrid tắt"| ML["hirify-ml - PhoBERT scaffold"]
```

- Frontend sử dụng REST API và SSE; không gọi trực tiếp nhà cung cấp LLM hay dịch vụ ML.
- Backend tổ chức theo controller, service, repository, entity, DTO và security; Spring Security thực thi phân quyền và kiểm tra quyền sở hữu tài nguyên.
- PostgreSQL lưu dữ liệu nghiệp vụ và hàng đợi Hybrid; H2 dành cho phát triển và kiểm thử nhanh. Redis phục vụ OTP/reset token và giới hạn tần suất chatbot.
- CV PDF được lưu trên hệ thống tệp của backend; metadata lưu trong database.
- Hai dịch vụ ML là **hai hợp đồng khác nhau**. Hybrid v3 là tích hợp thử nghiệm với dịch vụ bên ngoài repository, không thể thay bằng FastAPI PhoBERT chỉ bằng cách đổi cổng.

## 3. Công nghệ

| Thành phần | Công nghệ |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 8, Tailwind CSS 4, Axios, Lucide React, React Markdown |
| Backend | Java 17, Spring Boot 3.5.6, Maven, Spring Web, Spring Data JPA, Hibernate |
| Xác thực | Spring Security, JWT (JJWT), BCrypt, Bean Validation |
| Database | PostgreSQL 16 (Docker Compose), H2 in-memory (dev) |
| OTP / email / rate limit | Redis 7 (Docker Compose), Spring Mail SMTP |
| Xử lý CV | Apache PDFBox, Apache Tika |
| LLM | Gemini API; OpenAI fallback cho chatbot khi cấu hình |
| Matching | Chấm điểm heuristic, LLM bổ sung tùy chiến lược, cache giới hạn/TTL |
| ML | Python, FastAPI, Uvicorn, PyTorch, Transformers, scikit-learn; tích hợp thử nghiệm XLM-R v3 bên ngoài repo |
| Kiểm thử | JUnit, Mockito, MockMvc, Spring Boot Test, Node.js test runner, Playwright, pytest |
| Hạ tầng và CI | Docker Compose, Swagger/OpenAPI, GitHub Actions |

Phiên bản dependency frontend được khóa trong [package-lock.json](hirify-frontend/package-lock.json), backend tại [pom.xml](hirify-backend/pom.xml). Khuyến nghị Node.js từ 22.22.0 trong nhánh 22 trở lên để phù hợp với dependency; dùng `npm ci` để tái lập lockfile thay vì tự động nâng package.

## 4. Cấu trúc repository

```text
DATN-Hirify/
├── README.md
├── .github/workflows/           # CI frontend/backend
├── .agents/skills/              # Skill planning, writing, review đồ án
├── skills-lock.json
├── docker-compose.yml           # Full-stack: PostgreSQL, Redis, Hybrid V6, Backend, Frontend
├── docker-compose.gpu.yml       # Override tùy chọn cho NVIDIA GPU (Hybrid V6 CUDA)
├── .env.example                 # Mẫu biến môi trường cho Docker Compose
├── start-all.sh / start-all.bat
├── hirify-ml-v6/                # Dịch vụ FastAPI Hybrid V6 (XLM-R Adapted Full-text + R01–R06)
│   ├── app.py
│   ├── model_core.py
│   ├── risk_rules.py
│   ├── Dockerfile
│   └── models/README.md         # Hướng dẫn mount trọng số mô hình (không commit lên Git)
├── hirify-frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/               # public, candidate, recruiter, admin, shared
│   │   ├── services/
│   │   └── utils/
│   ├── tests/                   # Node unit tests
│   └── e2e/                     # Playwright
├── hirify-backend/
│   ├── pom.xml
│   ├── run-local.sh / run-local.ps1
│   ├── run-hybrid-postgres-test.sh / .ps1
│   ├── db/migrations/
│   ├── docs/hybrid-moderation.md
│   └── src/
│       ├── main/java/com/example/jobportal/
│       │   ├── config/
│       │   ├── controller/
│       │   ├── dto/
│       │   ├── entity/
│       │   ├── repository/
│       │   ├── security/
│       │   └── service/
│       ├── main/resources/      # application.yml, schema, seed
│       └── test/
├── hirify-ml/                   # Scaffold PhoBERT v1, KHÔNG phải dịch vụ XLM-R v3
│   ├── app/
│   ├── data/README.md
│   ├── requirements.txt
│   ├── train.py
│   └── tests/
├── dataset/                     # Dữ liệu nghiệp vụ, CV mẫu, SQL và matching fixtures
├── scripts/e2e/                 # Môi trường chạy E2E cô lập
├── HIRIFY_TEST_REPORT_FINAL/     # Báo cáo QA, defect log, evidence index
└── docs/
    ├── plan.md
    ├── decisions.md
    ├── project_context.md
    ├── ml_thesis_audit.md
    ├── verification/            # Báo cáo thực thi kiểm thử theo giai đoạn
    └── thesis/01_project_audit/ # Audit source, cross-audit, ML readiness
```

Cây trên chỉ trình bày các thành phần chính. Mã huấn luyện và checkpoint của dịch vụ XLM-R v3 không có trong cây repository hiện tại.

## 5. Triển khai bằng Docker & Khởi chạy local

### 5.0. Triển khai toàn bộ hệ thống bằng Docker Compose (macOS, Windows, Linux)

`docker-compose.yml` khởi chạy trọn bộ 5 dịch vụ trên mạng nội bộ `hirify-network` với healthcheck, persistent volumes và cơ chế khởi tạo schema/Admin an toàn:

| Dịch vụ | Container mặc định | Cổng host mặc định | Vai trò |
| --- | --- | --- | --- |
| `frontend` | `hirify-frontend` | `5173` (map vào `80`) | Giao diện React/Vite tĩnh + Nginx reverse proxy `/api/` và SSE `/api/v1/chat/stream` |
| `backend` | `hirify-backend` | `8080` | Spring Boot 3.5.6 API, worker Hybrid queue, lưu trữ CV PDF |
| `ml-hybrid-v6` | `hirify-ml-v6` | `127.0.0.1:8006` | FastAPI Hybrid V6 (`XLM-R Adapted Full-text`, ngưỡng `0.03`, bộ quy tắc `R01–R06`) |
| `postgres` | `hirify-postgres` | `5432` | PostgreSQL 16 (lưu bền vững trong volume `hirify_postgres_data`) |
| `redis` | `hirify-redis` | `6379` | Redis 7 AOF (OTP, reset token, rate limiting) |

#### Yêu cầu hệ thống
- **macOS / Windows:** Docker Desktop (khuyến nghị cấp tối thiểu **4 GB RAM** cho Docker VM vì mô hình Hybrid V6 XLM-R nặng ~1 GB).
- **Linux:** Docker Engine + Docker Compose v2 (`docker compose version`).
- **Tùy chọn GPU NVIDIA (Linux / Windows WSL2):** NVIDIA Driver + NVIDIA Container Toolkit.

#### Bước 1: Clone repository và chuẩn bị trọng số Hybrid V6
Trọng số mô hình **không được commit lên Git**. Hãy chuẩn bị thư mục trọng số `hirify_vi_adapted_v1/full` (gồm `best_model.pt`, `encoder_config/config.json`, `tokenizer/*`) từ bộ trọng số đã huấn luyện bằng một trong hai cách:
- **Cách A (mặc định):** đặt vào `hirify-ml-v6/models/hirify_vi_adapted_v1/full/` (chi tiết xem [hirify-ml-v6/models/README.md](hirify-ml-v6/models/README.md)).
- **Cách B (mount trực tiếp không sao chép):** giữ trọng số ở thư mục bất kỳ trên máy host và khai báo đường dẫn qua `HIRIFY_ML_V6_MODEL_HOST_PATH` trong `.env`.

#### Bước 2: Tạo tệp cấu hình `.env`
```bash
cp .env.example .env
```
Trên Windows PowerShell:
```powershell
Copy-Item .env.example .env
```
Mở `.env` và điền các giá trị thực tế trên máy đích (không dùng giá trị mặc định yếu cho môi trường chia sẻ):
- `POSTGRES_PASSWORD`: mật khẩu PostgreSQL (nếu dùng lại volume database cũ, giữ đúng mật khẩu đã khởi tạo volume).
- `JWT_SECRET`: chuỗi ngẫu nhiên tối thiểu 64 ký tự hex (`openssl rand -hex 32`).
- `HIRIFY_ML_V6_MODEL_HOST_PATH`: giữ mặc định `./hirify-ml-v6/models/hirify_vi_adapted_v1/full` hoặc trỏ tới thư mục trọng số trên máy bạn.
- **Khởi tạo Admin an toàn trên database mới:** đặt `ADMIN_BOOTSTRAP_ENABLED=true`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD` (>= 8 ký tự). Khi `ADMIN_BOOTSTRAP_ONLY_IF_NO_ADMIN=true` (mặc định), backend chỉ tạo Admin nếu DB chưa có tài khoản `ROLE_ADMIN` nào và **tuyệt đối không ghi đè** mật khẩu hoặc tài khoản đã tồn tại.
- *(Tùy chọn)* `GEMINI_API_KEY`, `OPENAI_API_KEY`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` cho Chatbot AI, CV Parsing và gửi OTP qua SMTP.

#### Bước 3: Khởi động toàn bộ hệ thống
- **Chạy CPU mặc định (macOS, Windows, Linux):**
  ```bash
  docker compose up -d --build
  ```
- **Chạy kèm NVIDIA GPU (tùy chọn trên Linux / WSL2 tương thích):**
  ```bash
  docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
  ```

#### Bước 4: Kiểm tra trạng thái & sử dụng
```bash
docker compose ps
```
Chờ cả 5 container hiển thị trạng thái `healthy` (container `ml-hybrid-v6` có `start_period: 120s` để nạp trọng số ~1 GB vào RAM/VRAM):
- Website: `http://localhost:5173`
- Backend API / Swagger UI: `http://localhost:8080/swagger-ui.html`
- Healthcheck Backend: `http://localhost:8080/actuator/health`
- Healthcheck Hybrid V6: `http://127.0.0.1:8006/health`

*(Tùy chọn)* Nếu khởi chạy trên database hoàn toàn mới và muốn nạp dữ liệu mẫu doanh nghiệp/việc làm/ứng viên mà không ghi đè tài khoản đang có:
```bash
./update-dataset.sh      # macOS / Linux
# hoặc .\update-dataset.ps1 trên Windows PowerShell
```

#### Bảo toàn dữ liệu & Xử lý sự cố thường gặp
- **Dừng hệ thống an toàn:** `docker compose down` giữ nguyên 100% dữ liệu trong `hirify_postgres_data`, `hirify_redis_data` và `hirify_backend_uploads`. **Không chạy `docker compose down -v`** trừ khi chủ động muốn xóa sạch toàn bộ dữ liệu.
- **Trùng cổng 5173 / 8080 / 8006 / 5432 / 6379:** Dừng các tiến trình local (`run-local.sh` / Vite / Java) đang chiếm cổng hoặc đổi `FRONTEND_PORT`, `BACKEND_PORT`, `ML_HYBRID_PORT` trong `.env`.
- **`ml-hybrid-v6` báo unhealthy / HTTP 503:** Kiểm tra `docker compose logs ml-hybrid-v6` và xác nhận `HIRIFY_ML_V6_MODEL_HOST_PATH` trỏ đúng thư mục chứa `best_model.pt`, `encoder_config/config.json`, `tokenizer/tokenizer_config.json`.
- **Docker bị kill (OOM) khi load model:** Tăng giới hạn Memory của Docker Desktop lên tối thiểu 4 GB (khuyến nghị 6 GB).

---

### 5.1. Chuẩn bị cho chế độ chạy local thủ công (không đóng gói app)

- Git và quyền truy cập repository riêng tư; Node.js, npm; JDK 17 và Maven.
- PostgreSQL để lưu dữ liệu lâu dài; Redis và SMTP cho chức năng OTP/email.
- Python nếu chạy dịch vụ ML ngoài Docker. Khuyến nghị dùng môi trường ảo riêng; runner E2E yêu cầu Python 3.11 cho SMTP sink hiện có.

```bash
git clone https://github.com/hdangngx/DATN-Hirify.git
cd DATN-Hirify
```

Nếu chỉ muốn khởi động riêng hạ tầng PostgreSQL và Redis bằng Docker để chạy backend/frontend trực tiếp trên host:

```bash
docker compose up -d postgres redis
docker compose ps
```

Xem thêm [hướng dẫn Docker và OTP](HUONG_DAN_CHAY_DOCKER_VA_NHAP_OTP.md). Không dùng tài khoản/mật khẩu local mẫu cho production.

### 5.2. Backend với H2 (dev)

Từ thư mục gốc:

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

H2 in-memory nạp `schema.sql` và `data.sql`, dữ liệu không tồn tại sau khi dừng JVM. Kiểm tra profile nếu `.env.local` đã tồn tại vì launcher có thể nạp cấu hình từ tệp này. Giữ Hybrid automatic tắt trong luồng H2 thông thường; hàng đợi dùng SQL đặc thù PostgreSQL.

### 5.3. Backend với PostgreSQL

Tạo database local nếu chưa có (ví dụ với PostgreSQL đã chạy và role có quyền tạo database):

```bash
createdb jobportal_db
cd hirify-backend
cp .env.example .env.local
```

Không ghi đè `.env.local` đang sử dụng. Chỉnh thông số thực tế:

```dotenv
POSTGRES_URL=jdbc:postgresql://localhost:5432/jobportal_db
POSTGRES_USER=your_local_database_user
POSTGRES_PASSWORD=your_local_database_password
JWT_SECRET=replace_with_a_strong_random_secret
SPRING_PROFILES_ACTIVE=default
```

```bash
bash run-local.sh
```

Windows: sử dụng `.\run-local.ps1` sau khi chuẩn bị cấu hình. Profile PostgreSQL mặc định dùng Hibernate `ddl-auto: update`. Trên database có dữ liệu, cần sao lưu và kiểm tra migration; không chạy `schema.sql` của dev hoặc script reset trên database cần bảo toàn.

### 5.4. Frontend

Mở terminal thứ hai tại thư mục gốc:

```bash
cd hirify-frontend
cp .env.example .env
npm ci
npm run dev
```

Chỉ tạo `.env` nếu chưa có. `VITE_API_BASE_URL=http://localhost:8080/api/v1` phù hợp với backend cổng mặc định.

| Địa chỉ local | Mục đích |
| --- | --- |
| http://localhost:5173 | Website |
| http://localhost:8080/swagger-ui.html | Swagger UI |
| http://localhost:8080/v3/api-docs | OpenAPI |
| http://localhost:8080/h2-console | H2 Console (dev) |
| http://127.0.0.1:8082/swagger-ui.html | Backend kiểm thử Hybrid trên PostgreSQL |
| http://127.0.0.1:8001 | Dịch vụ Hybrid v3 ngoài repo, nếu đã chạy |
| http://127.0.0.1:8091/health | FastAPI PhoBERT legacy, nếu đã chạy |

Tài khoản đăng nhập phải tồn tại trong database tương ứng. Profile dev có seed; với PostgreSQL không nên giả định tài khoản mẫu tự xuất hiện. Xem mục 8 về dữ liệu kiểm thử.

### 5.5. Redis và SMTP

Redis mặc định ở `localhost:6379`. OTP và reset token phụ thuộc Redis; chatbot có fallback rate limiter in-memory riêng.

Ví dụ trên macOS nếu đã cài Redis bằng Homebrew (không cần chạy thêm nếu đang dùng Redis Docker):

```bash
brew services start redis
redis-cli ping
```

Kỳ vọng `PONG`. Cấu hình SMTP nếu muốn gửi email thật; ứng dụng không báo lỗi không có nghĩa email đã đến hộp thư. Không dùng SMTP sink kiểm thử để gửi email thật.

### 5.6. Chạy Hybrid Moderation v3 (tùy chọn, PostgreSQL)

**Điều kiện:** phải có dịch vụ FastAPI v0.3.0 bên ngoài repo, đúng hợp đồng `POST /v3/analyze`, chạy loopback tại `127.0.0.1:8001`. Cần khôi phục source, môi trường Python, checkpoint và dữ liệu tương ứng từ workspace ML của tác giả. Repository hiện không đủ để tự chạy dịch vụ này.

1. Chuẩn bị bản sao PostgreSQL kiểm thử `jobportal_ml_test`, sao lưu trước mọi thay đổi.
2. Kiểm tra và áp dụng hai migration bổ sung theo thứ tự vào **database kiểm thử**, nếu cần:
   - [20261128_add_job_moderation_assessments.sql](hirify-backend/db/migrations/20261128_add_job_moderation_assessments.sql)
   - [20261128_add_hybrid_moderation_tasks.sql](hirify-backend/db/migrations/20261128_add_hybrid_moderation_tasks.sql)
3. Khởi động dịch vụ v3 đúng hợp đồng, sau đó chạy backend kiểm thử từ thư mục gốc:

```bash
POSTGRES_USER=your_local_role JAVA_HOME=/path/to/java17 \
  bash hirify-backend/run-hybrid-postgres-test.sh
```

Cung cấp `POSTGRES_PASSWORD` nếu PostgreSQL yêu cầu. Script kiểm tra database đích, không nạp `.env.local`, dùng `ddl-auto=validate`, SQL init `never`, backend loopback cổng 8082 và bật Hybrid automatic mặc định. Windows có [run-hybrid-postgres-test.ps1](hirify-backend/run-hybrid-postgres-test.ps1).

Để chạy frontend với backend kiểm thử, cấu hình `VITE_API_BASE_URL=http://127.0.0.1:8082/api/v1` trước khi chạy Vite. Đăng nhập Admin và mở `/admin/jobs`.

Nếu chưa có dịch vụ v3 hoặc chưa áp dụng migration, giữ Hybrid tắt và sử dụng luồng duyệt thông thường. Không chuyển `hirify-ml/app/main.py` sang cổng 8001 để giả lập v3. Xem [hướng dẫn Hybrid](hirify-backend/docs/hybrid-moderation.md); tài liệu này mô tả các bước 9.4–9.5, còn UI và xác minh doanh nghiệp được trình bày trong báo cáo 9.6–9.7 ở mục 11.

### 5.7. Dịch vụ PhoBERT legacy (tùy chọn, tách biệt)

`hirify-ml/` là scaffold huấn luyện và inference v1 với `vinai/phobert-base-v2`, nhãn `SAFE`, `SUSPICIOUS`, `SCAM`. Đây không phải XLM-R Hybrid v3.

```bash
cd hirify-ml
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Chuẩn bị CSV đã gắn nhãn theo [dataset contract](hirify-ml/data/README.md), đảm bảo quyền sử dụng dữ liệu, tách tập và tiền xử lý tiếng Việt nhất quán. Sau khi có dữ liệu hợp lệ:

```bash
python train.py --data data/jobs-labelled.csv --output models/job-moderation-phobert
```

Chỉ sau khi có checkpoint hợp lệ:

```bash
export HIRIFY_ML_ENV=production
export HIRIFY_ML_API_KEY="replace_with_internal_secret"
export HIRIFY_ML_MODEL_DIR=models/job-moderation-phobert
uvicorn app.main:app --host 127.0.0.1 --port 8091
```

Backend sử dụng `ML_HYBRID_ENABLED=false`, `ML_MODERATION_ENABLED=true`, `ML_MODERATION_BASE_URL=http://127.0.0.1:8091` và cùng khóa `ML_MODERATION_API_KEY`. Không bật đồng thời để kỳ vọng hai pipeline cộng điểm; khi Hybrid được bật, gateway cũ bị bỏ qua. Thiếu checkpoint thì inference trả 503. Endpoint health không chứng minh model đã load hay đạt chất lượng dự đoán.

## 6. Cấu hình

Mẫu cấu hình: [frontend/.env.example](hirify-frontend/.env.example), [backend/.env.example](hirify-backend/.env.example). Nguồn mặc định đầy đủ: [application.yml](hirify-backend/src/main/resources/application.yml) và [application-dev.yml](hirify-backend/src/main/resources/application-dev.yml).

| Biến / nhóm biến | Vai trò |
| --- | --- |
| `VITE_API_BASE_URL` | REST API của frontend |
| `POSTGRES_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | PostgreSQL |
| `SPRING_PROFILES_ACTIVE`, `SERVER_PORT` | Profile và cổng backend |
| `JWT_SECRET`, `JWT_EXPIRATION_MS` | Khóa ký và thời hạn JWT |
| `RESUME_UPLOAD_DIR` | Thư mục CV, mặc định `uploads/resumes` |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Redis |
| `OTP_*`, `RESET_TOKEN_EXPIRATION_MS` | Thời hạn, resend và giới hạn thử OTP/reset |
| `SPRING_MAIL_*` | SMTP |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS` | Chatbot, CV, matching dùng LLM |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Chat fallback |
| `AI_MATCHING_STRATEGY` | Mặc định `BOTH` |
| `CHAT_RATE_LIMIT_*`, `AI_EXECUTOR_*` | Rate limit và thread pool |
| `ML_MODERATION_*` | Gateway PhoBERT legacy, mặc định tắt |
| `HIRIFY_ML_ENV`, `HIRIFY_ML_API_KEY`, `HIRIFY_ML_MODEL_DIR` | Cấu hình Python legacy |

**Hybrid v3** — các biến dưới đây được đọc từ cấu hình backend, kể cả khi template `.env.example` chưa liệt kê đầy đủ:

| Biến | Mặc định |
| --- | --- |
| `ML_HYBRID_ENABLED` | `false` |
| `ML_HYBRID_BASE_URL` | `http://127.0.0.1:8001` |
| `ML_HYBRID_AUTOMATIC_ENABLED` | `false` |
| `ML_HYBRID_CONNECT_TIMEOUT_MS` | `2000` |
| `ML_HYBRID_READ_TIMEOUT_MS` | `30000` |
| `ML_HYBRID_CONCURRENCY` | `1` |
| `ML_HYBRID_POLL_MS` | `1000` |
| `ML_HYBRID_MAX_ATTEMPTS` | `3` |
| `ML_HYBRID_RETRY_BASE_SECONDS` | `10` |
| `ML_HYBRID_LEASE_SECONDS` | `120` |

Cấu hình nguồn tham chiếu độc lập cho R08 qua prefix `app.ai.company-verification`. Mặc định nguồn `NONE` và danh sách tham chiếu rỗng; không diễn giải thành đã xác minh doanh nghiệp.

Không commit secret, `.env.local`, API key, CV thật hoặc dữ liệu cá nhân. Không đặt secret trong `VITE_*` (được đưa vào frontend bundle). Thay secret mặc định/local trước mọi triển khai. Model ID và quota của dịch vụ LLM phụ thuộc tài khoản nhà cung cấp.

## 7. AI, matching và kiểm duyệt ML

### 7.1. Chatbot

`GeminiChatService` gọi Gemini từ backend, có model fallback và nhánh OpenAI khi được cấu hình. API hỗ trợ JSON và SSE; session/message được lưu vào database, có kiểm tra quyền sở hữu và rate limit Redis/in-memory. Phạm vi chatbot là tư vấn với ngữ cảnh được xây dựng trong mã nguồn; chưa triển khai RAG hoặc semantic search. Không mô tả chatbot là LLM do dự án tự huấn luyện.

### 7.2. Phân tích CV

Upload PDF kiểm tra định dạng, magic bytes, dung lượng và dấu hiệu rủi ro. PDFBox/Tika trích xuất văn bản; `CvParsingServiceImpl` gọi Gemini và có fallback theo quy tắc khi phù hợp. Thiếu cấu hình hoặc kết quả không đủ trường cần thiết không được coi là phân tích thành công.

Luồng phân tích ngầm chạy sau khi giao dịch upload commit. Tại PR #60, DEF-01 được sửa: gọi LLM ngoài transaction, lấy hồ sơ kèm skills bằng `findByIdWithSkills`, cập nhật hồ sơ và trạng thái CV trong transaction ngắn, đánh dấu `FAILED` khi lỗi. Có test hồi quy `CandidateResumeUploadAsyncIntegrationTest`; chưa suy diễn thành đã đo độ chính xác CV parsing trên toàn bộ tập CV mẫu.

### 7.3. Matching

`AiJobMatchingServiceImpl` chấm điểm cơ sở từ năm thành phần:

| Tiêu chí heuristic | Trọng số |
| --- | ---: |
| Kỹ năng | 50% |
| Địa điểm | 20% |
| Vị trí/ngữ cảnh nghề nghiệp | 15% |
| Mức lương | 10% |
| Kinh nghiệm | 5% |

Điểm tổng quát: `S = 0.50S_skill + 0.20S_location + 0.15S_context + 0.10S_salary + 0.05S_experience`.

Tiêu chí vị trí/ngữ cảnh dựa trên thông tin chức danh và nội dung liên quan; tiêu chí lương ở tầng heuristic hiện chủ yếu phản ánh độ minh bạch thông tin lương của tin, không phải so khớp với lương kỳ vọng. Chiến lược mặc định `BOTH` có thể bổ sung điểm thành phần từ Gemini cho kết quả theo trang và kết hợp với điểm heuristic. Nếu LLM không khả dụng, vẫn có kết quả cơ sở theo quy tắc. Cache matching giới hạn 5.000 mục, TTL 3 giờ và invalidation khi dữ liệu thay đổi.

Gợi ý ứng viên phía Recruiter xếp hạng người đã nộp đơn trong phạm vi tin/doanh nghiệp được phép truy cập; không quét toàn bộ kho ứng viên. Điểm matching không phải xác suất được tuyển dụng. Chưa có đánh giá xếp hạng đủ rộng để tuyên bố các trọng số là tối ưu.

### 7.4. Hai nhánh kiểm duyệt ML

| Đặc điểm | PhoBERT v1 (legacy) | Hybrid v3 (hiện hành khi bật) |
| --- | --- | --- |
| Mã nguồn | `hirify-ml/` có scaffold train/inference | Java client, queue, API và UI nằm trong repo; Python v3 nằm ngoài |
| Mô hình | `vinai/phobert-base-v2` (mặc định scaffold) | `FacebookAI/xlm-roberta-base` theo contract v3 |
| API Python | `POST /v1/moderation/jobs`, cổng 8091 | `POST /v3/analyze`, cổng 8001 |
| Đầu ra | Ba nhãn + confidence/score từng lớp | Tín hiệu ML, coverage cửa sổ, metadata, R01–R06, mức ưu tiên |
| Trạng thái | Tùy chọn, thiếu dataset/checkpoint trong repo | Tùy chọn, đã tích hợp và có báo cáo kiểm thử lịch sử; thiếu source/checkpoint/dataset v3 trong repo |

`SecurityTransformerScannerService` là scanner regex/heuristic, không phải mô hình Transformer được huấn luyện mặc dù tên class có chữ Transformer.

### 7.5. Hybrid v3 — mô hình, quy tắc và quyết định của Admin

Theo hợp đồng `HybridModerationClient`, fixture `hybrid-response.json` và [ML readiness](docs/thesis/01_project_audit/ml_readiness.md), dịch vụ v3 trả metadata:

- Model nền: `FacebookAI/xlm-roberta-base`; phiên bản API `0.3.0`.
- Sliding Window: tối đa 256 token/cửa sổ; overlap 64 content token theo fixture/báo cáo, yêu cầu phủ đầy đủ nội dung.
- `best_epoch=3`; ngưỡng tham chiếu từ validation tiếng Anh khoảng `0.512262`.
- `score_type=weighted_softmax_uncalibrated`; `scope=EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`.

Đây là metadata được ghi nhận ở contract/báo cáo thử nghiệm, **không phải kết quả tái huấn luyện hoặc xác nhận chất lượng mô hình trong README**. Tín hiệu lấy từ điểm cửa sổ cao nhất không phải xác suất lừa đảo đã hiệu chỉnh. Ngưỡng tiếng Anh không chứng minh tính chính xác trên tiếng Việt.

| Lớp | Trách nhiệm |
| --- | --- |
| Security scanner | Quét nguy cơ kỹ thuật; chính sách hiện có có thể chặn nội dung độc hại |
| XLM-R | Tín hiệu rủi ro văn bản, không tự kết luận tin là lừa đảo |
| R01–R06 | Quy tắc dấu hiệu rủi ro tuyển dụng trong dịch vụ v3 |
| R07 | Kiểm tra tính nhất quán nội bộ doanh nghiệp, membership và tên miền |
| R08 | Kiểm tra nguy cơ mạo danh dựa trên nguồn tham chiếu đáng tin cậy đã cấu hình |

R07/R08 nằm ở Spring Boot, không phải các lớp dự đoán XLM-R. R08 thiếu nguồn tham chiếu thì có thể trả `NOT_EVALUATED`; thiếu dữ liệu trả `INSUFFICIENT_DATA`. Không crawler xác minh pháp lý bên ngoài mặc định.

### 7.6. Luồng kiểm duyệt và xử lý bất đồng bộ

```mermaid
flowchart TD
    A["Recruiter tạo / sửa / mở lại tin"] --> B["Kiểm tra quyền và quét nội dung"]
    B -->|"Mối đe dọa kỹ thuật theo chính sách"| X["Chặn / REJECTED"]
    B -->|"Tiếp nhận"| C["PENDING_APPROVAL"]
    C -->|"Hybrid automatic bật"| Q["Lưu task cùng transaction"]
    C -->|"Manual mode"| M["Admin yêu cầu phân tích"]
    Q --> W["Worker claim bằng SKIP LOCKED"]
    W --> API["Gọi FastAPI v3 ngoài transaction"]
    M --> API
    API --> H{"Kết quả hợp lệ và còn đúng phiên bản nội dung?"}
    H -->|"Có"| D["Lưu assessment"]
    H -->|"Lỗi / timeout"| F["UNAVAILABLE / retry có giới hạn"]
    H -->|"Nội dung hoặc trạng thái thay đổi"| S["STALE / bỏ kết quả đến muộn"]
    D --> R["Admin xem điểm, rule hits, R07/R08"]
    F --> R
    S --> R
    C -->|"Duyệt thủ công vẫn khả dụng"| R
    R -->|"Duyệt"| P["PUBLISHED"]
    R -->|"Từ chối"| J["REJECTED"]
    P -->|"Đóng tin"| K["CLOSED"]
    K -->|"Mở lại"| C
```

Khi bật Hybrid automatic, task được lưu trong PostgreSQL cùng transaction nghiệp vụ. Worker sử dụng khóa `FOR UPDATE SKIP LOCKED`, lease và claim token; gọi ML ngoài transaction và kiểm tra lại hash SHA-256, phiên bản chính sách, trạng thái tin trước khi lưu. Retry mặc định tối đa 3 lần thử tổng cộng, backoff 10 giây rồi 20 giây; lease mặc định 120 giây. Đây là at-least-once inference, không bảo đảm HTTP exactly-once.

Trạng thái tác vụ: `PENDING`, `PROCESSING`, `RETRY_PENDING`, `COMPLETED`, `FAILED`, `STALE`. Trạng thái phân tích gồm `NOT_ANALYZED`, `DISABLED`, `UNAVAILABLE`, `COMPLETED`. Mức ưu tiên `HIGH`, `ELEVATED`, `STANDARD` hỗ trợ sắp xếp kiểm duyệt, không phải nhãn fraud. Backend giữ assessment theo hash/policy; không hiển thị kết quả cũ như kết quả của nội dung mới.

Trang `/admin/jobs` hiển thị thống kê, danh sách và drawer chi tiết; có polling giới hạn khi đang xử lý. Việc duyệt/từ chối tin là quyết định nghiệp vụ của Admin. Hybrid không tự approve/reject dựa vào điểm ML; scanner kỹ thuật có chính sách chặn độc lập. Luồng mở lại chuyển tin về `PENDING_APPROVAL`, không tự publish. Xem báo cáo tích hợp, automation, UI và company verification tại mục 11.

## 8. Cơ sở dữ liệu và dataset

### 8.1. Cấu trúc dữ liệu

Thiết kế PostgreSQL sau khi áp dụng đầy đủ hai migration Hybrid có 19 bảng, gồm 17 bảng nghiệp vụ/kiểm tra bảo mật ban đầu và 2 bảng Hybrid. Schema dev có bảng assessment; hàng đợi tự động yêu cầu PostgreSQL và migration tương ứng.

| Nhóm | Bảng |
| --- | --- |
| Xác thực | `roles`, `users` |
| Ứng viên / CV | `candidate_profiles`, `candidate_skills`, `resumes`, `cv_security_checks` |
| Doanh nghiệp | `companies`, `company_recruiters` |
| Việc làm | `jobs`, `job_skills`, `skills`, `saved_jobs` |
| Ứng tuyển / phỏng vấn | `applications`, `interviews` |
| Chatbot | `chat_sessions`, `chat_messages` |
| Thông báo | `notifications` |
| Hybrid | `job_moderation_assessments`, `job_moderation_tasks` |

`job_moderation_assessments` lưu kết quả và lịch sử theo job, content hash, policy; `job_moderation_tasks` lưu trạng thái hàng đợi, số lần thử, lease, token và tham chiếu assessment. Không coi số bảng trên là xác nhận mọi database local đã chạy migration. Danh mục là enum, không có bảng categories riêng.

Xem [schema.sql](hirify-backend/src/main/resources/schema.sql), [migrations](hirify-backend/db/migrations/) và [database audit](docs/thesis/01_project_audit/database_audit.md). SQL migration thủ công không mặc nhiên được Flyway áp dụng.

### 8.2. Dữ liệu nghiệp vụ

[dataset/](dataset/) cung cấp dữ liệu mẫu/kiểm thử doanh nghiệp, việc làm, kỹ năng, danh mục, ứng viên, CV PDF/DOCX và ca kiểm thử matching. Báo cáo dataset mô tả 20 CV đối sánh và 30 ca matching; các con số này không phải số lượng của dataset huấn luyện ML hoặc trạng thái database đang chạy. API upload CV hiện hỗ trợ PDF; DOCX trong dataset phục vụ mục đích dữ liệu mẫu.

- [Hướng dẫn nạp dataset](dataset/HUONG_DAN_SU_DUNG.md)
- [Tài liệu dataset](dataset/reports/DATASET_DOCUMENTATION.md)
- [Báo cáo dữ liệu đồ án](dataset/reports/THESIS_DATASET_REPORT.md)
- [Dataset contract PhoBERT](hirify-ml/data/README.md)

| Script | Mục đích |
| --- | --- |
| `hirify-backend/src/main/resources/seed-postgres.sql` | Seed PostgreSQL |
| `dataset/sql/seed_hirify_dataset_postgres.sql` | Seed dataset PostgreSQL |
| `dataset/sql/seed_hirify_dataset_h2.sql` | Seed H2 |
| `dataset/sql/seed_interviews.sql` | Dữ liệu phỏng vấn |
| `dataset/sql/seed_notifications.sql` | Dữ liệu thông báo |
| `dataset/sql/full_reset_and_seed_postgres.sql` | Reset và seed toàn bộ (**phá hủy dữ liệu**) |

Chỉ chạy seed trên database local/kiểm thử đã xác định đích và sao lưu. Không chạy reset trên database có dữ liệu cần giữ. Dataset nghiệp vụ không thay thế bộ dữ liệu gắn nhãn kiểm duyệt.

## 9. API và điều hướng

### REST API

Base URL mặc định: `http://localhost:8080/api/v1`. Xem Swagger để biết body, response, validation và quyền chính xác.

| Nhóm | Endpoint tiêu biểu (sau prefix /api/v1) |
| --- | --- |
| Auth | `/auth/login`, `/auth/register`, `/auth/verify-registration-otp`, `/auth/refresh`, `/auth/me` |
| Public | `/home/stats`, `/jobs`, `/jobs/{id}`, `/companies`, `/companies/{companyId}/jobs` |
| Candidate | `/candidate/profile`, `/candidate/resumes`, `/candidate/saved-jobs` |
| CV | `/resumes/files/{storedFileName}`, `/candidate/resumes/{id}/parse`, `/candidate/profile/auto-fill-from-cv/{resumeId}` |
| Applications | `/applications/apply`, `/applications/my-applications`, `/applications/companies/{companyId}` |
| Recruiter | `/recruiter/companies`, `/recruiter/companies/{companyId}/jobs` |
| Matching | `/candidate/recommendations`, `/recommendations`, `/recruiter/companies/{companyId}/jobs/{jobId}/recommended-candidates` |
| Interviews | `/candidate/interviews`, `/applications/{applicationId}/interview` |
| Chat | `/chat/message`, `/chat/stream`, `/chat/sessions`, `/chat/messages/{messageId}/feedback` |
| Notifications | `/notifications`, `/notifications/unread-count` |
| Admin | `/admin/dashboard/stats`, `/admin/users`, `/admin/companies`, `/admin/jobs`, `/admin/categories`, `/admin/skills`, `/admin/chat-logs` |

Các endpoint chuyên biệt Hybrid dưới prefix `/api/v1/admin/moderation/jobs`:

| Method | Path | Mục đích |
| --- | --- | --- |
| GET | `/hybrid` | Danh sách phục vụ kiểm duyệt |
| GET | `/hybrid/summary` | Thống kê |
| GET | `/hybrid/{jobId}` | Chi tiết phục vụ giao diện |
| GET | `/{jobId}/hybrid` | Kết quả hiện hành và trạng thái tự động |
| POST | `/{jobId}/hybrid` | Yêu cầu phân tích từ nội dung đã lưu; không nhận score từ Recruiter |
| GET | `/{jobId}/company-verification` | R07/R08 |
| POST | `/{jobId}/company-verification/refresh` | Kiểm tra lại thông tin doanh nghiệp |
| PATCH | `/{jobId}/approve`, `/{jobId}/reject` | Quyết định nghiệp vụ của Admin |

Python sử dụng endpoint riêng, không có prefix `/api/v1`: legacy `GET /health` và `POST /v1/moderation/jobs`; Hybrid v3 `POST /v3/analyze` trên dịch vụ bên ngoài.

### Frontend routes

Khai báo tại [App.jsx](hirify-frontend/src/App.jsx).

| Khu vực | Routes |
| --- | --- |
| Public | `/`, `/jobs`, `/jobs/:id`, `/companies`, `/companies/:id`, `/about`, `/terms`, `/privacy` |
| Auth | `/login`, `/register`, `/verify-registration`, `/forgot-password` |
| Candidate | `/candidate`, `/candidate/profile`, `/candidate/cv`, `/candidate/applications`, `/candidate/saved`, `/candidate/recommendations`, `/candidate/ai` |
| Recruiter | `/recruiter`, `/recruiter/company`, `/recruiter/jobs`, `/recruiter/jobs/new`, `/recruiter/jobs/:id/edit`, `/recruiter/applications`, `/recruiter/statistics`, `/recruiter/recommendations`, `/recruiter/ai` |
| Admin | `/admin`, `/admin/users`, `/admin/companies`, `/admin/jobs`, `/admin/categories`, `/admin/skills`, `/admin/chat-logs` |
| Fallback | `/404` |

Route guard phía frontend hỗ trợ trải nghiệm điều hướng; quyền thực tế phải được backend cưỡng chế.

## 10. Kiểm thử và QA

### 10.1. Lệnh kiểm thử

Frontend:

```bash
cd hirify-frontend
npm ci
npm run test:unit
npm run build
```

Backend (unit, MockMvc và H2):

```bash
cd hirify-backend
mvn -B test -Dspring.profiles.active=dev
```

E2E từ repository root, dùng runner cô lập PostgreSQL/Redis/SMTP và frontend production build:

```bash
bash scripts/e2e/run.sh
# Tùy chọn: cần Gemini API key hợp lệ, kết nối mạng và có thể phát sinh phí
E2E_LIVE_AI=1 bash scripts/e2e/run.sh
```

Xem [scripts/e2e/README.md](scripts/e2e/README.md) để chuẩn bị Python 3.11, PostgreSQL tools, Redis, Chrome và các cổng. Không chạy trực tiếp Playwright bỏ qua isolation guard. Live AI test không bật thì bị skip, không được tính là pass.

ML legacy (sau khi cài môi trường ảo riêng):

```bash
cd hirify-ml
source .venv/bin/activate
PYTHONPATH=. pytest -q
```

Live Hybrid (chỉ khi có dịch vụ v3 đúng contract và database `jobportal_ml_test` đã chuẩn bị):

```bash
HIRIFY_LIVE_AUTOMATION_TEST=true HIRIFY_LIVE_HYBRID_TEST=true \
  HIRIFY_TEST_DB_USER=your_local_role JAVA_HOME=/path/to/java17 \
  mvn -f hirify-backend/pom.xml \
  -Dtest=HybridAutomationPostgresIntegrationTest,HybridModerationPostgresIntegrationTest test
```

Cung cấp `HIRIFY_TEST_DB_PASSWORD` nếu cần. Không chạy live suite trên database chính. Kiểm thử contract/stub không chứng minh hiệu quả phân loại của model.

CI: [verify-frontend-backend.yml](.github/workflows/verify-frontend-backend.yml) chạy `npm ci`, frontend unit tests, build và Maven dev tests cho PR vào main. Chưa tự động chạy toàn bộ E2E, live Hybrid hay đánh giá ML.

### 10.2. Kết quả đã ghi nhận

Các lượt thực thi khác nhau có phạm vi và môi trường khác nhau, không cộng dồn thành một số lượng test duy nhất.

| Báo cáo / giai đoạn | Kết quả được ghi nhận |
| --- | --- |
| [P2.7E – 27/11/2026](docs/verification/P27E_REPORT.md) | 12/12 Playwright E2E; 170 backend test; 14 frontend unit test; 9 ML contract test |
| [Hybrid integration – 9.4B](docs/verification/ML_HYBRID_INTEGRATION_REPORT.md) | 11 ca HTTP tích hợp Spring Boot/PostgreSQL/FastAPI thực |
| [Hybrid automation – 9.5](docs/verification/ML_HYBRID_AUTOMATION_REPORT.md) | 232 backend test, bao gồm 15 live automation và 11 live integration |
| [Hybrid Admin UI – 9.6](docs/verification/ML_HYBRID_ADMIN_UI_REPORT.md) | 237 backend test, 18 frontend unit test, 15/15 kịch bản E2E |
| [Company verification – 9.7](docs/verification/ML_HYBRID_COMPANY_VERIFICATION_REPORT.md) | 248/248 backend test |
| [Full user journey – 9.7.1](docs/verification/FULL_USER_JOURNEY_REGRESSION_REPORT.md) | 249/249 backend và 21/21 frontend test |
| [QA evidence index – 02/12/2026](HIRIFY_TEST_REPORT_FINAL/05_Test_Evidence_Index.md) | 271 lượt backend theo báo cáo (247 unit/MockMvc + 16 H2 + 8 PostgreSQL); 21 frontend unit; 9 ML contract trong venv; 3/3 Chrome E2E; 8/8 kiểm tra live Gemini theo từng pha |
| [Test audit – 02/12/2026](docs/thesis/01_project_audit/test_audit.md) | Audit ghi nhận 273 lượt Surefire tại thời điểm kiểm tra: 249 unit/MockMvc + 16 H2 + 8 PostgreSQL, không fail/error/skip |

Bộ QA cuối có danh mục **114 test case**; không đồng nghĩa 114/114 đã pass. [Cross-audit](docs/thesis/01_project_audit/cross_audit.md) giải thích 271 và 273 là số liệu lịch sử từ các lần thực thi/đối chiếu khác nhau. Một số log và script E2E giai đoạn 9.6 nằm ngoài repo, nên không thể tái lập mọi bằng chứng chỉ từ mã nguồn hiện có.

### 10.3. Defect và blocker

| Hạng mục | Trạng thái theo mã nguồn và báo cáo hiện có |
| --- | --- |
| DEF-01 – LazyInitializationException khi parse CV ngầm | PR #60 đã sửa code và bổ sung hồi quy; cần xác nhận bằng lần chạy chốt sau merge |
| DEF-02 – Route không tồn tại trả 500 | PR #60 bổ sung handler `NoResourceFoundException` trả 404 và test hồi quy; cần lần chạy chốt |
| DEF-03 – Tương thích httpx/Starlette trong Python global | Chưa đóng; kiểm thử đã pass trong venv ở đợt QA nhưng cần ghim/đồng bộ dependency |
| BLK-01 – Live Hybrid v3 | Cần khôi phục source/checkpoint dịch vụ v3 và chạy lại suite trên PostgreSQL test; PhoBERT legacy không thay thế được hợp đồng này |
| BLK-02 – SMTP thật | Cần xác minh email thực sự đến đích; SMTP sink không chứng minh gửi ngoài hệ thống |
| BLK-03 – Một số ca fallback SSE và timeout matching | Chưa đủ bằng chứng kiểm thử tương ứng |

Checklist QA là ảnh chụp lịch sử trước một số bản vá; không sửa trạng thái lịch sử của báo cáo. Các bản sửa DEF-01/02 được xác nhận trong mã nguồn và test mới tại mốc README, nhưng không tuyên bố đã chạy lại toàn bộ test trên `ee35aaf`.

## 11. Tài liệu kỹ thuật và đồ án

### Tài liệu tổng quan và lập kế hoạch

- [Kế hoạch đồ án](docs/plan.md), [quyết định thiết kế](docs/decisions.md), [project context](docs/project_context.md).
- [Kế hoạch phân chia công việc (PDF)](docs/Ke_hoach_phan_chia_cong_viec_do_an_tuyen_dung_AI_nhom_2_nguoi.pdf).
- [Báo cáo audit ML](docs/ml_thesis_audit.md).

### Kiểm toán kỹ thuật

- [Cấu trúc dự án](docs/thesis/01_project_audit/project_structure.md)
- [Frontend](docs/thesis/01_project_audit/frontend_audit.md) · [Backend](docs/thesis/01_project_audit/backend_audit.md) · [Database](docs/thesis/01_project_audit/database_audit.md)
- [AI](docs/thesis/01_project_audit/ai_audit.md) · [Kiểm thử](docs/thesis/01_project_audit/test_audit.md)
- [Cross-audit](docs/thesis/01_project_audit/cross_audit.md) · [ML readiness](docs/thesis/01_project_audit/ml_readiness.md)

### Bằng chứng kiểm thử

- [Báo cáo P2.7E](docs/verification/P27E_REPORT.md)
- [Hybrid integration](docs/verification/ML_HYBRID_INTEGRATION_REPORT.md)
- [Hybrid automation](docs/verification/ML_HYBRID_AUTOMATION_REPORT.md)
- [Hybrid Admin UI](docs/verification/ML_HYBRID_ADMIN_UI_REPORT.md)
- [Company verification](docs/verification/ML_HYBRID_COMPANY_VERIFICATION_REPORT.md)
- [Full user journey regression](docs/verification/FULL_USER_JOURNEY_REGRESSION_REPORT.md)
- [Bộ báo cáo QA cuối](HIRIFY_TEST_REPORT_FINAL/) — test case Excel, bản compact, Word, PDF, defect log, evidence index và checklist retest.

### Nguyên tắc dùng tài liệu

Các audit, plan, README module và báo cáo thực nghiệm ghi nhận những giai đoạn khác nhau. Khi viết đồ án, ưu tiên mã nguồn tại commit đang xét, đối chiếu từng claim với bằng chứng tương ứng và ghi rõ ngày/phạm vi test. Các mục trong plan chưa mặc nhiên là chức năng đã triển khai. Không dùng log đường dẫn máy cá nhân làm bằng chứng đã có thể tải xuống trong repository.

## 12. Giới hạn và hướng phát triển

| Hạng mục | Giới hạn / hướng tiếp tục |
| --- | --- |
| Nghiệp vụ và bảo mật | Hoàn thiện retest sau PR #60, kiểm tra quyền sở hữu, dữ liệu thực, tải đồng thời và bảo mật triển khai |
| Chatbot / CV | Phụ thuộc API key, quota, model và mạng; cần đo chất lượng phản hồi, độ chính xác trích xuất/parse CV, xác minh OpenAI fallback và SMTP thật |
| Matching | Cần đánh giá xếp hạng trên bộ test được chuẩn hóa; chưa chứng minh trọng số tối ưu; chưa có semantic search/RAG |
| ML Hybrid v3 | Cần khôi phục source, checkpoint, dataset, split, cấu hình train và evaluation artifacts; chưa tái lập được thực nghiệm từ repo |
| Đánh giá tiếng Việt | Cần dữ liệu gắn nhãn độc lập, kiểm soát leakage, baseline TF-IDF + Logistic Regression, Precision/Recall/F1/PR-AUC và confusion matrix; chưa công bố độ chính xác XLM-R trên tiếng Việt |
| Xác minh doanh nghiệp | R07 là kiểm tra nhất quán nội bộ; R08 cần dữ liệu tham chiếu có căn cứ, không phải xác minh pháp lý tự động |
| Vận hành | Cần TLS, authentication nội bộ nếu ML chạy từ xa, kiểm soát tài nguyên, quan sát hệ thống, backup/restore và quy trình release |

**Ưu tiên tiếp theo:** chạy retest cô lập sau bản vá DEF-01/02, xử lý DEF-03 và các blocker còn mở, khôi phục thực nghiệm XLM-R v3, hoàn thiện đánh giá tiếng Việt và liên kết kết quả có thể tái lập với báo cáo đồ án.

---

**Hirify** — Nền tảng tuyển dụng trực tuyến tích hợp AI hỗ trợ tuyển dụng và kiểm duyệt nội dung.
