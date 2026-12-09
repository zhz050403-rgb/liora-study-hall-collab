#!/usr/bin/env node
/**
 * Deterministic sync of official UNSW College 2026 Dual-Term Assessment Structures
 * + Term 2 Placeholder Courses (Management & Commercial Law).
 *
 * Updates:
 *  - public/data-chunks/handbooks.json (5 official dual-term handbooks + 2 Term 2 placeholders = 7)
 *  - public/data-chunks/index.json (adds management & commercial-law course entries)
 *  - public/data-chunks/search-index.json (adds management & commercial-law entries)
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { ENGLISH_HANDBOOK_PATCH } from './english-content/extras.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHUNKS = path.join(ROOT, 'public/data-chunks');
const VERSION = '20261209-v21';

const OFFICIAL_PATCHES = {
  accounting: {
    title: '会计学 · 通关方法与考前速查手册',
    en: 'Accounting (O1 2026 Term 1 · TNE Accounting) · Single-Term 100%',
    assessmentOverview: '本课程为单学期完整课程（Term 1 = 100%，无 Term 2）。共 5 项考核：A1a 平时参与 10% + A1b 诊断测验 5% + A2 挑战周 15% + A3 商业报告与答辩 20% + A4 期末考 50% = 100%。⚠️ A3 Viva Voce 个人答辩为必过门槛（Hurdle），答辩未通过则整份报告计 0 分！',
    assessmentTerms: [
      {
        term: 'Term 1 · 会计学全科考核（单学期课程 = 100%）',
        weightNote: '10% + 5% + 15% + 20% + 50% = 100%',
        items: [
          {
            name: 'A1a Participation Portfolio（平时课堂参与与作业）',
            weight: '10%',
            due: 'Weeks 2–13',
            rule: 'Individual · C2（AI 可辅助）',
            tip: '出勤 20% + 课堂参与 40% + 课前作业与自学任务 40%（注：官方 Detail 页将 A1a 与 A1b 合并标注总计 15%）。'
          },
          {
            name: 'A1b Diagnostic Quiz（诊断测验）',
            weight: '5%',
            due: 'Week 5',
            rule: 'Individual · C1（考场禁 AI）',
            tip: '监考闭卷测验，重点检验 CLO1–2 基础会计概念、账户分类与入门分录。'
          },
          {
            name: 'A2 Challenge Week Activity（挑战周实操 + 测验）',
            weight: '15%（表 5% + 测 10%）',
            due: 'Week 7 (Challenge Week)',
            rule: 'Individual · C1（禁 AI）',
            tip: 'Monopoly 模拟交易独立完成 4 张工作表（Summary / Analysis Table / Journal Entries / General Ledger，40 分占 5%）+ 30 题随机 MCQ（60 分占 10%）。'
          },
          {
            name: 'A3 Business Report & Viva Voce（商业报告与个人答辩）',
            weight: '20%（⚠️ Hurdle）',
            due: 'Week 11 交报告 / Week 12 答辩',
            rule: 'Group (4–5人) + Individual · C2（正文严禁 AI 生成/改写/翻译）',
            tip: 'AI 仅可用于调研启发，正文须原创并配 APA 7th 引用及 Turnitin 查重。⚠️ Viva Voce 个人答辩必须通过，否则整份报告计 0 分！'
          },
          {
            name: 'A4 Final Examination（期末闭卷考）',
            weight: '50%',
            due: 'Final Exam Week',
            rule: 'Individual · C1（闭卷禁 AI）',
            tip: '线下闭卷覆盖全部 Unit 1–11（选择 + 简答 + 综合分录、调整、报表与财务比率大题）。'
          }
        ]
      }
    ],
    assessments: [
      { name: 'A1a Participation Portfolio（平时参与与作业）', weight: '10%', rule: 'Weeks 2–13 · C2', tip: '出勤 20% + 课堂参与 40% + 课前作业 40%' },
      { name: 'A1b Diagnostic Quiz（诊断测验）', weight: '5%', rule: 'Week 5 · C1 禁 AI', tip: 'CLO1–2 基础概念与账户分类' },
      { name: 'A2 Challenge Week Activity（挑战周实操 + 测验）', weight: '15%（5%+10%）', rule: 'Week 7 · C1 禁 AI', tip: 'Monopoly 4 张表（5%）+ 30 题随机 MCQ（10%）' },
      { name: 'A3 Business Report & Viva Voce（报告与答辩）', weight: '20%（Hurdle）', rule: 'W11 交 / W12 答辩 · C2', tip: 'Viva 个人答辩必过否则 0 分；正文严禁 AI 改写翻译，APA 7th + Turnitin' },
      { name: 'A4 Final Examination（期末闭卷考）', weight: '50%', rule: 'Exam Week · C1 禁 AI', tip: '覆盖全部 Unit 1–11：分录、调整、T 型账、三张报表与比率' }
    ]
  },

  economics: {
    title: '经济学 · 双学期通关方法与考前速查手册',
    en: 'Economics (Standard Term 1 & 2 · TNE O2 2026) · Micro 50% + Macro 50%',
    assessmentOverview: '本课程为双学期课程：Term 1 微观经济学（占全年 50%，学期内 100%：A1 20% + A2 15% + A3 15% + A4 50%）+ Term 2 宏观经济学（占全年 50%，学期内 100%：A5 20% + A6 20% + A7 10% + A8 50%）= 全年 100%。',
    assessmentTerms: [
      {
        term: 'Term 1 · Microeconomics 微观经济学（占全年 50%，本学期 100%）',
        weightNote: 'A1 (20%) + A2 (15%) + A3 (15%) + A4 (50%) = 本学期 100%',
        items: [
          {
            name: 'A1 Participation Portfolio（课堂参与档案）',
            weight: '20%（本学期）',
            due: 'Weeks 2–13（12 次 Tutorial，W7 无课）',
            rule: 'Individual · C2（AI 可辅助备课）',
            tip: '四维等权评分：经济知识 25% + 问题解决 25% + 课堂互动 25% + 表达清晰 25%。每堂课主动高质量发言 3–4 次稳拿高分。'
          },
          {
            name: 'A2 Short Answer Written Assessment（随堂简答考）',
            weight: '15%（本学期）',
            due: 'Week 4（45 分钟闭卷）',
            rule: 'Individual · C1（禁 AI）',
            tip: '覆盖 Units 1–2（选择 + 小计算 + 简答），英文因果链完整度（D-E-E）直接决定简答上限。'
          },
          {
            name: 'A3 Group Presentation（小组展示 · Challenge Week）',
            weight: '15%（本学期）',
            due: 'Week 7（10 分钟展示 + 2 分钟 Q&A）',
            rule: 'Group · C1（禁 AI）',
            tip: '评分：展示与问答 30% + 概念理解 15% + 应用分析 35% + 结构合作 20%。必备「定义 + 经济图 + 现实案例 + 局限权衡」。'
          },
          {
            name: 'A4 Final Exam（微观期末考）',
            weight: '50%（本学期）',
            due: 'Term 1 Exam Period（2.5 小时闭卷）',
            rule: 'Individual · C1（禁 AI）',
            tip: '覆盖 Term 1 全部微观单元（选择 + 简答 + 论述与画图）。'
          }
        ]
      },
      {
        term: 'Term 2 · Macroeconomics 宏观经济学（占全年 50%，本学期 100%）',
        weightNote: 'A5 (20%) + A6 (20%) + A7 (10%) + A8 (50%) = 本学期 100%',
        items: [
          {
            name: 'A5 Participation Portfolio（宏观课堂参与档案）',
            weight: '20%（本学期）',
            due: 'Weeks 2–13',
            rule: 'Individual · C2（AI 可辅助备课）',
            tip: '沿用 A1 四维评分标准（知识/解题/互动/表达各 25%），持续积累平时分。'
          },
          {
            name: 'A6 Pair Work Presentation（双人宏观新闻展示 + 助教问答）',
            weight: '20%（本学期）',
            due: 'Weeks 3–13（指定周次）',
            rule: 'Group（两人组）· C1（禁 AI）',
            tip: '选 1 篇新闻关联指定宏观单元做展示 + 带领 3 个开放问题 Q&A + 当堂担任助教解答 Learning Guide（5 维 × 4 分）。'
          },
          {
            name: 'A7 Group Presentation（小组展示 · Challenge Week）',
            weight: '10%（本学期）',
            due: 'Week 7（10 分钟展示 + 2 分钟 Q&A）',
            rule: 'Group · C1（禁 AI）',
            tip: '沿用 A3 四维评分（展示问答 30% / 概念 15% / 应用分析 35% / 结构合作 20%）。'
          },
          {
            name: 'A8 Final Exam（宏观期末考）',
            weight: '50%（本学期）',
            due: 'Term 2 Exam Period（2.5 小时闭卷）',
            rule: 'Individual · C1（禁 AI）',
            tip: '覆盖 Term 2 全部宏观单元：GDP/通胀/失业计算 + AD-AS 画图 + 货币/财政政策四环传导链与局限。'
          }
        ]
      }
    ],
    assessments: [
      { name: 'Term 1 · A1 课堂参与档案 (W2–13)', weight: '20%（T1）', rule: 'C2 备课可用 AI', tip: '知识/解题/互动/表达四维各 25%' },
      { name: 'Term 1 · A2 简答书面考 (U1–2 · W4)', weight: '15%（T1）', rule: 'C1 45 分钟闭卷', tip: '选择 + 小计算 + 简答，严守 D-E-E 因果链' },
      { name: 'Term 1 · A3 小组展示 (Challenge Week W7)', weight: '15%（T1）', rule: 'C1 禁 AI', tip: '10 分钟展示 + 2 分钟 Q&A（应用分析占 35%）' },
      { name: 'Term 1 · A4 微观期末考 (2.5 小时)', weight: '50%（T1）', rule: 'C1 闭卷', tip: '覆盖 Term 1 微观全单元' },
      { name: 'Term 2 · A5 参与 (20%) + A6 双人新闻助教 (20%) + A7 展示 (10%) + A8 期末 (50%)', weight: '占全年 50%', rule: 'A5 C2 / A6–A8 C1', tip: 'A6 两人组做新闻展示 + 3 个开放问题 + 当堂助教答疑；A8 2.5 小时闭卷' }
    ]
  },

  mathematics: {
    title: '商业数学 · 双学期公式速查与 E01–E05 防扣分手册',
    en: 'Mathematics for Commerce (MATH1202 · Standard Terms 1 & 2) · Term 1 (50%) + Term 2 (50%)',
    assessmentOverview: '本课程为双学期课程：Term 1 占全年总评 50%（A1 线上测验 5% + A2 闭卷考 45%）+ Term 2 占全年总评 50%（A3 线上测验 5% + A4 闭卷考 45%）= 全年 100%（注：Standard Plus 学生为 Plus 20% + Standard 80%）。',
    assessmentTerms: [
      {
        term: 'Term 1 · 代数、函数与微积分（占全年总评 50%）',
        weightNote: 'A1 (5%) + A2 (45%) = 50%',
        items: [
          {
            name: 'A1 Moodle Quizzes（线上测验 × 4）',
            weight: '5%（全年）',
            due: 'Term 1 Weeks 4, 6, 10, 13',
            rule: 'Individual · C1（禁 AI）',
            tip: '每次开放 1 周、不限尝试次数，⚠️ 必须 4 次全部通过才拿满这 5%！同时是最好的当周盲区自测。'
          },
          {
            name: 'A2 Term 1 Exam（第一学期闭卷考）',
            weight: '45%（全年）',
            due: 'Term 1 Exam Period（2 小时闭卷）',
            rule: 'Individual · C1（禁 AI）',
            tip: '6 道等分递增难度多问大题，覆盖函数/图像/对数/导数/最优化/定积分；考前必限时刷完 Moodle 3 套 Sample Papers。'
          }
        ]
      },
      {
        term: 'Term 2 · 数列、金融数学、概率与统计（占全年总评 50%）',
        weightNote: 'A3 (5%) + A4 (45%) = 50%',
        items: [
          {
            name: 'A3 Moodle Quizzes（线上测验 × 4）',
            weight: '5%（全年）',
            due: 'Term 2 Weeks 4, 6, 10, 13',
            rule: 'Individual · C1（禁 AI）',
            tip: '每次开放 1 周、不限尝试次数，⚠️ 必须 4 次全部通过才拿满这 5%。'
          },
          {
            name: 'A4 Term 2 Exam（第二学期闭卷考）',
            weight: '45%（全年）',
            due: 'Term 2 Exam Period（2 小时闭卷）',
            rule: 'Individual · C1（禁 AI）',
            tip: '6 道等分递增难度多问大题，覆盖 AP/GP 数列、复利年金、排列组合、条件概率、二项分布与正态分布查表。'
          }
        ]
      }
    ],
    assessments: [
      { name: 'Term 1 · A1 Moodle 线上测验 × 4 (W4/6/10/13)', weight: '5%（全年）', rule: 'C1 禁 AI · 不限次', tip: '4 次全部通过才得 5%' },
      { name: 'Term 1 · A2 第一学期期末考 (2 小时闭卷)', weight: '45%（全年）', rule: 'C1 闭卷', tip: '6 道递增难度大题，刷完 3 套 Sample Papers' },
      { name: 'Term 2 · A3 Moodle 线上测验 × 4 (W4/6/10/13)', weight: '5%（全年）', rule: 'C1 禁 AI · 不限次', tip: '4 次全部通过才得 5%' },
      { name: 'Term 2 · A4 第二学期期末考 (2 小时闭卷)', weight: '45%（全年）', rule: 'C1 闭卷', tip: '6 道大题：数列、金融、概率与统计分布' }
    ]
  },

  computing: {
    title: '计算机应用 · 双学期 Excel/Word 实操与展示手册',
    en: 'Computing (T1 CPUT1201-2-3 50% + T2 CPUT1202 50%) · Closed-Book & Media Guide',
    assessmentOverview: '本课程为双学期课程：Term 1 CPUT1201-2-3（占全年 50%，学期内 100%：A1 20% + A2 20% + A3 60%）+ Term 2 CPUT1202 Computing for Business（占全年 50%，学期内 100%：A1 20% + A2 30% + A3 50%）= 全年 100%。',
    assessmentTerms: [
      {
        term: 'Term 1 · CPUT1201-2-3（占全年 50%，本学期 100%）',
        weightNote: 'A1 (20%) + A2 (20%) + A3 (60%) = 本学期 100%',
        items: [
          {
            name: 'A1 Weekly Online Quizzes（每周计算理论测验）',
            weight: '20%（本学期）',
            due: 'Weeks 1–6（开放至 W7 末）',
            rule: 'Individual · C1（仅 1 次机会 · 禁 AI）',
            tip: '每周随机抽题考当周 Lecture 理论（PPT / Word / 硬件网络 / SDLC / Excel 概念），切记每题只有 1 次提交机会！'
          },
          {
            name: 'A2 Tutorial Performance（每周上机表现与交稿）',
            weight: '20%（本学期）',
            due: 'Weeks 1–13 每周',
            rule: 'Individual · C1（0/1/2 分制）',
            tip: '每节上机课按时完整提交指定文件即稳拿 2 分，是最稳的基础分盘。'
          },
          {
            name: 'A3 Term 1 Exam: Excel MCQ & Word Practical（闭卷机考 65 分钟）',
            weight: '60%（本学期）',
            due: 'Term 1 Exam Block',
            rule: 'Individual · C1（禁 AI · 须用本机桌面 MS Office）',
            tip: '30 道随机 Excel 选择题（含多选，错选即 0 分）+ Word 按指令排版回传，是第一学期冲 A+ 的决胜盘。'
          }
        ]
      },
      {
        term: 'Term 2 · CPUT1202 Computing for Business（占全年 50%，本学期 100%）',
        weightNote: 'A1 (20%) + A2 (30%) + A3 (50%) = 本学期 100%',
        items: [
          {
            name: 'A1 Tutorial Performance（每周高级 Excel 上机表现）',
            weight: '20%（本学期）',
            due: 'Weeks 1–13 每周',
            rule: 'Individual · C1（0/1/2 分制）',
            tip: '课堂实操 + 按时提交 Excel 工作簿或论坛帖，稳拿 2 分满分。'
          },
          {
            name: 'A2 Media Presentation（小组多媒体交互展示项目）',
            weight: '30%（本学期）',
            due: 'W10 互评与 Rationale / W11 展示与交稿（课前 30 分钟截止）',
            rule: 'Group（3–4 人）· C2（AI 仅限生成配图且须声明）',
            tip: '同伴互评 5 分 + 展示与视觉方案 25 分，全员必须发言。⚠️ 若用 AI 生成整页界面/PPT 页面，直接判 0 分！'
          },
          {
            name: 'A3 Term 2 Exam: Excel Practical（高级 Excel 实操闭卷考 50 分钟）',
            weight: '50%（本学期）',
            due: 'Term 2 Exam Block',
            rule: 'Individual · C1（禁 AI）',
            tip: '限时下载 Excel 文件完成高级嵌套函数、财务/日期/统计函数、图表与格式设置后回传。'
          }
        ]
      }
    ],
    assessments: [
      { name: 'Term 1 · A1 每周理论测验 (W1–6)', weight: '20%（T1）', rule: 'C1 仅 1 次机会', tip: 'W7 末截止，覆盖 PPT/Word/网络/SDLC/Excel 概念' },
      { name: 'Term 1 · A2 上机表现 (W1–13)', weight: '20%（T1）', rule: '0/1/2 分制', tip: '按时完整提交即拿 2 分' },
      { name: 'Term 1 · A3 期末闭卷考 (65 分钟)', weight: '60%（T1）', rule: 'C1 桌面 MS Office', tip: '30 道随机 Excel MCQ + Word 排版回传' },
      { name: 'Term 2 · A1 上机 (20%) + A2 多媒体展示 (30%) + A3 高级 Excel 实操考 (50%)', weight: '占全年 50%', rule: 'A2 C2 仅配图可用 AI · A3 C1 50 分钟', tip: 'A2 W10 互评 / W11 展示，AI 生成整页直接 0 分；A3 限时 50 分钟闭卷实操' }
    ]
  },

  english: {
    title: ENGLISH_HANDBOOK_PATCH.title,
    en: ENGLISH_HANDBOOK_PATCH.en,
    assessmentOverview: ENGLISH_HANDBOOK_PATCH.assessmentOverview,
    assessmentTerms: ENGLISH_HANDBOOK_PATCH.assessmentTerms,
    assessments: ENGLISH_HANDBOOK_PATCH.assessments,
    cheatSheets: ENGLISH_HANDBOOK_PATCH.cheatSheets
  }
};

const TERM2_PLACEHOLDER_HANDBOOKS = [
  {
    id: 'management',
    title: '管理学 · Term 2 通关方法与速查手册（待导入大纲）',
    en: 'Management (UNSW FNDN Term 2) · Placeholder — Awaiting 2026 Official Course Outline',
    color: '#0f766e',
    term2Placeholder: true,
    assessmentOverview: '📌 本科为 Term 2 新开课程。目前尚未拿到 2026 Term 2 官方 Course Outline，此处保留占位不臆造考核比例；收到官方 PDF 后第一时间补齐精确权重、截止周次与 AI 3Cs 边界。',
    assessmentTerms: [
      {
        term: 'Term 2 · 管理学考核结构（待导入 2026 官方大纲）',
        weightNote: '暂未公布 · 拿到 Course Outline 后 100% 原样录入',
        items: [
          {
            name: '待导入 2026 Term 2 官方考核明细',
            weight: '待公布',
            due: 'Term 2 开课后更新',
            rule: '待核对官方 AI 3Cs 分类',
            tip: '请把官方 Course Outline PDF 直接发给我，即可一键填入精准权重、截止日期、Rubric 与全学期每周精讲笔记。'
          }
        ]
      }
    ],
    assessments: [
      {
        name: 'Term 2 官方考核结构待导入',
        weight: '待公布',
        rule: 'Term 2 新开课程占位',
        tip: '收到 2026 Term 2 官方 Course Outline PDF 后立即更新精确权重与截止周次'
      }
    ],
    weeklyMethod: [
      '理论先抓框架（POLC 四大职能：Planning / Organising / Leading / Controlling），再用真实企业案例把抽象概念落地。',
      '简答与案例分析坚持三段式：Theory Definition（精准英文术语）→ Case Application（紧扣案例证据）→ Evaluation（利弊与适用边界）。',
      '同步复用 Term 1 学术英语的 Harvard 引用、Synthesis 综合改写与正式语域规范，写商业报告不丢格式分。'
    ],
    cheatSheets: [
      {
        title: '开课前预热 · 管理学通用分析框架速览',
        rows: [
          ['POLC 管理职能', 'Planning（计划与目标）、Organising（组织结构与分工）、Leading（领导与激励）、Controlling（绩效监控与纠偏）'],
          ['SWOT 环境扫描', '内部：Strengths（优势）/ Weaknesses（劣势）；外部：Opportunities（机会）/ Threats（威胁）'],
          ['PESTLE 宏观分析', 'Political / Economic / Social / Technological / Legal / Environmental 六维外部环境扫描']
        ]
      }
    ],
    pitfalls: [
      '只背理论定义却不结合题目案例事实（Case Evidence）作答，很难拿到高分段。',
      '把 SWOT 的内部因素（企业可控的 S/W）与外部环境（行业/宏观的 O/T）写混。'
    ],
    mustKnowToolkit: []
  },
  {
    id: 'commercial-law',
    title: '商法 · Term 2 通关方法与速查手册（待导入大纲）',
    en: 'Commercial Law (UNSW FNDN Term 2) · Placeholder — Awaiting 2026 Official Course Outline',
    color: '#7c2d12',
    term2Placeholder: true,
    assessmentOverview: '📌 本科为 Term 2 新开课程。目前尚未拿到 2026 Term 2 官方 Course Outline，此处保留占位不臆造考核比例；收到官方 PDF 后第一时间补齐精确权重、截止周次与 AI 3Cs 边界。',
    assessmentTerms: [
      {
        term: 'Term 2 · 商法考核结构（待导入 2026 官方大纲）',
        weightNote: '暂未公布 · 拿到 Course Outline 后 100% 原样录入',
        items: [
          {
            name: '待导入 2026 Term 2 官方考核明细',
            weight: '待公布',
            due: 'Term 2 开课后更新',
            rule: '待核对官方 AI 3Cs 分类',
            tip: '请把官方 Course Outline PDF 直接发给我，即可一键填入精准权重、截止日期、经典判例表与全学期每周精讲笔记。'
          }
        ]
      }
    ],
    assessments: [
      {
        name: 'Term 2 官方考核结构待导入',
        weight: '待公布',
        rule: 'Term 2 新开课程占位',
        tip: '收到 2026 Term 2 官方 Course Outline PDF 后立即更新精确权重与截止周次'
      }
    ],
    weeklyMethod: [
      '所有案例分析题铁律使用 IRAC 四步法：Issue（争议点）→ Rule（法条与判例）→ Application（案情逐条套用）→ Conclusion（明确结论）。',
      '每周单独维护一张「判例速记表」：Case Name + 一句话案情 + Legal Principle（裁判规则），考前闭眼能默出核心判例。',
      '区分成文法（Statute / Legislation，如 ACL）与普通法判例（Common Law / Case Precedent），引用时写全法律名称与关键要件。'
    ],
    cheatSheets: [
      {
        title: '开课前预热 · 澳洲商法核心答题模板（IRAC）',
        rows: [
          ['I · Issue（争议点）', '精准界定要解决的法律问题（例：Whether a valid contract was formed between A and B...）'],
          ['R · Rule（规则与判例）', '列明适用的法律构成要件（Elements）、成文法条款与经典判例（Case Precedents）'],
          ['A · Application（事实套用）', '逐一将题目中的具体事实与法律要件对应分析，并讨论双方可能的抗辩（Defences）——占分最高！'],
          ['C · Conclusion（结论）', '给出清晰法律结论与救济方式（Remedies，如 Damages / Rescission / Injunction）']
        ]
      }
    ],
    pitfalls: [
      '跳过 Application 直接从 Rule 跳到 Conclusion（空背法条不结合案情事实会丢掉绝大部分步骤分）。',
      '混淆 Invitation to Treat（要约邀请，如货架标价/广告）与 Offer（正式要约），是合同法首考头号陷阱。'
    ],
    mustKnowToolkit: []
  }
];

/* ======================== 1. Update handbooks.json ======================== */
const hbPath = path.join(CHUNKS, 'handbooks.json');
const handbooks = JSON.parse(fs.readFileSync(hbPath, 'utf8'));
const baseFive = handbooks.filter(h => !['management', 'commercial-law'].includes(h.id));
assert.equal(baseFive.length, 5, 'Expected 5 core handbooks before adding Term 2 placeholders');

