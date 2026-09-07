@echo off
chcp 65001 >nul
title 小智语音服务器 - 一键部署
cd /d "%~dp0"

echo ================================================
echo  小智语音服务器 一键部署（Windows / Python 3.10）
echo ================================================
echo.

REM ---------- 1. 检查 conda ----------
where conda >nul 2>nul
if errorlevel 1 (
    echo [失败] 未找到 conda 命令。
    echo        请先安装 Miniconda（官网 https://mirrors.tuna.tsinghua.edu.cn/anaconda/miniconda/ 可下国内版），
    echo        安装时务必勾选 "Add to PATH"。
    pause
    exit /b 1
)
echo [1/5] conda 已找到，创建 Python 3.10 环境 xiaozhi-esp32-server ...
call conda create -n xiaozhi-esp32-server python=3.10 -y
if errorlevel 1 goto :err

REM ---------- 2. 安装 torch/torchaudio（CPU 版，阿里云镜像优先）----------
echo [2/5] 安装 torch / torchaudio（CPU 版，体积小；阿里云镜像优先）...
call conda run -n xiaozhi-esp32-server pip install torch==2.2.2 torchaudio==2.2.2 --index-url https://mirrors.aliyun.com/pytorch-wheels/cpu/
if errorlevel 1 (
    echo     阿里云镜像失败，改用 PyTorch 官方 CPU 源重试...
    call conda run -n xiaozhi-esp32-server pip install torch==2.2.2 torchaudio==2.2.2 --index-url https://download.pytorch.org/whl/cpu
    if errorlevel 1 goto :err
)

REM ---------- 3. 安装其余依赖 ----------
echo [3/5] 安装其余依赖（阿里云 pypi 镜像；请务必关闭 VPN，否则流量绕境外变慢）...
call conda run -n xiaozhi-esp32-server pip install -r requirements-minimal.txt -i https://mirrors.aliyun.com/pypi/simple/
if errorlevel 1 goto :err

REM ---------- 4. 下载 ASR 模型 ----------
echo [4/5] 下载 ASR 模型 SenseVoiceSmall（约 900MB，国内 modelscope 源）...
call conda run -n xiaozhi-esp32-server python models\download_models.py
if errorlevel 1 goto :err

REM ---------- 5. 生成本地配置 ----------
echo [5/5] 生成本地配置文件 ...
if not exist "data\.config.yaml" (
    copy "data\.config.example.yaml" "data\.config.yaml" >nul
    echo     已生成 data\.config.yaml（请下一步编辑：电脑IP + DeepSeek API Key）
) else (
    echo     data\.config.yaml 已存在，跳过
)

echo.
echo ================================================
echo  部署完成！接下来：
echo   1. 用记事本打开 data\.config.yaml，修改两处：
echo      - server.websocket：改成你电脑的局域网 IP
echo      - LLM.openai.api_key：填你的 DeepSeek API Key
echo   2. 双击 start.bat 启动服务器
echo   3. 设备配网 → 高级选项 → 自定义 OTA 填
echo      http://你的电脑IP:8003/xiaozhi/ota/
echo   详细说明见仓库根目录"本地小智服务器搭建记录.md"
echo ================================================
pause
exit /b 0

:err
echo.
echo [失败] 某一步出错了，请根据上方红色报错排查；
echo        可对照仓库根目录"本地小智服务器搭建记录.md" 的"常见问题速查"。
pause
exit /b 1
