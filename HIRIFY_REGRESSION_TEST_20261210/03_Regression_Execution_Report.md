# 03. Báo cáo Kết quả Kiểm thử Hồi quy (Regression Execution Report)

- **Ngày thực hiện:** 2026-12-10
- **Nhánh kiểm thử:** `fix/system-testing-defects`
- **Môi trường thực thi:** Stack Docker Compose cô lập `hirify-reg` (5 container: `frontend` cổng `25174`, `backend` cổng `28081`, `ml-v6` cổng `28007`, `postgres` cổng `25433`, `redis` cổng `26380`, bật Google Gemini API thật qua biến môi trường runtime, cơ sở dữ liệu cô lập hoàn toàn).
- **Tổng hợp kết quả trên 66 Test Case gốc:**
  - **PASS:** **65/66** (`ENV-04`, `PUB-01`, `PUB-03`, `CAND-05`, `CAND-06`, `REC-03`, `ADM-03`, `UI-03`, `UI-04`, `AUTO-05` đều đã đạt; các test case đạt trước đó giữ nguyên phong độ không phát sinh lỗi hồi quy).
  - **Chấp nhận ngoại lệ (`DEF-FST-008`):** **1/66** (`PERF-05`: phần phục hồi kết nối PostgreSQL khi khởi động lại đạt `PASS` với HTTP `200`, riêng phần cảnh báo kích thước JS bundle `980.70 kB > 500 kB` được chấp nhận giữ nguyên theo phạm vi yêu cầu).
  - **FAIL ngoài phạm vi chấp nhận / BLOCKED / SKIPPED:** **0**.

---

## 1. Kết quả Hồi quy theo 15 Phân hệ (66 Test Case gốc)

