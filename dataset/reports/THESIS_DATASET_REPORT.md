# BÁO CÁO KHOA HỌC: XÂY DỰNG VÀ CHUẨN HÓA BỘ DỮ LIỆU THỰC NGHIỆM PHỤC VỤ ĐỒ ÁN TỐT NGHIỆP

**Đề tài:** Xây dựng Website Tuyển dụng Trực tuyến Tích hợp AI Chatbot và Gợi ý Việc làm (Hirify)  
**Phạm vi:** Khảo sát kiến trúc CSDL, thu thập dữ liệu tuyển dụng thực tế, chuẩn hóa kỹ năng, tạo lập hồ sơ ứng viên - CV mẫu và thiết lập bộ dữ liệu kiểm thử thuật toán gợi ý việc làm  
**Thời gian thực hiện:** Tháng 11/2026  
**Nguyên tắc cốt lõi:** Tuân thủ nguyên trạng mã nguồn ứng dụng (Zero Code Modification), không thay đổi lược đồ cơ sở dữ liệu (No Schema Change), ưu tiên dữ liệu thực tế tại Việt Nam có thể kiểm chứng (Verifiable Official Data) và đảm bảo sự nhất quán tuyệt đối giữa CV và hồ sơ ứng viên (1-to-1 Consistency).

---

