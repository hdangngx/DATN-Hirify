# ML Hybrid Automation Report — bước 9.5

Ngày: 28/11/2026 (Asia/Ho_Chi_Minh). Branch `feature/ml-hybrid-moderation`, worktree `DATN-Hirify-ml-hybrid`. Hai commit nền `e956e1c` và `0697168` được giữ nguyên.

## Kết quả bàn giao

Đã triển khai PostgreSQL outbox bền vững và worker giới hạn đồng thời cho `createJob`, `updateJob`, `publishJob`/mở lại tin. Recruiter không chờ FastAPI. Admin giữ quyền quyết định; worker không cập nhật trạng thái nghiệp vụ tin tuyển dụng. GET/POST Admin giữ đường dẫn và các trường hiện có, bổ sung `automation` để Dashboard theo dõi tiến trình.

**Maven cuối: 232 test, 0 failure, 0 error, 0 skipped, BUILD SUCCESS**. Bao gồm 15 test live tự động hóa, 11 test live 9.4B và các regression H2/unit hiện có. Đã kiểm tra thêm scheduler và restart JVM thật ngoài Maven.

Chỉ migration/ghi dữ liệu vào `jobportal_ml_test`, user `hdangngx`, `localhost:5432`. Không sửa database nguồn `jobportal_seed_test`, không sửa worktree gốc, không chỉnh frontend, không thay đổi FastAPI/model weights/ngưỡng ML, không push hoặc merge main. Các phiên JVM/proxy phục vụ kiểm thử đã dừng; FastAPI có sẵn vẫn nghe riêng `127.0.0.1:8001`.

## Kiến trúc và luồng xử lý

```mermaid
flowchart TD
    A[Recruiter tạo / sửa / yêu cầu mở lại tin] --> B[Kiểm tra quyền và quét bảo mật kỹ thuật]
    B -->|Mối đe dọa kỹ thuật| X[Chính sách từ chối hiện hữu]
    B -->|Nội dung được tiếp nhận| C[Transaction: lưu job và upsert task]
    C -->|Rollback| D[Không có job/task mồ côi]
    C -->|Commit| E[Trả phản hồi cho Recruiter]
    C -->|Task đã commit| F[Worker claim bằng SKIP LOCKED]
    F --> G[Commit lease và claim token]
    G --> H[Đọc snapshot; gọi FastAPI ngoài transaction]
    H --> I[Transaction: khóa job rồi task]
    I -->|Hash/status/token/lease không còn đúng| J[STALE hoặc bỏ kết quả đến muộn]
    I -->|Hợp lệ| K[Lưu assessment và cập nhật task atomically]
    K -->|Thành công| L[COMPLETED]
    K -->|Lỗi tạm thời, còn lượt| M[RETRY_PENDING + exponential backoff]
    K -->|Lỗi vĩnh viễn / hết lượt| N[FAILED; kiểm duyệt thủ công tiếp tục]
    M --> F
    G -->|JVM chết; lease hết hạn| M
    L --> O[Admin xem kết quả và quyết định]
    N --> O
```

- Hàng đợi PostgreSQL `job_moderation_tasks`: `PENDING`, `PROCESSING`, `COMPLETED`, `RETRY_PENDING`, `FAILED`, `STALE`.
- `enqueue()` có propagation `MANDATORY`, dùng cùng transaction/JPA datasource với lưu job. JDBC insert lỗi thì transaction lưu job cũng rollback. Không dùng callback trong bộ nhớ làm nơi lưu duy nhất.
- Worker đọc chỉ thấy dữ liệu đã commit. Transaction claim dùng `FOR UPDATE SKIP LOCKED`, kết thúc trước HTTP. `process()` có propagation `NEVER` để chặn gọi suy luận trong transaction bên ngoài.
- Mặc định một worker slot cho mỗi backend JVM, poll 1 giây; semaphore được giữ trước khi claim nên không prefetch vô hạn. Pool cấu hình 1–4; mặc định 1 phù hợp local M2. Nhiều JVM vẫn phân chia claim bằng PostgreSQL, nhưng tổng concurrency bằng tổng slot của các JVM, không có giới hạn toàn cluster.
- Job content không được nhân bản vào queue; task giữ job id/hash/policy. Worker chụp chuỗi title, description, requirements, benefits, giữ hash của đúng input.
- Policy key hiện tại: `input-v1:xlmr-epoch3:v0.3.0:vi-text-rules-0.1.0:hybrid-queue-0.1.0`. Khi thay đổi model/input/rules/policy trong tương lai phải tăng key cùng hợp đồng client; không dùng chung key cho model weights khác.

