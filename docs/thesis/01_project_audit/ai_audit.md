# Báo cáo Kiểm toán Các thành phần AI / ML — Hệ thống Hirify

**Vai trò thực hiện:** Technical Auditor  
**Ngày kiểm toán:** 2026-12-02  
**Mốc đối chiếu:** Nhánh `main` tại thời điểm kiểm toán `2026-12-02` (mã nguồn `hirify-backend/`, `hirify-ml/`, `dataset/` và `HIRIFY_TEST_REPORT_FINAL/` giữ nguyên từ commit `ae5a057` qua commit tài liệu `5abc997`).  
**Phạm vi:** Toàn bộ các module AI, LLM, Machine Learning, Heuristic Scanner và Xác minh doanh nghiệp trong `hirify-backend/`, `hirify-ml/`, `dataset/`, `docs/verification/` và `HIRIFY_TEST_REPORT_FINAL/`.  
**Nguyên tắc:** Chỉ khẳng định những gì quan sát trực tiếp trong source code và báo cáo thực tế; phân biệt rõ mô hình tự huấn luyện, mô hình pretrained, dịch vụ API bên ngoài, rule-based, heuristic và hệ thống Hybrid nhiều tín hiệu; không kết luận mô hình đã được đánh giá nếu không có bằng chứng.

---

## Bảng phân loại tổng quan 7 thành phần

| # | Thành phần | Bản chất kỹ thuật thực tế | Tự huấn luyện? | Pretrained? | API AI ngoài? | Rule / Heuristic? | Weights/Dataset ML trong repo? | Đang được gọi trong luồng nghiệp vụ? |
|---|---|---|---|---|---|---|---|---|
| 1 | **CV Parsing** | Trích xuất PDF (PDFBox/Tika) + **Dịch vụ API ngoài** (Gemini) + **Rule-based fallback** | Không | Không trực tiếp | Có (Gemini REST) | Có (Regex fallback) | Không (có 20 CV PDF test nghiệp vụ ở `dataset/`) | **Có** (khi upload CV hoặc gọi `/parse`, `/auto-fill-from-cv`) |
| 2 | **Job Matching** | **Heuristic có trọng số** (`50/20/15/10/5`) + **Dịch vụ API ngoài** tùy chọn (Gemini trong `BOTH`/`LLM_PROMPTING`) | Không | Không trực tiếp | Có (Gemini REST tùy cấu hình) | Có (Heuristic 5 tiêu chí) | Không (có 30 ca gợi ý ở `dataset/`, chưa đối chiếu tự động qua API thật) | **Có** (cho Candidate & Recruiter) |
| 3 | **Chatbot AI** | **Dịch vụ API ngoài** (Gemini chính + OpenAI fallback) + Sliding window 8 tin + Redis rate limiter | Không | Không trực tiếp | Có (Gemini / OpenAI) | Có (lọc XML tag injection & rate limit) | Không | **Có** (`/api/v1/chat/*`, SSE & JSON) |
| 4 | **Job Moderation (`hirify-ml/`)** | **Khung tự huấn luyện trên mô hình pretrained** (`vinai/phobert-base-v2`) qua FastAPI `v0.1.0` | Khung `train.py` tự fine-tune (chưa có bằng chứng đã train) | Có (`vinai/phobert-base-v2`) | Không (HTTP nội bộ `:8091`) | Có (`SUSPICIOUS_REGEX` trong `smart_slice_text`) | **Không** (không có checkpoint, không có CSV nhãn) | **Tắt mặc định** (`ML_MODERATION_ENABLED=false`) và bị bỏ qua nếu bật Hybrid |
| 5 | **Hybrid Moderation** | **Hệ thống Hybrid kết hợp nhiều tín hiệu**: Outbox PostgreSQL + Dịch vụ ML ngoài repo (`FacebookAI/xlm-roberta-base` Sliding Window `256` token) + **Rule-based** `R01–R06` + `SecurityTransformerScannerService` + `CompanyVerificationService` | Dịch vụ v3 ngoài repo (`step 9.3`) dùng checkpoint fine-tune trên tiếng Anh | Có (`xlm-roberta-base`) | Gọi HTTP nội bộ `:8001/v3/analyze` (ngoài repo) | Có (`R01–R06` + Scanner + Policy priority) | **Không** (weights & code ML v3 nằm ngoài repo; không có số liệu eval ML trong repo) | **Tắt mặc định** (`ML_HYBRID_ENABLED=false`, `automatic-enabled=false`); chỉ chạy khi bật cờ & chạy dịch vụ `:8001` |
| 6 | **Security Scanner** | **Heuristic / Rule-based Scanner** (tên class có chữ `Transformer` nhưng không dùng mô hình Transformer) | Không | Không | Không | **Có (100% Regex + Magic Bytes)** | Không | **Có** (chạy đồng bộ khi upload CV và tạo/sửa tin tuyển dụng) |
| 7 | **Company Verification** | **Rule-based / Logic đối chiếu dữ liệu** (`R07` nhất quán nội bộ & `R08` lookalike/homoglyph/Levenshtein) | Không | Không | Không | **Có (100% logic & chuỗi)** | Không (mặc định `CompanyReferenceSource` rỗng `NONE`) | **Có** (Admin gọi qua Drawer `GET/POST .../company-verification`) |