for (const h of baseFive) {
  const patch = OFFICIAL_PATCHES[h.id];
  assert(patch, `Missing official patch for ${h.id}`);
  Object.assign(h, patch);
}

const nextHandbooks = [...baseFive, ...TERM2_PLACEHOLDER_HANDBOOKS];
fs.writeFileSync(hbPath, JSON.stringify(nextHandbooks, null, 2) + '\n', 'utf8');
console.log(`Updated handbooks.json: ${nextHandbooks.length} handbooks (${nextHandbooks.map(h => h.id).join(', ')})`);

/* ======================== 2. Update index.json ======================== */
const idxPath = path.join(CHUNKS, 'index.json');
const idxData = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
idxData.version = VERSION;
idxData.generatedAt = new Date().toISOString();

const placeholderCourseMetas = [
  {
    id: 'management',
    nameCn: '管理学',
    name: 'Management',
    shortCode: 'Term 2 新开',
    color: '#0f766e',
    extra: false,
    placeholder: true,
    termBadge: 'Term 2 待开课',
    terms: [
      {
        id: 'term2',
        name: 'Term 2 · 待开课',
        weeks: [
          {
            num: 1,
            title: 'Term 2 课程占位 · 待导入 2026 官方大纲与讲义',
            taskCount: 2,
            fileCount: 0,
            onlineSourceCount: 0,
            hasNotes: true,
            hasAnswers: false,
            glossaryCount: 0,
            diagramCount: 0,
            bilingualCount: 0,
            examQaCount: 0
          }
        ]
      }
    ],
    diagramCount: 0,
    bilingualConceptCount: 0,
    examQaCount: 0
  },
  {
    id: 'commercial-law',
    nameCn: '商法',
    name: 'Commercial Law',
    shortCode: 'Term 2 新开',
    color: '#7c2d12',
    extra: false,
    placeholder: true,
    termBadge: 'Term 2 待开课',
    terms: [
      {
        id: 'term2',
        name: 'Term 2 · 待开课',
        weeks: [
          {
            num: 1,
            title: 'Term 2 课程占位 · 待导入 2026 官方大纲与讲义',
            taskCount: 2,
            fileCount: 0,
            onlineSourceCount: 0,
            hasNotes: true,
            hasAnswers: false,
            glossaryCount: 0,
            diagramCount: 0,
            bilingualCount: 0,
            examQaCount: 0
          }
        ]
      }
    ],
    diagramCount: 0,
    bilingualConceptCount: 0,
    examQaCount: 0
  }
];

