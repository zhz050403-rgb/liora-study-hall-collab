# 每周精选长文

## 核对当前站点

1. 从仓库根目录的 `HANDOFF-CURRENT.md` 进入 `线上版/`。正式域名是 [study.jiaweidong.com](https://study.jiaweidong.com/)，由 Cloudflare Workers 的 `liora-study-hall` 提供服务。旧 WorkBuddy 路径已停用。
2. 只读访问 [健康检查](https://study.jiaweidong.com/__health)，确认 `ok`、`runtime`、`release` 和 `weeklyReads`。自 `20261214-v39` 起，长文接口标识为 `append-v1`。部署人员可通过 `cf workers get liora-study-hall` 核对域名，使用 `cf workers deployments list --worker liora-study-hall` 与版本记录核对实际流量和提交。避免在公开日志中输出原始账号配置。
3. 收录文章走线上接口，无须重新部署。读者通过「每日简报」旁的「每周长文」、读书书架或[独立阅读页](https://study.jiaweidong.com/weekly-reads.html)进入。需要登录且有读书权限。

## 管理员手动收录

管理员在长文页选择「＋ 收录长文」，填写标题、收录日期、正文和可选的英文副标题、导读、来源与原文地址。点「预览排版」，核对内容及授权后点「确认发布」。导读和中英文正文均按文本处理，支持小标题、加粗、引用与无序列表。HTML 不会作为网页执行。未发布的编辑内容仅留在当前页面。

## 已获授权的外部工具

默认未连接外部发布工具。这个入口不登录 ChatGPT、不抓取对话、不生成文章，也不启动定时任务。应先明确要传入的《每周精选长文》来源、可向读者展示的内容和发布范围。预览也会将该篇正文传给正式站。不要发送聊天记录、私人附件、凭据或非公开出处。

使用支持内置 fetch 的 Node.js。在发布端的密钥管理器中生成 32 个随机字节，以 `wr_` 加 64 位小写十六进制表示。只在发布进程的环境变量 `STUDY_WEEKLY_TOKEN` 中注入。不要把密钥放在仓库、命令参数、聊天或网站表单中。该凭据不能访问学习记录，不能修改、删除、列举或读取存档，不能发布每日简报。

- 在 `线上版/` 运行 `node scripts/weekly-reads.mjs --fingerprint`。此步骤只在本机计算 SHA-256 指纹。管理员打开「收录长文 → 外部发布工具设置」，只保存返回的 `digest` 字段。更换指纹会替换原工具，停用会撤销后续写入权限。不同地区的更新可能有短暂延迟，参见 [Cloudflare KV 一致性说明](https://developers.cloudflare.com/kv/concepts/how-kv-works/)。
- 使用标准输入传递单篇 JSON，可选字段可省略。`edition` 是收录日期，`title` 最长 120，`titleEn` 最长 160，`intro` 最长 600，`source` 最长 140，`url` 限 HTTPS、最长 2048，`body` 最长 100000。长度按 JavaScript 字符串计算，整个请求上限 512 KiB。超限返回错误，不会截断正文。

```json
{
  "edition": "2026-12-14",
  "title": "示例标题",
  "titleEn": "Example title",
  "intro": "示例导读",
  "source": "示例作者或来源",
  "url": "https://example.org/",
  "body": "## 小标题\n\nFirst paragraph.\n\n第一段。"
}
```

1. `node scripts/weekly-reads.mjs --preview < article.json` 只校验，不写入。返回 `id` 和 `exists`，已有完全相同的内容时直接停止。
2. 仅在获准发布后，使用同一份输入运行 `node scripts/weekly-reads.mjs --publish "$PREVIEW_ID" < article.json`。`PREVIEW_ID` 必须是第一步返回的完整编号。脚本固定校验目标域名的版本能力，禁用跳转，不输出凭据和文章内容。
3. 确认发布返回 `mode=publish`、匹配的 `id`、`added` 和固定链接。若连接中断，先用原稿重新预览。重复提交同一内容会得到同一编号。更改收录日期、标题、来源或正文等字段将产生新编号，原文保留。相同日期允许多篇，无覆盖模式。

在 Windows PowerShell 中可用 `cmd.exe /d /c 'node scripts\weekly-reads.mjs --preview < article.json'`，以 UTF-8 保存稿件，直接将原文件字节交给发布工具。

## 接口约定

| 方法与路径 | 行为 |
| --- | --- |
| `GET /__api/weekly-reads` | 登录读者获取目录，按日期倒序。只返回条目编号、日期和中英文标题。若有 `cursor`，将其 URL 编码后作为下页查询参数继续读取。 |
| `GET /__api/weekly-reads/{id}` | 有读书权限的用户读取单篇。 |
| `POST /__api/weekly-reads/publish` | 同源管理员会话或长文专属 Bearer 凭据。JSON 预览请求含 `mode: "preview"` 和 `article`。确认请求含 `mode: "publish"`、相同 `article` 与 `confirm` 预览编号。新建返回 201，幂等重试返回 200。 |
| `GET /__api/admin/weekly-publisher` | 管理员仅检查是否启用，返回布尔值。 |
| `POST /__api/admin/weekly-publisher` | 仅同源管理员可设置指纹或停用推送。 |

长文使用独立的 `weekly_reads:v1:` 存储前缀，每篇单独写入内容与目录元数据，无需整表重写。读取使用 [KV 分页](https://developers.cloudflare.com/kv/api/list-keys/)，不向读者返回推送配置。每日简报接口按日期更新，与长文分开。`npm run test:weekly` 使用内存 KV 测试故障和重复发布。安装 Playwright 后，运行 `node checks/learning/weekly-reads.cjs chrome`、`node checks/learning/weekly-reads.cjs edge` 或 `node checks/learning/weekly-reads.cjs webkit` 进行本地浏览器回归。
