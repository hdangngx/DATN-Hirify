#!/usr/bin/env bash
# Never source .env.local or connect to an existing database. Preserve run artifacts.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export E2E_RUN_DIR="$(mktemp -d "${TMPDIR:-/tmp}/hirify-p27e.XXXXXX")"
export PGHOST=127.0.0.1 PGPORT=55437 PGUSER=hirify_e2e PGDATABASE=hirify_p27e
export E2E_REDIS_PORT=56387
export REDIS_SERVER="${REDIS_SERVER:-redis-server}"
export REDIS_CLI="${REDIS_CLI:-redis-cli}"
export E2E_API_URL=http://127.0.0.1:18087
export E2E_WEB_URL=http://127.0.0.1:5178
export E2E_ML_URL=http://127.0.0.1:18091
export E2E_SMTP_PORT=18025
export E2E_ML_KEY=p27e-local-only
export E2E_LIVE_API_URL=http://127.0.0.1:18088
export PLAYWRIGHT_JSON_OUTPUT_NAME="$E2E_RUN_DIR/results.json"
echo "Isolated E2E artifacts: $E2E_RUN_DIR"
for command in initdb pg_ctl createdb psql "$REDIS_SERVER" "$REDIS_CLI" mvn node python3; do
  command -v "$command" >/dev/null || { echo "Missing prerequisite: $command"; exit 1; }
done
# Refuse occupied ports before launching anything or issuing SQL/Redis commands.
python3 - <<'PY'
import socket
for port in (55437, 56387, 18087, 18088, 5178, 18091, 18025):
    with socket.socket() as s:
        s.bind(('127.0.0.1', port))
PY
pids=()
pg_started=false
cleanup() {
  for pid in "${pids[@]:-}"; do [[ -n "$pid" ]] && kill "$pid" 2>/dev/null || true; done
  if $pg_started; then pg_ctl -D "$E2E_RUN_DIR/postgres" -m fast stop >/dev/null; fi
  echo "Preserved E2E artifacts: $E2E_RUN_DIR"
}
trap cleanup EXIT INT TERM
initdb -D "$E2E_RUN_DIR/postgres" -U "$PGUSER" -A trust --encoding=UTF8 --locale=C > "$E2E_RUN_DIR/initdb.log"
pg_ctl -D "$E2E_RUN_DIR/postgres" -l "$E2E_RUN_DIR/postgres.log" -o "-h 127.0.0.1 -p $PGPORT -k $E2E_RUN_DIR" start
pg_started=true
createdb "$PGDATABASE"
"$REDIS_SERVER" --bind 127.0.0.1 --port "$E2E_REDIS_PORT" --save '' --appendonly no --dir "$E2E_RUN_DIR" > "$E2E_RUN_DIR/redis.log" 2>&1 &
pids+=("$!")
python3 "$ROOT/scripts/e2e/smtp_sink.py" > "$E2E_RUN_DIR/smtp.log" 2>&1 &
pids+=("$!")
(
  cd "$ROOT/hirify-ml"
  export HIRIFY_ML_ENV=production HIRIFY_ML_API_KEY="$E2E_ML_KEY" HIRIFY_ML_MODEL_DIR=''
  exec python3 -m uvicorn app.main:app --host 127.0.0.1 --port 18091
) > "$E2E_RUN_DIR/ml.log" 2>&1 &
pids+=("$!")
(
  cd "$ROOT/hirify-backend"
  mvn -B -DskipTests package > "$E2E_RUN_DIR/package.log" 2>&1
  export POSTGRES_URL="jdbc:postgresql://$PGHOST:$PGPORT/$PGDATABASE" POSTGRES_USER="$PGUSER" POSTGRES_PASSWORD=''
  export SPRING_PROFILES_ACTIVE=e2e SERVER_PORT=18087 REDIS_HOST=127.0.0.1 REDIS_PORT="$E2E_REDIS_PORT" REDIS_PASSWORD=''
  export RESUME_UPLOAD_DIR="$E2E_RUN_DIR/uploads" JWT_SECRET=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
  export GEMINI_API_KEY='' OPENAI_API_KEY='' ML_MODERATION_ENABLED=true ML_MODERATION_BASE_URL="$E2E_ML_URL" ML_MODERATION_API_KEY="$E2E_ML_KEY"
  export SPRING_MAIL_HOST=127.0.0.1 SPRING_MAIL_PORT="$E2E_SMTP_PORT" SPRING_MAIL_USERNAME=e2e@hirify.test SPRING_MAIL_PASSWORD=local-sink
  exec java -jar target/jobportal-0.0.1-SNAPSHOT.jar --spring.sql.init.mode=never --spring.mail.properties.mail.smtp.auth=false --spring.mail.properties.mail.smtp.starttls.enable=false
) > "$E2E_RUN_DIR/backend.log" 2>&1 &
pids+=("$!")
(
  cd "$ROOT/hirify-frontend"
  VITE_API_BASE_URL="$E2E_API_URL/api/v1" npm run build > "$E2E_RUN_DIR/build.log" 2>&1
  exec node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5178 --strictPort
) > "$E2E_RUN_DIR/frontend.log" 2>&1 &
pids+=("$!")
python3 - <<'PY'
import time, urllib.request, os
for url in (os.environ['E2E_API_URL']+'/api/v1/jobs', os.environ['E2E_WEB_URL'], os.environ['E2E_ML_URL']+'/health'):
    for attempt in range(180):
        try:
            urllib.request.urlopen(url, timeout=2)
            break
        except Exception:
            time.sleep(1)
    else:
        raise SystemExit('Service did not become ready: '+url)
PY
if [[ "${E2E_LIVE_AI:-0}" == 1 ]]; then
  python3 "$ROOT/scripts/e2e/live_backend.py" > "$E2E_RUN_DIR/live-backend.log" 2>&1 &
  pids+=("$!")
  python3 - <<'PY'
import time, urllib.request, os
for attempt in range(60):
    try:
        urllib.request.urlopen(os.environ['E2E_LIVE_API_URL']+'/api/v1/jobs', timeout=2)
        break
    except Exception:
        time.sleep(1)
else:
    raise SystemExit('Live AI backend not ready; inspect live-backend.log')
PY
fi
cd "$ROOT/hirify-frontend"
node node_modules/@playwright/test/cli.js test "$@"
