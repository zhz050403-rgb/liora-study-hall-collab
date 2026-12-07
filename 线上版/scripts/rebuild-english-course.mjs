#!/usr/bin/env node
/**
 * Deterministic master builder for Academic English (2026 STD O2) comprehensive upgrade.
 *
 * Rebuilds:
 *  1. public/data-chunks/courses/english.json  (all 14 weeks, rewritten: true, preserving all 14 liora-auto-fig SVGs, W5/W9 mustKnow concepts, and 100% of W14 SDG 11 sentence-by-sentence translations)
 *  2. public/data-chunks/glossary.json         (preserves all non-English + original 6 English IDs, adds ~80 deduplicated English terms)
 *  3. public/data-chunks/exam-packs.json       (upgrades eng-core to 16 closed-book exam MCQs)
 *  4. public/data-chunks/handbooks.json        (enriches english handbook, preserving mustKnowToolkit)
 *  5. public/data-chunks/index.json            (updates english week titles/counts + total glossaryCount)
 *  6. public/data-chunks/search-index.json     (rebuilds full-text index across all 6 courses + glossary without modifying other course JSONs)
 *
 * Also verifies:
 *  - Every <img src="..."> referenced in english.json exists under public/ and has size > 0
 *  - Every week keeps its liora-auto-fig SVG
 *  - W5 & W9 preserve their mustKnow: true cards
 *  - W14 preserves 100% of original <div class="gx-def"> sentence-by-sentence translations
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

import { WEEKS_1_4 } from './english-content/weeks-1-4.mjs';
import { WEEKS_5_7 } from './english-content/weeks-5-7.mjs';
import { WEEKS_8_10 } from './english-content/weeks-8-10.mjs';
import { WEEKS_11_14 } from './english-content/weeks-11-14.mjs';
import { ENGLISH_EXAM_PACK, ENGLISH_HANDBOOK_PATCH } from './english-content/extras.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const CHUNKS = path.join(PUBLIC, 'data-chunks');
const COURSES_DIR = path.join(CHUNKS, 'courses');
const VERSION = '20261207-v19';

const ALL_WEEKS_CONTENT = {
  ...WEEKS_1_4,
  ...WEEKS_5_7,
  ...WEEKS_8_10,
  ...WEEKS_11_14
};

function stripTags(html) {
  return String(html || '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractAutoFig(html) {
  const m = String(html || '').match(/<div class="diagram liora-auto-fig"[^>]*>[\s\S]*?<\/svg>(?:\s*<p[^>]*>[\s\S]*?<\/p>)?\s*<\/div>/i);
  return m ? m[0] : '';
}

function countDiagrams(week) {
  const g = String(week.graphicHtml || '');
  const svgCount = (g.match(/<svg\b/gi) || []).length;
  const imgCount = (g.match(/<img\b/gi) || []).length;
  let biCount = 0;
  for (const c of week.bilingualConcepts || []) {
    if (c.diagramHtml) {
      biCount += (String(c.diagramHtml).match(/<(?:svg|img)\b/gi) || []).length;
    }
  }
  return svgCount + imgCount + biCount;
}

function splitW14SentenceTranslations(oldHtml) {
  const startIdx = oldHtml.indexOf('<h3 class="gx-h">FS');
  assert(startIdx >= 0, 'Could not locate <h3 class="gx-h">FS in existing W14 graphicHtml');
  const rawBody = oldHtml
    .slice(startIdx)
    .replace(/<h4 class="kp-h">SDG 11 全文逐句精译（[一二三四]）[^<]*<\/h4>/g, '');
  const origDefCount = (rawBody.match(/<div class="gx-def">/g) || []).length;
  assert(origDefCount >= 50, `Expected >= 50 gx-def translation blocks in W14, got ${origDefCount}`);

  // Split cleanly into 4 thematic collapsible <h4 class="kp-h"> sections while preserving 100% of rawBody verbatim
  const markers = [
    {
      needle: '<h3 class="gx-h">The Failure of Car-Centric Planning',
      heading: '<h4 class="kp-h">SDG 11 全文逐句精译（二）：交通规划失败与智能共享出行</h4>'
    },
    {
      needle: '<h3 class="gx-h">Sources and Health Impacts of Air Pollution',
      heading: '<h4 class="kp-h">SDG 11 全文逐句精译（三）：空气污染健康影响与公共空间不足</h4>'
    },
    {
      needle: '<h3 class="gx-h">National Urban Policy as a Coordinating Framework',
      heading: '<h4 class="kp-h">SDG 11 全文逐句精译（四）：国家城市政策、COVID-19 影响与北京治污案例</h4>'
    }
  ];

  let wrapped = '<h4 class="kp-h">SDG 11 全文逐句精译（一）：Targets 指标、Chapter 10 引言与贫民窟驱动因素</h4>' + rawBody;
  for (const mk of markers) {
    const idx = wrapped.indexOf(mk.needle);
    if (idx >= 0) {
      wrapped = wrapped.slice(0, idx) + mk.heading + wrapped.slice(idx);
    }
  }

  const newDefCount = (wrapped.match(/<div class="gx-def">/g) || []).length;
  assert.equal(newDefCount, origDefCount, `W14 gx-def count mismatch! orig=${origDefCount}, new=${newDefCount}`);
  return { wrapped, defCount: newDefCount };
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
}

function normalizeTermKey(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function verifyImages(html, label) {
  const srcs = [...String(html || '').matchAll(/<img\b[^>]*src="([^"]+)"/gi)].map(m => m[1]);
  for (const src of srcs) {
    if (/^https?:\/\//i.test(src) || src.startsWith('data:')) continue;
    const rel = src.replace(/^\//, '').split('?')[0];
    const abs = path.join(PUBLIC, rel);
    assert(fs.existsSync(abs), `[${label}] Missing image file: ${src} -> ${abs}`);
    const st = fs.statSync(abs);
    assert(st.isFile() && st.size > 0, `[${label}] Empty or invalid image file: ${abs}`);
  }
  return srcs;
}

/* ======================== 1. Rebuild english.json ======================== */
const engPath = path.join(COURSES_DIR, 'english.json');
const eng = JSON.parse(fs.readFileSync(engPath, 'utf8'));
const weeks = eng.terms[0].weeks;
assert.equal(weeks.length, 14, 'Expected 14 weeks in english.json');

