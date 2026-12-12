// Local Worker, synthetic learner and isolated touch sessions. No production data.
const {setup}=require('./harness.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const dir=path.resolve(__dirname,'../../public/data-chunks');
const ids=['accounting','economics','mathematics','english','computing'];
const engine=process.argv[2]||'chrome';
async function allWeeks(p){
  const totals={weeks:0,answers:0,additional:0,figures:0,items:0,concepts:0};
  for(const id of ids){
    const course=require(path.join(dir,'courses',id+'.json'));
    const models=require(path.join(dir,'rooms',id+'.json'));
    const res=await p.evaluate(({course,models})=>{
      const stat={weeks:0,answers:0,additional:0,figures:0,items:0,concepts:0},bad=[];
      const app=document.getElementById('app'),C=window.LioraCourseRoom;
      const io={hash:'',done:()=>false,weekDone:()=>false,visit(){},save(){},set(){}};
      const $=s=>app.querySelector(s);
      for(const t of course.terms)for(const w of t.weeks){
        const key=t.id+':'+w.num;
        if(course.id==='accounting'&&w.num===1)continue;
        const model=models[key],b=C.compile(course,t,w,model,{});
        const stop=C.mount(app,{course,term:t,week:w,model},io);
        if(course.id==='mathematics'||course.id==='accounting'){
          const n=w.num;
          const correct=course.id==='accounting'?
            [0,3000,1200,1200/12,800+500-300,900+600-1200,480,8000-4500-1400,1000+2500+6500-4000,12000/8000,900+400-600,350,900/3][n-1]:
            t.id==='term1'?[11,8/4,-4,Math.log2(8),3,60/6,2*2,-1/2,4,9,3,2,11][n-1]:
            [4+7*3,12/(1-.5),121/1.1**2,5*4,.5+.4-.1,.18/.6,4,8/3,3+2*4,.5+.3*2,6/16,.5,(70-60)/5,10*.3][n-1];
          const cur=model.type==='journal'?{debit:model.left,credit:model.right,dr:String(correct),cr:String(correct)}:{result:String(correct)};
          if(!LioraLabs.validate(model,cur).includes('✓'))bad.push([key,'numeric']);
          if(LioraLabs.validate(model,{...cur,dr:'0',result:String(correct+1)}).includes('✓'))bad.push([key,'accepted incorrect']);
        }
        stat.weeks++;stat.items+=b.exercises.length;stat.concepts+=b.concepts.length;
        const check=(ok,msg)=>{if(!ok)bad.push([key,msg]);};
        check(w.outline?.label&&b.bundle.glossary.length,'missing guide');
        check(w.prepAnswers.length===w.prepQuestions.length,'answer count');
        check(new Set(w.prepAnswers).size===w.prepAnswers.length,'duplicate answer');
        check(!w.graphicHtml.includes('此处应有老师样例截图'),'placeholder');
        for(const it of b.exercises){
          const a=it.it;
          check(a.promptHtml&&a.answerHtml,'blank '+a.id);
          if(w.questionFigures?.includes(a.id)){
            check(a.promptHtml.includes('<svg')&&!a.promptHtml.includes('class="cap"')&&a.answerHtml.includes('class="cap"'),'reading diagram '+a.id);
          }
          if(w.solutionFigures?.includes(a.id)){
            check(!a.promptHtml.includes('<svg')&&a.answerHtml.includes('<svg'),'figure '+a.id);
            stat.figures++;
          }
          if(w.supplementaryQuestions?.[a.id]){
            const v=w.supplementaryQuestions[a.id],box=document.createElement('div');
            box.innerHTML=a.promptHtml+a.answerHtml;
            check(box.textContent.includes(v.q)&&box.textContent.includes(v.a),'supplement '+a.id);
            stat.additional++;
          }
        }
        for(const [i,answer] of w.prepAnswers.entries()){
          const id='pq-'+i;
          $('#roomText [data-menu=map]').click();
          const btn=$('#r-modal [data-go="'+id+'"]');
          if(!btn){bad.push([key,'missing '+id]);break;}
          btn.click();
          check(!$('.r-answer.r-prose'),'answer before reveal');
          $('[data-reveal]').click();
          const expected=w.answerPairs[id];
          const get=lang=>$('.r-answer.r-prose .answer-pair [lang="'+lang+'"] .ans-body')?.innerText?.trim();
          const norm=s=>s?.replace(/\s+/g,' ').trim();
          check(norm(get('zh-CN'))===norm(expected?.zh||answer),id+' Chinese mismatch');
          check(expected?.en && norm(get('en'))===norm(expected.en),id+' English mismatch');
          check(!$('.prep-pq-text').textContent.match(/<\/?(code|em|b)>|&gt;/i),id+' leaked markup');
          check(app.scrollWidth<=app.clientWidth+2,id+' overflow');
          stat.answers++;
        }
        stop();
      }
      app.innerHTML='';
      return {bad,stat};
    },{course,models});
    console.log(id,res.stat,'issues',res.bad.length,JSON.stringify(res.bad.slice(0,8)));
    assert.deepEqual(res.bad,[]);
    for(const k in totals)totals[k]+=res.stat[k];
  }
  assert.equal(totals.weeks,106);assert.equal(totals.answers,308);
  assert.equal(totals.additional,13);assert.equal(totals.figures,19);
  console.log('Total',totals);
}
async function touch(h,p){
  const tap=s=>p.locator(s).first().tap();
  const shot=async key=>{if(process.env.LESSON_CAPTURE){await p.waitForTimeout(420);await p.screenshot({path:path.join(process.env.LESSON_CAPTURE,engine+'-'+key+'.png')});}};
  const go=async route=>{await h.go(p,'#/c/'+route,120);await p.waitForSelector('#subject-room');};
  const verify=async()=>{
    const screen=await p.evaluate(()=>{
      const nav=document.querySelector('.r-nav').getBoundingClientRect();
      const targets=[...document.querySelectorAll('.r-nav button')].map(b=>b.getBoundingClientRect()).filter(r=>r.width);
      return [document.documentElement.scrollWidth-innerWidth,nav.height,Math.min(...targets.map(r=>r.height))];
    });
    assert.ok(screen[0]<=1&&screen[1]<=115&&screen[2]>=43.9,screen.join(' / '));
  };
  await h.go(p,'#/c/accounting/term1/1');await p.waitForSelector('#week-one h1');
  for(const [cid,t,n,field] of [['economics','term1',4,'econ.reason'],['mathematics','term2',8,'math.steps'],['computing','term2',12,'comp.steps'],['english','term1',13,'answer'],['accounting','term1',13,'answer']]){
    console.log('touch',cid);
    await go(cid+'/'+t+'/'+n);await verify();
    assert.equal(await p.getAttribute('#subject-room','data-part'),'prep');
    await tap('#r-tabs [data-go=lab]');await verify();
    if(cid==='economics'){
      assert.match(await p.innerText('#r-scene'),/短缺\s*8/);
      await tap('[data-pick=limit][data-val="1"]');
      await p.locator('[data-sim=bound]').fill('4');
      assert.match(await p.innerText('#r-scene'),/过剩\s*8/);
      await shot('limits');
      await tap('.r-plot');await tap('[data-scale="1"]');
      assert.equal(await p.innerText('.r-zoom-tools output'),'200%');
      await tap('[data-close]');
    }
    if(cid==='english'){
      await tap('.r-meta [data-menu=map]');
      await tap('#r-modal [data-menu=supplement]');
      assert.equal(await p.locator('.r-outline-practice').count(),13);
      const task=p.locator('.r-outline-practice').nth(8);
      await task.locator('summary').first().tap();
      await task.locator('details summary').tap();
      assert.match(await task.innerText(),/Seat availability/);
      await tap('[data-close]');
    }
    if(cid==='computing'){
      await p.fill('[data-sim=order]','A03');
      for(const x of ['0','1','2.5','50','51','','23']){
        await p.fill('[data-sim=qty]',x);
        assert.equal(await p.getAttribute('.r-result','data-pass'),String(['1','50','23'].includes(x)));
      }
      await p.fill('[data-sim=order]','A01');
      assert.match(await p.innerText('.r-result'),/重复/);
      await shot('validation');
    }
    await tap('.r-meta [data-menu=map]');
    await p.locator('#r-modal details summary').nth(1).tap();
    await tap('#r-modal [data-go=pq-1]');
    await verify();
    await tap('[data-jump=write]');
    const target='[data-field="'+field+'"]';
    await p.fill(target,'复习 '+cid);await tap('[data-reveal]');
    await p.waitForSelector('.r-answer.r-prose');
    assert.ok((await p.innerText('.r-answer.r-prose')).length>12);
    if(cid==='mathematics')await shot('variance');
    await p.waitForTimeout(1480);
    await p.reload();await p.waitForSelector(target);
    assert.equal(await p.inputValue(target),'复习 '+cid);
    await tap('[data-jump=top]');await tap('[data-menu=directory]');
    await p.fill('#r-modal .r-find','课前思考');
    await tap('.r-mobile-list [data-go=pq-0]');
    await tap('.r-jump [data-go=pq-1]');
    assert.equal(await p.inputValue(target),'复习 '+cid);
  }
  await go('accounting/term1/3?item=page-1');
  await p.waitForFunction(()=>document.querySelector('.r-original')?.naturalWidth>0);
  await tap('.r-original');await p.waitForSelector('.r-zoom img');await tap('[data-close]');
  await go('mathematics/term1/5?item=ex-1');
  assert.equal(await p.locator('.r-prose svg').count(),0);
  await tap('[data-reveal]');await tap('.r-prose svg');await tap('[data-close]');
  await go('computing/term1/9?item=act-0');
  await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight/2));
  await verify();
  assert.ok(Math.abs(await p.locator('.r-nav').evaluate(el=>el.getBoundingClientRect().top))<2,'sticky controls');
  await tap('[data-jump=write]');
  const y=await p.locator('.r-pad').evaluate(e=>e.getBoundingClientRect().top);
  assert.ok(y>92&&y<650,'write target '+y);
  await tap('[data-jump=top]');
  await tap('[data-menu=directory]');await p.selectOption('[data-mobile-week]','#/c/computing/term2/12');
  await p.waitForSelector('#subject-room[data-course=computing] [data-go=prep][aria-pressed=true]');
  // The default after changing week is pre-class. Reopen the lab to check saved inputs.
  await tap('#r-tabs [data-go=lab]');
  await p.waitForSelector('[data-sim=qty]');assert.equal(await p.inputValue('[data-sim=qty]'),'23');
  console.log('touch navigation, controls, validation, draft restore and figure zoom OK');
}
(async()=>{
  const h=await setup(engine);
  try{
    await h.add('课内自测');
    const ctx=await h.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
      locale:'zh-CN',deviceScaleFactor:1,storageState:await h.context.storageState(),serviceWorkers:'block'});
    await ctx.route('**/*',r=>new URL(r.request().url()).origin===h.origin?r.continue():r.abort());
    const p=await ctx.newPage();p.setDefaultTimeout(6500);
    p.on('pageerror',e=>h.errors.push(e.message));
    if(process.argv[3]!=='sweep'){
      const tap=s=>p.locator(s).first().tap();
      await touch(h,p);
      await tap('.r-meta [data-menu=map]');
      await tap('#r-modal a[href^="#/flashcards"]');
      await p.waitForSelector('#fcBox');
      assert.match(await p.innerText('#fcBox'),/Term 2 \/ W12/);
      await tap('[data-fc-term=term1]');
      assert.match(await p.innerText('#fcBox'),/Term 1 \/ W1\b/);
      await h.go(p,'#/flashcards?course=mathematics&term=term2&week=1');
      await p.waitForSelector('#fcBox');
      assert.match(await p.innerText('#fcBox'),/Term 2 \/ W1\b/);
      await tap('[data-fc-term=term1]');
      assert.match(await p.innerText('#fcBox'),/Surds/);
      await h.go(p,'#/flashcards?course=computing&term=term1&week=5');
      await tap('#fcBox');
      assert.match(await p.innerText('#fcBox'),/七阶段/);
      console.log('flashcard routes & term isolation OK');
    }
    if(process.argv[3]!=='touch'){
      const q=await h.page();await h.go(q,'#/');await q.setViewportSize({width:320,height:780});await allWeeks(q);
    }
    assert.deepEqual(h.errors,[]);assert.deepEqual(h.fsFail,[]);
  }finally{await h.finish();}
})().catch(e=>{console.error(e);process.exitCode=1;});