---

## Phân tích chi tiết từng thành phần

### 1. CV Parsing (Trích xuất & Phân tích CV)

- **Mục đích:** Đọc văn bản thô từ tệp CV PDF và bóc tách thành dữ liệu có cấu trúc để ứng viên xem trước hoặc tự động điền hồ sơ (`CandidateInfo`).
- **Input & Output:**
  - *Input:* Tệp PDF tải lên (`MultipartFile` / `InputStream`, tối đa 5 MB) hoặc `extractedText` (tối đa `5.000` ký tự đầu gửi Gemini).
  - *Output:* `CvParsedDataResponse` (`fullName`, `email`, `phoneNumber`, `location`, `desiredPosition`, `headline`, `summary`, `experienceYears`, `extractedSkills`/`skills`, `suggestedCategory`, `education`, `workExperience`).
- **Quy trình xử lý:**
  1. `CvExtractorServiceImpl.extractText`: Dùng Apache PDFBox (`PDDocument` + `PDFTextStripper`, `sortByPosition=true`) trước, fallback sang Apache Tika, sau đó `normalizeText` (chuẩn hóa Unicode NFC, xóa zero-width/BOM/control chars, gộp khoảng trắng/dòng trống).
  2. `CvParsingServiceImpl.parseCvText`: Kiểm tra `CV_CACHE` (`ConcurrentHashMap` theo `hashCode()` của text); nếu rỗng `GEMINI_API_KEY` thì **trả `CvParsedDataResponse` rỗng ngay** (không chạy rule-based fallback); nếu có key thì gọi tuần tự chuỗi model Gemini (`gemini-3.5-flash-lite`, fallback `gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite`, `temperature=0.1`, `maxOutputTokens=1200`), parse & chuẩn hóa JSON (`validateAndNormalizeResponse`); nếu mọi model Gemini thất bại mới chạy `parseWithRuleBasedFallback` (regex tìm email, SĐT, 3 thành phố lớn, kinh nghiệm, và 26 kỹ năng cố định).
- **File code, Class & Method:**
  - `CvExtractorServiceImpl.java` (`hirify-backend`): `extractText`, `normalizeText`.
  - `CvParsingServiceImpl.java` (`hirify-backend`): `parseCvText`, `callGeminiApi`, `validateAndNormalizeResponse`, `parseWithRuleBasedFallback`.
  - `CandidateServiceImpl.java` (`hirify-backend`): `uploadResume` (luồng `@Async` trên `cvParsingExecutor`), `parseResumeById`, `autoFillProfileFromCv`.
