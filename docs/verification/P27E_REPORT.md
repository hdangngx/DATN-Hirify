# P2.7E End to End Functional Verification

Ngày 27/11/2026, múi giờ Asia/Ho_Chi_Minh. Nhánh `feature/p27e-e2e-verification`, base `026da89`. Đã xác nhận và sửa 5 lỗi nghiệp vụ/bảo mật; các regression E2E tương ứng đều PASS. Giữ nguyên 15 file công việc đã có khi tiếp tục phiên; lần tiếp tục chỉ thêm báo cáo và bản tổng hợp bằng chứng này. Không commit, push hoặc merge.

Bộ 10 E2E ban đầu đã PASS trong 14,5 giây. Trước khi gián đoạn, bộ test đã được bổ sung kiểm tra Redis timeout và Gemini thật thành **12 Playwright test**: **12 PASS, 0 FAIL, 0 SKIPPED, 0 flaky**, tổng thời gian 61,7 giây. Trong đó FLOW-01 có 8 bước và AI-LIVE có 4 bước; không cộng các bước này thành test độc lập. Không gọi lại Gemini trong lần tiếp tục: sử dụng bằng chứng đầy đủ của lượt chạy trước.

## Kết quả các lệnh bắt buộc

| Kiểm tra | Kết quả | Chi tiết |
| --- | --- | --- |
| `mvn -B clean test -Dspring.profiles.active=dev` | PASS | 170 test, 0 failure, 0 error, 0 skipped; chạy lại sau khi tiếp tục |
| `npm ci` | PASS | Cài 217 package từ lockfile; không sửa manifest/lockfile |
| `npm audit --json` | PASS | 0 vulnerability ở tất cả mức độ |
| `npm test` | PASS | 14/14 test |
| `npm run build` | PASS | Production build thành công; JS chính 887,23 kB, gzip 246,23 kB; còn cảnh báo chunk trên 500 kB |
| Playwright E2E | PASS | Bằng chứng 12/12 từ lượt chạy đã hoàn tất; Chrome thật, production frontend, PostgreSQL và Redis thật |
| `PYTHONPATH=. python3 -m pytest -q` | PASS | 9/9 test ML trong lượt trước; có stub/model mock, không phải bằng chứng inference model đã train |
| `git diff --check` | PASS | Không có lỗi whitespace |

Maven profile `dev` dùng H2 và các mock theo từng test có sẵn. Chỉ các lượt E2E mới là bằng chứng PostgreSQL/Redis thật. Lượt Maven đầu tiên trong sandbox từng bị chặn Mockito self-attach; chạy ngoài sandbox đã PASS. Đây là hạn chế môi trường thực thi, không phải lỗi sản phẩm.

## Năm lỗi đã sửa và regression

| Lỗi đã tái hiện | Nguyên nhân | Sửa đổi | Regression và trạng thái cuối |
| --- | --- | --- | --- |
| Đăng nhập email không tồn tại trả HTTP 500 | Controller ném `RuntimeException`, đi vào global handler 500 | Dùng `BadRequestException`, trả 400 | AUTH-02: lỗi đăng nhập là 4xx, không phải 500 — PASS |
| Tài khoản bị Admin khóa vẫn gọi API bằng access token cũ | JWT filter tạo authentication mà không kiểm tra trạng thái `UserDetails` | Kiểm tra enabled, account/credential expiry và lock trước khi xác thực | AUTH-02: khóa user rồi dùng token đã cấp, API trả 401/403 — PASS |
| Recruiter/Admin truy cập và có thể tạo hồ sơ Candidate | Chỉ saved-jobs có role guard, các API Candidate còn lại chỉ yêu cầu đăng nhập | Giới hạn profile/CV/matching/apply/history cho Candidate, company applications cho Recruiter; giữ danh mục skills dùng chung | SEC-01: Recruiter/Admin bị từ chối ở profile; Recruiter bị từ chối ứng tuyển; Candidate bị từ chối API Admin/Recruiter — PASS |
| User khác đọc lịch phỏng vấn qua `applicationId` | Endpoint không truyền danh tính, service không xác minh chủ sở hữu | Chỉ Candidate sở hữu application hoặc Recruiter có membership APPROVED của công ty được đọc | FLOW-01 / INT-01: owner và HR đúng công ty đọc được; Candidate khác và HR ngoài công ty bị từ chối — PASS |
| Mở danh sách CV lần đầu trả 500 trên PostgreSQL | `getMyResumes()` gọi tạo profile trong transaction `readOnly=true` | Chỉ đọc profile; trả danh sách rỗng khi chưa có, không INSERT | CV-00: HTTP 200, `[]`, số profile trong DB vẫn 0; UI-01 không có API 500 — PASS |

