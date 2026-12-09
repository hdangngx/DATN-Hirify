#!/usr/bin/env bash
set -e
set -m

ROOT="$(cd "$(dirname "$0")" && pwd)"
ML="$ROOT/../HỌC MÁY"
LOG="$ROOT/.local-logs"

mkdir -p "$LOG"
PIDS=()

cleanup() {
    for pid in "${PIDS[@]}"; do
        kill -TERM -- "-$pid" 2>/dev/null || true
    done
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

wait_ready() {
    for ((i=0; i<180; i++)); do
        if curl -fsS --max-time 2 "$1" >/dev/null 2>&1; then
            echo "$2: READY"
            return 0
        fi
        sleep 2
    done
    echo "$2 FAILED. Kiểm tra $LOG"
    return 1
}

echo "[1/5] Docker"

if ! docker info >/dev/null 2>&1; then
    open -a Docker
    until docker info >/dev/null 2>&1; do
        sleep 3
    done
fi

docker start hirify-postgres hirify-redis

until docker exec hirify-postgres pg_isready >/dev/null 2>&1; do
    sleep 2
done

until docker exec hirify-redis redis-cli ping | grep -q PONG; do
    sleep 2
done

echo "[2/5] Hybrid V6"

if ! curl -fsS http://127.0.0.1:8006/health >/dev/null 2>&1; then
    (
        cd "$ML"
        source outputs/step10_4_virecax_xlmr/.venv/bin/activate
        export HIRIFY_DEVICE=mps

        exec caffeinate -i python -m uvicorn app:app \
            --app-dir outputs/hirify_hybrid_v6 \
            --host 127.0.0.1 \
            --port 8006 \
            --workers 1
    ) > "$LOG/ml.log" 2>&1 &

    PIDS+=("$!")
fi

wait_ready http://127.0.0.1:8006/health "Hybrid V6"

echo "[3/5] Backend"

(
    cd "$ROOT/hirify-backend"

    set -a
    if [ -f .env.local ]; then
        source .env.local
    elif [ -f "$ROOT/.env.local" ]; then
        source "$ROOT/.env.local"
    else
        echo "Không tìm thấy .env.local"
        exit 1
    fi
    set +a

    export JAVA_TOOL_OPTIONS="-Dfile.encoding=UTF-8 -Dconsole.encoding=UTF-8"
    export ML_HYBRID_ENABLED=true
    export ML_HYBRID_AUTOMATIC_ENABLED=true
    export ML_HYBRID_BASE_URL=http://127.0.0.1:8006
    export ML_MODERATION_ENABLED=false

    exec mvn spring-boot:run
) > "$LOG/backend.log" 2>&1 &

PIDS+=("$!")

wait_ready http://127.0.0.1:8080/v3/api-docs "Backend"

echo "[4/5] Frontend"

(
    cd "$ROOT/hirify-frontend"

    if [ ! -x node_modules/.bin/vite ]; then
        npm ci
    fi

    exec npm run dev -- --port 5173 --strictPort
) > "$LOG/frontend.log" 2>&1 &

PIDS+=("$!")

wait_ready http://localhost:5173 "Frontend"

echo "[5/5] HIRIFY_READY"

open http://localhost:5173

echo "Nhấn Ctrl+C để dừng hệ thống."

wait
