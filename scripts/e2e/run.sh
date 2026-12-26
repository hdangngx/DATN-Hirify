#!/usr/bin/env bash
# Never source .env.local or connect to an existing database/stack. Preserve run artifacts.
set -euo pipefail
CALLER_PWD="$(pwd)"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export E2E_RUN_DIR="$(mktemp -d "${TMPDIR:-/tmp}/hirify-e2e.XXXXXX")"
export PLAYWRIGHT_JSON_OUTPUT_NAME="$E2E_RUN_DIR/results.json"
E2E_MODE="${E2E_MODE:-docker}"
echo "Isolated E2E artifacts ($E2E_MODE mode): $E2E_RUN_DIR"

normalize_abs_path() {
  local raw="$1"
  local base="$2"
  python3 - "$raw" "$base" <<'PY'
import os, sys
raw, base = sys.argv[1], sys.argv[2]
raw = os.path.expanduser(raw)
if os.path.isabs(raw):
    print(os.path.abspath(raw), end="")
else:
    print(os.path.abspath(os.path.join(base, raw)), end="")
PY
}

has_valid_ml_weights() {
  local dir="$1"
  [[ -n "$dir" \
    && -f "$dir/best_model.pt" \
    && -f "$dir/encoder_config/config.json" \
    && -f "$dir/tokenizer/tokenizer_config.json" ]]
}

