# 小智语音服务器（xiaozhi-esp32-server 精简版）

> 从官方仓库 `xinnan-tech/xiaozhi-esp32-server` 提取的**核心服务器代码**，供本项目团队成员拉取使用。
> 完整的搭建过程与排错说明见仓库根目录 `本地小智服务器搭建记录.md`。

## 目录结构

```
server/
├── setup.bat                # ★ 一键部署（建环境+装依赖+下模型+生成配置）
├── start.bat                # ★ 一键启动服务器
├── requirements-minimal.txt # 最小依赖清单（本项目实际用到的模块）
├── requirements.txt         # 上游完整依赖清单（可选）
├── models/
│   └── download_models.py   # ASR 模型一键下载脚本（约 900MB，国内源）
├── app.py                   # 启动入口
├── config.yaml              # 上游默认配置（勿改）
├── core/                    # 核心逻辑（ASR/VAD/TTS/LLM 对接）
├── config/                  # 服务端配置与提示词
├── data/
│   ├── .config.example.yaml # ★ 本地配置模板（复制为 .config.yaml 使用）
│   └── bin/                 # 运行时库目录（空，由环境提供）
├── music/                   # 内置音乐素材（可选）
├── LICENSE                  # 上游 MIT 许可证
└── .gitignore               # 已忽略 models/、真实配置、缓存日志
```

## 部署步骤（新电脑，推荐一键脚本）

> 前置条件：装好 Miniconda（安装时勾选 "Add to PATH"），并关闭 VPN。

1. **双击 `setup.bat`**，它会自动完成：
   - 创建 Python 3.10 环境 `xiaozhi-esp32-server`
   - 安装 CPU 版 torch（阿里云镜像）
   - 安装最小依赖（阿里云 pypi 镜像）
   - 下载 ASR 模型 SenseVoiceSmall（modelscope 国内源，约 900MB）
   - 生成 `data/.config.yaml`（从模板复制）

2. **编辑 `data/.config.yaml`**，只改两处：
   - `server.websocket` → 你电脑的局域网 IP
   - `LLM.openai.api_key` → 你的 DeepSeek API Key

3. **双击 `start.bat` 启动服务器**。启动成功标志：日志出现 `OTA接口是` 与 `Websocket地址是` 两行。

4. **设备指向本地服务器**：设备配网 → 高级选项 → 自定义 OTA 填
   `http://<电脑IP>:8003/xiaozhi/ota/`（设备与电脑须在同一网络）。

### 手动部署（可选）
```powershell
conda create -n xiaozhi-esp32-server python=3.10 -y
conda activate xiaozhi-esp32-server
pip install torch==2.2.2 torchaudio==2.2.2 --index-url https://mirrors.aliyun.com/pytorch-wheels/cpu/
pip install -r requirements-minimal.txt -i https://mirrors.aliyun.com/pypi/simple/
python models\download_models.py
copy data\.config.example.yaml data\.config.yaml   # 然后编辑
python app.py
```

## 重要约定

- ⚠️ **严禁把 `data/.config.yaml`（含真实 API Key）提交到 git**——.gitignore 已拦截。
- 模型文件（`models/`，超 GitHub 100MB 限制）不入库，首次启动自动下载。
- 本目录是**上游代码快照**，如需更新请对照官方仓库 `xinnan-tech/xiaozhi-esp32-server`。
