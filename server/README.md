# 小智语音服务器（xiaozhi-esp32-server 精简版）

> 从官方仓库 `xinnan-tech/xiaozhi-esp32-server` 提取的**核心服务器代码**，供本项目团队成员拉取使用。
> 完整的搭建过程与排错说明见仓库根目录 `本地小智服务器搭建记录.md`。

## 目录结构

```
server/
├── app.py                # 启动入口
├── requirements.txt      # Python 依赖
├── config.yaml           # 上游默认配置（勿改）
├── core/                 # 核心逻辑（ASR/VAD/TTS/LLM 对接）
├── config/               # 服务端配置与提示词
├── data/
│   ├── .config.example.yaml   # ★ 本地配置模板（复制为 .config.yaml 使用）
│   └── bin/                   # 运行时库目录（空，由环境提供）
├── music/                # 内置音乐素材（可选）
└── .gitignore            # 已忽略 models/、真实配置、缓存日志
```

## 部署步骤（Windows）

1. **准备 Python 环境**（Miniconda，建议装在项目目录下，勿占 C 盘）：
   ```powershell
   conda create -n xiaozhi-esp32-server python=3.10 -y
   conda activate xiaozhi-esp32-server
   ```

2. **安装依赖**（国内加速，务必关闭 VPN，否则镜像流量绕境外变慢）：
   ```powershell
   pip install -r requirements.txt -i https://mirrors.aliyun.com/pypi/simple/
   ```

3. **生成本地配置**（模板不含真实 API Key）：
   复制 `data/.config.example.yaml` → `data/.config.yaml`，然后修改：
   - `server.websocket`：改成你电脑的局域网 IP
   - `LLM.openai.api_key`：填你们自己的 DeepSeek API Key

4. **启动服务器**（首次启动会自动下载 ASR 模型到 `models/`，约 900MB，需耐心等待）：
   ```powershell
   python app.py
   ```
   启动成功标志：日志出现 `OTA接口是` 与 `Websocket地址是` 两行。

5. **设备指向本地服务器**：设备配网 → 高级选项 → 自定义 OTA 填
   `http://<电脑IP>:8003/xiaozhi/ota/`（设备与电脑须在同一网络）。

## 重要约定

- ⚠️ **严禁把 `data/.config.yaml`（含真实 API Key）提交到 git**——.gitignore 已拦截。
- 模型文件（`models/`，超 GitHub 100MB 限制）不入库，首次启动自动下载。
- 本目录是**上游代码快照**，如需更新请对照官方仓库 `xinnan-tech/xiaozhi-esp32-server`。
