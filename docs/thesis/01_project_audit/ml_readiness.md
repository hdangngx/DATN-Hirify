# Báo cáo Đánh giá Khả năng Hoàn thiện & Khôi phục Thực nghiệm ML — Đồ án Hirify (`ml_readiness.md`)

**Vai trò thực hiện:** Technical Auditor  
**Ngày kiểm tra:** 2026-12-02  
**Phạm vi kiểm tra:** Toàn bộ workspace hiện tại (`hirify-ml/`, `hirify-backend/`, `dataset/`, `docs/`, `HIRIFY_TEST_REPORT_FINAL/`) và toàn bộ lịch sử Git trên mọi nhánh (`708` đường dẫn lịch sử qua các nhánh local/remote).  
**Quy ước phân loại trạng thái:**
- **Có bằng chứng đầy đủ:** Thành phần tồn tại trực tiếp trong mã nguồn, cấu hình, báo cáo hoặc lịch sử Git của repository hiện tại và đã được kiểm chứng.
- **Có thể khôi phục:** Không nằm trong repository hiện tại, nhưng có dấu vết tham chiếu rõ ràng tới môi trường/thư mục của thành viên thực hiện hoặc có thể phục hồi nếu thu thập lại đúng nguồn ngoài repo.
- **Chưa tìm thấy:** Đã quét toàn bộ cây thư mục và toàn bộ lịch sử Git nhưng không tồn tại tệp nguồn, dữ liệu hoặc kết quả tương ứng.
- **Cần hỏi người phụ trách hoặc GVHD:** Cần quyết định về phạm vi học thuật của đồ án hoặc cần thành viên nhóm cung cấp lại artifact lưu bên ngoài repository.

**Nguyên tắc:** Không tự tạo dataset, không huấn luyện mô hình, không tự tạo kết quả đánh giá và không chỉnh sửa source code.

---

## 1. Bảng tổng hợp khả năng khôi phục và trạng thái 8 câu hỏi trọng tâm