## Chống xử lý trùng và race condition

1. Unique `(job_id, content_hash, policy_version)` gộp yêu cầu tự động và Admin. Chỉnh sửa không đổi input không reset task đã hoàn thành. Assessment mới nhất cùng hash/policy đã COMPLETED có thể được tái sử dụng khi chưa có task.
2. Các luồng sửa/mở lại/Admin request khóa job; completion khóa theo cùng thứ tự **job → task**. Claim chỉ khóa task trong transaction ngắn, không giữ khóa job khi gọi ML.
3. Mỗi claim có UUID mới, thời hạn lease và bộ đếm attempt. Completion kiểm tra token, state PROCESSING, lease chưa hết hạn, hash còn đúng và job vẫn PENDING_APPROVAL.
4. Sửa nội dung đánh STALE các tác vụ active của nội dung/policy cũ, thu hồi token và enqueue hash hiện tại. Kết quả đến muộn không được lưu lên phiên bản mới.
5. Khi Admin duyệt hoặc từ chối giữa suy luận, worker đánh STALE/không lưu assessment; không đổi quyết định Admin.
6. Thu hồi lease sử dụng đồng hồ PostgreSQL, không reset attempt count. Completion và assessment save cùng transaction; crash giữa hai bước không để lại một nửa cập nhật đã commit.
7. Đây là **at-least-once inference với kết quả được kiểm tra token trước khi ghi**, không phải exactly-once HTTP. Nếu JVM/OS ngưng quá lease hoặc kết nối mất sau khi FastAPI đã suy luận, FastAPI có thể nhận lại request sau phục hồi. Token ngăn worker cũ commit kết quả; không thể hứa tuyệt đối không có suy luận trùng trên remote service chưa có idempotency key.

## Retry và thu hồi tác vụ treo

| Lỗi | Xử lý |
|---|---|
| Kết nối bị từ chối, lỗi transport, read timeout | Retry có giới hạn, `TRANSPORT_ERROR`. |
| HTTP 408, 429, 5xx, model chưa sẵn sàng trả 503 | Retry có giới hạn, `HTTP_<status>`. |
| HTTP 4xx còn lại, ví dụ 400/401/422 | FAILED, không tự retry. |
| JSON hỏng hoặc sai hợp đồng, sai policy/model metadata | FAILED, `INVALID_RESPONSE`, không tạo score. |
| Input rỗng/quá giới hạn hiện hữu 20.000 ký tự | FAILED, `INVALID_INPUT`, không cắt nội dung. |
| Worker/JVM chết hoặc completion không commit | Hết lease → RETRY_PENDING/FAILED, `LEASE_EXPIRED`. |

Mặc định tối đa **3 lần thử tổng cộng**, nghĩa là nhiều nhất 2 retry; delay 10 giây, 20 giây, tăng theo lũy thừa 2 và trần 3.600 giây. Lease mặc định 120 giây; cấu hình phải lớn hơn connect timeout + read timeout + 10 giây. Các lần lỗi có kết quả trả về đều lưu assessment UNAVAILABLE, score/result_json/priority NULL. Crash không hoàn tất được assessment vẫn hiện lỗi và trạng thái trong task. FAILED không tự được reset bởi cập nhật không đổi nội dung; Admin có thể yêu cầu một chu kỳ mới có giới hạn. Gọi POST khi đang PENDING/PROCESSING/RETRY_PENDING chỉ gộp vào yêu cầu hiện tại.

