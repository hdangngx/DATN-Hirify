#!/usr/bin/env bash
# ==============================================================================
# HIRIFY - NATIVE DEVELOPMENT ORCHESTRATOR (macOS & Linux)
# ==============================================================================
# - Chi chay PostgreSQL & Redis (va container ml-hybrid-v6 chinh thuc neu chua
#   co venv local trong hirify-ml-v6/.venv).
# - Chay Backend & Frontend native (KHONG trung cong voi container demo).
# - KHONG su dung ma nguon ML tu thu muc nghien cuu ben ngoai repository.
# - KHONG tu y dung container demo hay xoa volume Docker.
# ==============================================================================
set -euo pipefail
set -m

ROOT="$(cd "$(dirname "$0")" && pwd)"
LOG="$ROOT/.local-logs"
mkdir -p "$LOG"
PIDS=()

cleanup() {
  for pid in "${PIDS[@]:-}"; do
    kill -TERM -- "-$pid" 2>/dev/null || true
  done
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

load_env_defaults() {
  local env_file="$1"
  [ -f "$env_file" ] || return 0
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%$'\r'}"
    case "$line" in
      ''|'#'*) continue ;;
    esac
    if [[ "$line" =~ ^([A-Za-z_][A-Za-z0-9_]*)=(.*)$ ]]; then
      local key="${BASH_REMATCH[1]}"
      local val="${BASH_REMATCH[2]}"
      if [ -z "${!key+x}" ]; then
        val="${val#\"}"
        val="${val%\"}"
        val="${val#\'}"
        val="${val%\'}"
        export "$key=$val"
      fi
    fi
  done < "$env_file"
}

load_env_defaults "$ROOT/.env"

FRONTEND_PORT="${FRONTEND_PORT:-5173}"
BACKEND_PORT="${BACKEND_PORT:-8080}"
ML_HYBRID_PORT="${ML_HYBRID_PORT:-8006}"
HIRIFY_ML_V6_MODEL_HOST_PATH="${HIRIFY_ML_V6_MODEL_HOST_PATH:-./hirify-ml-v6/models/hirify_emscad_virecax_fulltext/full}"
EXPECTED_MODEL="XLM-R EMSCAD + ViReCAX Full-text"
EXPECTED_THRESHOLD="0.23"

compose() {
  if docker compose version >/dev/null 2>&1; then
    docker compose "$@"
  else
    docker-compose "$@"
  fi
}

port_listener() {
  local port="$1"
  if command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"$port" -sTCP:LISTEN 2>/dev/null | awk 'NR>1 {print $1 " (PID " $2 ")"}' | sort -u || true
  elif command -v ss >/dev/null 2>&1; then
    ss -ltnp "sport = :$port" 2>/dev/null | awk 'NR>1 {print $0}' || true
  fi
}

is_compose_service_running() {
  local svc="$1"
  compose ps --status running --services 2>/dev/null | grep -qx "$svc"
}

