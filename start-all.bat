@echo off
setlocal EnableExtensions
title Hirify - Start System

set "MODE=docker"
set "DOCKER_BUILD=1"
set "USE_SH=0"

:parse_args
if "%~1"=="" goto args_done
if /i "%~1"=="--docker" (
    set "MODE=docker"
    shift
    goto parse_args
)
if /i "%~1"=="--no-build" (
    set "DOCKER_BUILD=0"
    shift
    goto parse_args
)
if /i "%~1"=="--dev" (
    set "MODE=dev"
    shift
    goto parse_args
)
if /i "%~1"=="--sh" (
    set "MODE=dev"
    set "USE_SH=1"
    shift
    goto parse_args
)
if /i "%~1"=="--help" goto show_help
if /i "%~1"=="-h" goto show_help
echo [LOI] Tuy chon khong hop le: %~1
echo Su dung: start-all.bat [--docker^|--no-build^|--dev^|--sh^|--help]
exit /b 1

:show_help
echo Che do su dung:
echo   start-all.bat             (mac dinh) Build va chay day du 5 container Docker Compose
echo   start-all.bat --docker    Build va chay day du 5 container Docker Compose
echo   start-all.bat --no-build  Bo qua --build trong che do Docker
echo   start-all.bat --dev       Chi chay PostgreSQL va Redis bang Docker, chay Backend ^& Frontend native
echo   start-all.bat --sh        Che do --dev dung Git Bash (run-local.sh) cho Backend
exit /b 0

:args_done
cd /d "%~dp0"

:: Doc bien mac dinh tu .env neu chua export
if exist ".env" (
    for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do (
        if not "%%~A"=="" if not defined %%~A set "%%~A=%%~B"
    )
)

if not defined FRONTEND_PORT set "FRONTEND_PORT=5173"
if not defined BACKEND_PORT set "BACKEND_PORT=8080"
if not defined ML_HYBRID_PORT set "ML_HYBRID_PORT=8006"
if not defined POSTGRES_PORT set "POSTGRES_PORT=5432"
if not defined REDIS_PORT set "REDIS_PORT=6379"
if not defined HIRIFY_ML_V6_MODEL_HOST_PATH set "HIRIFY_ML_V6_MODEL_HOST_PATH=.\hirify-ml-v6\models\hirify_emscad_virecax_fulltext\full"

docker info >nul 2>&1
if errorlevel 1 (
    echo [LOI] Docker daemon chua hoat dong. Hay khoi dong Docker Desktop truoc.
    exit /b 1
)

echo ==============================================================
echo              HIRIFY - KHOI DONG HE THONG (%MODE%)
echo ==============================================================
echo.

if /i "%MODE%"=="docker" goto mode_docker
goto mode_dev

:mode_docker
:: Kiem tra trong so Hybrid V6 chinh thuc
if not exist "%HIRIFY_ML_V6_MODEL_HOST_PATH%\best_model.pt" (
    echo [LOI] Thieu best_model.pt tai: %HIRIFY_ML_V6_MODEL_HOST_PATH%
    echo       Xem huong dan tai hirify-ml-v6\models\README.md hoac cap nhat .env.
    exit /b 1
)
if not exist "%HIRIFY_ML_V6_MODEL_HOST_PATH%\encoder_config\config.json" (
    echo [LOI] Thieu encoder_config\config.json tai: %HIRIFY_ML_V6_MODEL_HOST_PATH%
    exit /b 1
)
if not exist "%HIRIFY_ML_V6_MODEL_HOST_PATH%\tokenizer\tokenizer_config.json" (
    echo [LOI] Thieu tokenizer\tokenizer_config.json tai: %HIRIFY_ML_V6_MODEL_HOST_PATH%
    exit /b 1
)