| # | Nội dung kiểm tra | Phân loại trạng thái | Tóm tắt bằng chứng thực tế |
|---|---|---|---|
| **1** | Có tìm được source code huấn luyện **XLM-R v3** (`hirify_step9_3`) không? | **Chưa tìm thấy** *(trong repo)* / **Có thể khôi phục** *(từ máy tác giả — **Cần hỏi người phụ trách**)* | Toàn bộ `708` đường dẫn trong lịch sử Git và cây thư mục hiện tại **không có** code Python hay script train của XLM-R v3. Chỉ tìm thấy tham chiếu đường dẫn ngoài repo `HỌC MÁY/outputs/step9_3_clean/hirify_step9_3` trong `docs/verification/ML_HYBRID_INTEGRATION_REPORT.md` và hợp đồng JSON tại `HybridModerationClient.java`. *(Lưu ý: code huấn luyện **Có bằng chứng đầy đủ** trong repo là scaffold PhoBERT ở `hirify-ml/train.py`, không phải XLM-R v3.)* |
| **2** | Có tìm được model weights / **checkpoint** không? | **Chưa tìm thấy** *(trong repo)* / **Có thể khôi phục** *(nếu tác giả còn giữ `hirify_step9_3`)* | Quét toàn bộ workspace và toàn bộ nhánh Git không có tệp `.pt`, `.bin`, `.safetensors`, `.ckpt`, `.onnx`, `.h5`, `.pkl`, `.joblib` nào. `hirify-ml/` trả HTTP `503` khi `HIRIFY_ML_MODEL_DIR` trống. |
| **3** | Có tìm được **dataset huấn luyện và nhãn** (`SAFE`/`SUSPICIOUS`/`SCAM`) không? | **Chưa tìm thấy** / **Cần hỏi người phụ trách hoặc GVHD** | Không có file CSV/JSONL gắn nhãn kiểm duyệt tin tuyển dụng nào trong repo và lịch sử Git (`hirify-ml/data/README.md` dòng 28 xác nhận không kèm dataset; `dataset/` chỉ chứa dữ liệu nghiệp vụ hợp pháp & gợi ý; commit cũ `748d011` trong `hirify-backend/db/seed/raw/` chỉ là seed tiếng Anh JobSelect/resumes/skill2vec). |
| **4** | Có tìm được **train/validation/test split** không? | **Chưa tìm thấy** / **Cần hỏi người phụ trách** | Không có bảng hay tệp chia tập nào cho XLM-R v3 hoặc PhoBERT. Chỉ thấy từ khóa trường `threshold_from_english_validation` trong `hybrid-response.json` (cho thấy đã có tập validation tiếng Anh ngoài repo) và hàm kiểm tra 3 giá trị `split` trong `hirify-ml/train.py`. |
| **5** | Có tìm được kết quả **Precision, Recall, F1, Confusion Matrix** không? | **Chưa tìm thấy** / **Cần hỏi người phụ trách** | Không có tệp `evaluation.json` hay bảng chỉ số đánh giá chất lượng dự đoán ML nào trong workspace, `docs/verification/` hoặc `HIRIFY_TEST_REPORT_FINAL/`. Chỉ có code tính `classification_report` + `confusion_matrix` bên trong `hirify-ml/train.py` (chưa từng chạy trên dữ liệu thật trong repo). |
| **6** | Bộ **30 ca gợi ý** và **20 CV PDF** thực sự phục vụ chức năng nào? | **Có bằng chứng đầy đủ** | Thuộc bộ dữ liệu nghiệp vụ/trình diễn mô tả trong `dataset/reports/THESIS_DATASET_REPORT.md`: **20 CV PDF** (`dataset/cvs/pdf/` + DOCX + `cv_data_mapping.json`) phục vụ đồng bộ hồ sơ ứng viên, xem file PDF (`uploads/resumes/`) & tiềm năng test **CV Parsing**; **30 ca gợi ý** (`dataset/recommendations/`) phục vụ minh họa/kiểm thử thuật toán **Job Matching (`50/20/15/10/5`)** — **không phải** dữ liệu huấn luyện/đánh giá bài toán ML kiểm duyệt tin tuyển dụng. |
| **7** | Có thể **tái lập thực nghiệm** nguyên trạng hiện tại hay không? | **Chưa tìm thấy** điều kiện tái lập XLM-R v3 từ repo; nhánh PhoBERT chỉ tái lập được **sau khi có dữ liệu mới** | Không thể tái lập XLM-R v3 chỉ từ repository vì thiếu mã nguồn `hirify_step9_3`, checkpoint và dataset gốc. Không thể tái lập trực tiếp `hirify-ml/` (PhoBERT) vì thiếu dữ liệu có nhãn và checkpoint. |
| **8** | Cần chuẩn bị những gì để **thực nghiệm mới** (nếu không khôi phục được bản cũ)? | **Cần hỏi người phụ trách hoặc GVHD** *(chốt hướng đi trước khi làm)* | Chuẩn bị bộ dữ liệu có nhãn kiểm duyệt chuẩn hóa, hoàn thiện tiền xử lý (tách từ tiếng Việt nếu dùng PhoBERT), chạy baseline đối chứng (`TF-IDF + Logistic Regression`) + Transformer trên cùng bộ chia chống rò rỉ dữ liệu, xuất `evaluation.json`, và xử lý `DEF-03` + `BLK-01`. |

---

## 2. Phân tích chi tiết từng thành phần liên quan đến thực nghiệm ML

### 2.1. Hiện trạng `BLK-01` (`HIRIFY_TEST_REPORT_FINAL/06_Retest_and_Release_Checklist.md`)
- **Trạng thái:** **Có bằng chứng đầy đủ** về mô tả blocker, nhưng **Cần hỏi người phụ trách** vì có sự lệch hợp đồng kỹ thuật giữa hai nhánh ML trong mô tả của chính checklist:
  - Dòng 11 của `06_Retest_and_Release_Checklist.md` viết: *"Đưa checkpoint PhoBERT vào `hirify-ml/artifacts/`, bật `uvicorn app.main:app --port 8001` và chạy lại toàn bộ `HybridAutomationPostgresIntegrationTest` + `HybridModerationPostgresIntegrationTest` trên `jobportal_ml_test`."*
  - **Phát hiện đối chiếu từ mã nguồn:**
    1. `hirify-ml/app/main.py` chỉ khai báo endpoint **`POST /v1/moderation/jobs`** (với `HIRIFY_ML_MODEL_DIR`, không có thư mục `artifacts/` nào trong `hirify-ml/`).
    2. Trong khi đó, cả `HybridAutomationPostgresIntegrationTest` và `HybridModerationPostgresIntegrationTest` đều gọi qua `HybridModerationClient` tới **`POST http://127.0.0.1:8001/v3/analyze`** và kiểm tra chặt hợp đồng `0.3.0` (`FacebookAI/xlm-roberta-base`, `max_length=256`, `full_content_covered=true`, `rules` `R01–R06`, `scope=EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`).
    3. Ngoài ra `hirify-ml/requirements.txt` còn `DEF-03` chưa ghim `httpx<0.28.0` khi chạy trên Python global.
  - **Hệ quả:** Ngay cả khi có checkpoint PhoBERT đặt vào `hirify-ml/`, việc chạy `uvicorn app.main:app --port 8001` từ `hirify-ml/` hiện tại **vẫn chưa thể làm pass `HybridModerationPostgresIntegrationTest` / `HybridAutomationPostgresIntegrationTest`** nếu không chạy dịch vụ v3 `/v3/analyze` hoặc viết adapter đồng bộ hợp đồng giữa backend và `hirify-ml/`.

