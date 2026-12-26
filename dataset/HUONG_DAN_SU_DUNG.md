# HƯỚNG DẪN CHI TIẾT CÁCH NẠP DATABASE VÀ SỬ DỤNG BỘ DATASET HIRIFY
**Đồ án tốt nghiệp:** Website Tuyển dụng Trực tuyến Tích hợp AI Chatbot và Gợi ý Việc làm  
**Hệ thống:** Hirify Recruitment Portal & AI Matching Engine  
**Dành cho:** Nhà phát triển, Kiểm thử viên và Sinh viên thực hiện báo cáo bảo vệ đồ án

---

## MỤC LỤC
1. [Tổng quan Cấu trúc Thư mục Dataset](#1-tổng-quan-cấu-trúc-thư-mục-dataset)
2. [Cách 1: Xóa Sạch Schema Cũ và Nạp Toàn Diện CSDL (Khuyên Dùng)](#2-cách-1-xóa-sạch-schema-cũ-và-nạp-toàn-diện-csdl-khuyên-dùng)
3. [Cách 2: Nạp Bổ Sung Dữ Liệu (Không Xóa Dữ Liệu Cũ)](#3-cách-2-nạp-bổ-sung-dữ-liệu-không-xóa-dữ-liệu-cũ)
4. [Cách 3: Nạp vào Môi Trường Dev (H2 In-Memory)](#4-cách-3-nạp-vào-môi-trường-dev-h2-in-memory)
5. [Đồng Bộ Tệp CV (PDF/DOCX) vào Ứng Dụng](#5-đồng-bộ-tệp-cv-pdfdocx-vào-ứng-dụng)
6. [Danh Sách Tài Khoản Mẫu Để Đăng Nhập Hệ Thống](#6-danh-sách-tài-khoản-mẫu-để-đăng-nhập-hệ-thống)
7. [Kịch Bản Trình Diễn (Demo Flow) Khi Bảo Vệ Đồ Án](#7-kịch-bản-trình-diễn-demo-flow-khi-bảo-vệ-đồ-án)
8. [Xử Lý Các Vấn Đề Thường Gặp (Troubleshooting)](#8-xử-lý-các-vấn-đề-thường-gặp-troubleshooting)

---

## 1. TỔNG QUAN CẤU TRÚC THƯ MỤC DATASET

Toàn bộ dữ liệu nằm tại thư mục: `c:\Users\ADMIN\Documents\backend\dataset\`

| Thư mục / Tệp tin | Định dạng | Nội dung chi tiết |
| :--- | :--- | :--- |
| `sql/full_reset_and_seed_postgres.sql` | SQL | **Tệp quan trọng nhất:** Xóa schema cũ (`DROP CASCADE`), tạo bảng chuẩn và nạp toàn bộ dữ liệu mẫu |
| `sql/seed_hirify_dataset_postgres.sql` | SQL | Chỉ chứa lệnh `INSERT ... ON CONFLICT` an toàn cho PostgreSQL |
| `sql/seed_hirify_dataset_h2.sql` | SQL | Lệnh INSERT dùng cho H2 Database (Spring Boot profile dev) |
| `sql/clean_orphaned_records.sql` | SQL | Dọn dẹp dữ liệu mồ côi (orphan records) trong PostgreSQL, giúp Hibernate chạy DDL tạo khóa ngoại mượt mà |
| `sql/seed_interviews.sql` | SQL | Nạp chi tiết Lịch phỏng vấn (Google Meet / Trực tiếp) cho các ứng viên đang ở trạng thái INTERVIEW |
| `sql/seed_notifications.sql` | SQL | **Nạp dữ liệu Thông báo (Notifications):** Cấp phát thông báo có chọn lọc cho Ứng viên (nhận lịch phỏng vấn, cập nhật trạng thái đơn), Nhà tuyển dụng (ứng viên mới, duyệt tin) và Admin (bảo mật, duyệt công ty) |
| `companies/` | CSV, JSON, XLSX | 20 Doanh nghiệp IT thực tế tại Việt Nam (kèm website, careers page) |
| `skills/` | CSV, JSON, XLSX | 70 Kỹ năng công nghệ chuẩn hóa (kèm danh mục, bí danh, nguồn tài liệu) |
| `categories/` | CSV, JSON, XLSX | 12 Danh mục chuyên môn IT (Backend, Frontend, Fullstack, AI, DevOps...) |
| `jobs/` | CSV, JSON, XLSX | 53 Tin tuyển dụng thực tế & 307 quan hệ kỹ năng yêu cầu |
| `candidates/` | CSV, JSON, XLSX | 20 Hồ sơ ứng viên giả lập đa dạng trình độ & 114 kỹ năng |
| `cvs/pdf/` | 20 tệp PDF | 20 CV định dạng PDF chuẩn Unicode tiếng Việt, khớp 1-to-1 với hồ sơ |
| `cvs/docx/` | 20 tệp DOCX | 20 CV định dạng Microsoft Word tương ứng |
| `cvs/cv_data_mapping.json` | JSON | Bảng kiểm tra đối soát 1-to-1 giữa từng hồ sơ và tệp CV |
| `recommendations/` | CSV, JSON, XLSX | 30 Ca kiểm thử Recommendation Engine tính điểm theo 5 trọng số |
| `reports/` | Markdown | `THESIS_DATASET_REPORT.md` (Báo cáo tốt nghiệp) và `DATASET_DOCUMENTATION.md` |

---

## 2. CÁCH 1: XÓA SẠCH SCHEMA CŨ VÀ NẠP TOÀN DIỆN CSDL (KHUYÊN DÙNG)

Khi bạn muốn làm mới cơ sở dữ liệu để có một hệ thống sạch sẽ, không bị lẫn lộn các dữ liệu thử nghiệm trước đây, hãy sử dụng tệp:
👉 `dataset/sql/full_reset_and_seed_postgres.sql`

Tệp này tự động thực hiện 4 bước liên hoàn:
1. `DROP TABLE IF EXISTS ... CASCADE`: Xóa sạch các bảng cũ theo đúng thứ tự phụ thuộc khóa ngoại.
2. `CREATE TABLE`: Tạo lại toàn bộ 17 bảng và các chỉ mục (indexes) theo đúng chuẩn `schema.sql` của dự án.
3. `INSERT`: Nạp 3 vai trò, 20 doanh nghiệp, 70 kỹ năng, 53 tin tuyển dụng, 41 tài khoản người dùng, 20 hồ sơ ứng viên, 20 CV và **21 đơn ứng tuyển kiểm thử** (trong đó tin `job_id = 1` — *Java Backend Developer / FPT Software* có **15 ứng viên** cùng ứng tuyển để kiểm thử phân trang > 10, lọc điểm, tìm kiếm & xếp hạng AI).
4. `setval(...)`: Tự động đồng bộ các chuỗi ID tự tăng (`sequence`) để khi bạn đăng ký tài khoản mới hoặc đăng tin mới qua web sẽ không bao giờ bị lỗi trùng khóa chính (Primary Key Violation).

---

### Cách thực hiện chi tiết:

#### Cách 1.1: Sử dụng DBeaver (Khuyên dùng - Rất trực quan)
1. Mở phần mềm **DBeaver** và kết nối tới cơ sở dữ liệu `jobportal_db` (hoặc tên database PostgreSQL của bạn).
2. Nhấn tổ hợp phím `Ctrl + O` (hoặc menu **File -> Open File**) và duyệt tới tệp:
   `c:\Users\ADMIN\Documents\backend\dataset\sql\full_reset_and_seed_postgres.sql`
3. Nhấn tổ hợp phím **`Alt + X`** (hoặc nút **Execute SQL Script** hình tam giác màu cam có dấu gạch) để thực thi toàn bộ tệp script từ đầu đến cuối.
4. Chờ khoảng 2 - 4 giây, DBeaver sẽ báo hoàn tất mà không có lỗi. Nhấn `F5` tại cây bảng (Tables) để thấy toàn bộ dữ liệu mới.

#### Cách 1.2: Sử dụng pgAdmin 4
1. Mở **pgAdmin 4**, đăng nhập và chọn database `jobportal_db`.
2. Chuột phải vào `jobportal_db` -> Chọn **Query Tool**.
3. Bấm vào biểu tượng thư mục mở tệp (**Open File** - hoặc `Ctrl + O`), chọn tệp `full_reset_and_seed_postgres.sql`.
4. Nhấn phím **`F5`** (hoặc biểu tượng nút **Execute/Run** hình tam giác).
5. Phía dưới sẽ hiển thị thông báo: `Query returned successfully in ... secs`.

#### Cách 1.3: Sử dụng Dòng lệnh (Terminal / PowerShell với psql)
Mở PowerShell hoặc Command Prompt tại thư mục dự án và chạy lệnh:
```powershell
# Chạy với tài khoản postgres (nhập mật khẩu khi được hỏi):
psql -h localhost -U postgres -d jobportal_db -f "C:\Users\ADMIN\Documents\backend\dataset\sql\full_reset_and_seed_postgres.sql"
```

#### Cách 1.4: Nếu PostgreSQL chạy trong Docker Container
Nếu bạn chạy CSDL qua Docker:
```powershell
# Tìm ID hoặc tên của container postgres:
docker ps

# Chạy nạp script vào container:
docker exec -i <CONTAINER_NAME_HOAC_ID> psql -U postgres -d jobportal_db < "C:\Users\ADMIN\Documents\backend\dataset\sql\full_reset_and_seed_postgres.sql"
```

---

## 3. CÁCH 2: NẠP BỔ SUNG DỮ LIỆU (KHÔNG XÓA DỮ LIỆU CŨ)

Nếu bạn đã có sẵn dữ liệu của cá nhân mình và **chỉ muốn chèn thêm** 20 doanh nghiệp, 70 kỹ năng, 53 tin tuyển dụng và 20 ứng viên mà không xóa mất dữ liệu cũ:

👉 Sử dụng tệp: `dataset/sql/seed_hirify_dataset_postgres.sql`

- Tệp này **chỉ chứa các câu lệnh `INSERT INTO ... ON CONFLICT DO UPDATE/DO NOTHING`**.
- Không chứa bất kỳ lệnh `DROP` hay `CREATE TABLE` nào.
- Cách thực hiện: Mở DBeaver / pgAdmin và chạy tệp này tương tự như Mục 2.

---

## 4. CÁCH 3: NẠP VÀO MÔI TRƯỜNG DEV (H2 IN-MEMORY)

Nếu bạn đang khởi chạy Spring Boot với cấu hình `application-dev.yml` (sử dụng CSDL H2 In-Memory chạy trên RAM để kiểm thử nhanh):
1. **Tự động chạy khi khởi động:** Bạn có thể sao chép toàn bộ nội dung của tệp `dataset/sql/seed_hirify_dataset_h2.sql` vào cuối tệp `hirify-backend/src/main/resources/data.sql`.
2. **Nạp qua giao diện H2 Console:**
   - Khởi động backend Spring Boot (`mvn spring-boot:run` hoặc chạy file `JobportalApplication.java`).
   - Mở trình duyệt truy cập: `http://localhost:8080/h2-console`.
   - JDBC URL: `jdbc:h2:mem:recruitment_db;MODE=PostgreSQL`.
   - Username: `sa` (Password để trống).
   - Nhấn **Connect**, dán nội dung tệp `seed_hirify_dataset_h2.sql` vào khung truy vấn và nhấn **Run**.

---

## 5. ĐỒNG BỘ TỆP CV (PDF/DOCX) VÀO ỨNG DỤNG

Để chức năng **"Xem CV"** trực tiếp trên màn hình của Nhà tuyển dụng (`/recruiter/recommendations`) và Ứng viên (`/candidate/recommendations`) hoạt động được mượt mà:

Hệ thống Hirify tải CV vật lý từ thư mục:
`c:\Users\ADMIN\Documents\backend\uploads\resumes\`

> [!NOTE]
> Bộ tạo dữ liệu **đã tự động sao chép toàn bộ 20 tệp PDF** vào đúng thư mục `uploads/resumes/` với các tên định danh:
> `candidate-1.pdf`, `candidate-2.pdf`, ..., `candidate-20.pdf`.
>
> Đường dẫn trong CSDL tại bảng `resumes.file_url` đã được cấu hình trỏ chuẩn xác tới:
> `/api/v1/resumes/files/candidate-1.pdf`.
>
> Khi người dùng bấm nút **"Xem CV"**, backend `ResumeStorageServiceImpl` sẽ lấy tệp trực tiếp và hiển thị ngay trên khung xem tệp (Iframe modal).

---

## 6. DANH SÁCH TÀI KHOẢN MẪU ĐỂ ĐĂNG NHẬP HỆ THỐNG

Tất cả các tài khoản mẫu dưới đây đều được tạo sẵn trong tệp SQL với **Mật khẩu dùng chung**:
🔑 **`Password123!`**

### 6.1. Tài khoản Quản trị viên (Admin)
- **Email:** `admin@hirify.vn`
- **Mật khẩu:** `Password123!`
- **Quyền hạn:** Duyệt bài đăng tuyển dụng, phê duyệt hồ sơ doanh nghiệp, quản trị danh mục kỹ năng và người dùng.

### 6.2. Tài khoản Nhà tuyển dụng (Recruiter) - Đại diện 20 Công ty
Mỗi công ty đều có một tài khoản HR đã được kích hoạt trạng thái `MAIN_HR` và phê duyệt `APPROVED`:

| Doanh nghiệp | Tài khoản đăng nhập (Email) | Vị trí đại diện |
| :--- | :--- | :--- |
| **FPT Software** | `hr@fptsoftware.com.vn` | Tuyển Java Backend, Frontend React, DevOps |
| **Viettel Solutions** | `hr@viettelsolutions.com.vn` | Tuyển Kỹ sư Java, .NET, Mobile, AI/NLP |
| **VNG Corporation** | `hr@vngcorporation.com.vn` | Tuyển Senior Java, Node.js, Data Platform, QC |
| **MoMo (M_Service)** | `hr@momo.com.vn` | Tuyển Backend Java, Flutter, Python, Data Engineer |
| **One Mount Group** | `hr@onemountgroup.com.vn` | Tuyển Backend Java, Senior Data Engineer, IT BA |
| **Techcombank** | `hr@techcombank.com.vn` | Tuyển Java Core Banking, Big Data, QA Automation |
| **VPBank** | `hr@vpbank.com.vn` | Tuyển Fullstack Java-React, DevOps Cloud |
| **MBBank** | `hr@mbbank.com.vn` | Tuyển Data Analyst, Java Backend |
| **KMS Technology** | `hr@kmstechnology.com.vn` | Tuyển QA/QC Tester, Senior AI Engineer |
| **NashTech** | `hr@nashtech.com.vn` | Tuyển Senior .NET Core, Senior Frontend |
| **TMA Solutions** | `hr@tmasolutions.com.vn` | Tuyển Python, Fullstack, Mobile, QA Tester |
| **CMC Global** | `hr@cmcglobal.com.vn` | Tuyển Java Backend, Vue.js Developer |
| **RikkeiSoft** | `hr@rikkeisoft.com.vn` | Tuyển Java Web Developer, PHP Laravel |
| **Orient Software** | `hr@orientsoftware.com.vn` | Tuyển Node.js/NestJS, .NET C#, ReactJS |
| **Axon Active** | `hr@axonactive.com.vn` | Tuyển Java Agile Engineer, Technical BA |
| **VinAI Research** | `hr@vinai.com.vn` | Tuyển AI Research Engineer, Python AI |
| **Tiki** | `hr@tiki.com.vn` | Tuyển Data Analyst E-commerce |
| **Shopee** | `hr@shopee.com.vn` | Tuyển QA Engineer E-commerce |
| **VNPT-IT** | `hr@vnptit.com.vn` | Tuyển Kỹ sư Quản trị Hạ tầng Cloud |
| **Zalo (VNG)** | `hr@zalo.com.vn` | Tuyển AI Research Scientist NLP |

### 6.3. Tài khoản Ứng viên (Candidate)
Gồm 20 ứng viên mẫu phủ rộng các chuyên ngành:

| ID | Họ và tên | Email đăng nhập | Chuyên môn chính | Kinh nghiệm | Địa điểm |
| :---: | :--- | :--- | :--- | :---: | :---: |
| **01** | **Nguyễn Văn An** | **`nguyenvanan.dev@gmail.com`** | **Java Backend Developer (Benchmark Demo)** | **2 năm** | **Hà Nội** |
| 02 | Trần Thị Bích | `tranthibich.fe@gmail.com` | Frontend ReactJS Developer | 1 năm | Hà Nội |
| 03 | Lê Hoàng Long | `lehoanglong.dev@gmail.com` | Fullstack Developer (Node.js & React) | 2 năm | TP.HCM |
| 04 | Phạm Minh Đức | `phamminhduc.de@gmail.com` | Senior Data Engineer (Spark / Airflow) | 3 năm | Hà Nội |
| 05 | Đỗ Thu Thảo | `dothuthao.da@gmail.com` | Data Analyst (Power BI / SQL) | 1 năm | TP.HCM |
| 06 | Vũ Đình Tuấn | `vudinhtuan.devops@gmail.com` | DevOps & Cloud Engineer (K8s / AWS) | 3 năm | Hà Nội |
| 07 | Hoàng Hải Yến | `hoanghaiyen.qa@gmail.com` | Software QA / Manual & API Tester | 1 năm | TP.HCM |
| 08 | Bùi Quốc Trọng | `buiquoctrong.mobile@gmail.com`| Mobile Flutter Developer | 1 năm | Đà Nẵng |
| 09 | Nguyễn Hải Nam | `nguyenhainam.dotnet@gmail.com`| .NET Core Software Engineer | 2 năm | TP.HCM |
| 10 | Phan Thanh Hương | `phanthanhhuong.ba@gmail.com` | IT Business Analyst (Banking & FinTech)| 3 năm | Hà Nội |
| 11 | Ngô Văn Khiêm | `ngovankhiem.py@gmail.com` | Python Developer (Django / FastAPI) | 1 năm | Hà Nội |
| 12 | Đặng Quỳnh Trang| `dangquynhtrang.uiux@gmail.com`| UI/UX Product Designer | 2 năm | TP.HCM |
| 13 | Trịnh Minh Quân | `trinhminhquan.ai@gmail.com` | AI & Machine Learning Engineer | 1 năm | Hà Nội |
| 14 | Lương Quốc Huy | `luongquochuy.php@gmail.com` | PHP / Laravel Web Developer | 1 năm | Đà Nẵng |
| 15 | Tạ Thị Mai Anh | `tathimaianh.fresher@gmail.com`| Fresher Java Developer (Mới tốt nghiệp)| 0 năm | Hà Nội |
| 16 | Dương Văn Hùng | `duongvanhung.techlead@gmail.com`| Senior Java Backend / Tech Lead | 5 năm | Hà Nội |
| 17 | Mai Thị Phương Linh|`maithiphuonglinh.intern@gmail.com`| Intern Frontend Developer (Năm cuối) | 0 năm | Hà Nội |
| 18 | Đinh Quang Khải| `dinhquangkhai.go@gmail.com` | Golang Backend Developer | 3 năm | TP.HCM |
| 19 | Đoàn Thảo My | `doanthaomy.autoqa@gmail.com` | Automation QA Engineer (Java/Selenium) | 2 năm | TP.HCM |
| 20 | Cao Văn Bách | `caovanbach.intern@gmail.com` | Intern Data Analyst (Năm cuối) | 0 năm | Hà Nội |

---

## 7. KỊCH BẢN TRÌNH DIỄN (DEMO FLOW) KHI BẢO VỆ ĐỒ ÁN

Để buổi bảo vệ đồ án tốt nghiệp diễn ra mạch lạc, gây ấn tượng mạnh với Hội đồng chấm điểm, bạn thực hiện trọn vẹn vòng đời từ **Đăng ký → Đăng nhập → Tải/Phân tích CV → Nộp đơn → Recruiter xếp hạng**:

### 🌟 Bước 0: Đăng ký tài khoản & Xác thực OTP (Tùy chọn khi demo tạo tài khoản mới)
1. Mở `/register` → chọn vai trò **Ứng viên** (`ROLE_CANDIDATE`), nhập Họ tên, Email mới, Mật khẩu → gửi đăng ký (`POST /api/v1/auth/register`).
2. Hệ thống chuyển sang `/verify-registration` → nhập mã OTP được gửi qua email để kích hoạt tài khoản (`POST /api/v1/auth/verify-registration-otp`).
   - *(Nếu demo nhanh không cần chờ email OTP, có thể dùng ngay 41 tài khoản mẫu đã kích hoạt sẵn ở Mục 6 với mật khẩu chung `Password123!`.)*
   - Toàn bộ 15 ứng viên của tin `job_id = 1` trong dataset đều đã có đủ bản ghi xuyên suốt vòng đời: `users` (đã kích hoạt) → `candidate_profiles` & `candidate_skills` → `resumes` (`parsing_status = SUCCESS`) → `cv_security_checks` (`SAFE`) → `applications` → `notifications` (cho cả ứng viên và Recruiter `hr@fptsoftware.com.vn`).

### 🌟 Bước 1: Trình diễn Góc nhìn Ứng viên (Đăng nhập → Tải CV → Phân tích AI → Nộp CV)
1. **Đăng nhập tài khoản Ứng viên:**
   - Truy cập `/login`, đăng nhập **`nguyenvanan.dev@gmail.com`** / **`Password123!`** *(hoặc dùng ứng viên chưa nộp `job_id = 1` như **`caovanbach.intern@gmail.com`** / **`Password123!`** nếu muốn demo nộp thêm đơn thứ 16 trực tiếp trước Hội đồng)*.
2. **Quản lý CV & Phân tích AI (`/candidate/cv`):**
   - Bấm **Tải CV mới lên** → chọn tệp PDF mẫu trong `dataset/cvs/pdf/` (vd: [CV_01_NguyenVanAn_JavaBackend.pdf](file:///C:/Users/ADMIN/Documents/backend/dataset/cvs/pdf/CV_01_NguyenVanAn_JavaBackend.pdf) hoặc `CV_20_CaoVanBach_InternDataAnalyst.pdf`).
   - Sau khi tải lên, badge hiển thị **`Đang phân tích...`** (`PARSING`) và **tự động chuyển sang `Đã phân tích AI`** (`SUCCESS`) nhờ cơ chế phân tích bất đồng bộ + auto-poll (không cần bấm F5).
   - Bấm **Xem CV** để mở trực tiếp tệp PDF.
   - Bấm **Phân tích AI** để xem modal kết quả bóc tách (*Họ và tên*, *Vị trí / Chức danh*, *Số năm kinh nghiệm*, *Địa điểm*, *Tóm tắt*, *Kỹ năng*).
   - Bấm **Cập nhật Hồ sơ** để tự động đồng bộ thông tin & kỹ năng từ CV sang **Hồ sơ cá nhân** (`/candidate/profile`).
3. **Kiểm tra Hồ sơ cá nhân (`/candidate/profile`):**
   - Ví dụ với **Nguyễn Văn An**: chức danh *Java Backend Developer*, 2 năm kinh nghiệm, Hà Nội, kỹ năng: `Java`, `Spring Boot`, `MySQL`, `Git`, `RESTful API`.
4. **Gợi ý việc làm AI (`/candidate/recommendations`):**
   - Hệ thống chạy thuật toán Hybrid AI Matching 5 tiêu chí (Kỹ năng `50%`, Địa điểm `20%`, Chuyên môn `15%`, Lương `10%`, Kinh nghiệm `5%`).
   - **Kết quả xếp hạng thực tế cho Nguyễn Văn An:**
     - 🥇 **Top 1 (99%):** *Java Backend Developer (Spring Boot / Microservices)* — **FPT Software** (`#1`, Hà Nội).
     - 🥈 **Top 2 (79%):** *Backend Software Engineer (Java / Spring Boot)* — **One Mount Group** (`#5`, Hà Nội).
     - 🥉 **Top 3 (79%):** *Java Web Developer (Spring Framework / MySQL)* — **RikkeiSoft** (`#7`, Hà Nội).
     - **Top 4 (79%):** *Fullstack Developer (Java & ReactJS)* — **VPBank** (`#14`, Hà Nội).
     - 📉 **Top 5 (75%):** *Chuyên viên Phát triển Phần mềm Java (Fintech Platform)* — **MoMo** (`#4`, TP.HCM — giảm điểm do khác địa điểm với Hà Nội).
   - Bấm **"Xem chi tiết phân tích"** để mở biểu đồ 5 thanh đo kèm lý do giải thích tiếng Việt.
5. **Nộp CV ứng tuyển & Theo dõi đơn (`/jobs` → `/candidate/applications`):**
   - Mở chi tiết tin tuyển dụng (vd: *Java Backend Developer* tại FPT Software — `job_id = 1`) → bấm **Ứng tuyển** → chọn CV PDF đã tải → nhập thư giới thiệu → gửi đơn (`POST /api/v1/applications/apply`).
   - Chuyển sang **Đơn ứng tuyển** (`/candidate/applications`) để xác nhận đơn mới xuất hiện ở trạng thái **`PENDING`** *(nếu dùng `caovanbach.intern@gmail.com` nộp vào `job_id = 1`, tổng số ứng viên của tin sẽ tăng từ `15` lên `16`)*.

---

### 🌟 Bước 2: Trình diễn Góc nhìn Nhà tuyển dụng (Recruiter Demo)
1. Đăng xuất và đăng nhập bằng tài khoản Recruiter của FPT Software:
   - Email: **`hr@fptsoftware.com.vn`**
   - Mật khẩu: **`Password123!`**
2. Vào **Quản lý ứng tuyển** (`/recruiter/applications`) để xem toàn bộ danh sách đơn ứng tuyển đã nộp vào công ty (gồm cả đơn vừa nộp ở Bước 1 nếu có).
3. Vào mục **Gợi ý Ứng viên AI** (`/recruiter/recommendations`):
   - Chọn bài đăng: *Java Backend Developer (Spring Boot / Microservices)* (`job_id = 1`).
   - Bấm **"Cập nhật gợi ý"**:
   - Hệ thống **chỉ phân tích và xếp hạng các ứng viên ĐÃ NỘP hồ sơ** vào bài đăng này (dữ liệu kịch bản kiểm thử gồm **15 ứng viên** cùng nộp vào `job_id = 1`, phân trang **2 trang: 10 + 5**):
     - 🥇 **Top 1:** **Nguyễn Văn An** — **99%** độ phù hợp (khớp 5/5 kỹ năng, Hà Nội, 2 năm).
     - 🥈 **Top 2:** **Tạ Thị Mai Anh** — **84%** độ phù hợp.
     - 🥉 **Top 3:** **Dương Văn Hùng** — **78%** độ phù hợp.
   - Thử **tìm kiếm không dấu** (vd: `mai anh`), **lọc điểm tối thiểu** (vd: `≥ 70%` trả về 3 ứng viên), và chuyển sang **Trang 2/2** để xem 5 ứng viên cuối bảng xếp hạng.
   - Bấm nút **"Xem CV"**: Cửa sổ Modal nhúng tệp PDF hiển thị ngay tệp CV ứng viên đã nộp cho đơn đó.
   - Bấm biểu tượng mũi tên mở rộng **"Chi tiết lý do AI"**: Hiển thị danh sách lý do đánh giá theo 5 tiêu chí.

---

### 🌟 Bước 3: Trình diễn AI Chatbot Hỗ trợ Tuyển dụng
1. Mở trang **AI Chat** (`/chat`):
2. Đặt các câu hỏi thực tế để Chatbot tương tác với dữ liệu tuyển dụng:
   - *"Tôi là lập trình viên Java mới ra trường ở Hà Nội, bạn có thể gợi ý cho tôi những công việc nào phù hợp nhất không?"*
   - *"Mức lương phổ biến của vị trí Java Backend Developer tại Hà Nội hiện nay là bao nhiêu?"*
   - *"Để ứng tuyển vị trí Backend tại FPT Software hay One Mount thì cần chuẩn bị những kỹ năng gì?"*
3. Chatbot sẽ dựa trên nội dung các bài đăng thực tế trong cơ sở dữ liệu để tư vấn chính xác.

---

### 🌟 Bước 4: Trình diễn Quản trị viên (Admin Demo)
1. Đăng nhập tài khoản Quản trị:
   - Email: **`admin@hirify.vn`**
   - Mật khẩu: **`Password123!`**
2. Mở trang **Quản lý Doanh nghiệp** (`/admin/companies`): Xem 20 doanh nghiệp thực tế.
3. Mở trang **Quản lý Kỹ năng** (`/admin/skills`): Xem 70 kỹ năng đã được chuẩn hóa.
4. Mở trang **Quản lý Tin tuyển dụng** (`/admin/jobs`): Duyệt tin hoặc thay đổi trạng thái bài đăng.

---

### 🌟 Bước 5: Trình diễn Hệ thống Thông báo Đích danh (Role-based Targeted Notifications)
Hệ thống Hirify chỉ gửi thông báo đích danh cho những người thực sự liên quan đến tác vụ (không gửi spam vô tội vạ):
1. **Kiểm tra thông báo của Ứng viên (Candidate):**
   - Đăng nhập: **`nguyenvanan.dev@gmail.com`** / **`Password123!`**
   - Biểu tượng **Quả chuông (Bell)** trên thanh Header hiển thị badge số lượng thông báo chưa đọc.
   - Bấm vào chuông: Thấy ngay thông báo *"Mời phỏng vấn: Backend Engineer (One Mount Group)"* lúc 09:30 ngày 26/11/2026.
   - Bấm trực tiếp vào thông báo: Tự động chuyển hướng ngay đến trang **Đơn ứng tuyển** (`/candidate/applications`) và đánh dấu thông báo đã đọc.
2. **Kiểm tra thông báo của Nhà tuyển dụng (Recruiter):**
   - Đăng nhập: **`hr@onemountgroup.com.vn`** / **`Password123!`**
   - Bấm vào chuông: Thấy thông báo *"Ứng viên mới nộp hồ sơ: Backend Engineer"* (Nguyễn Văn An, độ khớp 78%) và thông báo *"Lịch phỏng vấn đã được xếp thành công"*.
   - Bấm vào thông báo: Chuyển thẳng đến trang **Quản lý hồ sơ ứng viên** (`/recruiter/applications`).
3. **Kiểm tra thông báo của Quản trị viên (Admin):**
   - Đăng nhập: **`admin@hirify.vn`** / **`Password123!`**
   - Bấm vào chuông: Nhận thông báo *"Cảnh báo an toàn hệ thống (Security Scanner)"* và *"Doanh nghiệp mới hoàn tất đăng ký"*.
4. **Kiểm tra tính chọn lọc (Không phát tán bừa bãi):**
   - Đăng nhập bằng ứng viên khác chưa nộp hồ sơ (ví dụ: `caovanbach.intern@gmail.com` hoặc `dangquynhtrang.uiux@gmail.com` — trước khi test nộp đơn ở Bước 1): Quả chuông hiển thị trạng thái sạch sẽ *"Bạn chưa có thông báo nào"*.

---

## 8. XỬ LÝ CÁC VẤN ĐỀ THƯỜNG GẶP (TROUBLESHOOTING)

1. **Lỗi khi đăng nhập: "Tài khoản hoặc mật khẩu không chính xác"**
   - *Nguyên nhân:* Mật khẩu trong tệp SQL được mã hóa bằng thuật toán BCrypt chuẩn `$2y$10$...`.
   - *Khắc phục:* Đảm bảo nhập đúng chính xác chữ hoa, chữ thường và dấu chấm than: **`Password123!`**.
2. **Bấm "Xem CV" bị báo lỗi 404 (Không tìm thấy tệp CV):**
   - *Khắc phục:* Kiểm tra xem thư mục `backend/uploads/resumes/` đã có các file `candidate-1.pdf` đến `candidate-20.pdf` hay chưa. Nếu chưa có, chỉ cần chạy script `generate_cv_documents.py` trong thư mục scratch là các file sẽ được sinh và sao chép lại ngay lập tức.
3. **Mở file CSV bằng Microsoft Excel trên Windows bị lỗi dấu tiếng Việt:**
   - *Nguyên nhân:* Excel trên Windows mặc định mở file CSV theo mã hóa ANSI thay vì UTF-8.
   - *Khắc phục:* Toàn bộ file CSV của dataset đã được lưu dưới chuẩn **UTF-8 with BOM (`utf-8-sig`)**, bạn chỉ cần nhấp đúp chuột là Excel sẽ tự động hiển thị tiếng Việt trọn vẹn. Hoặc bạn có thể mở trực tiếp các file `.xlsx` đi kèm (`jobs.xlsx`, `candidates.xlsx`, `recommendation_test_cases.xlsx`) đã được định dạng sẵn bảng và màu sắc.
4. **Khi đăng ký tài khoản mới qua web bị báo lỗi trùng ID (Unique constraint / Duplicate key):**
   - *Khắc phục:* Nếu nạp database bằng tệp `full_reset_and_seed_postgres.sql`, các lệnh `SELECT setval(...)` ở cuối tệp đã tự động đồng bộ ID lớn nhất (ví dụ User ID bắt đầu từ 221). Nếu chạy lệnh INSERT thủ công thì nhớ chạy thêm đoạn lệnh `SELECT setval(...)` ở cuối file script.
5. **Lỗi trong DBeaver: "Cannot obtain session - No active connection":**
   - *Nguyên nhân:* Cửa sổ SQL Editor vừa mở chưa được gán kết nối cơ sở dữ liệu đang hoạt động.
   - *Khắc phục:* Nhìn lên thanh công cụ phía trên khung soạn thảo SQL của DBeaver, tại ô dropdown **Active Connection / Database**, chọn kết nối PostgreSQL `jobportal_db`. Sau đó bấm thực thi script (`Alt + X`) bình thường.
6. **Lỗi Hibernate khởi động Backend: `Error executing DDL "alter table ... add constraint ..." ... 120 common frames omitted`:**
   - *Nguyên nhân:* Trong CSDL còn tồn tại các bản ghi rác từ trước (ví dụ `cv_security_checks` có `resume_id=44` nhưng bảng `resumes` không có ID 44). PostgreSQL từ chối tạo khóa ngoại khi dữ liệu con không có dữ liệu cha tương ứng.
   - *Khắc phục:* Mở DBeaver và thực thi tệp script [clean_orphaned_records.sql](file:///c:/Users/ADMIN/Documents/backend/dataset/sql/clean_orphaned_records.sql) để xóa các bản ghi mồ côi, sau đó khởi động lại backend.
7. **Tính năng "Cập nhật hồ sơ từ CV" và Bóc tách CV AI:**
   - Toàn bộ 20 CV mẫu trong bộ dữ liệu đã được nạp sẵn nội dung văn bản trích xuất chuẩn hóa (`extracted_text`) vào bảng `resumes`. Đồng thời backend đã tích hợp trích xuất tự động trực tiếp trên luồng tệp (on-the-fly qua Apache PDFBox & Tika) và cơ chế Rule-based Fallback khi không có API Key, đảm bảo 100% các CV tải lên mới đều xem được và bóc tách thành công.
