# Chuyển bảng mã của PowerShell sang UTF-8
chcp 65001 >$null
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding  = [System.Text.Encoding]::UTF8

# Sửa cú pháp: dùng -not thay vì not
if (-not (Test-Path ".env.local")) {
    Write-Host "Lỗi: Không tìm thấy file .env.local" -ForegroundColor Red
    exit 1
}

Get-Content .env.local | ForEach-Object {
    if ($_ -match '^\s*([^#=]+)=(.*)$') {
        $key = $matches[1].Trim()
        $val = $matches[2].Trim().Trim('"').Trim("'")
        [Environment]::SetEnvironmentVariable($key, $val)
    }
}

# Ép hệ thống dùng mã hóa UTF-8 toàn cục cho JVM
$env:JAVA_TOOL_OPTIONS = "-Dfile.encoding=UTF-8 -Dconsole.encoding=UTF-8"

Write-Host "Đang khởi động Hirify Backend..." -ForegroundColor Green
mvn spring-boot:run