@echo off
title Hirify - Start All Services

echo ==============================================================
echo              HIRIFY - KHOI DONG TOAN BO HE THONG
echo ==============================================================
echo.

:: 1. Khoi dong Docker (PostgreSQL & Redis)
echo [1/3] Dang khoi dong Docker (PostgreSQL va Redis)...
cd /d "%~dp0"
docker compose up -d 2>nul || docker-compose up -d
echo [OK] Docker da san sang.
echo.

:: 2. Khoi dong Backend: Tu dong chon run-local.ps1 (PowerShell) hoac run-local.sh (Bash)
echo [2/3] Dang khoi dong Backend [Minimized]...
if "%1"=="--sh" goto run_sh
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
echo [CANH BAO] Khong tim thay script khoi dong Backend!

:backend_done
echo [OK] Backend dang chay duoi taskbar.
echo.

:: 3. Khoi dong Frontend (npm run dev)
echo [3/3] Dang khoi dong Frontend (npm run dev) [Minimized]...
start /min "Hirify Frontend" cmd /k "cd /d "%~dp0hirify-frontend" && npm run dev"
echo [OK] Frontend dang chay duoi taskbar.
echo.

echo ==============================================================
echo   DA KHOI DONG 3 DICH VU (TERMINAL DA DUOC THU NHO):
echo   - 1. Docker:      PostgreSQL (5432) va Redis (6379)
echo   - 2. Backend:     http://localhost:8080 (minimized)
echo   - 3. Frontend:    http://localhost:5173 (minimized)
echo ==============================================================
echo.
echo Cua so nay se tu dong dong sau 5 giay...
timeout /t 5 >nul 2>&1 || ping 127.0.0.1 -n 6 >nul
exit /b 0
