# ML Hybrid Integration Report — bước 9.4B

Ngày thực hiện: 28/11/2026, khoảng 01:42–01:50 (Asia/Ho_Chi_Minh).

## Kết quả

PASS: đã kiểm thử Spring Boot Java 17 → FastAPI XLM-R thật → PostgreSQL thật trên database bản sao. 11 ca tích hợp HTTP đạt; Maven regression có 193 test thực thi đạt và 11 test live được skip có chủ đích. Hai lượt kiểm tra thêm qua backend độc lập xác nhận Admin duyệt và từ chối thủ công.

Không thay đổi dữ liệu/schema database nguồn, không sửa worktree gốc, không triển khai frontend, không merge main, không push. Dữ liệu tổng hợp được giữ trong database kiểm thử để đối chiếu. Các phiên backend/proxy do lượt kiểm thử tạo đã dừng; backend và FastAPI có sẵn được giữ nguyên.

## Môi trường đã xác minh

- Worktree: `DATN-Hirify-ml-hybrid`; branch `feature/ml-hybrid-moderation`; HEAD ban đầu `1df8acd56822d1f84b86d235d4848c96128dea36`; worktree sạch trước khi làm.
- Worktree gốc `DATN-Hirify` có nhiều thay đổi chưa commit; chỉ đọc cấu hình cần thiết.
- `.env.local` thực tế ở worktree gốc xác định PostgreSQL `localhost:5432/jobportal_seed_test`, user `hdangngx`. Truy vấn `current_database()`, `current_user`, địa chỉ/port server xác nhận `jobportal_seed_test, hdangngx, ::1, 5432`. `pg_stat_activity` xác nhận backend có sẵn cũng dùng database này. Không dùng giá trị mặc định `jobportal_db/postgres` để suy đoán.
- PostgreSQL nguồn có 17 bảng public. Database `jobportal_ml_test` chưa tồn tại khi bắt đầu; đã tạo mới, không xóa/ghi đè database có sẵn.
- Backend có sẵn nghe cổng 8080; FastAPI thật nghe riêng `127.0.0.1:8001`, version `0.3.0`, thiết bị `mps`.
- Redis `127.0.0.1:6379`: connection refused. Các luồng Hybrid và phân quyền đã kiểm thử không cần Redis; không tuyên bố các chức năng phụ thuộc Redis đã đạt kiểm thử live.
- Runtime kiểm thử: Java 17.0.17, Maven; dùng `JAVA_HOME=/opt/homebrew/opt/openjdk@17`, dù Java mặc định của máy là 21.
- Đã đọc mã ML bên ngoài repository tại `HỌC MÁY/outputs/step9_3_clean/hirify_step9_3`, OpenAPI và phản hồi `/v3/analyze` thật. Không huấn luyện, tải lại hoặc khởi động lại mô hình.

## Backup và khôi phục

Backup: `/Users/hdangngx/HirifyBackups/20261128_014351/jobportal_seed_test.dump`

SHA-256: `35c14c3f3dc1d4c174f63c56e770abaeac8f558921d1e12827af1657807d44dd`

Định dạng custom `pg_dump -Fc`; `pg_restore --list` đọc được archive; restore toàn bộ bằng `--exit-on-error --no-owner --no-privileges` thành công. Không dùng `--clean`. Khôi phục và kiểm tra số lượng bản ghi là kiểm chứng thực tế bổ sung cho việc đọc archive.

| Bảng | Nguồn | Bản sao trước kiểm thử |
|---|---:|---:|
| applications | 40 | 40 |
| candidate_profiles | 47 | 47 |
| candidate_skills | 194 | 194 |
| chat_messages | 36 | 36 |
| chat_sessions | 6 | 6 |
| companies | 42 | 42 |
| company_recruiters | 45 | 45 |
| cv_security_checks | 3 | 3 |
| interviews | 6 | 6 |
| job_skills | 365 | 365 |
| jobs | 120 | 120 |
| notifications | 12 | 12 |
| resumes | 46 | 46 |
| roles | 3 | 3 |
| saved_jobs | 7 | 7 |
| skills | 134 | 134 |
| users | 90 | 90 |