Không thay đổi UI. Không sửa chính sách công ty khi chưa có yêu cầu nghiệp vụ mới. Hai giả định của harness ban đầu đã được hiệu chỉnh theo contract hiện tại: công ty PENDING được tạo tin PENDING_APPROVAL; API parse CV thiếu key trả 400 thay vì DTO rỗng. Các giả định này không được tính là lỗi sản phẩm đã sửa.

## Danh sách test case

Tất cả các dòng PASS dưới đây có bằng chứng trong lượt E2E cuối đã lưu. Các dòng con JOB/CV/APP/INT/NOTIF nằm trong FLOW-01; LIVE-* nằm trong AI-LIVE.

| ID | Luồng kiểm chứng | Kết quả |
| --- | --- | --- |
| AUTH-01 | Đăng ký, OTP Redis thật, TTL, cooldown resend, khóa sau 5 lần sai, OTP hết hạn; không tạo user trước xác thực; chặn public admin registration | PASS |
| AUTH-02 | Login đúng/sai/không tồn tại; refresh đúng/sai; quên và đặt lại mật khẩu; reset token một lần; logout vô hiệu refresh; tài khoản khóa | PASS |
| SEC-01 | Anonymous 401; phân quyền Candidate/Recruiter/Admin; HR ngoài công ty không đọc job, hồ sơ ứng tuyển, thành viên; validation và job không tồn tại | PASS |
| CV-00 | Đọc CV lần đầu không ghi profile trong PostgreSQL read-only transaction | PASS |
| ERR-01 | Redis thật bị pause 3,5 giây: đăng ký trả 503, không tạo user dở dang; khôi phục và xác thực OTP thành công | PASS |
| COMP-01 | Tạo công ty pending; tin pending không công khai; công ty bị reject không được duyệt tin; HR xin gia nhập, duyệt, xóa, từ chối; sửa công ty | PASS |
| JOB-01 | Tạo tin chờ duyệt; ẩn khỏi public list/detail; chưa được lưu/ứng tuyển/tự publish | PASS |
| CV-01 | Upload PDF tổng hợp; tải lại đúng bytes; chặn user khác đọc file; từ chối file sai định dạng | PASS |
| JOB-02 | Admin từ chối tin; public 404; không lưu, ứng tuyển hoặc tự publish tin bị từ chối | PASS |
| JOB-03 | Admin duyệt → PUBLISHED; public đọc được; Candidate lưu và bỏ lưu | PASS |
| APP-01 | Chặn dùng CV người khác; nộp hồ sơ thật; chặn ứng tuyển trùng; Recruiter đọc và chuyển REVIEWING | PASS |
| INT-01 | Chặn lịch quá khứ; tạo lịch tương lai; Candidate thấy lịch; ownership; cập nhật COMPLETED | PASS |
| NOTIF-01 | Sinh notification phỏng vấn/trạng thái; chặn người khác đánh dấu; đọc một/tất cả, unread về 0, xóa; thư mời tới SMTP sink | PASS |
| JOB-04 | Sửa tin đã duyệt quay về chờ duyệt và ẩn public; duyệt lại rồi đóng, public 404 | PASS |
| AI-01 | Chat báo thiếu key; parse CV trả lỗi rõ ràng; matching heuristic thật; ML health thiếu model, 401 thiếu key, 503 thiếu checkpoint; job vẫn chờ Admin | PASS |
| UI-01 | Login bằng form thật cho 3 vai trò; các trang profile/CV/application/saved/company/jobs/admin; route guard; không có pageerror hoặc API 500 | PASS |
| UI-02 | Cố ý ngắt request saved-jobs: giao diện hiện lỗi, không thay bằng dữ liệu thành công giả | PASS |
| UI-03 | Chrome: Recruiter điền form đăng tin → Admin bấm duyệt → Candidate upload CV, lưu, ứng tuyển → Recruiter chuyển ACCEPTED; đối chiếu lại API | PASS |
| LIVE-CHAT | Gemini thật trả nội dung và lưu session/message trong PostgreSQL | PASS |
| LIVE-CV | Gemini thật phân tích nội dung PDF tổng hợp, trả tên và kỹ năng | PASS |
| LIVE-STREAM | Gemini SSE thật: `text/event-stream`, có `done`, không có `error`, lưu message/session | PASS |
| LIVE-MATCH | Cùng Candidate/job trên backend không key và backend Gemini: điểm hợp lệ, xuất hiện lý do LLM khác baseline | PASS |
| ML inference với checkpoint đã train | Không có checkpoint được cấu hình; không tải model, train hoặc thay dataset để tạo kết quả giả | BLOCKED |
| OpenAI fallback thực tế | Chưa cấu hình `OPENAI_API_KEY` | BLOCKED |
| Giao thư qua SMTP bên ngoài | Chưa cấu hình SMTP password; đã kiểm chứng giao thư vào SMTP sink nội bộ | BLOCKED |

