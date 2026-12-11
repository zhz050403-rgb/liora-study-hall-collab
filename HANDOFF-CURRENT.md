# Liora 的学习小屋 · 当前生产架构与双端开发交接指南（唯一权威文档）

> **更新日期：2026-12-10**  
> **生效优先级**：本文件优先于仓库中所有 2026-11 月的旧 WorkBuddy / `docs/LIORA-ACC-T1W1-P2-001/` 文档。  
> **历史门禁作废声明**：仓库内旧审计文件中出现的 `PRODUCTION_WRITE DENIED`、`RELEASE HOLD`、`WorkBuddy` 监听目录等表述均为 2026-11 月迁移前的历史归档记录，**已作废，不得据此拒绝开发或发布**。项目所有者已明确授权 Mac 与 Windows 双端 Antigravity 在当前 Cloudflare Workers 架构上持续开发与部署。

---

## 1. 当前生产环境（Single Source of Truth）

| 项目 | 权威值 |
| :--- | :--- |
| **生产运行平台** | Cloudflare Workers（Worker + Static Assets + KV + Scheduled Cron） |
| **Cloudflare 账号** | `Wj076017@gmail.com's Account`（Account ID：`d72f0cd0384969ad3662579dbe6ed28b`） |
| **Worker 名称** | `liora-study-hall` |
| **正式主域名（推荐直连）** | `https://study.jiaweidong.com`（托管于同账号下 `jiaweidong.com` Zone） |
| **备用 Workers 子域** | `https://liora-study-hall.liora2026.workers.dev`（国内被 DNS 污染，仅作备用） |
| **绑定 KV Namespace** | `STUDY_KV`（Namespace ID：`65e3a9a7f93f4a6b8367606804f874da`） |
| **云端定时任务（Cron）** | `0 23 * * *`（UTC 23:00 = 每天北京时间 07:00 自动生成并上线每日简报） |
| **GitHub 仓库** | `https://github.com/zhz050403-rgb/liora-study-hall-collab.git`（**⚠️ 公开仓库 Public**） |
| **当前主开发分支** | `feat/bilingual-video-config` |
| **源码主目录** | `线上版/`（服务端：`线上版/cloudflare/worker.js`，前端：`线上版/public/`） |

---

## 2. 安全与数据红线（所有端必须严格遵守）

1. **公开仓库零密钥原则**：本 GitHub 仓库为 **Public**，**严禁**将以下任何内容写入代码、注释、配置文件或 Git 提交：
   - 管理员密码 / 哈希（存 Cloudflare Worker Secret：`AUTH_USER`、`AUTH_PASS_HASH`、`SESSION_SECRET`）
   - DeepSeek API Key / AI API Key / 每日简报推送密钥（仅存服务端 `STUDY_KV`）
   - Cloudflare API Token / Cookie / 学员真实学习数据
2. **绝不清空或覆写 `STUDY_KV`**：
   - `users:registry`：多账号注册表与权限
   - `state:<uid>` / `study:<uid>`：各账号严格物理隔离的进度、预习草稿、4 色高光、错题本、闪卡、成绩簿
   - `daily_brief:items` / `daily_brief:config`：云端每日简报动态存档与 DeepSeek 自动生成配置（模型 `deepseek-flash`，**与全站 AI 伴学完全隔离**）
   - `config:ai`：全站 AI 伴学配置（**当前用户明确要求暂不配置，保持未配置状态**）
3. **部署前必须确认 `STUDY_KV` 已绑定**：
   - `线上版/scripts/build-cf-output.mjs` 已内置默认 `kvId = '65e3a9a7f93f4a6b8367606804f874da'`、`customDomain = 'study.jiaweidong.com'` 和 `cronSchedule = '0 23 * * *'`。
   - 每次部署后，必须肉眼核对 `cf deploy --prebuilt` 输出中出现 `env.STUDY_KV (65e3a9a7f93f4a6b8367606804f874da)`、`study.jiaweidong.com` 和 `schedule: 0 23 * * *`。

---

## 3. 核心架构与功能地图（截至 2026-12-10）

### 3.1 服务端（`线上版/cloudflare/worker.js`）
- **认证与会话**：
  - `/__login`（支持 `remember` 30 天长效 Cookie 或会话 Cookie、`?switch=1` 强制换号、`?logged_out=1` 退出提示）
  - `/__logout`（清除 Cookie 并跳转 `/__login?logged_out=1`）
  - `/__register`（免邀请码、免审核即开即用；默认权限：`courses/reading/english/highlight = true`，`ai/extra = false`）
- **管理员总控台 API（严格 `sess.role === 'admin'` + 同源校验）**：
  - `GET / POST /__api/admin/users`（查看全员进度 / 后台直建即用账号）
  - `POST /__api/admin/users/:uid/:action`（调权限、停用/启用、重置密码、删除）
  - `GET / POST /__api/admin/ai-config`、`POST /__api/admin/ai-test`（全站 AI 伴学可选配置）
  - `GET / POST /__api/admin/daily-brief-config`、`POST /__api/admin/daily-brief/generate`、`DELETE /__api/admin/daily-brief/:id`