resolve_ml_model_dir() {
  local env_dir="${HIRIFY_ML_V6_MODEL_HOST_PATH:-${HIRIFY_MODEL_DIR:-}}"
  if [[ -n "$env_dir" ]]; then
    if [[ "$env_dir" = /* ]]; then
      normalize_abs_path "$env_dir" "$ROOT"
    else
      local from_caller from_root
      from_caller="$(normalize_abs_path "$env_dir" "$CALLER_PWD")"
      from_root="$(normalize_abs_path "$env_dir" "$ROOT")"
      if [[ -e "$from_caller" ]]; then
        printf '%s' "$from_caller"
      else
        printf '%s' "$from_root"
      fi
    fi
    return 0
  fi

  local default_dir="$ROOT/hirify-ml-v6/models/hirify_emscad_virecax_fulltext/full"
  if has_valid_ml_weights "$default_dir"; then
    printf '%s' "$default_dir"
    return 0
  fi

  if [[ -f "$ROOT/.env" ]]; then
    local raw_path
    raw_path="$(grep -E '^HIRIFY_ML_V6_MODEL_HOST_PATH=' "$ROOT/.env" | head -n1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//" || true)"
    if [[ -n "$raw_path" ]]; then
      normalize_abs_path "$raw_path" "$ROOT"
      return 0
    fi
  fi

  printf '%s' ""
}

wait_for_services() {
  python3 - <<'PY'
import json, os, time, urllib.error, urllib.request

api_url = os.environ['E2E_API_URL'] + '/api/v1/jobs'
web_url = os.environ['E2E_WEB_URL']
ml_url = os.environ['E2E_ML_URL'] + '/health'
expect_ready = os.environ.get('E2E_ML_EXPECT_READY', '1') != '0'

for url in (api_url, web_url):
    for _ in range(180):
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if resp.status == 200:
                    break
        except Exception:
            time.sleep(1)
    else:
        raise SystemExit('Service did not become ready: ' + url)

for _ in range(180):
    status = None
    body = {}
    try:
        with urllib.request.urlopen(ml_url, timeout=2) as resp:
            status = resp.status
            body = json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as err:
        status = err.code
        try:
            body = json.loads(err.read().decode('utf-8'))
        except Exception:
            body = {}
    except Exception:
        time.sleep(1)
        continue

    ml_state = body.get('status')
    if status == 200 and ml_state == 'ready':
        break
    if status == 503 and ml_state == 'loading':
        time.sleep(1)
        continue
    if status == 503 and ml_state == 'unavailable':
        if not expect_ready:
            break
        raise SystemExit(
            'Hybrid V6 reported unavailable while weights were expected: '
            + str(body.get('detail', ''))
        )
    time.sleep(1)
else:
    raise SystemExit('Hybrid V6 did not reach expected state: ' + ml_url)
PY
}

if [[ "$E2E_MODE" == "docker" ]]; then
  for command in docker node python3; do
    command -v "$command" >/dev/null || { echo "Missing prerequisite: $command"; exit 1; }
  done
  docker compose version >/dev/null 2>&1 || { echo "Docker Compose v2 is required"; exit 1; }

  E2E_PROJECT="hirify-e2e-$$"
  export E2E_DOCKER_PREFIX="$E2E_PROJECT"
  export PGDATABASE="hirify_e2e_db"
  export PGUSER="postgres"
  export E2E_SKIP_MAIL_POLL="1"
  export E2E_API_URL="http://127.0.0.1:28087"
  export E2E_WEB_URL="http://127.0.0.1:25178"
  export E2E_ML_URL="http://127.0.0.1:28091"

  # Refuse occupied ports before launching containers.
  python3 - <<'PY'
import socket
for port in (25437, 26387, 28087, 25178, 28091):
    with socket.socket() as s:
        s.bind(('127.0.0.1', port))
PY

  # Resolve model weights directory without sourcing .env.local or secrets
  E2E_ML_MODEL_HOST_PATH="$(resolve_ml_model_dir)"
  if ! has_valid_ml_weights "$E2E_ML_MODEL_HOST_PATH"; then
    echo "Missing ML model weights (best_model.pt, encoder_config/config.json, tokenizer/tokenizer_config.json) at: ${E2E_ML_MODEL_HOST_PATH:-<unset>}. Set HIRIFY_ML_V6_MODEL_HOST_PATH before running." >&2
    exit 1
  fi
  export E2E_ML_EXPECT_READY=1

  cat > "$E2E_RUN_DIR/e2e.env" <<EOF
HIRIFY_CONTAINER_PREFIX=$E2E_PROJECT
HIRIFY_ML_V6_MODEL_HOST_PATH="$E2E_ML_MODEL_HOST_PATH"
POSTGRES_DB=hirify_e2e_db
POSTGRES_USER=postgres
POSTGRES_PASSWORD=e2e-isolated-pg-pass
POSTGRES_PORT=25437
REDIS_PORT=26387
REDIS_PASSWORD=
ML_HYBRID_PORT=28091
BACKEND_PORT=28087
FRONTEND_PORT=25178
VITE_API_BASE_URL=/api/v1
JWT_SECRET=e2e-isolated-jwt-secret-key-0123456789abcdef0123456789abcdef
GEMINI_API_KEY=${E2E_GEMINI_API_KEY:-}
AI_CHATBOT_ENABLED=${E2E_LIVE_AI:-false}
ADMIN_BOOTSTRAP_ENABLED=true
ADMIN_BOOTSTRAP_EMAIL=admin-e2e@hirify.test
ADMIN_BOOTSTRAP_PASSWORD=E2eAdmin!2026
ADMIN_BOOTSTRAP_FULL_NAME=E2E Admin
EOF

  cleanup_docker() {
    docker compose --project-name "$E2E_PROJECT" --env-file "$E2E_RUN_DIR/e2e.env" -f "$ROOT/docker-compose.yml" down -v >/dev/null 2>&1 || true
    echo "Preserved E2E artifacts: $E2E_RUN_DIR"
  }
  trap cleanup_docker EXIT INT TERM

  BUILD_FLAG=()
  if [[ "${E2E_DOCKER_BUILD:-1}" == "1" ]]; then
    BUILD_FLAG+=(--build)
  fi

  docker compose --project-name "$E2E_PROJECT" --env-file "$E2E_RUN_DIR/e2e.env" -f "$ROOT/docker-compose.yml" up -d "${BUILD_FLAG[@]}" > "$E2E_RUN_DIR/compose-up.log" 2>&1

  wait_for_services

  cd "$ROOT/hirify-frontend"
  node node_modules/@playwright/test/cli.js test "$@"
  exit 0
fi

# Native host mode (requires PostgreSQL, Redis, Maven, Python 3 + XLM-R ML deps on host)
export PGHOST=127.0.0.1 PGPORT=55437 PGUSER=hirify_e2e PGDATABASE=hirify_p27e
export E2E_REDIS_PORT=56387
export REDIS_SERVER="${REDIS_SERVER:-redis-server}"
export REDIS_CLI="${REDIS_CLI:-redis-cli}"
export E2E_API_URL=http://127.0.0.1:18087
export E2E_WEB_URL=http://127.0.0.1:5178
export E2E_ML_URL=http://127.0.0.1:18091
export E2E_SMTP_PORT=18025
export E2E_LIVE_API_URL=http://127.0.0.1:18088
for command in initdb pg_ctl createdb psql "$REDIS_SERVER" "$REDIS_CLI" mvn node python3; do
  command -v "$command" >/dev/null || { echo "Missing prerequisite: $command"; exit 1; }
done
python3 - <<'PY'
import socket
for port in (55437, 56387, 18087, 18088, 5178, 18091, 18025):
    with socket.socket() as s:
        s.bind(('127.0.0.1', port))
PY

# Resolve model path BEFORE changing directory so relative paths match CALLER_PWD / ROOT.
E2E_ML_MODEL_HOST_PATH="$(resolve_ml_model_dir)"
if has_valid_ml_weights "$E2E_ML_MODEL_HOST_PATH"; then
  export E2E_ML_EXPECT_READY=1
  E2E_NATIVE_MODEL_DIR="$E2E_ML_MODEL_HOST_PATH"
else
  export E2E_ML_EXPECT_READY=0
  E2E_NATIVE_MODEL_DIR="$E2E_RUN_DIR/missing-ml-weights"
fi

pids=()
pg_started=false
cleanup_native() {
  for pid in "${pids[@]:-}"; do [[ -n "$pid" ]] && kill "$pid" 2>/dev/null || true; done
  if $pg_started; then pg_ctl -D "$E2E_RUN_DIR/postgres" -m fast stop >/dev/null; fi
  echo "Preserved E2E artifacts: $E2E_RUN_DIR"
}
trap cleanup_native EXIT INT TERM
initdb -D "$E2E_RUN_DIR/postgres" -U "$PGUSER" -A trust --encoding=UTF8 --locale=C > "$E2E_RUN_DIR/initdb.log"
pg_ctl -D "$E2E_RUN_DIR/postgres" -l "$E2E_RUN_DIR/postgres.log" -o "-h 127.0.0.1 -p $PGPORT -k $E2E_RUN_DIR" start
pg_started=true
createdb "$PGDATABASE"
"$REDIS_SERVER" --bind 127.0.0.1 --port "$E2E_REDIS_PORT" --save '' --appendonly no --dir "$E2E_RUN_DIR" > "$E2E_RUN_DIR/redis.log" 2>&1 &
pids+=("$!")
python3 "$ROOT/scripts/e2e/smtp_sink.py" > "$E2E_RUN_DIR/smtp.log" 2>&1 &
pids+=("$!")
(
  cd "$ROOT/hirify-ml-v6"
  export HIRIFY_MODEL_DIR="$E2E_NATIVE_MODEL_DIR"
  export HIRIFY_DEVICE=cpu HF_HUB_OFFLINE=1
  exec python3 -m uvicorn app:app --host 127.0.0.1 --port 18091
) > "$E2E_RUN_DIR/ml.log" 2>&1 &
pids+=("$!")
(
  cd "$ROOT/hirify-backend"
  mvn -B -DskipTests package > "$E2E_RUN_DIR/package.log" 2>&1
  export POSTGRES_URL="jdbc:postgresql://$PGHOST:$PGPORT/$PGDATABASE" POSTGRES_USER="$PGUSER" POSTGRES_PASSWORD=''
  export SPRING_PROFILES_ACTIVE=e2e SERVER_PORT=18087 REDIS_HOST=127.0.0.1 REDIS_PORT="$E2E_REDIS_PORT" REDIS_PASSWORD=''
  export RESUME_UPLOAD_DIR="$E2E_RUN_DIR/uploads" JWT_SECRET=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
  export GEMINI_API_KEY='' OPENAI_API_KEY='' ML_HYBRID_ENABLED=true ML_HYBRID_BASE_URL="$E2E_ML_URL"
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

wait_for_services

cd "$ROOT/hirify-frontend"
node node_modules/@playwright/test/cli.js test "$@"
