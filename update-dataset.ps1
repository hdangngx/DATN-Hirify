# ==============================================================================
# SCRIPT CẬP NHẬT DATASET MỚI AN TOÀN CHO TOÀN BỘ THÀNH VIÊN TRONG NHÓM (WINDOWS)
# ==============================================================================
# Đặc điểm quan trọng:
#   1. KHÔNG XÓA SẠCH DATABASE CŨ (Không dùng DROP TABLE, không mất dữ liệu cá nhân).
#   2. CƠ CHẾ UPSERT (ON CONFLICT): Nếu bản ghi mẫu đã có thì cập nhật nội dung mới nhất,
#      nếu chưa có thì chèn thêm vào; các tài khoản/dữ liệu riêng do bạn tạo được GIỮ NGUYÊN 100%.
#   3. TỰ ĐỘNG ĐỒNG BỘ SEQUENCES: Toàn bộ ID tự tăng của 17 bảng được cập nhật lại theo MAX(id),
#      tránh hoàn toàn lỗi trùng khóa chính (Primary Key Violation) khi dùng web.
# ==============================================================================

# Chuyển bảng mã của PowerShell sang UTF-8
chcp 65001 >$null
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding  = [System.Text.Encoding]::UTF8

Set-Location $PSScriptRoot

$sqlFile = Join-Path $PSScriptRoot "dataset\sql\seed_hirify_dataset_postgres.sql"

if (-not (Test-Path $sqlFile)) {
    Write-Host "[LỖI] Không tìm thấy tệp script tại: $sqlFile" -ForegroundColor Red
    exit 1
}

Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host " HIRIFY - CẬP NHẬT DATASET BỔ SUNG (BẢO TOÀN DỮ LIỆU CŨ 100%)" -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan

# Kiểm tra xem container Docker hirify-postgres có đang chạy không
$dockerCheck = docker ps --filter "name=hirify-postgres" --filter "status=running" --format "{{.Names}}" 2>$null

if ($dockerCheck -match "hirify-postgres") {
    Write-Host "-> Phát hiện PostgreSQL đang chạy trong Docker container 'hirify-postgres'." -ForegroundColor Green
    Write-Host "-> Đang thực thi nạp dữ liệu bổ sung an toàn (UPSERT)..." -ForegroundColor Yellow
    
    Get-Content $sqlFile -Encoding UTF8 | docker exec -i hirify-postgres psql -U postgres -d jobportal_db
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "[THÀNH CÔNG] Đã cập nhật dataset vào Docker PostgreSQL!" -ForegroundColor Green
        Write-Host "[AN TOÀN] Toàn bộ tài khoản riêng, tin đăng và hồ sơ cũ của bạn được BẢO TOÀN!" -ForegroundColor Green
        Write-Host "[ĐỒNG BỘ] Đã tự động cập nhật lại các dãy ID tự tăng (sequences) cho 17 bảng." -ForegroundColor Green
    } else {
        Write-Host "[LỖI] Quá trình nạp dữ liệu vào Docker gặp sự cố. Mã lỗi: $LASTEXITCODE" -ForegroundColor Red
    }
} else {
    Write-Host "-> Không phát hiện Docker container 'hirify-postgres' đang chạy." -ForegroundColor Yellow
    Write-Host "-> Thử kết nối tới PostgreSQL local (localhost:5432)..." -ForegroundColor Yellow

    if (Get-Command psql -ErrorAction SilentlyContinue) {
        $env:PGPASSWORD = if ($env:POSTGRES_PASSWORD) { $env:POSTGRES_PASSWORD } else { "root" }
        $pgUser = if ($env:POSTGRES_USER) { $env:POSTGRES_USER } else { "postgres" }
        $pgDb = if ($env:POSTGRES_DB) { $env:POSTGRES_DB } else { "jobportal_db" }

        psql -h localhost -p 5432 -U $pgUser -d $pgDb -f $sqlFile

        if ($LASTEXITCODE -eq 0) {
            Write-Host ""
            Write-Host "[THÀNH CÔNG] Đã cập nhật dataset vào PostgreSQL Local!" -ForegroundColor Green
            Write-Host "[AN TOÀN] Toàn bộ dữ liệu cũ được giữ nguyên 100%!" -ForegroundColor Green
        } else {
            Write-Host "[LỖI] Không thể nạp vào PostgreSQL Local. Vui lòng kiểm tra mật khẩu hoặc bật Docker." -ForegroundColor Red
        }
    } else {
        Write-Host "[CẢNH BÁO] Không tìm thấy lệnh 'psql' và container 'hirify-postgres' chưa bật." -ForegroundColor Yellow
        Write-Host "Vui lòng chạy 'docker compose up -d' trước rồi chạy lại script này!" -ForegroundColor Cyan
    }
}

Write-Host "==================================================================" -ForegroundColor Cyan
