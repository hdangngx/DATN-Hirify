#!/usr/bin/env bash
# ==============================================================================
# HIRIFY - KHOI DONG HE THONG (macOS & Linux)
# ==============================================================================
# Che do su dung:
#   ./start-all.sh             (mac dinh) Build & chay day du 5 container Docker Compose
#   ./start-all.sh --docker    Build & chay day du 5 container Docker Compose
#   ./start-all.sh --no-build  Bo qua --build (chi dung khi khong doi source code)
#   ./start-all.sh --dev       Chi chay PostgreSQL & Redis bang Docker,
#                              sau do chay Backend & Frontend native (tranh trung cong)
#   ./start-all.sh --help      Hien thi huong dan
# ==============================================================================
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

MODE="docker"
DOCKER_BUILD=1
for arg in "$@"; do
  case "$arg" in
    --docker)
      MODE="docker"
      ;;
    --no-build)
      DOCKER_BUILD=0
      ;;
    --dev)
      MODE="dev"
      ;;
    --help|-h)
      sed -n '3,12p' "$0"
      exit 0
      ;;
    *)
      echo "Tuy chon khong hop le: $arg" >&2
      echo "Su dung: ./start-all.sh [--docker|--no-build|--dev|--help]" >&2
      exit 1
      ;;
  esac
done

# Doc gia tri mac dinh tu .env (khong ghi de bien da export san)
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

load_env_defaults "$DIR/.env"

FRONTEND_PORT="${FRONTEND_PORT:-5173}"
BACKEND_PORT="${BACKEND_PORT:-8080}"
ML_HYBRID_PORT="${ML_HYBRID_PORT:-8006}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"
REDIS_PORT="${REDIS_PORT:-6379}"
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

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "[LOI] Thieu lenh bat buoc: $1" >&2
    exit 1
  fi
}

# Tra ve thong tin tien trinh dang lang nghe tren cong TCP (neu co)
port_listener() {
  local port="$1"
  if command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"$port" -sTCP:LISTEN 2>/dev/null | awk 'NR>1 {print $1 " (PID " $2 ")"}' | sort -u || true
  elif command -v ss >/dev/null 2>&1; then
    ss -ltnp "sport = :$port" 2>/dev/null | awk 'NR>1 {print $0}' || true
  fi
}

# Kiem tra dich vu Docker Compose co dang chay khong
is_compose_service_running() {
  local svc="$1"
  compose ps --status running --services 2>/dev/null | grep -qx "$svc"
}