- **Phân loại & Trạng thái mô hình / dữ liệu / đánh giá:**
  - API ngoài: `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`.
  - Không phải mô hình tự huấn luyện, không dùng pretrained weights cục bộ, kết hợp rule-based fallback khi API lỗi.
  - Dataset: Có 20 CV PDF mẫu ở `dataset/cvs/pdf/`, nhưng **chưa có kết quả đánh giá định lượng độ chính xác parse trên 20 CV này** (chỉ có unit test `CvExtractorServiceImplTest`, `CvParsingServiceImplTest` và 1 ca E2E `LIVE-CV` với PDF tổng hợp trong `P27E_REPORT.md`).
  - **Đang gọi trong nghiệp vụ:** Có (`POST /api/v1/candidate/resumes/upload`, `POST /resumes/{id}/parse`, `POST /profile/auto-fill-from-cv/{resumeId}`); lưu ý `DEF-01` còn mở ở luồng async sau upload.

---

### 2. Job Matching (Gợi ý Việc làm & Ứng viên)

- **Mục đích:** Xếp hạng danh sách tin tuyển dụng `PUBLISHED` phù hợp với ứng viên, và xếp hạng danh sách ứng viên **đã nộp đơn** phù hợp với công ty/tin của nhà tuyển dụng.
- **Input & Output:**
  - *Input:* `CandidateInfo` (kỹ năng, địa điểm, `desiredPosition`/`headline`, `summary`, `experienceYears`) và `Job` (`skills`, `location`, `title`, `description`, `requirements`, `minSalary`, `maxSalary`, `level`).
  - *Output:* `JobRecommendationResponse` (`job`, `matchScore` `0..100`, `reasons`, và 5 điểm thành phần `skillMatchScore`, `locationMatchScore`, `titleCategoryMatchScore`, `salaryMatchScore`, `experienceMatchScore`) hoặc `CandidateRecommendationResponse`.
- **Quy trình xử lý:**
  1. **Tầng 1 — Hybrid Heuristics 5 tiêu chí (`calculateMatchingByHybrid`):**
     - Kỹ năng (`50%`): giao tập kỹ năng chuẩn hóa `matchedCount / totalRequired * 100` (hoặc quét tên kỹ năng trong text nếu Job không gắn tag; `30.0` nếu ứng viên chưa có kỹ năng).
     - Địa điểm (`20%`): khớp chuỗi/bao hàm `100.0`, Remote `90.0`, khác tỉnh `30.0`, thiếu dữ liệu `50/60`.
     - Vị trí/Ngữ cảnh (`15%`): trung bình cộng điểm so khớp `desiredPosition`/`headline` với `job.title` (`100/85/65/40`) và `evaluateContextScoreFast` (overlap từ >3 ký tự giữa `summary` và `description`).
     - Mức lương (`10%`): `100.0` nếu job có đủ min+max, `95.0` nếu chỉ có min, `85.0` nếu thỏa thuận *(không đối chiếu với lương kỳ vọng của ứng viên)*.
     - Kinh nghiệm (`5%`): ma trận so sánh `experienceYears` với `job.level` (`INTERN/FRESHER`, `JUNIOR`, `MIDDLE`, `SENIOR/LEAD/MANAGER/ARCHITECT`).
     - Cache kết quả qua `BoundedTtlCache` (tối đa `5.000` phần tử, TTL `3 giờ`), khóa theo timestamp cập nhật của Candidate và Job.
  2. **Tầng 2 — Làm giàu LLM (`AI_MATCHING_STRATEGY=BOTH` mặc định):** Chạy song song trên `aiMatchingExecutor` (timeout `2.500 ms`) cho trang kết quả đã phân trang; gọi Gemini (`temperature=0.2`, `maxOutputTokens=1200`) chấm lại 5 điểm thành phần & sinh `matchReasons`, sau đó `combineMatchingResults` lấy trung bình cộng `(hybrid + llm) / 2.0` cho từng tiêu chí và tính lại tổng có trọng số; timeout hoặc thiếu key thì trả Tầng 1.
  3. **Phía Recruiter (`getRecommendedCandidatesForJob`):** Chỉ chấm các ứng viên đã nộp vào công ty/job bằng Tầng 1 (`calculateMatchingByHybrid`).
