#!/usr/bin/env bash
# ==============================================================
# HIRIFY - KHOI DONG TOAN BO HE THONG (CHO APPLE MACOS & LINUX)
# ==============================================================
set -e

DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

echo "=============================================================="
echo "             HIRIFY - KHOI DONG TOAN BO HE THONG"
echo "=============================================================="
echo ""

# 1. Khởi động Docker
echo "[1/3] Dang khoi dong Docker (PostgreSQL 16 & Redis 7)..."
docker compose up -d 2>/dev/null || docker-compose up -d
echo "[OK] Docker da san sang."
echo ""

# 2. Khởi động Backend (run-local.sh)
echo "[2/3] Dang khoi dong Backend (./run-local.sh) [Minimized]..."
chmod +x "$DIR/hirify-backend/run-local.sh" 2>/dev/null || true
if [[ "$OSTYPE" == "darwin"* ]]; then
    # May Apple (macOS): Mo Terminal rieng va tu dong thu nho xuong Dock
    osascript -e "tell application \"Terminal\" to do script \"cd '$DIR/hirify-backend' && ./run-local.sh\"" \
              -e 'tell application "Terminal" to set miniaturized of window 1 to true' >/dev/null 2>&1 || \
    (cd "$DIR/hirify-backend" && nohup ./run-local.sh > /dev/null 2>&1 &)
else
    # Linux / WSL: Chay ngam background
    (cd "$DIR/hirify-backend" && nohup ./run-local.sh > /dev/null 2>&1 &)
fi
echo "[OK] Backend dang chay."
echo ""

# 3. Khởi động Frontend (npm run dev)
echo "[3/3] Dang khoi dong Frontend (npm run dev) [Minimized]..."
if [[ "$OSTYPE" == "darwin"* ]]; then
    # May Apple (macOS): Mo Terminal rieng va tu dong thu nho xuong Dock
    osascript -e "tell application \"Terminal\" to do script \"cd '$DIR/hirify-frontend' && npm run dev\"" \
              -e 'tell application "Terminal" to set miniaturized of window 1 to true' >/dev/null 2>&1 || \
    (cd "$DIR/hirify-frontend" && nohup npm run dev > /dev/null 2>&1 &)
else
    # Linux / WSL: Chay ngam background
    (cd "$DIR/hirify-frontend" && nohup npm run dev > /dev/null 2>&1 &)
fi
echo "[OK] Frontend dang chay."
echo ""

echo "=============================================================="
echo "  DA KHOI DONG 3 DICH VU (TERMINAL DA DUOC THU NHO):"
echo "  - 1. Docker:      PostgreSQL (5432) & Redis (6379)"
echo "  - 2. Backend:     http://localhost:8080 (minimized)"
echo "  - 3. Frontend:    http://localhost:5173 (minimized)"
echo "=============================================================="
echo ""
