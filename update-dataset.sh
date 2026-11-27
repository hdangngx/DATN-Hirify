#!/usr/bin/env bash
# ==============================================================================
# SCRIPT CẬP NHẬT DATASET MỚI AN TOÀN CHO TOÀN BỘ THÀNH VIÊN TRONG NHÓM (LINUX/MAC)
# ==============================================================================
# 1. KHÔNG XÓA SẠCH DATABASE CŨ (Không dùng DROP TABLE).
# 2. CƠ CHẾ UPSERT (ON CONFLICT): Chỉ chèn mới hoặc cập nhật thông tin mới nhất.
# 3. TỰ ĐỘNG ĐỒNG BỘ SEQUENCES: Đảm bảo không lỗi trùng ID.
# ==============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SQL_FILE="$SCRIPT_DIR/dataset/sql/seed_hirify_dataset_postgres.sql"

if [ ! -f "$SQL_FILE" ]; then
    echo "[LỖI] Không tìm thấy file script tại: $SQL_FILE"
    exit 1
fi

echo "=================================================================="
echo " HIRIFY - CẬP NHẬT DATASET BỔ SUNG (BẢO TOÀN DỮ LIỆU CŨ 100%)"
echo "=================================================================="

if docker ps --format '{{.Names}}' | grep -q "^hirify-postgres$"; then
    echo "-> Phát hiện Docker container 'hirify-postgres' đang chạy."
    echo "-> Đang thực thi nạp dữ liệu bổ sung an toàn (UPSERT)..."
    docker exec -i hirify-postgres psql -U postgres -d jobportal_db < "$SQL_FILE"
    echo ""
    echo "[THÀNH CÔNG] Đã cập nhật dataset vào Docker PostgreSQL!"
    echo "[AN TOÀN] Toàn bộ dữ liệu cá nhân cũ của bạn được BẢO TOÀN NGUYÊN VẸN!"
    echo "[ĐỒNG BỘ] Đã tự động cập nhật lại các dãy ID tự tăng cho 17 bảng."
else
    echo "-> Thử kết nối tới PostgreSQL local (localhost:5432)..."
    export PGPASSWORD="${POSTGRES_PASSWORD:-root}"
    psql -h localhost -p 5432 -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-jobportal_db}" -f "$SQL_FILE"
    echo ""
    echo "[THÀNH CÔNG] Đã cập nhật dataset vào PostgreSQL Local!"
    echo "[AN TOÀN] Toàn bộ dữ liệu cũ được giữ nguyên 100%!"
fi
echo "=================================================================="
