@echo off
setlocal
title QuJu Server - Allow Firewall

echo ==================================================
echo    Allow port 3000 through Windows Firewall
echo ==================================================
echo.
echo This needs Administrator permission.
echo If Windows asks, click "Yes".
echo.

rem ---- Check admin ----
net session >nul 2>&1
if errorlevel 1 (
    echo [INFO] Requesting Administrator rights...
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

echo [OK] Running as Administrator
echo.

rem ---- Remove old rule if exists ----
netsh advfirewall firewall delete rule name="QuJu Server 3000" >nul 2>nul

rem ---- Add rule for all profiles ----
netsh advfirewall firewall add rule name="QuJu Server 3000" dir=in action=allow protocol=TCP localport=3000 profile=any
if errorlevel 1 (
    echo [ERROR] Failed to add rule
    goto :hold
)

echo.
echo [DONE] Port 3000 is now open for incoming connections
echo.
echo Verify with:  netsh advfirewall firewall show rule name="QuJu Server 3000"
echo.

:hold
echo Press any key to close...
pause >nul
exit /b 0
