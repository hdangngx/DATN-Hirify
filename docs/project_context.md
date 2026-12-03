# PHẦN 1: PLAN
# Kế hoạch đồ án / Thesis plan

Trạng thái / Status: nháp / draft

> [!NOTE]
> Tài liệu này đối chiếu **hiện trạng thực tế** của mã nguồn (`hirify-backend`, `hirify-frontend`, `hirify-ml`), dữ liệu (`dataset/`) và báo cáo kiểm thử (`docs/verification/`, `HIRIFY_TEST_REPORT_FINAL/`) trên nhánh `main` (commit `ae5a057`) với **tài liệu thiết kế & phân công ban đầu** (`docs/Ke_hoach_phan_chia_cong_viec_do_an_tuyen_dung_AI_nhom_2_nguoi.pdf`, phiên bản 1.0).
> Mọi sai lệch giữa PDF, tài liệu phụ và code được ghi nhận song song để nhóm 2 thành viên (`hdangngx` và `theshine2004`) cùng GVHD chốt trước khi viết luận văn. Mục tiêu dưới đây được hệ thống hóa sau khi đã triển khai (`objectives written after the work`).

## 1. Chuỗi luận điểm / Claim chain

Trạng thái / State: `have`, `partial`, `missing`. Ghi `post hoc` cho ngưỡng đặt sau khi đo.

| Mục tiêu / Objective | Yêu cầu / Requirement | Artifact | Đánh giá, bằng chứng / Evaluation, evidence | Mục / Section | Trạng thái / State |
|---|---|---|---|---|---|
| **O1.** Nền tảng tuyển dụng đa vai trò (Public, Candidate, Recruiter, Admin) — Mức 1 & phần lớn Mức 3 trong PDF | **R1.** Đăng ký/đăng nhập OTP (Redis 7) & JWT kiểm tra trạng thái khóa (`isActive`); RBAC 3 vai trò; CRUD doanh nghiệp, thành viên HR (`company_recruiters`), tin tuyển dụng (`PENDING_APPROVAL`/`PUBLISHED`/`REJECTED`/`CLOSED`), upload CV PDF (`<= 5 MB`, magic bytes `%PDF-`), ứng tuyển (chặn trùng), lịch phỏng vấn, thông báo, lưu tin. Ngưỡng hiệu năng/tải: `[MISSING – cần xác nhận cơ sở và ngưỡng mục tiêu]` | `A1`, `A2`, `A3` | **Đã triển khai & kiểm thử:** Backend unit/MockMvc, `hirify-frontend/e2e/functional.spec.js` (11 E2E), `docs/verification/P27E_REPORT.md`, `docs/verification/FULL_USER_JOURNEY_REGRESSION_REPORT.md`, `HIRIFY_TEST_REPORT_FINAL/05_Test_Evidence_Index.md` (`TC01`–`TC10` đạt theo checklist QA). **Chưa hoàn tất / chưa kiểm chứng:** `DEF-01` (`LazyInitializationException` khi `@Async` parse CV), `DEF-02` (`NoResourceFoundException` trả 500 — xác nhận vẫn chưa có handler trong `GlobalExceptionHandler`), `BLK-02` (SMTP mới test qua sink nội bộ, chưa gửi email thật). **Lệch PDF:** PDF mô tả bảng `Categories` (Admin CRUD), `RecruiterProfiles`, `Educations`, `Experiences`, `ResumeSkills`; code thực tế dùng enum `JobCategory` (chỉ đọc qua `AdminCategoryController`), `company_recruiters`, trường phẳng trên `candidate_profiles` và `candidate_skills`. | Chương 3, 4, 5 | `partial` |
| **O2.** Bộ dữ liệu thực nghiệm & trình diễn chuẩn hóa | **R2.** 20 doanh nghiệp CNTT Việt Nam (có Career URL), 70 kỹ năng, 12 sub-category ánh xạ `JobCategory`, 53 tin tuyển dụng, 20 hồ sơ ứng viên giả lập, 20 CV PDF + 20 CV DOCX khớp 1-1, 30 ca kiểm thử gợi ý, SQL seeds. `[MISSING – cần xác nhận cơ sở chọn quy mô 20 DN / 53 tin / 20 CV / 30 ca]` | `A4` | **Đã có:** `dataset/reports/THESIS_DATASET_REPORT.md`, `dataset/reports/DATASET_DOCUMENTATION.md`, SQL seeds (`dataset/sql/`), test trích xuất PDF `pypdf`/PDFBox. **Chưa nhất quán / chưa kiểm chứng:** Bảng minh họa trong `THESIS_DATASET_REPORT.md` (`TC_01=100%`, `TC_02=90%`) **không khớp** với `dataset/recommendations/recommendation_test_cases.json` (`TC_01=98`, `TC_02=79`); chưa có kết quả chạy 30 ca này trực tiếp qua endpoint `AiJobMatchingServiceImpl`; 20 file CV DOCX trong dataset không upload được qua API hiện chỉ nhận PDF. | Chương 3, 4, 5 | `partial` |
| **O3.** Chatbot AI tư vấn đa vai trò & trích xuất/phân tích CV PDF — Mức 2 & Mức 3 trong PDF | **R3.** Chatbot qua backend (`GeminiChatService`), streaming SSE & JSON, sliding window 8 tin nhắn, chặn XML tag injection, rate limit Redis/in-memory, fallback OpenAI trong code; trích xuất PDF (Tika/PDFBox) + phân tích CV bằng Gemini (`CvParsingServiceImpl`). `[MISSING – cần xác nhận tiêu chí đánh giá chất lượng câu trả lời và độ chính xác parse CV]` | `A1`, `A2` | **Đã triển khai & kiểm thử cơ bản:** `GeminiChatServiceTest`, `ChatPersistenceServiceImplTest`, `ChatRateLimiterServiceImplTest`, `CvExtractorServiceImplTest`, `CvParsingServiceImplTest`, `hirify-frontend/e2e/live-ai.spec.js` (`LIVE-CHAT`, `LIVE-STREAM`, `LIVE-CV` trên `gemini-3.5-flash-lite` tại `P27E_REPORT.md`). **Chưa kiểm chứng / lệch PDF:** (1) Nhánh fallback OpenAI (`gpt-3.5-turbo`) mới có trong code, `BLOCKED` khi test live do thiếu key; (2) `BLK-03` (`TC-CHAT-12` lỗi kép SSE) chưa có test; (3) `buildCandidateSystemPrompt` chỉ gửi hồ sơ ứng viên (`fullName`, `headline`, `desiredPosition`, `experienceYears`, `location`, `skills`), **không** nạp danh sách việc làm hay nội dung CV trích xuất như PDF mục 4.6 & kịch bản demo bước 3 kỳ vọng; (4) Chưa đánh giá định lượng độ chính xác parse trên 20 CV PDF của `dataset/`; (5) `semantic search` và `RAG` (Mức 3 PDF) **chưa triển khai**. | Chương 2, 3, 4, 5 | `partial` |
| **O4.** Mô-đun gợi ý việc làm & ứng viên (`AiJobMatchingServiceImpl`) — Mức 2 trong PDF | **R4.** Tầng 1 Hybrid Heuristic 5 tiêu chí (50% Kỹ năng, 20% Địa điểm, 15% Vị trí/Ngữ cảnh, 10% Lương, 5% Kinh nghiệm), cache TTL 3h (5.000 mục); Tầng 2 (`AI_MATCHING_STRATEGY=BOTH` mặc định) gọi song song Gemini cho trang hiện tại (timeout 2.500 ms) rồi lấy trung bình cộng từng thành phần. `[MISSING – cần xác nhận cơ sở chọn trọng số 50/20/15/10/5 và chỉ số đánh giá xếp hạng]` | `A1`, `A4` | **Đã triển khai & test đơn vị:** `AiJobMatchingServiceImplTest`, `JobRecommendationControllerTest`, `LIVE-MATCH` trong `P27E_REPORT.md` (1 cặp mẫu: baseline 60 vs Gemini 69). **Sai khác so với PDF 4.7:** (1) `JobRecommendationResponse` trả 5 điểm thành phần + `reasons`, **không** trả hai danh sách tách biệt `matchedSkills` và `missingSkills` như PDF yêu cầu; (2) Tiêu chí 15% trong code đối chiếu `desiredPosition`/`headline` với `job.title` kết hợp overlap `summary`–`description`, không dùng `job.category`; (3) Tiêu chí Lương 10% chỉ chấm độ minh bạch lương của Job (`100/95/85`), **không** so với lương kỳ vọng của ứng viên; (4) Gợi ý ứng viên cho Recruiter chỉ chấm trên người **đã nộp đơn**, không quét toàn bộ kho ứng viên; (5) Chưa chạy 30 test case `dataset/recommendations/` qua API backend thật và thiếu test timeout `BLK-03` (`TC-REC-AI-08`). | Chương 2, 3, 4, 5 | `partial` |
| **O5.** Kiểm duyệt nội dung tin tuyển dụng đa tầng (Heuristic + ML + Outbox) — **Mở rộng ngoài PDF** | **R5.** Tầng 1 `SecurityTransformerScannerService` (XSS/SQLi/prompt injection/heuristic tuyển dụng); Tầng 2 tùy chọn gồm gateway cũ `JobModerationGatewayImpl` (`/v1/moderation/jobs`) và kiến trúc mới `HybridModerationQueue` (`SKIP LOCKED`, lease, retry, chống stale SHA-256 + `policy_version`) + `HybridModerationClient` (hợp đồng v3 XLM-R + sliding window 256 token + `R01–R06`) + Drawer Admin (`manualReviewRequired=true`, `automatedActionAllowed=false`). `[MISSING – cần xác nhận có đưa vào phạm vi đồ án chính thức và ngưỡng mục tiêu ML]` | `A1`, `A2`, `A3`, `A5` | **Đã triển khai & kiểm thử tích hợp:** `ML_HYBRID_INTEGRATION_REPORT.md` (11 ca live), `ML_HYBRID_AUTOMATION_REPORT.md` (232 test), `ML_HYBRID_ADMIN_UI_REPORT.md` (237 backend + 18 frontend + 15 E2E). **Khoảng trống nghiêm trọng:** (1) Toàn bộ mảng này **không có trong PDF kế hoạch gốc**; (2) Mã nguồn dịch vụ ML v3 (`hirify_step9_3` chạy tại `:8001` khi test) và model weights **không nằm trong repo này**; (3) `hirify-ml/` trong repo là bản bootstrap PhoBERT v1 (`/v1/moderation/jobs`, `MAX_TOKENS=512`, `smart_slice_text`) không có checkpoint huấn luyện, không có dataset gắn nhãn `SAFE`/`SUSPICIOUS`/`SCAM`, và `requirements.txt` bị lỗi `httpx` ở Python global (`DEF-03`); (4) `HybridModerationClient` ghi rõ `SCOPE = "EXPLORATORY_EN_TRAINED_VI_UNVALIDATED"` — chưa có kiểm định mô hình trên tiếng Việt; (5) `BLK-01` (`TC-ADM-12`) chưa chạy live trong đợt QA cuối. | Chương 1, 2, 3, 4, 5, Kết luận | `partial` (Backend/UI/Queue: `have`; ML v3 source & kiểm định tiếng Việt: `missing`) |
| **O6.** Xác minh nhất quán doanh nghiệp (`R07`) & nguy cơ mạo danh (`R08`) — **Mở rộng ngoài PDF** | **R6.** R07 kiểm tra quan hệ `CompanyRecruiter`, `User.isActive`, đối chiếu tên miền website với email HR (không gắn cờ webmail cá nhân); R08 kiểm tra lookalike/IDN homoglyph/Levenshtein khi có `CompanyReferenceSource` tin cậy. | `A1`, `A2` | **Đã triển khai & kiểm thử:** `CompanyVerificationServiceTest` (9/9), `AdminCompanyVerificationControllerTest` (2/2), `docs/verification/ML_HYBRID_COMPANY_VERIFICATION_REPORT.md` (248 backend + 20 frontend + Playwright). **Giới hạn / chưa xác nhận:** Không có trong PDF gốc; CSDL chưa có MST/nguồn xác thực doanh nghiệp thật nên mặc định `referenceSource=NONE` và R08 trả `NOT_EVALUATED` (chỉ mới test live R08 với `LIVE_TEST_REGISTRY` giả lập). | Chương 3, 4, 5 | `partial` |

