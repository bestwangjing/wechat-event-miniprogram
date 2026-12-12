@echo off
setlocal EnableDelayedExpansion
title QuJu Server - Network Diagnostic

set "PORT=3000"

echo ==================================================
echo    QuJu Network Diagnostic
echo ==================================================
echo.

echo [1] Local IPv4 addresses:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /C:"IPv4"') do (
    set "IP=%%a"
    set "IP=!IP: =!"
    echo     !IP!
)
echo.

echo [2] Port %PORT% listening?
set "LISTENING="
for /f "tokens=5" %%p in ('netstat -ano 2^>nul ^| findstr /R /C:":%PORT% .*LISTENING"') do (
    set "LISTENING=%%p"
)
if defined LISTENING (
    echo     YES  PID=!LISTENING!
    echo     Bound to 0.0.0.0, LAN devices can reach it
) else (
    echo     NO   server not running - start it first
)
echo.

echo [3] Inbound firewall rule for TCP %PORT%:
netsh advfirewall firewall show rule name="QuJu Server %PORT%" >nul 2>nul
if errorlevel 1 (
    echo     MISSING  - phone requests will be BLOCKED
    echo     Fix: right click allow-firewall.bat, Run as administrator
) else (
    echo     EXISTS   firewall allows incoming connections
)
echo.

echo ==================================================
echo   Test from your phone
echo ==================================================
echo   1. Phone and PC on the SAME WiFi
echo   2. Phone browser:  http://YOUR-IP:%PORT%/api/health
echo      JSON shown - network OK, check mini program config
echo      Timeout    - firewall blocking, run allow-firewall.bat
echo   3. miniprogram/config.js: ENV = lan
echo      baseUrl must use LAN IP, not localhost
echo ==================================================
echo.
echo Press any key to close...
pause >nul
