# P2.7E end to end verification

Run from the main repository directory. The runner creates a fresh PostgreSQL cluster, database, Redis instance, upload directory and SMTP capture for every invocation. It never sources `.env.local`, connects to the development database, runs dataset seed/reset scripts, deletes a previous run or changes ML datasets. Only the optional live AI launcher reads the three Gemini settings from `.env.local`.

## Prerequisites

- Java 17 or later and Maven; backend Maven dependencies available.
- Node and frontend dependencies installed with `npm ci` in `hirify-frontend`.
- PostgreSQL tools `initdb`, `pg_ctl`, `createdb`, `psql` on `PATH`.
- Real `redis-server` and `redis-cli` on `PATH`, or specify their absolute paths below.
- Python **3.11** with `fastapi`, `uvicorn`, `pydantic`. The local SMTP sink uses Python 3.11's `smtpd`; Python 3.12+ requires replacing that sink. ML checkpoint/Torch are unnecessary for the explicit model-unavailable test.
- Installed Google Chrome. Alternatively set `E2E_BROWSER_CHANNEL=chromium` after installing Playwright Chromium with `npx playwright install chromium` from the frontend directory.
- Local ports `55437`, `56387`, `18025`, `18087`, `18088`, `18091`, `5178` free. The runner refuses occupied ports.

## Run

```bash
bash scripts/e2e/run.sh
```

This runs the real application against PostgreSQL/Redis and the real ML HTTP service without a checkpoint. Gemini/OpenAI keys are deliberately empty for deterministic fallback tests. The live provider test is **SKIPPED**, not passed, unless enabled:

```bash
E2E_LIVE_AI=1 bash scripts/e2e/run.sh
```

Live mode starts a second backend at `18088`, sharing only the disposable test data with the no-key control at `18087`. It reads `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS` from `hirify-backend/.env.local` or `E2E_AI_ENV_FILE`; exported values take precedence. No development database or SMTP credentials are loaded. Only synthetic fixture content is sent to Gemini. This mode makes billable provider calls and needs network access. No key is printed by the launcher or stored in the test results.

Example using the Redis binaries compiled for this verification:

```bash
E2E_LIVE_AI=1 \
REDIS_SERVER=/tmp/hirify-p27e-tools/redis-7.4.2/src/redis-server \
REDIS_CLI=/tmp/hirify-p27e-tools/redis-7.4.2/src/redis-cli \
bash scripts/e2e/run.sh
```

Pass normal Playwright filters after the runner, for example `bash scripts/e2e/run.sh --grep FLOW-01`. Each invocation still creates a new database. Direct `npm run test:e2e` without the runner intentionally fails its isolation guard.

## Evidence and isolation

The runner prints the artifact directory, `hirify-p27e.XXXXXX`, under the operating system's temporary directory. It preserves PostgreSQL files, uploads, local captured emails, service logs, JSON Playwright results and optional `live-ai-evidence.json`. SMTP never forwards messages. Fixtures use `@hirify.test` addresses and an in-memory synthetic PDF. Admin is the only privileged SQL fixture: a verified disposable user is promoted locally; public admin registration is tested as forbidden.

All business operations use real HTTP APIs. Browser tests operate the production Vite build through Chrome. The sole browser route override aborts a request to verify the visible error state; it supplies no fake data. The Redis failure test pauses only the disposable Redis for 3.5 seconds. Its expired/cooldown tests change only their own disposable OTP keys.

Screenshots, video and trace recording are disabled. Playwright may write textual DOM error context on failure. Retries are zero. On exit, the runner stops only its own process IDs and PostgreSQL cluster; it preserves all run artifacts. No Docker daemon, existing Redis/database, stash or worktree is changed.

The runner builds frontend assets using the isolated API URL. After E2E, run the normal production build to restore `dist` to your standard environment:

```bash
cd hirify-frontend
npm test
npm audit
npm run build
```

Backend and ML checks:

```bash
cd hirify-backend
mvn -B test -Dspring.profiles.active=dev
```

```bash
cd hirify-ml
PYTHONPATH=. python3 -m pytest -q
```

The existing backend suite uses H2/mocks where specified; it is separate from the PostgreSQL/Redis E2E evidence. Existing ML unit tests use model stubs for contract cases; they do not demonstrate trained-model inference. Detailed execution results and remaining limitations are in `docs/verification/P27E_REPORT.md`.