## 2. Artifact

| Mã / ID | Loại / Type | Vị trí, phiên bản / Location, version |
|---|---|---|
| `A1` | Backend (Spring Boot 3.5.6, Java 17, 29 controllers, 27 entities/enums) | `hirify-backend/` — nhánh `main`, commit `ae5a057` |
| `A2` | Frontend (React 19, Vite 8, React Router, Tailwind CSS 4) | `hirify-frontend/` — nhánh `main`, commit `ae5a057` (lưu ý thư mục `frontend/` ở gốc chỉ còn `package-lock.json` 93 bytes) |
| `A3` | Lược đồ & Migration CSDL (PostgreSQL 16, Redis 7, H2 dev) | `hirify-backend/src/main/resources/schema.sql`, `hirify-backend/db/migrations/` (8 file), `docker-compose.yml` |
| `A4` | Bộ dữ liệu thực nghiệm & báo cáo dữ liệu | `dataset/` (20 DN, 70 kỹ năng, 12 danh mục, 53 tin, 20 ứng viên, 20 PDF + 20 DOCX CV, 30 ca gợi ý) |
| `A5` | Dịch vụ ML kiểm duyệt | Trong repo: `hirify-ml/` (bootstrap PhoBERT v1 `/v1/moderation/jobs`, chưa có checkpoint/dataset nhãn). Dịch vụ ML v3 XLM-R (`/v3/analyze`, `:8001`) được `HybridModerationClient` gọi trong báo cáo 9.4B–9.7.1 **nằm ngoài repo**. |
| `A6` | Báo cáo xác minh, QA & E2E scripts | `docs/verification/`, `HIRIFY_TEST_REPORT_FINAL/`, `scripts/e2e/`, `docs/Ke_hoach_phan_chia_cong_viec_do_an_tuyen_dung_AI_nhom_2_nguoi.pdf` |

## 3. Còn thiếu / Gaps

| Cần gì / What is needed | Lấy từ đâu / Where from | Thuộc mục / For section |
|---|---|---|
| **G1 (Rủi ro cao nhất — Phạm vi ML & đồng bộ với PDF).** Chốt với GVHD xem kiểm duyệt ML Hybrid (`O5`) + xác minh doanh nghiệp (`O6`) có đưa vào phạm vi chính thức của đồ án hay chỉ là phần mở rộng thử nghiệm; đồng thời quyết định cách xử lý việc dịch vụ ML v3 (`hirify_step9_3`) nằm ngoài repo và `hirify-ml/` chưa có checkpoint/dataset tiếng Việt có nhãn. | Sinh viên + GVHD quyết định; nếu báo cáo hiệu năng ML tiếng Việt thì phải bổ sung dataset gắn nhãn, mã nguồn v3 (hoặc thống nhất về PhoBERT v1), kết quả train/eval và chạy `BLK-01`. | Mở đầu, Chương 1, 3, 4, 5, Kết luận |
| **G2 (Đối chiếu & sửa sai lệch dữ liệu gợi ý).** Giải trình/chỉnh lý sai lệch giữa `THESIS_DATASET_REPORT.md` (`TC_01=100%`, `TC_02=90%`) và `recommendation_test_cases.json` (`TC_01=98`, `TC_02=79`); chạy cả 30 ca qua API `AiJobMatchingServiceImpl` thật (tách rõ chế độ heuristic vs `BOTH`) và đánh giá độ chính xác parse trên 20 CV PDF thật. | Thực nghiệm chạy trực tiếp trên backend + đối chiếu `dataset/recommendations/` và `dataset/cvs/pdf/`. | Chương 5 |
| **G3 (Đối chiếu lệch thiết kế Chatbot & Matching so với PDF).** Làm rõ trong tài liệu/quyết định: (a) `GeminiChatService` hiện chưa truy vấn `jobs` hay `resumes.extractedText` vào prompt ứng viên (ảnh hưởng trực tiếp Bước 3 của kịch bản demo PDF); (b) `AiJobMatchingServiceImpl` không trả field `missingSkills`, tiêu chí Lương không so với lương kỳ vọng ứng viên, tiêu chí Ngành nghề dùng `title` + `summary` thay vì `JobCategory`. | Sinh viên quyết định giữ hành vi code hiện tại (cập nhật mô tả/kịch bản demo cho khớp) hay lập kế hoạch chỉnh ở pha code riêng. | Chương 3, 4, Kịch bản demo |
| **G4 (Sửa hoặc chốt giới hạn cho defect/blocker QA còn mở).** `DEF-01` (`LazyInitializationException` `@Async` CV parse), `DEF-02` (`NoResourceFoundException` -> HTTP 500), `DEF-03` (`hirify-ml/requirements.txt` `httpx`), `BLK-02` (SMTP ngoài/MailHog), `BLK-03` (`TC-CHAT-12`, `TC-REC-AI-08`), và rà soát thực tế các giới hạn trong `README.md` mục 11 (lưu ý `JobServiceImpl.publishJob` đã chuyển về `PENDING_APPROVAL` chứ không set thẳng `PUBLISHED`, nhưng `README.md` vẫn cảnh báo cũ). | Kiểm chứng/xử lý trước khi đóng bảng kết quả Chương 5. | Chương 4, 5, Kết luận |
| **G5 (Đồng bộ tài liệu & chốt một bộ số liệu kiểm thử duy nhất).** `README.md` (ngày 26/11), `hirify-ml/README.md` ("Java backend is not yet calling this service"), `THESIS_DATASET_REPORT.md` và các báo cáo test đang dùng mốc commit và số liệu khác nhau (`170` P27E, `232` 9.5, `237` 9.6, `248` 9.7, `249` 9.7.1, `271` Surefire / `114` QA test cases với log trỏ ra thư mục scratch cục bộ nằm ngoài repository). Cần chạy lại bộ test chốt trên một commit cuối và lưu log trong repo nếu dùng làm bằng chứng bảo vệ. | Chạy lại bộ kiểm thử chuẩn trên commit chốt cuối (ngoài phạm vi bước lập kế hoạch này). | Chương 5, Phụ lục |
| **G6 (Cơ sở ngưỡng, phân công 2 thành viên & tiêu chí so sánh).** Bổ sung căn cứ cho trọng số `50/20/15/10/5`, ngưỡng phi chức năng, tiêu chí so sánh hệ thống tương tự (Chương 1), danh sách không làm, và đối chiếu **bảng phân công thực tế giữa 2 thành viên** (`hdangngx` 182 commits, `theshine2004` 85 commits — `git log` cho thấy cả hai có tham gia cả backend/frontend/test chứ không tách cứng thuần TV1=Backend/AI, TV2=Frontend như PDF). | Sinh viên 2 thành viên rà soát và tự xác nhận phân công đóng góp thực tế. | Mở đầu, Chương 1, Mục phân công nhóm |
| **G7 (Độ dài & lịch mốc thời gian).** Thiếu giới hạn số trang của trường/khoa, ngày nộp bản cuối và lịch gặp GVHD. | Quy chế đồ án của trường/khoa + GVHD. | Độ dài, Thứ tự và mốc |