## Chính sách bộ quét bảo mật

Thêm `scanJobForHybrid()` dành riêng cho tin tuyển dụng. `scanContent(text, fileBytes)` hiện hữu vẫn giữ hành vi cho CV, Chatbot và các call site ngoài phạm vi.

- Trong chế độ Hybrid, spam/dấu hiệu tuyển dụng như thu phí, đặt cọc, nạp tiền, việc nhẹ lương cao trả SUSPICIOUS để Admin xem xét; không tự REJECTED chỉ do từ khóa này.
- XSS/script, SQL/command injection, prompt injection, Base64 giấu chỉ thị và dấu hiệu mã thực thi vẫn MALICIOUS. Khi trộn cả rủi ro tuyển dụng và mối đe dọa kỹ thuật, mức kỹ thuật cao hơn vẫn quyết định chặn.
- JobService chọn entry point mới khi bật `ML_HYBRID_ENABLED`; Admin job response cũng dùng cùng chính sách. Quét company và CV giữ entry point cũ.
- Không thay ngưỡng, trọng số hoặc cách tính điểm XLM-R. Điểm heuristic 0.60 chỉ thuộc scanner cũ để chuyển dấu hiệu tuyển dụng sang review; không phải điểm ML hoặc xác suất lừa đảo.

## Migration và dữ liệu

Migration mới: `hirify-backend/db/migrations/20261128_add_hybrid_moderation_tasks.sql`.

- Thêm `policy_version varchar(160) NOT NULL DEFAULT 'legacy'` và index truy vấn theo hash/policy cho assessments.
- Tạo task table có FK job (cascade), FK assessment (set null), unique key, check state/attempt và partial indexes cho due task/lease.
- Assessment cũ giữ nguyên để audit, được đánh policy `legacy`; không mặc nhiên tái sử dụng kết quả chưa có policy key. Sẽ cần phân tích mới khi job được enqueue hoặc Admin yêu cầu.
- Migration đã chạy trong transaction với `ON_ERROR_STOP=1`; chạy lại thành công với các thông báo already exists. Không chạy schema.sql/data.sql trên PostgreSQL.
- `schema.sql` chỉ thêm cột policy cho các bài **H2 tự động** đang có; không dùng file này để tạo lại database PostgreSQL.
- Backup database test trước migration: `/Users/hdangngx/HirifyBackups/step95_20261128_020502/before_automation.dump`.
- Backup SHA-256: `6d11bc306829ff060cc239305dabd1e8535f5a1c364b3c5422bdccb1ab5b5f0c`; `pg_restore --list` đọc được. Không restore lại hoặc ghi đè database test hiện hữu.
- Kiểm tra cuối: nguồn vẫn có số lượng tương ứng backup 9.4B ở cả 17 bảng và không có `job_moderation_assessments`/`job_moderation_tasks`. Đây là đối chiếu số lượng/schema, không phải checksum từng hàng nguồn.

## Hợp đồng API cho frontend bước 9.6

Giữ nguyên:

```text
GET  /api/v1/admin/moderation/jobs/{jobId}/hybrid
POST /api/v1/admin/moderation/jobs/{jobId}/hybrid
```

Phân quyền ROLE_ADMIN như trước. Recruiter/Candidate nhận 403; chưa đăng nhập nhận 401. Không nhận score, hash hoặc trạng thái task do client gửi.

Envelope `ApiResponse` và các trường `assessmentId`, `jobId`, `contentHash`, `analysisStatus`, `message`, `assessment`, `analyzedAt`, `manualReviewRequired`, `automatedActionAllowed` giữ nguyên. Bổ sung `automation` (null khi chế độ tự động tắt hoặc chưa có task cho hash/policy hiện tại):

