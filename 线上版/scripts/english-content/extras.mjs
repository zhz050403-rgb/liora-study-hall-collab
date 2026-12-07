/**
 * Academic English (2026 STD O2) — Ecosystem Upgrades
 * 1. Expanded Exam Pack (`eng-core`: 16 closed-book MCQs across all 4 Student Books)
 * 2. Enriched Subject Handbook (`handbooks.json` -> `english`, preserving `mustKnowToolkit`)
 */

export const ENGLISH_EXAM_PACK = {
  id: 'eng-core',
  course: 'english',
  title: '学术英语全书高频核心（A1 口语 · A2 ISAT 写作 · ALSW 语法 · 文献引用 · 推断防脑补）',
  questions: [
    {
      id: 'ep-eng-1',
      topic: 'Reading Inference · 证据型推断',
      prompt: 'Passage: "Extended screen time may contribute to reduced sleep quality among adolescents, though family routines also play a role." Which statement is validly supported?',
      options: [
        'Screen time is the sole cause of poor adolescent sleep.',
        'Reducing screen time will definitely cure all sleep disorders.',
        'Screen time is possibly one factor linked to poorer sleep in teenagers.',
        'Family routines have no impact on adolescent sleep.'
      ],
      answer: 2,
      explanation: '原文用 may（可能）和 also（因素之一），只有选项 C 保留了限定语气；A/B 犯了绝对化（sole/definitely）错误，D 与原文矛盾。',
      errorTag: '推断过度绝对'
    },
    {
      id: 'ep-eng-2',
      topic: 'Hedging Language · 模糊限制语',
      prompt: 'Which sentence demonstrates appropriate academic hedging?',
      options: [
        'AI tools will always ruin students’ critical thinking.',
        'Frequent unguided reliance on AI tools may undermine independent reasoning.',
        'Every student who uses AI fails to learn anything.',
        'AI tools obviously destroy education completely.'
      ],
      answer: 1,
      explanation: '学术写作使用 may / tend to / is likely to 等模糊限制语，并限定条件（frequent unguided reliance），避免 always / every / obviously。',
      errorTag: '模糊限制语'
    },
    {
      id: 'ep-eng-3',
      topic: 'Nominalisation · 名词化 (ALSW W11)',
      prompt: 'Which option best nominalises the clause "Because cities expanded rapidly, housing became less affordable"?',
      options: [
        'Cities expanded very fast so houses cost more.',
        'The rapid expansion of cities reduced housing affordability.',
        'People saw cities grow and paid more rent.',
        'Rapidly expanding cities are always expensive.'
      ],
      answer: 1,
      explanation: '把动词短语 expanded rapidly 名词化为 the rapid expansion of cities，became less affordable 转为 reduced housing affordability，句式更紧凑客观。',
      errorTag: '名词化'
    },
    {
      id: 'ep-eng-4',
      topic: 'Reporting Verbs · 转述动词立场 (ALSW W9)',
      prompt: 'An author presents an argument that lacks strong empirical proof, and you want to report it cautiously. Which verb fits best?',
      options: [
        'proves',
        'confirms',
        'contends / claims',
        'demonstrates conclusively'
      ],
      answer: 2,
      explanation: 'contend / claim 表达「声称/主张」且保留审慎距离，适用于尚有争议或证据不足的观点；prove / confirm 则表示高度确信。',
      errorTag: '转述动词'
    },
    {
      id: 'ep-eng-5',
      topic: 'Academic Integrity & AI · 学术诚信与 AI 声明 (Main W3)',
      prompt: 'A student writes a rough draft in Chinese, pastes it into an AI translator/paraphraser to polish the English, and submits it without mentioning AI use. According to UNSW Academic Integrity rules, what is this?',
      options: [
        'Acceptable because the original ideas came from the student.',
        'Acceptable as long as the Turnitin similarity score is under 15%.',
        'Academic misconduct (undisclosed AI assistance / unauthorised paraphrasing).',
        'Only a minor formatting error with no penalty.'
      ],
      answer: 2,
      explanation: 'UNSW 明确规定：未经授权使用 AI 生成/润色/翻译作业，或未按要求披露（undisclosed AI use），均构成学术不端（academic misconduct），与 Turnitin 查重率无关。',
      errorTag: '学术诚信红线'
    },
    {
      id: 'ep-eng-6',
      topic: 'Cause & Effect Grammar · 因果句法陷阱 (ALSW W2)',
      prompt: 'Which sentence uses cause-and-effect grammar ACCURATELY?',
      options: [
        'Because of the urban population grew rapidly, traffic congestion worsened.',
        'Due to rapid urban population growth, traffic congestion worsened.',
        'Rapid urban population growth resulted from severe traffic congestion.',
        'Traffic congestion worsened because rapid urban population growth.'
      ],
      answer: 1,
      explanation: 'Because of / Due to 后必须接名词短语（rapid urban population growth），不能接完整从句；result from 表示「由……导致（果在前、因在后）」，C 把因果写反了；because 后须接从句。',
      errorTag: '因果句法'
    },
    {
      id: 'ep-eng-7',
      topic: 'CRRAAP Source Evaluation · 学术信源评估 (Main W4)',
      prompt: 'You need reliable evidence for an A2 ISAT paragraph on urban heat islands. Which source scores HIGHEST on the CRRAAP framework?',
      options: [
        'An anonymous 2026 blog post summarising climate tips with no references.',
        'A 2024 peer-reviewed journal article in The Lancet Planetary Health authored by climate epidemiologists.',
        'A 1996 encyclopedia entry explaining general weather concepts.',
        'A promotional webpage published by an air-conditioning manufacturer.'
      ],
      answer: 1,
      explanation: '同行评审（peer-reviewed）的权威医学/气候期刊近期论文在 Currency（时效）、Relevance（相关）、Authority（权威）、Accuracy（准确）与 Purpose（客观学术目的）五项均最高。',
      errorTag: '信源评估 CRRAAP'
    },
    {
      id: 'ep-eng-8',
      topic: 'AI Risks: Black Box vs Garbage In/Out · 核心案例辨析 (Main W4)',
      prompt: 'In Liao’s (2023) discussion of AI risks, what does the "Black Box problem" specifically refer to?',
      options: [
        'Training an AI model on biased or low-quality datasets.',
        'AI models reaching outputs through internal neural processes that humans cannot easily inspect or explain.',
        'Physical overheating of data centres due to electricity consumption.',
        'Students copying answers from ChatGPT during online quizzes.'
      ],
      answer: 1,
      explanation: 'Black Box（黑箱问题）指深度神经网络内部决策过程不透明、人类难以解释其为何给出某结论；而用低质/偏见数据训练导致输出失真称为 Garbage In, Garbage Out（GIGO）。',
      errorTag: '案例概念混淆'
    },
    {
      id: 'ep-eng-9',
      topic: 'Harvard In-Text Citation · 哈佛引用标点 (Main W5)',
      prompt: 'Which non-integral Harvard in-text citation has CORRECT formatting and punctuation?',
      options: [
        'Extreme heat disproportionately affects older urban residents. (World Health Organization, 2024)',
        'Extreme heat disproportionately affects older urban residents (World Health Organization 2024).',
        'Extreme heat disproportionately affects older urban residents (World Health Organization, 2024).',
        'Extreme heat disproportionately affects older urban residents (WHO, 2024, p. ).'
      ],
      answer: 2,
      explanation: 'UNSW Harvard 规范：非融入式句末引用放在句号之前，作者与年份之间用逗号隔开，完整句号落在括号外，即 (Author, Year).。',
      errorTag: 'Harvard 引用格式'
    },
    {
      id: 'ep-eng-10',
      topic: 'Spoken vs Written Register · 口语与书面语域 (ALSW W5/W8)',
      prompt: 'Which revision best converts the informal spoken sentence "Lots of people don’t get why climate change messes up city health" into formal academic writing?',
      options: [
        'Many folks can’t understand why climate change ruins city health.',
        'It is widely misunderstood how climate change adversely affects urban public health.',
        'You really don’t know how climate change messes up health in cities.',
        'Climate change totally destroys city health and people don’t get it.'
      ],
      answer: 1,
      explanation: '学术书面语禁用缩写（don’t/can’t）、口语短语（lots of / messes up / folks）及第二人称（you），应采用客观主语、精确动词（adversely affects）与名词短语（urban public health）。',
      errorTag: '学术语域 Register'
    },
    {
      id: 'ep-eng-11',
      topic: 'Secondary Citation · 二手转引规范 (Main W9)',
      prompt: 'You read a 2024 textbook by Smith, which quotes a 2019 study by Chen that you did not read directly. How should you cite this in-text?',
      options: [
        '(Chen, 2019)',
        '(Smith, 2024, originally Chen)',
        '(Chen, 2019, cited in Smith, 2024)',
        '(Chen & Smith, 2019/2024)'
      ],
      answer: 2,
      explanation: '二手转引必须明确标出原作者与你实际阅读的二手文献：(Original Author, Year, cited in Secondary Author, Year)，且文末 Reference List 只列你亲眼读过的 Smith (2024)。',
      errorTag: '二手转引'
    },
    {
      id: 'ep-eng-12',
      topic: 'Fact vs Opinion Signals · 事实与观点辨别 (ALSW W8)',
      prompt: 'Which pair of reporting verbs most clearly signals that a statement is an author’s OPINION or contested stance rather than an established fact?',
      options: [
        'measure / record',
        'state / report',
        'claim / question',
        'calculate / list'
      ],
      answer: 2,
      explanation: 'claim（声称）与 question（质疑）都带有明显的观点/立场色彩，提醒读者该命题并非无争议事实；measure/record/calculate 则是客观数据记录动词。',
      errorTag: '事实与观点'
    },
    {
      id: 'ep-eng-13',
      topic: 'Qualifying & Likelihood · 程度限定句法 (ALSW W11)',
      prompt: 'Which sentence uses hedging / likelihood grammar CORRECTLY?',
      options: [
        'Low-income suburbs are likely face higher heat stress in summer.',
        'Low-income suburbs are unlikely to experience severe heat stress without green cover.',
        'Low-income suburbs are likely to experience higher heat stress due to limited tree canopy.',
        'It is likely that low-income suburbs to face higher heat stress.'
      ],
      answer: 2,
      explanation: 'be likely / unlikely 后必须接不定式 to + 动词原形（A 漏了 to，D 把 It is likely that 从句和 to 不定式混用）；B 句意与事实逻辑相反（缺树荫更可能受热浪冲击）。',
      errorTag: 'Hedging 句法'
    },
    {
      id: 'ep-eng-14',
      topic: 'Equity vs Equality & PSE · 公平、平等与社会决定因素 (Main W11–W12)',
      prompt: 'In public health and Social Determinants of Health (SDOH), what distinguishes HEALTH EQUITY from HEALTH EQUALITY?',
      options: [
        'Equality gives everyone identical resources; equity allocates tailored support according to differing needs so everyone can achieve fair health outcomes.',
        'Equity means giving everyone the exact same subsidy regardless of income or disability.',
        'Equality only applies to hospitals, whereas equity only applies to schools.',
        'There is no meaningful distinction between the two terms in academic writing.'
      ],
      answer: 0,
      explanation: 'Equality（平等）强调「每人分到一样的资源」，而 Equity（公平）强调「按不同群体处境与需求差异化配置资源，消除结构性障碍，实现公平结果」，是 W12 PSE（Problem-Solution-Evaluation）核心论点。',
      errorTag: '核心术语辨析'
    },
    {
      id: 'ep-eng-15',
      topic: 'Known-to-New Cohesion · 已知到未知衔接法 (Main W12)',
      prompt: 'Sentence 1: "Rapid urbanisation has replaced natural soil with heat-absorbing concrete." Which Sentence 2 best follows the Known → New information principle?',
      options: [
        'Respiratory hospitals also need more doctors in winter.',
        'This increase in impervious surfaces traps solar radiation and intensifies the urban heat island effect.',
        'Electric buses are becoming popular in several European capitals.',
        'People should drink more water during hot afternoons.'
      ],
      answer: 1,
      explanation: 'Known → New 衔接法要求下一句开头用回指名词短语（This increase in impervious surfaces）承接前一句句尾的新信息（heat-absorbing concrete），再引出下一层新信息（urban heat island effect）。',
      errorTag: '语篇衔接 Known-New'
    },
    {
      id: 'ep-eng-16',
      topic: 'Parts of Speech & Proofreading · 词性查错 (ALSW W12)',
      prompt: 'Identify the sentence with NO word-form (part of speech) error:',
      options: [
        'The government’s invest in public transport significantly reduced commuting emissions.',
        'Educational unequal continues to limit access to preventative healthcare.',
        'Targeted urban greening policies can substantially improve community resilience.',
        'Researchers found a strong correlate between air quality and childhood asthma.'
      ],
      answer: 2,
      explanation: 'A 应为名词 investment；B 应为名词 inequality；D 应为名词 correlation；只有 C 的动词 improve、副词 substantially 和名词 resilience 词性全部准确。',
      errorTag: '词性词形错误'
    }
  ]
};