const allVerifiedImgs = new Set();
let totalDiagrams = 0;
let totalBiConcepts = 0;
let totalExamQa = 0;
let w14DefCount = 0;

for (const week of weeks) {
  const num = week.num;
  const content = ALL_WEEKS_CONTENT[num];
  assert(content, `Missing rewritten content for Week ${num}`);

  // 1a. Preserve existing liora-auto-fig vector SVG
  const preservedSvg = extractAutoFig(week.graphicHtml);
  assert(preservedSvg, `Expected existing liora-auto-fig SVG in Week ${num}`);

  // 1b. Preserve existing mustKnow: true concepts at top of bilingualConcepts
  const existingMustKnow = (week.bilingualConcepts || []).filter(c => c.mustKnow === true);
  const newBi = [];
  const seenBi = new Set();
  for (const c of existingMustKnow) {
    newBi.push(c);
    seenBi.add(normalizeTermKey(c.term));
  }
  for (const c of content.bilingualConcepts || []) {
    const k = normalizeTermKey(c.term);
    if (!seenBi.has(k)) {
      newBi.push(c);
      seenBi.add(k);
    }
  }

  // 1c. Assemble graphicHtml (and decode &amp; inside <h4> because views-course.js escapes <h4> titles once)
  let finalGraphicHtml;
  if (num === 14) {
    const { wrapped, defCount } = splitW14SentenceTranslations(week.graphicHtml);
    w14DefCount = defCount;
    finalGraphicHtml =
      content.graphicHtmlPrefix +
      `<h4 class="kp-h">UNSW 学术精读三步定位法（原版矢量导图保留）</h4>` +
      preservedSvg +
      wrapped;
  } else {
    finalGraphicHtml =
      content.graphicHtml +
      `<h4 class="kp-h">本周核心方法思维导图（原版矢量图解保留）</h4>` +
      preservedSvg;
  }
  finalGraphicHtml = finalGraphicHtml.replace(/<h4\b([^>]*)>([\s\S]*?)<\/h4>/gi, (_, attrs, inner) => {
    const clean = inner.replace(/&amp;/g, '&');
    return `<h4${attrs}>${clean}</h4>`;
  });

  // 1d. Verify all referenced images exist on disk
  for (const s of verifyImages(finalGraphicHtml, `W${num}.graphicHtml`)) allVerifiedImgs.add(s);
  for (const s of verifyImages(content.notesHtml, `W${num}.notesHtml`)) allVerifiedImgs.add(s);

  // 1e. Apply upgraded fields while preserving week.files / week.howToImprove / week.onlineSources
  week.rewritten = true;
  week.title = content.title;
  week.topics = content.topics;
  week.objectives = content.objectives;
  week.prepQuestions = content.prepQuestions;
  week.tasks = content.tasks;
  week.glossary = content.glossary;
  week.terms = (content.glossary || []).map(g => ({
    en: g.term,
    cn: g.zh,
    def: g.def
  }));
  week.notesHtml = content.notesHtml;
  week.graphicHtml = finalGraphicHtml;
  week.tutorialAnswers = content.tutorialAnswers;
  week.bilingualConcepts = newBi;
  week.examQA = content.examQA;
  week.diagramCount = countDiagrams(week);

  totalDiagrams += week.diagramCount;
  totalBiConcepts += week.bilingualConcepts.length;
  totalExamQa += week.examQA.length;
}

