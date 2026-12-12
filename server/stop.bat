@echo off
setlocal EnableDelayedExpansion
title QuJu Server - stop

set "PORT=3000"

echo ==================================================
echo    QuJu Backend - Stop Server
echo ==================================================
echo.

set "FOUND="
for /f "tokens=5" %%p in ('netstat -ano 2^>nul ^| findstr /R /C:":%PORT% .*LISTENING"') do (
    set "FOUND=1"
    echo [STOP] Killing PID %%p
    taskkill /PID %%p /T /F >nul 2>nul
)

if not defined FOUND (
    echo [INFO] No server running on port %PORT%
) else (
    echo [DONE] Server stopped, port %PORT% released
)

echo.
echo This window closes in 3 seconds
ping -n 4 127.0.0.1 >nul
exit /b 0
