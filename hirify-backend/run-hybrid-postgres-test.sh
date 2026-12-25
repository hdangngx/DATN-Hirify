#!/usr/bin/env bash
# Dedicated step 9.4B instance. Does not source .env.local or touch the primary database.
set -euo pipefail
cd "$(dirname "$0")"
: "${POSTGRES_USER:?Set POSTGRES_USER to the verified local PostgreSQL role}"
export POSTGRES_URL='jdbc:postgresql://localhost:5432/jobportal_ml_test?ApplicationName=hirify-hybrid-local'
export SPRING_PROFILES_ACTIVE=default
export SPRING_DATASOURCE_URL="$POSTGRES_URL"
export SPRING_DATASOURCE_USERNAME="$POSTGRES_USER"
export SPRING_DATASOURCE_PASSWORD="${POSTGRES_PASSWORD:-}"
export SPRING_DATASOURCE_DRIVER_CLASS_NAME=org.postgresql.Driver
export SPRING_SQL_INIT_MODE=never
export SPRING_JPA_HIBERNATE_DDL_AUTO=validate
export SERVER_ADDRESS=127.0.0.1
export SERVER_PORT=8082
export ML_HYBRID_ENABLED="${ML_HYBRID_ENABLED:-true}"
export ML_HYBRID_AUTOMATIC_ENABLED="${ML_HYBRID_AUTOMATIC_ENABLED:-true}"
export ML_MODERATION_ENABLED=false
export ML_HYBRID_BASE_URL="${ML_HYBRID_BASE_URL:-http://127.0.0.1:8006}"
export ML_HYBRID_READ_TIMEOUT_MS=30000
export JWT_SECRET="${JWT_SECRET:-$(openssl rand -hex 32)}"
actual_db=$(PGPASSWORD="${POSTGRES_PASSWORD:-}" psql -X -h localhost -p 5432 -U "$POSTGRES_USER" -w -d jobportal_ml_test -Atc 'SELECT current_database()')
[[ "$actual_db" == jobportal_ml_test ]] || { echo 'Unexpected database; aborting.' >&2; exit 1; }
echo 'Starting loopback backend on port 8082; database jobportal_ml_test; SQL init disabled; schema validate only.'
exec mvn spring-boot:run
