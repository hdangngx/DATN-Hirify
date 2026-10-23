#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

# Thiết lập môi trường Terminal hiển thị UTF-8
export LC_ALL=C.UTF-8
export LANG=C.UTF-8

if [ -f .env.local ]; then
    set -a
    source .env.local
    set +a
else
    echo "Lỗi: Không tìm thấy file .env.local"
    exit 1
fi

# Ép hệ thống dùng mã hóa UTF-8 toàn cục cho JVM
export JAVA_TOOL_OPTIONS="-Dfile.encoding=UTF-8 -Dconsole.encoding=UTF-8"

echo "Đang khởi động Hirify Backend..."
exec mvn spring-boot:run