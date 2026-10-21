
#!/bin/zsh
set -e

cd "$(dirname "$0")"

if [[ ! -f .env.local ]]; then
  echo "Lỗi: Không tìm thấy file .env.local"
  exit 1
fi

set -a
source .env.local
set +a

echo "Đang khởi động Hirify Backend..."
exec mvn spring-boot:run
