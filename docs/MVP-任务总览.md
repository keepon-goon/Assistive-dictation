# MVP 任务总览（小智 AI 写伴）

> 团队人类 + AI 共读的总览入口。任何新成员加入 / AI 接手任务，先读本文档。
> **AI 协作入口**：本文档配套一个 CodeBuddy Skill（`./.codebuddy/skills/xiaozhi-write-helper-mvp/`），AI 接到任务时会自动加载。
> **最后校验日期：2026-10-07**（路径 / 端口 / 技术栈口径与 `CLAUDE.md`、Skill references 保持一致）

---

## 1. 一句话

**小智 AI 写伴** = 无屏语音机器人（孩子端）+ 拍照 OCR 词表生成（家长端）+ 过程数据可视化（家长端）+ 规则化错因诊断（后端）。
孩子对机器人说英语完成听写 / 跟读 / 复习；家长用手机拍照上传纸质听写单，自动识别生成词表，在 H5 端看孩子作答数据、错因、可修正听写内容，循环往复帮助孩子从"听完写完"到"对答如流"。

**终极目标**：推向市场的家庭 + 学校 MVP。
**阶段目标**：毕设 / 学校验收。

---

## 2. 仓库目录速查

```
D:\个人资料\小智AI\XIAOZHI 32\
├── .codebuddy\skills\
│   └── xiaozhi-write-helper-mvp\   ← AI 助手指引（SKILL.md + 10 篇 references）
├── write-helper\                  ← 团队 git 仓库（前端、后端、文档、副本）
├── xiaozhi-esp32-server\          ← 上游仓库 clone（实际跑的语音服务器代码在这里）
└── （硬件资料：接线图、刷机工具、固件，在本机另一个目录，不在本工作区内）
```

**两份代码不要搞混**：
- 实际运行：`xiaozhi-esp32-server/main/xiaozhi-server/`
- 团队副本：`write-helper/server/`（改完实测通过再同步）

---

## 3. 三端 / 技术栈

| 端 | 技术栈 | 路径 | 当前状态 |
|----|--------|------|----------|
| **机器人端** | ESP32 + xiaozhi 官方固件 | 面包板（小智ai） | 已采购 |
| **语音服务器** | Python 3.10 + xiaozhi-esp32-server 上游 | `xiaozhi-esp32-server/main/xiaozhi-server/` | 跑通 |
| **前端 H5** | React 18 + TS + Vite 6 + MUI 7 + Radix UI + Tailwind 4 | `write-helper/frontend/` | 原型 |
| **后端** | Spring Boot 4.0.6 + Security + MyBatis + MySQL 8 | `write-helper/backend/`（端口 **8081**） | 身份系统闭环 |
| **数据库** | MySQL 8 | 本地 | 已提供初始化脚本 `backend/src/main/resources/db/init.sql`（`sys_user`/`sys_role`/`sys_user_role` + USER/ADMIN 角色）；业务表待建 |
| **OCR（阶段 2）** | PaddleOCR（自建）或云 API（待定） | 阶段 2 引入 | 未开始 |
| **LLM** | DeepSeek 云端 API（Key 在 `data/.config.yaml`） | — | 跑通 |
| **ASR / TTS / VAD** | FunASR + EdgeTTS + SileroVAD | 全部本地 | 跑通 |

---

## 4. 核心功能全景

```
       家长（H5）                        孩子（机器人）
           │                                  │
  ┌────────┴─────────┐                ┌────────┴─────────┐
  │ 拍照 OCR 听写单   │                │  说"开始听写"      │
  │   → 识别英文+中文  │                │  → 听写 / 跟读     │
  │   → 人工确认入库   │                │  → 答错重报 / 公布   │
  └────────┬─────────┘                └────────┬─────────┘
           │                                  │
           ▼                                  ▼
       MySQL 词表              xiaozhi-server 状态机
           │                                  │
           │                                  ▼
           │                        JSONL 过程日志
           │                                  │
           ▼                                  ▼
       错因诊断 / 推荐         后端入库（阶段 2）
           │
           ▼
       家长 H5 报表
       （今日对错 / 错词 / 错因 / 趋势 / 推荐下次词表）
```

**4 个核心交互闭环**：
1. **听写**：机器人报中文 → 孩子说英文 → 判定对错 → 答错重报 / 公布答案 → 全部结束总结
2. **跟读**：机器人报英文 → 孩子跟读 → 简单判定（对/不对）（阶段 2）
3. **复习**：把错过的词再过一轮（阶段 2）
4. **OCR + 修正**：家长拍照 → 识别 → 确认 → 入库 → 推送机器人（阶段 2）

---

## 5. MVP 阶段划分

### 阶段 1：毕设 / 学校验收（**当前**）

```
✅ 语音链路打通（2026-09-07 真机对话成功）
✅ 听写模式代码 + 冒烟测试（覆盖 reveal/repeat/stop/设备归属/每轮新会话）
✅ 前端原型 + UI 组件库
✅ 后端身份系统
✅ 安全与工程化修复（见《项目问题审计与修复方案.md》：关闭公开调试接口、配置去敏感化、CORS、异常不外泄、DB 初始化脚本）
🎯 P0 待做：
   □ 听写真机实测
   □ 后端接入过程数据
   □ H5 接 mock 数据完整化
   □ 演示脚本 + 答辩 PPT
```

