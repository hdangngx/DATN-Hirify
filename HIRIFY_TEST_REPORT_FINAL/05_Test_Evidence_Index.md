# Chỉ mục Bằng chứng Kiểm thử Hệ thống Hirify (05_Test_Evidence_Index)

Tài liệu này liên kết tới toàn bộ log thực thi thô, kết quả JSON theo pha, báo cáo Surefire XML và ảnh chụp màn hình trình duyệt Chrome thu thập được trong quá trình kiểm thử không can thiệp mã nguồn.

## 1. Bằng chứng theo từng Pha thực thi

| Pha | Hạng mục | Kết quả | Đường dẫn bằng chứng |
|---|---|---|---|
| Pha 1 | Backend Pure Unit & MockMvc (49 lớp) | 222/222 PASS (28.986s) | [pha1-backend-pure-unit.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha1-backend-pure-unit.log) |
| Pha 1 | Backend Loopback HttpServer (`ConfigurationBindingRegressionTest`, `JobModerationGatewayTest`) | 19/19 PASS (12.838s) | [pha1-backend-httpserver-unit.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha1-backend-httpserver-unit.log) |
| Pha 1 | Backend `HybridModerationClientTest` | 6/6 PASS (9.946s) | [pha1-backend-hybridclient-unit.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha1-backend-hybridclient-unit.log) |
| Pha 1 | Frontend Unit Tests (`node --test`) | 21/21 PASS (2.087s) | [pha1-frontend-unit.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha1-frontend-unit.log) |
| Pha 1 | `hirify-ml` Global Python (`test_dataset` vs `test_service`) | 1/1 PASS; Service lỗi httpx/starlette | [pha1-ml-dataset.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha1-ml-dataset.log), [pha1-ml-pytest.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha1-ml-pytest.log) |
| Pha 2 | `@SpringBootTest` H2 Integration (5 lớp) | 16/16 PASS | [pha2-h2-summary.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha2-h2-summary.log) |
| Pha 2 | Live H2 Boot Server APIs (`127.0.0.1:18086`) | 72 checks thực thi | [pha2-h2-api-runner.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha2-h2-api-runner.log), [phase2_api_results.json](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/phase2_api_results.json) |
| Pha 2 | Live Boundary & Auth Token Validation (`127.0.0.1:18091`) | 2/2 PASS (`TC-CAND-08`, `TC-REG-01`) | [retest-live.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/retest-live.log), [retest_results.json](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/retest_results.json) |
| Pha 2 | Server Log H2 Live (`18086`) | Capture full HTTP & SQL | [pha2-h2-server.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha2-h2-server.log) |
| Pha 2b | Live H2 Remaining & Security Audits (`127.0.0.1:18090`) | 12/12 PASS | [pha2b-api-runner.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha2b-api-runner.log), [phase2b_api_results.json](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/phase2b_api_results.json) |
| Pha 3 | Real PostgreSQL 16.15 Integration (`jobportal_ml_test`) | 8/8 PASS (29.326s) | [pha3-postgres-integration.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha3-postgres-integration.log) |
| Pha 3 | Real Redis OTP/Lua & Cross-User IDOR (`127.0.0.1:18087`) | 19/19 PASS | [pha3-redis-idor-runner.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha3-redis-idor-runner.log), [phase3_api_results.json](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/phase3_api_results.json) |
| Pha 4 | Isolated ML `.venv` `pytest -v` (`ml-venv`) | 9/9 PASS (0.42s) | [pha4-ml-pytest-venv.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha4-ml-pytest-venv.log) |
| Pha 4 | Live Gemini AI Runner (`127.0.0.1:18088`) | 8/8 PASS (Chat/SSE/Guardrail/CV) | [pha4-liveai-runner.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha4-liveai-runner.log), [phase4_api_results.json](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/phase4_api_results.json), [pha4-liveai-server.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha4-liveai-server.log) |
| Pha 5 | Frontend Production Build (`vite build`) | 2,379 modules PASS (2.51s) | [pha5-frontend-build.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha5-frontend-build.log) |
| Pha 5 | Playwright Chrome E2E & Auto-fill CV (`14173` + `18089`) | 3/3 PASS (0 pageErrors) | [pha5-playwright-e2e.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/pha5-playwright-e2e.log), [phase5_api_results.json](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/phase5_api_results.json) |
| Unit | Auth & Candidate Unit/MockMvc (`AuthServiceImplTest`, `CandidateControllerTest`, ...) | 19/19 PASS (44.070s) | [retest-unit.log](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/retest-unit.log) |

## 2. Ảnh chụp màn hình trình duyệt Chrome (Playwright E2E)

- **TC-PUB-09 (Guest Route Guard):** [tc_pub_09_guest_redirect.png](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/screenshots/tc_pub_09_guest_redirect.png)
- **TC-E2E-01 (Candidate Applications & Notifications UI):** [tc_e2e_01_candidate_apps.png](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/screenshots/tc_e2e_01_candidate_apps.png)

## 3. Bộ script kiểm thử tự động & Surefire Reports

- Surefire XML Reports (271 tests, 0 failures, 0 errors): `c:/Users/ADMIN/Documents/backend/hirify-backend/target/surefire-reports`
- Test Scripts: [phase2_h2_api_runner.py](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/phase2_h2_api_runner.py), [phase2b_remaining_api_runner.py](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/phase2b_remaining_api_runner.py), [phase3_redis_idor_runner.py](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/phase3_redis_idor_runner.py), [phase4_live_ai_runner.py](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/phase4_live_ai_runner.py), [phase5_playwright_e2e.mjs](file:///C:/Users/ADMIN/.gemini/antigravity/brain/795d9ec9-59b7-46e3-890d-c1e1ae140158/scratch/phase5_playwright_e2e.mjs)

## 4. Bộ báo cáo cuối cùng (Deliverables)

- [01_Test_Case_Execution_Report.xlsx](file:///c:/Users/ADMIN/Documents/backend/HIRIFY_TEST_REPORT_FINAL/01_Test_Case_Execution_Report.xlsx)
- [02_Test_Execution_Report.docx](file:///c:/Users/ADMIN/Documents/backend/HIRIFY_TEST_REPORT_FINAL/02_Test_Execution_Report.docx)
- [03_Test_Summary.pdf](file:///c:/Users/ADMIN/Documents/backend/HIRIFY_TEST_REPORT_FINAL/03_Test_Summary.pdf)
- [04_Defect_and_Blocker_Log.xlsx](file:///c:/Users/ADMIN/Documents/backend/HIRIFY_TEST_REPORT_FINAL/04_Defect_and_Blocker_Log.xlsx)
- [06_Retest_and_Release_Checklist.md](file:///c:/Users/ADMIN/Documents/backend/HIRIFY_TEST_REPORT_FINAL/06_Retest_and_Release_Checklist.md)
