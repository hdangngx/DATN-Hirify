# Kiểm thử End-to-End cô lập (`scripts/e2e`)

Chạy từ thư mục gốc của repository. Runner tạo môi trường cơ sở dữ liệu, Redis và cấu hình tạm hoàn toàn tách biệt cho mỗi lần chạy, không chạm vào database phát triển hay các Docker volume hiện có.

## Chế độ mặc định: Docker Compose (`E2E_MODE=docker`)

Yêu cầu: Docker + Docker Compose v2, Node.js (`npm ci` đã chạy trong `hirify-frontend`), Python 3, trọng số mô hình Hybrid V6 (`best_model.pt`, `encoder_config/`, `tokenizer/`) đặt tại `./hirify-ml-v6/models/hirify_emscad_virecax_fulltext/full` hoặc khai báo qua `HIRIFY_ML_V6_MODEL_HOST_PATH`.

```bash
bash scripts/e2e/run.sh
```

Có thể truyền bộ lọc Playwright sau tên script, ví dụ:

```bash
bash scripts/e2e/run.sh --grep FLOW-01
```

Các cổng cô lập được sử dụng trong chế độ Docker: `25437` (PostgreSQL), `26387` (Redis), `28091` (Hybrid V6 ML), `28087` (Backend), `25178` (Frontend).

## Chế độ chạy trên host (`E2E_MODE=native`)

Yêu cầu: Java 17+, Maven, Node.js, PostgreSQL CLI (`initdb`, `pg_ctl`, `createdb`, `psql`), Redis (`redis-server`, `redis-cli`), Python 3.11 kèm phụ thuộc của `hirify-ml-v6/requirements.txt`, và Google Chrome (hoặc `E2E_BROWSER_CHANNEL=chromium`).

```bash
E2E_MODE=native bash scripts/e2e/run.sh
```

Các cổng cô lập được sử dụng trong chế độ native: `55437` (PostgreSQL), `56387` (Redis), `18025` (SMTP sink), `18087` (Backend), `18088` (Live AI tuỳ chọn), `18091` (Hybrid V6 ML `app:app`), `5178` (Frontend).

> Không chạy trực tiếp `npm run test:e2e` bên ngoài `scripts/e2e/run.sh` — `playwright.config.js` chủ động chặn để tránh ảnh hưởng dữ liệu cục bộ.

## Các bộ kiểm thử liên quan

```bash
cd hirify-frontend && npm run test:unit && npm run build
cd hirify-backend && mvn -B test -Dspring.profiles.active=dev
pytest -v hirify-ml-v6/tests/test_hybrid_v6.py
```

Tóm tắt kết quả kiểm thử toàn hệ thống được lưu tại [`docs/TEST_SUMMARY_REPORT.md`](../../docs/TEST_SUMMARY_REPORT.md).
