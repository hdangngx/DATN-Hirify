#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [ ! -f .env.local ]; then
  echo "Loi: Khong tim thay file .env.local"
  exit 1
fi
set -a
source .env.local
set +a
echo "Dang khoi dong Hirify Backend..."
exec mvn spring-boot:run