## Gemini thật, fallback và mock

Lượt cuối trước khi gián đoạn: Gemini `gemini-3.5-flash-lite` hoạt động với key cấu hình hiện có. Không đưa key vào báo cáo. CV dùng tên tổng hợp `P27E Test Candidate`. Chat thường và SSE đều lưu được hội thoại. Matching cùng hồ sơ/tin có baseline không key **60**, kết quả Gemini **69**, kèm các lý do riêng về Java/Spring/PostgreSQL, thiếu React, vị trí và địa điểm. Lượt live trước đó cho **68**; sự khác biệt này là tính biến thiên của provider, không phải test yêu cầu điểm cố định.

Matching API chưa có trường xác nhận nguồn điểm. Bằng chứng hiện tại là so sánh hai backend độc lập về cache nhưng dùng cùng dữ liệu, khác cấu hình key, và kết quả bổ sung lý do riêng. HTTP 200 hoặc một điểm số đơn lẻ không đủ để tuyên bố đã dùng LLM.

ML HTTP service là FastAPI thật. Không có checkpoint, endpoint trả 503 `Fine-tuned moderation model unavailable`; gateway không tự công bố tin, tin vẫn PENDING_APPROVAL. Các contract SAFE/SUSPICIOUS/SCAM, timeout và response validation còn được kiểm tra bằng mock trong bộ backend/ML có sẵn; không gộp kết quả mock thành inference thật.

Không mock API thành công trong E2E. `page.route(...).abort('failed')` ở UI-02 chỉ tạo lỗi mạng có chủ đích. SMTP sink là dịch vụ nhận thư kiểm thử thật, không gửi email ra ngoài.

## Cô lập môi trường và dừng tiến trình

| Thành phần | Đích kiểm thử |
| --- | --- |
| PostgreSQL 14.19 | Cluster mới bằng `initdb`, thư mục `hirify-p27e.XXXXXX/postgres`, `127.0.0.1:55437`, database `hirify_p27e`, user `hirify_e2e` |
| Redis 7.4.2 | Process riêng ở `127.0.0.1:56387`; không persistence, không dùng Redis 6379 |
| SMTP | Sink không forward ở `127.0.0.1:18025`; thư lưu `mail.jsonl` trong run directory |
| CV storage | `hirify-p27e.XXXXXX/uploads`, PDF sinh bằng code, không ghi vào dataset/CV đang có |
| Backend / live AI backend | `18087` / `18088`; cùng DB kiểm thử để so sánh, không nối DB người dùng |
| Frontend production preview | `127.0.0.1:5178`; API trỏ backend kiểm thử |
| ML service | `127.0.0.1:18091`; model directory rỗng có chủ đích |