:: Phat hien cong bi chiem boi tien trinh khong phai Docker
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ports = @(@{S='frontend';P=%FRONTEND_PORT%},@{S='backend';P=%BACKEND_PORT%},@{S='ml-hybrid-v6';P=%ML_HYBRID_PORT%},@{S='postgres';P=%POSTGRES_PORT%},@{S='redis';P=%REDIS_PORT%}); " ^
  "$running = @(docker compose ps --status running --services 2>$null); " ^
  "$bad = @(); " ^
  "foreach ($it in $ports) { if ($running -contains $it.S) { continue }; $c = Get-NetTCPConnection -State Listen -LocalPort $it.P -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $pn = (Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue).ProcessName; if ($pn -notmatch 'docker|wsl|vpnkit|com\.docker') { $bad += \"Cong $($it.P) ($($it.S)): $pn (PID $($c.OwningProcess))\" } } }; " ^
  "if ($bad.Count -gt 0) { Write-Error ('Phat hien xung dot cong: ' + ($bad -join '; ')); exit 1 }"
if errorlevel 1 (
    echo [LOI] Hay dung tien trinh chiem cong hoac doi cong trong .env roi chay lai.
    exit /b 1
)

if "%DOCKER_BUILD%"=="1" (
    echo [1/3] Dang build va khoi dong day du 5 dich vu bang Docker Compose...
    docker compose up -d --build
) else (
    echo [1/3] Dang khoi dong day du 5 dich vu (--no-build)...
    docker compose up -d
)
if errorlevel 1 (
    echo [LOI] docker compose up that bai.
    exit /b 1
)

echo [2/3] Dang kiem tra healthcheck tung dich vu...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "function Wait-Url($url, $label, $sec) { $end=(Get-Date).AddSeconds($sec); while ((Get-Date) -lt $end) { try { $r=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 3 -ErrorAction Stop; if ($r.StatusCode -eq 200) { Write-Host \"[OK] $label san sang\"; return } } catch {}; Start-Sleep -Seconds 2 }; Write-Error \"Timeout $label\"; exit 1 }; " ^
  "$end=(Get-Date).AddSeconds(180); $mlOk=$false; while ((Get-Date) -lt $end) { try { $h=Invoke-RestMethod -Uri 'http://127.0.0.1:%ML_HYBRID_PORT%/health' -TimeoutSec 3 -ErrorAction Stop; if ($h.status -eq 'ready' -and $h.model_info.model -eq 'XLM-R EMSCAD + ViReCAX Full-text' -and [Math]::Abs([double]$h.model_info.threshold - 0.23) -lt 1e-9) { Write-Host '[OK] Hybrid V6 san sang (XLM-R EMSCAD + ViReCAX Full-text, threshold=0.23)'; $mlOk=$true; break } elseif ($h.status -eq 'ready') { Write-Error 'Hybrid V6 sai model/threshold'; exit 1 } } catch {}; Start-Sleep -Seconds 2 }; " ^
  "if (-not $mlOk) { Write-Error 'Timeout Hybrid V6'; exit 1 }; " ^
  "Wait-Url 'http://127.0.0.1:%BACKEND_PORT%/actuator/health' 'Backend API' 180; " ^
  "Wait-Url 'http://127.0.0.1:%FRONTEND_PORT%/healthz' 'Frontend' 60"
if errorlevel 1 (
    echo [LOI] Mot hoac nhieu dich vu chua dat trang thai healthy. Kiem tra: docker compose ps
    exit /b 1
)

echo.
echo [3/3] ========================================================
echo   HIRIFY DA SAN SANG (CHE DO DOCKER COMPOSE):
echo   - 1. Frontend:     http://localhost:%FRONTEND_PORT%
echo   - 2. Backend API:  http://localhost:%BACKEND_PORT%/actuator/health
echo   - 3. Swagger UI:   http://localhost:%BACKEND_PORT%/swagger-ui.html
echo   - 4. Hybrid V6 ML: http://127.0.0.1:%ML_HYBRID_PORT%/health
echo   - 5. PostgreSQL:   localhost:%POSTGRES_PORT% ^| Redis: localhost:%REDIS_PORT%
echo.
echo   Kiem tra trang thai: docker compose ps
echo   Dung (giu du lieu):  docker compose down
echo ==============================================================
exit /b 0