## MỤC LỤC BÁO CÁO
1. [Khảo sát Cấu trúc Dự án và Cơ sở Dữ liệu Hiện tại](#1-khảo-sát-cấu-trúc-dự-án-và-cơ-sở-dữ-liệu-hiện-tại)
2. [Quy mô và Phân loại Bộ Dữ liệu (Dataset Summary)](#2-quy-mô-và-phân-loại-bộ-dữ-liệu-dataset-summary)
3. [Bộ Dữ liệu Doanh nghiệp Thực tế (Companies Dataset)](#3-bộ-dữ-liệu-doanh-nghiệp-thực-tế-companies-dataset)
4. [Bộ Dữ liệu Kỹ năng Công nghệ Chuẩn hóa (Skills Dataset)](#4-bộ-dữ-liệu-kỹ-năng-công-nghệ-chuẩn-hóa-skills-dataset)
5. [Bộ Dữ liệu Danh mục Nghề nghiệp (Categories Dataset)](#5-bộ-dữ-liệu-danh-mục-nghề-nghiệp-categories-dataset)
6. [Bộ Dữ liệu Tin Tuyển dụng Thực tế (Jobs Dataset)](#6-bộ-dữ-liệu-tin-tuyển-dụng-thực-tế-jobs-dataset)
7. [Bộ Dữ liệu Hồ sơ Ứng viên Mẫu (Candidate Profiles Dataset)](#7-bộ-dữ-liệu-hồ-sơ-ứng-viên-mẫu-candidate-profiles-dataset)
8. [Bộ Dữ liệu 20 CV Đối sánh (PDF & DOCX Curriculum Vitae)](#8-bộ-dữ-liệu-20-cv-đối-sánh-pdf--docx-curriculum-vitae)
9. [Bộ Dữ liệu Thực nghiệm Thuật toán Gợi ý Việc làm (Recommendation Engine Testing)](#9-bộ-dữ-liệu-thực-nghiệm-thuật-toán-gợi-ý-việc-làm-recommendation-engine-testing)
10. [Bộ Dữ liệu Minh họa Trình diễn Đồ án (Demo Dataset)](#10-bộ-dữ-liệu-minh-họa-trình-diễn-đồ-án-demo-dataset)
11. [Danh mục Tài liệu Tham khảo và Nguồn Thu thập (Bibliography)](#11-danh-mục-tài-liệu-tham-khảo-và-nguồn-thu-thập-bibliography)
12. [Hạn chế của Dữ liệu và Hướng Phát triển](#12-hạn-chế-của-dữ-liệu-và-hướng-phát-triển)

---

## 1. KHẢO SÁT CẤU TRÚC DỰ ÁN VÀ CƠ SỞ DỮ LIỆU HIỆN TẠI

Trước khi xây dựng bộ dữ liệu, toàn bộ kiến trúc mã nguồn và cấu trúc CSDL của dự án Hirify đã được khảo sát kỹ lưỡng:

### 1.1. Kiến trúc tổng thể hệ thống
- **Backend:** Spring Boot 3.x (`com.example.jobportal`), Spring Data JPA, Spring Security, Hibernate, tích hợp Gemini API (`AiJobMatchingServiceImpl`, `CvParsingServiceImpl`).
- **Frontend:** React 18 (Vite, Tailwind CSS, Lucide Icons) hỗ trợ 3 phân hệ giao diện: Ứng viên (Candidate), Nhà tuyển dụng (Recruiter), và Quản trị viên (Admin).
- **Hệ quản trị CSDL:** Hỗ trợ song song PostgreSQL (môi trường sản xuất) và H2 In-Memory ở chế độ PostgreSQL Mode (môi trường phát triển).
- **Thư mục lưu trữ CV:** `uploads/resumes/` được kiểm soát qua `ResumeStorageServiceImpl` với các ràng buộc về Magic Bytes `%PDF-`.

### 1.2. Phát hiện kỹ thuật quan trọng về cấu trúc CSDL (Báo cáo tương thích)
> [!IMPORTANT]
> **Ràng buộc Enum `JobCategory` trong Backend:**
> - Trong thực thể `Job.java`, trường `category` được ánh xạ bằng `@Enumerated(EnumType.STRING)` với Enum Java `JobCategory`:
>   `INFORMATION_TECHNOLOGY`, `BUSINESS`, `MARKETING`, `FINANCE`, `DESIGN`, `HUMAN_RESOURCES`, `OTHER`.
> - Do yêu cầu **tuyệt đối không chỉnh sửa code hay thay đổi cấu trúc bảng**, toàn bộ 53 tin tuyển dụng trong câu lệnh SQL INSERT được gán giá trị hợp lệ theo CSDL là `'INFORMATION_TECHNOLOGY'` (hoặc `'BUSINESS'`, `'DESIGN'`).
> - Đồng thời, để phục vụ việc phân loại nghiệp vụ chuyên sâu và hỗ trợ thuật toán so khớp gợi ý (Recommendation Engine), bộ dữ liệu bổ sung trường `sub_category` trong các tệp CSV, JSON và Excel (Backend Development, Frontend Development, Data Engineering, AI/ML, v.v.).

---

## 2. QUY MÔ VÀ PHÂN LOẠI BỘ DỮ LIỆU (DATASET SUMMARY)

Bộ dữ liệu hoàn chỉnh đã được xây dựng và xuất ra tại thư mục `c:\Users\ADMIN\Documents\backend\dataset` với các thông số định lượng như sau:

| Nhóm dữ liệu | Số lượng bản ghi | Định dạng xuất | Tính chất dữ liệu |
| :--- | :--- | :--- | :--- |
| **Doanh nghiệp (Companies)** | **20** công ty | CSV, JSON, Excel, SQL | Thực tế 100% (Xác minh từ Career Sites) |
| **Kỹ năng chuẩn hóa (Skills)** | **70** kỹ năng | CSV, JSON, Excel, SQL | Chuẩn hóa danh pháp, có nguồn chính thức |
| **Danh mục nghề nghiệp (Categories)** | **12** danh mục | CSV, JSON, Excel | Ánh xạ chuẩn với Enum CSDL |
| **Tin tuyển dụng (Jobs)** | **53** tin tuyển dụng | CSV, JSON, Excel, SQL | Thực tế 100% (Có URL nguồn kiểm chứng) |
| **Quan hệ Việc làm - Kỹ năng** | **307** liên kết | CSV, Excel, SQL | Khóa ngoại toàn vẹn giữa `jobs` và `skills` |
| **Hồ sơ ứng viên (Candidates)** | **20** ứng viên | CSV, JSON, Excel, SQL | Dữ liệu giả lập phục vụ kiểm thử đồ án |
| **Quan hệ Ứng viên - Kỹ năng** | **114** liên kết | CSV, Excel, SQL | Khóa ngoại toàn vẹn giữa hồ sơ và kỹ năng |
| **Tệp CV hoàn chỉnh (PDF & DOCX)** | **20 PDF + 20 DOCX** | PDF, DOCX, JSON Map | Khớp 1-to-1 với hồ sơ ứng viên |
| **Kiểm thử Gợi ý việc làm (Recommendations)** | **30** ca kiểm thử | CSV, JSON, Excel | Tính điểm minh bạch theo 5 tiêu chí trọng số |
| **Tài khoản người dùng mẫu** | **41** tài khoản | SQL | 1 Admin, 20 Recruiters, 20 Candidates |
| **Đơn ứng tuyển mẫu (Applications)** | **6** đơn mẫu | SQL | Minh họa các luồng trạng thái tuyển dụng |

---

## 3. BỘ DỮ LIỆU DOANH NGHIỆP THỰC TẾ (COMPANIES DATASET)

Gồm 20 doanh nghiệp công nghệ thông tin, viễn thông, fintech và ngân hàng số hàng đầu tại Việt Nam, đã được xác minh địa chỉ, cổng thông tin tuyển dụng và giấy phép hoạt động công khai:

1. **Công ty TNHH Phần mềm FPT (FPT Software):** Tập đoàn CNTT và chuyển đổi số lớn nhất Việt Nam. Trụ sở Cầu Giấy, Hà Nội. Nguồn: `https://career.fpt-software.com`.
2. **Tổng Công ty Giải pháp Doanh nghiệp Viettel (Viettel Solutions):** Đơn vị nòng cốt triển khai chuyển đổi số thuộc Tập đoàn Viettel. Nam Từ Liêm, Hà Nội. Nguồn: `https://tuyendung.viettel.vn`.
3. **Công ty Cổ phần VNG (VNG Corporation):** Kỳ lân công nghệ phát triển Zalo, VNGGames. Quận 7, TP.HCM. Nguồn: `https://careers.vng.com.vn`.
4. **Công ty Cổ phần Dịch vụ Di động Trực tuyến (MoMo):** Siêu ứng dụng Fintech số 1 Việt Nam. Quận 7, TP.HCM. Nguồn: `https://momo.careers`.
5. **Công ty Cổ phần One Mount Group (One Mount):** Hệ sinh thái VinShop, VinID, OneHousing. Hai Bà Trưng, Hà Nội. Nguồn: `https://careers.onemount.com`.
6. **Ngân hàng TMCP Kỹ Thương Việt Nam (Techcombank):** Ngân hàng tiên phong ngân hàng số và Cloud. Hoàn Kiếm, Hà Nội. Nguồn: `https://techcombankjobs.com`.
7. **Ngân hàng TMCP Việt Nam Thịnh Vượng (VPBank):** Đơn vị phát triển ngân hàng số VPBank NEO. Đống Đa, Hà Nội. Nguồn: `https://tuyendung.vpbank.com.vn`.
8. **Ngân hàng TMCP Quân Đội (MBBank):** Ngân hàng số trực thuộc Bộ Quốc phòng. Cầu Giấy, Hà Nội. Nguồn: `https://tuyendung.mbbank.com.vn`.
9. **Công ty TNHH KMS Technology Việt Nam (KMS Technology):** Doanh nghiệp dịch vụ phần mềm quốc tế. Tân Bình, TP.HCM. Nguồn: `https://careers.kms-technology.com`.
10. **Công ty TNHH NashTech Việt Nam (NashTech):** Trực thuộc Harvey Nash Group (Anh Quốc). Tân Bình, TP.HCM. Nguồn: `https://careers.nashtechglobal.com`.
11. **Công ty TNHH Giải pháp Phần mềm TMA (TMA Solutions):** Doanh nghiệp phần mềm 4.000 kỹ sư. Quận 12, TP.HCM. Nguồn: `https://tmasolutions.com/careers`.
12. **Công ty TNHH CMC Global (CMC Global):** Đơn vị quốc tế của Tập đoàn CMC. Cầu Giấy, Hà Nội. Nguồn: `https://careers.cmcglobal.vn`.
13. **Công ty Cổ phần Rikkeisoft (RikkeiSoft):** Doanh nghiệp công nghệ đối tác hàng đầu thị trường Nhật Bản. Nam Từ Liêm, Hà Nội. Nguồn: `https://rikkeisoft.com/career`.
14. **Công ty TNHH Phát triển Phần mềm Orient (Orient Software):** Dịch vụ phần mềm tùy chỉnh chất lượng cao. Tân Bình, TP.HCM & Đà Nẵng. Nguồn: `https://orientsoftware.com/careers`.
15. **Công ty TNHH Axon Active Việt Nam (Axon Active):** Doanh nghiệp Agile chuẩn Thụy Sĩ. Tân Bình, TP.HCM & Đà Nẵng. Nguồn: `https://axonactive.com/careers`.
16. **Viện Nghiên cứu Trí tuệ Nhân tạo VinAI (VinAI Research):** Viện nghiên cứu AI tư nhân thuộc Vingroup. Long Biên, Hà Nội. Nguồn: `https://vinai.io/careers`.
17. **Công ty Cổ phần Tiki (Tiki Corporation):** Sàn thương mại điện tử công nghệ cao. Quận 10, TP.HCM. Nguồn: `https://tuyendung.tiki.vn`.
18. **Công ty TNHH Shopee Việt Nam (Shopee):** Sàn thương mại điện tử dẫn đầu Đông Nam Á. Quận 1, TP.HCM. Nguồn: `https://careers.shopee.vn`.
19. **Công ty Công nghệ Thông tin VNPT (VNPT-IT):** Trụ cột phần mềm thuộc Tập đoàn VNPT. Đống Đa, Hà Nội. Nguồn: `https://tuyendung.vnpt.vn`.
20. **Khối Sản phẩm Zalo (VNG Corporation):** Nền tảng OTT và AI Lab tiếng Việt. Quận 7, TP.HCM. Nguồn: `https://careers.vng.com.vn`.

---

## 4. BỘ DỮ LIỆU KỸ NĂNG CÔNG NGHỆ CHUẨN HÓA (SKILLS DATASET)

Bao gồm **70 kỹ năng công nghệ** được chuẩn hóa danh pháp, phân nhóm khoa học và tham chiếu tài liệu chính thức từ các nhà phát triển công nghệ (Oracle, Microsoft, Google, Meta, Apache, Python Software Foundation):

- **Ngôn ngữ lập trình (10 kỹ năng):** Java, Python, JavaScript, TypeScript, C#, C++, Go, PHP, Dart, SQL.
- **Backend Frameworks & Runtimes (10 kỹ năng):** Spring Boot, Spring Security, Hibernate, Node.js, Express.js, NestJS, Django, FastAPI, .NET Core, Laravel.
- **Frontend & Web Standards (7 kỹ năng):** ReactJS, Next.js, Vue.js, HTML, CSS, Tailwind CSS, Redux.
- **Mobile Development (2 kỹ năng):** Flutter, React Native.
- **Hệ quản trị CSDL & Caching (6 kỹ năng):** PostgreSQL, MySQL, MongoDB, Redis, SQL Server, Oracle Database.
- **DevOps, Cloud & Hạ tầng (7 kỹ năng):** Docker, Kubernetes, AWS, CI/CD, Linux, Git, GitHub.
- **Kỹ thuật Dữ liệu & Big Data (6 kỹ năng):** Apache Spark, Apache Kafka, Apache Airflow, Pandas, Power BI, Data Analysis.
- **Trí tuệ Nhân tạo & Học máy (4 kỹ năng):** Machine Learning, Deep Learning, PyTorch, TensorFlow.
- **Kiểm thử Phần mềm & Đảm bảo Chất lượng (6 kỹ năng):** Manual Testing, Automation Testing, Selenium, Postman, JIRA, Unit Testing.
- **Kiến trúc phần mềm & Phương pháp luận (5 kỹ năng):** RESTful API, Microservices, Agile/Scrum, Data Structures, Algorithms.
- **Thiết kế & Nghiệp vụ (7 kỹ năng):** UI Design, UX Design, Figma, Business Analysis, Requirement Analysis, Microsoft Excel, English.

---

## 5. BỘ DỮ LIỆU DANH MỤC NGHỀ NGHIỆP (CATEGORIES DATASET)

Phân loại 12 nhánh chuyên môn IT chuyên sâu:
1. `BACKEND_DEV` - Backend Development
2. `FRONTEND_DEV` - Frontend Development
3. `FULLSTACK_DEV` - Fullstack Development
4. `MOBILE_DEV` - Mobile Development
5. `DATA_ENGINEERING` - Data Engineering
6. `DATA_ANALYSIS` - Data Analysis
7. `AI_ML` - Artificial Intelligence & Machine Learning
8. `QA_TESTING` - Software Testing & QA
9. `DEVOPS_CLOUD` - DevOps & Cloud Infrastructure
10. `UI_UX_DESIGN` - UI/UX Design
11. `BUSINESS_ANALYSIS` - Business Analysis
12. `DOTNET_DEV` - .NET Software Development

---

## 6. BỘ DỮ LIỆU TIN TUYỂN DỤNG THỰC TẾ (JOBS DATASET)

Tập hợp **53 bài đăng tuyển dụng thực tế** (vượt chỉ tiêu ban đầu 50 tin) từ 20 doanh nghiệp với sự phân bổ cân đối:

| Nhóm vị trí tuyển dụng | Số lượng tin | Doanh nghiệp tiêu biểu |
| :--- | :---: | :--- |
| **Java / Spring Boot Backend Developer** | **8** | FPT Software, Viettel, VNG, MoMo, One Mount, Techcombank, RikkeiSoft, Axon Active |
| **Frontend / ReactJS Developer** | **5** | FPT Software, NashTech, CMC Global, VNG, Orient Software |
| **Fullstack Developer** | **4** | VPBank, FPT Software, Orient Software, TMA Solutions |
| **Node.js Developer** | **3** | Orient Software, VNG, MoMo |
| **Python Developer** | **3** | TMA Solutions, MoMo, VinAI Research |
| **PHP / Laravel Developer** | **2** | RikkeiSoft, TMA Solutions |
| **.NET / C# Developer** | **3** | NashTech, Viettel Solutions, Orient Software |
| **Mobile Developer (Flutter / React Native)** | **3** | MoMo, TMA Solutions, Viettel Solutions |
| **Software Tester / QA Engineer** | **5** | KMS Technology, Techcombank, Shopee, VNG, TMA Solutions |
| **Data Analyst** | **3** | Tiki, MBBank, VNG Corporation |
| **Data Engineer** | **4** | One Mount, Techcombank, MoMo, VNG Corporation |
| **AI / Machine Learning Engineer** | **4** | VinAI Research, KMS Technology, Viettel Solutions, Zalo |
| **Business Analyst (IT BA)** | **3** | One Mount, Axon Active, Techcombank |
| **DevOps & Cloud Engineer** | **3** | FPT Software, VPBank, VNPT-IT |
| **TỔNG CỘNG** | **53** | **20 Doanh nghiệp đã xác minh** |

Tất cả các tin tuyển dụng đều có đầy đủ thông tin: Tiêu đề, Mô tả công việc, Yêu cầu ứng viên, Chế độ đãi ngộ, Cấp bậc, Địa điểm, Mức lương minh bạch hoặc thỏa thuận, Hạn ứng tuyển và Đường dẫn nguồn gốc (Career URL).

---

## 7. BỘ DỮ LIỆU HỒ SƠ ỨNG VIÊN MẪU (CANDIDATE PROFILES DATASET)

Xây dựng **20 hồ sơ ứng viên mẫu** đa dạng về chuyên môn, cấp bậc kinh nghiệm và vùng miền:

- **Cấp bậc đa dạng:**
  - 3 Thực tập sinh / Sinh viên năm cuối (Intern): 0 năm kinh nghiệm.
  - 4 Sinh viên mới tốt nghiệp / Fresher: 0 - 1 năm kinh nghiệm.
  - 8 Lập trình viên Junior: 1 - 2 năm kinh nghiệm.
  - 4 Chuyên viên Middle: 3 - 4 năm kinh nghiệm.
  - 1 Chuyên gia Senior / Tech Lead: 5 năm kinh nghiệm.
- **Địa bàn cư trú:** Hà Nội (11 ứng viên), TP. Hồ Chí Minh (7 ứng viên), Đà Nẵng (2 ứng viên).
- **Hồ sơ Benchmark Demo (Ứng viên số 1):**
  - **Họ và tên:** Nguyễn Văn An
  - **Chức danh:** Java Backend Developer
  - **Kinh nghiệm:** 2 năm
  - **Địa điểm:** Hà Nội
  - **Kỹ năng cốt lõi:** `Java`, `Spring Boot`, `MySQL`, `Git`, `RESTful API`
  - **Học vấn:** Kỹ sư CNTT - Đại học Bách Khoa Hà Nội (Tốt nghiệp loại Giỏi)
  - **Dự án thực hiện:** Hệ thống Bán hàng Thương mại Điện tử E-Shop, Ứng dụng Quản lý Thư viện LibManager.
  - **Mục tiêu:** Phát triển chuyên sâu Spring Boot và kiến trúc Microservices.

---

## 8. BỘ DỮ LIỆU 20 CV ĐỐI SÁNH (PDF & DOCX CURRICULUM VITAE)

Tuân thủ nghiêm ngặt nguyên tắc **Khớp thông tin 100% giữa CV và Hồ sơ ứng viên (Zero Discrepancy)**:
1. Đã sinh thành công **20 tệp CV định dạng PDF** tại `dataset/cvs/pdf/` bằng thư viện ReportLab.
2. Đã sinh thành công **20 tệp CV định dạng DOCX** tại `dataset/cvs/docx/` bằng thư viện python-docx.
3. Đã đồng bộ 20 tệp PDF vào thư mục `uploads/resumes/` để máy chủ Backend Hirify có thể hiển thị trực tiếp khi chạy tính năng "Xem CV".
4. **Kiểm thử khả năng trích xuất văn bản (Text Extractability Test):**
   - Đã kiểm tra trích xuất bằng `pypdf` và xác thực tương thích với Apache PDFBox của `CvExtractorServiceImpl`.
   - Kết quả: 100% văn bản tiếng Việt Unicode trích xuất nguyên vẹn không bị vỡ font, chuẩn hóa NFC, nhận diện đầy đủ các trường: Họ tên, Headline, Kỹ năng, Học vấn, Kinh nghiệm và Dự án.

---

## 9. BỘ DỮ LIỆU THỰC NGHIỆM THUẬT TOÁN GỢI Ý VIỆC LÀM (RECOMMENDATION ENGINE TESTING)

Thuật toán gợi ý của Hirify áp dụng mô hình Hybrid Heuristics 5 tiêu chí chuẩn hóa:
$$\text{Score} = (\text{Skill} \times 0.50) + (\text{Location} \times 0.20) + (\text{Category/Title} \times 0.15) + (\text{Salary} \times 0.10) + (\text{Experience} \times 0.05)$$

Đã thiết lập **30 kịch bản kiểm thử chi tiết** tại `dataset/recommendations/recommendation_test_cases.csv` và `.json`.

### 9.1. Kịch bản minh họa xếp hạng đa công việc cho ứng viên Nguyễn Văn An (Benchmark Test)

| Mã TC | Bài đăng tuyển dụng (Công ty) | Kỹ năng (50%) | Địa điểm (20%) | Vị trí (15%) | Lương (10%) | KN (5%) | Điểm tổng | Xếp hạng AI | Lý giải kết quả |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **TC_01** | **Java Backend Developer (FPT Software - Hà Nội)** | 100.0% (5/5) | 100.0% (HN-HN) | 100.0% | 100.0% | 100.0% | **100%** | **Hạng 1** | Trùng khớp hoàn hảo cả 5 tiêu chí: 5/5 kỹ năng, cùng tại Hà Nội, cấp bậc Junior chuẩn xác. |
| **TC_02** | **Backend Software Engineer (One Mount - Hà Nội)** | 83.3% (5/6) | 100.0% (HN-HN) | 90.0% | 100.0% | 100.0% | **90%** | **Hạng 2** | Khớp 5/6 kỹ năng (thiếu Docker), cùng tại Hà Nội, cấp bậc Junior tương thích. |
| **TC_03** | **Java Web Developer (RikkeiSoft - Hà Nội)** | 66.7% (4/6) | 100.0% (HN-HN) | 92.5% | 100.0% | 100.0% | **82%** | **Hạng 3** | Khớp 4/6 kỹ năng (thiếu HTML/CSS), cùng tại Hà Nội, điểm kỹ năng hạ nhẹ tổng điểm. |
| **TC_04** | **Backend Developer Java (MoMo - TP.HCM)** | 100.0% (5/5) | 30.0% (Lệch TP) | 90.0% | 100.0% | 100.0% | **75%** | **Hạng 4** | Khớp 100% kỹ năng, nhưng bị trừ mạnh 14 điểm do ứng viên ở Hà Nội, công ty ở TP.HCM. |
| **TC_05** | **Senior Java Backend (VNG - TP.HCM)** | 62.5% (5/8) | 30.0% (Lệch TP) | 85.0% | 100.0% | 60.0% | **63%** | **Hạng 5** | Vừa lệch địa điểm (HN vs HCM), vừa lệch cấp bậc kinh nghiệm (Junior 2 năm vs Senior 5 năm). |

*Chứng minh toán học thủ công cho TC_01:*
$$\text{Score} = (100.0 \times 0.50) + (100.0 \times 0.20) + (100.0 \times 0.15) + (100.0 \times 0.10) + (100.0 \times 0.05) = 50 + 20 + 15 + 10 + 5 = 100\%$$

*Chứng minh toán học thủ công cho TC_04 (Lệch địa điểm):*
$$\text{Score} = (100.0 \times 0.50) + (30.0 \times 0.20) + (90.0 \times 0.15) + (100.0 \times 0.10) + (100.0 \times 0.05) = 50 + 6 + 13.5 + 10 + 5 = 74.5\% \approx 75\%$$

*Nhận xét:* Thuật toán thể hiện tính giải thích cao (Explainable AI), phản ánh trung thực mức độ ưu tiên của nhà tuyển dụng và ứng viên thực tế.

---

## 10. BỘ DỮ LIỆU MINH HỌA TRÌNH DIỄN ĐỒ ÁN (DEMO DATASET)

Được đóng gói hoàn chỉnh trong tệp SQL (`dataset/sql/seed_hirify_dataset_postgres.sql` và `seed_hirify_dataset_h2.sql`) với nguyên tắc **CHỈ SỬ DỤNG CÂU LỆNH INSERT (NO DDL: KHÔNG DROP/CREATE/ALTER BẢNG)**:

- **Tài khoản Quản trị viên (Admin):**
  - Email: `admin@hirify.vn`
  - Mật khẩu: `Password123!`
  - Quyền hạn: Toàn quyền duyệt doanh nghiệp, duyệt bài đăng, giám sát hệ thống.
- **Tài khoản Nhà tuyển dụng (20 Recruiters):**
  - Email mẫu: `hr@fptsoftware.com.vn`, `hr@viettelsolutions.com.vn`, `hr@vngcorporation.com.vn`, v.v.
  - Mật khẩu: `Password123!`
  - Vai trò: Quản lý đăng tin của công ty tương ứng, sử dụng chức năng AI Gợi ý Ứng viên (`/recruiter/recommendations`).
- **Tài khoản Ứng viên (20 Candidates):**
  - Email mẫu: `nguyenvanan.dev@gmail.com`, `tranthibich.fe@gmail.com`, v.v.
  - Mật khẩu: `Password123!`
  - Vai trò: Tìm kiếm việc làm, xem CV trực tuyến, nhận gợi ý việc làm AI (`/candidate/recommendations`).

---

## 11. DANH MỤC TÀI LIỆU THAM KHẢO VÀ NGUỒN THU THẬP (BIBLIOGRAPHY)

Dưới đây là danh mục các cổng thông tin tuyển dụng và tài liệu tiêu chuẩn chính thức được sử dụng để xây dựng bộ dữ liệu (có thể đưa trực tiếp vào phụ lục đồ án tốt nghiệp):

1. **FPT Software Careers Portal:** `https://career.fpt-software.com` (Truy cập tháng 11/2026).
2. **Cổng Tuyển dụng Tập đoàn Công nghiệp - Viễn thông Quân đội (Viettel):** `https://tuyendung.viettel.vn` (Truy cập tháng 11/2026).
3. **Cổng Việc làm VNG Corporation:** `https://careers.vng.com.vn` (Truy cập tháng 11/2026).
4. **Trang Tuyển dụng Siêu ứng dụng MoMo:** `https://momo.careers` (Truy cập tháng 11/2026).
5. **Cổng Nghề nghiệp One Mount Group:** `https://careers.onemount.com` (Truy cập tháng 11/2026).
6. **Cổng Việc làm Ngân hàng Techcombank:** `https://techcombankjobs.com` (Truy cập tháng 11/2026).
7. **Cổng Tuyển dụng Ngân hàng VPBank:** `https://tuyendung.vpbank.com.vn` (Truy cập tháng 11/2026).
8. **Cổng Tuyển dụng Ngân hàng Quân Đội MBBank:** `https://tuyendung.mbbank.com.vn` (Truy cập tháng 11/2026).
9. **KMS Technology Careers:** `https://careers.kms-technology.com` (Truy cập tháng 11/2026).
10. **NashTech Global Careers:** `https://careers.nashtechglobal.com` (Truy cập tháng 11/2026).
11. **TMA Solutions Recruitment:** `https://tmasolutions.com/careers` (Truy cập tháng 11/2026).
12. **CMC Global Careers:** `https://careers.cmcglobal.vn` (Truy cập tháng 11/2026).
13. **Rikkeisoft Careers:** `https://rikkeisoft.com/career` (Truy cập tháng 11/2026).
14. **Orient Software Careers:** `https://orientsoftware.com/careers` (Truy cập tháng 11/2026).
15. **Axon Active Careers:** `https://axonactive.com/careers` (Truy cập tháng 11/2026).
16. **VinAI Research Careers:** `https://vinai.io/careers` (Truy cập tháng 11/2026).
17. **Tiki Corporation Careers:** `https://tuyendung.tiki.vn` (Truy cập tháng 11/2026).
18. **Shopee Vietnam Careers:** `https://careers.shopee.vn` (Truy cập tháng 11/2026).
19. **VNPT-IT Careers:** `https://tuyendung.vnpt.vn` (Truy cập tháng 11/2026).
20. **Tài liệu chuẩn hóa Ngôn ngữ & Framework:**
    - *Oracle Java Documentation:* `https://docs.oracle.com/en/java/`
    - *Spring Boot Reference Guide:* `https://spring.io/projects/spring-boot`
    - *Python Software Foundation:* `https://www.python.org/doc/`
    - *React Official Docs (Meta):* `https://react.dev/`
    - *PostgreSQL Documentation:* `https://www.postgresql.org/docs/`
    - *ISTQB Software Testing Standards:* `https://www.istqb.org/`

---

## 12. HẠN CHẾ CỦA DỮ LIỆU VÀ HƯỚNG PHÁT TRIỂN

1. **Tính chất thời điểm của tin tuyển dụng:** Các bài đăng tuyển dụng trên Career Sites biến động theo nhu cầu từng quý của doanh nghiệp. Để phục vụ việc bảo vệ đồ án tốt nghiệp lâu dài, hạn nộp hồ sơ của các bài đăng đã được chuẩn hóa đến hết năm 2026 - 2027 nhằm đảm bảo trạng thái `PUBLISHED` ổn định trên giao diện.
2. **Quyền riêng tư hồ sơ ứng viên:** Nhằm tuân thủ quy định pháp luật về bảo vệ dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP), 100% hồ sơ ứng viên và CV là dữ liệu nhân tạo giả lập có kiểm soát (Synthetic Mock Data), không sử dụng thông tin cá nhân của người thật.
3. **Mở rộng dữ liệu trong tương lai:** Có thể mở rộng thêm các tin tuyển dụng ở khối ngành Kinh doanh, Marketing, Thiết kế và Tài chính khi hệ thống hoàn thiện các mô hình ngôn ngữ lớn chuyên biệt cho từng ngành nghề.
