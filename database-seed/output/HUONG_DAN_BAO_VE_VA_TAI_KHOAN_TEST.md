# Hướng dẫn bảo vệ và tài khoản test

## Import

Phần dưới đây là cách **bổ sung dữ liệu seed vào database hiện có**. Không chạy
`DROP SCHEMA`, không chạy `schema.sql` (tệp đó có các lệnh `DROP TABLE`) và
không sửa tệp seed gốc. Các bản ghi đã tồn tại sẽ được bỏ qua nhờ
`ON CONFLICT DO NOTHING`; dữ liệu cũ không bị cập nhật hoặc xóa.

```powershell
$env:PGPASSWORD = "root"
$env:PGCLIENTENCODING = "UTF8"
$psql = "C:\Program Files\PostgreSQL\16\bin\psql.exe"
$dbArgs = @("-h", "localhost", "-p", "5432", "-U", "postgres", "-d", "jobportal_db")
$seed = "C:\Users\ADMIN\Documents\backend\database-seed\output\02_hirify_full_seed.sql"
$safeSeed = Join-Path $env:TEMP "hirify-safe-seed-$PID.sql"

# Kiểm tra database đã có schema trước khi import.
$schemaExists = (& $psql @dbArgs -tAc "SELECT to_regclass('public.roles');").Trim()
if ($LASTEXITCODE -ne 0 -or $schemaExists -ne "roles") {
  throw "Không tìm thấy bảng public.roles. Không chạy schema.sql trong database đang có dữ liệu."
}

# Tạo bản SQL tạm: chỉ thêm ON CONFLICT DO NOTHING vào các câu INSERT.
# Tệp 02_hirify_full_seed.sql gốc không bị thay đổi.
$safeSql = New-Object System.Collections.Generic.List[string]
$insideInsert = $false
foreach ($line in Get-Content -LiteralPath $seed) {
  if ($line -match '^\s*INSERT\s+INTO\s+') {
    $insideInsert = $true
  }

  if ($insideInsert -and $line.TrimEnd().EndsWith(";")) {
    $line = $line -replace ";\s*$", " ON CONFLICT DO NOTHING;"
    $insideInsert = $false
  }

  $safeSql.Add($line)
}

Set-Content -LiteralPath $safeSeed -Value $safeSql -Encoding UTF8

try {
  & $psql @dbArgs -v ON_ERROR_STOP=1 -f $safeSeed
  if ($LASTEXITCODE -ne 0) {
    throw "Import seed không thành công."
  }
}
finally {
  Remove-Item -LiteralPath $safeSeed -Force -ErrorAction SilentlyContinue
}
```

Nếu PowerShell báo không tìm thấy `psql`, dùng đúng đường dẫn PostgreSQL ở trên.
`PGCLIENTENCODING=UTF8` giúp giữ nguyên tiếng Việt. Có thể chạy lại đoạn trên;
các bản ghi trùng khóa chính hoặc khóa duy nhất sẽ được bỏ qua. Tệp
`03_hirify_backup.sql` là bản backup, không dùng cho thao tác bổ sung dữ liệu.
Không chạy `schema.sql` trên database đang có dữ liệu.

## Redis cho OTP bằng Docker

Backend dùng Redis để lưu OTP, thời hạn OTP và thời gian chờ gửi lại. Khởi
động một Redis local bằng PowerShell:

```powershell
docker run --name hirify-redis-otp `
  -p 6379:6379 `
  -d redis:7-alpine
```

Kiểm tra container và kết nối Redis:

```powershell
docker ps --filter "name=hirify-redis-otp"
docker exec hirify-redis-otp redis-cli PING
# Kết quả mong đợi: PONG
```

Backend mặc định kết nối `localhost:6379`, nên không cần đổi cấu hình khi chạy
trên máy Windows này. Nếu cần cấu hình rõ ràng:

```powershell
$env:REDIS_HOST = "localhost"
$env:REDIS_PORT = "6379"
$env:REDIS_PASSWORD = ""
```

Redis OTP sẽ tự hết hạn các key theo TTL. Khi cần dừng nhưng vẫn giữ container:

```powershell
docker stop hirify-redis-otp
docker start hirify-redis-otp
```

Chỉ xóa container khi chắc chắn không cần dữ liệu Redis tạm thời nữa:

```powershell
docker rm -f hirify-redis-otp
```

## Tài khoản demo

Mật khẩu chung: `12345678`

| Vai trò | Email | Ghi chú |
|---|---|---|
| Admin | admin@hirify.vn | Duyệt công ty/tin tuyển dụng, kiểm tra CV |
| Recruiter MAIN_HR | recruiter@hirify.vn | Công ty đã duyệt |
| Recruiter HR | hr.pending@hirify.vn | Thành viên HR chờ duyệt |
| HR từng công ty | `hr.company02@hirify.vn` đến `hr.company35@hirify.vn` | Mỗi công ty có một MAIN_HR riêng; mật khẩu chung |
| Candidate | candidate@hirify.vn | Có hồ sơ, CV, đơn, lịch phỏng vấn, việc lưu, chat |
| Candidate cold start | candidate.empty@hirify.vn | Hồ sơ và CV trống |
| Locked account | locked@hirify.vn | `is_active = false` |

## Kịch bản

1. Public: xem danh sách tin và lọc theo địa điểm/ngành.
2. Candidate: đăng nhập, xem AI Matching, lưu việc, ứng tuyển và mở AI Chat.
3. Recruiter: xem ứng viên, cập nhật trạng thái và lịch phỏng vấn.
4. Admin: duyệt tin `PENDING_APPROVAL`, xử lý tin có nội dung “nạp tiền”.
5. CV Security: kiểm tra bản ghi `SAFE` và `SUSPICIOUS`.

Tin tuyển dụng, công ty, địa điểm, lương, kinh nghiệm và URL được lấy từ các
file nguồn trong `raw/`. Tài khoản, ứng viên, CV, chat, đơn ứng tuyển, lịch
phỏng vấn và security scan là dữ liệu synthetic phục vụ demo, không đại diện
cho người thật hoặc sự kiện thật. Đã tạo 42 file CV PDF synthetic
trong `database-seed/output/cv_pdfs/`; ứng viên cold-start không có file CV.
Các file tương ứng cũng được đồng bộ vào `hirify-backend/uploads/resumes/` và
`uploads/resumes/` ở thư mục gốc để tương thích khi backend được khởi động từ
hai thư mục khác nhau.
