MindLink 网页端

网页端支持按单元学习词表、填写英文拼写、回查历史记录及错题补练。详细流程和接口见「网页端开发文档.md」。

页面复用仓库原版首页、工作台及六个业务模块。登录、文字练习、判分、补练和练习历史已接后端。设备状态、平台统计、词表管理、知识点管理和诊断报告由 frontend/src/app/data/mock.ts 提供数据，词表及知识点编辑保存于当前浏览器。

目录结构

- frontend：React、TypeScript、Vite
- backend：Java 17、Spring Boot 4.0.6、MySQL 8
- server：小智语音服务，网页端启动只需要 frontend 和 backend

本地启动

1. 在 MySQL 创建 mindlink 数据库。连接账号需要能读写该库，首次初始化还需要建表权限。

   CREATE DATABASE IF NOT EXISTS mindlink CHARACTER SET utf8mb4;

2. 在 backend 目录的 PowerShell 配置环境变量，然后启动后端。

   $env:ASSISTIVE_DB_USER = '你的数据库用户名'
   $env:ASSISTIVE_DB_PASSWORD = '你的数据库密码'
   $env:ASSISTIVE_JWT_SECRET = '请替换为自己设置的随机密钥'
   mvn.cmd spring-boot:run

   默认连接本机 MySQL 的 3306 端口，后端监听 8081。不同连接地址可通过 ASSISTIVE_DB_URL 指定。
   启动时会创建所需表、预置角色和词表数据，重复启动保留已有账号和作答记录。

3. 在另一个 PowerShell 进入 frontend 目录，安装依赖并启动网页。

   npm.cmd ci
   npm.cmd run dev

   打开 Vite 输出的网址，选择「开始练习」，在登录页面注册后即可开始。

协作约定

本项目采用 `main + dev + feature` 的分支协作方式。

分支说明

- `main`：稳定分支，仅保存阶段性可运行版本，不直接用于日常开发。
- `dev`：开发分支，所有功能完成后先合并到该分支。
- `feature/*`：功能分支，用于具体功能开发，例如：
  - `feature/frontend-word-page`
  - `feature/backend-practice-api`
  - `feature/docs-update`

开发流程

  开发前先同步最新dev分支
  开发具体功能使用git checkout -b feature/功能名称
  完成后Pull Request 申请向dev分支提交