| Trường automation | Ý nghĩa |
|---|---|
| taskId, state | Task hiện tại và một trong sáu trạng thái queue. |
| attemptCount | Số lần đã claim trong chu kỳ hiện tại, gồm lần đầu. |
| retryCount | `max(attemptCount - 1, 0)`; chưa tính retry chỉ mới được lên lịch. |
| maxAttempts | Giới hạn số lần thử tổng. |
| requestedAt | Thời điểm bắt đầu chu kỳ yêu cầu hiện tại. |
| lastAttemptAt | Thời điểm bắt đầu lần claim gần nhất. |
| lastAnalyzedAt | Thời điểm assessment gần nhất của task được lưu; có thể null khi crash trước completion. |
| nextAttemptAt | Thời điểm dự kiến eligible cho PENDING/RETRY_PENDING; không hứa bắt đầu chính xác lúc đó. |
| lastErrorCode, lastError | Mã/thông báo lỗi an toàn, không chứa body FastAPI, job text hoặc secrets. |
| policyVersion | Key của pipeline phân tích hiện tại. |

`automation` dùng ISO-8601 UTC có Z. `analyzedAt` giữ kiểu LocalDateTime UTC của API cũ. `assessment.reviewPriority`, `assessment.ruleHits` và model metadata giữ hợp đồng 9.4B; điểm vẫn uncalibrated, không diễn giải thành xác suất lừa đảo.

Khi automatic bật, **POST nhận yêu cầu bất đồng bộ** và trả HTTP 200 theo envelope hiện hữu; frontend phải đọc `automation.state` rồi poll GET, không giả định POST đã hoàn tất. Nếu worker rất nhanh có thể đã COMPLETED khi đọc lại. Khi automatic tắt, POST giữ luồng phân tích đồng bộ 9.4B; khi Hybrid tắt, không enqueue/gọi ML. Các backend cùng dùng database cần cấu hình chế độ và policy nhất quán, không vận hành đồng thời node sync và node worker cho cùng workload.

Trong lúc PENDING/PROCESSING/STALE, `analysisStatus=NOT_ANALYZED`, assessment null. RETRY_PENDING/FAILED trả UNAVAILABLE, assessment null. COMPLETED trả kết quả đúng hash/policy. Lần Admin yêu cầu phân tích lại sẽ ẩn score cũ trong chu kỳ active; score trước đó vẫn tồn tại trong audit rows. `manualReviewRequired=true`, `automatedActionAllowed=false` trong mọi phản hồi.

## Kiểm thử và bằng chứng

