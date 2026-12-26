# Hướng dẫn nạp dữ liệu mẫu và sử dụng dataset Hirify

Tài liệu này hướng dẫn nạp dữ liệu mẫu an toàn vào PostgreSQL và sử dụng 20 tệp CV PDF tương ứng với 20 hồ sơ ứng viên mẫu trong hệ thống **Hirify**.

## 1. Cấu trúc thư mục `dataset/`

| Đường dẫn | Định dạng | Nội dung |
| --- | --- | --- |
| `sql/seed_hirify_dataset_postgres.sql` | SQL | Script chính thức nạp dữ liệu mẫu theo cơ chế **UPSERT (`ON CONFLICT`)** an toàn, tự đồng bộ sequence ID, không dùng `DROP TABLE`. |
| `sql/clean_orphaned_records.sql` | SQL | Tiện ích dọn bản ghi mồ côi nếu tồn tại dữ liệu cũ không khớp khóa ngoại. |
| `cvs/pdf/` | 20 tệp PDF | 20 CV mẫu chuẩn Unicode tiếng Việt, khớp 1-1 với 20 hồ sơ ứng viên trong `seed_hirify_dataset_postgres.sql`. |

> Các bản xuất dữ liệu trung gian (`.csv`, `.json`, `.xlsx`), bản CV `.docx`, báo cáo dataset và script reset cũ đã được lưu trữ riêng ngoài repository (`DATN-Hirify-Archive/dataset-archive/`).

## 2. Nạp dữ liệu mẫu an toàn (PostgreSQL)

Sử dụng script tự động từ thư mục gốc repository (tự nhận diện container `hirify-postgres` hoặc PostgreSQL local tại `localhost:5432`):

```bash
# macOS / Linux / Git Bash
./update-dataset.sh
```

```powershell
# Windows PowerShell
.\update-dataset.ps1
```

Script chạy trực tiếp `dataset/sql/seed_hirify_dataset_postgres.sql` với cơ chế:
1. Chỉ dùng `INSERT ... ON CONFLICT`, **không** xóa bảng hay ghi đè tài khoản riêng bạn tự tạo.
2. Tự động đồng bộ lại `sequence` ID cho các bảng để đăng ký/tạo bản ghi mới không gặp lỗi trùng khóa chính.

Hoặc chạy thủ công bằng `psql`:

```bash
docker exec -i hirify-postgres psql -U postgres -d jobportal_db < dataset/sql/seed_hirify_dataset_postgres.sql
```

## 3. Đồng bộ tệp CV PDF cho demo

Các tệp trong `dataset/cvs/pdf/` tương ứng 1-1 với 20 ứng viên mẫu (`candidate-1.pdf` đến `candidate-20.pdf`). Để xem trước CV trực tiếp từ giao diện web, đảm bảo các tệp PDF được đặt trong thư mục upload của backend (`hirify-backend/uploads/resumes/` khi chạy native hoặc volume `hirify_backend_uploads` tại `/app/uploads/resumes` khi chạy Docker).

## 4. Danh sách tài khoản mẫu

Mật khẩu dùng chung cho tất cả tài khoản mẫu trong `seed_hirify_dataset_postgres.sql`: **`Password123!`**

### Quản trị viên (`ROLE_ADMIN`)
- **Email:** `admin@hirify.vn`

### Nhà tuyển dụng (`ROLE_RECRUITER` — `MAIN_HR`)
| Doanh nghiệp | Email |
| --- | --- |
| FPT Software | `hr@fptsoftware.com.vn` |
| Viettel Solutions | `hr@viettelsolutions.com.vn` |
| VNG Corporation | `hr@vngcorporation.com.vn` |
| MoMo (M_Service) | `hr@momo.com.vn` |
| One Mount Group | `hr@onemountgroup.com.vn` |
| Techcombank | `hr@techcombank.com.vn` |
| VPBank | `hr@vpbank.com.vn` |
| MBBank | `hr@mbbank.com.vn` |
| KMS Technology | `hr@kmstechnology.com.vn` |
| NashTech | `hr@nashtech.com.vn` |
| TMA Solutions | `hr@tmasolutions.com.vn` |
| CMC Global | `hr@cmcglobal.com.vn` |
| RikkeiSoft | `hr@rikkeisoft.com.vn` |
| Orient Software | `hr@orientsoftware.com.vn` |
| Axon Active | `hr@axonactive.com.vn` |
| VinAI Research | `hr@vinai.com.vn` |
| Tiki | `hr@tiki.com.vn` |
| Shopee | `hr@shopee.com.vn` |
| VNPT-IT | `hr@vnptit.com.vn` |
| Zalo (VNG) | `hr@zalo.com.vn` |