Sau kiểm thử đã đọc lại nguồn: số lượng tất cả 17 bảng vẫn khớp lúc backup và `to_regclass('public.job_moderation_assessments') IS NULL`. Đây là kiểm tra số lượng/schema, không phải chứng minh checksum từng hàng nguồn. Không thực thi SQL ghi nào trên nguồn.

## Migration và cấu hình backend

Migration `hirify-backend/db/migrations/20261128_add_job_moderation_assessments.sql` chạy trong một transaction, `ON_ERROR_STOP=1`, chỉ trên `jobportal_ml_test`.

Đã kiểm tra 10 cột: `id bigint`, `job_id bigint`, `content_hash varchar(64)`, `analysis_status varchar(24)`, `message varchar(255)`, `ml_score double precision`, `review_priority varchar(16)`, `analysis_version varchar(32)`, `result_json text`, `created_at timestamp without time zone`. Khóa chính `id`; FK `job_id → jobs(id) ON DELETE CASCADE`; index `idx_job_moderation_current(job_id, content_hash, id)` đúng migration. Spring `ddl-auto=validate` khởi động thành công; các ca tích hợp xác nhận INSERT và đọc lại assessment thực tế.

Launcher mới `hirify-backend/run-hybrid-postgres-test.sh` không nạp `.env.local`, cố định datasource PostgreSQL `jobportal_ml_test`, profile `default`, SQL init `never`, Hibernate `validate`, địa chỉ `127.0.0.1:8082`. Các cờ đúng yêu cầu:

```text
ML_HYBRID_ENABLED=true
ML_MODERATION_ENABLED=false
ML_HYBRID_BASE_URL=http://127.0.0.1:8001
ML_HYBRID_READ_TIMEOUT_MS=30000
```

Launcher yêu cầu `POSTGRES_USER` và dùng `POSTGRES_PASSWORD` nếu có; tạo JWT secret ngẫu nhiên nếu chưa truyền vào, không in secret. SQL preflight xác nhận tên database. Không chạy `schema.sql`/`data.sql` trên PostgreSQL. Backend test HTTP dùng port ngẫu nhiên, cùng database cố định và chế độ schema an toàn; proxy loopback chuyển tiếp nội dung nguyên vẹn tới FastAPI thật cho các ca bình thường, chỉ giả lập lỗi theo ca kiểm thử. Phiên độc lập cổng 8082 gọi thẳng FastAPI theo cấu hình ở trên, không qua proxy; `pg_stat_activity` xác nhận kết nối `hirify-hybrid-local` vào đúng database test.

## Kết quả từng ca

Hai endpoint GET/POST `/api/v1/admin/moderation/jobs/{jobId}/hybrid` được gọi qua HTTP server thật, JWT ký cho các tài khoản tổng hợp có role lưu trong PostgreSQL. Không mock controller, repository, datasource hoặc bộ lọc phân quyền.

| Ca | Kết quả thực tế |
|---|---|
| 1. Tin bình thường | PASS: COMPLETED, lưu và GET lại cùng kết quả; trạng thái vẫn PENDING_APPROVAL. Không diễn giải là SAFE. |
| 2. Đóng phí tuyển dụng | PASS: R01, priority HIGH; không tự từ chối. |
| 3. Đặt cọc | PASS: R02; không tự từ chối. |
| 4. “không thu phí tuyển dụng” | PASS: không gắn R01 cho mẫu phủ định này. |
| 5. Nội dung >256 token | PASS: 1.075 token gốc, 1.073 content token được phủ, 6 cửa sổ; fullContentCovered=true; phát hiện R02 ở cuối văn bản. |
| 6. Chưa phân tích | PASS: GET NOT_ANALYZED, không có assessment. |
| 7. Đổi nội dung sau phân tích | PASS: GET NOT_ANALYZED cho hash mới; phân tích lại tạo bản ghi mới, giữ bản cũ để audit. |
| 8a. Mất kết nối | PASS: proxy đóng kết nối; UNAVAILABLE được lưu, score/result_json/priority đều NULL. Unit test bổ sung kiểm tra connection refused. |
| 8b. Timeout | PASS: proxy chậm 31 giây, backend timeout cấu hình 30.000 ms; UNAVAILABLE, không điểm giả. |
| 9. JSON không hợp lệ | PASS: HTTP 200 với JSON hỏng → UNAVAILABLE; không tái dùng kết quả thành công cũ của cùng hash. |
| 10. Phân quyền | PASS: Recruiter và Candidate đều 403 trên GET lẫn POST; không token 401; không ghi assessment trái phép. |
| Admin quyết định cuối | PASS: backend độc lập phân tích job 132 và 133 trước, trạng thái vẫn PENDING_APPROVAL; Admin PATCH approve → PUBLISHED, PATCH reject → REJECTED. |

