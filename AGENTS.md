# 给接手的人和 AI 的说明

这个仓库是儿童无屏英语听写陪练。现在有三套工程，设备固件不在仓库里。

判分只放在 `backend/` 的 `PracticeService`。语音服务负责听和说，不自己判断对错，也不把听写交给大模型。密钥、令牌、数据库密码只放在本机环境变量或被 git 忽略的 `server/data/.config.yaml`，不要写进提交。每个功能里程碑单独开一个 PR。

## 三套工程

| 目录 | 是什么 | 怎么和别人连 |
| --- | --- | --- |
| `server/` | 小智语音服务（Python）。设备连这里 | WebSocket `8000`，OTA 和文字注入 `8003`。听写时用 HTTP 调后端 |
| `backend/` | 网页和听写的后端（Spring Boot、MySQL） | 端口 `8081`。孩子用登录 JWT；设备用 `X-Device-Token` |
| `frontend/` | 网页（React、Vite） | 开发时把 `/api`、`/auth`、`/user` 代理到 `8081` |

设备跑的是小智官方固件，源码不在本仓库。配网后把自定义 OTA 指到 `http://<电脑IP>:8003/xiaozhi/ota/`，设备会来连 `ws://<电脑IP>:8000/xiaozhi/v1/`。

听写流程：孩子说「开始听写」→ 语音服务向后端要一题 → 用 TTS 播中文意思 → 下一句识别结果抽成英文字母，原文另存 → 后端判分并写入 `practice_item` → 终端播对错。意图配置保持 `nointent`，不靠大模型打分。

## 过程数据

判分仍只在 `PracticeService`。过程信号写在同一题上：`source`（`WEB` 或 `DEVICE`）、`repeat_count`、`pause_ms`、`response_ms`（从播报到作答）、`asr_text`、`elapsed_ms`。网页提交答案时可以带这些可选字段；不带时来源记为 `WEB`。

设备用 `X-Device-Token` 调用：

- `POST /api/device/sessions/{sessionId}/items/{itemId}/answer`，正文可加 `repeatCount`、`pauseMs`、`responseMs`
- `POST /api/device/events`，正文 `{ "events": [ { "type": "word_played", "sessionId": "...", ...任意字段 } ] }`。已知字段取出类型、会话和时间，整段 JSON 原样存进 `practice_event.payload`。一次最多 100 条。

登录后查看：

- `GET /api/vocabulary/catalog`、`POST/PUT/DELETE /api/vocabulary/words`
- `GET/POST/PUT/DELETE /api/knowledge/{code}`
- `GET /api/practice/attempts`、`GET /api/practice/events?sessionKey=`
- `GET /api/practice/report`
- `GET /api/practice/device-activity`（最近一次设备作答和今天的设备题数，不表示设备在线。今天按北京时间）

已有数据库启动时会补列，不会清空账号和练习。词表页、知识点页、作答记录、学习报告和工作台上的设备状态读这些接口。错因诊断和自动补救策略还没做。

## 本地启动

需要 JDK 17 或当前已验证过的 21、Maven（可用 `backend/mvnw`）、Python 3.10（本环境 3.12 也能装上依赖）、Node.js 22、MySQL 8 或 MariaDB、ffmpeg。

### 数据库

```sql
CREATE DATABASE IF NOT EXISTS mindlink CHARACTER SET utf8mb4;
```

连接账号要能建表。后端启动时会执行 `schema.sql` 和 `data.sql`（6 个单元、37 个词）。

PowerShell：

```powershell
$env:ASSISTIVE_DB_USER = '你的数据库用户名'
$env:ASSISTIVE_DB_PASSWORD = '你的数据库密码'
$env:ASSISTIVE_JWT_SECRET = '自己设的一长串随机字符'
$env:ASSISTIVE_DEVICE_TOKEN = '自己设的设备服务令牌'
$env:ASSISTIVE_DEVICE_USER_PASSWORD = '演示账号的网页登录密码'
cd backend
.\mvnw.cmd spring-boot:run
```