### Ứng viên (`ROLE_CANDIDATE` — 20 hồ sơ khớp 20 CV PDF)
| ID | Họ và tên | Email | Chuyên môn | KN | Địa điểm |
| :---: | --- | --- | --- | :---: | --- |
| 01 | Nguyễn Văn An | `nguyenvanan.dev@gmail.com` | Java Backend Developer | 2 năm | Hà Nội |
| 02 | Trần Thị Bích | `tranthibich.fe@gmail.com` | Frontend ReactJS Developer | 1 năm | Hà Nội |
| 03 | Lê Hoàng Long | `lehoanglong.dev@gmail.com` | Fullstack Developer (Node.js & React) | 2 năm | TP.HCM |
| 04 | Phạm Minh Đức | `phamminhduc.de@gmail.com` | Senior Data Engineer (Spark / Airflow) | 3 năm | Hà Nội |
| 05 | Đỗ Thu Thảo | `dothuthao.da@gmail.com` | Data Analyst (Power BI / SQL) | 1 năm | TP.HCM |
| 06 | Vũ Đình Tuấn | `vudinhtuan.devops@gmail.com` | DevOps & Cloud Engineer (K8s / AWS) | 3 năm | Hà Nội |
| 07 | Hoàng Hải Yến | `hoanghaiyen.qa@gmail.com` | Software QA / Manual & API Tester | 1 năm | TP.HCM |
| 08 | Bùi Quốc Trọng | `buiquoctrong.mobile@gmail.com` | Mobile Flutter Developer | 1 năm | Đà Nẵng |
| 09 | Nguyễn Hải Nam | `nguyenhainam.dotnet@gmail.com` | .NET Core Software Engineer | 2 năm | TP.HCM |
| 10 | Phan Thanh Hương | `phanthanhhuong.ba@gmail.com` | IT Business Analyst (Banking & FinTech) | 3 năm | Hà Nội |
| 11 | Ngô Văn Khiêm | `ngovankhiem.py@gmail.com` | Python Developer (Django / FastAPI) | 1 năm | Hà Nội |
| 12 | Đặng Quỳnh Trang | `dangquynhtrang.uiux@gmail.com` | UI/UX Product Designer | 2 năm | TP.HCM |
| 13 | Trịnh Minh Quân | `trinhminhquan.ai@gmail.com` | AI & Machine Learning Engineer | 1 năm | Hà Nội |
| 14 | Lương Quốc Huy | `luongquochuy.php@gmail.com` | PHP / Laravel Web Developer | 1 năm | Đà Nẵng |
| 15 | Tạ Thị Mai Anh | `tathimaianh.fresher@gmail.com` | Fresher Java Developer | 0 năm | Hà Nội |
| 16 | Dương Văn Hùng | `duongvanhung.techlead@gmail.com` | Senior Java Backend / Tech Lead | 5 năm | Hà Nội |
| 17 | Mai Thị Phương Linh | `maithiphuonglinh.intern@gmail.com` | Intern Frontend Developer | 0 năm | Hà Nội |
| 18 | Đinh Quang Khải | `dinhquangkhai.go@gmail.com` | Golang Backend Developer | 3 năm | TP.HCM |
| 19 | Đoàn Thảo My | `doanthaomy.autoqa@gmail.com` | Automation QA Engineer (Java/Selenium) | 2 năm | TP.HCM |
| 20 | Cao Văn Bách | `caovanbach.intern@gmail.com` | Intern Data Analyst | 0 năm | Hà Nội |

## 5. Kịch bản demo nhanh

1. **Ứng viên:** Đăng nhập `nguyenvanan.dev@gmail.com` → xem `/candidate/profile`, `/candidate/cv`, `/candidate/recommendations` (đối chiếu 5 tiêu chí: Kỹ năng 50%, Địa điểm 20%, Ngành nghề/Vị trí 15%, Mức lương 10%, Kinh nghiệm 5%) → thử chatbot `/candidate/ai`.
2. **Nhà tuyển dụng:** Đăng nhập `hr@fptsoftware.com.vn` → xem `/recruiter/jobs`, tạo tin với cấp bậc và kỹ năng → xem `/recruiter/recommendations` và xem trước CV PDF.
3. **Quản trị viên:** Đăng nhập `admin@hirify.vn` → kiểm tra `/admin/companies`, `/admin/skills`, `/admin/jobs` (mở chi tiết kiểm duyệt AI và kiểm tra quy tắc `R01–R06` cùng xác minh doanh nghiệp `R07–R08`).

## 6. Xử lý sự cố thường gặp

- **Sai mật khẩu đăng nhập:** Kiểm tra đúng `Password123!` (chữ `P` viết hoa, có dấu `!`).
- **Lỗi khóa ngoại khi khởi động Backend với dữ liệu cũ:** Chạy `dataset/sql/clean_orphaned_records.sql` rồi khởi động lại backend.
- **Không thấy file CV khi nhấn Xem CV:** Kiểm tra thư mục upload (`hirify-backend/uploads/resumes/` hoặc `/app/uploads/resumes` trong container `hirify-backend`) đã có các tệp PDF tương ứng chưa.
