# Hirify — Nền tảng Tuyển dụng Trực tuyến Tích hợp AI

> Nền tảng kết nối ứng viên, nhà tuyển dụng và quản trị viên trên kiến trúc full-stack hiện đại; tích hợp trợ lý tư vấn nghề nghiệp thời gian thực, trích xuất và phân tích CV tự động, gợi ý việc làm theo trọng số đa tiêu chí và hệ thống hỗ trợ phát hiện tin tuyển dụng có dấu hiệu rủi ro bằng mô hình ngôn ngữ XLM-RoBERTa kết hợp bộ quy tắc ngữ nghĩa tiếng Việt.

![React](https://img.shields.io/badge/React-19.3-149eca?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.3-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06b6d4?logo=tailwindcss&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5.6-6db33f?logo=springboot&logoColor=white)
![Java](https://img.shields.io/badge/Java-17-ed8b00?logo=openjdk&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169e1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-dc382d?logo=redis&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-2.8-ee4c2c?logo=pytorch&logoColor=white)
![Docker Compose](https://img.shields.io/badge/Docker_Compose-Full_Stack-2496ed?logo=docker&logoColor=white)

## Mục lục

- [1. Giới thiệu dự án](#1-giới-thiệu-dự-án)
- [2. Tính năng chính](#2-tính-năng-chính)
- [3. Công nghệ sử dụng](#3-công-nghệ-sử-dụng)
- [4. Kiến trúc hệ thống](#4-kiến-trúc-hệ-thống)
- [5. Cấu trúc dự án](#5-cấu-trúc-dự-án)
- [6. Các chức năng ứng dụng AI](#6-các-chức-năng-ứng-dụng-ai)
- [7. Cơ sở dữ liệu](#7-cơ-sở-dữ-liệu)
- [8. Hướng dẫn cài đặt và triển khai](#8-hướng-dẫn-cài-đặt-và-triển-khai)
- [9. API Documentation](#9-api-documentation)
- [10. Kiểm thử](#10-kiểm-thử)
- [11. Bảo mật](#11-bảo-mật)
- [12. Giới hạn và hướng phát triển](#12-giới-hạn-và-hướng-phát-triển)

---

## 1. Giới thiệu dự án

**Hirify** là đồ án tốt nghiệp xây dựng nền tảng tuyển dụng trực tuyến hoàn chỉnh từ giao diện người dùng, dịch vụ nghiệp vụ backend, cơ sở dữ liệu quan hệ, bộ nhớ đệm phân tán cho đến dịch vụ suy luận học máy độc lập và hạ tầng triển khai container.

### Bài toán thực tế & Mục tiêu
- **Chuẩn hóa quy trình tuyển dụng:** Hỗ trợ doanh nghiệp quản lý nhiều nhân sự tuyển dụng dưới một pháp nhân thống nhất, quản lý tin đăng và theo dõi ứng viên xuyên suốt từ lúc nộp hồ sơ đến lịch phỏng vấn.
- **Giảm thao tác thủ công cho người dùng:** Tự động bóc tách thông tin từ tệp CV PDF để điền hồ sơ ứng viên, gợi ý việc làm phù hợp theo kỹ năng và xếp hạng ứng viên theo mức độ tương thích.
- **Hỗ trợ tư vấn kịp thời:** Cung cấp trợ lý hội thoại AI theo ngữ cảnh vai trò (ứng viên hoặc nhà tuyển dụng) với phản hồi truyền phát trực tuyến.
- **Tăng cường an toàn nội dung tuyển dụng:** Kết hợp bộ lọc kỹ thuật (XSS, SQL injection, prompt injection) với mô hình học sâu XLM-RoBERTa và bộ quy tắc dấu hiệu rủi ro tiếng Việt để hỗ trợ quản trị viên phát hiện sớm các tin tuyển dụng có dấu hiệu lừa đảo (thu phí, đặt cọc, yêu cầu OTP, việc nhẹ lương cao) mà vẫn giữ quyền quyết định cuối cùng ở con người.

### Đối tượng sử dụng
| Vai trò | Mô tả |
| --- | --- |
| **Khách truy cập** | Xem thống kê nền tảng, tìm kiếm và lọc việc làm, xem hồ sơ doanh nghiệp công khai, đăng ký tài khoản hoặc khôi phục mật khẩu |
| **Ứng viên (Candidate)** | Xây dựng hồ sơ nghề nghiệp, tải lên và phân tích CV PDF, nhận gợi ý việc làm, lưu tin, ứng tuyển, theo dõi lịch phỏng vấn và trò chuyện với AI |
| **Nhà tuyển dụng (Recruiter)** | Tạo hoặc xin gia nhập doanh nghiệp, phân quyền nội bộ (`MAIN_HR` / `HR`), đăng và quản lý tin tuyển dụng, duyệt hồ sơ, đặt lịch phỏng vấn và xem xếp hạng ứng viên |
| **Quản trị viên (Admin)** | Quản lý tài khoản, phê duyệt doanh nghiệp, quản lý danh mục kỹ năng, giám sát nhật ký chatbot và kiểm duyệt tin tuyển dụng với hỗ trợ cảnh báo AI |

---

## 2. Tính năng chính

### Khu vực Công khai & Xác thực
- Trang chủ hiển thị số liệu thực tế về việc làm và doanh nghiệp; trang danh sách việc làm và doanh nghiệp hỗ trợ tìm kiếm từ khóa, lọc theo ngành nghề, địa điểm, hình thức làm việc, mức lương và phân trang.
- Các trang thông tin tĩnh: Giới thiệu (`/about`), Điều khoản sử dụng (`/terms`) và Chính sách bảo mật (`/privacy`).
- Luồng xác thực đầy đủ: đăng ký tài khoản kèm xác thực mã OTP qua email, đăng nhập cấp cặp JWT Access Token & Refresh Token, tự động làm mới phiên đăng nhập, quên/đặt lại mật khẩu qua OTP và đổi mật khẩu.

### Phân hệ Ứng viên (`/candidate/*`)
- **Tổng quan & Hồ sơ:** Dashboard tóm tắt tiến độ hồ sơ, mức độ hoàn thiện thông tin cá nhân, kỹ năng, kinh nghiệm và vị trí mong muốn.
- **Quản lý & Phân tích CV:** Tải lên tệp CV định dạng PDF (tối đa 5 MB), lưu trữ tệp an toàn trên backend, xem trước PDF trực tiếp, trích xuất văn bản và phân tích cấu trúc tự động để điền vào hồ sơ cá nhân.
- **Ứng tuyển & Theo dõi:** Lưu/bỏ lưu việc làm quan tâm, nộp hồ sơ ứng tuyển kèm CV và thư xin việc, theo dõi trạng thái hồ sơ, xem lịch phỏng vấn và nhận thông báo cập nhật.
- **Gợi ý việc làm & Trợ lý AI:** Xem danh sách việc làm được chấm điểm phù hợp kèm phân tích chi tiết theo từng tiêu chí; trao đổi với chatbot tư vấn nghề nghiệp và đánh giá chất lượng câu trả lời.

### Phân hệ Nhà tuyển dụng (`/recruiter/*`)
- **Quản lý Doanh nghiệp & Đa nhân sự:** Tạo hồ sơ doanh nghiệp mới hoặc tìm kiếm và gửi yêu cầu gia nhập doanh nghiệp có sẵn; phân tách quyền `MAIN_HR` (phê duyệt/từ chối thành viên gia nhập, chỉnh sửa hồ sơ công ty) và `HR` thông thường.
- **Quản lý Tin tuyển dụng:** Tạo, chỉnh sửa, đóng, mở lại hoặc xóa tin tuyển dụng. Tin tuyển dụng mới hoặc tin được mở lại đều đi qua trạng thái chờ duyệt (`PENDING_APPROVAL`) để quản trị viên kiểm soát trước khi hiển thị công khai (`PUBLISHED`).
- **Tuyển dụng & Xếp hạng ứng viên:** Quản lý danh sách hồ sơ ứng tuyển, cập nhật trạng thái xử lý, lên lịch phỏng vấn (trực tiếp hoặc trực tuyến), xem thống kê tuyển dụng từ dữ liệu thực và xem danh sách ứng viên được xếp hạng theo từng tin tuyển dụng.

### Phân hệ Quản trị viên (`/admin/*`)
- **Quản trị Hệ thống:** Dashboard thống kê tổng quan, quản lý người dùng (khóa/mở tài khoản), phê duyệt/từ chối/xóa doanh nghiệp, quản lý CRUD từ điển kỹ năng, xem 7 nhóm ngành nghề chuẩn và theo dõi nhật ký hội thoại AI.
- **Kiểm duyệt Tin tuyển dụng thông minh:**
  - Hàng đợi kiểm duyệt đồng bộ bộ đếm thống kê, bộ lọc và sắp xếp theo hai mức kết quả rõ ràng: **An toàn** (màu xanh lá — chưa phát hiện tín hiệu rủi ro) và **Cần xem xét** (màu vàng cam — có tín hiệu rủi ro từ mô hình hoặc quy tắc).
  - Xử lý tách biệt các trạng thái chưa phân tích, đang xử lý trong hàng đợi hoặc phân tích thất bại; tuyệt đối không mặc định các trạng thái này là **An toàn**.
  - Ngăn chi tiết bài đăng hiển thị đầy đủ thông tin phân tích chuyên sâu (tín hiệu mô hình, độ phủ nội dung toàn văn, các quy tắc rủi ro khớp được kèm hướng dẫn rà soát, kiểm tra tính nhất quán doanh nghiệp) và lưu ý rõ ràng rằng kết quả AI chỉ mang tính tham khảo hỗ trợ quyết định thủ công.

---

## 3. Công nghệ sử dụng

| Tầng hệ thống | Công nghệ & Thư viện |
| --- | --- |
| **Frontend** | React 19.3, Vite 8.3, React Router 8.4, Tailwind CSS 4.3, Axios 1.20, Lucide React, React Markdown (`remark-gfm`), Nginx 1.27 |
| **Backend** | Java 17, Spring Boot 3.5.6 (Spring Web, Spring Data JPA / Hibernate, Spring Security, Bean Validation, Spring Mail, Spring Data Redis, Spring Boot Actuator), Springdoc OpenAPI / Swagger UI 2.8.5 |
| **Xử lý tài liệu** | Apache PDFBox 2.0.31, Apache Tika 2.9.2 |
| **Database & Cache** | PostgreSQL 16 (lưu trữ chính), Redis 7 AOF (OTP, reset token, rate limiting), H2 Database (môi trường dev/test cô lập) |
| **AI & LLM** | Google Gemini API (với cơ chế fallback nhiều model), OpenAI API (dự phòng cho Chatbot), Server-Sent Events (SSE) |
| **Học máy (ML Service)** | Python 3.11, FastAPI, Uvicorn, PyTorch 2.8, Hugging Face Transformers, Tokenizers, SentencePiece, NumPy, mô hình XLM-RoBERTa |
| **Bảo mật** | JSON Web Token (JJWT HS256), BCrypt PasswordEncoder, BouncyCastle, Apache Commons Codec & Commons IO |
| **Triển khai & Kiểm thử** | Docker, Docker Compose (CPU & NVIDIA CUDA tùy chọn), GitHub Actions, JUnit 5, Mockito, MockMvc, Node.js Test Runner, Playwright 1.64, pytest |

---

## 4. Kiến trúc hệ thống

### Sơ đồ kiến trúc tổng thể

```mermaid
flowchart TD
    User["Người dùng (Khách / Ứng viên / Nhà tuyển dụng / Admin)"] --> FE["Frontend Container\nReact 19 + Vite + Nginx (:5173 -> :80)"]
    FE -->|"SPA Static Assets"| User
    FE -->|"Reverse Proxy /api/v1/* & SSE /api/v1/chat/stream"| BE["Backend Container\nSpring Boot 3.5.6 API (:8080)"]

    subgraph InternalNet["Mạng nội bộ Docker (hirify-network)"]
        BE -->|"JPA / Hibernate & Outbox Queue"| PG[("PostgreSQL 16\nhirify_postgres_data")]
        BE -->|"OTP / Reset Token / Rate Limit"| RD[("Redis 7 AOF\nhirify_redis_data")]
        BE -->|"Lưu trữ tệp CV PDF"| VOL[("Volume Uploads\nhirify_backend_uploads")]
        BE -->|"Worker bất đồng bộ & Phân tích thủ công\nPOST /v6/analyze"| ML["ML Service Container\nFastAPI + XLM-RoBERTa + Rules (:8006)"]
        WEIGHTS[("Trọng số XLM-RoBERTa trên Host\nMount Read-Only :ro")] -.-> ML
    end

    BE -.->|"Chatbot SSE / CV Parsing / Matching"| LLM["Google Gemini API / OpenAI Fallback"]
    BE -.->|"Gửi OTP & Thư mời phỏng vấn"| SMTP["SMTP Server (Tùy chọn)"]
```

### Luồng giao tiếp & Tổ chức mã nguồn
1. **Giao tiếp Client – Proxy – Backend:** Trình duyệt truy cập giao diện SPA qua Nginx (`http://localhost:5173`). Các yêu cầu API (`/api/*`) và luồng phản hồi hội thoại thời gian thực (`/api/v1/chat/stream`, tắt proxy buffering) được Nginx chuyển tiếp trực tiếp tới `backend:8080` trong mạng nội bộ Docker.
2. **Hàng đợi kiểm duyệt bền vững (Transactional Outbox):** Khi tin tuyển dụng được tạo mới hoặc cập nhật về trạng thái chờ duyệt, backend ghi tác vụ vào bảng `job_moderation_tasks` trong cùng transaction với tin đăng. Worker nền lấy tác vụ theo cơ chế khóa hàng (`FOR UPDATE SKIP LOCKED`) kèm thời hạn *lease* và tự động thử lại theo *exponential backoff* khi dịch vụ ML bận, gọi tới dịch vụ FastAPI nội bộ (`http://ml-hybrid-v6:8006/v6/analyze`) và lưu lịch sử đánh giá vào `job_moderation_assessments`.
3. **Phân tầng mã nguồn:**
   - **Frontend (`hirify-frontend/src/`):** Chia thành `pages/` (theo vai trò `public`, `candidate`, `recruiter`, `admin`, `shared`), `layouts/`, `components/`, `context/`, `services/` (Axios interceptors tự làm mới JWT) và `utils/`.
   - **Backend (`hirify-backend/src/main/java/com/example/jobportal/`):** Tổ chức theo `controller/`, `service/` & `service/impl/`, `repository/`, `entity/`, `dto/` (`request`/`response`), `security/` và `config/` (tự động khởi tạo vai trò, schema PostgreSQL bổ sung và tài khoản Admin an toàn).
   - **Dịch vụ học máy (`hirify-ml-v6/`):** Tách rời hoàn toàn khỏi backend Java, nạp trọng số read-only ở chế độ offline (`HF_HUB_OFFLINE=1`), cung cấp endpoint `/health` và `/v6/analyze`.

---

## 5. Cấu trúc dự án

```text
DATN-Hirify/
├── .env.example                     # Mẫu cấu hình biến môi trường cho Docker Compose
├── .gitignore                       # Loại trừ .env, uploads, trọng số mô hình, log và file tạm
├── docker-compose.yml               # Điều phối 5 dịch vụ full-stack (CPU mặc định)
├── docker-compose.gpu.yml           # Cấu hình mở rộng NVIDIA CUDA GPU cho dịch vụ ML
├── README.md                        # Tài liệu kỹ thuật & hướng dẫn triển khai dự án
├── start-all.sh / start-all.bat     # Script khởi chạy nhanh đa nền tảng (Docker / Dev)
├── run-local.sh                     # Chạy native toàn stack cho môi trường phát triển
├── update-dataset.sh / .ps1         # Script nạp dữ liệu mẫu PostgreSQL an toàn (UPSERT)
├── .github/workflows/               # CI tự động chạy test frontend & backend
├── hirify-frontend/                 # Ứng dụng web React 19 + Vite + Nginx
│   ├── Dockerfile                   # Multi-stage build Node 22 -> Nginx 1.27 Alpine
│   ├── nginx.conf                   # Cấu hình SPA fallback, reverse proxy & SSE streaming
│   ├── public/                      # Logo thương hiệu, H-mark & favicons
│   ├── src/                         # Mã nguồn giao diện theo từng vai trò
│   ├── tests/                       # 10 file unit test bằng Node.js test runner (39 test)
│   └── e2e/                         # Kiểm thử đầu-cuối Playwright
├── hirify-backend/                  # Dịch vụ REST API Spring Boot 3.5.6 (Java 17)
│   ├── Dockerfile                   # Multi-stage build Maven 3.9 -> Eclipse Temurin JRE 17
│   ├── pom.xml                      # Khai báo dependencies và plugins Maven
│   ├── db/migrations/               # 8 script SQL nâng cấp schema & index an toàn
│   ├── run-local.sh / run-local.ps1 # Chạy riêng backend với .env.local hoặc profile dev
│   └── src/
│       ├── main/java/com/example/jobportal/
│       │   ├── config/              # SecurityConfig, DatabaseSchemaInitializer, DataInitializer, ...
│       │   ├── controller/          # 16 REST controllers theo phân hệ
│       │   ├── dto/                 # Request & Response DTOs
│       │   ├── entity/              # 19 thực thể JPA ánh xạ cơ sở dữ liệu
│       │   ├── repository/          # Spring Data JPA repositories
│       │   ├── security/            # JWT Filter, TokenProvider, UserPrincipal
│       │   └── service/             # Nghiệp vụ, AI integrations & Moderation worker
│       ├── main/resources/          # application.yml, application-dev.yml, schema.sql, data.sql
│       └── test/                    # 63 file kiểm thử JUnit 5, Mockito & MockMvc
├── hirify-ml-v6/                    # Dịch vụ kiểm duyệt tin rủi ro Hybrid V6 (FastAPI + PyTorch)
│   ├── Dockerfile                   # Build image Python 3.11 (PyTorch 2.8 CPU / CUDA)
│   ├── app.py                       # FastAPI service (/health, /v6/analyze, threshold = 0.23)
│   ├── model_core.py                # Kiến trúc FullTextClassifier & sliding-window tokenization
│   ├── risk_rules.py                # Bộ quy tắc nhận diện dấu hiệu rủi ro tiếng Việt (R01–R06)
│   ├── models/README.md             # Hướng dẫn chuẩn bị thư mục trọng số mô hình
│   └── tests/                       # Unit test kiểm tra logic cửa sổ trượt và bộ quy tắc
├── dataset/                         # Bộ dữ liệu demo thiết yếu
│   ├── HUONG_DAN_SU_DUNG.md         # Hướng dẫn nạp dữ liệu mẫu & danh sách tài khoản demo
│   ├── cvs/pdf/                     # 20 CV PDF mẫu khớp 1-1 với 20 hồ sơ ứng viên
│   └── sql/                         # seed_hirify_dataset_postgres.sql (UPSERT) & clean_orphaned_records.sql
├── scripts/e2e/                     # Runner kiểm thử E2E cô lập (Docker mặc định / Native)
└── docs/                            # Tài liệu nộp đồ án tinh gọn
    ├── Bao_cao_DATN_Hirify_hoan_thien.pdf
    └── TEST_SUMMARY_REPORT.md
```

> **Lưu ý lưu trữ:** Các tài liệu nghiên cứu, mô-đun thử nghiệm PhoBERT cũ, bản xuất dữ liệu trung gian (CSV/JSON/XLSX/DOCX) và biên bản/bằng chứng kiểm thử chi tiết các đợt trước đã được sao lưu riêng ngoài repository (`DATN-Hirify-Archive`) để giữ mã nguồn gọn gàng.

---

## 6. Các chức năng ứng dụng AI

| Chức năng | Phương pháp & Công nghệ chính | Cơ chế an toàn / Fallback |
| --- | --- | --- |
| **Chatbot Tư vấn AI** | Google Gemini API (fallback model chain & OpenAI API), truyền phát **Server-Sent Events (SSE)** | Ngữ cảnh theo vai trò, *sliding window* 8 tin nhắn, Redis rate limit (fallback in-memory), chặn XML/prompt injection |
| **Phân tích CV Tự động** | Trích xuất văn bản bằng **Apache PDFBox** & **Apache Tika**, bóc tách JSON có cấu trúc qua **Google Gemini API** | Bộ nhớ đệm theo mã băm nội dung CV; trả về DTO rỗng an toàn nếu thiếu API key |
| **Gợi ý Việc làm & Xếp hạng Ứng viên** | Chấm điểm định lượng có trọng số **5 tiêu chí** kết hợp phân tích bổ trợ từ **Google Gemini API** | `BoundedTtlCache` (tối đa 5.000 mục, TTL 3 giờ), tự xóa cache khi sửa hồ sơ/tin; thoái lui về chấm điểm heuristic |
| **Phát hiện Tin tuyển dụng có dấu hiệu rủi ro** | Mô hình **XLM-RoBERTa** toàn văn (*sliding window* + *learned attention pooling*, ngưỡng `0.23`) kết hợp bộ quy tắc tiếng Việt `R01–R06` và kiểm tra doanh nghiệp `R07–R08` | Chỉ hỗ trợ cảnh báo (không tự động duyệt/từ chối tin); lưu hàng đợi bất đồng bộ kèm retry và bảo vệ trạng thái chưa phân tích |

### Chi tiết phương pháp triển khai
1. **Chatbot tư vấn nghề nghiệp và tuyển dụng (`GeminiChatService`):**
   - Duy trì phiên trò chuyện theo từng tài khoản, cắt tỉa lịch sử theo cửa sổ trượt gồm 8 tin nhắn gần nhất (4 cặp hỏi–đáp) và giới hạn độ dài đầu vào (2.000 ký tự) để kiểm soát token và độ trễ.
   - Truyền phát từng đoạn phản hồi về frontend qua SSE (`meta`, `chunk`, `done`, `error`), hỗ trợ đánh giá chất lượng câu trả lời (`GOOD` / `BAD`) để quản trị viên theo dõi.
2. **Trích xuất và phân tích CV tự động (`CvExtractorServiceImpl`, `CvParsingServiceImpl`):**
   - Sau khi xác thực tệp PDF hợp lệ, backend trích xuất văn bản bằng Apache PDFBox/Tika (giới hạn 5.000 ký tự đưa vào prompt) và dùng Gemini API ánh xạ chuẩn hóa thành danh sách kỹ năng, số năm kinh nghiệm, vị trí mong muốn, ngành nghề (theo 7 giá trị enum chuẩn) và tóm tắt để ứng viên tự động điền vào hồ sơ.
3. **Gợi ý việc làm & Xếp hạng ứng viên (`AiJobMatchingServiceImpl`):**
   - Sử dụng công thức chấm điểm định lượng đa tiêu chí minh bạch:
     $$\text{Score} = 0.50 \times S_{\text{kỹ năng}} + 0.20 \times S_{\text{địa điểm}} + 0.15 \times S_{\text{ngành nghề / vị trí}} + 0.10 \times S_{\text{mức lương}} + 0.05 \times S_{\text{kinh nghiệm}}$$
   - Tùy cấu hình `AI_MATCHING_STRATEGY` (`BOTH`, `CANDIDATE`, `RECRUITER`), hệ thống bổ sung phân tích ngữ nghĩa từ Gemini API trên tập ứng viên/việc làm tiềm năng bằng thread pool riêng (`aiMatchingExecutor`), lưu đệm trong `BoundedTtlCache` (3 giờ / 5.000 mục).
4. **Phát hiện tin tuyển dụng có dấu hiệu rủi ro (`hirify-ml-v6`, `HybridModerationService`, `CompanyVerificationService`):**
   - **Mô hình học sâu toàn văn (XLM-RoBERTa):** Chia toàn bộ nội dung bài đăng đã chuẩn hóa thành các cửa sổ trượt dài tối đa 512 token với độ chồng lấp 128 token (tối đa 128 cửa sổ, không cắt xén phần cuối văn bản), tổng hợp vector biểu diễn các cửa sổ bằng tầng *learned attention pooling* để tính điểm tín hiệu rủi ro chưa hiệu chỉnh, đối chiếu với ngưỡng phân loại `0.23`.
   - **Bộ quy tắc dấu hiệu rủi ro tiếng Việt (`R01–R06`):** Quét biểu thức chính quy có kiểm tra phủ định cục bộ đối với các hành vi: yêu cầu đóng phí tuyển dụng (`R01`), yêu cầu đặt cọc/ký quỹ (`R02`), yêu cầu cung cấp OTP/mật khẩu (`R03`), nạp tiền làm nhiệm vụ (`R04`), hứa hẹn việc nhẹ lương cao (`R05`) và ép chỉ liên hệ qua ứng dụng nhắn tin (`R06`).
   - **Kiểm tra doanh nghiệp độc lập (`R07–R08`):** Đánh giá tính nhất quán giữa hồ sơ doanh nghiệp, tên miền email nhà tuyển dụng và nguy cơ mạo danh thương hiệu trực tiếp trên PostgreSQL, tách biệt hoàn toàn với điểm số học máy.
   - **Nguyên tắc trình bày & kiểm duyệt:** Giao diện quản trị hợp nhất thành hai mức **An toàn** và **Cần xem xét**, giải thích rõ nhãn **An toàn** chỉ thể hiện hệ thống chưa phát hiện dấu hiệu rủi ro chứ không phải kết luận chắc chắn hợp lệ; quyền duyệt hoặc từ chối luôn thuộc về quản trị viên.

---

## 7. Cơ sở dữ liệu

Hệ thống sử dụng **PostgreSQL 16** (19 bảng) cho môi trường triển khai chính và **Redis 7** cho dữ liệu tạm thời có thời hạn sống (TTL).

### Các nhóm thực thể chính
| Nhóm nghiệp vụ | Các bảng trong PostgreSQL | Vai trò & Quan hệ chính |
| --- | --- | --- |
| **Người dùng & Phân quyền** | `roles`, `users`, `notifications` | Mỗi `users` gắn với 1 `roles` (`ROLE_ADMIN`, `ROLE_RECRUITER`, `ROLE_CANDIDATE`); thông báo gắn `user_id` |
| **Doanh nghiệp & Nhân sự** | `companies`, `company_recruiters` | Quản lý trạng thái duyệt công ty và thành viên (`MAIN_HR`/`HR`); chỉ mục duy nhất một phần đảm bảo mỗi công ty có tối đa 1 `MAIN_HR` được duyệt |
| **Ứng viên & Hồ sơ** | `candidate_profiles`, `candidate_skills`, `resumes`, `cv_security_checks`, `skills` | Hồ sơ ứng viên (`1-1` với `users`), nhiều kỹ năng (`N-N`), nhiều CV PDF (`1-N`) và nhật ký quét an toàn tệp CV |
| **Tuyển dụng & Phỏng vấn** | `jobs`, `job_skills`, `saved_jobs`, `applications`, `interviews` | Tin đăng thuộc `companies`, gắn nhiều `skills`; ứng viên lưu tin (`saved_jobs`) hoặc nộp đơn (`applications` gắn `job_id`, `candidate_id`, `resume_id`) kèm lịch phỏng vấn |
| **Kiểm duyệt AI & Hàng đợi** | `job_moderation_assessments`, `job_moderation_tasks` | Lưu kết quả đánh giá kiểm duyệt theo phiên bản nội dung (`content_hash`, `policy_version`) và hàng đợi xử lý bền vững có khóa *lease* |
| **Trợ lý Hội thoại AI** | `chat_sessions`, `chat_messages` | Lưu các phiên trò chuyện theo người dùng, nội dung tin nhắn và phản hồi đánh giá (`GOOD`/`BAD`) |

### Cơ chế lưu trữ & Khởi tạo an toàn
- **Bảo toàn dữ liệu lâu dài:** Dữ liệu PostgreSQL lưu tại named volume `hirify_postgres_data`, Redis AOF tại `hirify_redis_data` và tệp CV PDF tải lên tại `hirify_backend_uploads`.
- **Khởi tạo & Nâng cấp không phá hủy:**
  1. Hibernate (`ddl-auto: update`) tự động đồng bộ các bảng JPA cơ bản khi khởi động.
  2. `DatabaseSchemaInitializer` kiểm tra kết nối PostgreSQL và thực thi các câu lệnh bổ sung có điều kiện (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`) cho hàng đợi kiểm duyệt và chỉ mục hiệu năng mà không xóa hay ghi đè dữ liệu đang có.
  3. `DataInitializer` tạo 3 vai trò mặc định và hỗ trợ khởi tạo tài khoản Admin ban đầu một cách an toàn qua biến môi trường (chỉ tạo khi cơ sở dữ liệu chưa có tài khoản `ROLE_ADMIN` hoạt động nào).
- **Nạp dữ liệu mẫu tùy chọn:** Các script [`update-dataset.sh`](update-dataset.sh) và [`update-dataset.ps1`](update-dataset.ps1) thực thi [`seed_hirify_dataset_postgres.sql`](dataset/sql/seed_hirify_dataset_postgres.sql) bằng cơ chế `ON CONFLICT DO UPDATE` và tự đồng bộ lại các sequence ID, không dùng `DROP TABLE`.

---

## 8. Hướng dẫn cài đặt và triển khai

### Yêu cầu môi trường
- **Triển khai qua Docker Compose (Khuyên dùng — macOS, Windows, Linux):**
  - Docker Desktop (macOS/Windows) hoặc Docker Engine + Docker Compose v2 (Linux).
  - Khuyến nghị cấp tối thiểu **4 GB RAM** (tốt nhất **6 GB**) cho Docker VM để nạp mô hình XLM-RoBERTa (~1 GB).
  - *(Tùy chọn)* NVIDIA Driver + NVIDIA Container Toolkit trên Linux hoặc Windows WSL2 nếu muốn chạy suy luận ML trên GPU CUDA.
- **Chế độ chạy local thủ công (không dùng container ứng dụng):**
  - JDK 17, Maven 3.9+, Node.js 22+, Python 3.11+ (nếu chạy dịch vụ ML ngoài Docker).

---

### Cách 1: Khởi chạy toàn bộ hệ thống bằng Docker Compose

#### Bước 1. Clone repository
```bash
git clone https://github.com/hdangngx/DATN-Hirify.git
cd DATN-Hirify
```

#### Bước 2. Chuẩn bị trọng số mô hình cho dịch vụ ML
Vì lý do kích thước tệp lớn (~1 GB) và bảo mật repository, trọng số mô hình đã huấn luyện **không được commit lên GitHub**. Bạn cần chuẩn bị thư mục trọng số `hirify_emscad_virecax_fulltext/full/` chứa đầy đủ cấu trúc sau (chi tiết xem [hirify-ml-v6/models/README.md](hirify-ml-v6/models/README.md)):

```text
hirify_emscad_virecax_fulltext/full/
├── best_model.pt
├── encoder_config/
│   └── config.json
└── tokenizer/
    ├── sentencepiece.bpe.model
    ├── special_tokens_map.json
    ├── tokenizer.json
    └── tokenizer_config.json
```

Bạn có hai lựa chọn để cung cấp trọng số cho container `ml-hybrid-v6`:
- **Phương án A (đặt trực tiếp trong repo):** Sao chép thư mục trên vào `./hirify-ml-v6/models/hirify_emscad_virecax_fulltext/full/`.
- **Phương án B (mount trực tiếp từ vị trí khác trên máy):** Giữ nguyên thư mục trọng số ở ổ đĩa ngoài/thư mục song song và khai báo đường dẫn đó vào biến `HIRIFY_ML_V6_MODEL_HOST_PATH` trong `.env`.

#### Bước 3. Cấu hình biến môi trường (`.env`)
Sao chép tệp mẫu [`.env.example`](.env.example) thành `.env`:

```bash
cp .env.example .env
```
*(Trên Windows PowerShell: `Copy-Item .env.example .env`)*

Mở `.env` và cập nhật các biến quan trọng sau:

| Biến môi trường | Mô tả & Khuyến nghị cấu hình |
| --- | --- |
| `POSTGRES_PASSWORD` | Mật khẩu PostgreSQL (nếu dùng lại volume dữ liệu cũ, giữ đúng mật khẩu đã tạo trước đó) |
| `JWT_SECRET` | Chuỗi bí mật ký JWT HS256 tối thiểu 64 ký tự hex (tạo bằng `openssl rand -hex 32`) |
| `HIRIFY_ML_V6_MODEL_HOST_PATH` | Đường dẫn tới `.../hirify_emscad_virecax_fulltext/full` (mặc định `./hirify-ml-v6/models/hirify_emscad_virecax_fulltext/full`) |
| `ADMIN_BOOTSTRAP_ENABLED` | Đặt `true` để tự tạo tài khoản Admin nếu DB mới chưa có `ROLE_ADMIN` |
| `ADMIN_BOOTSTRAP_EMAIL` / `_PASSWORD` | Email và mật khẩu Admin khởi tạo (tối thiểu 8 ký tự; không ghi đè tài khoản đã tồn tại) |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` | *(Tùy chọn)* Khóa API cho Chatbot AI, Phân tích CV và bổ trợ Matching |
| `SPRING_MAIL_USERNAME` / `_PASSWORD` | *(Tùy chọn)* Tài khoản SMTP để gửi email OTP và thư mời phỏng vấn thật |

#### Bước 4. Khởi động toàn bộ 5 container
- **Mặc định dùng CPU (hoạt động trên macOS, Windows, Linux):**
  ```bash
  docker compose up -d --build
  # hoặc sử dụng script tiện ích (mặc định --docker: kiểm tra checkpoint, build image mới,
  # phát hiện xung đột cổng và chờ healthcheck sẵn sàng; thêm --no-build để bỏ qua build):
  ./start-all.sh           # macOS / Linux
  start-all.bat            # Windows
  ```
- **Tùy chọn kèm NVIDIA GPU (trên Linux / Windows WSL2 có NVIDIA Container Toolkit):**
  ```bash
  docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
  ```

#### Bước 5. Kiểm tra trạng thái & Truy cập hệ thống
Kiểm tra trạng thái healthcheck của cả 5 container (`ml-hybrid-v6` có `start_period: 120s` để nạp mô hình):

```bash
docker compose ps
```

| Dịch vụ | Địa chỉ truy cập mặc định | Mục đích |
| --- | --- | --- |
| **Frontend (Nginx + React)** | `http://localhost:5173` | Giao diện web cho Ứng viên, Nhà tuyển dụng, Admin & Reverse Proxy `/api/` |
| **Backend API** | `http://localhost:8080/actuator/health` | Kiểm tra tình trạng Spring Boot API |
| **Swagger UI / OpenAPI** | `http://localhost:8080/swagger-ui.html` | Tài liệu tương tác các endpoint REST API |
| **Dịch vụ ML** | `http://127.0.0.1:8006/health` | Trạng thái sẵn sàng mô hình XLM-RoBERTa & bộ quy tắc |

*(Tùy chọn)* Nếu khởi chạy trên database hoàn toàn mới và muốn nạp thêm dữ liệu mẫu (doanh nghiệp, việc làm, kỹ năng, ứng viên) theo cơ chế UPSERT an toàn:
```bash
./update-dataset.sh      # macOS / Linux
# hoặc .\update-dataset.ps1 trên Windows PowerShell
```
Xem danh sách tài khoản mẫu và 20 CV PDF tương ứng tại [`dataset/HUONG_DAN_SU_DUNG.md`](dataset/HUONG_DAN_SU_DUNG.md).

**Tra cứu nhanh mã OTP khi demo không cấu hình Gmail SMTP:**
```bash
# Liệt kê các khóa OTP đang hoạt động trong Redis (TTL 3 phút)
docker exec -it hirify-redis redis-cli KEYS "*otp*"
# Xem giá trị OTP theo khóa cụ thể
docker exec -it hirify-redis redis-cli GET "<ten-key-otp>"
# Hoặc xem nhanh trong log backend
docker compose logs -n 50 backend | grep -i otp
```

> **Lưu ý bảo toàn dữ liệu:** Dùng `docker compose down` để dừng các container mà vẫn giữ nguyên 100% database PostgreSQL, Redis và tệp CV upload. Tuyệt đối **không** chạy `docker compose down -v` trừ khi bạn chủ động muốn xóa sạch dữ liệu volume. Nếu cổng `5173`, `8080`, `8006`, `5432` hoặc `6379` đang bận, bạn có thể đổi cổng host trực tiếp trong `.env`.

---

### Cách 2: Chạy trên môi trường local thủ công (Dành cho phát triển)

1. **Chế độ nhanh với H2 In-Memory (không cần PostgreSQL):**
   ```bash
   cd hirify-backend
   SPRING_PROFILES_ACTIVE=dev mvn spring-boot:run
   ```
   *(Nạp tự động [`schema.sql`](hirify-backend/src/main/resources/schema.sql) và [`data.sql`](hirify-backend/src/main/resources/data.sql); dữ liệu không lưu sau khi tắt JVM.)*

2. **Chế độ đầy đủ với PostgreSQL + Redis trong Docker (Native Dev):**
   - Dùng script `./start-all.sh --dev` (macOS/Linux), `start-all.bat --dev` (Windows) hoặc `./run-local.sh` (chỉ dùng dịch vụ `hirify-ml-v6` chính thức trong repository cổng `8006`, không dùng thư mục ML ngoài).
   - Các script tự phát hiện xung đột cổng và **không tự dừng** container demo đang chạy; nếu chuyển từ chế độ Docker sang native, hãy dừng thủ công `docker compose stop backend frontend` trước (giữ nguyên database/volume).
   - Hoặc khởi chạy hạ tầng thủ công: `docker compose up -d postgres redis`
   - Tạo cấu hình backend tại `hirify-backend/.env.local` từ [`hirify-backend/.env.example`](hirify-backend/.env.example) và chạy `./hirify-backend/run-local.sh` (hoặc `.\hirify-backend\run-local.ps1` trên Windows).
   - Khởi chạy dịch vụ ML (nếu bật kiểm duyệt AI):
     ```bash
     cd hirify-ml-v6
     uvicorn app:app --host 127.0.0.1 --port 8006 --workers 1
     ```
   - Khởi chạy frontend dev server:
     ```bash
     cd hirify-frontend
     cp .env.example .env
     npm ci && npm run dev
     ```

---

## 9. API Documentation

Khi hệ thống đang chạy, tài liệu OpenAPI 3 và giao diện thử nghiệm endpoint trực tiếp được phục vụ tại:
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON Spec:** `http://localhost:8080/v3/api-docs`

### Các nhóm REST API chính (`/api/v1`)

| Prefix Route | Quyền truy cập | Nhóm chức năng |
| --- | --- | --- |
| `/api/v1/auth/**` | Công khai / Đã xác thực | Đăng ký, xác thực OTP, đăng nhập, refresh token, quên/đặt lại mật khẩu, lấy hồ sơ phiên hiện tại (`/me`) |
| `/api/v1/home/**`, `/api/v1/jobs/**`, `/api/v1/companies/**` | Công khai | Thống kê trang chủ, tìm kiếm/lọc việc làm, xem chi tiết việc làm và thông tin doanh nghiệp đã duyệt |
| `/api/v1/candidate/**`, `/api/v1/candidate/saved-jobs/**` | `ROLE_CANDIDATE` | Hồ sơ cá nhân, quản lý/tải lên/phân tích CV PDF, tự động điền hồ sơ từ CV, lưu việc làm, gợi ý việc làm |
| `/api/v1/recommendations/**` | `ROLE_CANDIDATE` | Endpoint gợi ý việc làm theo hồ sơ ứng viên |
| `/api/v1/resumes/files/**` | Đã xác thực (kiểm tra quyền sở hữu/tuyển dụng) | Xem và tải tệp CV PDF hoặc dữ liệu Base64 an toàn |
| `/api/v1/applications/**` | `ROLE_CANDIDATE` / `ROLE_RECRUITER` | Ứng tuyển việc làm, xem danh sách đơn đã nộp, quản lý hồ sơ ứng viên theo công ty |
| `/api/v1/interviews/**`, `/api/v1/applications/*/interviews` | `ROLE_CANDIDATE` / `ROLE_RECRUITER` | Lên lịch, cập nhật và theo dõi lịch phỏng vấn |
| `/api/v1/recruiter/**`, `/api/v1/recruiter/companies/**` | `ROLE_RECRUITER` | Quản lý doanh nghiệp, yêu cầu gia nhập & phân quyền `MAIN_HR`/`HR`, CRUD tin tuyển dụng, xếp hạng ứng viên |
| `/api/v1/chat/**` | Mọi vai trò đã đăng nhập | Phiên chat, gửi tin nhắn đồng bộ, streaming SSE (`/stream`), lịch sử hội thoại và đánh giá phản hồi |
| `/api/v1/notifications/**` | Mọi vai trò đã đăng nhập | Danh sách thông báo, đếm chưa đọc và đánh dấu đã đọc |
| `/api/v1/admin/**`, `/api/v1/admin/categories/**` | `ROLE_ADMIN` | Dashboard thống kê, quản lý người dùng, duyệt công ty/tin đăng, CRUD kỹ năng, nhật ký chatbot |
| `/api/v1/admin/moderation/**` | `ROLE_ADMIN` | Hàng đợi kiểm duyệt AI, tóm tắt thống kê, kích hoạt phân tích lại và kiểm tra nhất quán doanh nghiệp (`R07`/`R08`) |
| `/actuator/health` | Công khai (Healthcheck) | Kiểm tra trạng thái sống của container Spring Boot |

---

## 10. Kiểm thử

### Phương pháp & Công cụ
- **Backend:** Unit test và controller integration test bằng **JUnit 5**, **Mockito**, **MockMvc** và **Spring Boot Test** trên profile `dev` (H2 cô lập), cộng với các test tích hợp PostgreSQL & dịch vụ ML có điều kiện biến môi trường.
- **Frontend:** Unit test logic phân loại, xử lý dữ liệu và điều hướng bằng **Node.js Built-in Test Runner** (`node --test`), cùng kiểm thử giao diện E2E bằng **Playwright**.
- **Dịch vụ ML:** Unit test **pytest** xác minh hằng số ngưỡng, cửa sổ trượt bao phủ toàn văn và bộ quy tắc phủ định cục bộ.
- **CI/CD & Tích hợp Docker:** Workflow [GitHub Actions](.github/workflows/verify-frontend-backend.yml) tự động chạy unit test & build frontend/backend khi push/PR vào `main`; kiểm thử tích hợp thực tế toàn stack qua Docker Compose.

### Câu lệnh chạy kiểm thử

```bash
# 1. Kiểm thử Backend (Unit & MockMvc tests trên profile dev)
cd hirify-backend && mvn test

# 2. Kiểm thử Frontend (Unit tests & Production Build)
cd hirify-frontend && npm test && npm run build

# 3. Kiểm thử Dịch vụ ML
pytest -v hirify-ml-v6/tests/test_hybrid_v6.py

# 4. Kiểm thử End-to-End cô lập với Playwright (Docker Compose mặc định)
bash scripts/e2e/run.sh
# Hoặc chế độ native host: E2E_MODE=native bash scripts/e2e/run.sh
```

### Kết quả kiểm thử thực tế đã xác minh

Chi tiết tổng hợp kiểm thử toàn hệ thống, hồi quy và trạng thái lỗi xem tại [`docs/TEST_SUMMARY_REPORT.md`](docs/TEST_SUMMARY_REPORT.md).

| Hạng mục kiểm thử | Phạm vi & Môi trường | Kết quả quan sát |
| --- | --- | --- |
| **Backend (`mvn -B test`)** | Profile `dev` (H2 cô lập), unit/MockMvc/Spring Context tests | **314 test tổng cộng: 286 PASS, 28 skipped, 0 failures, 0 errors** *(28 test tích hợp Postgres/Live skip có điều kiện)* |
| **Frontend (`npm run test:unit`)** | Logic kiểm duyệt AI 2 mức, tách `R01–R06` & scanner, `BrandLogo`, bảo vệ route, `jobFormHelpers`, `profileCompletion`, `dataIntegrity`, `ErrorBoundary` | **39/39 test đạt** (`0 fail`, `0 skipped`) |
| **Frontend (`npm run build`)** | Gói production Vite (`dist/`) | **PASS** (`573ms`, CSS `257.75 kB`, JS `983.89 kB`) |
| **Dịch vụ ML (`pytest`)** | Ngưỡng `0.23`, cửa sổ trượt chồng lấp (`512/128`), quy tắc `R01–R06`, phủ định cục bộ và HTTP `503` khi thiếu trọng số | **5/5 test đạt** (`9.38s`) |
| **Xác thực cấu hình Docker** | `docker compose config --quiet` cho cả cấu hình CPU và `docker-compose.gpu.yml` | **Hợp lệ (exit 0)** |
| **Playwright E2E (`bash scripts/e2e/run.sh`)** | 5 container Docker cô lập + Chrome headless (không ảnh hưởng DB/volume demo) | **11 PASS, 1 skipped, 0 failed** *(25.7s; skip `live-ai.spec.js` khi không bật `E2E_LIVE_AI=1`)* |
| **Tích hợp toàn stack & Hồi quy** | 5 container (`postgres`, `redis`, `ml-hybrid-v6`, `backend`, `frontend`) chạy thật; đã đóng `7/7` lỗi mục tiêu `DEF-FST-001`..`DEF-FST-007` (xem `docs/TEST_SUMMARY_REPORT.md`) | **Đạt tiêu chuẩn nghiệm thu** *(giữ nguyên `DEF-FST-008` về kích thước bundle JS)* |

---

## 11. Bảo mật

1. **Xác thực & Phiên làm việc:**
   - Mật khẩu người dùng được băm bằng **BCrypt** trước khi lưu trữ; không lưu hoặc ghi log mật khẩu dạng văn bản thuần.
   - Xác thực stateless bằng **JWT (HS256)** kèm cơ chế Refresh Token; mã OTP đăng ký và khôi phục mật khẩu lưu tạm trong **Redis** với TTL **3 phút**, thời gian chờ gửi lại **60 giây** và khóa sau tối đa **5 lần nhập sai**.
2. **Phân quyền & Kiểm soát sở hữu:**
   - Spring Security thực thi kiểm soát truy cập theo vai trò (`ROLE_CANDIDATE`, `ROLE_RECRUITER`, `ROLE_ADMIN`) ở tầng HTTP filter chain và kiểm tra quyền sở hữu tài nguyên trong service (chỉ `MAIN_HR` được duyệt thành viên công ty; nhà tuyển dụng không thể tự chuyển tin sang `PUBLISHED`; xem/tải CV yêu cầu quyền sở hữu hoặc quan hệ ứng tuyển hợp lệ).
3. **Bảo vệ tệp tin & Hạ tầng:**
   - Tải lên CV giới hạn tối đa **5 MB**, bắt buộc đuôi `.pdf`, kiểm tra phần mở rộng/content-type và xác thực **Magic Bytes `%PDF-`** nhằm chặn tệp thực thi giả mạo PDF.
   - Các container ứng dụng (`backend`, `ml-hybrid-v6`) chạy bằng người dùng không đặc quyền (*non-root user*); dịch vụ ML chỉ chấp nhận host nội bộ hợp lệ qua allowlist (`ml-hybrid-v6`, `hirify-ml-v6`, `localhost`, `127.0.0.1`) và gắn trọng số ở chế độ chỉ đọc (`:ro`).
   - `.gitignore` chặn tuyệt đối việc đẩy `.env`, `.env.local` và các tệp trọng số mô hình lên GitHub.
4. **Kiểm duyệt nội dung & An toàn AI:**
   - `SecurityTransformerScannerService` quét đa lớp đối với nội dung tải lên và tin nhắn nhằm phát hiện XSS/script nhúng, SQL/Command Injection, chuỗi Base64 nghi vấn và Prompt Injection / Role Hijacking.
   - `GeminiChatService` lọc các thẻ XML giả lập chỉ thị hệ thống và áp dụng giới hạn tần suất gọi API trên Redis theo từng người dùng và địa chỉ IP.
   - Hệ thống AI kiểm duyệt tin tuyển dụng chỉ đưa ra cảnh báo hỗ trợ quyết định, **không tự động phê duyệt hoặc từ chối** bài đăng thay cho quản trị viên.

---

## 12. Giới hạn và hướng phát triển

### Giới hạn hiện tại
- **Phạm vi đánh giá mô hình tiếng Việt:** Điểm rủi ro từ mô hình XLM-RoBERTa là điểm tín hiệu chưa hiệu chỉnh (*uncalibrated risk score*) được phát triển và kiểm tra trên tập dữ liệu nghiên cứu/mở rộng nội bộ; chưa có kiểm chứng diện rộng trên dữ liệu thực tế ngoài hệ thống.
- **Xác minh doanh nghiệp:** Các kiểm tra nhất quán và nguy cơ mạo danh doanh nghiệp (`R07–R08`) hoạt động dựa trên dữ liệu nội bộ trong PostgreSQL và tập đối chiếu cấu hình sẵn, không thay thế xác minh pháp lý từ cơ quan đăng ký kinh doanh.
- **Phụ thuộc dịch vụ AI bên ngoài:** Chức năng Chatbot và phân tích CV phụ thuộc vào API key, hạn mức (*quota*) của Google Gemini / OpenAI và kết nối mạng ra ngoài; tính năng gửi email OTP thực tế yêu cầu cấu hình tài khoản SMTP hợp lệ.
- **Vận hành môi trường Production:** Hạ tầng Docker Compose hiện tại phục vụ triển khai nhanh và kiểm thử toàn trình; khi đưa lên môi trường công khai thực tế cần bổ sung HTTPS/TLS (reverse proxy cấp chứng chỉ), quản lý bí mật tập trung, sao lưu định kỳ và hệ thống thu thập log/metrics tập trung.

### Hướng phát triển tiếp theo
1. Mở rộng tập dữ liệu tin tuyển dụng tiếng Việt thực tế được gán nhãn độc lập, thực hiện hiệu chỉnh xác suất (*probability calibration*) và đánh giá định kỳ mô hình.
2. Nâng cấp tính năng gợi ý việc làm và chatbot theo kiến trúc tìm kiếm ngữ nghĩa (**Vector Embeddings / RAG**) kết hợp phản hồi lịch sử ứng tuyển.
3. Tích hợp xác thực doanh nghiệp qua API tra cứu mã số thuế hoặc giấy phép kinh doanh chính thức.
4. Tối ưu hiệu năng suy luận (ONNX Runtime / lượng tử hóa mô hình) và bổ sung pipeline sao lưu tự động cho volume PostgreSQL và tệp CV.

---

**Hirify** — Nền tảng tuyển dụng trực tuyến tích hợp AI hỗ trợ tìm việc, tuyển dụng và kiểm duyệt nội dung an toàn.