- **File code, Class & Method:** `AiJobMatchingServiceImpl.java` (`getRecommendedJobs`, `getJobMatchDetail`, `getRecommendedCandidatesForJob`, `calculateMatchingByHybrid`, `calculateMatchingByLlmPrompting`, `combineMatchingResults`), `JobRecommendationController.java`, `RecruiterController.java` (`hirify-backend`).
- **Phân loại & Trạng thái mô hình / dữ liệu / đánh giá:**
  - Kết hợp **Heuristic có trọng số** + **API LLM ngoài** (Gemini, tùy chọn). Không tự huấn luyện, không dùng pretrained local.
  - Dataset: Có 30 ca test ở `dataset/recommendations/recommendation_test_cases.*` (nhưng lệch số liệu với bảng minh họa trong `THESIS_DATASET_REPORT.md`, và **chưa có kết quả chạy 30 ca này qua backend API thật**). Có unit test (`AiJobMatchingServiceImplTest`, `JobRecommendationControllerTest`) và 1 cặp mẫu `LIVE-MATCH` (baseline `60` vs Gemini `69`) trong `P27E_REPORT.md`.
  - **Đang gọi trong nghiệp vụ:** Có (`/api/v1/recommendations`, `/api/v1/candidate/recommendations`, `/api/v1/recruiter/companies/{companyId}/[jobs/{jobId}/]recommended-candidates`).

---

### 3. Chatbot AI (Trợ lý Hội thoại đa vai trò)

- **Mục đích:** Tư vấn nghề nghiệp cho Ứng viên, hỗ trợ soạn JD/phỏng vấn cho Nhà tuyển dụng và hỗ trợ tiêu chí vận hành cho Quản trị viên.
- **Input & Output:**
  - *Input:* `message` (tối đa `2.000` ký tự), `sessionId` tùy chọn, danh tính và vai trò người dùng.
  - *Output:* Luồng SSE (`event: meta`, `chunk`, `done`, `error`) qua `/chat/stream` hoặc JSON `{reply, sessionId}` qua `/chat/message`; lưu `ChatSession` và `ChatMessage` (kèm feedback `GOOD`/`BAD`).
- **Quy trình xử lý:**
  1. `ChatRateLimiterServiceImpl.checkChatRateLimit`: Sliding window trên Redis Lua script (`10` req/`60s` theo user, `20` req/`60s` theo IP), tự fallback in-memory khi Redis gián đoạn.
  2. `GeminiChatService`: Loại bỏ XML delimiter tags (`XML_DELIMITER_TAG_PATTERN`) -> xây dựng system prompt theo vai trò (Ứng viên: thông tin hồ sơ + kỹ năng; Recruiter: thông tin công ty đã duyệt + 3 job gần nhất; Admin: họ tên; **không** nạp danh sách job công khai hay `extractedText` của CV vào prompt ứng viên) -> cắt 8 tin nhắn gần nhất (`SLIDING_WINDOW_SIZE = 8`) -> gọi Gemini streaming/JSON (`gemini-3.5-flash-lite` + fallbacks) kèm cơ chế continuation khi bị cắt giữa chừng -> fallback OpenAI (`https://api.openai.com/v1/chat/completions`, `gpt-3.5-turbo`) nếu có `OPENAI_API_KEY`.
- **File code, Class & Method:** `GeminiChatService.java`, `ChatPersistenceServiceImpl.java`, `ChatRateLimiterServiceImpl.java`, `ChatbotController.java` (`hirify-backend`).
- **Phân loại & Trạng thái mô hình / dữ liệu / đánh giá:**
  - **Dịch vụ API ngoài** (Gemini chính, OpenAI fallback) + rule-based bảo mật prompt & rate limit. Không tự huấn luyện, không pretrained local, không dùng RAG/vector DB.
  - Kiểm thử: Có unit test (`GeminiChatServiceTest`, `ChatPersistenceServiceImplTest`, `ChatRateLimiterServiceImplTest`) và E2E live Gemini (`LIVE-CHAT`, `LIVE-STREAM`). Nhánh OpenAI **chưa xác minh live** (`BLOCKED` do thiếu key), `TC-CHAT-12` còn mở ở `BLK-03`.
  - **Đang gọi trong nghiệp vụ:** Có (`/api/v1/chat/**` cho Candidate và Recruiter trên UI; Admin backend cho phép nhưng UI chưa mở route `/admin/ai`).