## 4. Độ dài / Length

Giới hạn / Limit: tối thiểu / minimum `[MISSING – cần xác nhận]` — tối đa / maximum `[MISSING – cần xác nhận]` trang / pages (nguồn / source: `[MISSING – cần xác nhận quy định của trường/khoa hoặc GVHD]`)

> Để trống phân bổ số trang giữa các chương cho tới khi sinh viên cung cấp giới hạn trang chính thức và quy tắc tính phụ lục/tài liệu tham khảo.

| Chương / Chapter | Số trang dự kiến / Planned pages |
|---|---|
| Mở đầu | |
| Chương 1. Bài toán và các hệ thống liên quan | |
| Chương 2. Cơ sở lý thuyết và công nghệ | |
| Chương 3. Phân tích và thiết kế hệ thống | |
| Chương 4. Cài đặt hệ thống | |
| Chương 5. Kiểm thử và đánh giá | |
| Kết luận và hướng phát triển | |

## 5. Thứ tự và mốc / Order and milestones

> Sắp xếp theo nguyên tắc: **chốt phạm vi và bằng chứng rủi ro cao nhất trước** (theo chuỗi `G1 -> G2/G3 -> G4/G5 -> G6/G7`), cập nhật ngày theo lịch thực tế của nhóm 2 thành viên và GVHD.

| Mốc / Milestone | Ngày / Date | Người phụ trách | Gặp giảng viên / Advisor meeting |
|---|---|---|---|
| **M1.** Họp nhóm & GVHD chốt phạm vi đồ án (`G1`: giữ hay thu hẹp `O5`/`O6` ML Hybrid; `G3`: xử lý các sai khác với PDF; `G6`: xác nhận bảng đóng góp thực tế TV1–TV2; `G7`: giới hạn trang & các mốc) | `[MISSING – cần xác nhận]` | Cả hai thành viên | Buổi 1 (chốt phạm vi & đề cương) |
| **M2.** Hoàn thiện bằng chứng dữ liệu & AI/ML còn thiếu (`G1`: đồng bộ/chốt ML v3 hoặc PhoBERT v1 và phạm vi đánh giá; `G2`: sửa lệch `THESIS_DATASET_REPORT.md` vs `recommendation_test_cases.json` + chạy thực nghiệm 30 ca gợi ý & 20 CV PDF qua API thật) | `[MISSING – cần xác nhận]` | `[MISSING – cần xác nhận]` | |
| **M3.** Xử lý hoặc chốt giới hạn cho `DEF-01`..`03`, `BLK-01`..`03` (`G4`), đồng bộ `README.md`/`hirify-ml/README.md` và chạy chốt một bộ kiểm thử thống nhất trên commit cuối (`G5`) | `[MISSING – cần xác nhận]` | `[MISSING – cần xác nhận]` | Buổi 2 (nghiệm thu số liệu Chương 5) |
| **M4.** Hoàn thiện lý do thiết kế trong `docs/decisions.md`, hoàn thành bảng độ dài chương, bộ ảnh giao diện & kịch bản demo khớp 100% hành vi code (đặc biệt Bước 3 Chatbot) | `[MISSING – cần xác nhận]` | Cả hai thành viên | |
| **M5.** Viết báo cáo đồ án theo phân công mới (sử dụng skill `bachelor-thesis-writing`) và biên tập chéo | `[MISSING – cần xác nhận]` | Cả hai thành viên | Buổi 3+ (rà soát từng chương) |
| **M6.** Đóng băng phiên bản demo/DB seed, chạy thử full demo 2–3 lần (Mục 15 PDF) và bảo vệ | `[MISSING – cần xác nhận]` | Cả hai thành viên | |

## 6. Quyết định của giảng viên / Advisor's decision

Sinh viên tự ghi. Công cụ AI không ghi thay.
The student records this. An AI tool must not write it.

# PHẦN 2: DECISION

# Nhật ký quyết định / Decision log

Ghi các quyết định về thiết kế, phạm vi và phương pháp ngay khi chúng được đưa ra. Đây là nguyên liệu cho Chương 2, 3, 4 và là căn cứ trả lời hội đồng khi được hỏi "vì sao chọn cách này" hoặc "vì sao thực tế khác kế hoạch ban đầu".

---

## Phần A. Các quyết định đã thể hiện trong mã nguồn & báo cáo