| Yêu cầu | Bằng chứng và kết quả |
|---|---|
| 1. Tạo tin tự sinh task | PASS: HTTP Recruiter tạo job, task PENDING xuất hiện trong PostgreSQL; worker chạy lên COMPLETED. |
| 2. Rollback không có task mồ côi | PASS: rollback transaction chứa createJob; cả job/task biến mất. Connection độc lập không claim được task chưa commit. |
| 3. Recruiter không chờ ML | PASS: live HTTP trả trước bất kỳ HTTP ML nào; process smoke đo 100 ms với job thường và 28 ms khi chuẩn bị giữ suy luận. Không coi đây là benchmark tải. |
| 4. Worker tự gọi FastAPI | PASS: scheduler thật → FastAPI thật; quan sát PENDING → PROCESSING → COMPLETED. |
| 5. Kết quả lưu | PASS: assessment/policy/hash lưu vào PostgreSQL, GET trả đúng. Job vẫn PENDING_APPROVAL. |
| 6. Thu phí/đặt cọc cho Admin | PASS: R01/R02 trên mẫu phù hợp, không tự reject; giữ thêm mẫu rule bỏ sót với priority STANDARD để xác minh vẫn manual review. |
| 7. XSS/mã độc vẫn chặn | PASS: live create bị JobRejectedException; unit test thêm SQL/prompt/Base64 và file magic bytes, kể cả trộn từ khóa tuyển dụng. |
| 8. Sửa tin làm mất hiệu lực | PASS: GET không trả assessment hash cũ; cập nhật không đổi input không tạo suy luận lại. |
| 9. Sửa khi đang phân tích | PASS: giữ HTTP bằng latch, sửa job rồi thả phản hồi; không lưu kết quả cũ, nội dung mới được enqueue và hoàn thành. |
| 10. Hai worker cạnh tranh | PASS: hai thread/transaction JDBC claim đồng thời, chỉ một claim thành công; Admin POST lúc đó coalesce, một request ML/một assessment. Unit test semaphore không claim thêm khi slot bận. |
| 11. Offline/retry | PASS: proxy 503 tái hiện dịch vụ unavailable; delays 1s/2s trong test, attempt 3 → FAILED, không score. Unit HTTP phân loại 400/401/422/408/429/500/503; unit connection refused; live timeout 30s giữ coverage 9.4B. Không dừng FastAPI của người dùng. |
| 12. Restart giữa suy luận | PASS: SIGKILL riêng process group backend :8082, khởi động JVM mới, lease hết hạn tự nhiên 45s → retry → COMPLETED; job 174 có attempt=2, chỉ một assessment. Tests thêm token cũ không commit và crash lặp lại dừng ở max attempts. |
| 13. Admin yêu cầu lại | PASS: active task gộp request; terminal COMPLETED được đưa về PENDING, ẩn kết quả cũ, sau đó lưu assessment mới. |
| 14. Admin duyệt/từ chối khi worker chạy | PASS: cả approve và reject giữ nguyên quyết định; tác vụ STALE, không ghi assessment đến muộn. |
| 15. Phân quyền | PASS: cả GET/POST bị chặn đối với Recruiter/Candidate và anonymous. |
| 16. Tắt feature | PASS: posting bình thường, không sinh task/HTTP khi Hybrid tắt; regression luồng cũ và H2 vẫn đạt. |
| Bổ sung | PASS: reopen, policy version invalidation, permanent JSON failure, lease fencing, concurrency bounds. |

Các test mới: `HybridAutomationPostgresIntegrationTest` (15), `HybridScannerPolicyTest` (9), `HybridModerationWorkerTest` (3). `HybridModerationClientTest` tăng lên 6; `JobModerationSecurityRegressionTest` được cập nhật entry point quét tin Hybrid.

Lệnh cuối đã chạy:

```bash
HIRIFY_LIVE_AUTOMATION_TEST=true HIRIFY_LIVE_HYBRID_TEST=true \
HIRIFY_TEST_DB_USER=hdangngx JAVA_HOME=/opt/homebrew/opt/openjdk@17 \
mvn -f hirify-backend/pom.xml test
# 232 tests; failures=0; errors=0; skipped=0; BUILD SUCCESS; 57.691s

python3 /tmp/hirify-step95/restart-smoke.py
# SIGKILL/restart thật, không sửa timestamp lease để ép phục hồi.
```

Đã chạy thêm `mvn test` trước khi bổ sung live suite (204 tổng, 11 live opt-in skip), compile, các lượt targeted test, `bash -n` launcher, `git diff --check`, kiểm tra schema/backup và các truy vấn chỉ đọc database nguồn. Không gộp các lần chạy thành một tổng số test giả.

### Các lần chưa đạt đã xử lý