Mọi ca COMPLETED kiểm tra hash SHA-256 đúng chuỗi title/description/requirements/benefits đã phân tích, điểm và result_json được lưu; GET trả lại đúng kết quả. Ba ca lỗi đều bắt đầu bằng một kết quả thành công rồi thử lại lỗi: GET lấy lần UNAVAILABLE mới nhất, không hiển thị lại điểm cũ. Mọi phản hồi có manualReviewRequired=true và automatedActionAllowed=false.

Sau kiểm thử: job tổng hợp 121–133, 15 assessment (12 COMPLETED, 3 UNAVAILABLE). Không xóa fixture hoặc tài khoản trong database test. JWT chỉ tồn tại trong bộ nhớ quá trình kiểm thử; không đưa vào repository hoặc báo cáo.

## Sửa lỗi và regression

`HybridModerationClient.parse` trước đây nhận chuỗi `review_signal` bất kỳ và chấp nhận `max_length` dương bất kỳ dù đây là hợp đồng v0.3.0 cố định 256 token. Đã yêu cầu signal khớp số cửa sổ vượt ngưỡng (`WINDOW_SIGNAL_FOR_REVIEW`/`NO_WINDOW_SIGNAL`) và max_length=256. Hợp đồng sai đi vào UNAVAILABLE; không tạo điểm.

- `HybridModerationClientTest`: 5 test, hợp đồng FastAPI thật đã lưu từ nội dung tổng hợp, từ chối hợp đồng sai/quyền tự động, signal SAFE, kích thước 512, JSON hỏng, timeout, URL ngoài loopback, feature disabled, lỗi kết nối, input quá dài.
- `HybridModerationServiceTest`: 4 test; nội dung hoặc trạng thái đổi khi HTTP đang chạy không được ghi kết quả; feature disabled không gọi ML/ghi DB; chỉ phân tích tin chờ duyệt.
- `JobModerationSecurityRegressionTest`: thêm 3 trường hợp tham số SAFE/SUSPICIOUS/MALICIOUS; khi bật Hybrid vẫn gọi scanner bảo mật độc lập và giữ nguyên kết quả, chỉ bỏ qua gateway ML cũ.
- `HybridModerationPostgresIntegrationTest`: 11 test live, opt-in bằng biến môi trường; không ảnh hưởng các bài H2 tự động hiện có.

Kết quả Maven Java 17:

| Lệnh | Kết quả |
|---|---|
| `mvn -f hirify-backend/pom.xml -Dtest=HybridModerationClientTest test` | BUILD SUCCESS; 5 test, 0 failure/error. |
| `HIRIFY_LIVE_HYBRID_TEST=true HIRIFY_TEST_DB_USER=hdangngx mvn -f hirify-backend/pom.xml -Dtest=HybridModerationPostgresIntegrationTest test` | BUILD SUCCESS; 11 test, 0 failure/error/skip, khoảng 42 giây. |
| `mvn -f hirify-backend/pom.xml test` | BUILD SUCCESS; 204 tổng, 193 thực thi đạt, 11 live skip có chủ đích, 0 failure/error. |

`bash -n hirify-backend/run-hybrid-postgres-test.sh` và `git diff --check` đạt. Không tuyên bố Redis hoặc frontend đã kiểm thử.

## Lệnh và bằng chứng

Các lệnh chính đã thực thi (không chứa mật khẩu/token):

