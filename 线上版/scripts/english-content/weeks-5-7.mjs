// Academic English Term 1: Weeks 5 - 7 (Main Student Book + ALSW Student Book + Mid-Term Synthesis)

export const WEEKS_5_7 = {
  5: {
    title: 'Week 5 · 信息图设计与说服力演讲、Harvard 参考文献规范与数据库检索',
    topics: [
      'Infographic Design Principles (5 Rules) & Good vs Poor Visual Critique',
      'Persuasive Infographic Presentation (Hooks, Verbal/Non-Verbal & 3-Min Phrase Bank)',
      'Harvard Full Bibliographic Citations (Wang & Biro 2021; Morrish & Medina-Lara 2021)',
      'Database Search Synonyms & ScienceDirect CRRAAP Evaluation + ALSW Natural Disasters Audio'
    ],
    objectives: [
      '掌握高效信息图 5 大设计准则（单一核心故事、清晰阅读路径、关系可视化、视觉留白对比、准确学术引文），避开「大段文字墙」和「视觉杂乱」两大扣分坑',
      '吃透信息图 3 分钟说服性口语结构（Hook → 分块逻辑与意义 → 总结 → Q&A）及 TED 级非语言技巧',
      '零错误掌握 UNSW Harvard 完整参考文献格式（作者姓+名首字母、年份、单引号篇名、斜体刊名、卷期号、访问日期与尖括号 DOI）',
      '掌握数据库同义词扩展检索与 ALSW 自然灾害信息图音频录制实战'
    ],
    prepQuestions: [
      '在 Harvard 参考文献格式中，论文标题、期刊名、两位作者之间、以及 DOI 分别用什么标点和字体（斜体/单引号/尖括号）？',
      '为什么主课 T5.1 把密密麻麻写满文字的 “What do whales mean in dreams?” 判为 Poorer example，而把 “Save the Whales” 判为 Better example？',
      '做 3 分钟信息图展示时，遇到听众提问自己一时答不上来，有哪些得体的学术英语应急话术？'
    ],
    tasks: [
      { text: '精读主课 T5.1 信息图 5 原则并核对好/差范例诊断，与研究小组敲定信息图视觉结构草图（W9 交初稿、W10 展示）', type: 'practice' },
      { text: '完成主课 T5.3 Harvard 引用 8 要素标注（Wang & Biro 2021）及 Task 2 独立写出 Morrish & Medina-Lara (2021) 完整引文并核对标点', type: 'writing' },
      { text: '完成 W5 Workshop SDG 15 4 组数据库同义词检索表 + Hale et al. (2021) 象牙溯源论文 CRRAAP 六维评估', type: 'reading' },
      { text: '完成 ALSW W5 自然灾害信息图 2–3 分钟手机录音（距口 15–20 cm，先录试音片段），保存供 W6 衔接词升级', type: 'speaking' }
    ],
    glossary: [
      { term: 'Harvard Bibliographic Citation', zh: '哈佛体完整参考文献格式', def: 'UNSW 规定格式：Surname, Initial(s) Year, \'Article title\', <em>Journal Title</em>, vol. X, no. Y, accessed DD Month YYYY, &lt;DOI/URL&gt;。' },
      { term: 'Presentation Hook', zh: '演讲开篇钩子', def: '开场前 15 秒抓住听众注意力的手法，包括震撼数据、设问/反问、真实案例、名言、强冲击画面或个人故事。' },
      { term: 'Visual Hierarchy & Whitespace', zh: '视觉层级与留白', def: '好信息图靠大字号标题、清晰阅读流向、图标数据可视化与充足留白传达关系，而不是堆砌大段文字。' },
      { term: 'Boolean & Synonym Search', zh: '数据库同义词扩展检索', def: '学术论文常使用不同专业表达（如 illegal hunting → poaching / illicit trafficking），需准备多组同义词避免漏检权威文献。' },
      { term: 'DOI (Digital Object Identifier)', zh: '数字对象唯一标识符', def: '学术期刊论文的永久唯一链接编号（如 https://doi.org/10.1016/...），在 Harvard 参考文献中用尖括号 &lt;&gt; 括起。' },
      { term: 'Rhetorical Question', zh: '修辞反问句', def: '不要求听众当场回答、旨在引发思考和情感共鸣的演讲修辞，搭配 we/you/us 包容性人称效果极佳。' }
    ],
    notesHtml: `<h4>一、Weekly Overview（本周双语概览）</h4>
<p>Week 5 is the complete production workshop for the Infographic Research Project and academic referencing. In the Main Course, students critique strong vs weak infographics, apply 5 design principles, study persuasive speaking techniques (comparing the "World's Worst Research Presentation" with Dr Catie Cuan's TED Talk), master UNSW Harvard full bibliographic referencing (Wang & Biro 2021; Morrish & Medina-Lara 2021), and run ScienceDirect database searches using synonym tables and CRRAAP evaluation. In ALSW, students discuss natural disasters and record a 2–3 minute spoken summary of an infographic. 本周主课打通信息图设计 5 原则、TED 级说服演讲结构与话术、UNSW Harvard 完整参考文献零失误写法及 ScienceDirect 同义词数据库检索；ALSW 完成自然灾害信息图口语录音。</p>`,
    graphicHtml: `<h4 class="kp-h">本周导览 · 怎么自学这一周（信息图 + 演讲 + Harvard 引用硬核周）</h4>
<p>第 5 周全是<strong>直接换分的硬技能</strong>：Term 1 信息图项目不仅看内容，还看视觉呈现、口语说服力和底部的 <strong>Harvard 参考文献列表（错一个斜体或引号都会扣分！）</strong>。</p>
<div class="callout blue"><strong>推荐自学顺序</strong>：①先看顶部 <code>🔥 必考必会</code> 信息图总-分-总公式与 T5.1 5 大设计准则；②精学 T5.2 3 分钟展示逐段话术表与 Q&amp;A 救场句；③把 T5.3 <strong>Harvard 引用 8 要素 + Morrish (2021) 实操题</strong>一字不差练熟；④掌握 Workshop 数据库同义词表与 ALSW 自然灾害信息图音频示范稿。</div>

<h4 class="kp-h">主课 T5.1 &amp; T5.2 · 信息图 5 大设计准则 + TED 级说服演讲结构与话术库</h4>
<div class="en-track-bar">
  <span class="en-badge en-badge-main">主课 Student Book</span>
  <span class="en-badge en-badge-skill">T5.1 Infographic Design</span>
  <span class="en-badge en-badge-skill">T5.2 Persuasive Speaking</span>
  <span class="en-badge en-badge-exam">RP 信息图必考</span>
</div>
<p class="kp-src">来源：Main Student Book Term 1 · Week 5 Tutorial 1 (p.84–90) &amp; Tutorial 2 (p.91–95)</p>

<figure class="diagram en-fig"><img src="sources/english-2026/w5-infographic-principles.jpeg" alt="Principles of Effective Infographics UNSW Example" loading="lazy"><figcaption>原书图解（T5.1 p.89）：优秀信息图视觉范例——大字号核心数字（25% / 93% / 88%）+ 分块色带 + 底部标注数据出处，一眼抓住主旨。</figcaption></figure>

<div class="callout blue"><strong>好 vs 差信息图诊断（T5.1 Task 2）与 5 大设计铁律</strong>：<br>
• <strong>三大反面教材通病</strong>：① <em>Three-Trillion-Dollar War</em>：元素过度拥挤、路径混乱、找不到阅读起点；② <em>12 Free Ways to Learn Design</em>：只是平铺清单，没有数据或因果逻辑关系；③ <em>Whales in Dreams</em>：变成大段文字墙（wall of text），违背视觉传播初衷。<br>
• <strong>两大优秀范例亮点</strong>：<em>Save the Whales</em> 与 <em>Bananas vs Cookies (Satiety Index)</em> 用清晰叙事动线（Why → Evidence → So What?）、数据散点图/比例图标、高对比配色与底部完整参考文献实现「3 秒看懂」。<br>
• <strong>5 大设计铁律</strong>：① Tell ONE clear story；② Take the viewer on a clear visual journey；③ Visualise logical relationships（因果/对比/分类而非纯列表）；④ Appeal visually（少字、留白、高对比标题）；⑤ Accurate &amp; well-referenced（每条数据有权威出处）。<br>
⚠️ <strong>AI 生成信息图局限</strong>：AI 图像工具（如 Copilot/DALL-E）配色好看，但经常生成<strong>乱码文字、虚构数据、无真实文献出处</strong>，只能做灵感草图，正式成品必须用 Canva / PowerPoint / Venngage 手工排版核验！</div>

<div class="en-task-card">
  <div class="en-task-head"><span class="en-task-num">T5.2 Task 1 &amp; 2</span><span class="en-task-title">3 分钟信息图说服性演讲：7 种 Hook + 四步全流程高分话术表</span></div>
  <p><strong>强弱演讲对比启示</strong>：避开 Dr. Fisher-Katz 式的「不熟设备 + 密字 PPT + 语速飞快无停顿 + 低头念稿」，学习 TED 讲者 Dr. Catie Cuan 的「反问句 + 联系听众体验 + 贴切例证 + 眼神手势 + 饱满语调与留白停顿」。</p>
  <div class="en-table-wrap">
    <table>
      <thead><tr><th>演讲阶段</th><th>核心动作与技巧</th><th>原书官方高分句型（直接套用）</th></tr></thead>
      <tbody>
        <tr><td><strong>1. 开篇 Hook（前 15 秒）</strong></td><td>用震撼数据 / 反问 / 真实事例 / 视觉冲击 / 个人故事切入 + 用 <code>you/we/us</code> 拉近距离</td><td><em>"Did you know that…? Hi everyone. For our research project, we chose to focus on…"</em><br><em>"Today I’d like to talk to you about the urgent issue of…"</em></td></tr>
        <tr><td><strong>2. 分区讲解与逻辑链</strong></td><td>面向听众（别背对听众盯屏幕），用手势指向对应区块，只讲主干因果与<strong>社会意义（So what?）</strong>，切忌逐字念光所有细节</td><td><em>"This section highlights / illustrates…"</em><br><em>"Here we can clearly see a causal link between…"</em><br><em>"The key issues we uncovered were… This has serious implications for…"</em></td></tr>
        <tr><td><strong>3. 强力总结收束</strong></td><td>一句话回扣核心问题，说明为何 Term 2 值得选这个子问题做方案</td><td><em>"To sum up / To conclude, then, addressing [issue] is vital because…"</em></td></tr>
        <tr><td><strong>4. 致谢与 Q&amp;A 救场</strong></td><td>自然邀请提问；遇难题或没听清时沉着应对，绝不冷场</td><td><em>"Thank you for listening. Does anyone have any questions?"</em><br><em>"That’s a great question, though I’d have to double-check the exact figure."</em><br><em>"Sorry, I’m not sure I’ve understood—are you asking if…?"</em></td></tr>
      </tbody>
    </table>
  </div>
</div>

<h4 class="kp-h">主课 T5.3 · UNSW Harvard 参考文献规范逐项拆解与实操题（零失误必背）</h4>
<div class="en-track-bar">
  <span class="en-badge en-badge-main">主课 Student Book</span>
  <span class="en-badge en-badge-skill">T5.3 Referencing &amp; Citations</span>
  <span class="en-badge en-badge-exam">信息图 &amp; 论文扣分雷区</span>
</div>
<p class="kp-src">来源：Main Student Book Term 1 · Week 5 Tutorial 3 (p.96–100) · Elsevier 期刊页面实操题</p>

<figure class="diagram en-fig"><img src="sources/english-2026/w5-harvard-example-wang.png" alt="Harvard Citation Example Wang and Biro 2021" loading="lazy"><figcaption>原书真题 1（T5.3 p.97）：从 Elsevier 期刊网页提取 8 大要素写出 Wang &amp; Biro (2021) 的 Harvard 参考文献。</figcaption></figure>
<figure class="diagram en-fig"><img src="sources/english-2026/w5-harvard-practice-morrish.png" alt="Harvard Citation Practice Morrish and Medina-Lara 2021" loading="lazy"><figcaption>原书真题 2（T5.3 p.98）：独立写出 Morrish &amp; Medina-Lara (2021) 的标准 UNSW Harvard 完整参考文献。</figcaption></figure>

<div class="en-task-card">
  <div class="en-task-head"><span class="en-task-num">T5.3 Task 1 &amp; 2</span><span class="en-task-title">Harvard 参考文献 8 要素解剖 + 标点斜体铁律 + Task 2 标准答案</span></div>
  <p><strong>原书示范条</strong>：<code>Wang, F &amp; Biro, E 2021, 'Determinants of sleep quality in college students: A literature review', <em>Explore</em>, vol. 17, no. 2, accessed 15 May 2023, &lt;https://doi.org/10.1016/j.explore.2020.11.003&gt;.</code></p>
  <details><summary>✅ 点开核对 Task 1 全部问答 + Task 2（Morrish &amp; Medina-Lara 2021）满分引文</summary>
    <ul>
      <li><strong>8 大要素精准定位</strong>：<code>Wang, F &amp; Biro, E</code> = <strong>5. Author names</strong>（姓在前、逗号、名首字母大写、两位作者用 <code>&amp;</code>，<strong>姓后不加句点</strong>）；<code>2021</code> = <strong>3. Year</strong>；<code>'Determinants...review'</code> = <strong>1. Article title</strong>（单引号、仅首词及冒号后首词大写）；<code><em>Explore</em></code> = <strong>2. Journal title</strong>（<strong>斜体</strong>、实词首字母大写）；<code>vol. 17</code> = <strong>7. Volume</strong>；<code>no. 2</code> = <strong>8. Issue</strong>；<code>accessed 15 May 2023</code> = <strong>4. Date read/downloaded</strong>；<code>&lt;https://doi.org/...&gt;</code> = <strong>6. URL or DOI</strong>（尖括号括起）。</li>
      <li><strong>作者名转换规律</strong>：网页写的是 <em>Given name + Family name</em>（Feifei Wang, Éva Bíró）；进入 Harvard 参考文献必须反转成 <strong>Family name, Initial(s)</strong>（<code>Wang, F &amp; Biro, E</code>）。</li>
      <li><strong>Task 2 标准答案（Morrish &amp; Medina-Lara 2021）</strong>：<br>
        <code>Morrish, N &amp; Medina-Lara, A 2021, 'Does unemployment lead to greater levels of loneliness? A systematic review', <em>Social Science &amp; Medicine</em>, vol. 287, article 114339, accessed [DD Month YYYY], &lt;https://doi.org/10.1016/j.socscimed.2021.114339&gt;.</code><br>
        <em>细节提醒：① 复姓 <code>Medina-Lara</code> 必须保留连字符；② 该期只有 Volume 287 和文章号 114339（无 Issue 号），如实标注即可；③ <code>accessed</code> 填你实际阅读当天的「日 月 年」（如 <code>accessed 7 December 2026</code>）。</em></li>
    </ul>
  </details>
</div>

<h4 class="kp-h">主课 W5 Workshop &amp; ALSW W5 · 数据库同义词检索、CRRAAP 实战与自然灾害信息图录音</h4>
<div class="en-track-bar">
  <span class="en-badge en-badge-main">主课 W5 Workshop</span>
  <span class="en-badge en-badge-alsw">ALSW W5 Session 1–2</span>
  <span class="en-badge en-badge-skill">Database &amp; Infographic Audio</span>
</div>
<figure class="diagram en-fig"><img src="sources/english-2026/w5-sciencedirect-search.png" alt="ScienceDirect Database Search Results for African Elephant Ivory Trade" loading="lazy"><figcaption>原书图解（W5 Workshop p.103）：ScienceDirect 检索 <code>African elephant ivory trade</code>，巧用左侧年份、文章类型（Review / Research articles）和 Open access 筛选器。</figcaption></figure>

<div class="en-task-card">
  <div class="en-task-head"><span class="en-task-num">W5 Workshop Task 1 &amp; 2</span><span class="en-task-title">SDG 15 同义词扩展表 + Hale et al. (2021) CRRAAP 完整评估答案</span></div>
  <details><summary>✅ 点开核对 4 组同义词答案 + Hale et al. (2021) 六维 CRRAAP 答案</summary>
    <div class="en-table-wrap">
      <table>
        <thead><tr><th>原关键词（Task 1 Step 2）</th><th>高分学术同义词/替代检索词</th></tr></thead>
        <tbody>
          <tr><td>Illegal elephant hunting</td><td><code>elephant poaching</code> / <code>unlawful killing of elephants</code> / <code>wildlife crime</code></td></tr>
          <tr><td>Ivory demand</td><td><code>ivory market</code> / <code>ivory trafficking</code> / <code>illegal ivory trade</code> / <code>consumer demand for tusks</code></td></tr>
          <tr><td>Illegal hunting</td><td><code>poaching</code> / <code>illicit wildlife harvesting</code> / <code>illegal wildlife trade</code></td></tr>
          <tr><td>Elephant population loss</td><td><code>elephant population decline</code> / <code>biodiversity loss</code> / <code>endangered species depletion</code></td></tr>
        </tbody>
      </table>
    </div>
    <p><strong>Hale et al. (2021) CRRAAP 评估标准答案</strong>：<br>
    • <strong>Currency</strong>：2021 年发表，近五年内，时效性良好。<br>
    • <strong>Relevance</strong>：高——虽聚焦英国查获象牙溯源，但用放射性碳测年与同位素证明象牙来自贸易禁令后的非洲象盗猎，直接支撑「非洲象牙贸易持续存在及其执法监测」分论点。<br>
    • <strong>Reputation</strong>：极高——发表于 Elsevier 旗下国际法医学专业期刊 <em>Forensic Science International: Animals and Environments</em>。<br>
    • <strong>Authority</strong>：极高——7 位来自苏格兰/英国野生动物法医学与保护生物学专业团队的学者合著。<br>
    • <strong>Accuracy</strong>：高——基于实证实验室检测（radiocarbon dating &amp; isotope analysis）而非主观臆测。<br>
    • <strong>Peer review</strong>：是（Open access peer-reviewed research article）。⚠️ <em>彩蛋勘误：注意原书样本引文末尾的 DOI 误贴成了 <code>j.eswa.2024.124260</code>，真实作业中务必亲自点开核对 DOI！</em></p>
  </details>
</div>

<div class="en-model-box">
  <div class="en-model-title">🏆 ALSW Week 5 高分音频示范稿 · Natural Disasters Infographic Summary（约 2 分钟 · 总-分-总结构）</div>
  <p><strong>[Overview]</strong> This infographic provides a clear overview of the rising frequency and economic impact of global natural disasters over the past two decades. Overall, weather-related events—particularly floods, storms, and heatwaves—account for the vast majority of recorded incidents, whereas geophysical disasters such as earthquakes occur less frequently yet can still cause severe casualties.</p>
  <p><strong>[Key Findings &amp; Causal Links]</strong> Looking closely at the data, flood and storm events have surged sharply, largely <strong>due to</strong> rising global temperatures and shifting rainfall patterns. <strong>Consequently</strong>, developing regions with fragile infrastructure suffer disproportionate losses, as inadequate early-warning systems heighten vulnerability.</p>
  <p><strong>[Takeaway &amp; Hedging]</strong> Taken together, these trends <strong>suggest</strong> that strengthening disaster preparedness—such as resilient urban drainage, community evacuation drills, and real-time alert networks—<strong>may</strong> significantly reduce both human and economic tolls in the future.</p>
  <p class="kp-src">录音实操 5 准则（ALSW W5 S2）：手机距口 <strong>15–20 cm</strong> · 语速稍慢吐字清 · 重音语调有起伏 · 找安静角落降噪 · 先录 10 秒试听音量与清晰度。</p>
</div>`,
    tutorialAnswers: `<h3 class="gx-h">Week 5 完整答案速查 · 主课 T5.1–Workshop + ALSW W5</h3>
<p class="sup">含 Harvard 参考文献 8 要素标注、Morrish &amp; Medina-Lara (2021) 标准引文、SDG 15 同义词表与 Hale et al. (2021) CRRAAP 评估。</p>
<p class="c-blue"><strong>1. T5.3 Task 1（Wang &amp; Biro 2021 参考文献 8 要素标准答案）</strong></p>
<p>5. Author names = <code>Wang, F &amp; Biro, E</code> ｜ 3. Year = <code>2021</code> ｜ 1. Article title = <code>'Determinants of sleep quality in college students: A literature review'</code>（单引号）｜ 2. Journal title = <code><em>Explore</em></code>（斜体）｜ 7. Volume = <code>vol. 17</code> ｜ 8. Issue = <code>no. 2</code> ｜ 4. Date accessed = <code>accessed 15 May 2023</code> ｜ 6. DOI = <code>&lt;https://doi.org/10.1016/j.explore.2020.11.003&gt;</code>。</p>
<p class="c-blue"><strong>2. T5.3 Task 2（Morrish &amp; Medina-Lara 2021 标准 Harvard 参考文献）</strong></p>
<p><code>Morrish, N &amp; Medina-Lara, A 2021, 'Does unemployment lead to greater levels of loneliness? A systematic review', <em>Social Science &amp; Medicine</em>, vol. 287, article 114339, accessed [Date], &lt;https://doi.org/10.1016/j.socscimed.2021.114339&gt;.</code></p>
<p class="c-blue"><strong>3. T5.1 Task 3（信息图考核 6 问核心答案）</strong></p>
<ul>
  <li><strong>Term 2 研究转向</strong>：从 Term 1「分析问题（成因与影响）」转向 Term 2「提出循证解决方案（A5 Video Project）」。</li>
  <li><strong>信息图核心用途与呈现节点</strong>：Term 1 W9 交初稿得师评 → W10 课堂展示得互评 → W12 交终稿 → <strong>Term 2 W2 向全新研究小组成员展示</strong>，以说服新组选择你的子问题作为 A5 视频研究对象。</li>
</ul>
<p class="c-blue"><strong>4. W5 Workshop Task 1（同义词表）</strong></p>
<p>Illegal elephant hunting = <code>elephant poaching</code> ｜ Ivory demand = <code>ivory trafficking / illicit ivory market</code> ｜ Illegal hunting = <code>poaching / wildlife crime</code> ｜ Elephant population loss = <code>population decline / endangered species depletion</code>。</p>`,
    bilingualConcepts: [
      {
        term: 'UNSW Harvard Full Bibliographic Citation Format（UNSW Harvard 完整参考文献公式）',
        src: '主课 T5.3 · Referencing & Citations',
        en: 'For a journal article in UNSW Harvard style, follow the exact order and punctuation: Surname, Initial(s) & Surname, Initial(s) Year, \'Article title in sentence case\', <em>Journal Title in Italics</em>, vol. X, no. Y, accessed DD Month YYYY, <https://doi.org/...>.',
        zh: 'UNSW Harvard 期刊文献完整格式铁律：姓, 名首字母 & 姓, 名首字母 年份, \'仅首词大写的单引号篇名\', 斜体刊名, vol. X, no. Y, accessed 日 月 年, <DOI>。常见扣分点：忘斜体、用双引号代替单引号、作者名未反转。'
      },
      {
        term: 'Five Principles of High-Impact Academic Infographics（高分学术信息图五大原则）',
        src: '主课 T5.1 & W5 Workshop Part B',
        en: 'Effective academic infographics tell one focused story, guide the viewer along a clear visual reading path, visualise logical links (cause–effect / comparison) instead of dense text walls, maintain clean whitespace and contrast, and cite peer-reviewed sources accurately.',
        zh: '高分信息图绝不是把 Word 论文贴进彩色框，必须满足 5 条：单一清晰故事线 + 明确视线路径 + 图形化呈现因果/对比逻辑 + 留白与对比度 + 权威文献引文。'
      },
      {
        term: 'Persuasive Infographic Speaking Framework（信息图说服性口语四步法）',
        src: '主课 T5.2 · Presenting Infographics',
        en: 'Open with an audience-centred hook (surprising statistic, rhetorical question, or relatable example), walk logically through visual sections explaining "why it matters", conclude with a memorable takeaway, and handle Q&A calmly while facing the audience with expressive pace and pauses.',
        zh: '展示信息图要像 TED 演讲而不是念说明书：先用反问/震撼数据抓注意力 → 面向听众手势指引分区因果与社会意义 → 一句话收束 → 坦然接招 Q&A。'
      },
      {
        term: 'Database Search Synonyms & Filtering（学术数据库同义词扩展与筛选）',
        src: '主课 W5 Workshop Part A · ScienceDirect',
        en: 'Scholars rarely use identical phrasing, so combining core terms with academic synonyms (e.g., "illegal hunting" → "poaching" / "illicit wildlife trade") and applying database filters (recent years, peer-reviewed research/review articles) dramatically improves literature quality.',
        zh: '查学术文献别只搜一个大白话词：把口语词换成学科同义词（如 illegal hunting → poaching），叠加年份和 Peer-reviewed/Research article 筛选器，效率与文献档次倍增。'
      }
    ],
    examQA: [
      {
        qEn: 'Identify four punctuation or formatting errors in the following attempted Harvard citation and write the corrected version: "N. Morrish and A. Medina-Lara (2021). Does Unemployment Lead To Greater Levels Of Loneliness? Social Science & Medicine, 287."',
        qZh: '找出下面 Harvard 参考文献中的四处格式/标点错误，并写出符合 UNSW 规范的正确版本。',
        tag: 'Harvard 引用必考改错 · T5.3',
        points: [
          { en: 'Errors: (1) Author names are not inverted to "Surname, Initial" and use "and" instead of "&"; (2) Year should not be in parentheses in UNSW Harvard reference lists; (3) Article title must use single quotation marks and sentence case; (4) Journal title must be italicised, volume written as "vol. 287", and accessed date + <DOI> are missing.', zh: '四处典型错：①作者名未反转成「姓, 首字母」且误用 and 代替 &；②UNSW Harvard 参考文献年份不加括号；③篇名缺单引号且首字母过度大写；④刊名未斜体、缺 vol. 前缀，并漏了访问日期与尖括号 DOI。' },
          { en: 'Corrected: Morrish, N & Medina-Lara, A 2021, \'Does unemployment lead to greater levels of loneliness? A systematic review\', Social Science & Medicine (italicised), vol. 287, article 114339, accessed 7 December 2026, <https://doi.org/10.1016/j.socscimed.2021.114339>.', zh: '规范成品：严格按「姓, 首字母 & 姓, 首字母 年份, \'单引号篇名\', 斜体刊名, vol. X, accessed 日 月 年, <DOI>.」书写。' }
        ],
        keywords: ['Surname, Initial', 'single quotation marks', 'sentence case', 'italics', 'accessed date + <DOI>']
      },
      {
        qEn: 'What distinguishes a high-scoring academic infographic from a weak one, and why should students not rely solely on AI image generators to create their final infographic?',
        qZh: '高分学术信息图与低分信息图的本质区别是什么？为什么不能直接用 AI 生图工具生成最终信息图？',
        tag: 'RP 信息图高分策略 · T5.1',
        points: [
          { en: 'A high-scoring infographic communicates one clear central message along an intuitive reading path, visualising cause-effect or comparative relationships with balanced whitespace rather than walls of dense text.', zh: '高分信息图聚焦一个核心故事、视线路径清晰、用图表呈现因果/对比而非文字墙，并留有充足呼吸感留白。' },
          { en: 'AI image generators frequently produce garbled text, fabricated statistics, and lack verifiable peer-reviewed citations, which violate academic accuracy and integrity standards.', zh: 'AI 生图常出现乱码字、虚构数据且无法附上真实可核验的同行评审参考文献，会直接触碰学术准确性与诚信红线。' }
        ],
        keywords: ['visual hierarchy', 'clear journey', 'avoid walls of text', 'verifiable citations']
      },
      {
        qEn: 'List three verbal and three non-verbal strategies that make a 3-minute infographic presentation persuasive and engaging.',
        qZh: '列举能让 3 分钟信息图展示更具说服力和感染力的三项语言策略与三项非语言策略。',
        tag: '信息图口语展示必考 · T5.2',
        points: [
          { en: 'Verbal: open with a strong hook (statistic, rhetorical question, or anecdote), use inclusive pronouns ("we / you / us") connected to audience experience, and signpost causal transitions ("This has implications for…").', zh: '语言策略：强钩子开场 + you/we 包容性人称拉近共鸣 + 清晰因果路标词点出社会意义。' },
          { en: 'Non-verbal: stand facing the audience rather than the screen, maintain regular eye contact without reading from notes, and use purposeful hand gestures alongside expressive intonation and pauses.', zh: '非语言策略：面向听众而非背对屏幕 + 保持眼神交流不念稿 + 手势指引区块并配合停顿与语调起伏。' }
        ],
        keywords: ['hook', 'inclusive language', 'eye contact', 'expressive intonation', 'pauses']
      }
    ]
  },

  6: {
    title: 'Week 6 · 书面 vs 口语解释深度对比、气候成因 20 空听力与山火 22 空衔接词精讲',
    topics: [
      'Cross-Cultural Group Work: Spoken Listening vs Mittelmeier et al. (2018) Written Explanation',
      'Causes of Climate Change Part 1: 20-Gap Listening Notes, Full Transcript & 5 Cause-Effect Patterns',
      'Core Text Wrap-Up: 5 Question Types (Comprehension → Applied) & Interaction Phrase Bank',
      'ALSW: 2019–2020 Australian Bushfire Infographic & 22-Gap Cohesive Devices Cloze'
    ],
    objectives: [
      '透彻理解学术「书面解释」与「口语解释」在结构、动词类型、人称代词、衔接手段与名词化上的四大本质差异，并熟练双向转换',
      '吃透气候变化人为五大成因（发电、交通、毁林、畜牧业、制造业）全部 20 空听力笔记、8 句因果配对与 5 大因果语法句型',
      '掌握 A1 讨论五级问题分类（Comprehension / Interpretive / Analytical / Evaluative / Applied），看懂考官问题背后的思维层级要求',
      '精读 ALSW 2019–2020 澳洲山火真实信息图，拿下 22 空语篇衔接词（Cohesive Devices）完形填空及每空语法功能'
    ],
    prepQuestions: [
      '同样讲跨文化小组合作，Mittelmeier et al. (2018) 的学术论文与学生访谈录音在「人称代词、动词类型和名词短语」上有什么显著差别？',
      '为什么说毁林（Deforestation）对气候变化是「双重损失（double loss）」？畜牧业排放的甲烷（methane）温室效应比 CO₂ 强多少倍？',
      'ALSW 山火长文中，<code>which</code>、<code>due to</code>、<code>In addition to</code>、<code>not only... but also...</code> 各自承担什么衔接功能？'
    ],
    tasks: [
      { text: '精读主课 T6.1–T6.2 跨文化小组合作双文本（听力稿 vs Mittelmeier 2018 论文），完成书面转口语改写与因果流程图口述', type: 'reading' },
      { text: '完成主课 T6.3 气候变化 8 句因果判定 + 口语转书面改写 + 20 空听力笔记（核对完整英文原文逐字稿）', type: 'listening' },
      { text: '完成 W6 Workshop 5 级问题分类标注（5 道例题）并用 5 类 Interaction 短语演练 Core Text 讨论', type: 'speaking' },
      { text: '精研 ALSW W6 2019–2020 澳洲山火信息图真图，先独立完成 22 空衔接词完形填空再逐空核对答案，并升级 W5 音频', type: 'practice' }
    ],
    glossary: [
      { term: 'Spoken vs Formal Written Register', zh: '口语体与正式学术书面体差异', def: '口语多用 I/we、缩略形式、填充词（um/you know）和动作/感受动词；书面学术语篇偏重客观无人称、转述/逻辑动词、高密度名词短语与精准学术词汇。' },
      { term: 'Cohesive Devices (5 Types)', zh: '五大语篇衔接手段', def: '连词（and/but/which）、句间连接副词（Consequently/Furthermore）、指代词（This/These）、词汇链（同义复现）与因果表达。' },
      { term: 'Carbon Sink & Double Loss', zh: '碳汇与毁林双重损失', def: '森林吸收 CO₂ 释放 O₂ 是天然碳汇；砍伐森林既瞬间释放树木储存的碳，又永久丧失未来吸碳能力，形成双重打击。' },
      { term: 'Five Question Types Taxonomy', zh: '学术讨论五级问题分类法', def: 'Comprehension（事实回忆）→ Interpretive（解释意图/结构）→ Analytical（剖析因果关系）→ Evaluative（循证评判优劣）→ Applied（迁移到本国或现实情境）。' },
      { term: 'Cross-Cultural Social Solidarity', zh: '跨文化小组社交凝聚力', def: 'Mittelmeier et al. (2018) 指出小组合作不只是「把人凑一起」，还需前期社交破冰与信任建立来化解跨文化紧张。' },
      { term: 'Integral vs Non-Integral Linkers', zh: '句内与句间逻辑连接词', def: '句内连词（because, as, so, while）连结同一句内的分句；句间连接副词（Therefore, Consequently, However）开启新句并配逗号。' }
    ],
    notesHtml: `<h4>一、Weekly Overview（本周双语概览）</h4>
<p>Week 6 is the crucial bridge from Speaking into Academic Writing. In the Main Course, students compare spoken student interviews with Mittelmeier et al. (2018) on cross-cultural group work (register, verb types, personal pronouns, nominalisation), complete a 20-gap listening and 5-pattern causal grammar workshop on human causes of climate change, and master the 5-level Question Types taxonomy for Core Text discussions. In ALSW, students analyse the 2019–2020 Australian Bushfire infographic and complete a 22-gap cohesive devices cloze before upgrading their Week 5 audio recording. 本周是 Term 1 从「口语」跨向「学术写作」的关键枢纽：主课深度剖析口语与书面学术语体差异、精练气候变化人为成因 20 空听力与五大因果句型并掌握五级提问法；ALSW 围绕澳洲山火信息图攻克 22 空衔接词完形填空。</p>`,
    graphicHtml: `<h4 class="kp-h">本周导览 · 怎么自学这一周（口语→书面转轨 + 气候听力 + 山火衔接词）</h4>
<p>第 6 周是前半学期的<strong>巅峰整合周</strong>：你将在主课里看到同一主题如何从「大白话口语」蜕变成「高分学术书面语」，提前拿到下半学期（W8–W12 气候变化写作大题）的完整素材库，同时在 ALSW 拿下极其经典的 22 空山火衔接词长文。</p>
<div class="callout blue"><strong>推荐自学顺序</strong>：①精学 T6.1–T6.2 跨文化小组合作「口语 vs 论文」对照表与 4 类动词拆解；②做 T6.3 气候变化 8 句因果题 + 20 空听力（文内附完整视频逐字稿与全套答案）；③掌握 W6 Workshop 五级问题分类 5 道例题；④对着 ALSW 澳洲山火真实信息图，挑战 22 空衔接词完形并逐空核对。</div>

<h4 class="kp-h">主课 T6.1 &amp; T6.2 · 跨文化小组合作：口语 vs 学术书面解释（Mittelmeier et al. 2018）</h4>
<div class="en-track-bar">
  <span class="en-badge en-badge-main">主课 Student Book</span>
  <span class="en-badge en-badge-skill">T6.1–T6.2 Spoken vs Written</span>
  <span class="en-badge en-badge-exam">写作/口语转换核心</span>
</div>
<p class="kp-src">来源：Main Student Book Term 1 · Week 6 Tutorial 1–2 (p.106–119) · Mittelmeier, Rienties, Tempelaar &amp; Whitelock (2018)</p>

<figure class="diagram en-fig"><img src="sources/english-2026/w6-groupwork-cause-effect.png" alt="Group Work Cause and Effect Flowchart" loading="lazy"><figcaption>原书图解（T6.1 p.111）：跨文化小组因果链流程图——we tend to stick together → divide within the group → less collaborative &amp; unused strengths → group performance might suffer。</figcaption></figure>

<div class="en-task-card">
  <div class="en-task-head"><span class="en-task-num">T6.2 Task 2 &amp; 3</span><span class="en-task-title">Mittelmeier et al. (2018) 全文核心提炼 + 书面 vs 口语四大维度深度对比答案</span></div>
  <details><summary>✅ 点开核对阅读三栏笔记 + 动词分类表 + 书面转口语改写示范</summary>
    <p><strong>1. Mittelmeier et al. (2018) 三栏核心笔记</strong>：<br>
    • <strong>Benefits（益处）</strong>：培养毕业就业力（employability skills）；促进国际生学业与社会适应（Wang 2012）；长期跨国小组形成多元化社交网（Rienties et al. 2013, 2014）；同伴关系减少冲突、提升学习（Curşeu et al. 2011）。<br>
    • <strong>Challenges（挑战）</strong>：跨文化合作常引发紧张与挑战（Fozdar &amp; Volet 2012）；学生本能偏好同文化背景队友（Singaram et al. 2011）；国际生与本地生友谊有限，初期「紧张沉默（tense and quiet）」（Takahashi &amp; Saito 2013）。<br>
    • <strong>Recommendations（建议）</strong>：不能只是把人硬凑在一起（Van den Bossche et al. 2006），须建立信任与社交纽带；教师应留足破冰社交时间培养团队凝聚力（Davies 2009）；发挥学业领头人的「社交搭桥者（bridge-builders）」作用（Rienties et al. 2015）。</p>
    <div class="en-table-wrap">
      <table>
        <thead><tr><th>对比维度（T6.2 Task 3）</th><th>学术书面文本（Mittelmeier P3）</th><th>学生口语访谈（Listening 2 P2）</th></tr></thead>
        <tbody>
          <tr><td><strong>1. 段落结构与衔接</strong></td><td>首句即高度凝练的主题句；密集使用 <code>However / Similarly / For example / thus</code> 等正式逻辑连接词。</td><td>较松散、反复补充解释（<code>What I mean is / you know / I mean</code>）；多用口语连词 <code>but / so / because / since</code>。</td></tr>
          <tr><td><strong>2. 动词类型分布</strong></td><td>大量<strong>转述与论证动词</strong>（<code>has been found, found, highlighted, demonstrated</code>）与<strong>逻辑动词</strong>（<code>impact, play, reduced, leading to</code>）；几乎无情感动词。</td><td>大量<strong>感受/认知动词</strong>（<code>know, frustrates, complain, suffer</code>）与<strong>具体动作动词</strong>（<code>read, work, stick together, get through</code>）。</td></tr>
          <tr><td><strong>3. 人称与客观度</strong></td><td>极少出现 <code>I / we / you</code>，用抽象主语（<code>research, studies, social relationships</code>）保持学术客观中立。</td><td>高频使用 <code>I / we / they / us</code>，带有强烈个人情绪与体验视角。</td></tr>
          <tr><td><strong>4. 名词短语 &amp; 书面转口语改写</strong></td><td>原文高度名词化主语：<em>"<strong>Building diverse, supportive social relationships</strong> has been found to positively impact <strong>the overall student transition experience</strong>."</em></td><td><strong>拆成口语动作句示范</strong>：<em>"When students build diverse and supportive friendships, they usually adjust to university life much more easily."</em>（把抽象名词短语还原本质动作 + 具体人物主语 <code>students</code>！）</td></tr>
        </tbody>
      </table>
    </div>
  </details>
</div>

<h4 class="kp-h">主课 T6.3 · 听力《Causes of Climate Change Part 1》20 空全解 + 5 大因果语法公式</h4>
<div class="en-track-bar">
  <span class="en-badge en-badge-main">主课 Student Book</span>
  <span class="en-badge en-badge-skill">T6.3 Listening &amp; Academic Writing</span>
  <span class="en-badge en-badge-exam">衔接 W8–W10 写作大题</span>
</div>
<p class="kp-src">来源：Main Student Book Term 1 · Week 6 Tutorial 3 (p.120–128) · 含完整听力逐字稿与 5 大因果句型表</p>

<figure class="diagram en-fig"><img src="sources/english-2026/w6-climate-outline.png" alt="Climate Change Human vs Natural Causes Outline" loading="lazy"><figcaption>原书图解（T6.3 p.123）：气候变化双分支结构——Human causes (= enhanced greenhouse effect → Recent impact) vs Natural causes。</figcaption></figure>

<div class="en-task-card">
  <div class="en-task-head"><span class="en-task-num">T6.3 Task 1 &amp; 2</span><span class="en-task-title">8 句因果动词精准辨析（caused by vs result in）+ 口语转书面语特征拆解</span></div>
  <p><strong>Task 1 原题</strong>：用 <code>is/are caused by</code>（果←因）或 <code>result(s) in</code>（因→果）填入 8 句（务必注意主谓单复数！）。</p>
  <details><summary>✅ 点开核对 Task 1 全部 8 句标准答案 + Task 2 语体改造解析</summary>
    <ol>
      <li>CO2 emissions <strong>result in</strong> global warming.（复数 emissions → result in）</li>
      <li>Water pollution <strong>is caused by</strong> poor rubbish disposal.（不可数 pollution → is caused by）</li>
      <li>Air pollution <strong>results in</strong> breathing problems.（不可数 → results in）</li>
      <li>Drought <strong>is caused by</strong> dry weather.（干旱由干燥天气引起）</li>
      <li>Recycling <strong>results in</strong> reduced waste.（回收导致垃圾减少）</li>
      <li>Air pollution <strong>is caused by</strong> the use of fossil fuels.</li>
      <li>Rising sea levels <strong>are caused by</strong> melting ice.（复数 levels → are caused by）</li>
      <li>Heavy rain <strong>results in</strong> flooding.（暴雨引发洪涝）</li>
    </ol>
    <p><strong>Task 2 口语体 vs 改写书面体核心改造点</strong>：<br>
    • <strong>口语原文毛病</strong>：填充词（<code>um / uh / you know</code>）、口语随性短语（<code>kind of / nowadays / in the shops</code>）、缩略形式（<code>you'll</code>）、模糊重复表达（<code>almost everything / most things / smallest kind of items</code>）。<br>
    • <strong>改写书面体亮点</strong>：精准学术词（<code>fundamental component / electricity generation / primarily rely on</code>）、零缩略词、非限制性定语从句（<code>which primarily rely on fossil fuels such as coal, oil, and gas</code>）、完全客观语气（去掉 <code>we / you</code>）。</p>
  </details>
</div>

<div class="en-task-card">
  <div class="en-task-head"><span class="en-task-num">T6.3 Task 3 &amp; 5</span><span class="en-task-title">《气候变化五大人类成因》20 空听力笔记精准答案（逐字核对原稿）+ 因果句型多版本改写</span></div>
  <p>视频依次拆解 5 大人为排放源：<strong>Power stations（发电站）</strong> · <strong>Transportation（交通）</strong> · <strong>Deforestation（毁林）</strong> · <strong>Livestock farming（畜牧业）</strong> · <strong>Manufacturing Industry（制造业）</strong>。</p>
  <details><summary>✅ 点开核对 20 空完整标准答案 + Task 5 三组气候因果多句型示范</summary>
    <div class="en-table-wrap">
      <table>
        <thead><tr><th>板块</th><th>精准逐空答案（核对自原书 Video Transcript p.127–128）</th></tr></thead>
        <tbody>
          <tr><td><strong>Power stations (1–5)</strong></td><td>1. <strong>electricity</strong> ｜ 2. <strong>power</strong> ｜ 3. <strong>coal</strong> ｜ 4. <strong>gas</strong> ｜ 5. <strong>carbon dioxide (CO2)</strong></td></tr>
          <tr><td><strong>Transportation (6–9)</strong></td><td>6. <strong>petrol</strong> ｜ 7. <strong>Boats</strong>（海运货船）｜ 8. <strong>fuel</strong> ｜ 9. <strong>cargo</strong>（货物）</td></tr>
          <tr><td><strong>Deforestation (10–13)</strong></td><td>10. <strong>Malaysia</strong>（+ Amazon）｜ 11. <strong>release</strong> ｜ 12. <strong>carbon</strong> (sinks) ｜ 13. <strong>oxygen (O2)</strong></td></tr>
          <tr><td><strong>Livestock farming (14–18)</strong></td><td>14. <strong>livestock farming</strong> ｜ 15. <strong>cattle</strong> ｜ 16. <strong>beef</strong> ｜ 17. <strong>methane</strong>（比 CO₂ 强 25 倍！）｜ 18. <strong>20</strong> (%)</td></tr>
          <tr><td><strong>Manufacturing (19–20)</strong></td><td>19. <strong>clothing</strong>（服装业碳足迹极大）｜ 20. <strong>production</strong></td></tr>
        </tbody>
      </table>
    </div>
    <p><strong>Task 5 三组气候因果多句型示范（套用原书 5 大因果结构）</strong>：<br>
    • <strong>组 1</strong>：<em>Transportation and electricity generation <strong>contribute to</strong> a large amount of greenhouse gas emissions.</em> / <em><strong>Due to</strong> transportation and electricity generation, substantial emissions occur.</em><br>
    • <strong>组 2</strong>：<em>Deforestation <strong>results in</strong> the release of stored carbon into the atmosphere.</em> / <em>The release of carbon stored in trees <strong>is caused by</strong> deforestation.</em><br>
    • <strong>组 3</strong>：<em>The burning of fossil fuels <strong>leads to</strong> emissions of carbon dioxide and other toxic gases.</em> / <em>Societies rely heavily on fossil fuels; <strong>consequently</strong>, large volumes of CO₂ and nitrous oxides are emitted.</em></p>
  </details>
</div>

<h4 class="kp-h">主课 W6 Workshop · 五级问题分类法（Comprehension → Applied）与互动短语</h4>
<div class="en-track-bar">
  <span class="en-badge en-badge-main">主课 W6 Workshop</span>
  <span class="en-badge en-badge-skill">Core Text Task 9</span>
  <span class="en-badge en-badge-exam">A1 口语审题神器</span>
</div>
<div class="en-task-card">
  <div class="en-task-head"><span class="en-task-num">W6 Workshop Task 2</span><span class="en-task-title">原书 5 道示例问题层级精准标注答案</span></div>
  <details><summary>✅ 点开核对 5 级问题标注答案与考场应答心法</summary>
    <ol>
      <li><em>What does the term material footprint mean according to the authors?</em> → <strong>Comprehension（理解/定义级）</strong>：回原文精准找定义并用自己话转述。</li>
      <li><em>Which solutions in the article seem most realistic, and why?</em> → <strong>Evaluative（评估判断级）</strong>：结合证据比较可行性并给出明确判断理由。</li>
      <li><em>Why do the authors summarise the challenges only at the end of the article?</em> → <strong>Interpretive（阐释结构意图级）</strong>：分析作者写作布局与修辞目的。</li>
      <li><em>How do the case studies illustrate global inequality in sustainable consumption and production (SCP)?</em> → <strong>Analytical（分析关联级）</strong>：拆解案例如何支撑「全球不平等」因果/对比逻辑。</li>
      <li><em>How could a similar SCP policy work in your own country or region?</em> → <strong>Applied（迁移应用级）</strong>：把文本原则落地到中国/澳洲等真实本土情境中。</li>
    </ol>
  </details>
</div>

<h4 class="kp-h">ALSW 语言研讨课 W6 Session 1–2 · 澳洲山火真实信息图与 22 空衔接词完形全解</h4>
<div class="en-track-bar">
  <span class="en-badge en-badge-alsw">ALSW 研讨课</span>
  <span class="en-badge en-badge-skill">Session 1 &amp; 2 · Cohesion</span>
  <span class="en-badge en-badge-exam">22 空核心真题</span>
</div>
<p class="kp-src">来源：ALSW Term 1 Weeks 1–6 Student Guide · Week 6 Session 1 (Task 2–3b) &amp; Session 2 (Task 1–3)</p>

<figure class="diagram en-fig"><img src="sources/english-2026/w6-bushfire-infographic.png" alt="Australia Bushfire Crisis 2019-2020 Infographic" loading="lazy"><figcaption>原书真图（ALSW W6 S1 p.20）：2019–2020 澳大利亚山火危机信息图（CNA）——烧毁 1,120 万公顷（约朝鲜或新西兰北岛面积）、10 万人撤离、2,000+ 房屋受损、10 亿+ 动物罹难、悉尼郊区创 48.9°C 纪录。</figcaption></figure>

<div class="en-task-card">
  <div class="en-task-head"><span class="en-task-num">ALSW W6 Task 3b</span><span class="en-task-title">2019–2020 澳洲山火信息图总结：22 空衔接词（Cohesive Devices）完形填空</span></div>
  <p>先不看答案，尝试根据前后逻辑（指代 / 因果 / 递进 / 举例 / 并列）填出全部 22 处空白：</p>
  <div class="en-bi-box">
    <div class="en-bi-head"><span>原书 Task 3b 完整完形段落（已按序编号 1–22）</span><span>覆盖 5 大类衔接手段</span></div>
    <div class="bi-en"><span class="en-blank">(1)</span> infographic provides an overview of the bushfire crisis in Australia starting in September 2019 and continuing into early 2020. <span class="en-blank">(2)</span> fires burned 11.2 million hectares of land, <span class="en-blank">(3)</span> is an area comparable to the size of New Zealand’s North Island or North Korea. Over 100,000 people were forced to evacuate their homes <span class="en-blank">(4)</span> the fires, <span class="en-blank">(5)</span> more than 2,000 homes damaged and at least 28 fatalities, <span class="en-blank">(6)</span> three volunteer firefighters.<br><br>
    <span class="en-blank">(7)</span> the widespread destruction, the bushfires had a catastrophic impact on wildlife, <span class="en-blank">(8)</span> over 1 billion animals across the country, <span class="en-blank">(9)</span> about 30,000 koalas on Kangaroo Island. 2019 <span class="en-blank">(10)</span> recorded the hottest temperatures in Australia’s history, <span class="en-blank">(11)</span> the annual average temperature being 1.52°C above the long-term average, and daytime temperatures of 30.69°C being 2.09°C above average. <span class="en-blank">(12)</span>, <span class="en-blank">(13)</span> extreme heat is a key factor <span class="en-blank">(14)</span> the scale of the fires, <span class="en-blank">(15)</span> one suburb in Sydney reaching the state’s highest ever maximum temperature of 48.9°C.<br><br>
    <span class="en-blank">(16)</span>, the fires caused widespread damage to forests and communities. <span class="en-blank">(17)</span>, in one area 72,420 hectares was burnt. <span class="en-blank">(18)</span> is more than 155 times the size of Singapore. The fires also prompted an enormous response from emergency services, <span class="en-blank">(19)</span> in New South Wales, <span class="en-blank">(20)</span> over 3,300 firefighters were deployed in a single day.<br><br>
    <span class="en-blank">(21a)</span> infographic highlights <span class="en-blank">(21b)</span> the immense scale of the disaster, <span class="en-blank">(21c)</span> the significant environmental and human toll, <span class="en-blank">(21d)</span> the efforts made to contain the fires, <span class="en-blank">(22)</span> serves as a reminder of the urgent need for action on climate change and disaster preparedness.</div>
    <div class="bi-zh"><strong>完整中文参考译文</strong>：这张信息图概述了始于 2019 年 9 月并持续至 2020 年初的澳大利亚山火危机。这些大火烧毁了 1,120 万公顷土地，面积相当于新西兰北岛或朝鲜。由于山火，逾 10 万人被迫撤离家园，2,000 多栋房屋受损，至少 28 人遇难（其中包括三名志愿消防员）。<br>除了广泛的破坏之外，山火还对野生动物造成灾难性打击，波及全国逾 10 亿只动物，包括袋鼠岛上约 3 万只考拉。2019 年也创下澳洲有史以来最高气温纪录，年均温较长期均值高 1.52°C，日间均温 30.69°C 偏高 2.09°C。因此，这种极端高温是推动山火规模扩大的关键因素，悉尼一处郊区甚至录得该州历史最高温 48.9°C。<br>此外，山火对森林和社区造成大面积损毁。例如，某一区域被烧毁 72,420 公顷，超过新加坡面积的 155 倍。大火还引发紧急救援部门的大规模响应，特别是在新南威尔士州，单日部署消防员超过 3,300 人。<br>总而言之，这张信息图不仅凸显了这场灾难的庞大规模，还揭示了沉重的环境与生命代价以及各方扑救努力，同时也警示人们亟须在气候变化与防灾准备上采取行动。</div>
  </div>
  <details><summary>✅ 点开核对全部 22 空标准参考答案与每空衔接功能拆解</summary>
    <div class="en-table-wrap">
      <table>
        <thead><tr><th>题号</th><th>标准答案（及可接受同义填法）</th><th>衔接手段类别与功能解析</th></tr></thead>
        <tbody>
          <tr><td><strong>(1)–(3)</strong></td><td>(1) <strong>This</strong> ｜ (2) <strong>These / The</strong> ｜ (3) <strong>which</strong></td><td><strong>指代衔接（Reference）</strong>：<code>This/These</code> 回指信息图与山火；<code>which</code> 引导非限制性定语从句解释面积类比。</td></tr>
          <tr><td><strong>(4)–(6)</strong></td><td>(4) <strong>due to / because of</strong> ｜ (5) <strong>with</strong> ｜ (6) <strong>including</strong></td><td><strong>因果 + 伴随 + 举例</strong>：<code>due to + 名词</code>表原因；<code>with + 名词 + 过去分词</code>作伴随状语；<code>including</code> 引出具体伤亡构成。</td></tr>
          <tr><td><strong>(7)–(9)</strong></td><td>(7) <strong>In addition to / Besides</strong> ｜ (8) <strong>affecting / killing</strong> ｜ (9) <strong>including</strong></td><td><strong>递进衔接（Addition）</strong>：<code>In addition to + 名词短语</code>从人类损失自然过渡到野生动物浩劫。</td></tr>
          <tr><td><strong>(10)–(11)</strong></td><td>(10) <strong>also</strong> ｜ (11) <strong>with</strong></td><td><strong>递进 + 数据伴随</strong>：<code>also</code> 衔接新背景事实；<code>with...being...</code> 引出具体气温偏高数据。</td></tr>
          <tr><td><strong>(12)–(15)</strong></td><td>(12) <strong>Therefore / Consequently / As a result</strong> ｜ (13) <strong>this</strong> ｜ (14) <strong>contributing to / behind / driving</strong> ｜ (15) <strong>with</strong></td><td><strong>因果链（Cause–Effect）</strong>：句首连接副词引出推论 + <code>this</code> 回指上句高温 + <code>contributing to</code> 连接山火规模。</td></tr>
          <tr><td><strong>(16)–(18)</strong></td><td>(16) <strong>Furthermore / Moreover</strong> ｜ (17) <strong>For example / For instance</strong> ｜ (18) <strong>This</strong></td><td><strong>递进 + 举例 + 回指</strong>：用 <code>This</code> 干净回指 72,420 公顷，避免重复累赘。</td></tr>
          <tr><td><strong>(19)–(20)</strong></td><td>(19) <strong>particularly / especially</strong> ｜ (20) <strong>where</strong></td><td><strong>聚焦强调 + 地点定语从句</strong>：<code>particularly</code> 聚焦 NSW，<code>where</code> 承接地点补充单日 3,300 名消防员数据。</td></tr>
          <tr><td><strong>(21)–(22)</strong></td><td>(21a) <strong>Overall, this / In summary, this</strong> ｜ (21b) <strong>not only</strong> ｜ (21c) <strong>but also</strong> ｜ (21d) <strong>as well as / and</strong> ｜ (22) <strong>and</strong></td><td><strong>总结收束 + 关联并列</strong>：<code>Overall, this... not only... but also... as well as... and...</code> 一气呵成完成信息图满分结尾！</td></tr>
        </tbody>
      </table>
    </div>
  </details>
</div>`,
    tutorialAnswers: `<h3 class="gx-h">Week 6 完整答案速查 · 主课 T6.1–Workshop + ALSW W6</h3>
<p class="sup">包含 T6.3 8 句因果配对 + 20 空气候听力逐空答案、W6 Workshop 5 级问题标注、ALSW W6 澳洲山火 22 空衔接词全解。</p>
<p class="c-blue"><strong>1. T6.3 Task 1（8 句因果动词标准答案）</strong></p>
<p>1. result in ｜ 2. is caused by ｜ 3. results in ｜ 4. is caused by ｜ 5. results in ｜ 6. is caused by ｜ 7. are caused by ｜ 8. results in。</p>
<p class="c-blue"><strong>2. T6.3 Task 3（《气候变化成因》20 空听力标准答案）</strong></p>
<p>1. electricity ｜ 2. power ｜ 3. coal ｜ 4. gas ｜ 5. carbon dioxide (CO2) ｜ 6. petrol ｜ 7. Boats ｜ 8. fuel ｜ 9. cargo ｜ 10. Malaysia ｜ 11. release ｜ 12. carbon ｜ 13. oxygen ｜ 14. livestock farming ｜ 15. cattle ｜ 16. beef ｜ 17. methane ｜ 18. 20 ｜ 19. clothing ｜ 20. production。</p>
<p class="c-blue"><strong>3. W6 Workshop Task 2（5 级问题类型标准答案）</strong></p>
<p>1. Comprehension ｜ 2. Evaluative ｜ 3. Interpretive ｜ 4. Analytical ｜ 5. Applied。</p>
<p class="c-blue"><strong>4. ALSW W6 Task 3b（澳洲山火 22 空衔接词速查）</strong></p>
<p>(1) This ｜ (2) These ｜ (3) which ｜ (4) due to / because of ｜ (5) with ｜ (6) including ｜ (7) In addition to ｜ (8) affecting / killing ｜ (9) including ｜ (10) also ｜ (11) with ｜ (12) Therefore / Consequently ｜ (13) this ｜ (14) contributing to / behind ｜ (15) with ｜ (16) Furthermore / Moreover ｜ (17) For example ｜ (18) This ｜ (19) particularly / especially ｜ (20) where ｜ (21) Overall, this … not only … but also … as well as ｜ (22) and。</p>`,
    bilingualConcepts: [
      {
        term: 'Spoken vs Formal Academic Written Explanations（口语体与书面学术体四大核心差异）',
        src: '主课 T6.2 & T6.3 · Mittelmeier (2018) 对比',
        en: 'Formal academic writing replaces personal pronouns (I/we), fillers (um/you know), contractions, and feeling verbs with impersonal nominalised subjects, reporting/logical verbs (demonstrate, lead to), precise terminology, and explicit cohesive devices (However, Consequently).',
        zh: '从口语升维到学术书面语必做四件事：①去人称（删 I/we/you）与去填充词/缩略词；②把动作/情感动词换成转述与逻辑动词；③把长从句压缩成名词短语；④用 However / Consequently / This 等精准衔接词串起逻辑。'
      },
      {
        term: 'Five Categories of Cohesive Devices（五大语篇衔接手段体系）',
        src: 'ALSW W6 · Bushfire Cloze & Audio Upgrade',
        en: 'High-cohesion English texts weave five tools together: conjunctions (which, where, while), sentence connectors (Furthermore, Consequently), reference words (this extreme heat, these fires), lexical chains (bushfires → destruction → catastrophic impact), and cause-and-effect language.',
        zh: '想要口语和作文读起来丝滑不割裂，必须组合使用五大衔接工具：连词/定语从句 + 句间连接副词 + 指代回指词（this/these）+ 词汇同义链 + 因果表达。'
      },
      {
        term: 'Five-Level Academic Question Taxonomy（学术讨论五级问题审题法）',
        src: '主课 W6 Workshop · Task 2',
        en: 'Knowing whether a prompt is Comprehension (define/recall), Interpretive (author’s structure/purpose), Analytical (cause–effect links), Evaluative (judge feasibility/value with evidence), or Applied (transfer to a new country/context) ensures your speaking answer hits the exact cognitive depth required.',
        zh: '听清考官问题的思维层级才能精准踩分：理解题重准确转述、阐释题析写作意图、分析题讲因果机制、评估题重循证权衡、应用题要结合中国/澳洲真实情境落地。'
      },
      {
        term: 'Five Anthropogenic Drivers of Climate Change（气候变化五大人类驱动因素）',
        src: '主课 T6.3 · Listening Transcript & Cause-Effect',
        en: 'Human-driven climate change stems primarily from five sectors: fossil-fuel power generation (oil, coal, gas), transport (petrol/diesel cars, container ships, planes), deforestation (double loss of carbon sinks), livestock farming (methane 25× stronger than CO₂; ~20% of GHG emissions), and manufacturing (energy-intensive goods like clothing).',
        zh: '五大人类排放源（衔接 W8–W10 写作必背语料）：化石燃料发电、海陆空交通、毁林（释放存碳+丧失碳汇双重打击）、畜牧业（甲烷温室效应为 CO₂ 的 25 倍，占排放约 20%）及制造业（如高耗能服装业）。'
      }
    ],
    examQA: [
      {
        qEn: 'Using Mittelmeier et al. (2018), explain three key linguistic differences between a spoken explanation and a formal academic written explanation, and convert one nominalised written sentence into natural speech.',
        qZh: '结合 Mittelmeier 等人（2018），说明口语解释与正式学术书面解释的三项语言差异，并示范如何把一句名词化书面语转化为自然口语。',
        tag: '语体转换核心必考 · T6.2',
        points: [
          { en: 'First, written explanations avoid personal pronouns (I/we) and fillers (you know/um), using impersonal subjects like "research" or nominalised phrases instead.', zh: '第一，书面语规避 I/we 等人称与填充词，改用 research 或名词化短语作客观主语。' },
          { en: 'Second, academic writing relies heavily on reporting and logical verbs (demonstrated, highlighted, leading to), whereas speech favours feeling and action verbs (frustrates, stick together).', zh: '第二，书面语高频使用转述与逻辑动词，口语则偏重感受和具体动作动词。' },
          { en: 'Conversion example: Written "Building diverse social relationships positively impacts student transition" → Spoken "When students make friends from different backgrounds, they usually adjust to university much more smoothly."', zh: '口语转化示范：把抽象名词化主语拆回「人物主语 + 动作从句」，这正是 A1 口语避免背书面语拿高分的秘诀。' }
        ],
        keywords: ['impersonal register', 'nominalised subjects', 'reporting verbs', 'unpack into spoken clauses']
      },
      {
        qEn: 'According to the Week 6 listening on Climate Change, why is deforestation described as a "double loss," and how is livestock farming linked to it?',
        qZh: '根据第 6 周气候变化听力，为什么毁林被称为「双重损失（double loss）」？畜牧业与毁林之间有何因果关联？',
        tag: '气候主题写作/听力语料 · T6.3',
        points: [
          { en: 'Forests act as natural carbon sinks that absorb CO₂ and release oxygen; when trees are cut down, they both release stored carbon into the atmosphere AND permanently remove nature’s capacity to absorb future CO₂—creating a double loss.', zh: '森林是吸收 CO₂ 释放 O₂ 的天然碳汇；毁林既把树木里封存的碳瞬间排入大气，又剥夺了未来持续吸碳的能力，形成双重打击。' },
          { en: 'Livestock farming drives deforestation as forests (e.g., in Malaysia and the Amazon) are cleared for cattle grazing to produce beef; in addition, cattle digestion emits methane—25 times more potent than CO₂—making livestock responsible for around 20% of greenhouse gas emissions.', zh: '畜牧业为开辟肉牛牧场而大面积毁林（如马来西亚与亚马逊），且牛群消化排放温室效应强于 CO₂ 25 倍的甲烷，贡献了约 20% 的温室气体排放。' }
        ],
        keywords: ['carbon sink', 'double loss', 'cattle grazing', 'methane 25x CO2', '20% of emissions']
      },
      {
        qEn: 'How do cohesive devices improve an infographic summary? Give three concrete examples from the 2019–2020 Australian bushfire text.',
        qZh: '语篇衔接手段如何提升信息图总结的质量？请结合 2019–2020 澳洲山火文本举出三类具体例证。',
        tag: '语篇衔接必考 · ALSW W6',
        points: [
          { en: 'Reference words ("This infographic", "These fires", "which is comparable to…") link facts cleanly without repeating long noun phrases.', zh: '指代衔接（This/These/which）避免机械重复冗长名词，让数据流更紧凑。' },
          { en: 'Additive and causal connectors ("In addition to", "Therefore", "contributing to", "Furthermore") show listeners how extreme heat drove fire scale and ecological losses rather than sounding like a disconnected list.', zh: '递进与因果衔接词向听众指明「极端高温→火势失控→生态与人类灾难」的内在逻辑，告别流水账。' },
          { en: 'Correlative summary structures ("Overall, this infographic highlights not only…, but also…, as well as…") deliver an authoritative concluding synthesis.', zh: '结尾用 Overall + not only... but also... as well as... 打包全图三大维度，极具学术收束力。' }
        ],
        keywords: ['reference words', 'additive connectors', 'causal chain', 'not only... but also']
      }
    ]
  },

  7: {
    title: 'Week 7 · 期中复盘周：前半学期六大核心能力总复习与 10 题综合诊断',
    topics: [
      'Mid-Term Synthesis Map: W1–W6 Main Course & ALSW Core Skills',
      'A1 Integrated Speaking (Part A & Part B) + Infographic Milestone Check',
      'Language Clinic: Cause–Effect, Hedging, Cohesion & Harvard Citations',
      '10-Question Mid-Term Comprehensive Self-Diagnostic & Worked Answers'
    ],
    objectives: [
      '系统打通 W1–W6 全部六大核心技能，把零散的课堂练习串联成可考场调用的完整作战框架',
      '核查研究项目进度（确保 W6 已定子问题、已收集 ≥5 篇 CRRAAP 合格文献，为 W9 信息图初稿做好准备）',
      '通过 10 道期中综合诊断题彻底清零前半学期高频语法、引用、阅读推断与口语转述盲区'
    ],
    prepQuestions: [
      '回看 W1–W6，你在「口语不照念原文（Transformation）」「CRRAAP + Harvard 引用」「因果 + Hedging + 衔接词」中哪一项最容易丢分？',
      '如果明天就要考 A1 Integrated Speaking（Part A + Part B），你的 1 分钟转述公式和 Level 10 互动句是否已经能脱口而出？',
      '下周（Week 8）将正式进入 A2 Integrated Short Answer Writing（综合简答写作），前半学期的气候变化听力与书面语体知识如何直接衔接？'
    ],
    tasks: [
      { text: '独立闭卷完成本周「10 题期中综合诊断测试」，做完再展开核对解析，将错题收入错题本', type: 'exam' },
      { text: '复核本组 Infographic Research Project：确认 Focus Area 含地点/人群/因果，并完成 5 篇文献的 Harvard 格式核验', type: 'practice' },
      { text: '用 Moodle Assessment Coach 与 Discussion Coach 各做 1 次 10 分钟仿真模考并记录自我反思', type: 'speaking' },
      { text: '确认 Moodle 前 3 次 A8 Quizzes 已全部完成，提前预习 W8《Causes of Climate Change》阅读词汇', type: 'homework' }
    ],
    glossary: [
      { term: 'Mid-Term Skill Consolidation', zh: '期中六大技能闭环整合', def: '将 W1–W6 的主动阅读、A1 口语转述/互动、CRRAAP 文献评估、Harvard 引用、因果/Hedging/衔接与信息图设计融为一体。' },
      { term: 'A2 ISAT Readiness', zh: 'A2 综合简答写作衔接准备', def: 'Term 1 后半程（W8–W13）核心考核 A2 ISAT（90 分钟读 3 篇材料写 2 段 300–350 词解释段），直接建立在 W6 书面体与因果语法之上。' },
      { term: 'Patchwriting Trap', zh: '拼贴式假改写陷阱', def: '只替换原句里 2–3 个近义词却保留原句骨架，既在 A1 口语 Transformation 丢分，也在 W8–W12 写作中触发查重警告。' },
      { term: 'Error-Type Tagging', zh: '错因标签化复盘法', def: '将练习失误精准归类为「审题/定位/语法槽位/绝对化语气/引文标点/时间管理」，对症下药而非盲目刷题。' },
      { term: 'RP Milestone Readiness', zh: '研究项目阶段达标检查', def: 'W7 结束前必须锁定：明确子课题 + 5 篇同行评审/权威来源 + 因果视觉草图框架，避免 W9 交初稿前临时抱佛脚。' }
    ],
    notesHtml: `<h4>一、Weekly Overview（本周双语概览）</h4>
<p>Week 7 is the mid-term consolidation and feedback checkpoint bridging Term 1’s first half (Integrated Speaking, Research & Infographic Foundations, W1–W6) and second half (Integrated Short Answer Writing & A2 ISAT mastery, W8–W13). Use this page to audit all 6 foundational skills, check your Research Project & A8 Quiz milestones, and complete the 10-question mid-term diagnostic quiz before Week 8 begins. 第 7 周是 Term 1 承上启下的期中复盘周：系统整合 W1–W6 口语、研究、信息图与学术语言六大模块，检查研究项目与 A8 测验里程碑，并通过 10 题综合诊断彻底扫清盲区，丝滑衔接第 8 周的 A2 综合写作训练。</p>`,
    graphicHtml: `<h4 class="kp-h">本周导览 · 期中黄金复盘路线图（W1–W6 六大技能一表通关）</h4>
<p>没有新课件的期中周，正是拉爆同届平均分的关键窗口！下面这张总览表把前 6 周主课 + ALSW 所有必考知识点压成一张作战图，先查漏再做 10 题期中诊断。</p>
<div class="en-table-wrap">
  <table>
    <thead><tr><th>核心能力模块</th><th>对应周次</th><th>必背黄金公式 / 评判铁律</th><th>最高频丢分雷区</th></tr></thead>
    <tbody>
      <tr><td><strong>1. 主动阅读 &amp; A1 Part A</strong></td><td>W1–W2, W6</td><td>Predict → Skim → Scan → Evidence → Voice；回答 1 分钟：定主旨 → 拆书面词为口语 → <code>In other words / So overall</code></td><td>低头照念原文（Transformation 掉 Developing）；讲到一半突然断尾</td></tr>
      <tr><td><strong>2. A1 Part B 小组互动</strong></td><td>W1, W3, W6</td><td>冲 Level 10：点名复述队友（<code>As X noted...</code>）+ 串联比较两人观点 + 回扣原文证据 + 提分析/评估级追问</td><td>各说各话不接话；抢麦超时或全程沉默</td></tr>
      <tr><td><strong>3. 学术诚信 &amp; CRRAAP</strong></td><td>W3–W5</td><td>AI 仅辅助理解/构思/校对且必披露；严禁 AI 代写或未披露改写；文献过 CRRAAP 六关</td><td>误把 Wikipedia / 商业小报写进正式参考文献；隐瞒 AI 改写</td></tr>
      <tr><td><strong>4. Harvard 参考文献</strong></td><td>W5</td><td><code>Surname, Initial &amp; Surname, Initial Year, 'Sentence case title', <em>Italic Journal</em>, vol. X, no. Y, accessed DD Month YYYY, &lt;DOI&gt;.</code></td><td>年份误加括号、刊名忘斜体、用双引号、漏访问日期或尖括号</td></tr>
      <tr><td><strong>5. 因果 + Hedging + 衔接</strong></td><td>W2, W4, W6</td><td><code>because+句</code> / <code>due to+名</code> / <code>; therefore,</code>；Hedging 2 类叠加（量词 + 情态/频率）；5 大衔接手段</td><td><code>Because...so...</code> 连用；逗号粘连；滥用 <code>all / always / prove</code></td></tr>
      <tr><td><strong>6. 信息图 &amp; 说服展示</strong></td><td>W5–W6</td><td>1 核心故事 + 清晰动线 + 图表化关系 + 留白 + 引文；口语：Hook → 分区因果与意义 → 总结 → Q&amp;A</td><td>文字墙；背对听众读屏；直接用 AI 生图导致文字乱码与假数据</td></tr>
    </tbody>
  </table>
</div>

<h4 class="kp-h">期中综合诊断 · 10 题全真自测（覆盖 W1–W6 主课与 ALSW 全部核心考点）</h4>
<div class="en-track-bar">
  <span class="en-badge en-badge-exam">期中诊断测试</span>
  <span class="en-badge en-badge-skill">10 题全覆盖</span>
  <span class="en-badge en-badge-skill">建议用时 15 分钟</span>
</div>

<div class="en-task-card">
  <div class="en-task-head"><span class="en-task-num">Mid-Term Quiz Q1–Q10</span><span class="en-task-title">请先独立作答，再展开核对逐题标准答案与错因定位</span></div>
  <ol>
    <li><strong>[AI 学术诚信]</strong> A student cites the original author properly, but uses ChatGPT to paraphrase two paragraphs and does not disclose AI use. Does this uphold UNSW academic integrity?</li>
    <li><strong>[因果语法改错]</strong> Fix TWO grammar errors: <em>"Due to fossil fuels are burned rapidly, therefore global temperatures rise."</em></li>
    <li><strong>[Hedging 改写]</strong> Rewrite with at least 2 hedging categories: <em>"Social media always destroys students' academic performance."</em></li>
    <li><strong>[CRRAAP 筛选]</strong> Between (a) Wikipedia, (b) The Conversation, and (c) an AIHW government report, which is strongest as a formal academic reference and why?</li>
    <li><strong>[A1 Part B 互动]</strong> Which interaction level (6 / 8 / 10) is shown by: <em>"Connecting Maya's point on cost with Leo's concern about equity, perhaps a phased subsidy is the most realistic policy."</em>?</li>
    <li><strong>[Harvard 标点]</strong> In UNSW Harvard style, should the <strong>article title</strong> or the <strong>journal title</strong> be italicised? Which one uses single quotation marks?</li>
    <li><strong>[问题层级]</strong> Label this question (Comprehension / Analytical / Evaluative / Applied): <em>"How could Singapore's public transit subsidy model be adapted to Sydney?"</em></li>
    <li><strong>[Liao AI 偏见]</strong> Briefly distinguish <em>Garbage In/Garbage Out</em> from the <em>Deep Learning Black Box</em>.</li>
    <li><strong>[语体转换]</strong> Convert this spoken sentence into formal academic English: <em>"You know, when we chop down loads of trees, it really messes up the climate."</em></li>
    <li><strong>[衔接完形]</strong> Choose the best connector: <em>"Deforestation releases stored carbon; <span class="en-blank">____</span>, it removes forests' capacity to absorb future CO₂."</em> (However / Furthermore / Because)</li>
  </ol>
  <details><summary>✅ 点开核对全部 10 题标准答案与精准解析</summary>
    <ol>
      <li><strong>No（严重违规）</strong>：即便标注原作者，让 AI 代替本人完成语言改写（paraphrasing）且未声明，在 UNSW 属学术不端（见 T3.1 Scenario 4）。</li>
      <li><strong>双错修复</strong>：错误① <code>Due to</code> 后不能接句子；错误② 因果连词与 <code>therefore</code> 重复且逗号粘连。<br>正确改写：<em>"<strong>Due to</strong> the rapid burning of fossil fuels, global temperatures are rising."</em> 或 <em>"Fossil fuels are burned rapidly; <strong>therefore</strong>, global temperatures rise."</em></li>
      <li><strong>Hedging 示范</strong>：<em>"Excessive social media use <strong>may often</strong> negatively affect <strong>some</strong> students' academic performance."</em>（限定条件 + 情态动词 + 频率副词 + 量词）。</li>
      <li><strong>(c) AIHW 政府报告</strong>：由权威官方研究机构发布、数据客观准确；Wikipedia 与 The Conversation 仅适合做前期背景阅读或顺着其引文找原始期刊论文。</li>
      <li><strong>Level 10</strong>：明确串联并整合评估了两位队友（Maya 与 Leo）的观点，推动全组走向有意义的结论。</li>
      <li><strong>Journal title（刊名）用斜体</strong>；<strong>Article title（篇名）用单引号</strong>且采用句首大写（sentence case）。</li>
      <li><strong>Applied（迁移应用级）</strong>：要求将文本策略迁移适配到新的城市/国家情境（Sydney）。</li>
      <li><em>Garbage In/Out</em> 指<strong>训练数据</strong>本身残缺或有偏见（如 Google Photos 案）；<em>Black Box</em> 指深度神经网络<strong>内部推理机制不透明</strong>、连程序员也无法向当事人解释预测依据（如 Kay 假释案）。</li>
      <li><strong>学术书面体改写</strong>：<em>"Large-scale deforestation significantly exacerbates climate change."</em>（去填充词 you know、去人称 we、去口语短语 chop down/loads of/messes up，用名词化主语 + 精准动词）。</li>
      <li><strong>Furthermore</strong>（前有分号、后有逗号，表递进补充毁林的第二重危害；<code>However</code> 逻辑转折不对，<code>Because</code> 为连词且因果方向不符）。</li>
    </ol>
  </details>
</div>

<h4 class="kp-h">下半学期（W8–W13）预告 · 从「说与查」跃迁到「A2 综合学术写作」</h4>
<div class="callout"><strong>第 8 周起主课无缝切换到《Integrated Writing Student Book》</strong>：<br>
• <strong>考核主角</strong>：<strong>A2 Integrated Short Answer Assessment（Term 1 考试周）</strong>——90 分钟（45 分钟读 3 篇文献并列矩阵 + 45 分钟写 2 段共 300–350 词学术解释段），按 6 大维度打分（Content 20% + Synthesis 20% + Transformation 20% + Organisation 20% + Grammar 10% + Vocabulary 10%）。<br>
• <strong>三大核心主题</strong>：W8–W10 <em>Causes &amp; Effects of Climate Change</em> → W11–W13 <em>Social Determinants of Health &amp; Mental Health</em>；同期 ALSW 攻克 <em>AI Reporting Verbs / Nominalisation / Parts of Speech &amp; Synthesis</em>！</div>`,
    tutorialAnswers: `<h3 class="gx-h">Week 7 期中综合诊断 10 题答案速查</h3>
<p class="sup">用于 W7 期中自测核对，错 2 题以上请回看对应周次精讲卡片。</p>
<ol>
  <li><strong>No</strong>（未披露 AI 改写违反 UNSW 学术诚信 · 回看 W3 T3.1）。</li>
  <li><em>Due to the rapid burning of fossil fuels, global temperatures rise.</em> 或 <em>Fossil fuels are burned rapidly; therefore, global temperatures rise.</em>（回看 W2/W6）。</li>
  <li><em>Excessive social media use <strong>may frequently</strong> undermine <strong>some</strong> students' academic performance.</em>（回看 W4 ALSW）。</li>
  <li><strong>(c) AIHW report</strong>（官方权威统计机构；Wikipedia/The Conversation 仅作背景阅读 · 回看 W4 T4.1）。</li>
  <li><strong>Level 10</strong>（串联并评估两位成员观点推动结论 · 回看 W3 T3.1）。</li>
  <li><strong>刊名斜体，篇名单引号</strong>（回看 W5 T5.3）。</li>
  <li><strong>Applied</strong>（迁移至新现实情境 · 回看 W6 Workshop）。</li>
  <li>Garbage In/Out = 训练数据缺陷；Black Box = 深层网络不可解释（回看 W4 T4.2）。</li>
  <li><em>Large-scale deforestation significantly exacerbates climate change.</em>（回看 W6 T6.2/6.3）。</li>
  <li><strong>Furthermore</strong>（分号+副词表递进 · 回看 W6 ALSW）。</li>
</ol>`,
    bilingualConcepts: [
      {
        term: 'Mid-Term Integration: From Speaking & Research to A2 Writing（期中承上启下总纲）',
        src: 'W7 期中复盘 · Term 1 双半场衔接',
        en: 'Term 1 Weeks 1–6 establish active reading, A1 speaking transformation/interaction, CRRAAP source evaluation, Harvard referencing, and core academic grammar (cause-effect, hedging, cohesion)—every one of which directly powers the Term 1 Weeks 8–13 A2 Integrated Short Answer Writing assessment.',
        zh: '前 6 周（口语、阅读、文献评估、Harvard 引用、因果/Hedging/衔接）与后 6 周（A2 综合简答写作）是完全贯通的：前 6 周练准的因果链、Hedging 和改写力，正是后 6 周写 2 段 350 词高分文献综合段的直接弹药。'
      },
      {
        term: 'Mid-Term Red-Flag Checklist（前半学期五大高频扣分红灯清单）',
        src: 'W7 期中自检',
        en: 'Avoid the five most common Term 1 penalties: (1) reading verbatim from texts during speaking, (2) undisclosed AI paraphrasing, (3) citing Wikipedia/news blogs as scholarly sources, (4) comma splices or double conjunctions ("Because..., so..."), and (5) unhedged absolute claims ("always / proves / all").',
        zh: '期中前务必清零五大常见扣分坑：①口语照念原文；②未披露用 AI 改写；③把维基/小报当学术引用；④Because...so 连用或逗号粘连；⑤无证据的绝对化断言（always/proves/all）。'
      },
      {
        term: 'Research Project W7 Checkpoint（信息图研究项目期中验收标准）',
        src: 'W7 Milestone Audit · RP1→RP2',
        en: 'By the end of Week 7, every group should lock in a narrow, cause-effect Focus Area tied to the class SDG, at least 5 CRRAAP-verified peer-reviewed or authoritative sources formatted in UNSW Harvard style, and a clean visual wireframe ready for Week 9 teacher feedback.',
        zh: 'W7 结束前各组须完成三项硬交付：锁定含地点/人群/因果的聚焦子课题 + 凑齐 ≥5 篇过 CRRAAP 的规范 Harvard 文献 + 画出视觉信息流草图，确保 W9 初稿拿到高价值师评。'
      }
    ],
    examQA: [
      {
        qEn: 'You have 48 hours before an A1 Integrated Speaking mock (Part A + Part B). Outline a high-efficiency revision routine covering text processing, transformation, and interaction.',
        qZh: '距离 A1 综合口语模考（Part A + Part B）还有 48 小时，请设计一套覆盖文本处理、转述与小组互动的高效冲刺方案。',
        tag: '期中备考策略 · W7',
        points: [
          { en: 'Step 1 (Keyword notes): condense each paragraph of the Core Text into 1-sentence main ideas + keyword bullets (no full copied sentences) so you cannot read verbatim.', zh: '第一步（关键词笔记）：把核心文本每段压缩为 1 句主旨 + 关键词短语，从物理上杜绝考场照念原文。' },
          { en: 'Step 2 (Timed 1-min drills): practise answering Comprehension + Follow-up questions with Assessment Coach GPT, unpacking dense nouns into clear spoken clauses and closing with "So overall…".', zh: '第二步（1 分钟限时演练）：用 Assessment Coach 刷理解+追问题，刻意练习把抽象书面名词拆成通俗口语句并用 So overall 收尾。' },
          { en: 'Step 3 (Level 10 interaction bank): memorise 6–8 linking and evaluation frames ("Building on what X said…", "Connecting both views…") and rehearse a timed 8-minute Fishbowl round.', zh: '第三步（冲 10 分互动句库）：背熟 6–8 条复述、串联与温和反驳句型，计时演练一轮 8 分钟鱼缸小组讨论。' }
        ],
        keywords: ['keyword notes', 'avoid verbatim reading', '1-minute pacing', 'Level 10 interaction frames']
      },
      {
        qEn: 'Compare how cause-and-effect language, hedging, and cohesive devices work together to turn a weak student paragraph into a Distinction-level academic explanation.',
        qZh: '请说明因果表达、模糊限制语（Hedging）与衔接手段如何协同作用，把一段普通学生习作升级为高分学术解释段。',
        tag: '期中语言整合题 · W7',
        points: [
          { en: 'Cause-and-effect structures (lead to, result from, due to, consequently) build the logical backbone showing HOW one factor drives an outcome rather than listing disconnected facts.', zh: '因果结构搭建论证骨架，清楚展示变量如何传导而非罗列孤立事实。' },
          { en: 'Hedging (may, tend to, often, a majority of) calibrates claim strength to match academic evidence, preventing overgeneralisation penalties.', zh: 'Hedging 按证据强度精准校准语气分寸，防止过度概括被反例击穿。' },
          { en: 'Cohesive devices (reference words this/these, lexical chains, additive/contrastive connectors) glue sentences smoothly so the reader follows the reasoning effortlessly.', zh: '衔接手段通过指代回指、同义词链与过渡词让段落丝滑连贯，大幅提升 Organisation 得分。' }
        ],
        keywords: ['logical backbone', 'calibrate claim strength', 'cohesive glue', 'Organisation criterion']
      },
      {
        qEn: 'Spot and correct all errors in this short draft: "Because AI is very popular nowadays, so every university student always cheat with ChatGPT (Wikipedia, 2024)."',
        qZh: '请找出并修正这段习作中的全部语言与学术规范错误（共 5 处）。',
        tag: '期中综合改错实战 · W7',
        points: [
          { en: 'Errors found: (1) double conjunction "Because..., so..."; (2) informal word "nowadays"; (3) unhedged absolutes "every / always"; (4) subject-verb disagreement "every student cheat → cheats"; (5) non-academic source "Wikipedia".', zh: '全部 5 处错：①Because...so 连用；②口语词 nowadays；③绝对化词 every / always；④主谓不一致 every student cheat；⑤违规引用维基百科。' },
          { en: 'Academic rewrite: "As generative AI tools become increasingly prevalent, some university students may misuse platforms such as ChatGPT in ways that breach academic integrity (Ariyo Okaiyeto et al. 2023)."', zh: '学术高分改写：替换为 As 从句 + 精准词 prevalent + 双重 Hedging（some / may）+ 规范同行评审学术引用。' }
        ],
        keywords: ['double conjunction', 'formal register', 'hedging', 'subject-verb agreement', 'credible citation']
      }
    ]
  }
};
