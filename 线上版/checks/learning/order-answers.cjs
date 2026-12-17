// In-memory accounts and course assets only. No production credentials or remote requests.
const {setup}=require('./harness.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const data=file=>require(path.join(__dirname,'../../public/data-chunks',file+'.json'));
async function test(){
  const h=await setup(process.argv[2]);
  try{
    await h.add('双语课程回归');
    const p=await h.page();
    await h.go(p,'#/');
    const failures=[],totals={};
    for(const course of data('index').courses){
      const cid=course.id, c=data('courses/'+cid);
      if(c.placeholder)continue;
      const models=cid==='extracurricular'?null:data('rooms/'+cid);
      // This runs the actual extractors. Counting JSON properties alone would miss a stale link.
      const out=await p.evaluate(({c,models,course})=>{
        const cid=c.id, bad=[],counts={};
        const order=window.LioraOrder,A=window.LioraAnswers,R=window.LioraCourseRoom;
        const report=(key,why)=>bad.push([cid,key,why]);
        const count=(k,n=1)=>counts[k]=(counts[k]||0)+n;
        const parse=s=>{const b=document.createElement('template');b.innerHTML='<div>'+s+'</div>';return b.content.firstElementChild;};
        function validate(key,html,n=1){
          const pairs=parse(html).querySelectorAll('.answer-pair');
          if(pairs.length!==n)report(key,'expected '+n+' pairs, found '+pairs.length);
          for(const pair of pairs){
            const body=lang=>pair.querySelector(':scope > [lang="'+lang+'"] > .ans-body')?.textContent.trim();
            const en=body('en'),zh=body('zh-CN');
            if(!en||!zh||en===zh||/[\x00-\x08]|\[object Object\]|请对照本周「核心概念」|请结合课后解析与范文对照检查/.test(en+zh))report(key,'invalid body');
            if(en&&!/[a-z]/i.test(en))report(key,'no English');
            if(zh&&!/[\u3400-\u9fff]/.test(zh))report(key,'no Chinese');
          }
        }
        order.orderCourse(c);order.orderCourse(course);
        const ids=x=>x.terms.flatMap(t=>t.weeks.map(w=>[t.id,w.num,w.title].join(':'))).join('|');
        if(ids(c)!==ids(course))report('index','landing order or title differs');
        if(cid==='accounting'&&c.terms[0].weeks.slice(4,8).map(w=>w.num).join()!=='5,7,6,8')report(cid,'outline order');
        if(cid==='extracurricular'&&c.terms[0].weeks.some((w,i)=>w.num!==i+1))report(cid,'module order');
        if(cid==='economics'&&order.pathFor(c.terms,c.terms[0]).map(t=>t.id).join()!=='term1,term2')report(cid,'optional supplement in main path');
        for(const t of c.terms)for(const w of t.weeks){
          count('weeks');
          const key=t.id+':'+w.num;
          const prose=parse(w.graphicHtml||'');
          for(const panel of prose.querySelectorAll('.lesson-concept')){
            count('conceptPanels');
            const lines=panel.querySelectorAll('.concept-line');
            if(!lines.length)report(key,'empty concept panel');
            for(const line of lines){
              const en=line.querySelector('[lang=en]')?.textContent||'';
              const zh=line.querySelector('[lang=zh-CN]')?.textContent||'';
              if(!/[a-z]/i.test(en)||!/[\u3400-\u9fff]/.test(zh)||en===zh)report(key,'unpaired concept');
              count('conceptLines');
            }
          }
          const model=models?models[key]:R.caseModel(w);
          const a=model?R.compile(c,t,w,model):null;
          const bundle=a?.bundle||window.LioraPreClassStudio.extractBundle(c,t,w);
          for(let i=0;i<(w.prepQuestions||[]).length;i++){
            if(bundle.items[i]?.id!=='pq-'+i)report(key,'prep question order');
          }
          if(new Set(bundle.items.map(it=>it.id)).size!==bundle.items.length)report(key,'duplicate question ID');
          for(const it of bundle.items){
            count(it.kind);
            const sup=w.supplementaryQuestions?.[it.id];
            validate(key+' '+it.id,it.answerHtml,sup?2:1);
            if(sup&&!parse(it.answerHtml).querySelector('.answer-pair')?.textContent.includes(sup.a))report(key,'supplement context');
          }
          if(model){
            count('labs');
            validate(key+' lab',window.LioraLabs.render(cid,model,{}, {revealed:true},w.answerPairs?.lab));
          }else if(cid!=='accounting'||w.num!==1)report(key,'missing lesson');
          if(cid==='economics' && w.answerPairs?.['ex-6']?.en?.startsWith('Monopoly:')){
            const en=parse(A.tutorial(w)).querySelector('.answer-pair [lang=en] .ans-body');
            if(en?.querySelectorAll('strong').length!==5 || en.querySelectorAll('br').length!==4)
              report(key,'Monopoly definitions must start on separate lines');
          }
          const homework=parse(w.tutorialAnswers||'');
          const list=homework.querySelectorAll(':scope > p.c-blue');
          const size=list.length||homework.querySelectorAll(':scope > ol > li, :scope > details, .tut-guide ol').length;
          if(size){
            count('tutorialEntries',size);
            validate(key+' tutorial',A.tutorial(w),size);
          }
          if(w.tutorialAnswers&&!size)report(key,'unrecognised tutorial');
          const n=bundle.items.filter(x=>x.kind==='example'||x.kind==='en-task').length;
          if(n)validate(key+' lecture',A.lecture(w,w.graphicHtml),n);
          if(cid==='mathematics'&&key==='term2:14'){
            const arr=R.compile(c,t,w,model,{items:{'ex-0':{answer:'saved'}}}).exercises;
            if(!arr.find(x=>x.id==='ex-0'&&x.old)||!arr.find(x=>x.id==='revision-0'&&!x.old)||arr.some(x=>x.it.promptHtml.includes('0.34868')))report(key,'source index or revealed solution');
          }
        }
        for(const row of c.outlinePractice||[]){
          count('outline');
          validate('outline '+row.week,A.plain(row.answer,row.answerZh));
        }
        return {bad,counts};
      },{c,models,course});
      failures.push(...out.bad);
      for(const [k,v] of Object.entries(out.counts))totals[k]=(totals[k]||0)+v;
    }
    const lessons=data('accounting-week1/lessons');
    const exams=data('exam-packs').packs.flatMap(x=>x.questions);
    assert.ok(totals.conceptPanels>=181&&totals.conceptLines>=586);
    for(const row of lessons)assert.ok(row.questionEn&&row.question&&row.answerEn&&row.answer,row.id);
    for(const q of exams)assert.ok(q.explanationEn&&q.explanation,q.id);
    console.log(JSON.stringify({...totals,pages:lessons.length,examQuestions:exams.length,errors:failures.length}));
    if(failures.length)console.log('Failed keys',JSON.stringify(failures));
    assert.deepEqual(failures.slice(0,30),[]);
    await p.setViewportSize({width:390,height:844});
    await h.go(p,'#/c/accounting/term1/1');
    await p.locator('[data-mode="prep"][aria-pressed="true"]').first().waitFor();
    await p.locator('#reveal').click();
    await p.locator('#week-one .answer-pair [lang=en] .ans-body').first().waitFor();
    await p.locator('[data-action=homework]').first().click();
    await p.locator('.homework-page .answer-pair [lang=zh-CN] .ans-body').first().waitFor();
    await p.locator('.homework-page > a').click();
    await h.go(p,'#/c/mathematics/term2/14');
    await p.locator('#r-tabs button:first-child[data-go=prep][aria-pressed=true]').waitFor();
    await p.locator('#r-tabs button:nth-child(2)').click();
    await p.locator('#subject-room[data-part=read]').waitFor();
    await h.go(p,'#/c/mathematics/term2/14?item=revision-0');
    assert.equal(await p.locator('#roomText .answer-pair').count(),0);
    await p.locator('[data-reveal]').click();
    for(const width of [320,390,768,1440]){
      await p.setViewportSize({width,height:844});
      const ok=await p.evaluate(()=>{
        const pair=document.querySelector('#roomText .answer-pair');
        const [a,b]=Array.from(pair.querySelectorAll('.ans-version'),e=>e.getBoundingClientRect());
        return document.body.scrollWidth<=innerWidth+1&&Math.min(a.width,b.width)>120&&
          (b.top>=a.bottom-1||b.left>=a.right-1);
      });
      assert.ok(ok,'answer layout '+width);
    }
    // A long response used to fill the preview with English and lose the Chinese version.
    const mistakeRoute='#/c/english/term1/1?mode=prep&question=task-2';
    await h.go(p,mistakeRoute);
    const current=p.locator('.prep-q-nav-btn.active[data-question-id="task-2"]');
    await current.waitFor({state:'attached'});
    const recorded=p.waitForResponse(r=>r.url().includes('/__api/study/mistakes')&&r.request().method()==='POST');
    await p.locator('#prepPushMistake').click();
    assert.ok((await recorded).ok());
    await h.go(p,'#/mistakes');
    await p.locator('[data-fm=all]').click();
    const link=p.locator('[data-review-exercise]').first();
    await link.waitFor({state:'attached'});
    assert.equal(await link.getAttribute('href'),mistakeRoute);
    const summary=await p.locator('[data-saved-answer]').first().textContent();
    assert.ok(summary.includes('English\n')&&summary.includes('\n中文\n')&&summary.length<2000);
    await link.evaluate(el=>{el.closest('details').open=true;});
    await p.locator('[data-saved-answer] .ans-version[lang=zh-CN]').first().waitFor();
    const solution=await p.locator('[data-saved-answer] .answer-pair').first().textContent();
    assert.ok(solution.length>2000);
    await link.click();
    await current.waitFor({state:'attached'});
    assert.deepEqual(h.fsFail,[]);
    assert.deepEqual(h.errors,[]);
    assert.deepEqual(h.blocked,[]);
  }finally{await h.finish();}
}
test().catch(e=>{console.error(e);process.exitCode=1;});