# Kiem tra thu muc trong so Hybrid V6 chinh thuc
verify_ml_checkpoint() {
  local model_dir="$1"
  local resolved="$model_dir"
  if [[ "$model_dir" != /* ]]; then
    resolved="$DIR/$model_dir"
  fi
  local missing=()
  for rel in "best_model.pt" "encoder_config/config.json" "tokenizer/tokenizer_config.json"; do
    if [ ! -f "$resolved/$rel" ]; then
      missing+=("$rel")
    fi
  done
  if [ "${#missing[@]}" -gt 0 ]; then
    echo "[LOI] Thieu trong so mo hinh Hybrid V6 tai: $resolved" >&2
    echo "      Cac tep con thieu: ${missing[*]}" >&2
    echo "      Xem huong dan tai hirify-ml-v6/models/README.md hoac cap nhat HIRIFY_ML_V6_MODEL_HOST_PATH trong .env." >&2
    exit 1
  fi
}

wait_http() {
  local url="$1"
  local label="$2"
  local timeout_sec="$3"
  local elapsed=0
  while [ "$elapsed" -lt "$timeout_sec" ]; do
    if curl -fsS --max-time 3 "$url" >/dev/null 2>&1; then
      echo "[OK] $label san sang ($url)."
      return 0
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done
  echo "[LOI] Qua thoi gian cho (${timeout_sec}s) cho $label: $url" >&2
  return 1
}

wait_ml_health() {
  local url="http://127.0.0.1:${ML_HYBRID_PORT}/health"
  local timeout_sec="${1:-180}"
  local elapsed=0
  while [ "$elapsed" -lt "$timeout_sec" ]; do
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
        echo "[OK] Hybrid V6 san sang: $EXPECTED_MODEL (threshold=$EXPECTED_THRESHOLD)."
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
  echo "[LOI] Qua thoi gian cho (${timeout_sec}s) cho Hybrid V6: $url" >&2
  return 1
}

wait_infra_ready() {
  local timeout_sec="${1:-60}"
  local elapsed=0
  while [ "$elapsed" -lt "$timeout_sec" ]; do
    if compose exec -T postgres pg_isready >/dev/null 2>&1; then
      echo "[OK] PostgreSQL san sang."
      break
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done
  if [ "$elapsed" -ge "$timeout_sec" ]; then
    echo "[LOI] PostgreSQL chua san sang sau ${timeout_sec}s." >&2
    return 1
  fi

  elapsed=0
  while [ "$elapsed" -lt "$timeout_sec" ]; do
    local redis_out=""
    if [ -n "${REDIS_PASSWORD:-}" ]; then
      redis_out="$(compose exec -T redis redis-cli -a "$REDIS_PASSWORD" ping 2>/dev/null || true)"
    else
      redis_out="$(compose exec -T redis redis-cli ping 2>/dev/null || true)"
    fi
    if echo "$redis_out" | grep -q PONG; then
      echo "[OK] Redis san sang."
      return 0
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done
  echo "[LOI] Redis chua san sang sau ${timeout_sec}s." >&2
  return 1
}

require_cmd docker
require_cmd curl
require_cmd python3

if ! docker info >/dev/null 2>&1; then
  echo "[LOI] Docker daemon chua hoat dong. Hay khoi dong Docker Desktop/Engine truoc." >&2
  exit 1
fi

echo "=============================================================="
echo "             HIRIFY - KHOI DONG HE THONG ($MODE)"
echo "=============================================================="
echo ""

if [ "$MODE" = "docker" ]; then
  # Phat hien tien trinh native chiem cong (bo qua cong dang do Docker Desktop/container giu)
  conflicts=()
  for entry in \
    "frontend:$FRONTEND_PORT" \
    "backend:$BACKEND_PORT" \
    "ml-hybrid-v6:$ML_HYBRID_PORT" \
    "postgres:$POSTGRES_PORT" \
    "redis:$REDIS_PORT"; do
    svc="${entry%%:*}"
    port="${entry##*:}"
    if is_compose_service_running "$svc"; then
      continue
    fi
    listener="$(port_listener "$port")"
    if [ -n "$listener" ] && ! echo "$listener" | grep -qiE "docker|vpnkit|qemu|limactl"; then
      conflicts+=("Cong $port ($svc): $listener")
    fi
  done

  if [ "${#conflicts[@]}" -gt 0 ]; then
    echo "[LOI] Phat hien xung dot cong voi tien trinh native (chua dung bat ky dich vu nao):" >&2
    for c in "${conflicts[@]}"; do
      echo "      - $c" >&2
    done
    echo "      Hay dung cac tien trinh tren hoac doi cong trong .env roi chay lai." >&2
    exit 1
  fi

  verify_ml_checkpoint "$HIRIFY_ML_V6_MODEL_HOST_PATH"

  if [ "$DOCKER_BUILD" -eq 1 ]; then
    echo "[1/3] Dang build va khoi dong day du 5 dich vu bang Docker Compose..."
    compose up -d --build
  else
    echo "[1/3] Dang khoi dong day du 5 dich vu (--no-build: dung image hien co)..."
    compose up -d
  fi

  echo "[2/3] Dang kiem tra healthcheck tung dich vu..."
  wait_infra_ready 60
  wait_ml_health 180
  wait_http "http://127.0.0.1:${BACKEND_PORT}/actuator/health" "Backend API" 180
  wait_http "http://127.0.0.1:${FRONTEND_PORT}/healthz" "Frontend" 60

  echo ""
  echo "[3/3] ========================================================"
  echo "  HIRIFY DA SAN SANG (CHE DO DOCKER COMPOSE):"
  echo "  - 1. Frontend:     http://localhost:${FRONTEND_PORT}"
  echo "  - 2. Backend API:  http://localhost:${BACKEND_PORT}/actuator/health"
  echo "  - 3. Swagger UI:   http://localhost:${BACKEND_PORT}/swagger-ui.html"
  echo "  - 4. Hybrid V6 ML: http://127.0.0.1:${ML_HYBRID_PORT}/health"
  echo "  - 5. PostgreSQL:   localhost:${POSTGRES_PORT} | Redis: localhost:${REDIS_PORT}"
  echo ""
  echo "  Kiem tra trang thai: docker compose ps"
  echo "  Xem log:             docker compose logs -f"
  echo "  Dung (giu du lieu):  docker compose down"
  echo "=============================================================="
  exit 0
fi

# Che do --dev (Native Development - KHONG tu dung container demo, bao loi ro rang neu trung cong)
dev_conflicts=()
for entry in "backend:$BACKEND_PORT" "frontend:$FRONTEND_PORT"; do
  svc="${entry%%:*}"
  port="${entry##*:}"
  if is_compose_service_running "$svc"; then
    dev_conflicts+=("Container Docker '$svc' dang chay (cong $port). Hay dung thu cong: docker compose stop backend frontend")
  else
    listener="$(port_listener "$port")"
    if [ -n "$listener" ]; then
      dev_conflicts+=("Cong $port ($svc) dang duoc su dung boi: $listener")
    fi
  fi
done

if [ "${#dev_conflicts[@]}" -gt 0 ]; then
  echo "[LOI] Khong the chay che do --dev do trung cong / dich vu da chay:" >&2
  for c in "${dev_conflicts[@]}"; do
    echo "      - $c" >&2
  done
  echo "      Script KHONG tu y dung he thong demo hay xoa volume Docker." >&2
  exit 1
fi

if [ "${SPRING_PROFILES_ACTIVE:-}" != "dev" ] && [ ! -f "$DIR/hirify-backend/.env.local" ]; then
  echo "[LOI] Khong tim thay hirify-backend/.env.local." >&2
  echo "      Hay tao tu hirify-backend/.env.example hoac dat SPRING_PROFILES_ACTIVE=dev." >&2
  exit 1
fi

LOG="$DIR/.local-logs"
mkdir -p "$LOG"
chmod +x "$DIR/hirify-backend/run-local.sh" 2>/dev/null || true

echo "[1/3] Dang khoi dong ha tang Docker (chi PostgreSQL & Redis)..."
compose up -d postgres redis
wait_infra_ready 60

if is_compose_service_running "ml-hybrid-v6" || curl -fsS --max-time 2 "http://127.0.0.1:${ML_HYBRID_PORT}/health" >/dev/null 2>&1; then
  echo "[Info] Dang kiem tra Hybrid V6 hien co tren cong ${ML_HYBRID_PORT}..."
  wait_ml_health 30
else
  echo "[Luu y] Hybrid V6 chua chay tren cong ${ML_HYBRID_PORT}."
  echo "        Neu can kiem duyet AI cuc bo, dung ./run-local.sh hoac: docker compose up -d --build ml-hybrid-v6"
fi

echo "[2/3] Dang khoi dong Backend native (log: .local-logs/backend-dev.log)..."
(
  cd "$DIR/hirify-backend"
  exec ./run-local.sh
) > "$LOG/backend-dev.log" 2>&1 &
BACKEND_PID=$!

echo "[3/3] Dang khoi dong Frontend native (log: .local-logs/frontend-dev.log)..."
(
  cd "$DIR/hirify-frontend"
  if [ ! -x node_modules/.bin/vite ]; then
    npm ci
  fi
  exec npm run dev -- --port "$FRONTEND_PORT" --strictPort
) > "$LOG/frontend-dev.log" 2>&1 &
FRONTEND_PID=$!

if ! wait_http "http://127.0.0.1:${BACKEND_PORT}/actuator/health" "Backend API (native)" 180; then
  echo "[LOI] Xem log tai: $LOG/backend-dev.log" >&2
  kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
  exit 1
fi

if ! wait_http "http://127.0.0.1:${FRONTEND_PORT}" "Frontend (native)" 120; then
  echo "[LOI] Xem log tai: $LOG/frontend-dev.log" >&2
  kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
  exit 1
fi

echo ""
echo "=============================================================="
echo "  HIRIFY DA SAN SANG (CHE DO NATIVE DEV):"
echo "  - 1. Docker:   PostgreSQL (${POSTGRES_PORT}) & Redis (${REDIS_PORT})"
echo "  - 2. Backend:  http://localhost:${BACKEND_PORT} (PID $BACKEND_PID)"
echo "  - 3. Frontend: http://localhost:${FRONTEND_PORT} (PID $FRONTEND_PID)"
echo "  Log: $LOG/backend-dev.log | $LOG/frontend-dev.log"
echo "=============================================================="
