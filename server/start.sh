#!/usr/bin/env bash
# 趣聚后端 · 本地启动脚本（macOS / Linux / Git Bash）
set -e
cd "$(dirname "$0")"

echo "=========================================="
echo "  趣聚后端 · 本地启动"
echo "=========================================="
echo

if [ ! -d node_modules ]; then
  echo "[1/3] 首次运行，安装依赖..."
  npm install
else
  echo "[1/3] 依赖已安装，跳过"
fi

if [ ! -f .env ]; then
  echo "[2/3] 未找到 .env，从模板创建..."
  cp .env.example .env
  echo "      已创建 .env，请检查配置后重新运行"
  echo "      本地无 MySQL 时，确保 DB_DRIVER=sqlite"
  exit 0
else
  echo "[2/3] 配置文件已存在"
fi

echo "[3/3] 启动服务..."
echo
echo "------------------------------------------"
echo "  接口地址: http://localhost:3000/api"
echo "  健康检查: http://localhost:3000/api/health"
echo "  按 Ctrl+C 停止服务"
echo "------------------------------------------"
echo

exec npm run dev
