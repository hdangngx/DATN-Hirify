if (-not (Test-Path ".env.local")) {
    Write-Host "Lỗi: Không tìm thấy file .env.local" -ForegroundColor Red
    exit 1
}

Get-Content .env.local | ForEach-Object {
    if ($_ -match '^\s*([^#=]+)=(.*)$') {
        [Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim())
    }
}

Write-Host "Đang khởi động Hirify Backend..." -ForegroundColor Green
mvn spring-boot:run