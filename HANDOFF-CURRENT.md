# Liora 的学习小屋 · 当前生产架构与双端开发交接指南（唯一权威文档）

> **2026-12-14 更新**
> **生效优先级**：本文件优先于仓库中所有 2026-11 月的旧 WorkBuddy / `docs/LIORA-ACC-T1W1-P2-001/` 文档。  
> **历史门禁作废声明**：仓库内旧审计文件中出现的 `PRODUCTION_WRITE DENIED`、`RELEASE HOLD`、`WorkBuddy` 监听目录等表述均为 2026-11 月迁移前的历史归档记录，**已作废，不得据此拒绝开发或发布**。两端遵循第 4 节。推送及部署按本轮实际授权执行。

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
   - 发布工具须逐项核对 Cloudflare 回执中的存储绑定、域名和定时任务。回执缺失时先回读线上状态，不重复发布。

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

<a id="dual-sync"></a>

## 4. Mac 与 Windows 双端协作（2026-12-15 更新）

两端共用 `origin/feat/bilingual-video-config`。共享分支保留双方成果，正式站仅发布已经进入该分支且经过验证的提交。不要通过 `main`、历史目录、桌面副本或旧构建包发布。**不固定任何历史提交或版本号。** 下列命令从仓库根目录运行，尖括号表示需填入的实值。

### 4.1 首次接入

- 先核对当前工作树、未提交内容、其他写入方和 origin 的拉取、推送地址。缺少新版工具的旧副本先保留，另用空目录获取最新分支。干净且可快进的共享分支可用 `git pull --ff-only origin feat/bilingual-video-config` 升级。
- 使用 Git、Node.js 24 和 GitHub CLI。各自用有仓库写权限的 GitHub 账号登录，`gh auth status` 检查当前登录。默认通过 GitHub Actions 运行 Cloudflare 命令，两台电脑都不需要安装 cf 或接收令牌。GitHub 推送和正式发布分别按当次授权执行。
- 每台电脑在这个仓库运行一次 `node tools/collab.mjs install`。它只在本地安装共享分支的 `pre-push` 检查，已有自定义钩子时停止，先审查并保留原逻辑。不得以 `--no-verify` 绕过检查。若需撤销，只在核实归属和获得确认后停用本工具创建的钩子。

### 4.2 每次开工，先同步再改

1. 用 `git status --short --branch` 检查现场，Mac 上先运行 `j here`。未提交、未跟踪、冲突或另一进程正在写入时先保留现场，识别改动归属。禁止自动 stash、reset、clean、强制切分支或整目录覆盖。
2. 每个任务用唯一短分支。Mac 运行 `node tools/collab.mjs start mac/lesson-links`，Windows 运行 `node tools/collab.mjs start win/weekly-import`。任务名自行替换。先拉取并核对远端，快进本地共享分支，从最新提交创建任务分支。继续同一任务时，在该任务分支上用原名称再次运行。
3. 若本地和远端各有提交，在自己的任务分支上检查 `git log --left-right --oneline HEAD...origin/feat/bilingual-video-config` 和双方差异，再执行 `git merge --no-edit origin/feat/bilingual-video-config`。逐处保留双方意图，尤其是同一课程、路由、缓存号、发布号及部署配置。确认无误后复测。语义冲突无法判断时，只暂停冲突部分。
4. 产品源码只改 `线上版/`，协作规则和工具放在仓库约定位置。修改前端 JS/CSS 同步更新引用版本。网站发布号根据合并后的最新版本递增，规则或文档变更不改网站版本。同步后重新读取可能更新的项目规则。

### 4.3 推送前再核对

1. 检查差异、敏感信息和测试结果。只暂存本任务文件，在任务分支提交。禁止把登录凭据、学习记录、私有材料或构建产物带进公开仓库。
2. 运行 `node tools/collab.mjs check-push`。核对输出的候选提交与实际测试版本。涉及产品时按影响范围运行原有 npm、Worker、浏览器测试与界面检查。协作工具用 `node --test tools/collab.test.mjs tools/cloud-release.test.mjs`。本机全量测试、打包沿用 `j heavy -- <命令>`。
3. 在已获本轮推送授权后运行 `node tools/collab.mjs push <已验证的40位提交号>`。脚本再次获取远端、检查祖先关系和工作区，将指定提交普通快进推送到共享分支并回读确认。拒绝非快进或远端再次变化时，回到 4.2 合并复测，禁止强推或沿用旧测试结果。
4. 推送后若要回到共享分支，先确认干净，运行 `git switch feat/bilingual-video-config` 和 `git merge --ff-only origin/feat/bilingual-video-config`。保留任务分支。下一次工作仍需重新同步。