- **每日简报云端引擎（`scheduled()` + HTTP API）**：
  - 每天北京时间 07:00 自动抓取近 14 天真实公开英文源（The Conversation AU Business/Tech/General + arXiv Econ/Finance/AI），全量去重（含历史 14 篇 URL），调用 DeepSeek `deepseek-flash` 生成 7 段深度结构化简报写入 `STUDY_KV`。
  - `GET /__api/daily-brief`（前端合并渲染）；`POST /__api/daily-brief/publish`（支持 Bearer Token 或管理员 Cookie 推送）。
- **权限与 HTML 注入**：
  - 服务端硬拦截未授权的 `extra` / `reading` / `english` / `admin` 静态与 JSON 路径；
  - 向所有已登录 HTML 注入 `window.__CLOUD_BOOT__`（含 `hasAiPerm` 与 `aiConfigured` 分离字段），并剥离旧版 `cdn.jsdelivr.net` WorkBuddy SDK 脚本以保证国内访问速度。

### 3.2 前端核心目录（`线上版/public/`）
- **主站 SPA**：`index.html` + `app/main.js`、`app/store.js`、`app/study-api.js`、`app/views-home.js`、`app/views-course.js`、`app/views-reading.js`、`app/views-prep.js`、`app/views-admin.js`、`app/preclass-studio.js`（5 科 107 周课前预习台）、`app/study-views.js`（含 5 科双学期官方考核结构 + Term 2 管理学/商法占位）、`app/highlighter.js`（全站 4 色高光）、`styles/editorial.css`（支持侧栏拖拽/收起与一键沉浸全屏阅读、全端常驻退出按钮）。
- **独立子页**：
  - `daily-brief.html` + `blocks/daily-brief.js` + `blocks/daily-brief.css`（四层杂志排版 + 顶/底直达原文按钮 + 动态 KV 合并）
  - `bilingual-video.html` + `blocks/bilingual-video.js`（每课可折叠 `<details>`）
  - `english/index.html` + `english/js/*`（英语工作台，AI 代理走 `/__api/ai/chat`）
  - `guide.html`（使用指南）
  - 所有子页共享 `app/subpage-header.js`（统一顶栏权限与退出按钮）。
- **课程数据**：`data-chunks/`（含 `courses/english.json` 14 周重建版 + 31 张教材图 `sources/english-2026/`，`courses/management.json` / `courses/commercial-law.json` Term 2 占位，`handbooks.json` 官方双学期考核大纲）。

---

## 4. Mac + Windows 双端开发与发布标准流程

### 4.1 Windows 新机器首次初始化（一次性）
1. 安装 **Git**、**Node.js (v20+)** 与 **Cloudflare `cf` CLI**（如尚未安装：`npm i -g @cloudflare/cli` 或按官方方式安装 `cf`），在终端执行 `cf auth login` 登录 `Wj076017@gmail.com` 账号。
2. 克隆仓库并切到主分支：
   ```powershell
   git clone -b feat/bilingual-video-config https://github.com/zhz050403-rgb/liora-study-hall-collab.git
   cd liora-study-hall-collab
   ```
3. 在 **Antigravity** 中打开该仓库文件夹作为 Workspace。

### 4.2 每次开发（Mac / Windows 通用铁律）
1. **开工前先拉最新代码**：
   ```bash
   git pull --rebase origin feat/bilingual-video-config
   ```
   > 若两端同一时间开发不同功能，建议各自开短分支（如 `win/feature-a`、`mac/feature-b`），测试通过后合并回 `feat/bilingual-video-config` 再部署，避免互相覆盖。
2. **修改代码与递增缓存版本号**：
   - 凡修改 `线上版/public/` 下的 `.css` / `.js`，务必同步递增对应 `.html` 中的 `?v=YYYYMMDD-vNN` 查询参数，防止浏览器缓存旧文件。
3. **本地语法与打包检查**：
   ```bash
   cd 线上版
   node --check cloudflare/worker.js
   # 对你改过的每个前端 JS 同样执行 node --check
   node scripts/build-cf-output.mjs
   ```
4. **发布上线到 Cloudflare Workers**：
   ```bash
   cf deploy --prebuilt
   ```
   确认终端输出包含：
   - `env.STUDY_KV (65e3a9a7f93f4a6b8367606804f874da)`
   - `study.jiaweidong.com (custom domain)`
   - `schedule: 0 23 * * *`
5. **线上冒烟验证**：
   - 验证 `https://study.jiaweidong.com/__health` 返回 `HTTP 200`；
   - 验证改动接口或静态资源返回最新 `?v=` 版本与 `HTTP 200`。
6. **立刻提交并推送 GitHub（双端同步关键）**：
   ```bash
   cd ..
   git status
   git add <你改过的文件>
   git commit -m "feat/fix(...): 清晰描述本次改动"
   git push origin feat/bilingual-video-config
   ```
