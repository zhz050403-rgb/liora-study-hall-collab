/* One route and one set of progress keys for the reader, the practice desk and pre-class. */
(() => {
  'use strict';
  const tracks={
    accounting:['Accounting','记账实验','跟课','分录与练习'],
    mathematics:['Mathematics','推导','讲义','解题'],
    economics:['Economics','推演','跟课','分析题'],
    computing:['Computing','预演','操作指南','实操'],
    english:['English','读与写','精读','语言任务'],
    extracurricular:['Case studies','案例','模块','思考题']
  };
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad=n=>String(n).padStart(2,'0');
  const norm=x=>String(x||'').replace(/\s+/g,' ').trim();
  const titleOf=el=>norm(Array.from(el.childNodes).filter(n=>!n.classList?.contains('bi-add')).map(n=>n.textContent).join(' '))||norm(el.textContent);
  const simplify=t=>norm(t).replace(/^💻\s*Week\s*\d+\s*[—–-]\s*/i,'').replace(/^本周导览.*/,'本周导览');
  const termName=id=>({term1:'Term 1',term2:'Term 2',term1x:'Term 1 补充',modules:'专题'})[id]||id;
  const routeFor=(cid,term,w)=>'#/c/'+cid+'/'+term.id+'/'+w.num;
  const button=(id,title,cls='')=>`<button class="${cls}" data-go="${esc(id)}">${esc(title)}</button>`;
  const cleanText=html=>{const e=document.createElement('template');e.innerHTML=html||'';return norm(e.content.textContent);};
  const cache=new Map();
  let cleanup=null,session=0;
  function load(cid) {
    if(!Object.prototype.hasOwnProperty.call(tracks,cid)||cid==='extracurricular')throw Error('未知课程');
    if(!cache.has(cid))cache.set(cid,window.LioraStore.readJSON('/data-chunks/rooms/'+cid+'.json?v=20261217-v40',x=>!!x&&typeof x==='object')
      .catch(e=>{cache.delete(cid);throw e;}));
    return cache.get(cid);
  }
  function typeset(target){
    if(!target)return;
    window.renderMathInElement?.(target,{throwOnError:false,ignoredTags:['script','noscript','style','textarea','pre','code','option','svg'],delimiters:[
      {left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},
      {left:'\\(',right:'\\)',display:false}
    ]});
  }
  // Walk only top-level nodes. An answer has exactly one target, using its original prep key.
  // Keep the original prose and math intact. Mark the first occurrence per language.
  function markMathConcepts(node,title,week) {
    const words = ('definite integral|indefinite integral|antiderivative|integration constant|net change|rate of change|area under a curve|area|upper function|lower function|intersection|square units|chain rule|product rule|quotient rule|derivative|exponential function|natural logarithm|absolute value|domain|range|inverse function|turning point|stationary point|gradient|numerator|denominator|normal distribution|expected value|variance|probability|standard deviation|定积分|不定积分|原函数|积分常数|上下限|上限|下限|变化率|总变化量|面积|交点|分段积分|上方曲线|下方曲线|平方单位|微积分基本定理|指数函数|指数函数求导|指数函数积分|链式法则|乘积法则|商法则|内层函数|内层导数|导函数|导数|自然对数|对数函数|对数求导|对数积分|分子|分母|绝对值|定义域|值域|反函数|一一函数|对数换底|配方|渐近线|切线|法线|相关变化率|最优化|驻点|拐点|二阶导数|极大值|极小值|标准差|期望|方差|概率|正态分布').split('|');
    for(const item of week.glossary||[])for(const word of [item.term,item.zh]){
      if(typeof word==='string' && word.length>=2 && word.length<=45 && /^[a-zA-Z\u4e00-\u9fff -]+$/.test(word))words.push(word);
    }
    const terms=[...new Set(words)].sort((a,b)=>b.length-a.length);
    const pattern=new RegExp(terms.map(t=>/^[a-z]/i.test(t)?'\\b'+t+'\\b':t).join('|'),'gi');
    const button=name=>{
      const template=document.createElement('template');
      template.innerHTML=window.LioraAnswers.termButton(name);
      return template.content.firstElementChild;
    };
    const used=new Set();
    for(const line of node.querySelectorAll('.concept-line [lang]')){
      const walker=document.createTreeWalker(line,NodeFilter.SHOW_TEXT);
      const texts=[];
      while(walker.nextNode())texts.push(walker.currentNode);
      for(const t of texts){
        if(t.parentElement.closest('button,a,svg,math,sup,sub,.frac,.katex,code,mark'))continue;
        const s=t.data,frag=document.createDocumentFragment();
        let pos=0;
        for(const m of s.matchAll(pattern)){
          const key=m[0].toLowerCase();
          if(used.has(key)||s.lastIndexOf('\\(',m.index)>s.lastIndexOf('\\)',m.index))continue;
          used.add(key);
          frag.append(s.slice(pos,m.index),button(m[0]));
          pos=m.index+m[0].length;
        }
        if(pos){frag.append(s.slice(pos));t.replaceWith(frag);}
      }
    }
    const label=node.querySelector('.concept-label');
    const topic=title.split('（')[0].trim();
    if(label&&topic&&!used.size)label.append(' · ',button(topic));
  }
  const quickAnswer=(id,label)=>`<button type="button" class="r-view-key" data-go="${esc(id)}" data-show-key aria-label="直接看答案 · ${esc(label)}">看答案</button>`;
  function compile(course,term,w,model,draft={}) {
    const cid=course.id, comp=cid==='computing';
    if(cid==='english')w.readingLab=model;
    const bundle=window.LioraPreClassStudio.extractBundle(course,term,w);
    const tpl=document.createElement('template');
    tpl.innerHTML=w.graphicHtml||w.notesHtml||'';
    const raw=Array.from(tpl.content.children);
    const grouped=comp&&raw.some(el=>el.tagName==='H3'&&/^💻/.test(norm(el.textContent)));
    const sections=[],concepts=[],texts=[],slidePages=[],exercises=[];
    const intro={id:'lab',part:'lab',title:model.zh,search:[model.en,model.zh,model.ask,model.demo].join(' ')};
    const seen=new Set();
    function section(title){
      const reading=bundle.readings.find(r=>(r.kind==='theory'||r.kind==='en-model')&&norm(r.title)===norm(title)&&!seen.has(r.id));
      if(reading)seen.add(reading.id);
      const item={id:'sec-'+sections.length,part:'read',title:simplify(title),read:reading?.id,body:'',tasks:[],steps:[]};
      sections.push(item);return item;
    }
    let cur,ex=0,task=0,activity=0,step=0;
    const activities=bundle.items.filter(it=>it.kind==='computing-act');
    for(const node of raw) {
      const tag=node.tagName, heading=/^H[234]$/.test(tag);
      const full=norm(node.textContent),title=heading?titleOf(node):'';
      const parent=comp&&tag==='H3'&&(/^💻/.test(title)||(!grouped&&!activity));
      if(heading&&(!comp||parent||(!activity&&grouped))){
        cur=section(title);
        if(parent){
          cur.activity=activities[activity++];
          if(cur.activity)cur.tasks.push(cur.activity.id);
        }
        const en=node.querySelector('.bi-add');
        if(en)cur.body+='<p class="r-en">'+esc(en.textContent)+'</p>';
        continue;
      }
      if(!cur)cur=section('导读');
      if(heading&&comp&&cur.activity){
        const key='op'+step++, record=cur.activity.steps[cur.steps.length];
        cur.steps.push(key);
        cur.body+=`<label class="r-operation"><input type="checkbox" data-tick="${key}"><span>${node.innerHTML}</span></label>`;
        if(record?.id&&draft.items?.[record.id])cur.body+=button(record.id,'查看这一步原有作答 →','r-link');
        continue;
      }
      if(node.matches('.en-task-card')||(tag==='DETAILS'&&!node.matches('.cfig-gallery,[data-source-index]'))){
        const id=node.matches('.en-task-card')?'task-'+task++:node.dataset.exercise||'ex-'+ex++;
        const it=bundle.items.find(it=>it.id===id);
        if(it){
          const taskLink=button(id,(it.kind==='en-task'?it.title.replace(/标准答案/g,''):it.badge)+'　独立作答 →','r-task-link');
          cur.body+=cid==='mathematics'&&it.answerHtml
            ? `<div class="r-choice">${taskLink}${quickAnswer(id,it.badge||it.title)}</div>`:taskLink;
          cur.tasks.push(id);continue;
        }
      }
      if(node.matches('.lesson-concept')){
        // Preserve the source and slide links, but lead with the actual explanation.
        if(cid==='mathematics')markMathConcepts(node,cur.title,w);
        cur.definition=(cur.definition||'')+node.outerHTML;
        continue;
      }
      if(node.matches('.kp-src')){
        const pages=model.slides&&full.match(/lecture slides[^；]*?PDF\s+([^；]+)/i);
        if(pages){
          cur.pages=[];
          for(const match of pages[1].matchAll(/p(\d+)(?:[–—-](\d+))?/gi)){
            const first=+match[1],last=+(match[2]||match[1]);
            for(let j=first;j<=last&&j<=model.slides.length;j++)cur.pages.push(j);
            if(model.slides[first-1])cur.body+=button('page-'+first,'原课件 · P'+first+(last>first?'–'+last:'')+' ↗','r-link r-doc-link');
          }
        }
        const n=full.match(/\bL0*(\d+)[_ ]/i);
        const pdf=n&&model.refs?.find(r=>r.name.startsWith('L'+n[1]+' '));
        if(pdf&&pdf.path)cur.body+=`<a class="r-link" href="${esc(pdf.path)}#page=${full.match(/PDF p(\d+)/i)?.[1]||1}" target="_blank" rel="noopener">原讲义 L${n[1]} ↗</a>`;
        cur.body+='<details class="r-source"><summary>资料出处与页码</summary>'+node.outerHTML+'</details>';
        continue;
      }
      if(cid==='extracurricular'&&tag==='UL'){
        node.querySelectorAll('li > strong:first-child').forEach(strong=>{
          if(strong.nextSibling?.nodeType===3)strong.nextSibling.data=strong.nextSibling.data.trimStart();
        });
      }
      if(node.matches('.gx-page.gx-example')&&cid==='economics'&&term.id==='term1x'){
        cur.body+='<details class="r-source"><summary>查看原摘录 · 部分文字可能不完整</summary>'+node.outerHTML+'</details>';
        continue;
      }
      cur.body+=node.outerHTML;
    }
    sections.forEach(v=>{
      v.search=v.title+' '+cleanText((v.definition||'')+v.body);
      v.read ||= v.id;
    });
    (w.bilingualConcepts||[]).forEach((c,i)=>{
      const id='bc'+i;
      const bullets=(c.bullets||[]).map(b=>typeof b==='string'?esc(b):
        '<details class="r-tip"><summary>'+esc(b.label)+'</summary><p class="r-en">'+esc(b.en)+'</p><p class="r-zh">'+esc(b.zh)+'</p></details>');
      const body=`<p class="r-en" lang="en">${esc(c.en)}</p><p class="r-zh">${esc(c.zh||c.cn)}</p>${c.svgHtml?'<div class="diagram">'+c.svgHtml+'</div>':''}${bullets.join('')}<small>${esc(c.src)}</small>`;
      concepts.push({id,read:id,part:'read',title:c.term,body,search:c.term+' '+cleanText(body),concept:true});
    });
    for(const [i,txt] of (model.texts||[]).entries()){
      const id='r-text-'+i;
      const body=txt.lines.map((line,j)=>`<p lang="en" class="r-en"><sup>${j+1}</sup> ${esc(line)}</p>`).join('')+'<aside class="r-answer">'+esc(txt.note||model.note)+'</aside>';
      texts.push({id,read:id,part:'read',title:txt.title,body,search:txt.title+' '+txt.lines.join(' ')});
    }
    (model.slides||[]).forEach((path,i)=>{
      const id='page-'+(i+1),title='P'+pad(i+1)+' · '+(model.captions?.[i]||'Lecture slides');
      const guide=model.guides?.find(g=>g.end>=i+1);
      const lesson=sections.find(s=>s.pages?.includes(i+1));
      const concept=concepts[guide?.bc];
      const links=[lesson&&button(lesson.id,'对应讲解 →','r-link'),concept&&button(concept.id,'双语概念 →','r-link'),
        lesson?.tasks.length&&button(lesson.tasks[0],'本节练习 →','r-link')].filter(Boolean).join('');
      const body=`<img class="r-original" alt="${esc(title)}" src="${esc(path)}">
        ${guide?`<div class="r-answer"><small>本段导读</small><p class="r-en" lang="en">${esc(guide.en)}</p><p>${esc(guide.zh)}</p></div>`:''}
        <div class="r-foot">${links}</div>`;
      slidePages.push({id,read:id,part:'read',title,search:[title,guide?.en,guide?.zh,lesson?.title].join(' '),body});
    });
    const oldSteps=new Set();
    function exercise(it,old=false){
      // Match the exact question first. A repeated heading can belong to another section.
      const section=sections.find(sec=>sec.tasks.includes(it.id))||
        (it.section&&sections.find(sec=>norm(sec.title)===norm(it.section)));
      const title=it.kind==='example'?it.badge+' · '+(section?.title||'课堂练习'):
        it.kind==='prep-q'?it.badge+' · '+cleanText(it.promptHtml.split('</p>')[0]).replace(/^.*?课前自问：/,''):
        it.kind==='exam-qa'?cleanText(it.promptHtml.split('</div>')[0]):simplify(cleanText(it.title));
      exercises.push({id:it.id,part:'practice',title,it,section,search:title+' '+cleanText(it.promptHtml),old});
    }
    for(const it of bundle.items){
      exercise(it);
      if(it.kind==='computing-act')for(const child of it.steps){
        if(child.id&&draft.items?.[child.id]){
          oldSteps.add(child.id);
          exercise({...child,kind:'saved',badge:'已保存的步骤记录',promptHtml:esc(child.title),answerHtml:it.answerHtml},true);
        }
      }
    }
    // Old galleries and pre-activity step drafts were previously counted as questions.
    if(comp||raw.some(el=>el.hasAttribute('data-source-index')))for(const id of Object.keys(draft.items||{})){
      if(!/^(act|ex)-\d+$/.test(id)||oldSteps.has(id)||exercises.some(v=>v.id===id))continue;
      if(!comp){
        exercise({id,title:'旧资料批注 '+id,badge:'原课件索引记录',promptHtml:'这条记录来自旧版的讲义页码索引。',answerHtml:'<p lang="en">This entry belongs to the lecture page index.</p><p lang="zh-CN">课件页码索引不计入练习，请在讲义末节查看原页。</p>'},true);
        continue;
      }
      exercise({id,title:'原版记录 '+id,badge:'以前的作答',promptHtml:'保留的原版实操记录',answerHtml:window.LioraAnswers.plain('This is an earlier draft. Check it against the instructions for this week.','这是早期的实操记录，请参照本周操作指南。')},true);
    }
    return {intro,bundle,sections,concepts,texts,slidePages,exercises};
  }

  function mount(host,{course,term,week:w,model:m,draft:source={},unavailable=false},io) {
    const cid=course.id,slot=[cid,term.id,w.num].join(':'),route=routeFor(cid,term,w);
    const [name,lab,read,practice]=tracks[cid],extra=cid==='extracurricular';
    const unit=window.LioraOrder.weekLabel(term,w);
    const draft=JSON.parse(JSON.stringify(source));
    draft.items||={};draft.readChecks||={};draft.readNotes||={};
    const {intro,bundle,sections,concepts,texts,slidePages,exercises}=compile(course,term,w,m,draft);
    const order=window.LioraOrder;
    const plainTitle=order.title(w);
    const prep={id:'prep',part:'prep',title:'课前预习',search:'课前预习 '+plainTitle};
    const warm=exercises.filter(x=>x.it.kind==='prep-q');
    const core=exercises.filter(x=>!x.old&&!warm.includes(x)),legacy=exercises.filter(x=>x.old);
    if(w.conceptOrder?.length===concepts.length){
      const rank=x=>w.conceptOrder.indexOf(Number(x.id.slice(2)));
      concepts.sort((a,b)=>rank(a)-rank(b));
    }
    const reading=[...sections,...texts,...concepts,...slidePages],list=[prep,...warm,...reading,intro,...core,...legacy];
    const index=new Map(list.map(x=>[x.id,x]));
    const saved=it=>draft.items[it.id]||{};
    const marked=it=>it.read?draft.readChecks[it.read]==='watch':['unsure','stuck'].includes(saved(it).status);
    const checked=it=>it.concept?io.done(slot+':'+it.id):it.read?['cleared','ok'].includes(draft.readChecks[it.read]):['solved','cleared'].includes(saved(it).status);
    const waiting=()=>list.filter(marked);
    const abort=new AbortController(),on=(el,event,fn)=>el?.addEventListener(event,fn,{signal:abort.signal});
    const header=document.querySelector('#weekHeader span'),previous=header?.textContent;
    if(header)header.textContent=[course.nameCn,termName(term.id),unit].join('　 /　');
    const path=order.pathFor(course.terms,term);
    const catalogueGroups=order.catalogue(course);
    const weeks=catalogueGroups.filter(({term})=>path.includes(term)).flatMap(({term,rows})=>
      rows.filter(row=>row.primary).map(row=>({hash:order.routeForRow(course,term,row),name:row.label})));
    const at=weeks.findIndex(x=>x.hash===route);
    const url=new URLSearchParams((io.hash||'').split('?')[1]);
    const fromHash=url.get('item');
    const keyword=norm(url.get('q')).toLowerCase();
    const match=keyword&&[...reading,...warm,...core].find(x=>x.search.toLowerCase().includes(keyword));
    let item=index.get(fromHash)||match||(url.get('part')==='lab'?intro:prep);
    let query='',lang='both',blind=false;
    // Per-mount only. Teaching links and saved answers keep their original identifiers.
    let lastReading,lastQuestion;
    const positions=new Map();
    const primary=exercises.filter(x=>!x.old);
    const sectionTasks=p=>(p?.tasks||[]).map(id=>index.get(id)).filter(x=>x&&!x.old);
    const pending=arr=>arr.find(marked)||arr.find(x=>!checked(x));
    function practiceFor(p){
      const tasks=sectionTasks(p);
      if(tasks.length)return pending(tasks)||(tasks.includes(lastQuestion)?lastQuestion:tasks[0]);
      return (lastQuestion&&!checked(lastQuestion)?lastQuestion:null)||pending(core)||lastQuestion||core[0];
    }
    function rememberRead(){
      if(!item.read)return;
      lastReading=item;
      positions.set(item.id,{y:window.scrollY,open:all('#roomText details,#r-notes details').map(x=>x.open)});
    }
    function returnToPage(p){
      const pos=positions.get(p.id);
      if(!pos)return;
      all('#roomText details,#r-notes details').forEach((x,i)=>{if(i<pos.open.length)x.open=pos.open[i];});
      window.scrollTo(0,pos.y);
    }
    function sectionPractice(p){
      const tasks=sectionTasks(p);
      if(!tasks.length)return '';
      const done=tasks.filter(checked).length,next=practiceFor(p);
      const action=marked(next)?'再练难点':done===tasks.length?'重新练习':done?'继续练习':'开始练习';
      return `<div class="r-inline-practice"><span>本节练习　<b>${done} / ${tasks.length}</b> 已掌握</span>
        ${button(next.id,action+' →','r-inline-start')}</div>`;
    }
    function reviewOverview(){
      const rows=[[read,sections],[practice+'（含课前题）',primary]].filter(([,arr])=>arr.length);
      return '<div class="r-progress">'+rows.map(([label,arr])=>{
        const n=arr.filter(checked).length,to=arr.find(x=>!checked(x)&&!marked(x));
        return `<div><span>${label} · 已掌握　<b>${n} / ${arr.length}</b></span>
          <progress aria-label="${label}已掌握" max="${arr.length}" value="${n}"></progress>
          ${to?button(to.id,'接着学　'+to.title,'r-next-study'):n===arr.length?'<small>这一组已全部标记掌握</small>':'<small>有疑问的内容已列在下方</small>'}</div>`;
      }).join('')+'</div>';
    }
    let sim={};
    try {
      const obj=JSON.parse(draft.items['room-sim']?.answer||'{}');
      if(obj&&typeof obj==='object'&&!Array.isArray(obj))sim=obj;
    }catch { /* No saved simulation. */ }
    const localRefs = m.refs || [];
    const moodle = course.moodleUrl ? [{path:course.moodleUrl,name:'Moodle 课程 · 含原始视频'}] : [];
    const weekRefs = [...(w.onlineSources||[]),...(w.linkedSources||[]),...(w.courseSources||[]),...moodle];
    const refs = [...new Map([...localRefs,...weekRefs].map(r=>[r.path,r])).values()];
    const tick=(k,t)=>`<label class="r-tick"><input type="checkbox" data-tick="${esc(k)}" ${io.done(slot+':'+k)?'checked':''}>${esc(t)}</label>`;
    const weekSelect=catalogueGroups.length?`<select id="r-week" title="${esc(plainTitle)}" aria-label="选择周次">${order.catalogueOptions(course,term.id,w.num)}</select>`:'';
    host.innerHTML=`<div id="subject-room" data-course="${cid}">
      <div class="r-frame">
        <aside class="r-side"><div class="r-sticky">
          <div class="r-eyebrow">${name}　/　${extra?'M':'W'}${pad(w.num)}</div><h2>${esc(course.nameCn)}</h2>
          ${weekSelect}<input class="r-find" type="search" placeholder="搜索本周中英关键词" aria-label="搜索本周中英关键词">
          ${w.outline?'<button class="r-map" data-menu="map">大纲定位与本周词表 ↗</button>':''}<div id="r-list"></div><button class="r-materials" data-menu="materials">任务与资料　↗</button>
          ${io.live?'<a class="r-back" href="'+(extra?'#/extra':'#/courses')+'">← 返回'+(extra?'专题':'课程中心')+'</a>':''}
        </div></aside>
        <div class="r-stage">
          <nav class="r-nav" aria-label="学习模式">
            <button data-menu="directory" class="r-mobile">目录</button>
            <div id="r-tabs"></div>
            <div class="r-right"><button data-menu="materials" class="r-mobile">资料</button><button data-menu="review" id="r-revisit"></button></div>
            <div class="r-jump"></div>
          </nav>
          <nav class="week-quick" aria-label="本周学习资料">
            ${io.live?'<a href="'+route+'?mode=prep">预习工作室</a>':''}
            ${concepts.length?'<button data-menu="concepts">双语重点 '+concepts.length+'</button>':''}
            ${w.tutorialAnswers?'<button data-menu="homework">作业与中英答案</button>':''}
            ${slidePages.length?button(slidePages[0].id,'原课件 '+slidePages.length+' 页'):''}
            ${io.live?'<a href="'+route+'?view=classic">原版精读</a>':''}
          </nav>
          ${unavailable?'<div role="alert" class="r-alert">学习记录暂时无法读取，当前为只读。恢复网络后请刷新。</div>':''}
          <div class="r-main">
            <div id="roomText"></div><div id="r-notes"></div><div id="r-bottom"></div>
          </div>
        </div>
      </div>
      <dialog aria-labelledby="r-modal-title"><header><strong id="r-modal-title"></strong><button data-close>关闭</button></header><div id="r-modal"></div></dialog>
    </div>`;
    const root=host.querySelector('#subject-room'),$=x=>root.querySelector(x),all=x=>[...root.querySelectorAll(x)];
    const dlg=$('dialog'),modal=$('#r-modal');
    const current=()=>saved(item);
    function save(patch){
      if(unavailable)return;
      if(patch.items||patch.readChecks)patch.summary=window.LioraPreClassStudio.computeSummary(bundle,draft);
      io.save(patch,draft);
    }
    function update(id,delta){
      draft.items[id]={...draft.items[id],...delta};
      save({items:{[id]:draft.items[id]}});
    }
    function changeField(path,val) {
      const [field,sub,key]=path.split('.');
      let changed=val;
      if(field==='journal'||field==='blanks'){
        changed=[...(current()[field]||[])];
        while(changed.length<=+sub)changed.push(field==='blanks'?'':{});
        changed[sub]=key?{...changed[sub],[key]:val}:val;
      }else if(sub)changed={...current()[field],[sub]:val};
      update(item.id,{[field]:changed});
    }
    function persistSim(){
      if(!unavailable)update('room-sim',{answer:JSON.stringify(sim)});
    }
    // Keep the compact case visible in the search results under its actual exercise.
    intro.search+=' '+(m.opening?.en||'');
    const groups=[
      ['课前预习',[prep,...warm]],[cid==='computing'?'按活动顺序':'按讲义顺序',sections],
      ['本周训练',[intro]],['独立作答',core],
      ['教材选读',texts],['双语重点',concepts],['课件原页',slidePages],['原版步骤记录',legacy]
    ];
    function directory(filter=''){
      return groups.map(([title,arr])=>{
        const rows=arr.map((x,i)=>[x,i]).filter(([x])=>!filter||x.search.toLowerCase().includes(filter));
        if(!rows.length)return '';
        return `<section class="r-directory"><div class="r-list-head">${esc(title)} <span>${rows.length}</span></div>`+
          rows.map(([x,i])=>{
            const no=x===prep?'序':pad(i+(arr[0]===prep?0:1));
            const name=x===prep?'目标与预习清单':warm.includes(x)?x.it.title:arr===slidePages?x.title.replace(/^P\d+ · /,''):x.title;
            const status=marked(x)?'待复习':checked(x)?'已掌握':'';
            const entry=`<button data-go="${esc(x.id)}" aria-current="${x===item?'page':'false'}"><span>${no}</span><span class="r-dir-label">${esc(name)}${status?`<i aria-label="${status}">${marked(x)?'●':'✓'}</i>`:''}</span></button>`;
            return cid==='mathematics'&&arr===core&&x.it?.answerHtml
              ? `<div class="r-choice">${entry}${quickAnswer(x.id,name)}</div>`:entry;
          }).join('')+'</section>';
      }).join('')||'<p>本周未找到对应内容。</p>';
    }
    function opening(){
      if(extra)return '';
      const formats={
        accounting:['从一笔业务开始','进入记账实验'],
        mathematics:['先读题，再选方法','开始推导'],
        economics:['先判断变化方向','进入情境分析'],
        computing:['本周要做出的成果','跟着步骤试做'],
        english:['从原文里找证据','打开原文与任务']
      };
      const [goal,action]=formats[cid];
      const focus=index.get(m.opening?.target);
      let example=esc(m.demo),task=esc(m.ask);
      if(cid==='mathematics'){
        example='<div class="r-formula">'+window.LioraLabs.tex(m.formula)+'</div>';
      }else if(cid==='english'){
        const phrase=m.phrase.toLowerCase();
        const lines=m.texts.flatMap(text=>text.lines).flatMap(t=>t.match(/[^.?!]+[.?!]+|[^.?!]+$/g)||[t]);
        const quote=lines.find(t=>t.toLowerCase().includes(phrase))||m.phrase;
        const start=quote.toLowerCase().indexOf(phrase),end=start+m.phrase.length;
        example='<blockquote lang="en">'+esc(quote.slice(0,start))+'<mark>'+esc(quote.slice(start,end))+'</mark>'+esc(quote.slice(end))+'</blockquote>';
      }else if(cid==='computing'){
        task='第一步，'+esc(m.step1).replace(/[。.]?$/,'。');
      }else if(cid==='accounting'&&m.type==='journal'){
        task='先找出发生变化的账户。各自增加还是减少？哪一项记借方，哪一项记贷方？';
      }
      return `<section class="r-opening">
        <div class="r-kicker">${goal}</div>
        <h3><span lang="en">${esc(m.en)}</span> · ${esc(m.zh)}</h3>
        <div class="r-case">${example}</div>
        ${m.opening?.en?'<p lang="en">'+esc(m.opening.en)+'</p>':''}
        ${task?'<p>'+task+'</p>':''}
        <div class="r-case-links">
          ${focus?button(focus.id,(focus.concept?'对应概念':'对应讲义')+' →','r-link r-focus-link'):''}
          ${button('lab',action+' →','r-link')}</div></section>`;
    }
    function prepPage(){
      const next=pending(warm)||warm[0];
      const goals=(w.objectives||[]).map(x=>'<li>'+esc(x)+'</li>').join('');
      return `<div class="r-welcome">
        <h1 class="r-topic">${esc(plainTitle)}</h1>
        <div class="r-road">${['预习',read,lab,core.length?practice:'','复习'].filter(Boolean).map((x,i)=>'<span'+(i?'':' class="is-here"')+'>'+esc(x)+'</span>').join('')}</div>
        ${opening()}
        ${goals?'<h3>带着这些目标去读</h3><ul>'+goals+'</ul>':''}
        ${next?`<div class="r-warm-head"><h3>课前思考</h3><small>已掌握 ${warm.filter(checked).length} / ${warm.length}</small></div>
          ${warm.map((q,i)=>`<button class="r-question" data-go="${q.id}"><small>${pad(i+1)}</small><span>${esc(q.it.title)}</span><small>${checked(q)?'已掌握':marked(q)?'再练':'→'}</small></button>`).join('')}`:''}
        ${io.live?`<a class="r-studio" href="${route}?mode=prep"><strong>完整预习 →</strong><span>词表、预读、独立作答与课堂疑问</span></a>`:''}
        </div>`;
    }
    function nav(focus){
      const act=warm.includes(item)?'prep':item.part;
      const toRead=act==='read'?item:item.section||lastReading||reading[0];
      const toPractice=act==='practice'?item:practiceFor(item);
      const targets=[['prep','预习',prep],['read',read,toRead],['lab',lab,intro],['practice',practice,toPractice]];
      const short={记账实验:'记账',读与写:'读写',分录与练习:'练习',操作指南:'指南',语言任务:'任务',分析题:'分析',思考题:'思考'};
      $('#r-tabs').innerHTML=targets.filter(x=>x[2]).map(([key,t,to])=>`<button data-go="${to.id}" aria-label="${t}" aria-pressed="${act===key}">${short[t]?`<span class="r-long">${t}</span><span class="r-short">${short[t]}</span>`:t}</button>`).join('');
      const n=waiting().length;
      $('#r-revisit').textContent='待复习 '+n;
      const rail=$('#r-list');
      rail.innerHTML=directory(query);
      const active=rail.querySelector('[aria-current=page]');
      if(focus&&active){
        const y=active.getBoundingClientRect().top-rail.getBoundingClientRect().top+rail.scrollTop;
        rail.scrollTop=Math.max(0,y-rail.clientHeight*.3);
      }
    }
    function locked(){
      if(unavailable)all('[data-tick],[data-note],[data-field],[data-sim],[data-status],[data-read],[data-week-done],[data-pick]').forEach(n=>n.disabled=true);
    }
    function outlinePractice(){
      const rows=course.outlinePractice||[];
      return `<p class="r-eyebrow">Academic English · Term 2</p>
        <h3>从提出建议到整合证据</h3>
        <p>依据课程大纲第 13–14 页编写。图书馆案例、数据和 A/B/C 来源均为自练情境。原课程的录音、课件与评分样卷暂缺，示范句只供对照。这里的练习不计入正式进度。</p>
        ${rows.map((v,i)=>`<details class="r-tip r-outline-practice">
          <summary>W${pad(i+1)}　${esc(v.title)}</summary>
          <p class="r-en" lang="en">${esc(v.source)}</p><p>${esc(v.task)}</p>
          <details class="r-tip"><summary>查看示范与核对要点</summary>
            ${window.LioraAnswers.plain(v.answer,v.answerZh)}<p>${esc(v.note)}</p></details></details>`).join('')}
        <button class="r-row" data-menu="map">← 回到当前周</button>`;
    }
    function guide(){
      if(!w.outline)return '';
      const glossary=bundle.glossary||[];
      const steps=exercises.filter(x=>x.it.kind==='prep-q');
      const items=catalogueGroups.map(({term:group,rows})=>
        '<h4>'+esc(order.termText(group))+'</h4>'+rows.map(row=>{
          const hash=order.routeForRow(course,group,row);
          return '<a class="r-row" href="'+esc(hash)+'"'+(hash===route?' data-close-link':'')+
            (hash===route&&row.primary?' aria-current="page"':'')+'>- '+esc(row.label)+'</a>';
        }).join('')).join('');
      return `<p class="r-eyebrow">${termName(term.id)} / W${pad(w.num)}　·　${esc(w.outline.label)}</p>
        <h3>${esc(w.title)}</h3>
        <p>${esc(w.outline.note)} W 是资料编号，和教学周不同时会同时标出。</p>
        <details class="r-tip"><summary>按学期与单元找课</summary>${items.join('')}</details>
        ${course.outlinePractice?'<button data-menu="supplement" class="r-row">第二学期 · 13 周大纲自练 ↗</button>':''}
        <h3>本周目标</h3><ol>${(w.objectives||[]).map(x=>'<li>'+esc(x)+'</li>').join('')}</ol>
        <h3>合上讲义，试着回答</h3>${steps.map(x=>button(x.id,x.it.title,'r-row')).join('')}
        ${io.live?`<a class="r-row" href="#/flashcards?course=${cid}&term=${term.id}&week=${w.num}">复习本周闪卡 ↗</a>`:''}
        <h3>本周词表 · ${glossary.length}</h3>
        ${glossary.map(x=>`<details class="r-tip"><summary lang="en">${esc(x.term)}</summary><p>${esc(x.zh)}</p>${x.def&&x.zh!==x.def?'<p>'+esc(x.def)+'</p>':''}</details>`).join('')}
        <button data-menu="materials" class="r-row">查看任务与资料 →</button>`;
    }
    function modalBody(kind) {
      if(kind==='concepts')return `<p class="r-eyebrow">${esc(unit)}　·　按讲义顺序</p>`+
        concepts.map((p,i)=>button(p.id,pad(i+1)+'　'+p.title+(checked(p)?'　✓':''),'r-row')).join('');
      if(kind==='supplement')return outlinePractice();
      if(kind==='map')return guide();
      if(kind==='directory')return '<div class="r-dir-tools">'+weekSelect.replace('id="r-week"','data-mobile-week')+'<strong class="r-dir-topic">'+esc(plainTitle)+'</strong>'+(w.outline?'<button data-menu="map" class="r-row">大纲定位与本周词表 →</button>':'')+'<button data-menu="materials" class="r-row">任务与资料 →</button><input class="r-find"  type="search" placeholder="搜索本周" aria-label="搜索本周"></div><div class="r-mobile-list">'+directory()+'</div>';
      if(kind==='review'){
        const items=waiting(),notes=reading.filter(it=>draft.readNotes[it.read]);
        return reviewOverview()+'<h3>待复习 · '+items.length+'</h3>'+(items.map(it=>button(it.id,it.title,'r-row')).join('')||'<p>难点和需要再练的题会出现在这里。</p>')+
          '<h3>我的随记 · '+notes.length+'</h3>'+notes.map(x=>button(x.id,x.title+'　'+draft.readNotes[x.read],'r-row')).join('');
      }
      return `<p class="r-eyebrow">${termName(term.id)} / ${unit}</p><h3>${esc(w.title)}</h3>
        <ul>${(w.objectives||[]).map(x=>'<li>'+esc(x)+'</li>').join('')}</ul>
        ${w.outline?'<button data-menu="map" class="r-row">大纲定位与本周词表 →</button>':''}
        ${course.outlinePractice?'<button data-menu="supplement" class="r-row">第二学期 · 13 周大纲自练 ↗</button>':''}
        ${w.tutorialAnswers?'<button class="r-row" data-menu="homework">课后作业 · 中英答案 →</button>':''}
        <h3>学习清单</h3>${bundle.tasks.map((v,i)=>tick('t'+i,typeof v==='string'?v:v.text||v.title)).join('')}
        <button class="r-solid" data-week-done>${io.weekDone()?'已学完 · 取消完成':'标记'+(extra?'模块':'本周')+'完成'}</button>
        ${refs.length||slidePages.length?'<h3>原始资料</h3>':''}
        ${slidePages.length?button('page-1','从第 1 页看课件 · 共 '+slidePages.length+' 页','r-row'):''}
        ${refs.filter(r=>r.path).map(r=>`<a class="r-row" target="_blank" rel="noopener" href="${esc(r.path)}">${esc(r.name)} ↗</a>`).join('')}
        ${io.live?`<h3>学习工具</h3><a class="r-row" href="${route}?mode=prep">进入预习工作室 ↗</a><a class="r-row" href="${route}?view=classic">原版精读与全部资料 ↗</a>${extra?'':`<a class="r-row" href="#/flashcards?course=${cid}&term=${term.id}&week=${w.num}">复习本周闪卡 ↗</a>`}`:''}`;
    }
    function menu(kind='materials'){
      if(kind==='homework')return window.LioraNav.go(route+'?mode=homework');
      $('#r-modal-title').textContent=({concepts:'本周双语重点',supplement:'第二学期 · 大纲自练',map:'大纲与词表',materials:'任务与资料',directory:'本周目录',review:'复习与随记'})[kind];
      modal.innerHTML=modalBody(kind);locked();
      if(!dlg.open)dlg.showModal();
      dlg.scrollTop=0;
      const pane=modal.querySelector('.r-mobile-list');
      const row=pane?.querySelector('[aria-current=page]');
      if(row){
        const y=row.getBoundingClientRect().top-pane.getBoundingClientRect().top;
        if(y+row.offsetHeight>pane.clientHeight) pane.scrollTop=Math.max(0,y-pane.clientHeight*.4);
      }
    }
    function padFields(it,d){
      const field=(key,label,limit,rows=1)=>{
        const val=key.split('.').reduce((v,k)=>v?.[k],d)??'';
        return `<label class="r-field">${esc(label)}${rows>1?`<textarea data-field="${key}" rows="${rows}" maxlength="${limit}">${esc(val)}</textarea>`:`<input data-field="${key}" value="${esc(val)}" maxlength="${limit}">`}</label>`;
      };
      const general=field('answer',cid==='english'?'我的表达':'我的回答',3500,4);
      const pad={
        economics:()=>field('econ.shift','冲击与方向',300)+field('econ.eq','均衡或指标变化',300)+field('econ.reason','因果解释与假设',1800,3),
        computing:()=>field('comp.formula','命令、公式或文件名',500)+field('comp.steps','操作结果与复核记录',1800,4),
        mathematics:()=>field('math.formula','公式与适用条件',400)+field('math.steps','推导步骤',2200,4)+field('math.final','结果与单位',300),
        accounting:()=>general+`<details class="r-tip" ${d.journal?.length?'open':''}><summary>分录草稿</summary>${Array.from({length:Math.max(3,d.journal?.length||0)},(_,i)=>'<div class="r-jrow">'+
          ['drAcct','drAmt','crAcct','crAmt'].map((k,j)=>field('journal.'+i+'.'+k,['借方账户','借方金额','贷方账户','贷方金额'][j],j%2?24:80)).join('')+'</div>').join('')}</details>`
      }[cid];
      return (pad?pad():general)+(d.answer&&pad&&cid!=='accounting'?general:'')+
        `<details class="r-tip" ${d.stuckNote?'open':''}><summary>记下卡住的地方</summary>${field('stuckNote','想问老师的问题',500,2)}</details>`;
    }
    let previewKey=null;
    function exercisePage(){
      const d=previewKey===item?{...current(),revealed:true}:current(),it=item.it,activity=it.kind==='computing-act';
      const header=item.section?button(item.section.id,(positions.has(item.section.id)?'← 回到刚才的位置 · ':'← ')+item.section.title,'r-link'):'';
      const caption=it.kind==='prep-q'?(w.prepAnswers?.[+it.id.split('-')[1]]?'参考解析':'复习要点'):it.guided?'课内参考材料':activity?'复核方法':'参考解答';
      const prompt=activity&&item.section?item.section.body:it.promptHtml;
      const template=document.createElement('template');template.innerHTML=prompt;
      template.content.querySelectorAll('.en-blank').forEach((el,i)=>{
        if(i>=40)return;
        el.outerHTML=`<input class="r-blank" data-field="blanks.${i}" aria-label="第 ${i+1} 空" maxlength="140" placeholder="${i+1}" value="${esc(d.blanks?.[i])}">`;
      });
      typesetInputs(template.content);
      return `${header}<h1 class="r-topic">${esc(it.kind==='en-task'?it.title:it.badge||item.title)}</h1>
        <div class="r-prose ed-prose">${template.innerHTML}</div>
        ${w.previousPrompts?.[it.id]&&Object.keys(d).some(key=>['answer','econ','math','comp','journal','stuckNote'].includes(key))?'<details class="r-tip"><summary>题干已修订 · 对照旧记录</summary><p>'+esc(w.previousPrompts[it.id])+'</p></details>':''}
        <div class="r-pad">${padFields(it,d)}</div><div class="r-actions">
        <button data-reveal class="r-solid" aria-expanded="${!!d.revealed}">${d.revealed?'收起':'查看'}${caption}</button>
        <button data-status="unsure" aria-pressed="${marked(item)}">${marked(item)?'已加入再练 ✓':'稍后再练'}</button></div>
        ${d.revealed?'<div class="r-answer r-prose ed-prose">'+it.answerHtml+'</div>':''}`;
    }
    function typesetInputs(target){
      target.querySelectorAll('[data-tick]').forEach(t=>t.toggleAttribute('checked',io.done(slot+':'+t.dataset.tick)));
    }

    function article(){
      const p=item,concept=p.concept||!!p.definition,watch=marked(p);
      const content=`<div class="r-actions"><button data-read="watch" aria-pressed="${watch}">${watch?'已标为疑问 ✓':'标记疑问'}</button>${concept?'<button data-lang>'+(lang==='both'?(p.concept?'先看英文':'概念只看英文'):'恢复中英对照')+'</button>':''}</div>
        <h1 class="r-topic">${esc(p.title)}</h1>${/^本周导览/.test(p.title)?opening():''}
        <div class="r-prose ed-prose ${concept&&lang==='en'?'r-hide-zh':''}">${p.definition||''}${sectionPractice(p)}${p.body}</div>
        ${p.activity?button(p.activity.id,'提交操作记录 →','r-solid'):''}`;
      return content;
    }
    let speechTimer;
    function stopTimer(){
      clearInterval(speechTimer);speechTimer=null;
    }
    function speaking(button){
      if(speechTimer){stopTimer();button.textContent='再练 60 秒';return;}
      blind=true;$('#r-scene').hidden=true;
      $('[data-blind]').textContent='重新查看原文';
      const end=Date.now()+60000;
      const tick=()=>{
        const left=Math.max(0,Math.ceil((end-Date.now())/1000));
        button.textContent=left?'剩余 '+left+' 秒 · 结束计时':'时间到 · 再练 60 秒';
        if(!left)stopTimer();
      };
      tick();speechTimer=setInterval(tick,500);
    }
    function prediction(){
      const feedback=$('#r-predict');
      if(!feedback)return;
      const target=m.predict.target;
      feedback.textContent=!sim.prediction?'':+sim.prediction===target?
        '✓ 预测正确。'+m.predict.why:'再试一次。'+m.predict.why;
    }
    function wordCount(){
      if($('#r-words'))$('#r-words').textContent=((current().answer||'').match(/[A-Za-z0-9]+(?:[-'’][A-Za-z0-9]+)*/g)||[]).length+' words';
    }
    function zoomTargets(scope){
      scope?.querySelectorAll('.r-prose img,.r-prose svg,.r-plot,.r-reading img').forEach(el=>{
        if(el.closest('button,a')||el.dataset.enlarge!==undefined)return;
        el.dataset.enlarge='';
        el.setAttribute('tabindex','0');
        el.setAttribute('role','button');
        const label=el.getAttribute('aria-label')||el.getAttribute('alt')||'图示';
        el.setAttribute('aria-label','放大查看 · '+label);
      });
    }
    function zoom(el){
      const copy=el.cloneNode(true);
      copy.removeAttribute('data-enlarge');copy.removeAttribute('tabindex');copy.setAttribute('role','img');
      // Keep SVG marker and pattern IDs local to the enlarged figure.
      const ids=new Map();
      copy.querySelectorAll('[id]').forEach(v=>{ids.set(v.id,'magnified-'+v.id);v.id='magnified-'+v.id;});
      if(ids.size)copy.querySelectorAll('*').forEach(v=>{
        for(const a of v.attributes){
          const val=a.value.replace(/url\(#([^)]+)\)/g,(orig,id)=>ids.has(id)?'url(#'+ids.get(id)+')':orig);
          if(a.value!==val)a.value=val;
        }
      });
      $('#r-modal-title').textContent='放大查看';
      modal.innerHTML='<div class="r-zoom-tools"><button data-scale="-1" aria-label="缩小">−</button><output>150%</output><button data-scale="1" aria-label="放大">＋</button><small>滑动查看全图</small></div><div class="r-zoom" tabindex="0"></div>';
      $('.r-zoom').append(copy);copy.style.width='150%';
      dlg.showModal();dlg.scrollTop=0;
    }
    function paint(move=true) {
      const restore=!move?[...all('#roomText details,#r-notes details')].map(x=>x.open):[];
      const welcome=item===prep,preQ=warm.includes(item),labMode=item===intro,lecture=item.part==='read';
      // Keep reference pages available in the directory without requiring a second pass.
      const [category,group]=groups.find(([,arr])=>arr.includes(item));
      const ix=group.indexOf(item);
      const firstLecture=sections[0]||reading[0]||intro;
      const before=welcome?null:labMode?(lastReading||sections.at(-1)||prep):
        group[ix-1]||(lecture?prep:item.section||lastReading||intro);
      const after=welcome?pending(warm)||firstLecture:preQ?group[ix+1]||firstLecture:
        labMode?practiceFor(item):group[ix+1]||(lecture?(group===sections?intro:firstLecture):null);
      const nextLabel=after===intro?'进入'+lab:after===firstLecture?'进入'+read:
        welcome?'开始预习':labMode?'开始'+practice:lecture?'下一节':'下一题';
      const hash=route+'?part='+item.part+'&item='+item.id;
      const count=welcome?'课前预习':preQ?'课前思考　'+pad(ix)+' / '+pad(warm.length):labMode?'本周训练':
        (group===sections?read:group===core?practice:category)+'　'+pad(ix+1)+' / '+pad(group.length);
      const body=welcome?prepPage():labMode?`<h1 lang="en">${esc(m.en)}</h1><h2 class="r-cn">${esc(m.zh)}</h2>${window.LioraLabs.render(cid,m,sim,current(),w.answerPairs?.lab)}`:lecture?article():exercisePage();
      root.dataset.pageKey=hash;
      root.dataset.part=item.part;
      $('#roomText').innerHTML=`<div class="r-meta"><div class="r-eyebrow">${name}　/　${extra?'M':'W'}${pad(w.num)}</div><i></i><span>${count}</span>
        ${w.outline?'<button data-menu="map" class="r-link">'+esc(w.outline.label)+' · 词表 ↗</button>':''}
        ${(labMode||course.moodleUrl)?'<button data-menu="materials" class="r-link">'+(refs.length||slidePages.length?'本周原件 ↗':'本周清单 ↗')+'</button>':''}</div>${body}`;
      if(lecture)typesetInputs($('#roomText'));
      if(!labMode)typeset($('#roomText .r-prose'));
      if(!labMode)typeset($('#roomText .r-answer.r-prose'));
      if(labMode&&$('#r-scene')){
        $('#r-scene').hidden=blind;
        if(blind&&$('[data-blind]'))$('[data-blind]').textContent='重新查看原文';
      }
      $('#r-notes').innerHTML=lecture?`<details class="r-tip" ${draft.readNotes[item.read]?'open':''}><summary>随手记 · ${draft.readNotes[item.read]?'已记录':'写下你的理解或疑问'}</summary>
        <textarea rows="3" aria-label="随手记" maxlength="600" data-note>${esc(draft.readNotes[item.read])}</textarea></details>`:'';
      const returnSection=!lecture&&item.section&&positions.has(item.section.id)?item.section:null;
      $('#r-bottom').innerHTML=`${returnSection?button(returnSection.id,'← 回到本节原位置','r-return'):''}<div class="r-pager">
          ${before?button(before.id,before===prep?'← 预习':before===intro?'← 训练':before.part==='read'&&!lecture?'← 讲义':'← 上一'+(lecture?'节':'题')):''}
          ${welcome?'':`<button ${lecture?'data-read="ok"':'data-status="solved"'} aria-pressed="${checked(item)}">${checked(item)?'已掌握 ✓':'标记掌握'}</button>`}
          ${after?button(after.id,nextLabel+' →','r-solid'):'<button data-menu="review" class="r-solid">回顾本周</button>'}
        </div><div class="r-foot">
          ${io.live&&weeks[at-1]?'<a href="'+weeks[at-1].hash+'">← 上一'+(extra?'模块':'周')+'</a>':''}
          ${course.outlinePractice?'<button data-menu="supplement">第二学期自练</button>':''}
          ${core.length?button(core[0].id,'练习 '+core.length):''}
          ${io.live&&weeks[at+1]?'<a href="'+weeks[at+1].hash+'">下一'+(extra?'模块':'周')+' →</a>':''}
        </div>`;
      if(!move)all('#roomText details,#r-notes details').forEach((x,i)=>{if(i<restore.length)x.open=restore[i];});
      zoomTargets($('#roomText'));
      $('.r-jump').innerHTML=welcome?button(after.id,nextLabel+' →')+(after===firstLecture?'':button(firstLecture.id,'进入'+read+' →'))+button(intro.id,lab+' →'):`<button data-jump="top">${lecture?'本节开头':labMode?'回到训练':'回看题干'}</button>
        ${lecture?(sectionTasks(item).length?button(practiceFor(item).id,'本节练习 '+sectionTasks(item).length):'<button data-jump="notes">随手记</button>'):'<button data-jump="write">去作答</button>'}
        ${after?button(after.id,nextLabel+' →'):'<button data-menu="review">回顾本周</button>'}`;
      nav(move);locked();wordCount();prediction();stopTimer();
      io.visit(hash,course.nameCn+' · '+unit+' '+item.title);
      if(move)window.scrollTo(0,0);
      io.refresh?.();
    }
    function refreshScene(){
      const target=$('#r-scene');
      if(!target)return;
      if(m.predict)prediction();
      target.innerHTML=window.LioraLabs.scene(cid,m,sim);zoomTargets(target);
      if($('#r-feedback'))$('#r-feedback').textContent='';
      all('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String((+sim[b.dataset.pick]||0)===+b.dataset.val)));
    }
    function bindControls(){
      on(document.querySelector('#weekMenu'),'click',()=>menu());
      on(document.querySelector('#weekTools'),'click',()=>document.body.classList.toggle('show-week-tools'));
      on(root,'input',e=>{
        const el=e.target;
        if(el.matches('.r-find')){
          const val=el.value.trim().toLowerCase();
          if(dlg.open){$('.r-mobile-list').innerHTML=directory(val);$('.r-mobile-list').scrollTop=0;dlg.scrollTop=0;}
          else{query=val;$('#r-list').innerHTML=directory(val);}
        }else if(el.matches('[data-field]')){
          changeField(el.dataset.field,el.value);wordCount();
        }else if(el.hasAttribute('data-note')){
          draft.readNotes[item.read]=el.value;
          save({readNotes:{[item.read]:el.value}});
        }else if(el.hasAttribute('data-sim')){
          sim[el.dataset.sim]=el.type==='checkbox'?el.checked:el.value;
          if(el.type==='range')el.nextElementSibling.textContent=el.value;
          persistSim();refreshScene();
        }
      });
      on(root,'change',e=>{
        const el=e.target;
        if(el.matches('#r-week,[data-mobile-week]'))window.LioraNav.go(el.value);
        if(el.hasAttribute('data-tick'))io.set(slot+':'+el.dataset.tick,el.checked);
      });
      on(root,'keydown',e=>{
        if(e.target.hasAttribute('data-enlarge')&&(e.key==='Enter'||e.key===' ')){
          e.preventDefault();zoom(e.target);
        }
      });
      on(root,'click',e=>{
        const diagram=e.target.closest('[data-enlarge]');
        if(diagram){e.preventDefault();zoom(diagram);return;}
        if(e.target.closest('[data-close-link]')){e.preventDefault();dlg.close();return;}
        const b=e.target.closest('button');
        if(!b||b.disabled)return;
        const a=b.dataset;
        if(a.jump){
          if(a.jump==='top'){window.scrollTo(0,0);return;}
          const target=a.jump==='notes'?$('#r-notes details'):$('.r-pad,.r-write');
          if(!target)return;
          if(a.jump==='notes')target.open=true;
          target.scrollIntoView({block:'start'});
        }else if(a.scale){
          const el=$('.r-zoom').firstElementChild;
          const width=Math.min(400,Math.max(100,parseInt(el.style.width,10)+50*Number(a.scale)));
          el.style.width=width+'%';$('.r-zoom-tools output').textContent=width+'%';
        }else if(a.go){
          const next=index.get(a.go);if(!next)return;
          if(next===item&&b.closest('#r-tabs'))return;
          const resume=next.read&&(item.part==='practice'||item===intro||next===lastReading);
          rememberRead();
          if(core.includes(item))lastQuestion=item;
          previewKey='showKey' in a && next.it?.answerHtml ? next : null;
          if(!previewKey&&marked(next)&&saved(next).revealed&&!unavailable&&(dlg.open||next!==item))update(next.id,{revealed:false});
          dlg.close();blind=false;item=next;
          if(query){$('.r-side .r-find').value='';query='';}
          paint();
          if(previewKey){
            const trigger=$('[data-reveal]');
            trigger?.focus({preventScroll:true});
            trigger?.scrollIntoView({block:'start'});
          }else if(resume)returnToPage(next);
        }else if(a.menu)menu(a.menu);
        else if('close' in a)dlg.close();
        else if('weekDone' in a){io.toggleWeek();menu();}
        else if('lang' in a){lang=lang==='both'?'en':'both';paint(false);}
        else if('speak' in a)speaking(b);
        else if('blind' in a){
          blind=!blind;$('#r-scene').hidden=blind;
          b.textContent=blind?'重新查看原文':'收起原文，凭记忆写';
        }else if(a.pick){
          sim[a.pick]=+a.val;
          if(blind){blind=false;$('#r-scene').hidden=false;$('[data-blind]').textContent='收起原文，凭记忆写';}
          persistSim();refreshScene();
        }else if('validate' in a){
          $('#r-feedback').textContent=window.LioraLabs.validate(m,sim);
        }else if('reveal' in a){
          const visible=previewKey===item||current().revealed;
          previewKey=null;
          if(!!current().revealed===!!visible)update(item.id,{revealed:!visible});
          paint(false);
          const trigger=$('[data-reveal]');
          trigger?.focus({preventScroll:true});
          if(current().revealed&&trigger&&trigger.getBoundingClientRect().bottom>window.innerHeight*.62)
            trigger.scrollIntoView({block:'center'});
        }else if(a.status){
          const on=a.status==='solved'?checked(item):marked(item);
          update(item.id,{status:on?'':a.status});paint(false);
        }else if(a.read){
          const key=item.read,on=a.read==='ok'?checked(item):marked(item);
          const val=on?'':a.read;
          if(item.concept)io.set(slot+':'+item.id,val==='ok');
          draft.readChecks[key]=val;
          save({readChecks:{[key]:val}});paint(false);
        }
      });
    }
    paint();bindControls();
    return ()=>{stopTimer();abort.abort();dlg.close();if(header)header.textContent=previous;document.body.classList.remove('show-week-tools');};
  }
  // Only called on module data returned by the permission-checked course loader.
  function caseModel(week){
    const layouts=[
      ['Case comparison','转移时间','管理角色','结论依据'],['Role mapping','谁来设立','谁来管理','谁获益'],
      ['Timeline','原有情况','之后的动作','仍需核实的条件'],['Compare roles','角色一的职责','角色二的职责','差别与例外'],
      ['Life cycle','当前阶段','可用资源','缺少的条件'],['Stress test','情景 A','情景 B','关键假设'],
      ['Model inputs','数量与单位','单价','变化后的结果'],['Plan and outcome','原假设','变化条件','偏差来源'],
      ['Scenario analysis','分子','分母','极端情形'],['Unit check','单位与数量','变动幅度','计算结果'],
      ['Reflective practice','原计划','模拟结果','偏差原因'],['Break-even point','固定成本','单位贡献','销量与取整']
    ];
    const [en,...fields]=layouts[week.num-1]||['Case study','事实','假设','结论'];
    const box=document.createElement('template');
    box.innerHTML=week.graphicHtml||'';
    const paragraphs=[...box.content.querySelectorAll('p')].map(x=>norm(x.textContent));
    const problem=week.casePrompt||week.prepQuestions?.[0]||paragraphs.find(x=>/\d/.test(x)&&x.length>=20&&!x.startsWith('图解'))||week.title;
    return {en,zh:week.title,fields,ask:cleanText(problem.q||problem),demo:(week.objectives||[]).slice(0,3).join(' · ')};
  }
  function close(){session++;cleanup?.();cleanup=null;}
  async function open(host,course,term,week,page) {
    const token=session,api=window.LioraStudyApi,store=window.LioraStore,cid=course.id;
    const slot=[cid,term.id,week.num].join(':'),route=routeFor(cid,term,week);
    const hash=page.hash;
    const [study,models]=await Promise.all([api.loadStudy(),cid==='extracurricular'||course.weekModel?null:load(cid)]);
    if(token!==session||!page.current())return;
    const model=course.weekModel||(models?models[term.id+':'+week.num]:caseModel(week));
    if(!model)throw Error('缺少训练内容');
    const prev=store.getLastVisit()?.hash||'';
    const dispose=mount(host,{course,term,week,model,draft:study.prepDrafts?.[slot],unavailable:study.unavailable},{
      live:true,hash:!hash.includes('?')&&prev.startsWith(route+'?part=')?prev:hash,
      save:delta=>api.savePrep(slot,delta,false),
      done:k=>store.isTaskDone(k),set:(k,v)=>store.setTaskDone(k,v),
      weekDone:()=>store.isWeekDone(cid,term.id,week.num),
      toggleWeek:()=>store.toggleWeekDone(cid,term.id,week.num),
      refresh:()=>window.LioraHighlighter?.refresh(),
      visit(link,title){
        if(token!==session||!page.current())return;
        page.position(link);
        if(!study.unavailable)store.setLastVisit(link,title);
      }
    });
    cleanup=dispose;
  }
  window.LioraCourseRoom={typeset,mount,compile,caseModel,load,open,close,supports:id=>Object.prototype.hasOwnProperty.call(tracks,id)};
})();