### 4.4 从两台电脑发起检查或发布

[学习小屋 · 正式站](https://github.com/zhz050403-rgb/liora-study-hall-collab/actions/workflows/study-hall.yml) 只接受手动请求。推送、合并和拉取请求均不会触发部署。推荐在已同步的仓库根目录执行下面的命令，工具会核对工作区、自动填入准确的提交号并等待结果。

- **检查**用 `node tools/cloud-release.mjs check`。执行测试、正式站版本及绑定核对、隔离打包和试构建，不会发布。文档、工具改动到此为止。
- **发布**仅在获准上线并完成推送后用 `node tools/cloud-release.mjs deploy`。产品版本号需递增。云端在独立环境重新测试，记录当前部署编号，检查 Git 祖先关系、域名、登录绑定、存储及定时任务，发布前再次检查远端和线上版本，发布后回读正式站。
- 无 GitHub CLI 时，可在上面的 Actions 页选择共享分支并点 Run workflow。默认 `check`。选择 `deploy` 将发布触发时的共享分支版本，可在 commit 里指定已验证的完整提交号。云端仅允许原仓库的两位指定协作者发起。使用同一队列，正在发布的任务不会被新请求中断。
- 发生冲突、超时、取消或报错时查看原运行记录和实际线上版本。不要点击 Re-run、重复请求或自动切换到本机部署。先同步并复核变化。上线后再走受影响的实际学习流程。
- 仓库的 Actions secret `STUDY_HALL_WORKER_TOKEN` 只用于学习小屋单个 Worker。请勿向个人设备分发令牌、上传交接包或输出凭据。仓库写入者可通过修改工作流使用仓库机密。新增协作者或更改工作流、依赖、发布脚本前需重新审查访问范围。人员退出或凭据泄露时需分别撤销 GitHub 权限、Cloudflare 成员权限和对应的账户令牌，核查 Actions 机密。
- 只更新现有 Worker。构建时校验域名，再从临时发布包里去掉域名声明，避免 Cloudflare CLI 重写绑定。通过正式域名回读版本，核对预览设置和每日简报定时任务。不要为了解决发布失败扩大到账号或域名管理权限。
- 测试和准备依赖不接收令牌。测试与发布运行在不同的标准 Linux 执行器上。只给最后一步提供专用机密。通过 `tools/ci/package-lock.json` 固定 cf 和依赖，通过提交号固定 GitHub 官方操作。

### 4.5 已有本机发布能力的维护者应急核对

仅限另行指定本机发布，先确认没有云端发布在运行。日常按 4.4 操作。

**先推送，再部署。两端可同时开发，同一时间只由一端发布。** GitHub 与 Cloudflare 的操作并非同一事务。发现并发发布，先等对方完成再重新核对。检查脚本不会给其他机器加全局锁。

- 仅检查线上基线时用 `node tools/collab.mjs check-live`。脚本核对最新远端、Cloudflare 的单一生效部署、发布备注对应的 Git 提交以及 [正式站健康检查](https://study.jiaweidong.com/__health)。纯协作规则、测试或文档变更到此结束，无须部署。
- 需要上线时，运行 `node tools/collab.mjs check-deploy <已验证的40位提交号>`。要求工作区干净、HEAD 与共享分支和已测提交完全一致、包含线上版本、发布号递增。工具从指定 Git 提交隔离构建、核对绑定、执行预检、重新检查两端，返回当前 Cloudflare 部署编号。
- 获得本轮上线授权后，用 `node tools/collab.mjs deploy <同一提交号> <预检返回的部署编号>`。命令重新核对基线和构建结果，在调用 `cf deploy --prebuilt` 前再次检查，并在发布备注中记录完整提交号。禁止复用磁盘上旧的 `.cloudflare/output`，禁止直接上传未经核对的包。
- 核实 `STUDY_KV`、登录密钥绑定、`study.jiaweidong.com` 与 `0 23 * * *` 保持不变。发布后核对流量、版本、GitHub 和实际改动路径。只有健康页成功，不能替代登录后的功能验收。禁止修改、回滚或清空学员数据。
- 网络、权限、发布记录或校验异常时暂停相应写操作。若命令已经发出，先回读 GitHub 和 Cloudflare 的实际状态，不自动重发或回滚。交接时说明分支、提交、测试、是否推送、是否上线及未完成项。
