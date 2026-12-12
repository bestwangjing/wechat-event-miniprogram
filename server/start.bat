@echo off
setlocal EnableDelayedExpansion
title QuJu Server - local dev

cd /d "%~dp0"
set "PORT=3000"

echo ==================================================
echo    QuJu Backend - Local Server
echo ==================================================
echo.

rem ---------- 1. Check Node ----------
where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js not found. Please install Node.js 20+
    echo         https://nodejs.org/
    goto :hold
)
for /f "tokens=*" %%v in ('node -v') do echo [OK] Node.js %%v

if not exist "node_modules" (
    echo [SETUP] Installing dependencies, please wait...
    call npm install --no-audit --no-fund
    if errorlevel 1 (
        echo [ERROR] npm install failed
        goto :hold
    )
) else (
    echo [OK] Dependencies ready
)

if not exist ".env" (
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo [SETUP] Created .env from template
        echo         Set DB_DRIVER=sqlite if you have no MySQL
    )
)

rem ---------- 2. Free port if occupied by our own old process ----------
set "PORT_BUSY="
for /f "tokens=5" %%p in ('netstat -ano 2^>nul ^| findstr /R /C:":%PORT% .*LISTENING"') do set "PORT_BUSY=%%p"

if defined PORT_BUSY (
    echo.
    echo [WARN] Port %PORT% is used by PID !PORT_BUSY!
    set "IS_OURS="
    for /f "tokens=*" %%c in ('wmic process where "ProcessId=!PORT_BUSY!" get CommandLine /value 2^>nul ^| findstr /I "tsx quju"') do set "IS_OURS=1"
    if defined IS_OURS (
        echo        Old QuJu process detected, cleaning up...
        taskkill /PID !PORT_BUSY! /T /F >nul 2>nul
        ping -n 2 127.0.0.1 >nul
    ) else (
        echo        Port is used by another program.
        echo        Close it first, or change PORT in .env
        goto :hold
    )
)

rem ---------- 3. Start ----------
echo.
echo --------------------------------------------------
echo    API      : http://localhost:%PORT%/api
echo    API Docs : http://localhost:%PORT%/docs
echo    Health   : http://localhost:%PORT%/api/health
echo --------------------------------------------------
echo    Close this window to stop the server
echo.
echo [START] Launching...
echo.

call npx tsx watch src/app.ts

rem ---------- 4. Cleanup after exit ----------
echo.
echo [STOP] Server exited, cleaning up...

set "CLEANED="
for /f "tokens=5" %%p in ('netstat -ano 2^>nul ^| findstr /R /C:":%PORT% .*LISTENING"') do (
    taskkill /PID %%p /T /F >nul 2>nul
    echo        Killed PID %%p
    set "CLEANED=1"
)
if not defined CLEANED echo        Port already free

echo [DONE] Port %PORT% released
echo.
echo This window closes in 3 seconds
ping -n 4 127.0.0.1 >nul
exit /b 0

:hold
echo.
echo Press any key to close...
pause >nul
exit /b 1