:mode_dev
:: Phat hien xung dot container Docker backend/frontend hoac cong da bi chiem
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$running = @(docker compose ps --status running --services 2>$null); " ^
  "$bad = @(); " ^
  "foreach ($it in @(@{S='backend';P=%BACKEND_PORT%},@{S='frontend';P=%FRONTEND_PORT%})) { if ($running -contains $it.S) { $bad += \"Container Docker '$($it.S)' dang chay (cong $($it.P)). Dung thu cong: docker compose stop backend frontend\" } else { $c = Get-NetTCPConnection -State Listen -LocalPort $it.P -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $pn = (Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue).ProcessName; $bad += \"Cong $($it.P) ($($it.S)) dang bi chiem boi $pn (PID $($c.OwningProcess))\" } } }; " ^
  "if ($bad.Count -gt 0) { Write-Error ($bad -join '; '); exit 1 }"
if errorlevel 1 (
    echo [LOI] Script KHONG tu y dung he thong demo hay xoa volume Docker.
    exit /b 1
)

if not exist "%~dp0hirify-backend\.env.local" (
    if /i not "%SPRING_PROFILES_ACTIVE%"=="dev" (
        echo [LOI] Khong tim thay hirify-backend\.env.local. Hay tao tu hirify-backend\.env.example.
        exit /b 1
    )
)

echo [1/3] Dang khoi dong ha tang Docker (chi PostgreSQL va Redis)...
docker compose up -d postgres redis
if errorlevel 1 (
    echo [LOI] Khong the khoi dong PostgreSQL/Redis.
    exit /b 1
)

echo [2/3] Dang khoi dong Backend native [Minimized]...
if "%USE_SH%"=="1" goto run_sh
where powershell >nul 2>&1
if %errorlevel% equ 0 (
    if exist "%~dp0hirify-backend\run-local.ps1" (
        start /min "Hirify Backend" powershell -NoExit -ExecutionPolicy Bypass -Command "cd '%~dp0hirify-backend'; .\run-local.ps1"
        goto backend_done
    )
)

:run_sh
if exist "%~dp0hirify-backend\run-local.sh" (
    start /min "Hirify Backend" bash -c "cd '%~dp0hirify-backend' && ./run-local.sh"
    goto backend_done
)
echo [LOI] Khong tim thay script khoi dong Backend!
exit /b 1

:backend_done
echo [3/3] Dang khoi dong Frontend native (npm run dev) [Minimized]...
start /min "Hirify Frontend" cmd /k "cd /d "%~dp0hirify-frontend" && npm run dev -- --port %FRONTEND_PORT% --strictPort"

echo Dang cho Backend va Frontend san sang...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "function Wait-Url($url, $label, $sec) { $end=(Get-Date).AddSeconds($sec); while ((Get-Date) -lt $end) { try { $r=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 3 -ErrorAction Stop; if ($r.StatusCode -eq 200) { Write-Host \"[OK] $label san sang\"; return } } catch {}; Start-Sleep -Seconds 2 }; Write-Error \"Timeout $label\"; exit 1 }; " ^
  "Wait-Url 'http://127.0.0.1:%BACKEND_PORT%/actuator/health' 'Backend API (native)' 180; " ^
  "Wait-Url 'http://127.0.0.1:%FRONTEND_PORT%' 'Frontend (native)' 120"
if errorlevel 1 (
    echo [LOI] Backend hoac Frontend native chua san sang.
    exit /b 1
)

echo.
echo ==============================================================
echo   HIRIFY DA SAN SANG (CHE DO NATIVE DEV):
echo   - 1. Docker:   PostgreSQL (%POSTGRES_PORT%) va Redis (%REDIS_PORT%)
echo   - 2. Backend:  http://localhost:%BACKEND_PORT% (native)
echo   - 3. Frontend: http://localhost:%FRONTEND_PORT% (native)
echo ==============================================================
exit /b 0
