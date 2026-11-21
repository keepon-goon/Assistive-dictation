# MindLink 英语拼写陪练系统

MindLink 将词表、知识点、文字作答、错题补练和学习记录组织到同一网页工作台。学习者根据中文释义和英文例句输入拼写，提交后查看标准答案与建议，并可从历史记录重新打开练习结果。

当前版本沿用原版首页、产品能力页、联系页与六个业务模块的布局、图片和组件。网页采用正式产品文案。

## 功能

| 模块 | 已完成内容 |
| --- | --- |
| 账号与工作台 | 注册、登录、昵称显示、模块导航、练习概览和继续练习 |
| 词表管理 | 单词与释义检索、详情、音标与知识点映射、新增和编辑 |
| 知识点管理 | 规则搜索、关联单词、典型错误、新增和编辑 |
| 拼写练习 | 单元选择、文字输入、逐题判分和作答反馈 |
| 错题补练 | 词尾漏写 e 的规则提醒、同知识点新题、原练习关联 |
| 作答记录 | 练习历史、逐题回查、过程记录筛选和导出 |
| 诊断报告 | 结果概览、知识点、证据链、补练建议、链接复制和打印 |

登录、练习、判分、补练和练习历史通过 Spring Boot 接口读写 MySQL。内容管理的编辑保存在当前浏览器，平台状态和诊断内容由集中数据文件提供。对应位置见 [开发文档](网页端开发文档.md) 和 [内容数据](frontend/src/app/data/mock.ts)。

## 页面预览

截图采集于 2026 年 11 月 21 日。

![MindLink 首页](docs/screenshots/home.png)

![原版深色面板中的文字拼写练习](docs/screenshots/practice.png)

![练习结果与逐题详情](docs/screenshots/result.png)

工作台、词表、知识点、报告、补练和记录的截图见 [页面截图](docs/页面截图.md)。

## 技术与目录

| 目录 | 技术与用途 |
| --- | --- |
| `frontend/` | React 18、TypeScript、Vite、Tailwind CSS、React Router |
| `backend/` | Java 17、Spring Boot 4.0.6、Spring Security、JWT、MySQL 8 |
| `docs/` | 页面截图与图文说明 |
| `server/` | 语音服务工程，网页端启动使用前端与 Java 后端 |

后端通过 [建表脚本](backend/src/main/resources/schema.sql) 和 [初始数据](backend/src/main/resources/data.sql) 创建基础表与角色，并导入 6 个单元、37 个单词。

## 本地启动

准备 Java 17、Maven、Node.js 22 和 MySQL 8。

### 创建数据库

```sql
CREATE DATABASE IF NOT EXISTS mindlink CHARACTER SET utf8mb4;
```

### 启动后端

在 `backend/` 目录的 PowerShell 中配置连接信息与签名密钥。

```powershell
$env:ASSISTIVE_DB_USER = '你的数据库用户名'
$env:ASSISTIVE_DB_PASSWORD = '你的数据库密码'
$env:ASSISTIVE_JWT_SECRET = '替换为自己设置的随机密钥'
mvn.cmd spring-boot:run
```

后端默认监听 `8081`，连接本机 `3306` 端口的 `mindlink` 数据库。使用其他地址时设置 `ASSISTIVE_DB_URL`。启动时创建所需表并导入初始内容，已有账号和练习记录继续保留。

### 启动网页

在另一个终端进入 `frontend/`。

```powershell
npm.cmd ci
npm.cmd run dev
```

打开 Vite 输出的本地地址，默认入口为 [本机网页](http://localhost:5173/)。在登录页创建账号后即可使用。开发代理会把 `/api`、`/auth` 和 `/user` 请求转发到后端。

### 构建

```powershell
npm.cmd run build
```

前端产物位于 `frontend/dist/`。后端可在 `backend/` 执行 `mvn.cmd -DskipTests package` 生成 JAR。静态站点部署时，业务接口路径转发到后端，页面路由返回前端入口。

## 基本验证

已在 Edge 中完成注册登录、原版业务页面访问、三题作答、同知识点补练和历史回查。原练习结果为 `2/3，66.7%`，补练为 `1/1，100.0%`。本次截图同时覆盖这一流程。

## 协作与素材

仓库沿用 `main + dev + feature/*` 的协作约定，具体说明见 [协作约定](readme.txt)。本次阶段版本提交到当前 `main`。

页面组件和图片的来源说明见 [前端素材署名](frontend/ATTRIBUTIONS.md)。