### 2.2. Dấu vết của `hirify_step9_3` và XLM-R Hybrid v3
- **Chưa tìm thấy trong repository & Git:** Đã kiểm tra toàn bộ `708` đường dẫn qua mọi nhánh (bao gồm `main`, `feature/ml-hybrid-moderation`, `feature/ai-content-moderation`, `feature/ai-rag-integration`, `feature/ai-service`, v.v.) và không có bất kỳ file nguồn Python, file cấu hình hay weights nào của `hirify_step9_3`.
- **Những gì Có bằng chứng đầy đủ (gián tiếp qua hợp đồng tích hợp) & Có thể khôi phục thông số mô tả:**
  - `docs/verification/ML_HYBRID_INTEGRATION_REPORT.md` (dòng 17, 20, 121, 134–136) ghi nhận dịch vụ chạy trên máy tác giả tại `127.0.0.1:8001`, mã nguồn đọc từ đường dẫn cục bộ ngoài repo `HỌC MÁY/outputs/step9_3_clean/hirify_step9_3`, và OpenAPI JSON (`/openapi.json`) + kết quả kiểm thử bước 9.4B lưu riêng trong thư mục backup cục bộ ngoài repository.
  - `hirify-backend/src/test/resources/hybrid-response.json` và `HybridModerationClient.java` bảo toàn đầy đủ đặc tả đầu ra của dịch vụ v3:
    - Model nền: `FacebookAI/xlm-roberta-base` (`base_revision: e73636d4f797dec63c3081bb6ed5c7b0bb3f2089`).
    - Tham số suy luận ghi trong `model_info`: `best_epoch: 3`, `max_length: 256`, `window_overlap_content_tokens: 64`, `special_tokens_per_window: 2`, `threshold_from_english_validation: 0.5122622847557068`, `score_type: "weighted_softmax_uncalibrated"`, `scope: "EXPLORATORY_EN_TRAINED_VI_UNVALIDATED"`, `device: "mps"`.
    - Luật đi kèm: `rule_version: "vi-text-rules-0.1.0"` (`R01–R06`), `priority_policy_version: "hybrid-queue-0.1.0"`, `manual_review_required: true`, `automated_action_allowed: false`.
- **Những gì không thể khôi phục nếu thiếu bản gốc `hirify_step9_3`:** Code huấn luyện XLM-R, tập dữ liệu tiếng Anh đã dùng, hàm loss/class weights, learning rate, batch size, seed, bảng chia train/val/test, và các chỉ số Precision/Recall/F1/PR-AUC/Confusion Matrix.

### 2.3. PhoBERT Training Scaffold (`hirify-ml/`)
- **Có bằng chứng đầy đủ về mã nguồn khung:**
  - `hirify-ml/train.py` (142 dòng): nhận `--data` CSV (`text,label,split` với 3 nhãn `SAFE`, `SUSPICIOUS`, `SCAM`), kiểm tra cả 3 tập khác rỗng và chặn trùng chuỗi chính xác (`exact duplicate`), cắt lát văn bản bằng `smart_slice_text(max_chars=2400)`, tokenize với `vinai/phobert-base-v2` (`MAX_TOKENS=512`), fine-tune bằng Hugging Face `Trainer` (`epochs=3.0`, `batch_size=8`, `eval_strategy="epoch"`, `save_strategy="epoch"`, `load_best_model_at_end=True`, `metric_for_best_model="eval_macro_f1"`, `seed=42`), dự đoán trên tập `test` và tự lưu `evaluation.json` (chứa `macro_f1`, `classification_report` gồm Precision/Recall/F1 từng lớp, `confusion_matrix`, `counts`) cùng checkpoint & tokenizer.
  - `hirify-ml/app/main.py` & `app/classifier.py`: API `v0.1.0` (`GET /health`, `POST /v1/moderation/jobs`) bảo vệ bởi `x-api-key`, trả HTTP `503` nếu không có checkpoint.
  - `hirify-ml/tests/`: 2 tệp (`test_dataset.py` 1 test trên 3 dòng CSV giả tạm, `test_service.py` 8 test kiểm tra HTTP `503`/`401`/`422`, `MAX_TOKENS==512`, `smart_slice_text`, và mock `classify_text`) đạt `9/9 PASS` trong `.venv` theo `05_Test_Evidence_Index.md`.
