/* 会计第一周。页号始终是讲义 PDF 页，题目 ID 和打卡键沿用原课程。 */
(function () {
  'use strict';
  const route = '#/c/accounting/term1/1';
  const slot = 'accounting:term1:1';
  const esc = v => String(v ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const pad = n => String(n).padStart(2,'0');
  const modes = ['prep','class','review'];
  const cycle = [
    ['Transactions','交易','书店把一本售价 20 澳元的书卖给顾客，当场收款。'],
    ['Source documents','原始凭证','收据留下销售日期、金额和收款事实，是记账依据。'],
    ['Journals','日记账','按日期登记这次销售。只看收入这一面，现金增加 20，销售收入增加 20。'],
    ['Ledgers','分类账','把记录分别归到现金、销售收入等账户，就能看到每个账户的累计变化。'],
    ['Trial balance','试算平衡表','列出各账户余额，核对借贷合计。相等也可能有整笔漏记。'],
    ['Reports','财务报表','本期销售收入进入利润表，未花掉的现金体现在期末资产里。算利润时还需要扣除销货成本等费用。']
  ];
  const cycleEnglish = [
    'A customer pays $20 for a book at the counter.',
    'The receipt shows when the sale happened and how much the shop received.',
    'Record the sale by date. Cash and sales revenue each increase by $20.',
    'Post the amounts to the cash and sales accounts to update their balances.',
    'Compare total debits and credits. An omitted sale can still leave them equal.',
    'Sales appear in the income statement. Cash on hand appears in the balance sheet.'
  ];
  const extras = {
    u1p04:[['Identify','识别'],['Measure','计量'],['Record','记录'],['Communicate','传递']],
    u1p05:[['Service business','提供服务 · 收服务费'],['Merchandising business','买卖商品 · 有存货']],
    u1p09:[['Bookkeeping','整理凭证，逐日登记'],['Accounting','分析、解释并报告结果']],
    u1p12:[['Clarity','清晰'],['Accuracy','准确'],['Consistency','一致'],['Timeliness','及时'],['Compliance','合规']],
    u1p15:[['Invoice','赊销 · 发票'],['Credit note','退货 · 贷项通知单'],['Receipt','收款 · 收据']],
    u1p16:[['Journal','按时间记录'],['Ledger','按账户归集'],['Trial balance','核对借贷合计']],
    u1p17:[['Income statement','期间 · 利润表'],['Balance sheet','时点 · 资产负债表'],['Cash flow statement','期间 · 现金流量表']],
    u2p08:[['Capital +','投入 · 权益增加'],['Drawings −','提款 · 权益减少']],
    u2p13:[['Cash  − $1,000','现金减少'],['Furniture  + $1,000','家具增加'],['Total change  $0','资产总额不变']]
  };
  const conventionPages = [5,6,7,9,10,13,14,16,17];
  const shell = `
    <div class="shell" id="desk">
      <aside id="side" aria-label="本周课件目录"><div class="sinner">
        <div class="shead">
          <div class="scheme"><div class="eyebrow">Accounting　/　W1</div><button class="tiny push" id="close">关闭</button></div>
          <h2 id="unitTitle"></h2>
          <div class="group" id="units"><button data-unit="1">Unit 1</button><button data-unit="2">Unit 2</button></div>
        </div>
        <form class="find" id="finder">
          <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 6 6"/></svg>
          <input type="search" id="q" autocomplete="off" aria-label="查本周页码或中英关键词" placeholder="页码或中英关键词">
        </form>
        <div class="toc-label"><span>讲义顺序</span><span id="num"></span></div><div id="toc"></div>
        <button class="weekLink" data-action="resources">本周任务与资料 <span>↗</span></button>
      </div></aside>
      <div id="main">
        <div class="bar">
          <button id="open" class="tiny">目录与搜索</button>
          <div class="group" id="modes"><button data-mode="prep">预习</button><button data-mode="class">跟课</button><button data-mode="review">复习</button></div>
          <div class="tools"><button id="language"></button><button id="pin"></button><button id="list"></button></div>
        </div>
        <nav id="links" aria-label="本周学习资料"></nav>
        <article id="reading">
          <header class="pagehead"><span class="eyebrow" id="eyepage"></span><span class="rule"></span><small id="type"></small><button class="source push" id="source"></button></header>
          <div id="body"></div><div id="foot" class="pagefoot"></div>
          <div id="related"></div>
        </article>
      </div>
    </div>
    <dialog id="doc" aria-labelledby="dialogTitle"><header><b id="dialogTitle"></b><button class="quiet" id="dismiss">关闭</button></header><div id="sheet"></div></dialog>`;
  function mount(host, model, io) {
    const {pages,week,exercises} = model;
    const byId = new Map(exercises.map(item => [item.id,item]));
    const draft = JSON.parse(JSON.stringify(model.draft || {}));
    for (const key of ['readChecks','readNotes','items']) draft[key] ||= {};
    host.innerHTML = '<div id="week-one">'+shell+'</div>';
    const root = host.querySelector('#week-one');
    const $ = id => root.querySelector('#'+id);
    if(io.weeks?.length){
      const picker=document.createElement('select');
      picker.setAttribute('aria-label','选择周次');picker.className='acc-week';
      io.weeks.forEach(row=>picker.add(new Option(row.href===route?row.name.split('　')[0]:row.name,row.href)));
      picker.value=route;
      picker.onchange=()=>{location.hash=picker.value;};
      $('unitTitle').before(picker);
    }
    const params = new URLSearchParams((io.resume || location.hash || '').split('?')[1]);
    const at = (u,p) => pages.find(x=>x.unit===+u && x.page===+p);
    const query = (params.get('q')||'').toLowerCase().trim();
    const matched = query && (pages.find(p=>[p.zh,p.en].join(' ').toLowerCase().includes(query)) ||
      pages.find(p=>[p.definition,p.cn,p.tip].join(' ').toLowerCase().includes(query)));
    const first = at(params.get('unit'),params.get('page')) || matched || pages.find(x=>x.id===io.last) || pages[0];
    let current = first, mode = modes.includes(params.get('lesson')) ? params.get('lesson') : params.has('unit')||query?'class':'prep';
    let selected = current.exercises.includes(params.get('item')) ? params.get('item') : '';
    if (selected) mode = 'review';
    let both = params.get('lang')!=='en', filtered = [], example = -1, method='earned', readingPage;
    // Revised prompts keep earlier work accessible without treating it as a new answer.
    const quizKey=(p,part)=>p.id+(p.previousQuestion?'-v2':'')+'-'+part;
    const questionId = () => selected || quizKey(current,mode==='prep'?'pre':'recall');
    const marked = p => draft.readChecks[p.id]==='watch';
    const revisit = it => ['unsure','stuck'].includes(it?.status);
    const getItem = id => draft.items[id] || {};
    const touched = p => [quizKey(p,'pre'),quizKey(p,'recall'),...p.exercises].some(id=>revisit(getItem(id)));
    const itemName = id => id.startsWith('ex-') ? '例 '+(1+Number(id.slice(3))) :
      id.startsWith('pq-') ? '思考 '+(1+Number(id.slice(3))) : '大题 '+(1+Number(id.slice(3)));
    const taskKey = k => slot+':'+k;
    function write(name,key,value) {
      draft[name][key]=value;
      io.save({[name]:{[key]:value}},draft);
    }
    function editAnswer(changes) {
      const id = questionId();
      write('items',id,{...getItem(id),...changes});
    }
    function remember() {
      const link = route+'?unit='+current.unit+'&page='+current.page+'&lesson='+mode+
        (selected?'&item='+selected:'')+(both?'':'&lang=en');
      root.dataset.pageKey = route+'?unit='+current.unit+'&page='+current.page+'&lesson='+mode+(selected?'&item='+selected:'');
      io.visit(link,'会计 W1 · U'+current.unit+' P'+current.page+' '+current.zh,current.id);
    }
    function sidebar() {
      $('toc').style.maxHeight='';
      const raw=$('q').value.trim().toLowerCase();
      const number=raw.match(/^(?:(?:u(?:nit)?\s*)?([12])\s*[-/: ]\s*)?(?:第|p\.?|page)?\s*0*(\d+)\s*页?$/);
      const normalized = raw.replace(/[\s-]/g,'');
      filtered=pages.filter(p=>{
        if (!raw) return p.unit===current.unit;
        if (number) return p.unit===+(number[1]||current.unit) && p.page===+number[2];
        const terms = [p.zh,p.en,p.cn,p.definition,p.tip,p.question,p.questionEn,(extras[p.id]||[]).flat().join(' ')].join(' ');
        return terms.toLowerCase().replace(/[\s-]/g,'').includes(normalized);
      });
      if (raw && !number) {
        const rank=p=>[p.zh,p.en].some(t=>t.toLowerCase()===raw) ? 0 :
          [p.zh,p.en].some(t=>t.toLowerCase().replace(/[\s-]/g,'').includes(normalized)) ? 1 : 2;
        filtered.sort((a,b)=>rank(a)-rank(b));
      }
      $('num').textContent=raw?filtered.length+' 项':(current.unit===1?'17':'18')+' 页';
      $('unitTitle').textContent=current.unit===1?'会计学导论':'会计惯例';
      root.querySelectorAll('[data-unit]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.unit===current.unit));
      $('toc').innerHTML=filtered.map(p=>`<button data-page="${p.id}" ${p===current?'class="active" aria-current="page"':''}><span>${raw?'U'+p.unit+' · ':''}${pad(p.page)}</span>${p.zh}${marked(p)?'<em>疑问</em>':touched(p)?'<em>再练</em>':''}</button>`).join('') || '<div>没有找到。可试试 p13 或 U2 p5。</div>';
      if (!raw) {
        const c=$('toc').querySelector('.active');
        if(c){
          const rail=$('toc'),top=c.getBoundingClientRect().top-rail.getBoundingClientRect().top+rail.scrollTop;
          rail.scrollTop=Math.max(0,top-(rail.clientHeight-c.offsetHeight)/2);
        }
      } else $('toc').scrollTop=0;
    }
    function diagram(p) {
      if (p.id==='u1p13') return '<ol class="diagram">'+cycle.map(([en,cn],i)=>
        `<li><button data-step="${i}" aria-pressed="${i===example}"><i>${pad(i+1)}</i><b lang="en">${en}</b><small class="zh">${cn}</small></button></li>`).join('')+'</ol>';
      if (p.id==='u2p04') return '<div class="concepts nine">'+conventionPages.map(n=>{
        const target=at(2,n);
        return `<button data-page="${target.id}"><i>${pad(n)}</i> <b>${target.en}</b><small class="zh">${target.zh}</small></button>`;
      }).join('')+'</div>';
      if (p.id==='u2p11'||p.id==='u2p12') return `<div class="equation"><div>Assets ${p.page===12?'+ Expenses ':''}<strong>=</strong> Liabilities + Owner’s Equity ${p.page===12?'+ Revenue':''}</div><small class="zh">资产 ${p.page===12?'+ 费用 ':''}= 负债 + 所有者权益 ${p.page===12?'+ 收入':''}</small></div>`;
      if (p.id==='u2p15') return `<div class="timeline"><div class="group"><button data-method="earned" aria-pressed="${method==='earned'}">Accrual <span class="zh">· 权责</span></button><button data-method="paid" aria-pressed="${method==='paid'}">Cash <span class="zh">· 现金</span></button></div>
        <div class="dates"><div class="${method==='earned'?'chosen':''}"><b>30 April</b> · Sale <span class="zh">赊销</span><small>${method==='earned'?'Revenue recognised <span class="zh">· 确认收入</span>':'No receipt yet <span class="zh">· 尚未收款</span>'}</small></div>
        <div class="${method==='paid'?'chosen':''}"><b>31 May</b> · Payment <span class="zh">收款</span><small>${method==='paid'?'Revenue recognised <span class="zh">· 确认收入</span>':'Receivable settled <span class="zh">· 结清应收</span>'}</small></div></div></div>`;
      const extra=extras[p.id];
      return !extra?'':'<div class="concepts">'+extra.map(([a,b])=>`<div><b>${a}</b><small class="zh">${b}</small></div>`).join('')+'</div>';
    }
    function quiz(p) {
      const x=getItem(questionId()), task=byId.get(selected), checked=x.revealed;
      const old=p.previousQuestion&&!task?getItem(p.id+(mode==='prep'?'-pre':'-recall')):null;
      const history=old&&(old.answer||old.status||old.revealed)?`<details class="older-quiz"><summary>这道题已更新 · 查看原题与旧记录</summary>
        <p>${esc(p.previousQuestion.question)}</p><p>${esc(old.answer||'未填写')}</p>
        ${window.LioraAnswers.plain(p.previousQuestion.answerEn,p.previousQuestion.answer)}</details>`:'';
      const body=task?task.promptHtml:`${history}<h2><span lang="en">${esc(p.questionEn||p.question)}</span>${p.questionEn?'<span class="zh" lang="zh-CN">'+esc(p.question)+'</span>':''}</h2>`;
      const solution=task?task.answerHtml:window.LioraAnswers.plain(p.answerEn,p.answer);
      return `<section class="recall">
        <div class="prompt">${body}</div><label for="ans" class="sr">我的回答</label>
        <textarea id="ans" rows="3" maxlength="3500" placeholder="先写下自己的答案，再核对。"></textarea>
        ${checked?`<div class="answer"><b>参考要点</b><div>${solution}</div></div>
          <div class="scheme"><button class="quiet" id="again">${revisit(x)?'已加入再练 ✓':'稍后再练'}</button>
          <button class="primary" id="clear">${x.status==='solved'?'已掌握 ✓':'我能答出'}</button>
          <button id="hideAnswer">收起答案</button></div>`:'<button id="reveal" class="primary">核对要点</button>'}
      </section>`;
    }
    function paint() {
      const p = current, i=pages.indexOf(p), next=pages[i+1];
      remember();
      sidebar();
      const quizActive=mode!=='class';
      $('main').classList.toggle('enOnly',!both);
      root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
      $('language').textContent=both?'中英对照 ⇄':'English ⇄';
      $('language').setAttribute('aria-label',both?'切换英文讲义':'切换双语讲义');
      $('pin').textContent=marked(p)?'已标疑问 ✓':'标记疑问';
      $('pin').classList.toggle('on',marked(p));
      $('list').textContent='待复习 '+pages.filter(x=>marked(x)||touched(x)).length;
      $('eyepage').textContent='Unit '+pad(p.unit)+'　/　P. '+pad(p.page);
      $('type').textContent=selected?itemName(selected):mode==='class'?'讲义提炼':mode==='prep'?'课前自测':'回忆练习';
      $('source').textContent='看第 '+p.page+' 页原件 ↗';
      const focus=p.focus&&mode!=='review'?`<div class="case-terms">${[0,2,4].map(k=>'<span><b lang="en">'+esc(p.focus[k])+'</b><small class="zh">'+esc(p.focus[k+1])+'</small></span>').join('')}</div>`:'';
      const brief=`<p class="def" lang="en">${p.definition}</p><p class="cn zh" lang="zh-CN">${p.cn}</p>${focus}`;
      const target=pages.find(x=>x.id===p.jump);
      const tip=example>=0?cycle[example][2]:p.tip;
      const englishCase = example>=0 && !both;
      $('body').innerHTML=`<h1 lang="en">${p.en}</h1><p class="sub zh">${p.zh}</p>
        ${mode!=='review'?brief:''}
        ${quizActive?quiz(p):diagram(p)+`<div class="note ${englishCase?'':'zh'}"><b>${englishCase?cycle[example][0]:example>=0?cycle[example][1]+' · 书店案例':p.id==='u2p07'||p.id==='u2p18'?'原件有疑点':'用例子记住'}</b><p>${englishCase?cycleEnglish[example]:tip}</p></div>`}
        ${target&&!selected&&(mode==='class'||getItem(questionId()).revealed)?`<button class="source teach" data-teach="${target.id}">对应知识点 · U${target.unit} P${pad(target.page)}　${esc(target.zh)} →</button>`:''}
        ${marked(p)?'<section class="notearea"><label for="note">留给课堂的疑问</label><textarea id="note" rows="2" maxlength="600" placeholder="写下还没想通的地方"></textarea></section>':''}`;
      if ($('note')) {
        $('note').value=draft.readNotes[p.id]||'';
        $('note').oninput=e=>write('readNotes',p.id,e.target.value);
      }
      if ($('ans')) {
        $('ans').value=getItem(questionId()).answer||'';
        $('ans').oninput=e=>editAnswer({answer:e.target.value,status:'',revealed:getItem(questionId()).revealed===true});
      }
      $('foot').innerHTML=`<button class="quiet" id="prev" ${i===0?'disabled':''}>← 上一页</button>
        <small class="week-position">本周第 ${i+1} / 35 页</small>
        <button class="push primary" id="next">${next?(p.unit!==next.unit?'进入 Unit 2':'下一页　'+next.zh)+' →':'查看本周清单 →'}</button>`;
      $('links').innerHTML=`<div class="week-quick">
        ${io.live?`<a href="${route}?mode=prep">预习工作室</a>`:''}
        <button data-action="concepts">双语重点 ${week.bilingualConcepts.length}</button>
        ${week.tutorialAnswers?'<button data-action="homework">作业与中英答案</button>':''}
        <button data-action="all">全部 ${exercises.length} 题</button>
        <button data-action="resources">任务与资料</button>
        ${io.live?`<a href="${route}?view=classic">精读与视频</a>`:''}
      </div>`;
      $('related').innerHTML=`<div class="supplement">
        ${p.exercises.map(id=>`<button data-item="${id}" class="${id===selected?'on':''}">${itemName(id)} · ${byId.get(id).kind==='example'?'配套练习':'自测'} ↗</button>`).join('')}
        ${mode==='prep'?'<button data-mode="class">进入本页讲义 →</button>':''}</div>`;
      if (model.unavailable) {
        const warning=document.createElement('p');
        warning.className='note';
        warning.textContent='学习记录读取失败。可以继续阅读，重试成功后可作答、标注与打卡。';
        $('body').prepend(warning);
        root.querySelectorAll('#ans,#note,#pin,#reveal,#again,#clear,#hideAnswer').forEach(b=>b.disabled=true);
      }
      io.refresh?.();
    }
    function closeSide() { $('side').classList.remove('show'); $('main').inert=false; }
    function openSide() { $('side').classList.add('show'); $('main').inert=innerWidth<=800;sidebar();$('q').focus(); }
    function go(p,newMode=mode,item='') {
      if (!p) return;
      current=p;mode=newMode;selected=item;example=-1;method='earned';
      $('q').value='';
      $('doc').close();closeSide();paint();
      window.scrollTo({top:0,behavior:'instant'});
      $('reading').setAttribute('tabindex','-1');
      $('reading').focus({preventScroll:true});
    }
    function sheet(title,html) {
      $('dialogTitle').textContent=title;
      $('sheet').innerHTML=html;
      if (model.unavailable) $('sheet').querySelectorAll('input,#weekDone,[data-retry]').forEach(el=>el.disabled=true);
      if (!$('doc').open) $('doc').showModal();
      $('doc').scrollTop=0;
    }
    function source(p) {
      if (!p) return;
      readingPage=p;
      const file=week.onlineSources.find(x=>x.name.startsWith('unit'+p.unit+' lecture'));
      const n=pages.indexOf(p);
      sheet('Unit '+p.unit+' · Lecture Slides / 第 '+p.page+' 页',
        `<img alt="${esc(p.zh)} · 原始讲义第 ${p.page} 页" src="${io.image(p)}">
        <div class="scheme"><button id="docPrev" ${!n?'disabled':''}>← 前一页</button><button id="docGo" class="source">回到此页讲解</button><button id="docNext" ${n===34?'disabled':''}>后一页 →</button></div>
        ${io.live?`<a class="file" target="_blank" rel="noopener" href="${esc(file.path)}#page=${p.page}">打开完整 PDF ↗</a>`:''}`);
      $('sheet').querySelector('img').onerror=e=>e.target.replaceWith('原页暂时无法显示，请重试或打开 PDF。');
    }
    function queue() {
      const rows=pages.map(p=>{
        const links=[quizKey(p,'pre'),quizKey(p,'recall'),...p.exercises].filter(id=>revisit(getItem(id)));
        const label='U'+p.unit+' · '+pad(p.page)+'　'+p.zh;
        return (marked(p)?`<button class="noteItem" data-pin="${p.id}">${label} · 疑问　${esc(draft.readNotes[p.id]||'回到讲义')}</button>`:'')+
          links.map(id=>`<button class="noteItem" data-retry="${id}">${label} · ${byId.has(id)?itemName(id):id.endsWith('pre')?'课前自测':'回忆练习'}　再练 →</button>`).join('');
      }).join('');
      sheet('课堂疑问与再练',rows || '<p>还没有需要复习的页。遇到不懂的地方，点「标记疑问」就能留在这里。</p>');
    }
    function allExercises() {
      sheet('本周练习 · 3 道思考 / 26 道例题 / 4 道大题',exercises.map(task=>{
        const id=task.id,p=pages.find(page=>page.exercises.includes(id));
        return `<button class="noteItem" data-item="${id}"><span>U${p.unit} · ${pad(p.page)}</span><b>${itemName(id)}</b>${esc(task.title.replace(/^例 \d+（[^）]+）\s*/,''))}${getItem(id).status==='solved'?' ✓':''}</button>`;
      }).join(''));
    }
    function resources() {
      const names=['会计要素练习','导论讲义','导论阅读','导论习题课','会计惯例讲义','交易分析练习','惯例阅读','惯例习题课'];
      sheet('会计学 · 第一周',`<div class="resources">
        <h3>本周任务</h3>
        ${week.tasks.map((t,i)=>`<label><input type="checkbox" data-check="t${i}" ${io.done(taskKey('t'+i))?'checked':''}>${esc(t.text)}</label>`).join('')}
        <h3>概念自评</h3>
        ${pages.filter(p=>p.concept!==undefined).map(p=>`<label><input type="checkbox" data-check="bc${p.concept}" ${io.done(taskKey('bc'+p.concept))?'checked':''}>${esc(week.bilingualConcepts[p.concept].term)}</label>`).join('')}
        <h3>课件与练习</h3><div class="scheme"><button class="quiet" data-action="all">全部 33 题</button><button class="quiet" id="listFrom">我的待复习</button>
        ${io.live?`<a href="${route}?mode=prep">预习工作室 ↗</a> <a href="${route}?view=classic">精读与视频 ↗</a> <a href="#/flashcards?course=accounting&week=1">闪卡 ↗</a>`:''}</div>
        ${io.live?week.onlineSources.map((s,i)=>`<a class="file" target="_blank" rel="noopener" href="${esc(s.path)}">Unit ${s.name[4]}　·　${names[i]} ↗</a>`).join(''):'<p>离线预览附两份讲义的所有原页。其他配套文件请从站内课程打开。</p>'}
        <button id="weekDone" class="primary">${io.weekDone()?'✓ 已学完本周 · 取消标记':'标记本周学完'}</button>
      </div>`);
    }
    function question(id,retry=false) {
      const p=pages.find(x=>x.exercises.includes(id)||id.startsWith(x.id+'-'));
      if (!p) return;
      if (retry) write('items',id,{...getItem(id),revealed:false});
      go(p,id.endsWith('-pre')?'prep':'review',byId.has(id)?id:'');
      if (retry) $('ans').select();
    }
    $('q').oninput=sidebar;
    $('finder').onsubmit=e=>{e.preventDefault();if(filtered.length)go(filtered[0],'class');};
    root.onchange=e=>{
      const key=e.target.dataset.check;
      if (key) io.set(taskKey(key),e.target.checked);
    };
    root.onclick=e=>{
      const b=e.target.closest('button');
      if (!b) return;
      const d=b.dataset;
      if (d.page) return go(pages.find(p=>p.id===d.page),mode==='review'&&selected?'class':mode);
      if (d.unit) return go(at(d.unit,1),'class');
      if (d.mode) return go(current,d.mode);
      if (d.item) return question(d.item);
      if (d.retry) return question(d.retry,true);
      if (d.pin) return go(pages.find(p=>p.id===d.pin),'class');
      if (d.step) {example=+d.step;paint();root.querySelector('[data-step="'+example+'"]').focus({preventScroll:true});return;}
      if (d.method) {
        method=d.method;paint();
        root.querySelector('[data-method="'+method+'"]').focus({preventScroll:true});
        return;
      }
      if (d.teach) return go(pages.find(p=>p.id===d.teach),'class');
      if (d.action==='concepts') return sheet('本周双语重点',pages.filter(p=>p.concept!==undefined).map(p=>{
        const c=week.bilingualConcepts[p.concept];
        return `<section class="week-focus"><h3>${esc(c.term)}</h3><p lang="en">${esc(c.en)}</p>
          <p lang="zh-CN">${esc(c.zh||c.cn)}</p><button class="source" data-teach="${p.id}">跟课 · U${p.unit} P${pad(p.page)} →</button></section>`;
      }).join(''));
      if (d.action==='homework') return sheet('课后作业 · Tutorial','<div class="ed-prose">'+window.LioraAnswers.tutorial(week)+'</div>');
      if (d.action==='resources') return resources();
      if (d.action==='all') return allExercises();
      switch(b.id) {
        case 'prev': return go(pages[pages.indexOf(current)-1]);
        case 'next': return current===pages.at(-1)?resources():go(pages[pages.indexOf(current)+1]);
        case 'open': return openSide();
        case 'close': closeSide();$('open').focus();return;
        case 'language': both=!both;paint();return;
        case 'pin':
          write('readChecks',current.id,marked(current)?'':'watch');
          paint();$('note')?.focus();return;
        case 'list': case 'listFrom': return queue();
        case 'source': return source(current);
        case 'dismiss': return $('doc').close();
        case 'docPrev': return source(pages[pages.indexOf(readingPage)-1]);
        case 'docNext': return source(pages[pages.indexOf(readingPage)+1]);
        case 'docGo': return go(readingPage,'class');
        case 'weekDone': io.toggleWeek();b.textContent=io.weekDone()?'✓ 已学完本周 · 取消标记':'标记本周学完';return;
        case 'reveal': editAnswer({revealed:true});paint();$('again').focus();return;
        case 'again': editAnswer({status:'unsure'});paint();return;
        case 'clear': editAnswer({status:'solved'});paint();return;
        case 'hideAnswer': editAnswer({revealed:false});paint();return;
      }
    };
    const controller = new AbortController();
    const opts = {signal:controller.signal};
    window.addEventListener('resize',()=>{if (innerWidth>800) closeSide();},opts);
    document.addEventListener('keydown',e=>{
      if ($('doc').open || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (e.key==='Escape') {closeSide();$('q').value='';sidebar();$('q').blur();return;}
      if (e.target.closest('input,textarea,select,[contenteditable],dialog,.lh-drawer')) return;
      if (e.key==='/') {e.preventDefault();openSide();}
      if (!$('side').classList.contains('show') && (e.key==='ArrowLeft'||e.key==='ArrowRight')) go(pages[pages.indexOf(current)+(e.key==='ArrowLeft'?-1:1)]);
    },opts);
    document.querySelector('#weekMenu')?.addEventListener('click',resources,opts);
    document.querySelector('#weekTools')?.addEventListener('click',()=>document.body.classList.toggle('show-week-tools'),opts);
    paint();
    return () => {controller.abort(); document.body.classList.remove('show-week-tools');};
  }

  // WebKit 限制短时间内连续更新历史。快速翻页时只保留末次地址，学习位置仍即时入队。
  let cleanup, cache, addressTimer;
  const historyTimes = [];
  function rememberAddress(hash) {
    clearTimeout(addressTimer);
    if (location.hash===hash) return;
    const now=Date.now();
    while (historyTimes.length && historyTimes[0] < now-10500) historyTimes.shift();
    if (historyTimes.length>=65) {
      addressTimer=setTimeout(()=>rememberAddress(hash),Math.max(200,historyTimes[0]+10600-now));
      return;
    }
    try {
      history.replaceState(null,'',hash);
      historyTimes.push(now);
    } catch (error) {
      if (error.name!=='SecurityError') throw error;
      addressTimer=setTimeout(()=>rememberAddress(hash),11000);
    }
  }
  async function open(host,course,term,week) {
    const href=location.hash;
    const api=window.LioraStudyApi, store=window.LioraStore, studio=window.LioraPreClassStudio;
    const [pages,st]=await Promise.all([
      course.weekLessons || cache || store.readJSON('/data-chunks/accounting-week1/lessons.json?v=20261213-v35',x=>x?.length===35),api.loadStudy()
    ]);
    if (location.hash!==href) return;
    cache=pages;
    const bundle=studio.extractBundle(course,term,week);
    const items=bundle.items;
    if (pages.length!==35 || pages.some(p=>p.exercises.some(id=>!items.find(q=>q.id===id)))) throw new Error('题目索引不完整');
    const draft=st.prepDrafts?.[slot] || {};
    const last=store.getLastVisit()?.hash || '';
    const resume=last.startsWith(route+'?unit=') ? new URLSearchParams(last.split('?')[1]) : null;
    const active=resume ? pages.find(p=>p.unit===+resume.get('unit') && p.page===+resume.get('page')) : null;
    cleanup=mount(host,{pages,week,exercises:items,draft,unavailable:!!st.unavailable},{
      live:true,
      weeks:term.weeks.map(w=>({name:window.LioraOrder.weekLabel(term,w)+'　'+window.LioraOrder.title(w),href:'#/c/accounting/'+term.id+'/'+w.num})),
      last:active?.id,resume:href===route&&active?last:'',
      image:p=>'/data-chunks/accounting-week1/u'+p.unit+'-'+pad(p.page)+'.jpg?v=20261211-v30',
      save(patch,current) {
        if (patch.items && Object.keys(patch.items).some(id=>items.some(x=>x.id===id))) {
          patch.summary=studio.computeSummary(bundle,current);
        }
        api.savePrep(slot,patch,false);
      },
      visit(hash,title) {
        rememberAddress(hash);
        if (st.unavailable) return;
        store.setLastVisit(hash,title);
      },
      refresh() { window.LioraHighlighter?.refresh(); },
      done:k=>store.isTaskDone(k),
      set:(k,val)=>store.setTaskDone(k,val),
      weekDone:()=>store.isWeekDone('accounting','term1',1),
      toggleWeek:()=>store.toggleWeekDone('accounting','term1',1)
    });
  }
  window.LioraWeekOne = {mount,open,close() {clearTimeout(addressTimer);cleanup?.();cleanup=null;}};
})();