---

### 4. Job Moderation (`hirify-ml/` + `JobModerationGatewayImpl`)

- **Mục đích:** Dịch vụ phân loại văn bản tin tuyển dụng thành 3 nhãn (`SAFE`, `SUSPICIOUS`, `SCAM`) được thiết kế làm gateway đồng bộ cũ khi đăng/sửa tin.
- **Input & Output:**
  - *Input:* JSON `{"text": "..."}` (`3..20.000` ký tự), header `x-api-key`.
  - *Output:* `PredictResponse` (`label`, `confidence`, `scores`, `model_version`) hoặc HTTP `503` nếu thiếu checkpoint.
- **Quy trình xử lý:**
  - Phía Java: `JobServiceImpl.assess()` chỉ gọi `JobModerationGatewayImpl.checkJob()` khi `!hybridModerationEnabled && jobModerationGateway != null` (timeout `2000ms` tới `http://127.0.0.1:8091/v1/moderation/jobs`). Nếu trả `SCAM` với `confidence >= 0.80` -> `MALICIOUS`, `SUSPICIOUS` -> giữ ở mức nghi ngờ; lỗi/503 -> giữ kết quả scanner heuristic.
  - Phía Python (`hirify-ml/`): `smart_slice_text` (`max_chars=2400`: `40%` đầu + `25%` đoạn khớp `SUSPICIOUS_REGEX` + `35%` cuối) -> tokenize `MAX_TOKENS=512` -> suy luận `AutoModelForSequenceClassification` (`load_classifier`). Khung huấn luyện nằm ở `train.py` dùng `vinai/phobert-base-v2`.
- **File code, Class & Method:** `JobModerationGatewayImpl.java` (`hirify-backend`), `hirify-ml/app/main.py`, `hirify-ml/app/classifier.py`, `hirify-ml/train.py`.
- **Phân loại & Trạng thái mô hình / dữ liệu / đánh giá:**
  - Là **khung tự huấn luyện trên mô hình pretrained (`vinai/phobert-base-v2`)** kết hợp regex trích đoạn (`SUSPICIOUS_REGEX`), nhưng **không có dataset CSV gắn nhãn**, **không có model weights/checkpoint** trong repo, chưa cài đặt word segmentation cho PhoBERT và **chưa có bất kỳ kết quả đánh giá thực nghiệm nào** (9/9 pytest chỉ test API contract `503/401/422`, `smart_slice_text`, và mock `classify_text`).
  - **Đang gọi trong nghiệp vụ?** **Không mặc định** (`ML_MODERATION_ENABLED=false`) và bị bỏ qua khi bật Hybrid.

---

### 5. Hybrid Moderation (Hệ thống kiểm duyệt kết hợp + Outbox Queue)

- **Mục đích:** Cung cấp tín hiệu ưu tiên kiểm duyệt (`HIGH`, `ELEVATED`, `STANDARD`) cho Admin bằng cách kết hợp mô hình ML đa ngữ, bộ luật từ khóa tiếng Việt, quét bảo mật kỹ thuật và xác minh doanh nghiệp — luôn giữ quyền quyết định cho con người (`manualReviewRequired=true`, `automatedActionAllowed=false`).
- **Input & Output:**
  - *Input:* Nội dung chuẩn hóa `title + "\n" + description + "\n" + requirements + "\n" + benefits` (`3..20.000` ký tự) và SHA-256 `content_hash`.
  - *Output:* `HybridModerationService.View` gồm `Assessment` (`mlScore`, `mlSignal`, `windowCount`, `originalTokenCount`, `coveredContentTokens`, `fullContentCovered`, `ModelInfo`, `ruleHits` `R01–R06`, `reviewPriority`, `priorityReasons`) và trạng thái hàng đợi `Automation`.