```bash
git worktree list --porcelain
git status --short
rg --files
lsof -nP -iTCP -sTCP:LISTEN
psql -h localhost -p 5432 -U hdangngx -d jobportal_seed_test -w -Atc 'SELECT current_database(),current_user,inet_server_addr(),inet_server_port()'
curl -sS --max-time 10 http://127.0.0.1:8001/openapi.json
pg_dump -h localhost -p 5432 -U hdangngx -w -d jobportal_seed_test -Fc -f <backup-path>
pg_restore --list <backup-path>
createdb -h localhost -p 5432 -U hdangngx -w jobportal_ml_test
pg_restore -h localhost -p 5432 -U hdangngx -w --exit-on-error --no-owner --no-privileges -d jobportal_ml_test <backup-path>
psql -h localhost -U hdangngx -d jobportal_ml_test -w -v ON_ERROR_STOP=1 -1 -f hirify-backend/db/migrations/20261128_add_job_moderation_assessments.sql
psql -h localhost -U hdangngx -d jobportal_ml_test -w -c '\d job_moderation_assessments'
# Các lệnh Maven ở bảng trên dùng JAVA_HOME=/opt/homebrew/opt/openjdk@17.
python3 /tmp/hirify-step94b/direct-smoke.py
bash -n hirify-backend/run-hybrid-postgres-test.sh
git diff --check
```

Ngoài ra đã dùng Python/subprocess để kiểm tra database test chưa tồn tại trước khi tạo, so sánh `SELECT count(*)` cho từng bảng, tính checksum backup, tạo JWT tạm, thực hiện HTTP GET/POST/PATCH và dừng nhóm tiến trình backend do chính harness tạo. Script direct-smoke, log Maven, log backend, JSON kết quả và OpenAPI được lưu riêng ngoài repository:

`/Users/hdangngx/HirifyBackups/20261128_014351/verification`

Các lần truy cập localhost ban đầu trong sandbox bị chặn; đã chạy lại bằng quyền thực thi phù hợp. Không có kiểm thử bị chặn nào được tính là đạt.

## File thay đổi

- `hirify-backend/src/main/java/com/example/jobportal/service/HybridModerationClient.java`
- `hirify-backend/src/test/java/com/example/jobportal/service/HybridModerationClientTest.java`
- `hirify-backend/src/test/java/com/example/jobportal/service/HybridModerationServiceTest.java`
- `hirify-backend/src/test/java/com/example/jobportal/service/HybridModerationPostgresIntegrationTest.java`
- `hirify-backend/src/test/java/com/example/jobportal/service/impl/JobModerationSecurityRegressionTest.java`
- `hirify-backend/src/test/resources/hybrid-response.json`
- `hirify-backend/run-hybrid-postgres-test.sh`
- `hirify-backend/docs/hybrid-moderation.md`
- `docs/verification/ML_HYBRID_INTEGRATION_REPORT.md`

## Hạn chế và bước tiếp theo

- Redis chưa chạy; OTP/cache và các luồng phụ thuộc Redis chưa được kiểm thử live trong bước này.
- Lỗi dịch vụ được tái hiện qua proxy kiểm thử, không cố tình dừng FastAPI thật; connection refused được kiểm tra ở unit test. Race condition trong khi phân tích được kiểm tra bằng unit test, chưa có stress test PostgreSQL đồng thời.
- Các kết quả rule trên mẫu tổng hợp không chứng minh độ chính xác tổng quát của tiếng Việt. Điểm ML là weighted softmax chưa hiệu chỉnh, không phải xác suất lừa đảo. Ngưỡng tiếng Anh và chính sách ưu tiên chưa được xác thực độc lập trên tiếng Việt.
- Scanner bảo mật cũ vẫn có khả năng tự từ chối theo chính sách sẵn có. Hybrid không thêm quyết định tự động; không suy rộng thành toàn hệ thống chỉ quyết định thủ công.
- Launcher chỉ phục vụ database thử nghiệm local đã được restore/migrate; không tự tạo database hoặc chạy migration. Phiên kiểm thử đã dừng sau xác minh, có thể chạy lại bằng `POSTGRES_USER=hdangngx JAVA_HOME=/opt/homebrew/opt/openjdk@17 bash hirify-backend/run-hybrid-postgres-test.sh`.
- Đề xuất tiếp: xem xét báo cáo, chuẩn bị tập đánh giá tiếng Việt độc lập và chính sách scanner hiện hữu; kiểm thử các luồng Redis khi dịch vụ sẵn sàng. Chỉ triển khai frontend hoặc migration database chính khi có yêu cầu riêng.