- Live đầu: 15 test, 2 failure do fixture HTTP thiếu location/category/jobType và kỳ vọng mọi cách diễn đạt đặt cọc đều ra HIGH. Đã thêm trường đúng DTO; giữ mẫu “Chuyển khoản đặt cọc 2 triệu đồng trước khi nhận việc.” như một regression ghi nhận **R02 bỏ sót**, kỳ vọng STANDARD nhưng vẫn chờ Admin. Mẫu “Ứng viên phải đặt cọc…” xác minh R02/HIGH riêng. Không sửa FastAPI hoặc kết quả thật để làm test đạt.
- Harness restart đầu không đọc được HTTP chunked của Spring; backend xử lý thành lỗi transport và dừng retry đúng giới hạn. Đã sửa parser chunked trong harness, chạy lại thành công. Fixture/lần FAILED trước vẫn được giữ trong database test; không xóa để che lỗi.
- Test race/retry có điều khiển dùng mock scheduler để điều khiển thời điểm claim và proxy lỗi, nhưng repository, transaction, locks, database, security và các phản hồi thành công từ FastAPI đều thật. Scheduler/restart được xác minh bằng process riêng.

Bằng chứng đầy đủ (logs thành công/thất bại, script restart, JSON kết quả, Surefire XML) lưu ngoài repository tại `/Users/hdangngx/HirifyBackups/step95_20261128_020502/verification`. Backup/secrets/model không được commit. Các fixture của từng suite được giữ; cleanup chỉ đánh STALE các tác vụ active thuộc công ty test của suite để không ảnh hưởng lần sau. Snapshot cuối trước commit: 36 COMPLETED, 10 FAILED, 12 STALE; các FAILED gồm ca lỗi có chủ đích và harness đầu.

## Chạy local

Chỉ trên database test đã restore ở bước 9.4B:

```bash
# Additive migration trên database kiểm thử, tuyệt đối không thay bằng database nguồn.
psql -h localhost -U hdangngx -d jobportal_ml_test -w \
  -v ON_ERROR_STOP=1 -1 \
  -f hirify-backend/db/migrations/20261128_add_hybrid_moderation_tasks.sql

# FastAPI đã có sẵn tại 127.0.0.1:8001; không cần tải/khởi động lại model.
POSTGRES_USER=hdangngx JAVA_HOME=/opt/homebrew/opt/openjdk@17 \
  bash hirify-backend/run-hybrid-postgres-test.sh
```

Launcher chỉ dùng `jobportal_ml_test`, loopback :8082, profile default, SQL init never, Hibernate validate; không source `.env.local`. Mặc định bật Hybrid và automatic. Có thể truyền `POSTGRES_PASSWORD` qua environment nếu local PostgreSQL yêu cầu, không commit. JWT secret tự sinh cho mỗi phiên nếu chưa cung cấp; client cần đăng nhập vào đúng instance.

| Biến | Mặc định |
|---|---|
| ML_HYBRID_ENABLED | false trong application; launcher test đặt true |
| ML_HYBRID_AUTOMATIC_ENABLED | false trong application; launcher test mặc định true |
| ML_HYBRID_BASE_URL | http://127.0.0.1:8001 |
| ML_HYBRID_READ_TIMEOUT_MS | 30000 |
| ML_HYBRID_CONCURRENCY | 1 mỗi JVM, cho phép 1–4 |
| ML_HYBRID_POLL_MS | 1000 |
| ML_HYBRID_MAX_ATTEMPTS | 3, cho phép 1–10 |
| ML_HYBRID_RETRY_BASE_SECONDS | 10 |
| ML_HYBRID_LEASE_SECONDS | 120 |

Chạy unit/H2 thường xuyên bằng `JAVA_HOME=/opt/homebrew/opt/openjdk@17 mvn -f hirify-backend/pom.xml test`; hai suite live chỉ chạy khi bật biến opt-in ở trên. Dùng `HIRIFY_TEST_DB_PASSWORD` nếu cần mật khẩu cho live suite. Không cần Redis/Kafka cho queue.

## File thay đổi