resolve_model_dir() {
  local dir="${HIRIFY_MODEL_DIR:-$HIRIFY_ML_V6_MODEL_HOST_PATH}"
  if [[ "$dir" != /* ]]; then
    dir="$ROOT/$dir"
  fi
  echo "$dir"
}

verify_ml_checkpoint() {
  local model_dir="$1"
  local missing=()
  for rel in "best_model.pt" "encoder_config/config.json" "tokenizer/tokenizer_config.json"; do
    if [ ! -f "$model_dir/$rel" ]; then
      missing+=("$rel")
    fi
  done
  if [ "${#missing[@]}" -gt 0 ]; then
    echo "[LOI] Thieu trong so mo hinh Hybrid V6 tai: $model_dir" >&2
    echo "      Cac tep con thieu: ${missing[*]}" >&2
    echo "      Xem huong dan tai hirify-ml-v6/models/README.md hoac cap nhat HIRIFY_ML_V6_MODEL_HOST_PATH trong .env." >&2
    exit 1
  fi
}

wait_ready() {
  local url="$1"
  local label="$2"
  local timeout_sec="$3"
  local pid="${4:-}"
  local elapsed=0
  while [ "$elapsed" -lt "$timeout_sec" ]; do
    if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null; then
      echo "[LOI] $label da dung dot ngot. Kiem tra log tai: $LOG" >&2
      return 1
    fi
    if curl -fsS --max-time 3 "$url" >/dev/null 2>&1; then
      echo "[OK] $label: READY"
      return 0
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done
  echo "[LOI] $label TIMEOUT sau ${timeout_sec}s. Kiem tra log tai: $LOG" >&2
  return 1
}

wait_ml_health() {
  local url="http://127.0.0.1:${ML_HYBRID_PORT}/health"
  local timeout_sec="$1"
  local pid="${2:-}"
  local elapsed=0
  while [ "$elapsed" -lt "$timeout_sec" ]; do
    if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null; then
      echo "[LOI] Hybrid V6 da dung dot ngot. Kiem tra log tai: $LOG/ml.log" >&2
      return 1
    fi
    local body
    if body="$(curl -fsS --max-time 3 "$url" 2>/dev/null)"; then
      if python3 - "$body" "$EXPECTED_MODEL" "$EXPECTED_THRESHOLD" <<'PY'
import json, sys
data = json.loads(sys.argv[1])
exp_model = sys.argv[2]
exp_threshold = float(sys.argv[3])
info = data.get("model_info") or {}
ok = (
    data.get("status") == "ready"
    and info.get("model") == exp_model
    and abs(float(info.get("threshold", -1)) - exp_threshold) < 1e-9
)
if not ok:
    print(f"[LOI] Hybrid V6 /health khong dung cau hinh mong doi: {data}", file=sys.stderr)
    sys.exit(2)
PY
      then
        echo "[OK] Hybrid V6: READY ($EXPECTED_MODEL, threshold=$EXPECTED_THRESHOLD)"
        return 0
      else
        local rc=$?
        if [ "$rc" -eq 2 ]; then
          return 1
        fi
      fi
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done
  echo "[LOI] Hybrid V6 TIMEOUT sau ${timeout_sec}s. Kiem tra $LOG/ml.log hoac 'docker compose logs ml-hybrid-v6'." >&2
  return 1
}

if ! command -v docker >/dev/null 2>&1 || ! command -v curl >/dev/null 2>&1 || ! command -v python3 >/dev/null 2>&1; then
  echo "[LOI] Can co docker, curl va python3 trong PATH." >&2
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "[LOI] Docker daemon chua hoat dong. Hay khoi dong Docker Desktop/Engine truoc." >&2
  exit 1
fi

# Kiem tra xung dot cong / trung dich vu truoc khi khoi chay (KHONG dung demo container)
conflicts=()
for entry in "backend:$BACKEND_PORT" "frontend:$FRONTEND_PORT"; do
  svc="${entry%%:*}"
  port="${entry##*:}"
  if is_compose_service_running "$svc"; then
    conflicts+=("Container Docker '$svc' dang chay tren cong $port. Neu muon chuyen sang che do native, hay chay thu cong: docker compose stop backend frontend")
  else
    listener="$(port_listener "$port")"
    if [ -n "$listener" ]; then
      conflicts+=("Cong $port ($svc) dang bi chiem boi: $listener")
    fi
  fi
done

if [ "${#conflicts[@]}" -gt 0 ]; then
  echo "[LOI] Phat hien xung dot cong / dich vu da chay (khong tu y dung demo):" >&2
  for c in "${conflicts[@]}"; do
    echo "      - $c" >&2
  done
  exit 1
fi

# Kiem tra file cau hinh backend truoc khi khoi dong
if [ ! -f "$ROOT/hirify-backend/.env.local" ] && [ ! -f "$ROOT/.env.local" ]; then
  echo "[LOI] Khong tim thay hirify-backend/.env.local (hoac .env.local)." >&2
  echo "      Hay sao chep tu hirify-backend/.env.example va dien thong tin DB/Redis/API key." >&2
  exit 1
fi

echo "[1/5] Docker Infra (PostgreSQL & Redis)"
compose up -d postgres redis

infra_ok=0
for ((i=0; i<30; i++)); do
  if compose exec -T postgres pg_isready >/dev/null 2>&1; then
    infra_ok=1
    break
  fi
  sleep 2
done
[ "$infra_ok" -eq 1 ] || { echo "[LOI] PostgreSQL chua san sang sau 60s." >&2; exit 1; }

infra_ok=0
for ((i=0; i<30; i++)); do
  if [ -n "${REDIS_PASSWORD:-}" ]; then
    redis_out="$(compose exec -T redis redis-cli -a "$REDIS_PASSWORD" ping 2>/dev/null || true)"
  else
    redis_out="$(compose exec -T redis redis-cli ping 2>/dev/null || true)"
  fi
  if echo "$redis_out" | grep -q PONG; then
    infra_ok=1
    break
  fi
  sleep 2
done
[ "$infra_ok" -eq 1 ] || { echo "[LOI] Redis chua san sang sau 60s." >&2; exit 1; }
echo "[OK] PostgreSQL & Redis: READY"

echo "[2/5] Official Hybrid V6 (hirify-ml-v6)"
ML_PID=""
if [ -n "$(port_listener "$ML_HYBRID_PORT")" ] || is_compose_service_running "ml-hybrid-v6"; then
  echo "[Info] Cong ${ML_HYBRID_PORT} dang hoat dong; xac thuc /health cua Hybrid V6..."
  wait_ml_health 60
else
  MODEL_DIR="$(resolve_model_dir)"
  verify_ml_checkpoint "$MODEL_DIR"
  if [ -x "$ROOT/hirify-ml-v6/.venv/bin/python" ]; then
    (
      cd "$ROOT/hirify-ml-v6"
      # shellcheck disable=SC1091
      source .venv/bin/activate
      export HIRIFY_MODEL_DIR="$MODEL_DIR"
      export HIRIFY_DEVICE="${HIRIFY_DEVICE:-cpu}"

      exec python -m uvicorn app:app \
        --host 127.0.0.1 \
        --port "$ML_HYBRID_PORT" \
        --workers 1
    ) > "$LOG/ml.log" 2>&1 &
    ML_PID="$!"
    PIDS+=("$ML_PID")
  else
    echo "[Info] Khong co hirify-ml-v6/.venv; build & chay container ml-hybrid-v6 chinh thuc trong repo..."
    compose up -d --build ml-hybrid-v6
  fi
  wait_ml_health 180 "$ML_PID"
fi

echo "[3/5] Backend (native Spring Boot)"
(
  cd "$ROOT/hirify-backend"

  set -a
  if [ -f .env.local ]; then
    # shellcheck disable=SC1091
    source .env.local
  else
    # shellcheck disable=SC1091
    source "$ROOT/.env.local"
  fi
  set +a

  export SERVER_PORT="$BACKEND_PORT"
  export JAVA_TOOL_OPTIONS="-Dfile.encoding=UTF-8 -Dconsole.encoding=UTF-8"
  export ML_HYBRID_ENABLED=true
  export ML_HYBRID_AUTOMATIC_ENABLED=true
  export ML_HYBRID_BASE_URL="http://127.0.0.1:${ML_HYBRID_PORT}"
  export ML_MODERATION_ENABLED=false

  exec mvn spring-boot:run
) > "$LOG/backend.log" 2>&1 &
BACKEND_PID="$!"
PIDS+=("$BACKEND_PID")

wait_ready "http://127.0.0.1:${BACKEND_PORT}/actuator/health" "Backend" 180 "$BACKEND_PID"

echo "[4/5] Frontend (native Vite)"
(
  cd "$ROOT/hirify-frontend"
  if [ ! -x node_modules/.bin/vite ]; then
    npm ci
  fi
  exec npm run dev -- --port "$FRONTEND_PORT" --strictPort
) > "$LOG/frontend.log" 2>&1 &
FRONTEND_PID="$!"
PIDS+=("$FRONTEND_PID")

wait_ready "http://127.0.0.1:${FRONTEND_PORT}" "Frontend" 120 "$FRONTEND_PID"

echo "[5/5] HIRIFY_READY"
echo "  - Frontend:  http://localhost:${FRONTEND_PORT}"
echo "  - Backend:   http://localhost:${BACKEND_PORT}/actuator/health"
echo "  - Hybrid V6: http://127.0.0.1:${ML_HYBRID_PORT}/health"

if [[ "$OSTYPE" == "darwin"* ]]; then
  open "http://localhost:${FRONTEND_PORT}"
fi

echo "Nhan Ctrl+C de dung Backend & Frontend native (du lieu Docker duoc giu nguyen)."
wait