Runner kiểm tra các cổng trước khi khởi động, không source `.env.local`. Launcher live chỉ đọc 3 biến Gemini, không nạp DB/mail credentials. Tài khoản dùng miền `.test`; chỉ Admin fixture được nâng role bằng SQL trong database mới. Không chạy seed/reset dataset. Không dùng Docker hoặc tạo worktree.

Lượt cuối có log PostgreSQL `database system is shut down`, Redis nhận SIGTERM và thoát, Uvicorn shutdown hoàn tất. Lần tiếp tục đã kiểm tra PID và listener: **không còn process/dịch vụ P2.7E ở các cổng riêng**. PostgreSQL người dùng PID 25818 ở 5432, backend PID 22611 ở 8080 và frontend PID 32225 ở 5173 vẫn chạy; không gửi tín hiệu dừng tới chúng. PostgreSQL 17 hệ thống cũng được giữ nguyên.

Không xóa các thư mục bằng chứng, dataset, stash hoặc worktree cũ. Không tạo screenshot/video/trace; kiểm tra thư mục lượt cuối không có PNG/WebM.

## File đã sửa và thêm

Giữ nguyên 15 file công việc trước khi tiếp tục:

| File | Mục đích |
| --- | --- |
| `hirify-backend/src/main/java/com/example/jobportal/config/SecurityConfig.java` | Role guards |
| `hirify-backend/src/main/java/com/example/jobportal/controller/AuthController.java` | Login unknown email trả 400 |
| `hirify-backend/src/main/java/com/example/jobportal/controller/InterviewController.java` | Truyền principal cho kiểm tra quyền đọc lịch |
| `hirify-backend/src/main/java/com/example/jobportal/security/JwtAuthenticationFilter.java` | Chặn token của user bị vô hiệu |
| `hirify-backend/src/main/java/com/example/jobportal/service/InterviewService.java` | Contract yêu cầu danh tính người đọc |
| `hirify-backend/src/main/java/com/example/jobportal/service/impl/CandidateServiceImpl.java` | CV list không INSERT trong read-only transaction |
| `hirify-backend/src/main/java/com/example/jobportal/service/impl/InterviewServiceImpl.java` | Ownership và approved company membership |
| `hirify-frontend/playwright.config.js` | Isolation guard, Chrome, zero retry, không screenshot/video/trace |
| `hirify-frontend/e2e/helpers.js` | HTTP/OTP/SQL helpers và synthetic PDF |
| `hirify-frontend/e2e/functional.spec.js` | 11 test nghiệp vụ, bảo mật, lỗi và UI |
| `hirify-frontend/e2e/live-ai.spec.js` | 1 test Gemini thật, 4 bước, opt-in |
| `scripts/e2e/run.sh` | Khởi tạo, chạy và dừng môi trường riêng |
| `scripts/e2e/smtp_sink.py` | SMTP sink nội bộ |
| `scripts/e2e/live_backend.py` | Backend Gemini riêng, chỉ đọc cấu hình AI |
| `scripts/e2e/README.md` | Hướng dẫn chạy và các điều kiện môi trường |

Thêm khi hoàn tất: `docs/verification/P27E_REPORT.md` và `docs/verification/P27E_RESULTS.json`. JSON chứa test status, thời lượng, bằng chứng AI tổng hợp, audit và SHA-256 của 15 file trên. Các file/thư mục untracked đã có trước P2.7E không thuộc thay đổi này.

## Cách chạy lại

Chi tiết prerequisites và tùy chọn ở [scripts/e2e/README.md](../../scripts/e2e/README.md). Cần Java/Maven, Node/npm, PostgreSQL CLI, Redis CLI/server, Python **3.11** với FastAPI/Uvicorn/Pydantic và Chrome.

