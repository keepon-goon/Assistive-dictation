# 小智 AI 写伴 · 家长端 H5

家长端前端工程：查看孩子听写作答过程数据、错因诊断、词表管理。

技术栈：**React 18 + TypeScript + Vite 6 + Tailwind CSS 4**（UI 以 shadcn/ui / Radix 组件为主，部分页面使用 MUI 7）。

> 本工程最初由 Figma 设计稿导出，现已工程化：包名、脚本、tsconfig、路由兜底、环境变量均已整理。

## 快速开始

```bash
npm install
npm run dev          # http://localhost:5173
```

## 脚本

| 命令 | 作用 |
|------|------|
| `npm run dev` | 启动开发服务器（Vite，默认 5173） |
| `npm run build` | 类型检查（`tsc --noEmit`）+ 生产构建，输出到 `dist/` |
| `npm run typecheck` | 只做 TypeScript 类型检查 |
| `npm run preview` | 本地预览 `dist/` 构建产物 |

## 接口配置

接口基地址走环境变量，不要写死在代码里：

```bash
cp .env.example .env.local     # 已有 .env.local 可跳过
```

```env
VITE_API_BASE_URL=http://localhost:8081
```

后端默认端口 **8081**，并已放开 `http://localhost:*` 的 CORS，前端 5173 可直接调用。

## 路由

| 路径 | 页面 | 说明 |
|------|------|------|
| `/` | 官网首页 | 产品介绍 |
| `/workflow` | 工作流页 | 产品流程展示 |
| `/contact` | 联系我们 | 表单（未接后端） |
| `/app` | 闭环演示台 | 家长端总览 |
| `/app/vocabulary` | 词表管理 | 听写词表 |
| `/app/knowledge` | 知识点管理 | 知识点图谱 |
| `/app/simulation` | 练习模拟 | 模拟一次练习闭环 |
| `/app/records` | 作答记录 | 历史作答明细 |
| `/app/reports` | 诊断报告 | 错因诊断与趋势 |
| 其他 `/app/*` | 404 页 | 兜底，不白屏 |

## 当前状态

- **数据仍是 mock**：页面顶部有"演示数据"提示条；真实数据要等后端听写上报接口落地后接入（见 `../docs/MVP-任务总览.md`）。
- 页面结构与交互已完成，可直接用于阶段 1 验收演示。

## 目录结构

```
src/
├── app/
│   ├── components/      # 官网 + 业务组件
│   ├── layouts/         # AppLayout（家长端框架）
│   ├── pages/           # 官网页面 + pages/app 业务页面
│   ├── routes.tsx       # 路由表
│   └── App.tsx / Root.tsx
├── imports/             # 设计稿图片资源
├── styles/              # 全局样式（Tailwind）
└── main.tsx             # 入口
```
