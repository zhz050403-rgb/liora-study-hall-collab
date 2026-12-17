// Local only: two synthetic learners, in-memory Worker KV, browser traffic confined to loopback.
const {setup}=require('./harness.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pub=path.resolve(__dirname,'../../public');
async function sweep(p){
 let total=0,reading=0,problems=0,activities=0,images=0;
 const invalid=[];
 const dimensions=[320,390,768,1440];
 for(const cid of ['economics','mathematics','computing','english','accounting','extracurricular']){
  const c=require(path.join(pub,'data-chunks/courses/'+cid+'.json'));
  const models=cid==='extracurricular'?null:require(path.join(pub,'data-chunks/rooms/'+cid+'.json'));
  for(const t of c.terms)for(const w of t.weeks){
    if(cid==='accounting'&&w.num===1)continue;
    const key=t.id+':'+w.num;
    if(models)assert.ok(models[key],key);
    const m=models?.[key];
    for(const r of [...m?.refs||[],...w.onlineSources||[],...(m?.slides||[]).map(path=>({path}))]){
      if(!fs.existsSync(path.join(pub,r.path)))invalid.push([cid,key,r.path.slice(0,65)]);
    }
    images+=m?.slides?.length||0;
  }
  for(const width of dimensions){
    await p.setViewportSize({width,height:900});
    const res=await p.evaluate(({c,models,width})=>{
      const host=document.getElementById('app'),bad=[],C=window.LioraCourseRoom;
      let n=0,parts=0,q=0,act=0;
      const io={hash:'',done:()=>false,weekDone:()=>false,visit(){},save(){},set(){}};
      for(const t of c.terms)for(const w of t.weeks){
        if(c.id==='accounting'&&w.num===1)continue;
        const k=t.id+':'+w.num;
        const model=models?models[k]:C.caseModel(w);
        const data={course:c,term:t,week:w,model};
        const end=C.mount(host,data,io);
        const $=s=>host.querySelector(s);
        function check(id) {
          const overflow=host.scrollWidth-host.clientWidth;
          if(overflow>2)bad.push([k,width,id,'overflow',overflow]);
          // An undefined slope is a valid mathematical answer. Keep detecting missing values elsewhere.
          const content=$('#roomText')?.innerText;
          const visible=c.id==='mathematics'?content?.replace(/\b(?:slope is undefined|undefined slope)\b/g,''):content;
          if(!visible||/NaN|undefined|\[object Object\]/.test(visible))bad.push([k,width,id,'text']);
          if($('#roomText .katex-error'))bad.push([k,width,id,'math']);
        }
        check('prep');
        if(width===320&&models){
          const link=$('.r-opening .r-focus-link'),target=model.opening?.target;
          if(!link||!target||link.dataset.go!==target)bad.push([k,'opening target']);
          else {
            link.click();
            if(!$('#subject-room').dataset.pageKey.endsWith('&item='+target))bad.push([k,'opening navigation']);
            check('opening '+target);
            $('#r-tabs [data-go=prep]').click();
          }
        }
        if(!$('#r-tabs button:first-child[aria-pressed=true][data-go=prep]'))bad.push([k,'first stage']);
        $('#r-tabs [data-go=lab]').click();
        check('lab');n++;
        if(width===320){
          const a=C.compile(c,t,w,model);
          const set=[a.intro,...a.sections,...a.concepts,...a.slidePages,...a.texts,...a.exercises];
          if(set.length!==new Set(set.map(x=>x.id)).size)bad.push([k,'duplicate ID']);
          if(a.sections.some(v=>v.tasks.some(id=>!set.some(it=>it.id===id))))bad.push([k,'broken link']);
          parts+=a.sections.length;q+=a.exercises.length;
          const acts=a.exercises.filter(v=>v.it.kind==='computing-act');
          act+=acts.length;
          if(c.id==='computing'&&k==='term1:9'&&acts.length!==8)bad.push([k,'activity grouping']);
          if(c.id==='english'&&k==='term1:9'&&a.bundle.readings.filter(v=>v.id.startsWith('r-text-')).length!==3)bad.push([k,'reading']);
          for(const b of host.querySelectorAll('[data-pick]')){b.click();check('option');}
          for(const slider of host.querySelectorAll('[type=range]')){
            for(const val of [slider.min,slider.max]){slider.value=val;slider.dispatchEvent(new Event('input',{bubbles:true}));check('slider');}
          }
          $('[data-reveal]').click();check('answer');
          for(const it of [a.sections[1]||a.sections[0],a.concepts[0],a.exercises[0]].filter(Boolean)){
            $('#r-list [data-go="'+it.id+'"]').click();check(it.id);
            if(it.it){$('[data-reveal]').click();check(it.id+'-answer');}
          }
        }
        end();
      }
      host.innerHTML='';return {n,parts,q,act,bad};
    },{c,models,width});
    if(width===320){total+=res.n;reading+=res.parts;problems+=res.q;activities+=res.act;}
    if(res.bad.length)invalid.push([cid,width,res.bad.length,res.bad.slice(0,8)]);
  }
 }
 console.log({total,reading,problems,activities,images,dimensions},JSON.stringify(invalid).slice(0,1200));
 assert.equal(total,118);assert.equal(images,122);assert.equal(invalid.length,0);
}
async function interactions(h,p) {
 const go=async val=>{await h.go(p,'#/c/'+val,100);await p.waitForSelector('#subject-room');if(!val.includes('?'))await p.locator('#r-tabs [data-go=lab]').click();};
 const click=s=>p.locator(s).first().click(), field=k=>'[data-field="'+k+'"]';
 const read=()=>p.locator('#roomText').innerText();
 await go('economics/term1/3');
 await p.selectOption('[data-sim=prediction]','1');assert.match(await p.innerText('#r-predict'),/正确/);
 await click('[data-val="1"]');assert.match(await read(),/5 → 6/);
 await p.fill(field('answer'),'先判断顾客的需求');
 await click('[data-status=unsure]');await click('[data-reveal]');
 await click('#r-list [data-go="sec-2"]');await click('#r-notes summary');await p.fill('[data-note]','重看右移的原因');
 await click('[data-read=watch]');await click('#r-revisit');assert.equal(await p.locator('#r-modal .r-row').count(),3);
 await click('[data-close]');await click('#r-list [data-go="ex-0"]');
 await p.fill(field('econ.shift'),'需求增加');await p.fill(field('econ.reason'),'音乐节');
 await click('[data-reveal]');await click('[data-status="solved"]');
 await click('#weekMenu');await click('#r-modal input[data-tick]');await click('[data-close]');
 await p.waitForTimeout(1450);
 await p.reload();await p.waitForSelector('#subject-room');
 assert.equal(await p.inputValue(field('econ.shift')),'需求增加');assert.equal(await p.inputValue(field('econ.reason')),'音乐节');
 await click('#r-list [data-go=lab]');
 assert.equal(await p.inputValue(field('answer')),'先判断顾客的需求');
 assert.match(await read(),/5 → 6/);
 await click('#r-list [data-go="sec-2"]');assert.equal(await p.inputValue('[data-note]'),'重看右移的原因');
 await p.evaluate(()=>{
   const node=document.querySelector('#roomText h1'),range=document.createRange();
   range.selectNodeContents(node);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
   node.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));
 });
 await click('[data-hl-pick]');await p.waitForSelector('#roomText mark.lh-hl');
 await h.go(p,'#/annotations');await click('[data-an-jump]');await p.waitForSelector('#roomText mark.lh-hl');
 assert.match(p.url(),/item=sec-2/);
 await click('#weekMenu');assert.equal(await p.locator('#r-modal input[data-tick]').first().isChecked(),true);await click('[data-close]');
 // Classic reading must also react to selection changes without a mouseup.
 await h.go(p,'#/c/economics/term1x/10?view=classic');
 await p.waitForSelector('#edNoteBody p',{state:'attached'});
 await p.evaluate(()=>{
   const el=document.querySelector('#edNoteBody p');
   for(let d=el.closest('details');d;d=d.parentElement.closest('details'))d.open=true;
   el.scrollIntoView({block:'center',behavior:'instant'});
   getSelection().selectAllChildren(el);
 });
 await click('[data-hl-pick=green]');
 await p.waitForSelector('#edNoteBody mark.lh-hl-green');
 await p.reload();
 await p.waitForSelector('#edNoteBody mark.lh-hl-green',{state:'attached'});
 await go('mathematics/term1/7');
 for(const [v,ok] of [['0/0',false],['3',false],['8/2',true]]){
   await p.fill('[data-sim=result]',v);await click('[data-validate]');
   assert.equal((await p.innerText('#r-feedback')).includes('✓'),ok);
 }
 await go('accounting/term1/3');
 await p.selectOption('[data-sim=debit]','Cash at Bank');await p.selectOption('[data-sim=credit]','Office Equipment');
 for(const f of ['dr','cr'])await p.fill('[data-sim='+f+']','1200');
 await click('[data-validate]');assert.doesNotMatch(await p.innerText('#r-feedback'),/✓/);
 await p.selectOption('[data-sim=credit]','Cash at Bank');await p.selectOption('[data-sim=debit]','Office Equipment');
 await click('[data-validate]');assert.match(await p.innerText('#r-feedback'),/✓/);
 await click('#r-list [data-go=page-1]');await p.waitForFunction(()=>document.querySelector('img.r-original')?.naturalWidth>0);
 await click('#r-list [data-go=sec-1]');await click('[data-go=page-3].r-doc-link');
 assert.match(await read(),/本段导读/);await click('.r-prose [data-go=sec-1]');assert.match(await read(),/普通日记账/);
 await go('english/term1/9');
 await click('[data-val="2"]');assert.match(await read(),/Infrastructure/);
 await click('[data-blind]');assert.equal(await p.locator('#r-scene').isVisible(),false);
 await p.fill(field('answer'),'Food and water');assert.equal(await p.innerText('#r-words'),'3 words');
 await click('#r-list [data-go=task-0]');assert.match(await read(),/名词短语/);
 assert.equal(await p.locator('.r-prose.r-answer').count(),0);
 await h.go(p,'#/c/english/term1/9?mode=prep');
 await click('[data-pstep="2"]');await p.waitForFunction(()=>document.body.innerText.includes('Water · 水资源'));
 assert.match(await p.innerText('body'),/Food & ecosystems/);assert.match(await p.innerText('body'),/Infrastructure & health/);
 await go('english/term1/2');await click('[data-speak]');assert.equal(await p.isVisible('#r-scene'),false);
 await click('[data-speak]');assert.match(await read(),/再练 60 秒/);
 await go('computing/term1/9');
 await p.evaluate(()=>LioraStudyApi.savePrep('computing:term1:9',{items:{'act-1':{comp:{steps:'以前的一条记录'},status:'unsure'}}},true));
 await p.waitForTimeout(750);
 await p.reload();await p.waitForSelector('#subject-room');
 await click('#r-list [data-go=act-1]');assert.equal(await p.inputValue(field('comp.steps')),'以前的一条记录');
 await click('#r-list [data-go=act-0]');await click('#roomText input[data-tick]');
 await click('#r-list [data-go=sec-0]');assert.equal(await p.locator('#roomText input[data-tick]').first().isChecked(),true);
 await p.setViewportSize({width:390,height:844});
 await click('[data-menu=directory]');await p.fill('dialog .r-find','Bunbury');await click('.r-mobile-list button');assert.match(await read(),/Bunbury/);
 await go('economics/term1/3?part=lab&item=lab');
 await p.waitForTimeout(1000);
 const resp=await h.context.request.get(h.origin+'/data-chunks/courses/extracurricular.json');assert.equal(resp.status(),403);
 await p.close();
 await h.add('新同学');const q=await h.page();await h.go(q,'#/c/economics/term1/3');await q.waitForSelector('#subject-room');
 assert.equal(await q.getAttribute('#subject-room','data-part'),'prep');
 await q.locator('#r-tabs [data-go=lab]').click();
 assert.equal(await q.inputValue(field('answer')),'');assert.equal(await q.innerText('#r-revisit'),'待复习 0');
 // Seed a permitted local fixture in this harness only. No real accounts or cloud credentials.
 const registry=JSON.parse(h.map.get('users:registry'));
 registry.find(u=>u.username==='新同学').perms.extra=true;
 h.map.set('users:registry',JSON.stringify(registry));
 await h.go(q,'#/c/extracurricular/modules/1');await q.waitForSelector('#subject-room');
 await q.locator('#r-list [data-go=sec-2]').click();
 await q.waitForFunction(()=>Array.from(document.querySelectorAll('#roomText img')).some(i=>i.naturalWidth>0));
 console.log('drafts, charts, slide, prompts, highlights, old steps, account and module boundaries OK');
}
(async()=>{
 const h=await setup(process.argv[2]);try {
   const p=await h.page();await h.add('体验同学');await h.go(p,'#/');
   if(process.argv[3]==='sweep')await sweep(p);else await interactions(h,p);
   console.log('page errors',h.errors.slice(0,4),'missing',h.fsFail.slice(0,4),'blocked',h.blocked.slice(0,3));
   assert.deepEqual(h.errors,[]);assert.deepEqual(h.fsFail,[]);assert.deepEqual(h.blocked,[]);
 }finally{await h.finish();}
})().catch(err=>{console.error(err);process.exitCode=1;});