| Ngày / Date | Quyết định / Decision | Phương án đã cân nhắc / Options considered | Lý do đã có căn cứ từ code/tài liệu / Grounded reason | Bằng chứng / Evidence | Mục / Section |
|---|---|---|---|---|---|
| Trước `ae5a057` | Kiến trúc tách Frontend (`React 19 + Vite 8`) + Backend (`Spring Boot 3.5.6`) + ML Service (`FastAPI`) qua HTTP nội bộ | `[MISSING – cần xác nhận: ví dụ monolith SSR hay nhúng model trực tiếp trong Java]` | Bảo vệ API key Gemini/OpenAI tại backend; tránh gọi LLM/ML trực tiếp từ trình duyệt; cô lập lỗi/timeout ML không làm gián đoạn luồng tuyển dụng chính | `README.md`, `HybridModerationClient.java` | Chương 2, 3 |
| Trước `ae5a057` | Hỗ trợ song song PostgreSQL 16 (production/E2E) + H2 PostgreSQL-mode (`dev` test) + Redis 7 (OTP, reset token, rate limit có fallback in-memory cho chat) | `[MISSING – cần xác nhận: chỉ dùng Postgres hoặc lưu OTP/rate-limit trong DB quan hệ]` | Cho phép chạy nhanh bộ unit/integration test trên H2 không cần hạ tầng ngoài, đồng thời vẫn kiểm chứng được `FOR UPDATE SKIP LOCKED` và Redis TTL/cooldown trên môi trường thật | `docker-compose.yml`, `docs/verification/P27E_REPORT.md` | Chương 3, 4 |
| Trước `ae5a057` | Dùng Enum `JobCategory` (7 giá trị) với API chỉ đọc thay cho bảng `Categories`; dùng `company_recruiters` (nhiều HR một công ty, có `MAIN_HR` & `APPROVED`/`PENDING`) thay cho `RecruiterProfiles`; bỏ bảng tách `Educations`/`Experiences`/`ResumeSkills` | `[MISSING – cần xác nhận: vì sao không giữ đúng ERD PDF 4.1 gồm Categories, Educations, Experiences, ResumeSkills]` | `AdminCategoryController` ghi chú danh mục được cố định theo `JobCategory` enum để tránh nhầm kỹ năng thành danh mục hoặc quảng bá thao tác sửa không hỗ trợ; `company_recruiters` hỗ trợ nhiều HR cùng quản lý một doanh nghiệp | `AdminCategoryController.java`, `hirify-backend/src/main/resources/schema.sql` | Chương 3, 4 |
| 2026-11-22 | Bộ trọng số matching `50% Kỹ năng – 20% Địa điểm – 15% Vị trí/Ngữ cảnh – 10% Lương – 5% Kinh nghiệm`, cache TTL 3h tối đa 5.000 mục, mặc định `AI_MATCHING_STRATEGY=BOTH` (chấm Tầng 1 tất cả tin -> làm giàu Tầng 2 Gemini song song tối đa 2.500 ms cho trang hiện tại -> lấy trung bình cộng từng thành phần) | `[MISSING – cần xác nhận các bộ trọng số hoặc chiến lược xếp hạng khác đã thử]` | Kết hợp khả năng giải thích, tốc độ tức thì & fallback khi thiếu/chậm LLM của Tầng 1 với nhận xét ngữ nghĩa của Tầng 2 trên tập trang nhỏ; **căn cứ số học chọn đúng tỷ lệ 50/20/15/10/5 chưa có tài liệu chứng minh** (`[MISSING – cần xác nhận]`) | `AiJobMatchingServiceImpl.java` | Chương 3, 4, 5 |
| Trước `ae5a057` | Thiết kế Chatbot `GeminiChatService` dùng chuỗi model fallback Gemini (`gemini-3.5-flash-lite` -> `3.8-flash` / `3.6-flash` / `3.1-flash-lite`) + nhánh OpenAI (`gpt-3.5-turbo`), SSE HTTP/1.1, sliding window 8 tin, bọc `<user_query>` chống XML tag injection | `[MISSING – cần xác nhận lý do không triển khai RAG/vector DB như Mức 3 PDF]` | Tránh lộ key, tránh ngắt stream giữa câu và hạn chế prompt injection; **chưa nạp danh sách `jobs` hay `resumes.extractedText` vào prompt ứng viên** | `GeminiChatService.java` | Chương 3, 4 |
| 2026-11-28 | Hàng đợi outbox PostgreSQL `job_moderation_tasks` (`FOR UPDATE SKIP LOCKED`, lease token, retry backoff tối đa 3 lần, khóa theo thứ tự `job -> task`, kiểm tra SHA-256 + `policy_version`) và nguyên tắc `manualReviewRequired=true`, `automatedActionAllowed=false` | Đồng bộ trong HTTP request (`JobModerationGateway` / 9.4B) hoặc broker ngoài (RabbitMQ/Kafka) | Recruiter không phải chờ FastAPI suy luận; đảm bảo transaction nhất quán với lưu job; tránh kết quả trễ ghi đè nội dung mới; và vì mô hình ML chưa kiểm định trên tiếng Việt (`EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`) nên không cho phép tự động duyệt/từ chối | `docs/verification/ML_HYBRID_AUTOMATION_REPORT.md`, `HybridModerationClient.java` | Chương 3, 4, 5 |
| 2026-11-28 | Xác minh doanh nghiệp `R07/R08` tại Spring Boot, không hardcode danh sách thương hiệu và không crawl ngoài; trả `NOT_EVALUATED` khi thiếu nguồn tham chiếu | Crawl website tự động hoặc hardcode danh sách doanh nghiệp lớn | Tránh gắn cờ sai HR dùng webmail cá nhân hoặc doanh nghiệp mới chưa có dữ liệu đối chứng chính thức | `docs/verification/ML_HYBRID_COMPANY_VERIFICATION_REPORT.md` | Chương 3, 4 |
| 2026-11-22 | Bộ dữ liệu kết hợp 20 doanh nghiệp + 53 tin tuyển dụng công khai với 20 hồ sơ/CV giả lập (PDF + DOCX), giữ nguyên schema DB | Thu thập CV người dùng thật hoặc sửa schema thêm bảng `sub_category` | Tuân thủ bảo vệ dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP) và giữ tương thích hoàn toàn với CSDL hiện tại | `dataset/reports/THESIS_DATASET_REPORT.md` | Chương 3, 5 |

---

## Phần B. Các quyết định chưa chốt — Cần sinh viên xác nhận `[MISSING – cần xác nhận]`

| ID | Vấn đề cần quyết định | Các phương án có thể chọn | Tác động tới đồ án / Tài liệu |
|---|---|---|---|
| **D1** | **Phạm vi chính thức của hệ thống kiểm duyệt ML Hybrid (`O5`) & Xác minh doanh nghiệp (`O6`)** | (A) Đưa đầy đủ vào đồ án như tính năng mở rộng ngoài PDF gốc (cần giải trình việc mã nguồn ML v3 `hirify_step9_3` đang ở ngoài repo và thiếu đánh giá ML tiếng Việt); hoặc (B) Đưa phần kiến trúc hàng đợi + heuristic + Admin UI vào đồ án, còn mô hình XLM-R/PhoBERT giữ ở mức thử nghiệm/hướng phát triển; hoặc (C) Bổ sung mã nguồn ML vào repo + dataset gắn nhãn + chạy đánh giá thực nghiệm | Quyết định trực tiếp nội dung Chương 1, 3, 4, 5 và những tuyên bố được phép nói trước hội đồng |
| **D2** | **Đồng bộ hoặc giải trình các sai khác giữa PDF với `AiJobMatchingServiceImpl` & `GeminiChatService`** | (A) Giữ nguyên code hiện tại, cập nhật lại tài liệu đồ án và kịch bản demo (ví dụ không demo câu hỏi "dựa trên hồ sơ của tôi, việc nào phù hợp" trên Chatbot nếu Chatbot không đọc danh sách Job, hoặc giải thích rõ trong thiết kế); (B) Sửa code ở một task riêng sau khi chốt kế hoạch | Ảnh hưởng trực tiếp tính nhất quán giữa Chương 3, Chương 4 và Kịch bản demo (Mục 12 PDF) |
| **D3** | **Cơ sở của trọng số `50/20/15/10/5` và ngưỡng phi chức năng** | Cung cấp tài liệu/tiêu chuẩn làm căn cứ, hoặc ghi nhận rõ đây là thiết kế heuristic ban đầu (`post hoc` nếu chỉ đo sau khi đã chạy) và dùng bộ 30 ca thực nghiệm để đánh giá hành vi | Tránh bị hội đồng bắt lỗi "tự bịa trọng số/chỉ tiêu không có cơ sở" |
| **D4** | **Giải trình sai lệch giữa `THESIS_DATASET_REPORT.md` và `recommendation_test_cases.json`** | Kiểm tra lại phép tính thủ công cho `TC_01` (`98` vs `100`), `TC_02` (`79` vs `90`) và quyết định có chạy thực nghiệm đối chiếu trên `AiJobMatchingServiceImpl` hay không | Bảo đảm số liệu Chương 5 khớp 100% giữa bảng báo cáo và file dữ liệu |
| **D5** | **Xử lý các defect/blocker QA đang mở (`DEF-01`, `DEF-02`, `DEF-03`, `BLK-01`, `BLK-02`, `BLK-03`) và log test ngoài repo** | Sửa dứt điểm các defect/blocker rồi chạy lại một bộ kiểm thử chốt trên commit cuối; hoặc ghi nhận thành các hạn chế đã biết trong Chương 5 & Kết luận | Quyết định độ tin cậy của bảng tổng hợp kết quả kiểm thử Chương 5 |
| **D6** | **Phân công đóng góp thực tế của nhóm 2 thành viên (`hdangngx` và `theshine2004`)** | Đối chiếu lại bảng phân công Mục 16 PDF với lịch sử git thực tế (182 commits `hdangngx`, 85 commits `theshine2004` ở cả backend/frontend/test) để lập bảng phân chia công việc trung thực cho đồ án | Bắt buộc theo chuẩn đồ án nhóm (`references/structure-build.md`) và Mục 16 PDF |
| **D7** | **Quy định độ dài trang, tên đề tài cuối & mốc thời gian bảo vệ** | Chốt lại tên đề tài (có bổ sung "kiểm duyệt nội dung tuyển dụng" như `README.md` hay giữ nguyên tên ở trang 1 PDF?), giới hạn số trang và lịch các mốc `M1`–`M6` | Cần có trước khi dùng skill `bachelor-thesis-writing` |

# PHẦN 3: ML_THESIS_AUDIT
# Báo cáo Kiểm tra Thực trạng Phần Machine Learning — Đồ án Hirify

**Ngày kiểm tra:** 2026-12-02  
**Phạm vi kiểm tra:** Toàn bộ repository tại nhánh `main` (commit `ae5a057`), tập trung vào `hirify-ml/`, `hirify-backend/`, `hirify-frontend/`, `dataset/`, `docs/` và `HIRIFY_TEST_REPORT_FINAL/`.  
**Đối chiếu với:** Góp ý của giảng viên hướng dẫn (TS. Phan Thị Hà) cho bản báo cáo đồ án dài 44 trang của sinh viên Nguyễn Duy Hải Đăng (`B22DCVT138`).  
**Nguyên tắc lập báo cáo:** Chỉ ghi nhận những gì quan sát trực tiếp trong mã nguồn, dữ liệu và tài liệu thực tế; không suy diễn số liệu, không tự huấn luyện, không sửa code và phân biệt rạch ròi giữa *tự huấn luyện*, *tích hợp dịch vụ ngoài* và *kiểm thử phần mềm*.