// Verify W5 and W9 mustKnow preserved
assert(
  weeks.find(w => w.num === 5).bilingualConcepts.some(c => c.mustKnow && c.searchKey === 'Infographic Summary Template'),
  'W5 mustKnow concept must be preserved!'
);
assert(
  weeks.find(w => w.num === 9).bilingualConcepts.some(c => c.mustKnow && c.searchKey === 'Safe Academic Paraphrasing'),
  'W9 mustKnow concept must be preserved!'
);

eng.diagramCount = totalDiagrams;
eng.bilingualConceptCount = totalBiConcepts;
eng.examQaCount = totalExamQa;
eng.rewritten = true;

fs.writeFileSync(engPath, JSON.stringify(eng), 'utf8');
console.log(`✅ Rebuilt english.json: 14 weeks (rewritten=true) | ${totalDiagrams} diagrams (${allVerifiedImgs.size} verified PNG/JPG + 14 preserved SVGs) | ${totalBiConcepts} bilingualConcepts | ${totalExamQa} examQA | W14 preserved ${w14DefCount} sentence translations`);

/* ======================== 2. Update glossary.json ======================== */
const glossaryPath = path.join(CHUNKS, 'glossary.json');
const glossary = JSON.parse(fs.readFileSync(glossaryPath, 'utf8'));
assert(Array.isArray(glossary), 'Expected glossary.json to be an array');

const nonEngGlossary = glossary.filter(g => g.course !== 'english');
const existingEngGlossary = glossary.filter(g => g.course === 'english');
const seenEngGloss = new Set(existingEngGlossary.map(g => normalizeTermKey(g.en)));
const usedIds = new Set(glossary.map(g => g.id));

const mergedEngGlossary = [...existingEngGlossary];
for (const week of weeks) {
  for (const g of week.glossary || []) {
    const key = normalizeTermKey(g.term);
    if (!key || seenEngGloss.has(key)) continue;
    // Also skip exact substring overlaps with the 6 core IDs like "Hedging" vs "Hedging Language"
    if (
      key === 'hedging' ||
      key === 'nominalisation' ||
      key === 'reporting verbs' ||
      key === 'cohesion' ||
      key === 'paraphrasing'
    ) {
      continue;
    }
    seenEngGloss.add(key);
    let id = `eng-w${week.num}-${slugify(g.term)}`;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `eng-w${week.num}-${slugify(g.term)}-${suffix++}`;
    }
    usedIds.add(id);
    mergedEngGlossary.push({
      id,
      course: 'english',
      week: String(week.num),
      en: g.term,
      zh: g.zh,
      def: g.def
    });
  }
}

const finalGlossary = [...nonEngGlossary, ...mergedEngGlossary];
fs.writeFileSync(glossaryPath, JSON.stringify(finalGlossary, null, 2) + '\n', 'utf8');
console.log(`✅ Updated glossary.json: total ${finalGlossary.length} terms (English: ${existingEngGlossary.length} -> ${mergedEngGlossary.length})`);