- **Quy trình xử lý:**
  1. `JobServiceImpl` gọi `HybridModerationQueue.enqueue()` chung transaction lưu tin vào bảng `job_moderation_tasks`.
  2. `HybridModerationWorker` claim tác vụ qua `FOR UPDATE SKIP LOCKED` (lease `120s`, tối đa `3` lần thử, exponential backoff `10s`) rồi gọi `HybridModerationClient.analyze()` tới `http://127.0.0.1:8001/v3/analyze` (`connectTimeout=2s`, `readTimeout=30s`).
  3. `HybridModerationClient.parse()` kiểm tra chặt hợp đồng `0.3.0`: `FacebookAI/xlm-roberta-base`, `max_length=256`, `full_content_covered=true`, `score_type=weighted_softmax_uncalibrated`, `scope=EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`, `manual_review_required=true`, `automated_action_allowed=false`.
  4. Lưu kết quả vào `job_moderation_assessments`; nếu timeout/lỗi JSON/thay đổi hash giữa chừng thì lưu `UNAVAILABLE` hoặc `STALE`, tuyệt đối không sinh điểm giả.
- **File code, Class & Method:** `HybridModerationClient.java`, `HybridModerationService.java`, `HybridModerationQueue.java`, `HybridModerationWorker.java`, `HybridModerationQueryService.java`, `AdminHybridModerationController.java` (`hirify-backend`).
- **Phân loại & Trạng thái mô hình / dữ liệu / đánh giá:**
  - Là **Hệ thống Hybrid kết hợp nhiều tín hiệu** (dịch vụ ML XLM-R + rule-based `R01–R06` + `R07–R08` + heuristic scanner + human-in-the-loop).
  - **Khoảng trống trọng yếu:** Mã nguồn dịch vụ FastAPI v3 (`hirify_step9_3`), dữ liệu huấn luyện tiếng Anh và checkpoint weights (`best_epoch=3`) **đều nằm ngoài repository**; trong repo **không có số liệu đánh giá mô hình ML** (Accuracy, Precision, Recall, F1, PR-AUC), và chưa được kiểm định trên tập dữ liệu tiếng Việt (`EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`). Các báo cáo `ML_HYBRID_*.md` chỉ là kiểm thử tích hợp phần mềm.
  - **Đang gọi trong nghiệp vụ:** Mặc định tắt (`ML_HYBRID_ENABLED=false`, `ML_HYBRID_AUTOMATIC_ENABLED=false`); khi bật cờ và chạy dịch vụ `:8001` thì chạy tự động khi tạo/sửa/mở lại tin và qua Admin Drawer.

---

### 6. Security Scanner (`SecurityTransformerScannerService`)

- **Mục đích:** Quét nội dung CV PDF tải lên và nội dung tin tuyển dụng để chặn các mối đe dọa bảo mật kỹ thuật hoặc gắn cờ nghi vấn.
- **Input & Output:**
  - *Input:* `textContent` và mảng `byte[] fileBytes` (tùy chọn).
  - *Output:* `SecurityResult(SecurityRiskLevel riskLevel, double score, String details)` với 3 mức `SAFE` (`<=0.40`), `SUSPICIOUS` (`>0.40..0.80`), `MALICIOUS` (`>0.80`).
