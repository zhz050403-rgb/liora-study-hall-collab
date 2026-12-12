const {setup}=require('./harness.cjs'),assert=require('node:assert/strict');
(async()=>{
 const {page,go,add,finish,reqs,errors,fsFail,context,origin}=await setup(process.argv[2]);
 const path='#/c/accounting/term1/1';
 const p=await page(), $=s=>p.locator(s).first();
 const state=async()=>await(await context.request.get(origin+'/__api/study')).json();
 const wait=()=>p.waitForFunction(()=>!LioraSession.slots().length,null,{timeout:11000});
 try {
 await add('体验同学');await go(p,path);await $('#week-one h1').waitFor();
 assert.equal(await $('#week-one h1').innerText(),'Introduction to accounting');
 const m=await p.evaluate(async()=>{
   const $=id=>document.getElementById(id);
   const rows=[],failed=[];
   for(let n=0;n<35;n++) {
     const page=$('week-one').dataset.pageKey;
     $('source').click();
     try{await $('sheet').querySelector('img').decode();}catch{failed.push(page)}
     $('dismiss').click();
     const rect=$('body').querySelector('h1').getBoundingClientRect();
     rows.push([page,$('body').querySelector('h1').innerText,rect.top,document.body.scrollWidth]);
     if (n<34) $('next').click();
   }
   return {rows,failed};
 });
 assert.equal(new Set(m.rows.map(x=>x[0])).size,35);assert.deepEqual(m.failed,[]);assert.ok(m.rows.every(r=>r[2]>55 && r[3]<=1440));
 console.log('PASS 35 页逐个翻页、原页解码、标题可见');
 await $('[data-unit="1"]').click();
 for(const [input,page] of [['第5页',5],['p.9',9],['第13页',13],['p13',13],['p.13',13],['会计循环',13],['Accounting cycle',13],['Source Documents',15],['U2 p15',15]]){
   await $('#q').fill(input);await $('#q').press('Enter');
   assert.equal(new URLSearchParams(p.url().split('?')[1]).get('page'),String(page),input);
 }
 await $('[data-method="paid"]').click();assert.match(await $('.dates .chosen').innerText(),/31 May/);
 await $('#q').fill('u1 p13');await $('#q').press('Enter');await $('[data-step="1"]').click();assert.match(await $('.note').innerText(),/收据/);
 await $('#language').click();assert.equal(await $('.cn').isVisible(),false);await $('#language').click();assert.equal(await $('.cn').isVisible(),true);
 await $('#pin').click();await $('#note').fill('课上问凭证');await p.reload();await $('#note').waitFor();assert.equal(await $('#note').inputValue(),'课上问凭证');
 await $('[data-item="ex-9"]').click();await $('#ans').fill('我的六阶段回答');await $('#reveal').click();await $('#again').click();await wait();
 const draft=(await state()).prepDrafts['accounting:term1:1'];
 assert.equal(draft.items['ex-9'].status,'unsure');assert.equal(draft.readNotes.u1p13,'课上问凭证');
 console.log('PASS 搜索、切语言、交互图、疑问笔记刷新、作答再练');
 await $('.ed-brand').click();await $('.ed-hero-actions a').waitFor();assert.match(await $('.ed-hero-actions a').getAttribute('href'),/item=ex-9/);
 await $('.ed-hero-actions a').click();await $('#ans').waitFor();assert.equal(await $('#ans').inputValue(),'我的六阶段回答');
 await $('#list').click();await $('[data-retry="ex-9"]').click();assert.equal(await $('.answer').count(),0);
 await $('#reveal').click();await $('#clear').click();await $('#weekMenu').click();await $('[data-check="t0"]').check();await $('[data-check="bc5"]').check();
 await $('#dismiss').click();await wait();
 await $('#links a[href*="mode=prep"]').click();await $('[data-pstep="3"]').click();await $('[data-qidx="9"]').click();assert.equal(await $('#prepAnsMain').inputValue(),'我的六阶段回答');
 assert.equal(await $('[data-jrow]').count(),0);await $('[data-qidx="11"]').click();assert.ok(await $('[data-jrow]').count());
 await $('[data-qidx="30"]').click();assert.match(await $('#prepAnsBox').textContent(),/漏记/);
 await $('.week-switch a').click();await $('#links a[href*="view=classic"]').click();
 await $('[data-task-key]').waitFor({state:'attached'});assert.ok(await $('[data-task-key]').isChecked());
 const order=await p.locator('[data-bc-done]').evaluateAll(es=>es.map(el=>el.dataset.bcDone.split(':').at(-1)));
 assert.deepEqual(order.slice(0,6),['bc0','bc1','bc2','bc5','bc3','bc4']);
 assert.match(await $('[data-bc-done$="bc5"]').textContent(),/已搞懂/);
 console.log('PASS 首页续学、预习题同键互通、概念与任务、三个专项答案和分录控件');
 await go(p,path+'?unit=1&page=13');await $('#links [data-action="all"]').click();
 assert.equal(await p.locator('#sheet [data-item]').count(),33);
 await $('#dismiss').click();
 const all=await p.evaluate(()=>{
  const buttons=()=>document.querySelectorAll('#sheet [data-item]');
  const seen=[];
  for(let i=0;i<33;i++){
    document.querySelector('#links [data-action="all"]').click();
    const item=buttons()[i];const id=item.dataset.item;item.click();
    document.getElementById('reveal')?.click();
    seen.push([id,document.querySelector('.answer').innerText.length,document.querySelector('.prompt').innerText.length]);
  }
  return seen;
 });
 assert.equal(new Set(all.map(x=>x[0])).size,33);assert.ok(all.every(x=>x[1]>5&&x[2]>5));
 await wait();
 console.log('PASS 原 33 题逐一打开、核对参考答案');
 await p.setViewportSize({width:390,height:844});
 await $('#open').click();await $('#q').fill('u1 p13');await $('#q').press('Enter');await $('[data-mode=class]').click();await $('#source').click();await $('#sheet img').evaluate(i=>i.decode());await $('#dismiss').click();
 for(const [width,height] of [[320,720],[390,844],[768,1024],[1024,768],[1440,900]]){
   await p.setViewportSize({width,height});const r=await p.evaluate(()=>{
    document.getElementById('open').click();document.querySelector('[data-unit="1"]').click();
    const bad=[];for(let i=0;i<35;i++){
      const h=document.querySelector('#week-one h1').getBoundingClientRect();
      if (h.top<45||h.bottom>innerHeight||document.body.scrollWidth>innerWidth+1) bad.push([i+1,h.top,h.bottom,document.body.scrollWidth]);
      if (i<34)document.getElementById('next').click();
    }
    return bad;
   });
   assert.deepEqual(r,[],width+'px overflow');
 }
 assert.deepEqual(errors,[]); assert.deepEqual(fsFail,[]);console.log('PASS 5 个视口 × 35 个讲义页，没有横溢、首屏标题遮挡与页面异常');
 } catch(e) { console.log('url',p.url().split('#')[1]);console.error(e,errors.slice(-6),reqs.slice(-4));process.exitCode=1; }
 finally{await finish()}
})()