export const ENGLISH_HANDBOOK_PATCH = {
  title: '学术英语 · 4 本 Student Books 全程提分与 Rubric 手册',
  en: 'Academic English (2026 STD O2) · Main Course + ALSW Master Guide',
  assessments: [
    {
      name: 'Infographic Speaking / Mid-term Milestone (W5–W6)',
      weight: '阶段核心任务',
      rule: '信息图总览 + 数据分组对比 + Harvard 口头/书面引用',
      tip: '拒绝流水账报数字：固定用 Overview → 核心趋势分组 → 倍数/差值对比 → Hedged 结论四步法'
    },
    {
      name: 'A1 Integrated Speaking（综合口语与文本转述）',
      weight: '10%',
      rule: 'Processing Text 20% + Transformation 20% + Interaction / Delivery',
      tip: '核心在「读/听懂 → 脱稿改写骨架 → 互动追问（Fishbowl / Seminar 讨论礼仪）」，不是背模板'
    },
    {
      name: 'A2 ISAT · Integrated Short Answer Task（综合学术简答写作）',
      weight: '20%（Term 1 压轴大考）',
      rule: '6 项评分维度：Content 20% · Organisation 20% · Grammar 20% · Vocabulary 20% · Referencing 10% · Academic Style 10%',
      tip: '写前 5 分钟先画 Synthesis Matrix / PSE 大纲，每段严守 Topic Sentence + 双源综合证据 + Known→New 衔接 + (Author, Year) 规范引用'
    },
    {
      name: 'A3 Reading & A4 Listening Exam（C1 闭卷读写听）',
      weight: '10% (R 5% + L 5%)',
      rule: 'C1 闭卷 · 考察主旨、细节定位、同义替换与证据型推断',
      tip: '阅读先读题干划定位词，再扫段落首尾句抓 Purpose；推断题严守「绝不脑补、警惕 may→must 偷换」'
    }
  ],
  weeklyMethod: [
    '双轨同步法：每周把「Main Student Book（W1–W6 口语综合 / W8–W13 A2 ISAT 写作综合）」与「ALSW 语法工具箱（因果、Hedging、语域、转述动词、名词化、词性）」配套打通，学完语法当天就在 Main 任务的 1 个段落里用出来。',
    '每日 45 分钟固定剧本：Reading 20 分钟（SDG 11 / 教材文本主旨 + 定位 + 找原文证据）→ Listening 10 分钟（记因果与转折信号词）→ Speaking 10 分钟（90 秒即兴口述 + 回听抓三单/时态重录）→ Writing 5 分钟（挑 2 句做名词化或 5 步安全改写）。',
    'A2 ISAT 写作五步闭环：审题拆指令词 → 填 Synthesis Matrix（比较两篇文献异同）→ 列 Topic Sentence 与 PSE（Problem-Solution-Evaluation）骨架 → 套用 Known→New 衔接写出初稿 → 用 W10/W12 检查表逐项核对 Harvard 引用、词性、Hedging 与正式语域。',
    '每次练习必记错因标签（学术诚信/因果句法/CRRAAP/Harvard 格式/语域/转述动词/名词化/词性），考前直接按错因回看对应周次的例题卡片。'
  ],
  cheatSheets: [
    {
      title: '14 周双轨学习地图（Main Student Books + ALSW 全覆盖）',
      rows: [
        ['W1–W2 · 考核路线与因果表达', 'Main: UN SDGs 精读 + Term 1/2 考核时间线 + A1 Part A 官方评分标准与 Fishbowl 演示；ALSW: 留学口语视频 + 因果句法（because vs due to, lead to vs result from）'],
        ['W3–W4 · AI 伦理与文献评估', 'Main: AI 学术诚信与伦理精读 + Part B 讨论互动 + CRRAAP 信源评估 + Liao AI 偏见精读；ALSW: 小组冲突应对 + 7 大类模糊限制语（Hedging）'],
        ['W5–W6 · 信息图、Harvard 引用与衔接', 'Main: 信息图设计原则 + Harvard 句内/文末引用 + ScienceDirect 检索 + 书面 vs 口语对比 + 气候成因 20 空听力；ALSW: 山火信息图 22 空衔接词（Cohesion）精讲'],
        ['W7 · 期中复盘与 10 题综合诊断', '盘点 W1–W6 六大核心能力（因果、Hedging、CRRAAP、Harvard 引用、语域、衔接）并做 10 题综合诊断，切入下半程 A2 ISAT 综合写作赛道'],
        ['W8–W9 · A2 综合写作与转述动词', 'Main: 气候成因三文本精读 + 321 词官方范文拆解 + A2 6 维评分标准 + Synthesis Funnel 综合改写与二手转引；ALSW: AI 转述动词与 13 个事实/观点转述动词矩阵'],
        ['W10–W11 · IPCC、SDOH 与名词化', 'Main: IPCC 气候影响听力 + Feedback Sandwich 互评 + 健康社会决定因素（AIHW SDOH 五大领域）+ 极端高温三文本 + Qualifying 22 题；ALSW: 名词化 7 句精改 + 气候因果名词化'],
        ['W12–W13 · 健康公平、PSE 与冲刺', 'Main: Equity vs Equality + 教育 378 词满分范文 + Known→New 衔接与 8 大写作技能 + Part A/B 强弱视频剖析；ALSW: 澳洲危险动物词性校对 + 甘蔗蟾蜍 11 空名词化与考拉综合写作'],
        ['W14 · SDG 11 Core Text 精读总攻', '联合国可持续发展目标 11 全文逐句双语精译（完整保留 17 节）+ 长难句拆解 + 北京空气治理案例与 A1 高频问答']
      ]
    },
    {
      title: 'ALSW 学术语言四大提分工具箱（W2 / W4 / W6 / W9 / W11 / W12）',
      rows: [
        ['Cause & Effect（因果句法）', '接从句：because / since / as；接名词短语：due to / because of / owing to；因→果动词：cause / lead to / contribute to / result in；果→因动词：stem from / result from / be attributed to'],
        ['Hedging & Qualifying（模糊限制）', '情态动词：may / might / could；频率/倾向：tend to / appear to / be likely to；程度副词：arguably / potentially / to some extent（严禁无证据的 always / prove / obviously / every）'],
        ['Reporting Verbs（转述动词立场）', '客观中立：state, report, observe, note；强证据支持：demonstrate, show, confirm, establish；审慎/争议观点：claim, contend, argue, suggest, question'],
        ['Nominalisation & Cohesion（名词化与衔接）', '名词化：cities grow fast → rapid urban expansion；衔接：Known→New 回指（This trend / Such measures）+ 逻辑连接词（Furthermore / Conversely / Consequently）']
      ]
    },
    {
      title: 'Harvard 引用与二手转引考场速查卡（Main W5 & W9）',
      rows: [
        ['句末非融入式引用 (Non-integral)', 'Urban heat islands disproportionately affect elderly residents (World Health Organization, 2024).（注意：句号在括号外，作者与年份间加逗号）'],
        ['句首融入式引用 (Integral)', 'According to Liao (2023), algorithmic opacity creates significant accountability risks. 或 Liao (2023) argues that...'],
        ['多作者规则 (2 vs 3+ authors)', '两位作者：句末用 &（Smith & Lee, 2024），句首用 and（Smith and Lee, 2024）；三位及以上统一用 et al.（Wang et al., 2023）'],
        ['二手转引 (Secondary Citation)', '正文写 (Chen, 2019, cited in Smith, 2024)；文末 Reference List 只放你实际读过的 Smith (2024)，绝不伪造未读过的原始文献！']
      ]
    },
    {
      title: 'A2 ISAT 六维评分 Rubric 检查表（考前最后 5 分钟必核）',
      rows: [
        ['1. Content (20%) & 2. Organisation (20%)', '是否精准回应全部题干指令？是否有清晰 Topic Sentence + 多篇文献综合（Synthesis）而非单篇摘抄？是否用了 Known→New 衔接？'],
        ['3. Grammar (20%) & 4. Vocabulary (20%)', '主谓一致、时态、因果介词后是否误接从句？词性（invest vs investment, unequal vs inequality）是否校对完毕？是否用准名词化与学术搭配？'],
        ['5. Referencing (10%) & 6. Academic Style (10%)', '每个外部观点/数据是否都带 (Author, Year) 且无 Patchwriting？是否彻底清除了缩写（don’t）、口语词（lots of / get）与第一二人称（I / you）？']
      ]
    }
  ],
  pitfalls: [
    'Patchwriting（拼凑抄袭）红线：只换 2–3 个近义词却保留原句语序骨架，在 UNSW 仍判学术不端；必须用 5 步改写法同步调整句式结构 + 词性（名词化）+ 因果方向。',
    '未经披露使用 AI 润色/翻译：即使观点是你自己写的，把中文稿丢给 AI 翻译改写后直接提交也属于 Academic Misconduct。',
    '因果介词与动词方向写反：Due to / Because of 后错接完整句子，或把 result in（导致）与 result from（源于）写反，是 W2/A2 最常见语法失分点。',
    '口语信息图流水账：逐条念数字而不先给 Overview 总览句、不分组对比倍数/极值、结尾不加 Hedged 结论，很难突破高分段。',
    '阅读推断题过度脑补：没有原文直接证据的「常识正确」选项一律排除，重点盯死原文 may/suggests 是否被偷换成 must/proves。',
    '二手转引与句号位置错误：忘写 cited in、在 Reference List 列入未亲眼读过的原始文献，或把句号错放在 (Author, Year) 括号前面。'
  ]
};