---

## Tóm tắt kết luận (Executive Summary)

Qua kiểm tra toàn bộ cây thư mục mã nguồn và tệp dữ liệu, **nhóm hiện chưa có bất kỳ bộ dữ liệu tin tuyển dụng có nhãn kiểm duyệt (`SAFE` / `SUSPICIOUS` / `SCAM`) nào, chưa có checkpoint mô hình tự huấn luyện nào, và chưa có kết quả đánh giá thực nghiệm (Precision, Recall, F1, PR-AUC, Confusion Matrix) nào trong repository.**

Cụ thể, hệ thống hiện tồn tại **hai nhánh ML tách biệt** nhưng đều chưa có bằng chứng huấn luyện và đánh giá hoàn chỉnh trong repository:

1. **Nhánh 1 — Bootstrap PhoBERT tự huấn luyện (`hirify-ml/`, gắn với `JobModerationGatewayImpl`):** Có sẵn khung code huấn luyện (`train.py`) và API suy luận (`app/main.py` — `POST /v1/moderation/jobs`) dùng `vinai/phobert-base-v2`, nhưng **không có file CSV gắn nhãn, không có checkpoint đã train và chưa triển khai tách từ tiếng Việt (word segmentation)**. Hiện nhánh này bị tắt mặc định (`ML_MODERATION_ENABLED=false`) và bị bỏ qua khi bật Hybrid.
2. **Nhánh 2 — Dịch vụ ML v3 XLM-R (`HybridModerationClient`, gắn với `HybridModerationQueue` & Admin UI):** Đây là luồng mà bản báo cáo 44 trang đang mô tả ở Chương 3–4. Backend Spring Boot gọi tới dịch vụ FastAPI bên ngoài tại `http://127.0.0.1:8001/v3/analyze` sử dụng `FacebookAI/xlm-roberta-base` kết hợp Sliding Window (`256` token/cửa sổ) và luật văn bản `R01–R06`. Tuy nhiên, **mã nguồn huấn luyện/suy luận của dịch vụ v3 (`hirify_step9_3`) và model weights nằm hoàn toàn ngoài repository** (chỉ được nhắc tới ở đường dẫn máy cá nhân `HỌC MÁY/outputs/step9_3_clean/hirify_step9_3` trong báo cáo tích hợp 9.4B), và hợp đồng tích hợp khai báo rõ phạm vi `EXPLORATORY_EN_TRAINED_VI_UNVALIDATED` (huấn luyện trên dữ liệu tiếng Anh, chưa kiểm định trên dữ liệu tiếng Việt).

---

## Phân biệt các thành phần AI/ML trong hệ thống

| Thành phần / Lớp | Bản chất kỹ thuật | Tự huấn luyện hay tích hợp ngoài? | Vị trí trong repo | Trạng thái thực tế |
|---|---|---|---|---|
| **PhoBERT Classifier (`hirify-ml/`)** | `vinai/phobert-base-v2` phân loại 3 lớp `SAFE`/`SUSPICIOUS`/`SCAM` (`MAX_TOKENS=512`) | **Khung tự huấn luyện** (`train.py`), chưa chạy với dữ liệu thật | `hirify-ml/` | Chỉ có code bootstrap & 9 unit test contract/mock; **không có dataset nhãn, không có checkpoint** |
| **XLM-R Hybrid Service (`step 9.3` / v3)** | `FacebookAI/xlm-roberta-base` + Sliding Window `256` token + luật `R01–R06` (`v0.3.0`) | **Dịch vụ FastAPI tách biệt ngoài repo** (`:8001/v3/analyze`) | Mã backend tích hợp ở `HybridModerationClient.java` (`hirify-backend`); **code Python & weights nằm ngoài repo** | Đã tích hợp & kiểm thử HTTP/PostgreSQL/UI; mô hình được train trên tập tiếng Anh (`best_epoch=3`), **chưa có số liệu đánh giá trong repo** |
| **`SecurityTransformerScannerService`** | Kiểm tra XSS, SQLi, Prompt Injection, Base64 và một số từ khóa tuyển dụng | **Rule-based / Regex thuần túy** (không phải mô hình Transformer dù có từ `Transformer` trong tên lớp) | `SecurityTransformerScannerService.java` (`hirify-backend`) | Đang hoạt động tại backend |
| **`CompanyVerificationService` (`R07`/`R08`)** | Kiểm tra nhất quán HR–Doanh nghiệp (`R07`) và lookalike/homoglyph/Levenshtein (`R08`) | **Logic nghiệp vụ + so khớp chuỗi thuần túy** tại Spring Boot | `CompanyVerificationService.java` (`hirify-backend`) | Đã test 9/9 unit + Playwright; mặc định `R08 = NOT_EVALUATED` do thiếu nguồn registry ngoài |
| **Chatbot, CV Parsing & Matching (`GeminiChatService`, `CvParsingServiceImpl`, `AiJobMatchingServiceImpl`)** | Gọi API LLM bên ngoài (`gemini-3.5-flash-lite`, fallback Gemini/OpenAI) và heuristic trọng số `50/20/15/10/5` | **Dịch vụ LLM bên ngoài + thuật toán heuristic** (không huấn luyện mô hình) | `hirify-backend/.../service/` | Đang hoạt động (phụ thuộc API key) |

---

## Chi tiết 10 hạng mục kiểm tra theo yêu cầu

### 1. Dataset có nhãn và các file gán nhãn

- **Kết quả tìm kiếm toàn bộ workspace:** Khi quét toàn bộ file `.csv`, `.jsonl`, `.pt`, `.bin`, `.safetensors`, `.ckpt`, `.pkl`, `.joblib` (ngoại trừ `node_modules`, `.venv`, `target`, `.git`), **không tồn tại bất kỳ file dataset có nhãn kiểm duyệt nào** (ví dụ không có `jobs-labelled.csv` hay file dữ liệu tiếng Anh/tiếng Việt phục vụ phân loại lừa đảo).
- Các file dữ liệu hiện có trong `dataset/` toàn bộ là **dữ liệu nghiệp vụ tuyển dụng IT hợp pháp và dữ liệu test gợi ý**:
  - `dataset/companies/companies.{csv,json,xlsx}`: 20 doanh nghiệp CNTT Việt Nam.
  - `dataset/jobs/jobs.{csv,json,xlsx}`: 53 tin tuyển dụng IT thực tế (`status=PUBLISHED`, `provenance=OFFICIAL_VERIFIED`, không có cột `label` ML).
  - `dataset/skills/skills.{csv,json,xlsx}`: 70 kỹ năng; `dataset/categories/categories.{csv,json,xlsx}`: 12 danh mục con.
  - `dataset/candidates/candidates.{csv,json,xlsx}`: 20 hồ sơ ứng viên giả lập + 20 CV PDF + 20 CV DOCX.
  - `dataset/recommendations/recommendation_test_cases.{csv,json,xlsx}`: 30 ca kiểm thử chấm điểm gợi ý.
- Trong `hirify-ml/`, tệp `hirify-ml/data/README.md` chỉ mô tả **quy ước định dạng CSV** (`text,label,split`) và khẳng định ở dòng 28: *"No production training dataset or pretrained weights are included in this PR."*
- Tệp `hirify-ml/tests/test_dataset.py` chỉ tạo 3 dòng dữ liệu giả tạm thời trong `tmp_path` để test hàm đọc CSV (`"Tin an toàn"`, `"Tin nghi vấn"`, `"Tin lừa đảo"`).

### 2. Số lượng mẫu của từng nhãn

- **Bài toán ML kiểm duyệt tin tuyển dụng (`SAFE` / `SUSPICIOUS` / `SCAM` hoặc nhị phân):** **`0` mẫu thực tế trong repository** (chưa có tập train/validation/test).
- **Lưu ý quan trọng khi trình bày đồ án:** Không được lấy 53 tin tuyển dụng trong `dataset/jobs/jobs.csv` báo cáo là 53 mẫu `SAFE` của tập dữ liệu ML, vì bộ này được xây dựng cho chức năng tìm việc/gợi ý (có `THESIS_DATASET_REPORT.md` riêng), chưa từng được gán nhãn theo quy trình kiểm duyệt ML và `README.md` mục 8 đã nêu rõ hai dataset này khác nhau.

### 3. Quy tắc và phương pháp gán nhãn