- **Những gì Chưa tìm thấy / Thiếu để chạy thật:**
  - Không có tệp dữ liệu `data/jobs-labelled.csv` hay bất kỳ CSV có nhãn nào.
  - Không có thư mục checkpoint (`models/job-moderation-phobert` hoặc `artifacts/`).
  - `hirify-ml/README.md` (dòng 42–45) xác nhận chưa cài đặt bước **tách từ tiếng Việt (Vietnamese word segmentation)** cho PhoBERT.
  - Trong `train.py` chưa thiết lập tường minh xử lý mất cân bằng lớp (`class_weight`), `learning_rate` (dùng mặc định của `TrainingArguments`), lọc near-duplicate hay tách tập chống rò rỉ theo công ty/nguồn.

### 2.4. Các thư mục `dataset/` hiện có và dữ liệu lịch sử trong Git
- **Có bằng chứng đầy đủ về vai trò thực tế của `dataset/`:**
  - Theo `dataset/reports/THESIS_DATASET_REPORT.md` và các tệp CSV/JSON thực tế trong `dataset/`:
    - `dataset/companies/` (`20` doanh nghiệp CNTT Việt Nam), `dataset/skills/` (`70` kỹ năng), `dataset/categories/` (`12` sub-category), `dataset/jobs/` (`53` tin tuyển dụng `PUBLISHED`, `provenance=OFFICIAL_VERIFIED`, không có cột nhãn ML lừa đảo), `dataset/candidates/` (`20` hồ sơ giả lập).
    - **20 CV PDF** (`dataset/cvs/pdf/` + `20` DOCX + `cv_data_mapping.json`): đồng bộ 1-1 với `20` hồ sơ ứng viên mẫu và bản sao trong `uploads/resumes/`, phục vụ luồng xem CV và có thể dùng làm mẫu đầu vào kiểm thử trích xuất/parse CV (`CvExtractorServiceImpl` / `CvParsingServiceImpl`, hiện mới test trích xuất `pypdf`/PDFBox chứ chưa có báo cáo độ chính xác parse trên cả 20 CV).
    - **30 ca gợi ý** (`dataset/recommendations/recommendation_test_cases.csv` & `.json`): chứa cặp `(candidate_id, job_id)` kèm điểm kỳ vọng theo công thức 5 tiêu chí `50/20/15/10/5` cho `AiJobMatchingServiceImpl` — **chỉ phục vụ chức năng Recommendation Engine**, hoàn toàn không dùng cho kiểm duyệt ML. *(Lưu ý: bảng minh họa trong `THESIS_DATASET_REPORT.md` như `TC_01=100%`, `TC_02=90%` hiện lệch với `recommendation_test_cases.json` ghi `TC_01=98`, `TC_02=79`, và chưa có kết quả chạy 30 ca qua API backend thật.)*
- **Lịch sử Git commit `748d011` (`hirify-backend/db/seed/raw/`):** Chứa `job_descriptions.csv` (2.459 dòng từ JobSelect tiếng Anh), `resumes.jsonl` (4.816 dòng từ datasetmaster tiếng Anh), `skill2vec_10K.csv` — toàn bộ là dữ liệu seed tuyển dụng tổng quát phục vụ điền DB ban đầu, **không có nhãn `SAFE`/`SUSPICIOUS`/`SCAM`**.

---

## 3. Kế hoạch chuẩn bị nếu cần thực nghiệm mới (và phân định việc cần hỏi)

### 3.1. Các câu hỏi cần chốt ngay với người phụ trách và GVHD
1. **Khả năng khôi phục `hirify_step9_3`:** Thành viên thực hiện bước 9.3–9.7 (`feature/ml-hybrid-moderation`) có còn giữ nguyên thư mục ngoài repo `HỌC MÁY/outputs/step9_3_clean/hirify_step9_3`, checkpoint XLM-R, bộ dữ liệu tiếng Anh đã dùng để train và thư mục backup cục bộ ngoài repository của các bước 9.4B–9.5 hay không?
2. **Định hướng phạm vi báo cáo của GVHD:**
   - **Lựa chọn A (Khôi phục hoặc thực nghiệm ML đầy đủ):** Bắt buộc phải đưa mã nguồn mô hình, bộ dữ liệu có nhãn, quy trình tách tập, kết quả huấn luyện & bảng đánh giá (`Precision`, `Recall`, `F1`, `PR-AUC`, `Confusion Matrix`) vào repository để trả lời 8 góp ý của GVHD cho bản báo cáo 44 trang.
   - **Lựa chọn B (Giữ phạm vi Kiến trúc Phần mềm & Tích hợp hệ thống):** Giữ nguyên trạng repo, mô tả hệ thống kiểm duyệt Hybrid ở mức **kiến trúc Outbox + Hợp đồng tích hợp + R01–R08 + Human-in-the-loop** với dịch vụ ML thử nghiệm ngoài repo (`EXPLORATORY_EN_TRAINED_VI_UNVALIDATED`), và khai báo `hirify-ml/` là khung mở rộng chưa huấn luyện.