Từ repository chính, chạy kiểm thử không gọi Gemini:

```bash
REDIS_SERVER=/tmp/hirify-p27e-tools/redis-7.4.2/src/redis-server \
REDIS_CLI=/tmp/hirify-p27e-tools/redis-7.4.2/src/redis-cli \
bash scripts/e2e/run.sh
```

Nếu Redis đã ở PATH, chỉ cần `bash scripts/e2e/run.sh`. Mặc định là **11 test nghiệp vụ chạy + 1 test live AI skipped có lý do**, không được báo skipped thành PASS. Bộ test đã có bằng chứng live đầy đủ nên không cần gọi Gemini lại để xem kết quả này. Khi chủ động cần kiểm tra provider ở lần sau, thêm `E2E_LIVE_AI=1`; launcher chỉ đọc Gemini settings, không dùng development database.

Mỗi invocation tạo cluster/dữ liệu mới và in đường dẫn artifacts. Không chạy trực tiếp `npm run test:e2e` ngoài runner vì config cố ý chặn môi trường chưa được cô lập. Runner build frontend với test API URL; sau E2E, chạy lại `npm run build` trong frontend để phục hồi production assets theo cấu hình bình thường. Việc này đã hoàn thành trong lần tiếp tục.

## Bằng chứng và rủi ro còn lại

- Bản tổng hợp có thể lưu cùng repository: [P27E_RESULTS.json](P27E_RESULTS.json).
- Lượt 10 test: `/tmp/hirify-p27e-e2e-r2.log`, artifacts `hirify-p27e.B8yfaT`.
- Lượt 12 test cuối: `/tmp/hirify-p27e-e2e-verified.log`; artifacts `/var/folders/4f/zk0_rqvn5x7dpn64wvwn6zvr0000gn/T/hirify-p27e.9QN2IN`, gồm `results.json`, `live-ai-evidence.json`, DB, CV, SMTP và service logs.
- Các check sau khi tiếp tục: `/tmp/hirify-p27e-resume-maven.log`, `hirify-p27e-resume-npm-ci.log`, `hirify-p27e-resume-audit.json`, `hirify-p27e-resume-frontend-tests.log`, `hirify-p27e-resume-build.log`.
- ML inference thật, OpenAI fallback và SMTP bên ngoài còn BLOCKED như bảng trên. Không có tuyên bố về chất lượng/độ chính xác model đã train.
- AI có biến thiên latency, quota và kết quả; Matching có thể trả heuristic khi provider không sẵn sàng hoặc vượt thời gian chờ. Chưa có provenance field cho từng kết quả Matching.
- Build còn chunk lớn; không thực hiện tối ưu hoặc redesign ngoài phạm vi.
- SMTP harness cần Python 3.11 vì dùng `smtpd/asyncore`; Python 3.12+ chưa hỗ trợ runner này nếu chưa thay sink.
- Theo chính sách hiện tại, công ty PENDING có thể tạo tin chờ duyệt; Admin chỉ bị chặn duyệt tin của công ty REJECTED. Việc bắt buộc công ty APPROVED trước khi duyệt tin cần xác nhận nghiệp vụ riêng, chưa tự thay đổi trong P2.7E.
- Logout đã kiểm chứng vô hiệu refresh token; hệ thống JWT hiện chưa có cơ chế thu hồi mọi access token ngay khi logout. Tài khoản bị khóa đã được chặn ngay tại JWT filter bằng thay đổi lần này.
- Phạm vi trình duyệt: Chrome desktop. Chưa phải kiểm thử đa browser/mobile, tải lớn hoặc đánh giá toàn diện mọi lỗ hổng bảo mật. Các file log thô nằm trong temp và có thể bị hệ điều hành dọn; bản tổng hợp JSON lưu bằng chứng cốt lõi nhưng không thay thế toàn bộ dữ liệu chạy.