- **Tài liệu hiện có:** Chỉ có **hướng dẫn quy tắc khuyến nghị** tại `hirify-ml/data/README.md`:
  - `SAFE`: Tin tuyển dụng thông thường, không quan sát thấy dấu hiệu gian lận cụ thể.
  - `SUSPICIOUS`: Có dấu hiệu mơ hồ về thu phí, thù lao phi thực tế, thông tin công ty không thể xác minh hoặc hướng dẫn liên hệ ngoài nền tảng; cần con người rà soát.
  - `SCAM`: Hành vi gian lận được người rà soát xác nhận rõ, yêu cầu tiền trái phép hoặc mạo danh đã xác minh; **không gắn nhãn `SCAM` chỉ dựa vào một từ khóa đơn lẻ**.
  - Quy tắc bổ sung trong contract: con người phải rà soát/phân xử nguồn dữ liệu, lưu URL gốc/ngày thu thập/giấy phép/lịch sử ẩn PII ngoài repo công khai, khuyến nghị có tối thiểu 2 người gán nhãn độc lập khi đánh giá sai sót.
- **Thực tế thực hiện:** Chưa có tài liệu quy trình gán nhãn đã triển khai, chưa có biểu mẫu/hướng dẫn phân xử mâu thuẫn nhãn (adjudication guideline), chưa có thống kê độ đồng thuận (ví dụ Cohen's Kappa) và chưa có tập dữ liệu đã gán nhãn nào được lưu lại.

### 4. Code tiền xử lý dữ liệu

Có **3 lớp xử lý đầu vào khác nhau** được ghi nhận trong hệ thống:

1. **Trong `hirify-ml/` (nhánh PhoBERT v1):**
   - Hàm `read_records` trong `hirify-ml/train.py`: đọc CSV mã hóa `utf-8-sig`, cắt khoảng trắng `.strip()`, chuẩn hóa `label` thành chữ hoa và `split` thành chữ thường, loại bỏ bản ghi thiếu/sai schema và chặn **trùng lặp văn bản chính xác** (`len(set(r["text"] for r in records)) != len(records)`). Hạn chế: chưa lọc trùng lặp ngữ nghĩa gần đúng (near-duplicate) hoặc trùng theo công ty/nguồn.
   - Hàm `smart_slice_text(text, max_chars=2400)` trong `hirify-ml/app/classifier.py`: giữ nguyên nếu `<= 2400` ký tự; nếu dài hơn, tách đoạn theo `\n`, tìm các đoạn ở giữa khớp biểu thức chính quy `SUSPICIOUS_REGEX` (như `telegram`, `zalo`, `inbox`, `đặt cọc`, `nạp tiền`, `hoa hồng`, `stk`, `chuyển khoản`, `việc nhẹ lương cao`, `tải app`, `mã giới thiệu`...), rồi ghép theo tỷ lệ ngân sách ký tự **40% phần đầu (Head) + 25% các đoạn nghi vấn (Suspicious Snippets) + 35% phần đuôi (Tail)**.
   - Tokenization trong `train.py` & `classifier.py`: dùng `AutoTokenizer` của `vinai/phobert-base-v2` với `truncation=True, max_length=512` (`MAX_TOKENS = 512`).
   - **Thiếu sót đã ghi nhận trong `hirify-ml/README.md`:** Chưa cài đặt bước **tách từ tiếng Việt (Vietnamese word segmentation)** phù hợp cho PhoBERT trước khi tokenize.
2. **Trong Backend Java (`hirify-backend/`):**
   - `HybridModerationService.text(Job)` ghép `title + "\n" + description + "\n" + requirements + "\n" + benefits` và chuẩn hóa bằng `.strip()`.
   - `HybridModerationClient.analyze(String text)` giới hạn độ dài đầu vào từ `3` đến `20.000` ký tự Java (nếu vượt quá thì báo `INVALID_INPUT`, không âm thầm cắt cụt văn bản).
   - `SecurityTransformerScannerService` chuẩn hóa Unicode `Normalizer.Form.NFC` và lowercase trước khi quét regex kỹ thuật/spam/Base64.
3. **Trong dịch vụ ML v3 XLM-R (`hirify_step9_3` ngoài repo):**
   - Theo `hybrid-response.json` (`hirify-backend/src/test/resources/`) và `HybridModerationClient.java` (`hirify-backend`), dịch vụ v3 tokenize văn bản (`original_token_count`, `content_token_count`), chia cửa sổ trượt **Sliding Window** với `max_length = 256` (gồm `2` special tokens và `254` content tokens/cửa sổ), độ chồng lấn `window_overlap_content_tokens = 64`, kiểm tra bao phủ `100%` content tokens (`full_content_covered = true`), và chạy song song bộ luật từ khóa `vi-text-rules-0.1.0` (`R01–R06`). Tuy nhiên **code Python thực hiện bước tiền xử lý và Sliding Window này không nằm trong repository**.

### 5. Code huấn luyện mô hình

- **Trong repo:** Chỉ có tệp `hirify-ml/train.py` (142 dòng) viết bằng PyTorch + Hugging Face `Transformers` (`AutoModelForSequenceClassification`, `Trainer`, `TrainingArguments`, `DataCollatorWithPadding`) để fine-tune mô hình phân loại 3 lớp (`SAFE`, `SUSPICIOUS`, `SCAM`) và xuất `evaluation.json` trên tập `test`.
- **Đối với XLM-R v3 (`step 9.3`):** **Không có code huấn luyện trong repository.** Theo `docs/verification/ML_HYBRID_INTEGRATION_REPORT.md`, mã nguồn dịch vụ v3 được tham chiếu tại thư mục bên ngoài repository (`HỌC MÁY/outputs/step9_3_clean/hirify_step9_3`).

### 6. Tên mô hình và checkpoint

| Thuộc tính | Nhánh 1 — PhoBERT (`hirify-ml/`) | Nhánh 2 — XLM-R Hybrid (`step 9.3` / `:8001`) |
|---|---|---|
| **Tên mô hình nền** | `vinai/phobert-base-v2` (mặc định trong `train.py`) | `FacebookAI/xlm-roberta-base` (`base_revision: e73636d4f797dec63c3081bb6ed5c7b0bb3f2089`) |
| **Số lớp / Nhiệm vụ** | 3 lớp: `SAFE`, `SUSPICIOUS`, `SCAM` | Phân loại nhị phân/đa lớp xuất tín hiệu `max_window_score` (`weighted_softmax_uncalibrated`) + `review_signal` (`WINDOW_SIGNAL_FOR_REVIEW` / `NO_WINDOW_SIGNAL`) |
| **Checkpoint trong repo** | **Không có** (chỉ có biến môi trường `HIRIFY_ML_MODEL_DIR`; nếu để trống trả HTTP `503`) | **Không có trong repo** (chạy ngoài repo ở `127.0.0.1:8001` khi test 9.4B–9.7.1) |
| **Phiên bản chính sách / API** | API `v0.1.0` — `POST /v1/moderation/jobs` | API `v0.3.0` — `POST /v3/analyze`; policy key `input-v1:xlmr-epoch3:v0.3.0:vi-text-rules-0.1.0:hybrid-queue-0.1.0` |
| **Vai trò thực tế hiện tại** | Code bootstrap chưa hoàn thiện dữ liệu; gateway `JobModerationGatewayImpl` mặc định tắt (`false`) | Là mô hình được mô tả ở Chương 3–4 của báo cáo 44 trang; backend kiểm tra chặt hợp đồng JSON trong `HybridModerationClient` |

> **Làm rõ vai trò PhoBERT vs XLM-R:** Trong lịch sử git (`git log -- hirify-ml/`), `hirify-ml/` (PhoBERT) được tạo từ các commit bootstrap ban đầu (`55ae6d9`, `faa08ff`, `1e2a1b8`). Sau đó, ở PR #55 (`feature/ml-hybrid-moderation`), nhóm chuyển sang tích hợp kiến trúc Hybrid gọi dịch vụ XLM-R v3 ngoài repo (`HybridModerationClient`), còn `hirify-ml/` vẫn giữ nguyên ở trạng thái bootstrap chưa có checkpoint.

### 7. Các tham số huấn luyện

- **Trong `hirify-ml/train.py` (PhoBERT v1, cấu hình sẵn trong code nhưng chưa có bằng chứng chạy thật):**
  - `--model`: `vinai/phobert-base-v2`
  - `--epochs` (`num_train_epochs`): `3.0`
  - `--batch-size` (`per_device_train_batch_size`, `per_device_eval_batch_size`): `8`
  - `MAX_TOKENS`: `512`; `smart_slice_text` `max_chars=2400`
  - `eval_strategy="epoch"`, `save_strategy="epoch"`, `load_best_model_at_end=True`
  - `metric_for_best_model="eval_macro_f1"`, `greater_is_better=True`, `seed=42`
  - Các tham số tối ưu hóa khác (`learning_rate`, `weight_decay`, `warmup_steps`/`warmup_ratio`, `adam_beta`, `class_weight`) dùng mặc định của `TrainingArguments`, không được thiết lập tường minh.
- **Đối với XLM-R v3 (`step 9.3` ngoài repo):**
  - Qua metadata hợp đồng ở `hybrid-response.json` và `HybridModerationClient.java`, chỉ biết được 4 thông số sau huấn luyện: `best_epoch = 3`, `max_length = 256`, `score_type = weighted_softmax_uncalibrated`, `threshold_from_english_validation = 0.5122622847557068`.
  - **Không tìm thấy** learning rate, batch size, optimizer, scheduler, class weights, dropout hay seed huấn luyện của XLM-R trong repository.

### 8. Cách chia tập dữ liệu

- **Trong `hirify-ml/train.py`:** Không có code tự chia tập; script đọc cột `split` (`train`, `validation`, `test`) đã chia sẵn trong CSV, kiểm tra cả 3 tập đều khác rỗng và không trùng lặp chuỗi chính xác (`exact duplicate`). `hirify-ml/data/README.md` khuyến cáo tự chia theo công ty/nguồn (`company/source-aware split`) và lọc gần trùng trước khi truyền vào `train.py`.
- **Đối với XLM-R v3:** Không có thông tin tỷ lệ chia `train / validation / test`, tiêu chí phân tầng hay biện pháp chống rò rỉ dữ liệu trong repository (chỉ có tên trường `threshold_from_english_validation` cho thấy có bước tách tập validation tiếng Anh ở ngoài repo).

### 9. Kết quả đánh giá thực nghiệm

- **Kết quả đánh giá mô hình ML (`Accuracy`, `Precision`, `Recall`, `Macro F1`, `PR-AUC`, `Confusion Matrix`):** **Chưa có trong repository.** Không tìm thấy tệp `evaluation.json` hay bảng số liệu đánh giá mô hình trên tập validation/test (cả tiếng Anh lẫn tiếng Việt).
- **Những kết quả kiểm thử hiện có trong `docs/verification/` và `HIRIFY_TEST_REPORT_FINAL/` thuộc loại nào?**
  - `hirify-ml`: `9/9` pytest (`pha4-ml-pytest-venv.log` theo `05_Test_Evidence_Index.md`), nhưng `test_service.py` kiểm tra lỗi `503` khi thiếu model, `401` sai API key, `422` sai độ dài, `smart_slice_text` và mock `classify_text`; `test_dataset.py` kiểm tra đọc 3 dòng CSV giả.
  - Backend + Hybrid + Admin UI (`ML_HYBRID_INTEGRATION_REPORT.md`, `ML_HYBRID_AUTOMATION_REPORT.md`, `ML_HYBRID_ADMIN_UI_REPORT.md`, `ML_HYBRID_COMPANY_VERIFICATION_REPORT.md`, `FULL_USER_JOURNEY_REGRESSION_REPORT.md`): kiểm thử **tích hợp phần mềm** (`249/249` backend, `21/21` frontend unit, `15/15` Hybrid Admin E2E) xác minh hàng đợi PostgreSQL `SKIP LOCKED`, lease, retry, SHA-256 stale check, fallback `UNAVAILABLE` khi timeout/lỗi JSON, phân quyền `401/403` và hiển thị UI trên Admin Drawer.
  - Ngoài ra trong `HIRIFY_TEST_REPORT_FINAL/06_Retest_and_Release_Checklist.md`, `BLK-01` (`TC-ADM-12` — Hybrid ML Worker Live) và `DEF-03` (`httpx` trong `hirify-ml/requirements.txt`) vẫn còn nằm trong checklist chưa đóng.
- **Kết luận về bằng chứng:** Hệ thống **đã kiểm thử tốt cơ chế tích hợp phần mềm**, nhưng **chưa có bằng chứng đánh giá hiệu năng dự đoán của mô hình học máy**.

### 10. Cách tích hợp mô hình vào Backend và giao diện Admin

Luồng tích hợp thực tế đã được xây dựng đầy đủ ở Backend và Admin UI theo kiến trúc **Human-in-the-loop (không tự động duyệt/từ chối bằng ML)**:

1. **Kích hoạt & Hàng đợi Outbox (`JobServiceImpl` -> `HybridModerationQueue`):**
   - Khi Recruiter tạo, sửa hoặc mở lại tin tuyển dụng, `SecurityTransformerScannerService.scanJobForHybrid()` chặn ngay mối đe dọa kỹ thuật (`MALICIOUS` như XSS/SQLi/Prompt Injection) và giữ các từ khóa tuyển dụng ở mức `SUSPICIOUS` để đưa qua kiểm duyệt.
   - `HybridModerationQueue.enqueue()` lưu tác vụ vào bảng PostgreSQL `job_moderation_tasks` trong **cùng transaction** lưu tin (`PROPAGATION_MANDATORY`) với khóa duy nhất `(job_id, content_hash, policy_version)`.
2. **Xử lý bất đồng bộ (`HybridModerationWorker` -> `HybridModerationClient`):**
   - Worker nền (`concurrency` 1..4, `poll-ms=1000`) claim tác vụ bằng `FOR UPDATE SKIP LOCKED`, cấp `claim_token` và `lease_seconds=120`, kết thúc transaction DB trước khi gọi HTTP.
   - `HybridModerationClient` gửi `POST http://127.0.0.1:8001/v3/analyze` (`connect-timeout=2000ms`, `read-timeout=30000ms`), kiểm tra nghiêm ngặt cấu trúc JSON phản hồi (bắt buộc `manual_review_required=true`, `automated_action_allowed=false`, `max_length=256`, `full_content_covered=true`, `scope=EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`).
   - Nếu lỗi tạm thời/timeout -> lưu `UNAVAILABLE` và `RETRY_PENDING` theo exponential backoff (`10s`, tối đa `3` lần); nếu nội dung hoặc trạng thái tin đã đổi trong lúc suy luận -> đánh dấu `STALE` theo SHA-256 + `claim_token`.
3. **Lưu trữ & Truy vấn Admin (`HybridModerationService`, `HybridModerationQueryService`, `AdminHybridModerationController`):**
   - Lưu lịch sử đánh giá vào `job_moderation_assessments` để phục vụ audit.
   - `AdminHybridModerationController` (`/api/v1/admin/moderation/jobs/hybrid*`, bảo vệ bởi `ROLE_ADMIN`) cung cấp API danh sách phân trang, 7 chỉ số tổng quan (`/hybrid/summary`), chi tiết, phân tích lại (`POST /{jobId}/hybrid`) và xác minh doanh nghiệp `R07/R08` (`/{jobId}/company-verification`).
4. **Giao diện Admin (`hirify-frontend`):**
   - `src/pages/admin/Jobs.jsx` (`hirify-frontend`) hiển thị bảng lọc theo mức ưu tiên (`HIGH`/`ELEVATED`/`STANDARD`) và trạng thái tác vụ ML, kèm polling giới hạn.
   - `src/pages/admin/JobModerationDrawer.jsx` trình bày tách biệt 4 nhóm: (1) Tín hiệu XLM-R (kèm cảnh báo khoa học đây là điểm chưa hiệu chỉnh từ mô hình huấn luyện trên tiếng Anh), (2) Quy tắc `R01–R06`, (3) Xác minh doanh nghiệp `R07/R08` (`CompanyVerificationSection.jsx`), và (4) Heuristic Scanner kỹ thuật. Quyết định cuối (`Phê duyệt` / `Từ chối`) do Admin bấm thủ công qua `AdminModerationController`.

---

## Đối chiếu 8 yêu cầu của giảng viên với báo cáo 44 trang hiện tại

| Yêu cầu góp ý của GVHD | Hiện trạng trong báo cáo 44 trang | Hiện trạng thực tế trong workspace | Khoảng trống cần bổ sung |
|---|---|---|---|
| **1. Bộ dữ liệu và định vị nhãn** | Chỉ nêu lý thuyết chung ở Mục 1.8.1 & phát biểu đầu/cuối ở Mục 3.2.1; chưa có số liệu tập dữ liệu ML | Không có dataset có nhãn trong repo (`dataset/` chỉ có 53 tin tuyển dụng IT cho web/gợi ý) | Cần có dataset gắn nhãn thật (kèm nguồn, giấy phép, phân bố nhãn) hoặc thu gọn/khai báo trung thực phạm vi |
| **2. Quy trình gán nhãn dữ liệu** | Mục 3.2.3 chỉ liệt kê *"Cần báo cáo nguồn và giấy phép dữ liệu, phân bố nhãn, quy trình gán nhãn..."* | Mới có khuyến nghị quy ước 3 nhãn trong `hirify-ml/data/README.md`, chưa có quy trình/biên bản gán nhãn thật | Xây dựng quy tắc gán nhãn chi tiết, gán nhãn thực tế (khuyến nghị >= 2 người) & kiểm tra đồng thuận |
| **3. Tiền xử lý, làm sạch & chuẩn hóa** | Mục 1.8.5 & 3.2.2 nêu Sliding Window 256 token nhưng chưa nêu công thức chồng lấn, làm sạch text hay code cụ thể | PhoBERT có `smart_slice_text` (`2400` chars) nhưng thiếu tách từ tiếng Việt; XLM-R v3 có code nằm ngoài repo | Đưa code/pipeline tiền xử lý đầy đủ vào repo, mô tả rõ lọc trùng, chuẩn hóa Unicode, tách từ/Sliding Window |
| **4. Phân chia train / validation / test** | Mục 1.8.1 nêu lý thuyết; Mục 3.2 chưa có bảng chia tập | `train.py` chỉ đọc cột `split` có sẵn; không có số mẫu từng tập của XLM-R hay PhoBERT | Thực hiện chia tập có kiểm soát leakage (theo công ty/nguồn) và công bố số lượng mẫu từng nhãn ở cả 3 tập |
| **5. Xây dựng mô hình học máy** | Mục 1.8.4 & 3.2.2 nêu tên `xlm-roberta-base`, chưa có sơ đồ/chi tiết kiến trúc lớp phân loại & đầu ra | Code PhoBERT trong repo chưa có checkpoint; code mô hình XLM-R v3 nằm ngoài repo | Đưa code mô hình + cấu hình lớp phân loại vào repo (thống nhất rõ vai trò XLM-R vs PhoBERT) |
| **6. Kỹ thuật & tham số huấn luyện** | Mới ghi `best_epoch = 3`, `max_length = 256` | Không có learning rate, batch size, class weights, loss function, optimizer của XLM-R trong repo; `train.py` PhoBERT chỉ có cấu hình khung mặc định | Ghi nhận đầy đủ toàn bộ siêu tham số huấn luyện, hàm mất mát (xử lý mất cân bằng lớp nếu có), thiết bị & môi trường train |
| **7. Đánh giá mô hình bằng chỉ số phù hợp** | Mục 1.8.7 nêu công thức lý thuyết; Chương 3 & 4 **chưa có bất kỳ bảng kết quả đánh giá ML nào** | Không có `evaluation.json` hay kết quả test trên tập có nhãn; chỉ có test tích hợp phần mềm `249/249` | Chạy thực nghiệm so sánh (baseline TF-IDF + Logistic Regression vs Transformer), báo cáo Precision, Recall, F1 (per-class & macro), PR-AUC, Confusion Matrix, phân tích lỗi & đánh giá riêng trên tiếng Việt |
| **8. Ứng dụng vào Admin kiểm duyệt** | Đã trình bày khá rõ ở Mục 3.3 & 4.1.3 (có hình 3.1), nhưng còn thiếu ảnh chụp thực tế giao diện & luồng ví dụ minh họa | Đã triển khai & test tích hợp đầy đủ ở Backend + Admin UI (`JobModerationDrawer`, R01–R08) | Bổ sung ảnh màn hình thật của Admin Jobs & Drawer kiểm duyệt với tin mẫu, gắn với kết quả kiểm thử đóng gói cuối |

---

## Đề xuất các công việc còn thiếu để đáp ứng góp ý của giảng viên

> **Lưu ý quan trọng trước khi thực hiện:** Do hệ thống hiện tại có **2 mô hình (PhoBERT trong `hirify-ml/` và XLM-R v3 ngoài repo)** đều chưa có bộ dữ liệu & kết quả đánh giá nằm trong repo, nhóm cần trao đổi ngay với GVHD để chọn **Hướng 1 (Khuyến nghị nếu muốn trình bày sâu phần ML theo góp ý)** hoặc **Hướng 2 (Nếu không kịp chuẩn bị dữ liệu và huấn luyện lại)**.

### Hướng 1 — Bổ sung đầy đủ thực nghiệm ML vào repository (đáp ứng trực diện toàn bộ 8 góp ý của GVHD)

1. **Đưa mã nguồn ML v3 (`hirify_step9_3`) vào repository & thống nhất phiên bản mô hình:**
   - Tập trung vào **một mô hình chính** đang tích hợp với Admin UI (khuyến nghị giữ XLM-R v3 nếu giữ hợp đồng `/v3/analyze`, hoặc đồng bộ PhoBERT nếu train tiếng Việt từ `hirify-ml/`), giải thích rõ lý do tồn tại của nhánh còn lại trong phần thiết kế/phát triển.
2. **Xây dựng & lưu vết bộ dữ liệu gán nhãn kiểm duyệt tin tuyển dụng (có thể tái lập):**
   - Thu thập/tổng hợp dữ liệu tin tuyển dụng hợp lệ + tin nghi vấn/lừa đảo (tách riêng với 53 tin demo nghiệp vụ, tuân thủ bản quyền & ẩn PII).
   - Soạn quy tắc gán nhãn cụ thể (định nghĩa nhãn, tiêu chí phân biệt `SAFE`/`SUSPICIOUS`/`SCAM` hoặc nhị phân, xử lý trường hợp phủ định như *"không thu phí"*), công bố bảng phân bố số mẫu theo từng nhãn.
3. **Hoàn thiện pipeline tiền xử lý & chia tập chống rò rỉ dữ liệu:**
   - Chuẩn hóa văn bản (HTML strip, Unicode NFC, xử lý khoảng trắng/ký tự nhiễu), tách từ nếu dùng PhoBERT, loại bỏ trùng lặp chính xác và gần đúng (`near-duplicate` / `company-aware split`), chia rõ tập `train / validation / test` và ghi bảng thống kê số mẫu từng nhãn trong mỗi tập.
4. **Thực nghiệm huấn luyện có đối chứng (Baseline vs Transformer):**
   - Chạy mô hình cơ sở (ví dụ `TF-IDF + Logistic Regression` đã nêu ở Mục 1.8.2 của báo cáo 44 trang) và mô hình Transformer (`XLM-R` hoặc `PhoBERT`) trên **cùng một bộ chia tập**.
   - Ghi nhận đầy đủ siêu tham số (`learning_rate`, `batch_size`, `epochs`, `max_length`, `stride/overlap` của Sliding Window, `seed`, hàm loss / xử lý mất cân bằng lớp, tiêu chí chọn ngưỡng trên `validation`).
5. **Đánh giá thực nghiệm & phân tích lỗi trên tập `test` độc lập:**
   - Lưu artifact đánh giá vào repo (ví dụ `evaluation.json`, biểu đồ Confusion Matrix, đường cong PR/ROC), báo cáo đầy đủ Accuracy, Precision, Recall, F1 theo từng lớp, Macro-F1, PR-AUC và độ trễ suy luận.
   - Phân tích ca lỗi điển hình (`False Positive` / `False Negative`), đặc biệt với câu phủ định hoặc dấu hiệu nằm ở cuối văn bản; nếu sử dụng mô hình huấn luyện trên tiếng Anh, bắt buộc đo và báo cáo riêng kết quả đánh giá trên tập kiểm thử tiếng Việt.
6. **Chạy lại tích hợp đầu-cuối & chụp ảnh minh họa Admin UI:**
   - Khắc phục `DEF-03` (`httpx` trong `hirify-ml/requirements.txt`), mở khóa `BLK-01` (`TC-ADM-12`) với dịch vụ ML thật, chụp ảnh giao diện `/admin/jobs` và `JobModerationDrawer` để bổ sung vào Chương 4 (khắc phục các ảnh còn thiếu đã liệt kê ở Mục 4.1.3 của báo cáo 44 trang).

### Hướng 2 — Điều chỉnh phạm vi báo cáo (nếu GVHD đồng ý giữ trọng tâm Công nghệ phần mềm & Kiến trúc tích hợp)

Nếu không kịp xây dựng tập dữ liệu gán nhãn và thực nghiệm huấn luyện mới:
1. **Không** trình bày các phần chưa có dữ liệu/thực nghiệm theo kiểu mô hình đã được huấn luyện và đánh giá hoàn chỉnh; tách rõ trong Chương 1 & Chương 3 rằng đồ án tập trung vào **kiến trúc tích hợp hệ thống kiểm duyệt Hybrid bất đồng bộ (Outbox + FastAPI contract + Admin UI)** sử dụng dịch vụ XLM-R thử nghiệm bên ngoài (`EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`).
2. **Làm rõ** trong báo cáo rằng `hirify-ml/` (`PhoBERT`) chỉ là module khung (bootstrap) chuẩn bị cho hướng mở rộng dữ liệu tiếng Việt, chưa có dữ liệu gắn nhãn và checkpoint.
3. **Thu gọn** các mục lý thuyết dài về TF-IDF/Logistic Regression/phân chia tập nếu không có thực nghiệm tương ứng trong Chương 3–4, hoặc đặt chúng đúng vai trò **đề xuất quy trình kiểm định trong hướng phát triển**, đồng thời hỏi rõ GVHD xem phạm vi này có đạt yêu cầu bảo vệ đồ án hay bắt buộc phải làm theo Hướng 1.