| Phân hệ | Tổng TC | PASS | Chấp nhận (`DEF-FST-008`) | FAIL | SKIPPED | Ghi chú kết quả thực tế |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Môi trường triển khai (`ENV-01`..`ENV-06`) | 6 | 6 | 0 | 0 | 0 | `ENV-04` PASS (`roles=3, skills=70, companies=20, users=42, jobs=53, apps=7, ints=3, notifs=15` × 2 lần idempotent); `hirify-postgres` gốc nguyên vẹn `78\|44\|7` |
| Khu vực công khai (`PUB-01`..`PUB-05`) | 5 | 5 | 0 | 0 | 0 | `PUB-01` PASS (`companies=25` khớp `25` công ty `APPROVED` / `29` tổng DB); `PUB-03` PASS (`comps_p0=[27,21], comps_p1=[19,4], totalElements=25`) |
| Xác thực & Phân quyền (`AUTH-01`..`AUTH-06`) | 6 | 6 | 0 | 0 | 0 | 6/6 PASS (OTP TTL `180s`, cooldown `400`, xóa sau 5 lần sai, khóa tài khoản chặn cả JWT cũ `401`, RBAC đầy đủ) |
| Ứng viên (`CAND-01`..`CAND-06`) | 6 | 6 | 0 | 0 | 0 | `CAND-05` PASS (`foreign_no_prof=403, foreign_with_prof=403, no_leak=True`); `CAND-06` PASS (đồng thời 5/10/20 luồng đều chỉ tạo 1 bản ghi) |
| Nhà tuyển dụng (`REC-01`..`REC-07`) | 7 | 7 | 0 | 0 | 0 | `REC-03`/`REG-05` PASS (`hr_del=403, main_leave=400, hr_leave=200, main_del=200`) |
| Quản trị viên (`ADM-01`..`ADM-03`) | 3 | 3 | 0 | 0 | 0 | `ADM-01` khớp DB (`64` users, `66` jobs, `29` companies, `12` apps); `ADM-03` sạch tên phiên bản nội bộ trong ngăn chi tiết |
| AI & Học máy — Chatbot (`AI-01`..`AI-03`) | 3 | 3 | 0 | 0 | 0 | Gemini đa lượt + SSE (`text/event-stream`), prompt injection không lộ key, Rate limit Redis (`200` × 10 lượt, lượt 11 trả HTTP `429`) |
| AI & Học máy — Phân tích CV (`AI-04`) | 1 | 1 | 0 | 0 | 0 | Việt/Anh trích xuất đủ 13 trường, trúng cache `22784.0ms -> 14.1ms`, từ chối scan/hỏng (`400`), chặn auto-fill chéo (`403`) |
| AI & Học máy — Gợi ý & Xếp hạng (`AI-05`) | 1 | 1 | 0 | 0 | 0 | Điểm khớp `95` > `26`, đổi hồ sơ cập nhật cache nâng lên `90`, thứ tự giảm dần, xử lý tốt hồ sơ thiếu |
| AI & Học máy — Phát hiện rủi ro (`AI-06`..`AI-08`) | 3 | 3 | 0 | 0 | 0 | Trọng số XLM-RoBERTa sẵn sàng (ngưỡng `0.03`, cửa sổ `512/128`), bắt đủ `R01`–`R06`, phủ định `[]`, văn bản dài `1068` token qua `3` cửa sổ (`901.7ms`), sửa tin sạch tái phân tích `HIGH -> STANDARD`, bài giữ `PENDING_APPROVAL` |
| End-to-End Chrome (`E2E-01`..`E2E-05`) | 5 | 5 | 0 | 0 | 0 | 5/5 luồng đa vai trò PASS trên Chrome; `E2E-03` kiểm chứng nút Rời vs Xóa; `E2E-04` kiểm chứng ngăn chi tiết; `E2E-05` kiểm chứng tắt dịch vụ ML không mặc định *An toàn* |
| Giao diện & Trải nghiệm (`UI-01`..`UI-05`) | 5 | 5 | 0 | 0 | 0 | 114/114 lượt kiểm tra responsive (19 route × 6 viewport): `0` tràn ngang, `0` ảnh hỏng, `0` unlabeledInputs (`UI-04` PASS), `0` consoleErrors (`UI-03` PASS trong phiên hồi quy), `0` pageErrors, phím `Tab` chính xác |
| Bảo mật (`SEC-01`..`SEC-05`) | 5 | 5 | 0 | 0 | 0 | Chống IDOR (`403`/`404`), SQLi (`users` nguyên vẹn), Path Traversal (`400`), JWT giả/`alg:none` (`401`), XSS (`400`), Mass Assignment bị bỏ qua, quét bundle Nginx `CLEAN` |
| Hiệu năng & Ổn định (`PERF-01`..`PERF-05`) | 5 | 4 | 1 | 0 | 0 | `PERF-01`..`PERF-04` PASS; `PERF-05`: Postgres restart phục hồi HTTP `200` (PASS), JS bundle `980.70 kB > 500 kB` giữ nguyên theo ngoại lệ `DEF-FST-008` |
| Kiểm thử tự động (`AUTO-01`..`AUTO-05`) | 5 | 5 | 0 | 0 | 0 | Toàn bộ 5 bộ kiểm thử tự động đạt 100%, bao gồm [scripts/e2e/run.sh](../scripts/e2e/run.sh) chế độ Docker (`11/11` Playwright E2E) |
| **Tổng cộng** | **66** | **65** | **1** | **0** | **0** | **100% kịch bản trong phạm vi sửa lỗi đều đạt; 0 lỗi hồi quy phát sinh** |

---

## 2. Kết quả Benchmark Hiệu năng & Độ ổn định trên `hirify-reg`

Nguồn dữ liệu: [reg_perf_resilience_results.json](evidence/performance/reg_perf_resilience_results.json).