### 阶段 2：推向市场（**答辩后**）

```
🎯 P0：
   □ 拍照 OCR（印刷 + 手写）
   □ H5 OCR 确认页
   □ 真实数据可视化（替换 mock）
   □ 词表 CRUD + 推送
   □ 云部署 + HTTPS

🎯 P1：
   □ 跟读 / 复习模式
   □ 班级账号
   □ 错因诊断规则
   □ 错词自适应推荐
```

### 阶段 3：规模化（远期）

```
   □ 多机房 / 集群
   □ 教师端看板
   □ 错题本导出 / 微信分享
   □ 多 LLM / 多 TTS 切换
```

---

## 6. 当前 TODO（按优先级）

```
[ ] 听写模式真机实测（最关键卡点）              ← P0 立即做
[ ] 后端建 t_dictation_session + event 表       ← P0
[ ] 后端写 DictationLogController 上报接口      ← P0
[ ] 语音服务器写上报 client                ← P0
[ ] 前端 AppDashboard 接真实数据          ← P0
[ ] 前端 VocabPage 占位 OCR 上传          ← P1
[ ] 后端补 Swagger 注解                  ← P1
[ ] 准备演示 PPT                       ← P0
[ ] 真机通过后统一提交 git              ← P0
```

> 问题修复的工作清单以 `docs/项目问题审计与修复方案.md` 为准（第 1 批安全/真机数据项已于 2026-10-07 完成）。

完整 roadmap 见 `.codebuddy/skills/xiaozhi-write-helper-mvp/references/10-mvp-roadmap.md`

---

## 7. 红线（违反会出事故）

1. **DeepSeek API Key 在 `data/.config.yaml`** — 严禁提交 git
2. **改语音服务器只改 `xiaozhi-esp32-server/` 那份**，同步到 `write-helper/server/`
3. **启动语音服务器必须 `conda run`**，否则 ffmpeg/opus.dll 找不到
4. **换网络 IP 会变**，要同步改 `data/.config.yaml` + 设备配网页
5. **听写代码 + 文档尚未 git 提交**，等真机实测通过后再 commit
6. **改上游文件（connection.py / change_role.py）会偏离 xinnan-tech 上游**，merge 谨慎
7. **后端真实数据库密码 / JWT 密钥只写 `application-local.yml`（已 gitignore）或环境变量**；`application.yml` 只放占位符；`/test/**` 等调试接口不得公开放行
8. **不要再使用 2026-10-07 之前文档里的旧根目录**（`D:` 盘下的 `1` 文件夹），工作区根目录见 `CLAUDE.md`

---

## 8. 文档地图

| 想知道什么 | 看 |
|-----------|-----|
| **AI 助手开发守则** | `.codebuddy/skills/xiaozhi-write-helper-mvp/SKILL.md` + `references/` |
| 项目背景 / 用户 / 终极形态 | 本文档 + `references/01-project-overview.md` |
| MVP 功能清单 / 阶段划分 | 本文档 + `references/02-mvp-scope.md` |
| 三端架构 / 数据流 | `references/03-architecture.md` + `references/07-data-flows.md` |
| 语音服务器每个文件作用 | `references/04-file-catalog-voice-server.md` |
| 前端每个文件作用 | `references/05-file-catalog-frontend.md` |
| 后端每个文件作用 / 加新模块 | `references/06-file-catalog-backend.md` |
| 编码规范 | `references/08-coding-conventions.md` |
| 环境 / 启动 / 调试 | `references/09-dev-environment.md` + `本地小智服务器搭建记录.md` |
| 当前 TODO / 优先级 | 本文档 + `references/10-mvp-roadmap.md` |
| 听写代码细节 | `听写模式交接.md` |
| 进度汇报（给老师） | `项目进度汇报.md` |
| 服务器运维 | `本地小智服务器搭建记录.md` |

---

## 9. AI 协作约定

- **不要做不在范围内的功能**：参考第 5 节阶段划分
- **改之前先读 references**：避免改坏红线、找错路径
- **改完同步两端**：实际运行 → 副本
- **小步提交**：每完成一个 P0 TODO 提交一次
- **不擅自 git push**：听写相关改动约定一起提交
- **报错 / 跑不起来**：先查 `references/09-dev-environment.md` 常见问题表

---

## 10. 关键术语

| 术语 | 含义 |
|------|------|
| **听写** | 机器人报中文、孩子答英文 |
| **跟读** | 机器人报英文、孩子跟读 |
| **复习** | 错词再过一轮 |
| **错因** | 答错原因：读音混淆、漏字母、近形词 |
| **作答过程数据** | latency / attempt / near_miss / 错词明细 |
| **感-诊-迁-策** | 项目核心理念：感知 → 诊断 → 迁移 → 策略 |
| **OCR 词表** | 拍照识别纸质听写单 → JSON 词表 |
| **设备** | ESP32 面包板机器人 |

---

## 11. 里程碑日期（基于 2026-10-07 当前）

- 2026-09-07：语音链路打通，真机对话成功
- 2026-09-09：听写模式代码完成
- **TBD**：听写真机实测（卡点）
- **TBD**：阶段 1 验收（毕设答辩 / 学校验收）
- 阶段 2 启动：阶段 1 验收通过后