# HƯỚNG DẪN CHẠY DOCKER VÀ LẤY/NHẬP MÃ OTP TRONG HỆ THỐNG HIRIFY

> **Dành cho:** Thành viên nhóm phát triển, Kiểm thử viên và Sinh viên thực hiện báo cáo bảo vệ đồ án tốt nghiệp Hirify.  
> **Phiên bản:** Hirify v2.0 (Spring Boot 3.5.6 + PostgreSQL 16 + Redis 7 + React 19 / Vite).  
> **Cập nhật:** Tháng 11/2026.

---

## MỤC LỤC
1. [Tổng Quan Kiến Trúc Docker & Cơ Chế OTP Trong Hirify](#1-tổng-quan-kiến-trúc-docker--cơ-chế-otp-trong-hirify)
2. [Hướng Dẫn Khởi Chạy Hạ Tầng Docker](#2-hướng-dẫn-khởi-chạy-hạ-tầng-docker)
3. [Hướng Dẫn 4 Cách Lấy Mã OTP Trong Môi Trường Docker](#3-hướng-dẫn-4-cách-lấy-mã-otp-trong-môi-trường-docker)
   - [Cách 1: Lấy trực tiếp từ Redis trong Docker qua Terminal (1 dòng lệnh - 1 giây có ngay)](#cách-1-lấy-trực-tiếp-từ-redis-trong-docker-qua-terminal-khuyên-dùng---1-giây-có-ngay)
   - [Cách 2: Sử dụng Extension "Redis" trên VS Code (Giao diện đồ họa - Cực kỳ dễ hiểu)](#cách-2-sử-dụng-extension-redis-trên-vs-code-giao-diện-đồ-họa---cực-kỳ-dễ-hiểu)
   - [Cách 3: Đọc mã OTP qua log của Spring Boot Backend](#cách-3-đọc-mã-otp-qua-log-của-spring-boot-backend)
   - [Cách 4: Cấu hình gửi OTP thật về hộp thư Gmail (Gmail SMTP)](#cách-4-cấu-hành-gửi-otp-thật-về-hộp-thư-gmail-gmail-smtp)
4. [Quy Trình Nhập Mã OTP Chi Tiết Trên Giao Diện Web](#4-quy-trình-nhập-mã-otp-chi-tiết-trên-giao-diện-web)
   - [Luồng 1: Đăng ký tài khoản mới (/register -> /verify-registration)](#luồng-1-đăng-ký-tài-khoản-mới-register---verify-registration)
   - [Luồng 2: Quên mật khẩu & Đặt lại mật khẩu (/forgot-password)](#luồng-2-quên-mật-khẩu--đặt-lại-mật-khẩu-forgot-password)
5. [Các Quy Tắc Nghiệp Vụ & Cơ Chế Bảo Mật Của OTP](#5-các-quy-tắc-nghiệp-vụ--cơ-chế-bảo-mật-của-otp)
6. [Xử Lý Sự Cố Thường Gặp (Troubleshooting)](#6-xử-lý-sự-cố-thường-gặp-troubleshooting)

---

## 1. TỔNG QUAN KIẾN TRÚC DOCKER & CƠ CHẾ OTP TRONG HIRIFY

Hệ thống Hirify áp dụng kiến trúc dịch vụ phân tán, trong đó **Docker** chịu trách nhiệm cung cấp môi trường hạ tầng độc lập, cô lập và ổn định cho hai thành phần quan trọng nhất:

```mermaid
flowchart LR
    A["Frontend (React 19 / Vite)\nhttp://localhost:5173"] -->|"REST API / JSON"| B["Backend (Spring Boot 3.5.6)\nhttp://localhost:8080"]
    B -->|"Dữ liệu quan hệ 17 bảng (Port 5432)"| C[("PostgreSQL 16\n(Container: hirify-postgres)")]
    B -->|"Lưu OTP, Reset Token, Rate Limit (Port 6379)"| D[("Redis 7 In-Memory\n(Container: hirify-redis)")]
    B -.->|"SMTP (Gmail / Port 587)"| E["Hòm thư người dùng\n(Nếu cấu hình Gmail App Password)"]
```

### Tại sao Hirify bắt buộc sử dụng Redis cho OTP?
1. **Tốc độ mili-giây (In-Memory Performance):** Tra cứu và xác thực OTP diễn ra tức thì, không gây nghẽn I/O trên cơ sở dữ liệu quan hệ PostgreSQL.
2. **Cơ chế tự hủy (TTL - Time To Live):** Mỗi mã OTP được gắn thời hạn sống tự động đúng **3 phút (180.000 ms)**. Hết 3 phút, Redis tự động giải phóng bộ nhớ mà không cần viết cron job dọn dẹp rác.
3. **Phòng chống tấn công Brute-force:** Theo dõi số lần nhập sai (tối đa 5 lần) và thời gian giãn cách gửi lại mã (cooldown 60 giây) ngay tại bộ nhớ đệm.

---

## 2. HƯỚNG DẪN KHỞI CHẠY HẠ TẦNG DOCKER

> [!IMPORTANT]
> **BẢO TOÀN DỮ LIỆU CSDL:**  
> Tệp `docker-compose.yml` được thiết kế bảo vệ dữ liệu tối đa: **TUYỆT ĐỐI KHÔNG tự động xóa sạch hay nạp đè dữ liệu cũ**. Dữ liệu được lưu trữ độc lập, lâu dài trong volume `hirify_postgres_data`. Mọi thao tác nạp mới hoặc reset CSDL chỉ được thực hiện khi bạn **chủ động chạy lệnh SQL qua terminal**.

Dự án đã cấu hình sẵn tệp [`docker-compose.yml`](file:///c:/Users/ADMIN/Documents/backend/docker-compose.yml) ở thư mục gốc chứa hai dịch vụ cốt lõi:
- **`hirify-postgres`**: PostgreSQL 16 Alpine, port `5432`, database `jobportal_db`, user `postgres`, password `root`.
- **`hirify-redis`**: Redis 7 Alpine, port `6379`, hỗ trợ lưu trữ dữ liệu bền vững (AOF - Append Only File).

### Bước 2.1: Khởi động các container qua Docker Compose
Mở PowerShell hoặc Terminal tại thư mục gốc dự án (`c:\Users\ADMIN\Documents\backend`):

```powershell
# Khởi chạy ngầm PostgreSQL và Redis
docker compose up -d
```

### Bước 2.2: Kiểm tra trạng thái các container
```powershell
docker compose ps
```
*Kết quả mong đợi:*
```text
NAME                IMAGE                COMMAND                  SERVICE    STATUS
hirify-postgres     postgres:16-alpine   "docker-entrypoint.s…"   postgres   Up (healthy)   0.0.0.0:5432->5432/tcp
hirify-redis        redis:7-alpine       "docker-entrypoint.s…"   redis      Up (healthy)   0.0.0.0:6379->6379/tcp
```

### Bước 2.3: Cập nhật Dataset mới an toàn cho cả nhóm (BẢO TOÀN DỮ LIỆU CŨ 100%)
Khi một thành viên trong nhóm bổ sung dataset mới (thêm công ty, kỹ năng, tin tuyển dụng mới), **tất cả mọi người trong nhóm đều có thể đồng bộ mà KHÔNG bị mất dữ liệu cũ** (các tài khoản cá nhân đã test, CV đã nộp, trạng thái duyệt vẫn nguyên vẹn):

- **Trên Windows PowerShell (1 lệnh duy nhất):**
  ```powershell
  ./update-dataset.ps1
  ```
- **Trên Linux / macOS / Git Bash:**
  ```bash
  ./update-dataset.sh
  ```

> [!TIP]
> **Nguyên lý hoạt động an toàn của lệnh này:**
> 1. Chạy tệp `dataset/sql/seed_hirify_dataset_postgres.sql` sử dụng cơ chế **UPSERT (`ON CONFLICT DO UPDATE/DO NOTHING`)**.
> 2. **Không hề có lệnh `DROP TABLE`:** Chỉ chèn thêm dữ liệu mới hoặc cập nhật bản ghi mẫu; mọi tài khoản/hồ sơ riêng do bạn tự tạo đều được bảo toàn.
> 3. **Tự động đồng bộ Sequence:** Khối PL/pgSQL ở cuối script tự động cập nhật lại các dãy ID tự tăng của toàn bộ 17 bảng về `MAX(id)`, giúp bạn tiếp tục đăng ký tài khoản mới qua OTP hoặc đăng tin mà không bị lỗi trùng khóa chính.

*(Chỉ khi nào bạn cố tình muốn **xóa sạch toàn bộ** để đưa hệ thống về trạng thái ban đầu thì mới chủ động chạy tệp `full_reset_and_seed_postgres.sql` qua terminal).*

### Bước 2.4: Khởi động Backend và Frontend (chạy song song)
- **Backend (Spring Boot):**
  ```powershell
  cd hirify-backend
  # Tạo file .env.local từ template nếu chưa có
  Copy-Item .env.example .env.local
  # Khởi chạy backend với kết nối tới Docker PostgreSQL và Redis
  ./run-local.ps1
  ```
- **Frontend (React 19 + Vite):**
  ```powershell
  cd hirify-frontend
  npm run dev
  ```
  Truy cập giao diện tại: `http://localhost:5173`

---

## 3. HƯỚNG DẪN 4 CÁCH LẤY MÃ OTP TRONG MÔI TRƯỜNG DOCKER

---

### CÁCH 1: Lấy trực tiếp từ Redis trong Docker qua Terminal (Khuyên dùng - 1 giây có ngay)

> [!TIP]
> Đây là cách nhanh nhất và thuận tiện nhất khi lập trình, kiểm thử hoặc trình diễn demo trước hội đồng bảo vệ đồ án mà không phụ thuộc vào internet hay dịch vụ gửi email của bên thứ ba.

#### 1. Xem danh sách tất cả các email đang có mã OTP trong Redis:
```powershell
docker exec -it hirify-redis redis-cli keys "otp:*"
```
*Ví dụ kết quả hiển thị:*
```text
1) "otp:nguyenvana@gmail.com"
2) "otp:recruiter.test@hirify.vn"
```

#### 2. Lấy nội dung chi tiết mã OTP của một email cụ thể:
```powershell
# Cú pháp: docker exec -it hirify-redis redis-cli get "otp:<địa_chỉ_email>"
docker exec -it hirify-redis redis-cli get "otp:nguyenvana@gmail.com"
```
*Nội dung JSON được lưu trong Redis:*
```json
{"otp":"582914","count":0,"created_at":"2026-11-27T05:10:20.123Z"}
```
👉 **Mã OTP của bạn là: `582914`** (6 chữ số trong trường `"otp"`).

#### 3. Lệnh 1 dòng bóc tách lấy đúng 6 số OTP (Copy dùng ngay):
- **Trên Windows PowerShell:**
  ```powershell
  (docker exec hirify-redis redis-cli get "otp:nguyenvana@gmail.com" | ConvertFrom-Json).otp
  ```
  *(Lệnh sẽ in ra ngay lập tức: `582914`)*

- **Trên Linux / macOS / Git Bash:**
  ```bash
  docker exec hirify-redis redis-cli get "otp:nguyenvana@gmail.com" | grep -o '"otp":"[0-9]*"' | cut -d'"' -f4
  ```

#### 4. Xem thông tin đăng ký chờ kích hoạt (Pending Registration):
Nếu người dùng vừa bấm đăng ký tài khoản mới nhưng chưa nhập OTP, dữ liệu tài khoản tạm thời được lưu trong Redis:
```powershell
docker exec -it hirify-redis redis-cli get "registration:nguyenvana@gmail.com"
```
*Kết quả:*
```json
{
  "email": "nguyenvana@gmail.com",
  "encoded_password": "$2a$10$wKx...",
  "full_name": "Nguyễn Văn A",
  "role_name": "ROLE_CANDIDATE",
  "created_at": "2026-11-27T05:10:20.123Z"
}
```

---

### CÁCH 2: Sử dụng Extension "Redis" trên VS Code (Giao diện đồ họa - Cực kỳ dễ hiểu)

> [!TIP]
> Nếu bạn không muốn gõ lệnh trong terminal, bạn hoàn toàn có thể cài tiện ích mở rộng (Extension) của Visual Studio Code để xem và click chuột lấy mã OTP trực quan 100% ngay trên thanh công cụ bên trái của VS Code.

#### Bước 1: Cài đặt Extension Redis trên VS Code
1. Nhấn tổ hợp phím **`Ctrl + Shift + X`** (hoặc click vào biểu tượng **Extensions** ở thanh bên trái của VS Code).
2. Nhập từ khóa tìm kiếm: **`Database Client`** (của tác giả *cweijan*) hoặc **`Redis`** (của *cweijan* / *Redis Inc.*).
3. Nhấn nút **Install** để cài đặt.

#### Bước 2: Kết nối tới Redis Docker
1. Click vào biểu tượng icon database (hoặc biểu tượng Redis) mới xuất hiện ở thanh bên trái (Activity Bar) của VS Code.
2. Bấm vào nút **`+` (Create Connection)** hoặc **Add Connection**.
3. Chọn loại cơ sở dữ liệu: **Redis**.
4. Điền các thông tin kết nối đơn giản sau:
   - **Host:** `localhost` (hoặc `127.0.0.1`)
   - **Port:** `6379`
   - **Username:** *(Để trống)*
   - **Password:** *(Để trống vì Redis trong Docker không đặt mật khẩu)*
5. Bấm nút **Connect** (hoặc **Save and Connect**). Kết nối sẽ sáng xanh và hiển thị thành công ngay lập tức!

#### Bước 3: Xem và lấy mã OTP chỉ bằng 1 cú click chuột
1. Khi bạn bấm Đăng ký hoặc Quên mật khẩu trên giao diện web, quay lại màn hình VS Code.
2. Bấm nút **Refresh** (biểu tượng mũi tên xoay tròn) trên panel Redis ở cột bên trái.
3. Mở rộng cây thư mục: `Database (0)` -> Bạn sẽ thấy ngay thư mục `otp:`.
4. Click chuột vào key chứa email của bạn, ví dụ: `otp:nguyenvana@gmail.com`.
5. Tab dữ liệu mở ra giữa màn hình VS Code hiển thị trực quan:
   ```json
   {
     "otp": "582914",
     "count": 0,
     "created_at": "2026-11-27T05:10:20.123Z"
   }
   ```
6. Bạn chỉ cần nhìn thấy số **`582914`** trong ô `"otp"`, copy hoặc nhập ngay vào form trên web!
7. Tương tự, bạn cũng có thể click vào key `registration:nguyenvana@gmail.com` để xem thông tin tài khoản đang chờ kích hoạt, hoặc click chuột phải chọn **Delete** để xóa key nếu muốn test lại từ đầu.

---

### CÁCH 3: Đọc mã OTP qua log của Spring Boot Backend

Khi người dùng kích hoạt luồng Đăng ký hoặc Quên mật khẩu, `OtpStorageServiceImpl` ghi log thông báo đã lưu OTP vào Redis:
```powershell
# Xem log nếu bạn chạy backend local:
# Kiểm tra cửa sổ console đang chạy run-local.ps1
```
Dòng log hiển thị:
```text
2026-11-27 12:15:30.450 INFO 18240 --- [http-nio-8080-exec-4] c.e.j.service.impl.OtpStorageServiceImpl : Đã lưu OTP vào Redis với key otp:nguyenvana@gmail.com (TTL: 3 phút)
```
Nếu chưa cấu hình SMTP, `EmailServiceImpl` sẽ ghi cảnh báo an toàn mà không làm sập ứng dụng:
```text
2026-11-27 12:15:30.452 WARN 18240 --- [task-1] c.e.j.service.impl.EmailServiceImpl : [Email Service] Chưa cấu hình mật khẩu SMTP. Không thể gửi mã OTP tới email.
```
Lúc này bạn chuyển sang **Cách 1** hoặc **Cách 2** lấy từ Redis chỉ mất 1 giây.

---

### CÁCH 4: Cấu hình gửi OTP thật về hộp thư Gmail (Gmail SMTP)

Nếu bạn muốn khi bấm gửi mã, OTP sẽ bay thẳng về hòm thư Gmail thật trên điện thoại:

#### Bước 1: Tạo "Mật khẩu ứng dụng" (App Password) trên tài khoản Google
1. Đăng nhập vào tài khoản Google của bạn tại: [https://myaccount.google.com/security](https://myaccount.google.com/security)
2. Bật tính năng **Xác minh 2 bước (2-Step Verification)** nếu chưa bật.
3. Tìm kiếm mục **Mật khẩu ứng dụng (App passwords)**.
4. Đặt tên ứng dụng là `Hirify Recruitment` -> Bấm **Tạo (Create)**.
5. Google sẽ cấp cho bạn một chuỗi mật khẩu gồm 16 ký tự (ví dụ: `abcd efgh ijkl mnop`).

#### Bước 2: Điền cấu hình vào tệp `hirify-backend/.env.local`
Mở file `hirify-backend/.env.local` và cập nhật 2 dòng:
```properties
SPRING_MAIL_HOST=smtp.gmail.com
SPRING_MAIL_PORT=587
SPRING_MAIL_USERNAME=email_cua_ban@gmail.com
SPRING_MAIL_PASSWORD=abcdefghijklmnop
```
*(Lưu ý: Bỏ toàn bộ dấu cách trong chuỗi 16 ký tự).*

#### Bước 3: Khởi động lại Backend
Tắt backend (`Ctrl + C`) và chạy lại `./run-local.ps1`. Bây giờ khi bấm Đăng ký hoặc Quên mật khẩu với email của bạn, một bức thư email HTML chuyên nghiệp gắn logo Hirify sẽ được gửi trực tiếp tới hộp thư đến (Inbox / Hòm thư rác).

---

## 4. QUY TRÌNH NHẬP MÃ OTP CHI TIẾT TRÊN GIAO DIỆN WEB

---

### LUỒNG 1: Đăng ký tài khoản mới (`/register` -> `/verify-registration`)

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng (Candidate/Recruiter)
    participant FE as Frontend (React 19)
    participant BE as Backend (Spring Boot)
    participant RD as Redis 7 (Container)
    participant DB as PostgreSQL 16 (Container)

    U->>FE: Điền Form Đăng ký (Họ tên, Email, Mật khẩu, Vai trò)
    FE->>BE: POST /api/v1/auth/register
    BE->>RD: Lưu OTP (Key: otp:email, TTL 3 phút)
    BE->>RD: Lưu thông tin chờ duyệt (Key: registration:email, TTL 3 phút)
    BE-->>FE: HTTP 200 { "message": "Vui lòng xác thực OTP..." }
    FE->>FE: Chuyển hướng sang /verify-registration
    Note over U,RD: Người dùng lấy mã OTP từ Redis (Cách 1)
    U->>FE: Nhập 6 chữ số OTP và bấm "Xác nhận đăng ký"
    FE->>BE: POST /api/v1/auth/verify-registration-otp { email, otp }
    BE->>RD: Kiểm tra mã OTP và lấy thông tin tạm
    BE->>DB: INSERT INTO users (isActive = true)
    BE->>RD: Xóa key otp:* và registration:*
    BE-->>FE: HTTP 200 { "message": "Xác thực đăng ký thành công!" }
    FE->>FE: Hiển thị tích xanh thành công -> Điều hướng sang /login
```

#### Các bước thao tác thực tế:
1. Mở trình duyệt truy cập: `http://localhost:5173/register`
2. Chọn vai trò: **Ứng viên tìm việc** hoặc **Nhà tuyển dụng**.
3. Điền:
   - Họ và tên: `Nguyễn Văn A`
   - Email: `candidate.demo@hirify.vn`
   - Mật khẩu: `12345678` (hoặc mật khẩu tùy ý ít nhất 6 ký tự)
   - Xác nhận mật khẩu: `12345678`
4. Bấm nút **Tạo tài khoản**.
5. Giao diện tự động chuyển sang trang `/verify-registration` hiển thị email `candidate.demo@hirify.vn` và ô nhập 6 ô số OTP.
6. Mở PowerShell gõ lệnh:
   ```powershell
   (docker exec hirify-redis redis-cli get "otp:candidate.demo@hirify.vn" | ConvertFrom-Json).otp
   ```
7. Nhập mã vừa nhận được vào 6 ô số trên màn hình web.
8. Bấm **Xác nhận đăng ký**.
9. Màn hình báo thành công kèm thông báo `"Xác thực tài khoản thành công! Đang chuyển hướng..."` và sau 1.8 giây tự động đưa bạn về trang Đăng nhập `/login`.

---

### LUỒNG 2: Quên mật khẩu & Đặt lại mật khẩu (`/forgot-password`)

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant FE as Frontend (React 19)
    participant BE as Backend (Spring Boot)
    participant RD as Redis 7 (Container)
    participant DB as PostgreSQL 16 (Container)

    U->>FE: Bước 1: Nhập Email tài khoản cần khôi phục
    FE->>BE: POST /api/v1/auth/forgot-password { email }
    BE->>DB: Kiểm tra tài khoản tồn tại và đang kích hoạt
    BE->>RD: Lưu OTP mới (Key: otp:email, TTL 3 phút)
    BE-->>FE: HTTP 200 (OTP đã được gửi)
    FE->>FE: Chuyển sang Bước 2: Nhập OTP (Bật đếm ngược 60s)
    Note over U,RD: Người dùng lấy mã OTP từ Redis (Cách 1)
    U->>FE: Nhập 6 chữ số OTP và bấm "Xác thực OTP"
    FE->>BE: POST /api/v1/auth/verify-otp { email, otp }
    BE->>RD: Xác thực OTP, sinh ResetSessionToken (UUID)
    BE->>RD: Lưu token (Key: reset-token:UUID, TTL 10 phút)
    BE->>RD: Xóa key otp:email
    BE-->>FE: HTTP 200 { resetSessionToken }
    FE->>FE: Chuyển sang Bước 3: Đặt mật khẩu mới
    U->>FE: Nhập mật khẩu mới và xác nhận mật khẩu -> Bấm "Đặt lại mật khẩu"
    FE->>BE: POST /api/v1/auth/reset-password { resetSessionToken, newPassword }
    BE->>RD: Kiểm tra token hợp lệ -> Lấy email
    BE->>DB: UPDATE users SET password = BCrypt(newPassword), refreshToken = NULL
    BE->>RD: Xóa reset-token:UUID
    BE-->>FE: HTTP 200
    FE->>FE: Bước 4: Màn hình Thành công -> Điều hướng về /login
```

#### Các bước thao tác thực tế:
1. Mở trình duyệt truy cập: `http://localhost:5173/forgot-password` (hoặc bấm "Quên mật khẩu?" tại trang đăng nhập).
2. **Bước 1 (Nhập Email):** Điền email đã có trong hệ thống (ví dụ: `admin@hirify.vn` hoặc `candidate1@gmail.com`) -> Bấm **Gửi mã xác nhận**.
3. **Bước 2 (Xác thực OTP):** Giao diện chuyển sang màn hình nhập OTP 6 số.
   - Nút "Gửi lại mã OTP" sẽ có đồng hồ đếm ngược từ 60 giây về 0 (cooldown chống spam).
   - Mở terminal lấy mã OTP:
     ```powershell
     (docker exec hirify-redis redis-cli get "otp:candidate1@gmail.com" | ConvertFrom-Json).otp
     ```
   - Nhập 6 số OTP vào giao diện -> Bấm **Xác thực OTP**.
4. **Bước 3 (Đặt mật khẩu mới):**
   - Điền mật khẩu mới (ví dụ: `Demo@123456`).
   - Nhập lại mật khẩu mới.
   - Bấm **Đặt lại mật khẩu**.
5. **Bước 4 (Hoàn tất):**
   - Giao diện chúc mừng thông báo mật khẩu đã được cập nhật an toàn.
   - Bấm **Đăng nhập ngay** và dùng mật khẩu mới để vào hệ thống.

---

## 5. CÁC QUY TẮC NGHIỆP VỤ & CƠ CHẾ BẢO MẬT CỦA OTP

| Tham số cấu hình | Giá trị mặc định | Giải thích nghiệp vụ |
| :--- | :--- | :--- |
| `app.otp.expiration-ms` | `180000` (3 phút) | Thời gian mã OTP có hiệu lực. Sau 3 phút, key tự động biến mất trong Redis. |
| `app.otp.resend-cooldown-ms` | `60000` (60 giây) | Thời gian giãn cách tối thiểu giữa 2 lần yêu cầu gửi lại OTP nhằm chống spam và nghẽn hệ thống. |
| `app.otp.max-attempts` | `5` lần | Giới hạn số lần nhập sai. Nếu nhập sai quá 5 lần, mã OTP sẽ bị hủy lập tức. |
| `app.reset-token.expiration-ms`| `600000` (10 phút) | Thời hạn hiệu lực của phiên đặt lại mật khẩu sau khi xác thực OTP thành công. |

### Cơ chế chống tấn công Brute-force:
- Mỗi khi người dùng gõ sai một mã OTP, backend tăng biến đếm `count` trong Redis lên 1 đơn vị và trả về thông báo:
  *`"Mã OTP không chính xác. Bạn còn 4 lần thử."`*
- Đến lần thứ 5 sai, hệ thống lập tức gọi `clearOtp(email)` và trả về:
  *`"Bạn đã nhập sai OTP quá 5 lần. Vui lòng yêu cầu mã OTP mới."`*

---

## 6. XỬ LÝ SỰ CỐ THƯỜNG GẶP (TROUBLESHOOTING)

### 1. Lỗi: `Redis chưa sẵn sàng. Không thể xác thực OTP hoặc đặt lại mật khẩu.`
- **Nguyên nhân:** Container `hirify-redis` chưa được bật hoặc bị dừng đột ngột.
- **Cách khắc phục:**
  ```powershell
  # Kiểm tra danh sách container đang chạy:
  docker compose ps
  
  # Khởi động lại riêng service Redis:
  docker compose up -d redis
  
  # Kiểm tra Redis có phản hồi không:
  docker exec -it hirify-redis redis-cli ping
  # Nếu trả về PONG là thành công!
  ```

---

### 2. Lỗi: `Mã OTP đã hết hạn hoặc không tồn tại. Vui lòng gửi lại yêu cầu mới.`
- **Nguyên nhân:** Đã quá thời hạn 3 phút kể từ lúc gửi yêu cầu, hoặc bạn đã nhập đúng mã đó rồi (mã dùng 1 lần sẽ tự xóa sau khi xác thực thành công).
- **Cách khắc phục:** Trên màn hình web, chờ hết 60s cooldown rồi bấm nút **Gửi lại mã OTP** để nhận mã mới.

---

### 3. Lỗi: `Vui lòng chờ X giây trước khi yêu cầu gửi lại OTP.`
- **Nguyên nhân:** Bạn vừa bấm gửi mã và cố bấm gửi lại lần nữa khi chưa hết thời gian giãn cách 60 giây.
- **Cách khắc phục:** Theo dõi đồng hồ đếm ngược trên nút "Gửi lại mã", khi hết 60s nút sẽ sáng lên cho phép bạn bấm lại.

---

### 4. Cách xóa sạch toàn bộ cache OTP và Reset Token để làm mới thử nghiệm:
Nếu trong quá trình kiểm thử bạn muốn dọn sạch mọi key tạm thời trong Redis:
```powershell
docker exec -it hirify-redis redis-cli FLUSHALL
```
*(Lệnh này chỉ xóa cache trong Redis, hoàn toàn không ảnh hưởng tới dữ liệu người dùng hay tin tuyển dụng trong PostgreSQL).*

---

### 5. Dừng và khởi động lại toàn bộ hạ tầng Docker:
```powershell
# Dừng hạ tầng (giữ nguyên toàn bộ dữ liệu CSDL)
docker compose stop

# Khởi động lại hạ tầng
docker compose start

# Tắt và xóa container (giữ nguyên volume dữ liệu)
docker compose down

# Tắt và XÓA SẠCH toàn bộ volume để nạp lại từ đầu (Cẩn trọng)
docker compose down -v
```

---

## 7. TỔNG KẾT BẢNG TRA CỨU LỆNH NHANH (CHEATSHEET)

| Tác vụ | Câu lệnh Terminal / PowerShell |
| :--- | :--- |
| **Bật Docker** | `docker compose up -d` |
| **Cập nhật dataset an toàn (không mất dữ liệu)** | `./update-dataset.ps1` *(Windows)* hoặc `./update-dataset.sh` *(Linux/Mac)* |
| **Kiểm tra trạng thái** | `docker compose ps` |
| **Lấy OTP trực quan bằng VS Code** | Cài extension **`Database Client`** / **`Redis`** -> Connect `localhost:6379` -> Click key `otp:<email>` |
| **Xem danh sách email có OTP**| `docker exec -it hirify-redis redis-cli keys "otp:*"` |
| **Lấy OTP của email** | `docker exec -it hirify-redis redis-cli get "otp:<email>"` |
| **Lấy đúng 6 số OTP (PowerShell)**| `(docker exec hirify-redis redis-cli get "otp:<email>" \| ConvertFrom-Json).otp` |
| **Xóa sạch cache OTP** | `docker exec -it hirify-redis redis-cli FLUSHALL` |
| **Kiểm tra kết nối Redis** | `docker exec -it hirify-redis redis-cli ping` |
| **Dừng Docker** | `docker compose down` |

---
*Chúc các bạn hoàn thành xuất sắc buổi bảo vệ đồ án tốt nghiệp Hirify!*
