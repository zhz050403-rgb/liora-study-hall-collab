#!/usr/bin/env node
/**
 * 每日简报一键推送脚本（零依赖，兼容 Windows / macOS / Linux，Node 18+）
 *
 * 用法：
 *   1) 推送单篇 JSON（与 generate.cjs 输入完全同格式）：
 *      BRIEF_TOKEN=db_xxx node docs/daily-brief-depth/publish.cjs build/daily-brief-drafts/2026-12-10.json
 *
 *   2) 批量补推整个草稿目录下的所有 YYYY-MM-DD.json：
 *      BRIEF_TOKEN=db_xxx node docs/daily-brief-depth/publish.cjs build/daily-brief-drafts
 *
 * 可选环境变量：
 *   BRIEF_ENDPOINT=https://study.jiaweidong.com/__api/daily-brief/publish
 */

const fs = require('node:fs');
const path = require('node:path');

const ENDPOINT = (process.env.BRIEF_ENDPOINT || 'https://study.jiaweidong.com/__api/daily-brief/publish').trim();
const TOKEN = (process.env.BRIEF_TOKEN || '').trim();

function loadTarget(targetPath) {
  const abs = path.resolve(targetPath);
  const stat = fs.statSync(abs);
  if (stat.isDirectory()) {
    const files = fs.readdirSync(abs)
      .filter(f => /\.json$/i.test(f) && !/^examples\.json$/i.test(f))
      .sort();
    const items = [];
    for (const f of files) {
      const full = path.join(abs, f);
      const raw = JSON.parse(fs.readFileSync(full, 'utf8').replace(/^\uFEFF/, ''));
      if (Array.isArray(raw)) items.push(...raw);
      else if (raw && typeof raw === 'object' && (raw.edition || raw.title)) items.push(raw);
    }
    return items;
  }
  const raw = JSON.parse(fs.readFileSync(abs, 'utf8').replace(/^\uFEFF/, ''));
  return Array.isArray(raw) ? raw : [raw];
}

async function main() {
  const target = process.argv[2];
  if (!target) {
    console.error('用法：BRIEF_TOKEN=<密钥> node docs/daily-brief-depth/publish.cjs <单篇.json 或 草稿目录>');
    process.exit(1);
  }
  if (!TOKEN) {
    console.error('缺少环境变量 BRIEF_TOKEN（请登录 https://study.jiaweidong.com/#/admin 在「每日简报自动推送通道」复制密钥）');
    process.exit(1);
  }

  const items = loadTarget(target);
  if (!items.length) {
    console.error('未找到可发布的简报 JSON 条目：' + target);
    process.exit(1);
  }

  // 分批推送（每批最多 40 篇）
  let totalAdded = 0, totalUpdated = 0, totalSkipped = 0, latest = '';
  for (let i = 0; i < items.length; i += 40) {
    const chunk = items.slice(i, i + 40);
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + TOKEN
      },
      body: JSON.stringify({ items: chunk, overwrite: true })
    });
    const text = await res.text();
    let j = null;
    try { j = JSON.parse(text); } catch {}
    if (!res.ok || !j || !j.ok) {
      console.error(`推送失败 (HTTP ${res.status}):`, j && j.error ? j.error : text.slice(0, 300));
      process.exit(1);
    }
    totalAdded += Number(j.added) || 0;
    totalUpdated += Number(j.updated) || 0;
    totalSkipped += Number(j.skipped) || 0;
    if (j.latestEdition) latest = j.latestEdition;
  }

  console.log(`✅ 推送完成：共提交 ${items.length} 篇（新增 ${totalAdded}，更新 ${totalUpdated}，跳过 ${totalSkipped}），线上最新期号：${latest || '(无)'}`);
}

main().catch(err => {
  console.error('推送异常：', err && err.message || err);
  process.exit(1);
});
