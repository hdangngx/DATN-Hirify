# TÀI LIỆU KỸ THUẬT VÀ TỪ ĐIỂN DỮ LIỆU BỘ DATASET TUYỂN DỤNG HIRIFY
**Đồ án tốt nghiệp:** Xây dựng Website Tuyển dụng Trực tuyến Tích hợp AI Chatbot và Gợi ý Việc làm  
**Hệ thống:** Hirify Recruitment Portal & AI Matching Engine  
**Phiên bản Dataset:** 1.0.0 (Phát hành chính thức)  
**Mã hóa ký tự:** UTF-8 / UTF-8 with BOM (Hỗ trợ toàn diện tiếng Việt chuẩn NFC)

---

## 1. TỔNG QUAN HỆ THỐNG VÀ KIẾN TRÚC DỮ LIỆU

Bộ dữ liệu tuyển dụng Hirify được thiết kế để phục vụ toàn diện các chức năng của một cổng tuyển dụng thông minh:
1. **Quản trị người dùng & Phân quyền:** Hỗ trợ 3 vai trò: `ROLE_ADMIN`, `ROLE_RECRUITER`, `ROLE_CANDIDATE`.
2. **Quản lý thông tin doanh nghiệp:** Lưu trữ hồ sơ các công ty công nghệ thực tế tại Việt Nam với trạng thái xác minh rõ ràng.
3. **Quản lý danh mục kỹ năng & nghề nghiệp:** Chuẩn hóa kỹ năng và phân loại công việc theo danh mục chuẩn.
4. **Đăng tin & Tìm kiếm việc làm:** Lưu trữ đầy đủ chi tiết tin tuyển dụng (mô tả, yêu cầu, quyền lợi, mức lương, địa điểm, cấp bậc).
5. **Hồ sơ ứng viên & Quản lý CV:** Liên kết 1-to-1 giữa dữ liệu hồ sơ ứng viên và tệp CV đa định dạng (PDF, DOCX).
6. **Công cụ Gợi ý Việc làm AI (Recommendation Engine):** Vận hành thuật toán so khớp đa tiêu chí với 5 trọng số chuẩn hóa:
   - Kỹ năng (Skills): **50%**
   - Địa điểm (Location): **20%**
   - Vị trí / Ngành nghề (Category & Title): **15%**
   - Mức lương (Salary): **10%**
   - Kinh nghiệm (Experience): **5%**

---

## 2. TỪ ĐIỂN DỮ LIỆU CHI TIẾT (DATA DICTIONARY)

### 2.1. Bảng `companies` (Doanh nghiệp)
Lưu trữ thông tin các doanh nghiệp tuyển dụng. Trong bộ dữ liệu gồm 20 doanh nghiệp công nghệ thông tin thực tế tại Việt Nam.

| Tên trường (Field) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa và Quy tắc |
| :--- | :--- | :--- | :--- |
| `id` | BIGSERIAL / BIGINT | PRIMARY KEY | Định danh duy nhất của doanh nghiệp |
| `name` | VARCHAR(150) | NOT NULL | Tên pháp nhân đầy đủ của doanh nghiệp |
| `logo_url` | VARCHAR(255) | NULLABLE | Đường dẫn ảnh đại diện/logo công ty |
| `website` | VARCHAR(255) | NULLABLE | Địa chỉ trang web chính thức của công ty |
| `address` | VARCHAR(255) | NULLABLE | Trụ sở / Địa chỉ văn phòng hoạt động chính |
| `description` | TEXT | NULLABLE | Mô tả tổng quan về quy mô, lĩnh vực hoạt động |
| `company_size` | VARCHAR(50) | NULLABLE | Quy mô nhân sự (VD: `10000+ nhân viên`, `1000-5000 nhân viên`) |
| `status` | VARCHAR(20) | DEFAULT 'PENDING' | Trạng thái kiểm duyệt: `APPROVED`, `PENDING`, `REJECTED` |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất |

### 2.2. Bảng `skills` (Kỹ năng chuẩn hóa)
Danh mục 70 kỹ năng công nghệ thông tin được chuẩn hóa danh pháp, phân loại và có nguồn tài liệu chính thức.

| Tên trường (Field) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa và Quy tắc |
| :--- | :--- | :--- | :--- |
| `id` | BIGSERIAL / BIGINT | PRIMARY KEY | Định danh kỹ năng |
| `name` | VARCHAR(100) | NOT NULL, UNIQUE | Tên kỹ năng chuẩn (VD: `Java`, `Spring Boot`, `ReactJS`) |
| `category` | VARCHAR(50) | NULLABLE | Phân nhóm kỹ năng (`INFORMATION_TECHNOLOGY`, `DESIGN`, `BUSINESS`, `OTHER`) |

*Ghi chú Metadata bổ sung trong dataset (file CSV/JSON/XLSX):*
- `type`: Phân loại chi tiết (Programming Language, Backend Framework, Cloud Platform, Testing Tool, v.v.).
- `aliases`: Danh sách các tên gọi tương đương / từ khóa đồng nghĩa (VD: Java 17, SpringBoot, React.js).
- `official_source`: Nguồn tài liệu chính thức từ nhà phát triển hoặc tổ chức tiêu chuẩn hóa.

### 2.3. Bảng `jobs` (Tin tuyển dụng)
Tập hợp 53 tin tuyển dụng thực tế đã xác minh từ các trang tuyển dụng chính thức.

| Tên trường (Field) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa và Quy tắc |
| :--- | :--- | :--- | :--- |
| `id` | BIGSERIAL / BIGINT | PRIMARY KEY | Định danh tin tuyển dụng |
| `title` | VARCHAR(200) | NOT NULL | Tiêu đề công việc tuyển dụng |
| `description` | TEXT | NOT NULL | Mô tả chi tiết trách nhiệm và nhiệm vụ công việc |
| `requirements` | TEXT | NULLABLE | Yêu cầu về năng lực, học vấn, kinh nghiệm của ứng viên |
| `benefits` | TEXT | NULLABLE | Chế độ đãi ngộ, quyền lợi, bảo hiểm, thưởng |
| `level` | VARCHAR(50) | NULLABLE | Cấp bậc chuyên môn: `Internship`, `Fresher`, `Junior`, `Middle`, `Senior`, `Lead` |
| `location` | VARCHAR(100) | NULLABLE | Địa điểm làm việc (Hà Nội, TP. Hồ Chí Minh, Đà Nẵng, Remote) |
| `category` | VARCHAR(50) | NOT NULL | Giá trị Enum `JobCategory` (`INFORMATION_TECHNOLOGY`, `BUSINESS`, `DESIGN`, v.v.) |
| `job_type` | VARCHAR(30) | NOT NULL | Giá trị Enum `JobType` (`FULL_TIME`, `PART_TIME`, `INTERNSHIP`, `REMOTE`) |
| `min_salary` | NUMERIC(15,2) | NULLABLE | Mức lương tối thiểu (VNĐ). Để NULL nếu thỏa thuận |
| `max_salary` | NUMERIC(15,2) | NULLABLE | Mức lương tối đa (VNĐ). Để NULL nếu thỏa thuận |
| `status` | VARCHAR(20) | DEFAULT 'DRAFT' | Trạng thái hiển thị: `PUBLISHED`, `DRAFT`, `PENDING_APPROVAL`, `CLOSED` |
| `deadline` | DATE | NULLABLE | Hạn nộp hồ sơ ứng tuyển |
| `company_id` | BIGINT | FOREIGN KEY (`companies.id`) | Khóa ngoại tham chiếu đến doanh nghiệp đăng tuyển |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Thời điểm đăng tin |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Thời điểm chỉnh sửa tin |