/* ======================== 3. Update exam-packs.json ======================== */
const examPacksPath = path.join(CHUNKS, 'exam-packs.json');
const examPacks = JSON.parse(fs.readFileSync(examPacksPath, 'utf8'));
const engPackIdx = examPacks.packs.findIndex(p => p.id === 'eng-core' || p.course === 'english');
assert(engPackIdx >= 0, 'Could not find eng-core in exam-packs.json');
examPacks.packs[engPackIdx] = ENGLISH_EXAM_PACK;
fs.writeFileSync(examPacksPath, JSON.stringify(examPacks, null, 2) + '\n', 'utf8');
console.log(`✅ Updated exam-packs.json: eng-core upgraded to ${ENGLISH_EXAM_PACK.questions.length} closed-book MCQs`);

/* ======================== 4. Update handbooks.json ======================== */
const handbooksPath = path.join(CHUNKS, 'handbooks.json');
const handbooks = JSON.parse(fs.readFileSync(handbooksPath, 'utf8'));
const hbIdx = handbooks.findIndex(h => h.id === 'english');
assert(hbIdx >= 0, 'Could not find english handbook in handbooks.json');
const existingHb = handbooks[hbIdx];
assert(Array.isArray(existingHb.mustKnowToolkit) && existingHb.mustKnowToolkit.length >= 2, 'Expected mustKnowToolkit in english handbook');
handbooks[hbIdx] = {
  ...existingHb,
  ...ENGLISH_HANDBOOK_PATCH,
  id: existingHb.id,
  color: existingHb.color,
  mustKnowToolkit: existingHb.mustKnowToolkit
};
fs.writeFileSync(handbooksPath, JSON.stringify(handbooks, null, 2) + '\n', 'utf8');
console.log(`✅ Updated handbooks.json: english handbook enriched (${handbooks[hbIdx].cheatSheets.length} cheat sheets, ${handbooks[hbIdx].assessments.length} assessments, mustKnowToolkit preserved)`);

/* ======================== 5. Update index.json ======================== */
const indexPath = path.join(CHUNKS, 'index.json');
const indexData = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
const engCourseMeta = indexData.courses.find(c => c.id === 'english');
assert(engCourseMeta, 'Could not find english in index.json');

engCourseMeta.diagramCount = totalDiagrams;
engCourseMeta.bilingualConceptCount = totalBiConcepts;
engCourseMeta.examQaCount = totalExamQa;
engCourseMeta.terms[0].weeks = weeks.map(w => ({
  num: w.num,
  title: w.title,
  taskCount: (w.tasks || []).length,
  fileCount: (w.files || []).length,
  onlineSourceCount: (w.onlineSources || []).length,
  hasNotes: Boolean(w.notesHtml || w.graphicHtml),
  hasAnswers: Boolean(w.tutorialAnswers),
  glossaryCount: (w.glossary || []).length,
  diagramCount: w.diagramCount || 0,
  bilingualCount: (w.bilingualConcepts || []).length,
  examQaCount: (w.examQA || []).length
}));

indexData.version = VERSION;
indexData.generatedAt = new Date().toISOString();
indexData.glossaryCount = finalGlossary.length;

fs.writeFileSync(indexPath, JSON.stringify(indexData), 'utf8');
const idxKb = (fs.statSync(indexPath).size / 1024).toFixed(1);
assert(Number(idxKb) < 60, `index.json exceeded 60KB limit: ${idxKb}KB`);
console.log(`✅ Updated index.json (${idxKb} KB, glossaryCount=${indexData.glossaryCount})`);

/* ======================== 6. Rebuild search-index.json ======================== */
const searchEntries = [];
const courseFiles = [
  'accounting.json',
  'economics.json',
  'mathematics.json',
  'computing.json',
  'english.json',
  'extracurricular.json'
];

