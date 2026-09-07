@echo off
chcp 65001 >nul
title 小智语音服务器
cd /d "%~dp0"

echo 正在启动小智语音服务器（端口 8000 WebSocket / 8003 OTA）...
echo 启动成功的标志：日志出现 "OTA接口是" 与 "Websocket地址是" 两行
echo 按 Ctrl+C 可停止服务器
echo.

call conda run --no-capture-output -n xiaozhi-esp32-server python app.py

pause
