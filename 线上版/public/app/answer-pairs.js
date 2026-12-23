/* Render both answers from the same exercise key in the lesson, pre-class and Tutorial. */
(() => {
  'use strict';
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const text=s=>esc(s).replace(/\n/g,'<br>');
  const part=(language,label,html)=>'<section class="ans-version" lang="'+language+'"><b class="ans-title">'+label+'</b><div class="ans-body">'+html+'</div></section>';

  function termKey(name) {
    return 'liora-definition:' + (window.__CLOUD_BOOT__?.uid || 'local') + ':' + name.toLowerCase();
  }
  function termButton(name) {
    const key = termKey(name);
    let active = true;
    try { active = localStorage.getItem(key) !== 'off'; } catch {}
    return '<button type="button" class="definition-term" aria-pressed="'+active+
      '" title="点击切换术语高亮和加粗">'+esc(name)+'</button>';
  }
  function syncTerms(root) {
    for (const el of root.querySelectorAll('.definition-term')) {
      try { el.setAttribute('aria-pressed',String(localStorage.getItem(termKey(el.textContent)) !== 'off')); } catch {}
    }
  }
  const app = document.getElementById('app');
  if (app) new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType === 1) syncTerms(node);
    }
  }).observe(app,{childList:true,subtree:true});

  document.addEventListener('click', event => {
    const button = event.target.closest?.('.definition-term');
    if (!button) return;
    const key = termKey(button.textContent);
    const active = button.getAttribute('aria-pressed') !== 'true';
    document.querySelectorAll('.definition-term').forEach(other => {
      if (termKey(other.textContent) === key) other.setAttribute('aria-pressed', String(active));
    });
    try { localStorage.setItem(key, active ? 'on' : 'off'); } catch {}
  });

  // Pair only definitions whose labels occur in the same order in both languages.
  function definitions(en, zh) {
    const english = fragments(en);
    const chinese = fragments(zh);
    if (english.querySelector('img,svg,table,details,a') || chinese.querySelector('img,svg,table,details,a')) return '';
    const words = [...chinese.querySelectorAll('strong,b')].map(el=>el.textContent.trim().replace(/[:：]$/, ''));
    if (!words.length || words.some(word=>!/^([A-Za-z][A-Za-z &()/’'.,-]{1,70})$/.test(word))) return '';
    function split(root) {
      root.querySelectorAll('br').forEach(br=>br.replaceWith(' '));
      const body = root.textContent.trim();
      let start = 0;
      const lines = [];
      for (const word of words) {
        const pos = body.indexOf(word, start);
        if (pos < 0 || (!start && pos !== 0)) return [];
        const suffix = body.slice(pos + word.length).match(/^\s*[:：]\s*/);
        if (!suffix) return [];
        if (start) lines.push(body.slice(start, pos).trim());
        start = pos + word.length + suffix[0].length;
      }
      lines.push(body.slice(start).trim());
      return lines;
    }
    const a = split(english), b = split(chinese);
    if (a.length !== words.length || b.length !== words.length) return '';
    return words.map((word,i)=>'<div class="definition-line"><div class="definition-heading">'+termButton(word)+
      '</div><div lang="en">'+esc(a[i])+'</div><div lang="zh-CN" class="r-zh">'+esc(b[i])+'</div></div>').join('');
  }
  function pair(en,zh,shared=''){
    if(!en||!zh)return zh||en||shared;
    const lines = definitions(en,zh);
    if (lines) return '<div class="answer-pair">'+lines+shared+'</div>';
    return '<div class="answer-pair">'+part('en','English',en)+part('zh-CN','中文',zh)+
      (shared?'<div class="ans-shared">'+shared+'</div>':'')+'</div>';
  }
  function plain(en,zh,shared=''){return pair(text(en),text(zh),shared);}
  const fragments=html=>{const box=document.createElement('template');box.innerHTML=html;return box.content;};
  // Mirror labelled bilingual definitions without guessing breaks at punctuation.
  function englishAnswer(en,nodes){
    const labels=nodes.flatMap(node=>[...(node.querySelectorAll?.('strong,b')||[])])
      .filter(el=>/^\s*[:：]/.test(el.nextSibling?.textContent||''))
      .map(el=>el.textContent.trim()).filter(label=>/^[a-z]/i.test(label));
    if(labels.length<2)return text(en);
    const lines=[];
    let pos=0;
    for(const label of labels){
      const i=en.toLowerCase().indexOf(label.toLowerCase()+':',pos);
      if(i<0 || (!lines.length && en.slice(0,i).trim()) || (i && !/\s/.test(en[i-1])))return text(en);
      if(lines.length)lines.push(text(en.slice(pos,i).trimEnd()),'<br>');
      pos=i+label.length;
      lines.push('<strong>'+esc(en.slice(i,pos))+'</strong>');
    }
    return lines.join('')+text(en.slice(pos));
  }
  function answer(week,id,original){
    const record=week.answerPairs?.[id];
    if(!record?.en)return original;
    const children=[...fragments(original).childNodes];
    const shared=node=>node.matches?.('.diagram,.ledger-set,table.kp-tbl,.cap,figure');
    const html=node=>node.outerHTML||esc(node.textContent);
    const body=children.filter(n=>!shared(n)).map(html).join('');
    const figures=children.filter(shared).map(html).join('');
    const zh=record.zh?text(record.zh):body;
    const source=record.zh&&record.keep?'<details class="ans-source"><summary>原材料 · Source</summary>'+body+'</details>':'';
    return pair(englishAnswer(record.en,children.filter(n=>!shared(n))),zh,figures+source);
  }
  function exam(q){
    const points=lang=>(q.points||[]).map((p,i)=>'<p><b>'+(i+1)+'. </b>'+text(p[lang])+'</p>').join('');
    return pair(points('en'),points('zh'));
  }
  // Do this after extracting exercises. No answer text is copied into a question or the pre-reading.
  function lecture(week,html){
    if(!week.answerPairs)return html;
    const root=document.createElement('div');root.innerHTML=html;
    const wrap=(det,id)=>{
      const heading=det.querySelector('summary');
      if(!heading||!week.answerPairs[id])return;
      heading.remove();
      det.innerHTML=answer(week,id,det.innerHTML);
      det.prepend(heading);
    };
    root.querySelectorAll(':scope > details:not(.cfig-gallery,[data-source-index])').forEach((det,i)=>wrap(det,det.dataset.exercise||'ex-'+i));
    root.querySelectorAll('.en-task-card').forEach((card,i)=>{
      const det=card.querySelector('details');
      if(det)wrap(det,'task-'+i);
      else {
        const task=week.answerPairs['task-'+i];
        if(task?.zh)card.insertAdjacentHTML('beforeend','<details><summary>参考示例 · Sample response</summary>'+plain(task.en,task.zh)+'</details>');
      }
    });
    return root.innerHTML;
  }
  function tutorial(week){
    const root=document.createElement('div');root.innerHTML=week.tutorialAnswers||'';
    const refs=week.tutorialRefs||[];
    if(week.answerPairs?.guide){
      const guide=root.querySelector('.tut-guide ol');
      if(guide)guide.outerHTML=answer(week,'guide',guide.outerHTML);
    }
    const questions=[...root.querySelectorAll(':scope > p.c-blue')];
    if(questions.length)questions.forEach((q,i)=>{
      const id=refs[i];
      if(!id||!week.answerPairs?.[id])return;
      const nodes=[];
      let anchor=q;
      while(anchor.nextElementSibling?.matches('[data-question-source]'))anchor=anchor.nextElementSibling;
      let n=anchor.nextElementSibling;
      while(n&&!n.matches('p.c-blue,h3,h4')){nodes.push(n);n=n.nextElementSibling;}
      const html=answer(week,id,nodes.map(el=>el.outerHTML).join(''));
      nodes.forEach(el=>el.remove());
      anchor.insertAdjacentHTML('afterend',html);
    });
    else if(refs.length)root.querySelectorAll(':scope > ol > li').forEach((li,i)=>{
      li.innerHTML=answer(week,refs[i],li.innerHTML);
    });
    if(week.guideKeys)root.querySelectorAll(':scope > details').forEach((det,i)=>{
      const row=week.guideKeys[i],summary=det.querySelector('summary');
      if(!row||!summary)return;
      summary.textContent=row.name+' · '+row.zhTitle;
      summary.insertAdjacentHTML('afterend',plain(row.en,row.zh));
    });
    return root.innerHTML;
  }
  // The mistake store accepts 2,000 characters. Keep space for both languages
  // and use the stable question link to restore full text and diagrams on open.
  function forReview(html){
    const root=fragments(html);
    const extract=lang=>{
      const el=root.querySelector('.answer-pair > [lang="'+lang+'"] .ans-body');
      if(!el)return '';
      el.querySelectorAll('br,p,li').forEach(n=>n.after(' '));
      const value=el.textContent.replace(/\s+/g,' ').trim();
      if(value.length<=930)return value;
      const head=value.slice(0,900);
      const last=Math.max(...['. ','。','!','！','?','？'].map(mark=>head.lastIndexOf(mark)));
      return (last>0?head.slice(0,last+1):'')+(lang==='en'?' See the full solution below.':' 完整解答见原题。');
    };
    const en=extract('en'),zh=extract('zh-CN');
    return en&&zh?'English\n'+en+'\n中文\n'+zh:root.textContent.trim().slice(0,1900);
  }
  window.LioraAnswers={termButton,answer,exam,lecture,plain,pair,tutorial,forReview};
})();

