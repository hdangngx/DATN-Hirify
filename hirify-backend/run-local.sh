#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

# Thiết lập môi trường Terminal hiển thị UTF-8
export LC_ALL=C.UTF-8
export LANG=C.UTF-8

if [ -f .env.local ]; then
    set -a
    # shellcheck disable=SC1091
    source .env.local
    set +a
elif [ "${SPRING_PROFILES_ACTIVE:-}" = "dev" ]; then
    echo "Cảnh báo: Không tìm thấy .env.local, tiếp tục chạy với profile 'dev' (H2 in-memory)."
else
    echo "Lỗi: Không tìm thấy file .env.local. Hãy sao chép từ .env.example hoặc chạy với SPRING_PROFILES_ACTIVE=dev."
    exit 1
fi

# Ép hệ thống dùng mã hóa UTF-8 toàn cục cho JVM
export JAVA_TOOL_OPTIONS="-Dfile.encoding=UTF-8 -Dconsole.encoding=UTF-8"

echo "Đang khởi động Hirify Backend..."
exec mvn spring-boot:run "$@"