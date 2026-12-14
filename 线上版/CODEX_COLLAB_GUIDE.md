# Liora 的学习小屋 · 协作开发指南

[正式站](https://study.jiaweidong.com/) 当前由 Cloudflare Workers 的 `liora-study-hall` 发布。请先核对[交接入口](../HANDOFF-CURRENT.md)及[在线版本](https://study.jiaweidong.com/__health)。WorkBuddy 相关说明仅用于查阅旧流程。

**收录《每周精选长文》请直接看[长文接入说明](WEEKLY-READS.md)。** 使用 `POST /__api/weekly-reads/publish`，默认预览。下文的英语素材库和每日简报各有独立用途。

## 一、给 Codex 上传「每日简报原文」到英语素材库的专属指令

以后你让 **Codex** 把每日简报原文同步到 `线上版/public/english/data/daily-brief-articles.json` 时，**直接把下面这段话复制发给它**：

```text
请把新的每日简报原文追加到 线上版/public/english/data/daily-brief-articles.json 的 articles 数组中。
英语学习工作台已经做成 100% 离线免 AI 模式，所以每篇新文章除了原有的 id / originalUrl / source / topic / title / level / paragraphs 字段外，请务必在同一篇文章对象里同时生成并写入 localCache 字段（不要让前端调用 AI）：

"localCache": {
  "words": {
    "单词小写原形": "词性. 中文释义；常见搭配：..."
  },
  "analyze": {
    "完整英文原句（与 paragraphs 中一致）": "1. 中文翻译：...\n2. 句子主干与结构：...\n3. 核心词汇与搭配：..."
  }
}

要求：
1. analyze 必须覆盖该文章 paragraphs 里的每一句核心英文长难句（尤其是每段主旨句和 20 词以上的从句）。
2. words 补充该文中的专业术语/超纲学术词（常用词已由本地 9389 词 ielts-words.js 兜底）。
3. 按 HANDOFF-CURRENT.md 第 4 节在独立任务分支开发、同步和验证。仅在授权范围内推送，不改其他页面和 Cloudflare 配置。
```

**原理说明**：前端 `english/js/app.js` 和 `english/js/modules.js` 已自动识别 `article.localCache`，文章一旦打开就会自动注册到 `window.LIORA_LOCAL_CACHES[article.id]`，支持**整句/半句划选离线翻译、离线长难句解析、离线点词查词**，完全不依赖 AI 密钥。

---

## 二、Mac 与 Windows 双端协作

遵循[当前交接指南第 4 节](../HANDOFF-CURRENT.md#dual-sync)。从仓库根目录运行 `node tools/collab.mjs` 的各子命令。

1. `install` 在每个仓库副本首次运行一次。每次用 `start mac/topic` 或 `start win/topic` 先同步共享分支 `feat/bilingual-video-config`，再在独立任务分支修改。
2. 修改前端 JS、CSS 时递增 HTML 引用版本。完成相关测试和视觉检查，核对敏感信息，保留双方成果。线上数据与密钥不得提交。
3. 推送先用 `check-push`，在授权后用 `push <已测提交号>`。远端变化先合并再复测，禁止强推。
4. 需要上线时先执行 `check-deploy <同一提交号>`。同一时刻只有一端可以发布。获授权后执行 `deploy <同一提交号> <预检部署编号>`，核实正式站和版本记录。