| Đối tượng đo / Kiểm thử chịu tải | Số lượt | Min (ms) | p50 (ms) | p95 (ms) | Max (ms) | Trạng thái |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `GET /api/v1/home/stats` | 20 | 3.5 | 5.2 | 8.2 | 12.3 | 20/20 `200` |
| `GET /api/v1/jobs` | 20 | 6.8 | 8.2 | 10.8 | 11.3 | 20/20 `200` |
| `GET /api/v1/companies` (đã phân trang) | 20 | 4.9 | 6.4 | 9.0 | 12.2 | 20/20 `200` |
| `POST /api/v1/auth/login` | 10 | 72.9 | 76.5 | 86.3 | 86.3 | 10/10 `200` |
| `GET /api/v1/candidate/recommendations` | 15 | 7.5 | 9.5 | 21.2 | 1736.5 | 15/15 `200` |
| `GET /api/v1/admin/moderation/jobs/hybrid` | 15 | 3.9 | 5.2 | 7.4 | 8.2 | 15/15 `200` |
| `GET /api/v1/admin/dashboard/stats` | 15 | 4.3 | 7.1 | 8.0 | 9.4 | 15/15 `200` |
| ML `POST /v6/analyze` (ngắn 1 cửa sổ) | 5 | 294.2 | 304.0 | 316.8 | 316.8 | 5/5 `200` |
| ML `POST /v6/analyze` (dài nhiều cửa sổ) | 3 | 578.0 | 590.6 | 598.4 | 598.4 | 3/3 `200` |
| Tải đồng thời `GET /jobs` (15 luồng) | 15 | 15.2 | 26.0 | 32.3 | 33.4 | 15/15 `200` |
| Tải đồng thời ML `/v6/analyze` (5 luồng) | 5 | 329.6 | 923.4 | 1544.3 | 1544.3 | 5/5 `200` |

- **Kiểm thử Race Condition ứng tuyển trùng lặp (`DEF-FST-006`):**
  - 5 luồng song song (`jobId=75`): `1` HTTP `200`, `4` HTTP `400`, DB = `1` dòng.
  - 10 luồng song song (`jobId=76`): `1` HTTP `200`, `9` HTTP `400`, DB = `1` dòng.
  - 20 luồng song song (`jobId=77`): `1` HTTP `200`, `19` HTTP `400`, DB = `1` dòng.
- **Khả năng phục hồi sự cố:**
  - Tạm dừng Redis (`CLIENT PAUSE`): đăng ký mới trả HTTP `503` sạch (`2106.7ms`), `0` bản ghi user rác trong PostgreSQL, Redis tự phục hồi `PONG`.
  - Restart PostgreSQL: kết nối backend tự phục hồi trả HTTP `200` cho `/jobs` và `/actuator/health`.
- **Tài nguyên Docker (`docker stats`):** Frontend `13.79 MiB`, Backend `1.478 GiB`, PostgreSQL `78.55 MiB`, Redis `19.08 MiB`, ML XLM-RoBERTa `2.03 GiB` ([docker_stats.txt](evidence/docker/docker_stats.txt)).

---

## 3. Kết quả các Bộ Kiểm thử Tự động (Sau lần chỉnh sửa cuối)

| Bộ kiểm thử | Lệnh chạy | Kết quả mới nhất | Bằng chứng |
| --- | --- | --- | --- |
| Backend Maven (`mvn test`) | `cd hirify-backend && mvn test` | **309** tests run, **0** failures, **0** errors, **28** skipped (test tích hợp Postgres/live có điều kiện) | [backend_mvn_test.txt](evidence/automated/backend_mvn_test.txt) |
| Frontend Unit & Build | `cd hirify-frontend && npm test && npm run build` | **26/26** unit tests PASS (`100.05ms`); `vite build` thành công (`329ms`, bundle `980.70 kB`) | [frontend_test_build.txt](evidence/automated/frontend_test_build.txt) |
| Dịch vụ ML chính (`hirify-ml-v6`) | `pytest -v hirify-ml-v6/tests/test_hybrid_v6.py` | **5/5** tests PASS (`4.04s`) | [ml_v6_pytest.txt](evidence/automated/ml_v6_pytest.txt) |
| Dịch vụ ML thử nghiệm (`hirify-ml`) | `cd hirify-ml && PYTHONPATH=. pytest -v tests/` | **9/9** tests PASS (`0.14s`) | [ml_legacy_pytest.txt](evidence/automated/ml_legacy_pytest.txt) |
| Playwright E2E Docker (`AUTO-05`) | `E2E_DOCKER_BUILD=1 bash scripts/e2e/run.sh e2e/functional.spec.js` | **11/11** kịch bản PASS (`21.6s`) trên stack Docker Compose cô lập tự dọn | [playwright_docker_e2e.txt](evidence/automated/playwright_docker_e2e.txt) |