for (const fn of courseFiles) {
  const fp = path.join(COURSES_DIR, fn);
  if (!fs.existsSync(fp)) continue;
  const c = JSON.parse(fs.readFileSync(fp, 'utf8'));
  const isExtra = !!c.extra || c.id === 'extracurricular';
  for (const t of c.terms || []) {
    for (const w of t.weeks || []) {
      const baseHref = `#/c/${c.id}/${t.id}/${w.num}`;
      const subLabel = `${c.nameCn} · ${t.name || t.id} · Week ${w.num}`;

      searchEntries.push({
        k: 'week',
        x: isExtra ? 1 : 0,
        t: `${c.nameCn} W${w.num} · ${w.title}`,
        s: subLabel,
        h: baseHref,
        b: [w.title, ...(w.topics || []), ...(w.objectives || [])].join(' ').slice(0, 420)
      });

      for (const bc of w.bilingualConcepts || []) {
        const bulletText = (bc.bullets || []).map(b => `${b.label} ${b.en} ${b.zh}`).join(' ');
        searchEntries.push({
          k: 'concept',
          x: isExtra ? 1 : 0,
          t: `📌 ${bc.term}`,
          s: subLabel,
          h: baseHref,
          q: bc.term.split(/[（(]/)[0].trim(),
          b: `${bc.term} ${bc.en || ''} ${bc.zh || ''} ${bulletText}`.slice(0, 900)
        });
      }

      for (const qa of w.examQA || []) {
        const pts = (qa.points || []).map(p => `${p.en} ${p.zh}`).join(' ');
        searchEntries.push({
          k: 'qa',
          x: isExtra ? 1 : 0,
          t: `🎯 ${qa.qEn || qa.qZh}`,
          s: `${subLabel} · 必考大题`,
          h: baseHref,
          q: (qa.keywords && qa.keywords[0]) || (qa.qEn || '').slice(0, 28),
          b: `${qa.qEn || ''} ${qa.qZh || ''} ${(qa.keywords || []).join(' ')} ${pts}`.slice(0, 700)
        });
      }

      if (w.notesHtml) {
        const secs = w.notesHtml.split(/(?=<h[234][^>]*>)/i);
        for (const sec of secs) {
          const hm = sec.match(/<h[234][^>]*>([\s\S]*?)<\/h[234]>/i);
          const heading = hm ? stripTags(hm[1]) : '';
          const body = stripTags(sec);
          if (body.length < 20) continue;
          searchEntries.push({
            k: 'note',
            x: isExtra ? 1 : 0,
            t: heading ? `📖 ${heading}` : `📖 ${w.title}`,
            s: subLabel,
            h: baseHref,
            q: heading ? heading.replace(/^[一二三四五六七八九十]+[、.．]\s*/, '').slice(0, 26) : '',
            b: body.slice(0, 900)
          });
        }
      }

      if (w.graphicHtml) {
        const gSecs = w.graphicHtml.split(/(?=<h4[^>]*>)/i);
        for (const gs of gSecs) {
          const hm = gs.match(/<h4[^>]*>([\s\S]*?)<\/h4>/i);
          if (!hm) continue;
          const heading = stripTags(hm[1]);
          if (!heading || /本周导览|自测清单/.test(heading)) continue;
          const body = stripTags(gs).slice(0, 650);
          searchEntries.push({
            k: 'section',
            x: isExtra ? 1 : 0,
            t: `📊 ${heading}`,
            s: subLabel,
            h: baseHref,
            q: heading.slice(0, 24),
            b: body
          });
        }
      }
    }
  }
}

for (const g of finalGlossary) {
  searchEntries.push({
    k: 'term',
    x: 0,
    t: `🃏 ${g.en}（${g.zh}）`,
    s: `术语闪卡 · ${g.course} W${g.week || 1}`,
    h: `#/flashcards?course=${encodeURIComponent(g.course || 'accounting')}&week=${encodeURIComponent(g.week || '1')}`,
    b: `${g.en} ${g.zh} ${g.def || ''}`
  });
}

const searchIndexPath = path.join(CHUNKS, 'search-index.json');
fs.writeFileSync(
  searchIndexPath,
  JSON.stringify({ version: VERSION, count: searchEntries.length, entries: searchEntries }),
  'utf8'
);
const siKb = (fs.statSync(searchIndexPath).size / 1024).toFixed(1);
console.log(`✅ Rebuilt search-index.json: ${searchEntries.length} full-text entries (${siKb} KB)`);

/* ======================== 7. Verify all 31 extracted images are used ======================== */
const imgDir = path.join(PUBLIC, 'sources', 'english-2026');
const diskImgs = fs.readdirSync(imgDir).filter(f => /\.(png|jpe?g|webp)$/i.test(f));
const unused = diskImgs.filter(f => !allVerifiedImgs.has(`sources/english-2026/${f}`));
if (unused.length) {
  console.warn(`⚠️ Unused images in public/sources/english-2026/: ${unused.join(', ')}`);
} else {
  console.log(`✅ All ${diskImgs.length} extracted Student Book images in public/sources/english-2026/ are referenced & verified!`);
}
