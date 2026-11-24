# Chuyển bảng mã của PowerShell sang UTF-8
chcp 65001 >$null
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding  = [System.Text.Encoding]::UTF8

Set-Location $PSScriptRoot

if (Test-Path ".env.local") {
    Get-Content .env.local | ForEach-Object {
        if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
            $key = $matches[1].Trim()
            $val = $matches[2].Trim().Trim('"').Trim("'")
            [Environment]::SetEnvironmentVariable($key, $val)
        }
    }
} elseif ($env:SPRING_PROFILES_ACTIVE -eq "dev") {
    Write-Host "Cảnh báo: Không tìm thấy .env.local, tiếp tục chạy với profile 'dev' (H2 in-memory)." -ForegroundColor Yellow
} else {
    Write-Host "Lỗi: Không tìm thấy file .env.local. Hãy sao chép từ .env.example hoặc đặt SPRING_PROFILES_ACTIVE=dev." -ForegroundColor Red
    exit 1
}

# Ép hệ thống dùng mã hóa UTF-8 toàn cục cho JVM
$env:JAVA_TOOL_OPTIONS = "-Dfile.encoding=UTF-8 -Dconsole.encoding=UTF-8"

Write-Host "Đang khởi động Hirify Backend..." -ForegroundColor Green
mvn spring-boot:run @args