### 2.4. Bảng `job_skills` (Liên kết Việc làm - Kỹ năng)
Bảng trung gian thiết lập quan hệ Nhiều-Nhiều (Many-to-Many) giữa bài đăng tuyển dụng và kỹ năng yêu cầu.

| Tên trường (Field) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `job_id` | BIGINT | PRIMARY KEY, FK | Tham chiếu `jobs.id` |
| `skill_id` | BIGINT | PRIMARY KEY, FK | Tham chiếu `skills.id` |

### 2.5. Bảng `candidate_profiles` (Hồ sơ ứng viên)
Lưu trữ thông tin chuyên môn của 20 ứng viên mẫu (Mock data).

| Tên trường (Field) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa và Quy tắc |
| :--- | :--- | :--- | :--- |
| `id` | BIGSERIAL / BIGINT | PRIMARY KEY | Định danh hồ sơ ứng viên |
| `user_id` | BIGINT | NOT NULL, UNIQUE, FK | Tham chiếu đến tài khoản người dùng `users.id` |
| `headline` | VARCHAR(255) | NULLABLE | Chức danh chuyên môn chính (VD: `Java Backend Developer`) |
| `desired_position` | VARCHAR(150) | NULLABLE | Vị trí công việc mong muốn (dùng so khớp chức danh 15%) |
| `summary` | TEXT | NULLABLE | Tóm tắt năng lực, dự án và kinh nghiệm nổi bật |
| `experience_years` | INT | NULLABLE | Số năm kinh nghiệm làm việc thực tế (0 = Mới tốt nghiệp/Thực tập) |
| `location` | VARCHAR(150) | NULLABLE | Tỉnh/Thành phố cư trú (Hà Nội, TP. Hồ Chí Minh, Đà Nẵng) |
| `resume_url` | VARCHAR(255) | NULLABLE | Đường dẫn truy xuất tệp CV mặc định |
| `portfolio_url` | VARCHAR(255) | NULLABLE | Đường dẫn dự án / GitHub / LinkedIn cá nhân |

### 2.6. Bảng `candidate_skills` (Liên kết Ứng viên - Kỹ năng)
Bảng trung gian thiết lập quan hệ Nhiều-Nhiều giữa hồ sơ ứng viên và tập kỹ năng cá nhân sở hữu.

| Tên trường (Field) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `candidate_id` | BIGINT | PRIMARY KEY, FK | Tham chiếu `candidate_profiles.id` |
| `skill_id` | BIGINT | PRIMARY KEY, FK | Tham chiếu `skills.id` |

### 2.7. Bảng `resumes` (Quản lý tệp CV đính kèm)
Lưu trữ siêu dữ liệu và văn bản trích xuất của tệp CV đã tải lên.

| Tên trường (Field) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | BIGSERIAL / BIGINT | PRIMARY KEY | Định danh bản ghi CV |
| `title` | VARCHAR(150) | NOT NULL | Tiêu đề hiển thị CV |
| `file_url` | VARCHAR(255) | NOT NULL | Đường dẫn tải / xem CV (`/api/v1/resumes/{storedFileName}`) |
| `original_file_name` | VARCHAR(255) | NULLABLE | Tên gốc tệp tải lên (VD: `CV_01_NguyenVanAn_JavaBackend.pdf`) |
| `stored_file_name` | VARCHAR(255) | NULLABLE | Tên tệp lưu trữ vật lý trong thư mục `uploads/resumes/` |
| `content_type` | VARCHAR(100) | NULLABLE | Kiểu MIME của tệp (`application/pdf`) |
| `file_size` | BIGINT | NULLABLE | Dung lượng tệp tính bằng byte |
| `is_default` | BOOLEAN | DEFAULT FALSE | Đánh dấu CV chính dùng để AI phân tích tự động |
| `candidate_id` | BIGINT | FOREIGN KEY | Tham chiếu `candidate_profiles.id` |
| `extracted_text` | TEXT | NULLABLE | Toàn bộ nội dung văn bản trích xuất bằng Apache PDFBox |
| `parsing_status` | VARCHAR(20) | DEFAULT 'PENDING' | Trạng thái bóc tách dữ liệu AI: `SUCCESS`, `PENDING`, `FAILED` |

