@echo off
chcp 65001 >nul
title 趣聚后端服务
cd /d "%~dp0"

echo ==========================================
echo   趣聚后端 · 本地启动
echo ==========================================
echo.

if not exist "node_modules" (
    echo [1/3] 首次运行，安装依赖...
    call npm install
    if errorlevel 1 goto :fail
) else (
    echo [1/3] 依赖已安装，跳过
)

if not exist ".env" (
    echo [2/3] 未找到 .env，从模板创建...
    copy .env.example .env >nul
    echo       已创建 .env，请检查配置后重新运行
    echo       本地无 MySQL 时，确保 DB_DRIVER=sqlite
    pause
    exit /b 0
) else (
    echo [2/3] 配置文件已存在
)

echo [3/3] 启动服务...
echo.
echo ------------------------------------------
echo   接口地址: http://localhost:3000/api
echo   健康检查: http://localhost:3000/api/health
echo   按 Ctrl+C 停止服务
echo ------------------------------------------
echo.

call npm run dev
goto :eof

:fail
echo.
echo 启动失败，请检查上面的错误信息
pause