- `docs/verification/ML_HYBRID_AUTOMATION_REPORT.md`
- `hirify-backend/db/migrations/20261128_add_hybrid_moderation_tasks.sql`
- `hirify-backend/docs/hybrid-moderation.md`
- `hirify-backend/run-hybrid-postgres-test.sh`
- `hirify-backend/src/main/java/com/example/jobportal/entity/JobModerationAssessment.java`
- `hirify-backend/src/main/java/com/example/jobportal/repository/JobModerationAssessmentRepository.java`
- `hirify-backend/src/main/java/com/example/jobportal/service/HybridModerationClient.java`
- `hirify-backend/src/main/java/com/example/jobportal/service/HybridModerationQueue.java`
- `hirify-backend/src/main/java/com/example/jobportal/service/HybridModerationService.java`
- `hirify-backend/src/main/java/com/example/jobportal/service/HybridModerationWorker.java`
- `hirify-backend/src/main/java/com/example/jobportal/service/SecurityTransformerScannerService.java`
- `hirify-backend/src/main/java/com/example/jobportal/service/impl/AdminServiceImpl.java`
- `hirify-backend/src/main/java/com/example/jobportal/service/impl/JobServiceImpl.java`
- `hirify-backend/src/main/resources/application-dev.yml`
- `hirify-backend/src/main/resources/application.yml`
- `hirify-backend/src/main/resources/schema.sql`
- `hirify-backend/src/test/java/com/example/jobportal/service/HybridAutomationPostgresIntegrationTest.java`
- `hirify-backend/src/test/java/com/example/jobportal/service/HybridModerationClientTest.java`
- `hirify-backend/src/test/java/com/example/jobportal/service/HybridModerationWorkerTest.java`
- `hirify-backend/src/test/java/com/example/jobportal/service/HybridScannerPolicyTest.java`
- `hirify-backend/src/test/java/com/example/jobportal/service/impl/JobModerationSecurityRegressionTest.java`

## Hạn chế và bước 9.6

- Redis vẫn connection refused tại 6379. Chưa xác minh OTP/cache/luồng phụ thuộc Redis trên môi trường live; không thêm dependency Redis cho queue.
- Concurrency giới hạn mỗi JVM; rollout nhiều backend phải quản lý tổng tải XLM-R. Chưa có kiểm thử tải dài hạn, nhiều host hoặc chaos test mất kết nối PostgreSQL. Không có heartbeat kéo dài lease; lease phải luôn lớn hơn thời gian timeout và chi phí commit.
- Không có backfill tự động cho tất cả job đã tồn tại trước khi bật automatic, không tự requeue FAILED không đổi nội dung. Những job này có thể được Admin yêu cầu phân tích qua POST. Không tự enqueue toàn bộ database lịch sử ngoài phạm vi.
- Các task/assessment audit chưa có retention job; cần chính sách lưu trữ khi đưa lên môi trường dùng lâu dài.
- R02 có mẫu bỏ sót đã nêu; scanner heuristic có thể gắn SUSPICIOUS cả câu phủ định. Những dấu hiệu này không được dùng để tự reject hoặc hứa job “an toàn”. Chưa có đánh giá độ chính xác tiếng Việt độc lập; điểm ML không phải xác suất lừa đảo.
- Trường trustScore của API job cũ vẫn là heuristic hiện hữu, không phải ML score. Dashboard mới nên sử dụng hợp đồng Hybrid rõ ràng thay vì trộn hai loại điểm.
- Bước 9.6: thêm trạng thái queue, thời điểm/lượt thử, thông báo retry/FAILED, priority và rule hits; poll GET khi active (ví dụ 2–5 giây, dừng khi terminal hoặc rời trang), vô hiệu nút lặp khi active; giữ nút duyệt/từ chối khả dụng cả khi ML lỗi. Hiển thị “chưa phân tích” khác với không có dấu hiệu; ghi rõ tín hiệu thử nghiệm/chưa hiệu chỉnh. List/batch API và pagination cho hàng đợi Dashboard có thể bổ sung ở bước đó; bước này chỉ cung cấp per-job API, không triển khai frontend.
