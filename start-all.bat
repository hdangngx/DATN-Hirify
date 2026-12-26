@echo off
setlocal EnableExtensions
title Hirify - Start System

set "MODE=dev"
set "DOCKER_BUILD=1"
set "SKIP_ML=0"
set "ML_STRICT=0"
set "USE_SH=0"

:parse_args
if "%~1"=="" goto args_done
if /i "%~1"=="--docker" (
    set "MODE=docker"
    set "ML_STRICT=1"
    shift
    goto parse_args
)
if /i "%~1"=="--no-build" (
    set "MODE=docker"
    set "DOCKER_BUILD=0"
    shift
    goto parse_args
)
if /i "%~1"=="--no-ml" (
    set "MODE=docker"
    set "SKIP_ML=1"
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
echo Su dung: start-all.bat [--docker^|--no-build^|--no-ml^|--dev^|--sh^|--help]
exit /b 1

:show_help
echo Che do su dung:
echo   start-all.bat             (mac dinh) Chay PostgreSQL ^& Redis bang Docker, mo 2 terminal minimized cho Backend ^& Frontend native
echo   start-all.bat --dev       Giong mac dinh (mo 2 terminal minimized Backend ^& Frontend native)
echo   start-all.bat --sh        Che do --dev dung Git Bash (run-local.sh) cho Backend
echo   start-all.bat --docker    Build va chay day du 5 container Docker Compose (bat buoc co trong so ML)
echo   start-all.bat --no-ml     Chay 4 container Docker Compose (bo qua Hybrid V6 ML, khong can best_model.pt)
echo   start-all.bat --no-build  Bo qua --build trong che do Docker
exit /b 0

:args_done
cd /d "%~dp0"
:: Chuan hoa chu cai o dia viet hoa (vd: c:\ -> C:\) de tranh loi fs.read cua Buildx Bake tren Windows
for /f "usebackq delims=" %%D in (`powershell -NoProfile -Command "$p=(Get-Location).Path; $p.Substring(0,1).ToUpper() + $p.Substring(1)"`) do cd /d "%%D"

:: Doc bien mac dinh tu .env neu chua export
if exist ".env" (
    for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do (
        set "ENV_KEY=%%~A"
        set "ENV_VAL=%%B"
        call :set_env_default
    )
    set "ENV_KEY="
    set "ENV_VAL="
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
set "COMPOSE_CMD=docker compose"
set "SERVICE_COUNT=5"
if "%SKIP_ML%"=="1" (
    set "COMPOSE_CMD=docker compose -f docker-compose.yml -f docker-compose.no-ml.yml"
    set "SERVICE_COUNT=4"
    echo [LUU Y] Che do --no-ml: bo qua dich vu Hybrid V6 ML ^(ML_HYBRID_ENABLED=false^).
    goto skip_ml_check
)

:: Kiem tra trong so Hybrid V6 chinh thuc
set "ML_MISSING="
if not exist "%HIRIFY_ML_V6_MODEL_HOST_PATH%\best_model.pt" (
    set "ML_MISSING=best_model.pt"
) else if not exist "%HIRIFY_ML_V6_MODEL_HOST_PATH%\encoder_config\config.json" (
    set "ML_MISSING=encoder_config\config.json"
) else if not exist "%HIRIFY_ML_V6_MODEL_HOST_PATH%\tokenizer\tokenizer_config.json" (
    set "ML_MISSING=tokenizer\tokenizer_config.json"
)
if not defined ML_MISSING goto skip_ml_check
if "%ML_STRICT%"=="1" goto ml_missing_error
set "SKIP_ML=1"
set "COMPOSE_CMD=docker compose -f docker-compose.yml -f docker-compose.no-ml.yml"
set "SERVICE_COUNT=4"
echo [CANH BAO] Thieu %ML_MISSING% tai: %HIRIFY_ML_V6_MODEL_HOST_PATH%
echo            Tu dong chuyen sang che do --no-ml ^(4 container, ML_HYBRID_ENABLED=false^).
echo            Neu can chay day du 5 container, dat model theo hirify-ml-v6\models\README.md.
echo.
goto skip_ml_check

:ml_missing_error
echo [LOI] Thieu %ML_MISSING% tai: %HIRIFY_ML_V6_MODEL_HOST_PATH%
echo       Xem huong dan tai hirify-ml-v6\models\README.md hoac cap nhat .env.
echo       Neu chua co trong so, co the chay: start-all.bat --no-ml
exit /b 1

:skip_ml_check
:: Phat hien cong bi chiem boi tien trinh khong phai Docker
set "CHECK_PORTS=@{S='frontend';P=%FRONTEND_PORT%},@{S='backend';P=%BACKEND_PORT%},@{S='ml-hybrid-v6';P=%ML_HYBRID_PORT%},@{S='postgres';P=%POSTGRES_PORT%},@{S='redis';P=%REDIS_PORT%}"
if "%SKIP_ML%"=="1" set "CHECK_PORTS=@{S='frontend';P=%FRONTEND_PORT%},@{S='backend';P=%BACKEND_PORT%},@{S='postgres';P=%POSTGRES_PORT%},@{S='redis';P=%REDIS_PORT%}"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ports = @(%CHECK_PORTS%); " ^
  "$running = @(%COMPOSE_CMD% ps --status running --services 2>$null); " ^
  "$bad = @(); " ^
  "foreach ($it in $ports) { if ($running -contains $it.S) { continue }; $c = Get-NetTCPConnection -State Listen -LocalPort $it.P -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $pn = (Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue).ProcessName; if ($pn -notmatch 'docker|wsl|vpnkit|com\.docker') { $bad += \"Cong $($it.P) ($($it.S)): $pn (PID $($c.OwningProcess))\" } } }; " ^
  "if ($bad.Count -gt 0) { Write-Error ('Phat hien xung dot cong: ' + ($bad -join '; ')); exit 1 }; exit 0"
if errorlevel 1 (
    echo [LOI] Hay dung tien trinh chiem cong hoac doi cong trong .env roi chay lai.
    exit /b 1
)

if "%DOCKER_BUILD%"=="1" (
    echo [1/3] Dang build va khoi dong %SERVICE_COUNT% dich vu bang Docker Compose...
    %COMPOSE_CMD% up -d --build
) else (
    echo [1/3] Dang khoi dong %SERVICE_COUNT% dich vu ^(--no-build^)...
    %COMPOSE_CMD% up -d
)
if errorlevel 1 (
    echo [LOI] docker compose up that bai.
    exit /b 1
)

echo [2/3] Dang kiem tra healthcheck tung dich vu...
if "%SKIP_ML%"=="1" goto wait_no_ml
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "function Wait-Url($url, $label, $sec) { $end=(Get-Date).AddSeconds($sec); while ((Get-Date) -lt $end) { try { $r=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 3 -ErrorAction Stop; if ($r.StatusCode -eq 200) { Write-Host \"[OK] $label san sang\"; return } } catch {}; Start-Sleep -Seconds 2 }; Write-Error \"Timeout $label\"; exit 1 }; " ^
  "$end=(Get-Date).AddSeconds(180); $mlOk=$false; while ((Get-Date) -lt $end) { try { $h=Invoke-RestMethod -Uri 'http://127.0.0.1:%ML_HYBRID_PORT%/health' -TimeoutSec 3 -ErrorAction Stop; if ($h.status -eq 'ready' -and $h.model_info.model -eq 'XLM-R EMSCAD + ViReCAX Full-text' -and [Math]::Abs([double]$h.model_info.threshold - 0.23) -lt 1e-9) { Write-Host '[OK] Hybrid V6 san sang (XLM-R EMSCAD + ViReCAX Full-text, threshold=0.23)'; $mlOk=$true; break } elseif ($h.status -eq 'ready') { Write-Error 'Hybrid V6 sai model/threshold'; exit 1 } } catch {}; Start-Sleep -Seconds 2 }; " ^
  "if (-not $mlOk) { Write-Error 'Timeout Hybrid V6'; exit 1 }; " ^
  "Wait-Url 'http://127.0.0.1:%BACKEND_PORT%/actuator/health' 'Backend API' 180; " ^
  "Wait-Url 'http://127.0.0.1:%FRONTEND_PORT%/healthz' 'Frontend' 60"
goto health_checked

:wait_no_ml
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "function Wait-Url($url, $label, $sec) { $end=(Get-Date).AddSeconds($sec); while ((Get-Date) -lt $end) { try { $r=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 3 -ErrorAction Stop; if ($r.StatusCode -eq 200) { Write-Host \"[OK] $label san sang\"; return } } catch {}; Start-Sleep -Seconds 2 }; Write-Error \"Timeout $label\"; exit 1 }; " ^
  "Wait-Url 'http://127.0.0.1:%BACKEND_PORT%/actuator/health' 'Backend API' 180; " ^
  "Wait-Url 'http://127.0.0.1:%FRONTEND_PORT%/healthz' 'Frontend' 60"

:health_checked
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
if "%SKIP_ML%"=="1" (
echo   - 4. Hybrid V6 ML: [DA BO QUA - che do --no-ml]
) else (
echo   - 4. Hybrid V6 ML: http://127.0.0.1:%ML_HYBRID_PORT%/health
)
echo   - 5. PostgreSQL:   localhost:%POSTGRES_PORT% ^| Redis: localhost:%REDIS_PORT%
echo.
echo   Kiem tra trang thai: docker compose ps
echo   Dung (giu du lieu):  docker compose down
echo ==============================================================
exit /b 0

:mode_dev
:: Neu container Docker backend/frontend dang chay tu lan truoc thi dung (KHONG xoa volume) de tranh xung dot cong
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$running = @(docker compose ps --status running --services 2>$null); " ^
  "$toStop = @($running | Where-Object { $_ -in @('backend','frontend') }); " ^
  "if ($toStop.Count -gt 0) { Write-Host ('[LUU Y] Dung container Docker ' + ($toStop -join ', ') + ' (giu nguyen du lieu)...'); docker compose stop @toStop | Out-Null; if ($LASTEXITCODE -ne 0) { exit 1 } }"
if errorlevel 1 (
    echo [LOI] Khong the dung container Docker backend/frontend.
    exit /b 1
)

:: Phat hien cong bi chiem boi tien trinh khac
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$bad = @(); " ^
  "foreach ($it in @(@{S='backend';P=%BACKEND_PORT%},@{S='frontend';P=%FRONTEND_PORT%})) { $c = Get-NetTCPConnection -State Listen -LocalPort $it.P -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $pn = (Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue).ProcessName; $bad += \"Cong $($it.P) ($($it.S)) dang bi chiem boi $pn (PID $($c.OwningProcess))\" } }; " ^
  "if ($bad.Count -gt 0) { Write-Error ($bad -join '; '); exit 1 }; exit 0"
if errorlevel 1 (
    echo [LOI] Hay dung tien trinh chiem cong hoac doi cong trong .env roi chay lai.
    exit /b 1
)

if not exist "%CD%\hirify-backend\.env.local" (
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
    if exist "%CD%\hirify-backend\run-local.ps1" (
        start /min "Hirify Backend" /D "%CD%\hirify-backend" powershell -NoExit -ExecutionPolicy Bypass -File ".\run-local.ps1"
        goto backend_done
    )
)

:run_sh
if exist "%CD%\hirify-backend\run-local.sh" (
    start /min "Hirify Backend" /D "%CD%\hirify-backend" bash -c "./run-local.sh"
    goto backend_done
)
echo [LOI] Khong tim thay script khoi dong Backend!
exit /b 1

:backend_done
echo [3/3] Dang khoi dong Frontend native (npm run dev) [Minimized]...
start /min "Hirify Frontend" /D "%CD%\hirify-frontend" cmd /k "npm run dev -- --port %FRONTEND_PORT% --strictPort"

echo.
echo ==============================================================
echo   HIRIFY DA KHOI DONG (CHE DO NATIVE DEV):
echo   - 1. Docker:   PostgreSQL (%POSTGRES_PORT%) va Redis (%REDIS_PORT%)
echo   - 2. Backend:  http://localhost:%BACKEND_PORT% (cua so minimized)
echo   - 3. Frontend: http://localhost:%FRONTEND_PORT% (cua so minimized)
echo.
echo   Cua so terminal nay se tu dong sau 3 giay...
echo ==============================================================
timeout /t 3 /nobreak >nul 2>&1 || ping -n 4 127.0.0.1 >nul
exit /b 0

:set_env_default
for /f "tokens=1" %%K in ("%ENV_KEY%") do set "ENV_KEY=%%K"
if not defined ENV_KEY exit /b 0
if defined %ENV_KEY% exit /b 0
if not defined ENV_VAL exit /b 0
setlocal EnableDelayedExpansion
set "V=!ENV_VAL!"
if not "!V:~1,1!"=="" (
    set "Q=!V:~0,1!"
    set "E=!V:~-1!"
    set "Q_DQ=!Q:"=!"
    set "E_DQ=!E:"=!"
    if not defined Q_DQ if not defined E_DQ set "V=!V:~1,-1!"
    if "!Q!"=="'" if "!E!"=="'" set "V=!V:~1,-1!"
)
for /f "delims=" %%V in ("!V!") do (
    endlocal
    set "%ENV_KEY%=%%V"
    exit /b 0
)
endlocal
exit /b 0