### 3.2. Danh sách công việc chuẩn bị để thực nghiệm ML mới (theo Lựa chọn A)
Nếu không khôi phục được đầy đủ dữ liệu & kết quả đánh giá từ `hirify_step9_3` (hoặc muốn xây thực nghiệm tiếng Việt mới ngay trên `hirify-ml/`):
1. **Thống nhất nhánh mô hình và hợp đồng API (`BLK-01`):** Chọn một kiến trúc duy nhất để báo cáo và vận hành end-to-end: hoặc chạy XLM-R theo hợp đồng `/v3/analyze` (Sliding Window `256` token), hoặc hoàn thiện `hirify-ml/` (`vinai/phobert-base-v2`, `MAX_TOKENS=512`, `smart_slice_text`) kèm đồng bộ adapter/endpoint cho `HybridModerationClient`. Khắc phục `DEF-03` (`httpx<0.28.0`).
2. **Xây dựng bộ dữ liệu kiểm duyệt có nhãn (`text,label,split`):**
   - Tách biệt hoàn toàn với 53 tin tuyển dụng IT nghiệp vụ ở `dataset/jobs/` (tránh gán nhầm 53 tin web thành tập chuẩn ML nếu không qua quy trình gán nhãn/ẩn nhận dạng đồng nhất), tuân thủ bản quyền, ẩn PII và lưu provenance theo hợp đồng `hirify-ml/data/README.md`.
   - Ban hành hướng dẫn gán nhãn tường minh cho `SAFE`, `SUSPICIOUS`, `SCAM` (hoặc bài toán nhị phân nếu theo XLM-R), xử lý trường hợp phủ định (*"không thu phí"*), gán nhãn độc lập >= 2 người trên mẫu kiểm tra và báo cáo độ đồng thuận.
3. **Hoàn thiện tiền xử lý & chia tập chống rò rỉ dữ liệu:**
   - Chuẩn hóa Unicode NFC, loại nhiễu HTML/whitespace; bổ sung bước **tách từ tiếng Việt** nếu dùng PhoBERT; khử trùng lặp chính xác & gần đúng (`near-duplicate`) và chia `train / validation / test` theo công ty/nguồn (`company/source-aware split`), công bố bảng phân bố số mẫu theo từng nhãn trên cả 3 tập.
4. **Huấn luyện đối chứng & ghi nhận tham số đầy đủ:**
   - Chạy ít nhất 1 baseline cổ điển (`TF-IDF + Logistic Regression`) và 1 mô hình Transformer (`XLM-R` hoặc `PhoBERT`) trên cùng tập chia.
   - Ghi đầy đủ siêu tham số (`learning_rate`, `batch_size`, `epochs`, `max_length`, `stride/overlap`, `seed`, xử lý mất cân bằng lớp / hàm loss, cách chọn ngưỡng trên `validation`).
5. **Xuất và lưu trữ artifact đánh giá thực nghiệm (`evaluation.json`):**
   - Chạy đánh giá một lần trên tập `test` độc lập (bao gồm tập tiếng Việt riêng nếu mô hình train đa ngữ/tiếng Anh), lưu `Precision`, `Recall`, `F1` từng lớp, `Macro-F1`, `PR-AUC`, `Confusion Matrix`, và phân tích các ca `False Positive` / `False Negative` điển hình.
6. **Chạy lại tích hợp đầu-cuối (`BLK-01`) và thực nghiệm phần gợi ý/CV (nếu cần cho Chương 5):**
   - Bật `jobportal_ml_test` + dịch vụ ML thật ở `:8001` để chạy lại `HybridModerationPostgresIntegrationTest` và `HybridAutomationPostgresIntegrationTest`.
   - Độc lập với ML kiểm duyệt: chạy kiểm chứng thực tế `30` ca `dataset/recommendations/` qua `AiJobMatchingServiceImpl` (đối chiếu với sai lệch trong `THESIS_DATASET_REPORT.md`) và đánh giá độ chính xác parse trên `20` CV PDF của `dataset/cvs/pdf/`.