### 2.8. Bảng `applications` (Đơn ứng tuyển)
Ghi nhận lịch sử ứng tuyển của ứng viên vào các bài đăng tuyển dụng.

| Tên trường (Field) | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | BIGSERIAL / BIGINT | PRIMARY KEY | Định danh đơn ứng tuyển |
| `job_id` | BIGINT | NOT NULL, FK | Tham chiếu `jobs.id` |
| `candidate_id` | BIGINT | NOT NULL, FK | Tham chiếu `candidate_profiles.id` |
| `cover_letter` | TEXT | NULLABLE | Thư giới thiệu / nguyện vọng của ứng viên |
| `resume_url` | VARCHAR(255) | NULLABLE | Đường dẫn tệp CV ứng viên đính kèm lúc nộp đơn |
| `status` | VARCHAR(20) | DEFAULT 'PENDING' | Trạng thái xử lý: `PENDING`, `REVIEWING`, `INTERVIEW`, `ACCEPTED`, `REJECTED` |

---

## 3. MỐI QUAN HỆ VÀ LIÊN KẾT GIỮA CÁC NHÓM DỮ LIỆU (ERD)

```
[roles] 1 ────< N [users] 1 ──── 1 [candidate_profiles] 1 ────< N [resumes]
                    │                     │
                    │ 1                   │ 1
                    │                     │
                    v N                   v N
            [company_recruiters]  [candidate_skills] >──── N [skills]
                    │                                           │
                    │ N                                         │ 1
                    v 1                                         v N
              [companies] 1 ────< N [jobs] 1 ───────────< N [job_skills]
                                      │
                                      │ 1
                                      v N
                                [applications] >──── N [candidate_profiles]
```

### Quy tắc toàn vẹn dữ liệu:
1. **Quan hệ Doanh nghiệp - Tin tuyển dụng:** Một `company` có thể sở hữu nhiều `jobs`. Mỗi tin tuyển dụng bắt buộc phải thuộc về một doanh nghiệp đã được phê duyệt (`status = 'APPROVED'`).
2. **Quan hệ Kỹ năng (M-N):** Kỹ năng được quản lý độc lập tại bảng `skills`. Cả bài đăng tuyển dụng (`jobs`) và ứng viên (`candidate_profiles`) đều liên kết nhiều-nhiều với `skills` qua 2 bảng nối `job_skills` và `candidate_skills`.
3. **Quan hệ Hồ sơ - CV (1-to-1 Match):** Mỗi `candidate_profile` có một hồ sơ CV mặc định tại bảng `resumes`. Dữ liệu văn bản và kỹ năng trong tệp CV PDF/DOCX đồng nhất 100% với thông tin trong CSDL.
4. **Quan hệ Đơn ứng tuyển:** Bảng `applications` liên kết trực tiếp một cặp `(job_id, candidate_id)`. Ràng buộc `uk_application_job_candidate` ngăn chặn việc ứng viên nộp đơn trùng lặp 2 lần vào cùng 1 tin tuyển dụng.

---

## 4. BÁO CÁO ĐẶC TẢ ENUM VÀ DANH MỤC CSDL