const existingCourses = idxData.courses.filter(c => !['management', 'commercial-law'].includes(c.id));
const extraIdx = existingCourses.findIndex(c => c.extra || c.id === 'extracurricular');
if (extraIdx >= 0) {
  existingCourses.splice(extraIdx, 0, ...placeholderCourseMetas);
} else {
  existingCourses.push(...placeholderCourseMetas);
}
idxData.courses = existingCourses;
fs.writeFileSync(idxPath, JSON.stringify(idxData), 'utf8');
const idxKb = fs.statSync(idxPath).size / 1024;
assert(idxKb < 60, `index.json grew too large: ${idxKb.toFixed(1)}KB`);
console.log(`Updated index.json: ${idxData.courses.length} courses (${idxKb.toFixed(1)} KB)`);

/* ======================== 3. Update search-index.json ======================== */
const searchPath = path.join(CHUNKS, 'search-index.json');
const searchData = JSON.parse(fs.readFileSync(searchPath, 'utf8'));
const filteredEntries = (searchData.entries || []).filter(
  e => !String(e.h || '').startsWith('#/c/management/') && !String(e.h || '').startsWith('#/c/commercial-law/')
);
filteredEntries.push(
  {
    k: 'week',
    t: '管理学 · Management (Term 2 待开课占位)',
    s: '管理学 · Term 2 新开',
    b: 'Management 管理学 Term 2 新开课程占位，待导入 2026 官方 Course Outline 与讲义，包含 POLC SWOT PESTLE 预热框架',
    h: '#/c/management/term2/1',
    x: false
  },
  {
    k: 'week',
    t: '商法 · Commercial Law (Term 2 待开课占位)',
    s: '商法 · Term 2 新开',
    b: 'Commercial Law 商法 Term 2 新开课程占位，待导入 2026 官方 Course Outline 与讲义，包含 IRAC 案例分析法预热框架',
    h: '#/c/commercial-law/term2/1',
    x: false
  }
);
searchData.version = VERSION;
searchData.generatedAt = new Date().toISOString();
searchData.count = filteredEntries.length;
searchData.entries = filteredEntries;
fs.writeFileSync(searchPath, JSON.stringify(searchData), 'utf8');
console.log(`Updated search-index.json: ${searchData.count} entries`);

/* ======================== 4. Strict Mathematical Weight Verification ======================== */
function parseMainPct(str) {
  const m = String(str || '').match(/(\d+(?:\.\d+)?)%/);
  return m ? Number(m[1]) : 0;
}

const weightChecks = {
  accounting: [100],
  economics: [100, 100],
  mathematics: [50, 50],
  computing: [100, 100],
  english: [30, 70]
};

for (const [id, expectedSums] of Object.entries(weightChecks)) {
  const hb = nextHandbooks.find(h => h.id === id);
  assert(hb && Array.isArray(hb.assessmentTerms), `Missing assessmentTerms for ${id}`);
  assert.equal(hb.assessmentTerms.length, expectedSums.length, `Term count mismatch for ${id}`);
  hb.assessmentTerms.forEach((t, ti) => {
    const sum = t.items.reduce((acc, it) => acc + parseMainPct(it.weight), 0);
    assert.equal(sum, expectedSums[ti], `${id} term[${ti}] sum=${sum}%, expected ${expectedSums[ti]}%`);
  });
  console.log(`PASS weight math: ${id} => [${expectedSums.map(x => x + '%').join(' + ')}]`);
}