- **Quy trình xử lý:**
  - `checkFileMagicBytes`: Kiểm tra header tệp thực thi giả mạo PDF (`MZ` `0.99`, `ELF` `0.99`, `Mach-O` `0.99`, `#!` `0.95`).
  - `normalizeText` (NFC, xóa zero-width/control chars) -> quét regex `SCRIPT_XSS_PATTERN` (`0.95`), `PROMPT_INJECTION_PATTERN` (`0.92`), `checkBase64Smuggling` (giải mã chuỗi Base64 >= 28 ký tự và quét lại -> `0.92`), `SQL_COMMAND_INJECTION_PATTERN` (`0.85`).
  - Với spam/từ khóa tuyển dụng: `scanContent` (`false`) chấm `SPAM_PHISHING_PATTERN` ở mức `0.85` (`MALICIOUS`); còn `scanJobForHybrid` (`true`, dùng khi bật Hybrid) hạ `SPAM_PHISHING_PATTERN` / `RECRUITMENT_CUE_PATTERN` (*thu phí, đặt cọc, ký quỹ, nạp tiền, việc nhẹ lương cao*) xuống `0.60` (`SUSPICIOUS`) để chuyển sang Admin duyệt thay vì từ chối tự động.
- **File code, Class & Method:** `SecurityTransformerScannerService.java` (`hirify-backend`) (`scanContent`, `scanJobForHybrid`, `scan`, `checkBase64Smuggling`, `checkFileMagicBytes`).
- **Phân loại & Trạng thái:** **100% Rule-based / Heuristic Scanner** (không dùng mô hình Transformer, không tự huấn luyện, không gọi API ngoài, không có checkpoint hay dataset ML). Có unit test (`SecurityTransformerScannerServiceTest`, `HybridScannerPolicyTest`) và **đang chạy mặc định** trong luồng upload CV & đăng/sửa tin.

---

### 7. Company Verification (`R07` & `R08`)

- **Mục đích:** Hỗ trợ Admin đánh giá tính nhất quán giữa hồ sơ doanh nghiệp với HR đại diện (`R07`) và dấu hiệu mạo danh tên miền (`R08`) mà không thay đổi điểm XLM-R hay tự động duyệt/từ chối tin.
- **Input & Output:**
  - *Input:* `Job`, `Company`, danh sách `CompanyRecruiter` kèm `User`, và `CompanyReferenceSource`.
  - *Output:* `CompanyVerificationResult` gồm trạng thái `R07`, `R08` (`NO_CONFLICT_FOUND`, `NEEDS_REVIEW`, `INSUFFICIENT_DATA`, `NOT_EVALUATED`), danh sách findings, `contextFingerprint` (SHA-256) và danh sách thành viên HR.
- **Quy trình xử lý:**
  - `R07` (`company-consistency-0.1.0`): Kiểm tra doanh nghiệp có `CompanyRecruiter` trạng thái `APPROVED` và `User.isActive == true`, chuẩn hóa tên miền (`IDN.toASCII` / public suffix `.com.vn`, `.co.uk`...), đối chiếu domain `company.website` với email HR (bỏ qua 19 domain webmail cá nhân miễn phí như `gmail.com`, `outlook.com`, `yahoo.com` để không gắn cờ nhầm).
  - `R08` (`impersonation-risk-0.1.0`): Chỉ đánh giá khi `CompanyReferenceSource` có dữ liệu tham chiếu; phát hiện lookalike/homoglyph IDN, khoảng cách Levenshtein hoặc hậu tố tuyển dụng (`-careers`, `-jobs`, `-tuyendung`...). Mặc định `ConfiguredCompanyReferenceSource` trả danh sách rỗng (`referenceSource = "NONE"`), nên `R08` trả `NOT_EVALUATED`.
  - Cache kết quả 15 phút (tối đa 1.000 mục) và kiểm tra đổi dữ liệu qua `contextFingerprint` SHA-256.
- **File code, Class & Method:** `CompanyVerificationService.java` (`verifyJob`, `refreshJobVerification`, `evaluateContext`), `CompanyReferenceSource.java` (`hirify-backend`).
- **Phân loại & Trạng thái:** **100% Rule-based / Logic đối chiếu nội bộ** (không dùng ML, không crawl web ngoài). Đã có unit test (`CompanyVerificationServiceTest` 9/9, `AdminCompanyVerificationControllerTest` 2/2) + Playwright E2E, và **đang được gọi** từ Admin Drawer (`GET/POST /api/v1/admin/moderation/jobs/{jobId}/company-verification*`).