> [!IMPORTANT]
> **Báo cáo tương thích CSDL hiện tại (Database Schema Compliance):**
> 
> Trong CSDL Hirify hiện tại, cột `jobs.category` được ràng buộc chặt chẽ bởi Enum Java `JobCategory`:
> - `INFORMATION_TECHNOLOGY` ("Công nghệ thông tin")
> - `BUSINESS` ("Kinh doanh")
> - `MARKETING` ("Marketing")
> - `FINANCE` ("Tài chính")
> - `DESIGN` ("Thiết kế")
> - `HUMAN_RESOURCES` ("Nhân sự")
> - `OTHER` ("Khác")
> 
> Do yêu cầu **tuyệt đối không thay đổi mã nguồn backend, frontend và schema database**, các tin tuyển dụng IT trong SQL Seed Script được gắn giá trị chuẩn `category = 'INFORMATION_TECHNOLOGY'`.
> 
> Song song với đó, để đáp ứng nghiệp vụ phân loại chi tiết và gợi ý việc làm chính xác (Recommendation Engine), bộ dữ liệu bổ sung thêm trường `sub_category` (trong các tệp CSV, JSON, Excel) chia thành 12 nhánh chuyên sâu:
> 1. *Backend Development*
> 2. *Frontend Development*
> 3. *Fullstack Development*
> 4. *Mobile Development*
> 5. *Data Engineering*
> 6. *Data Analysis*
> 7. *Artificial Intelligence & Machine Learning*
> 8. *Software Testing & QA*
> 9. *DevOps & Cloud Infrastructure*
> 10. *UI/UX Design*
> 11. *Business Analysis*
> 12. *.NET Software Development*
> 
> Cách thiết kế này vừa bảo toàn tính ổn định 100% của hệ thống đang chạy, vừa cung cấp bức tranh dữ liệu phân loại nghiệp vụ hoàn chỉnh cho báo cáo tốt nghiệp.

---

## 5. NGUYÊN TẮC LÀM SẠCH VÀ CHUẨN HÓA DỮ LIỆU (DATA CLEANING)

1. **Chuẩn hóa Bộ ký tự Unicode tiếng Việt:**
   - Toàn bộ văn bản tiếng Việt được đưa về dạng chuẩn dựng sẵn **NFC** (`Normalizer.Form.NFC`), loại bỏ triệt để lỗi phân rã ký tự NFD (lỗi thường gặp khi trích xuất tệp PDF).
   - Xóa các ký tự điều khiển ẩn rác (ASCII Control Chars), khoảng trắng Zero-width (`\u200B`, `\u200C`, `\u200D`, `\uFEFF`) và Non-breaking space (`\u00A0`).
2. **Chuẩn hóa Danh pháp Kỹ năng (Skill Standardization):**
   - Loại bỏ các biến thể viết hoa/thường gây trùng lặp (VD: `reactjs`, `React.js`, `React JS` -> Chuẩn hóa về **ReactJS**).
   - Tách biệt rành mạch các công nghệ dễ nhầm lẫn:
     - `Java` (Ngôn ngữ lập trình hướng đối tượng độc lập) ≠ `JavaScript` (Ngôn ngữ kịch bản web).
     - `SQL` (Ngôn ngữ truy vấn chung) ≠ `MySQL` / `PostgreSQL` / `SQL Server` (Hệ quản trị CSDL cụ thể).
3. **Minh bạch hóa Dữ liệu khuyết thiếu (No Hallucination):**
   - Nếu tin tuyển dụng thực tế không công bố mức lương cụ thể, giá trị `min_salary` và `max_salary` được đặt là `NULL` (thể hiện "Thỏa thuận" trên giao diện), tuyệt đối không phỏng đoán hay tự bịa số tiền.
   - Nếu tin tuyển dụng không giới hạn năm kinh nghiệm cụ thể, trường `experience_years` giữ nguyên trạng thái không áp đặt.
4. **Phân biệt rạch ròi nguồn gốc dữ liệu (Data Provenance):**
   - `OFFICIAL_VERIFIED`: Dữ liệu thu thập từ website chính thức của doanh nghiệp (20 Doanh nghiệp, 53 Tin tuyển dụng).
   - `SYNTHETIC_MOCK_DATA`: Dữ liệu nhân tạo có kiểm soát phục vụ kiểm thử (20 Hồ sơ ứng viên, 20 CV, 30 Ca kiểm thử Recommendation Engine).