`ASSISTIVE_DEVICE_TOKEN` 和 `ASSISTIVE_DEVICE_USER_PASSWORD` 不设的话，网页练习仍可用，设备听写接口会拒绝。设了之后，首次启动会创建用户 `device-demo`（可用 `ASSISTIVE_DEVICE_USERNAME` 改名）。用这个账号登录网页，就能在作答记录里看到设备听写。

数据库不在本机 `3306` 时，再设 `ASSISTIVE_DB_URL`。后端端口默认 `8081`，可用 `ASSISTIVE_PORT` 修改。

### 语音服务

在 `server/` 下：

```powershell
conda create -n xiaozhi-esp32-server python=3.10 -y
conda activate xiaozhi-esp32-server
pip install torch==2.2.2 torchaudio==2.2.2 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements-minimal.txt
python models\download_models.py
copy data\.config.example.yaml data\.config.yaml
```

然后编辑 `server/data/.config.yaml`（这个文件已被 git 忽略）：

- `server.websocket`：电脑的局域网 IP，例如 `ws://192.168.1.20:8000/xiaozhi/v1/`
- `LLM.openai.api_key`：DeepSeek 密钥。只闲聊时需要。听写判分不需要它
- `dictation.device_token`：和后端 `ASSISTIVE_DEVICE_TOKEN` 写成同一个
- `dictation.backend_url`：后端地址，本机是 `http://127.0.0.1:8081`
- `dictation.enable_text_inject`：用脚本喂文字时设为 `true`。真机测试时改回 `false`

`python models\download_models.py` 会下载语音识别模型，并把 Silero 人声检测模型放到代码要读的路径。服务启动不会自动下载 Silero。

启动：

```powershell
cd server
python app.py
```

日志里出现 `OTA接口是` 和 `Websocket地址是` 就说明起来了。没有 DeepSeek 密钥时会有一条密钥未设置的错误，听写仍然可以测。

### 网页

```powershell
cd frontend
npm ci
npm run dev
```

打开 Vite 给出的地址。设备听写的记录用 `device-demo` 登录后，在作答记录里查看。

### 不接麦克风的初测

后端和语音服务都启动，且 `enable_text_inject` 为 `true`：

```powershell
$env:ASSISTIVE_DEVICE_TOKEN = '和配置文件里相同的令牌'
$env:ASSISTIVE_DEVICE_USER_PASSWORD = '演示账号密码'
python scripts\e2e_dictation.py
```

脚本会依次发送「开始听写」和「mak」，并检查登录后的历史接口。

## 测试

后端（要有真实的 MySQL 或 MariaDB，库可以是空的 `mindlink`）：

```powershell
$env:ASSISTIVE_DB_USER = 'mindlink'
$env:ASSISTIVE_DB_PASSWORD = 'mindlink'
$env:ASSISTIVE_JWT_SECRET = 'test-jwt-secret-for-mindlink-device-practice'
$env:ASSISTIVE_DEVICE_TOKEN = 'test-device-token'
$env:ASSISTIVE_DEVICE_USER_PASSWORD = 'test-device-pass'
cd backend
.\mvnw.cmd test
```

语音服务：

```powershell
cd server
pip install -r requirements-test.txt
python -m pytest tests -q
```

`requirements-test.txt` 只有 pytest 相关包，运行服务不用装。

## 约定

- 真实密钥不进 git。`server/data/.config.yaml` 必须保持被忽略。`server/config.yaml` 里的天气 key 只留占位符。
- 对错、用时、是否写入 `practice_item`，只由后端 `PracticeService` 决定。
- 设备凭证是请求头 `X-Device-Token`，和网页 `Authorization: Bearer <JWT>` 分开。不要把设备令牌塞进 JWT 过滤器。
- 听写状态在 `server/core/dictation/`。改播报话术时保持短句，给孩子听。
- 一个里程碑一个 PR，基于 `main`。错因诊断规则留到下一个里程碑，不要塞进过程数据这一版。
