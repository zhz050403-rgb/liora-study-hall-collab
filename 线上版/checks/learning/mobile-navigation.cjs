// Authenticated loopback Worker, disposable accounts, real touch events and hash history.
const {setup}=require('./harness.cjs');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'webkit';
const base='#/c/accounting/term1/';
async function run(){
  const h=await setup(engine);
  try {
    await h.add('切课回归同学');
    const ctx=await h.browser.newContext({viewport:{width:390,height:844},locale:'zh-CN',
      hasTouch:true,isMobile:true,storageState:await h.context.storageState(),serviceWorkers:'block'});
    await ctx.route('**/*',r=>new URL(r.request().url()).origin===h.origin?r.continue():r.abort());
    const p=await ctx.newPage();
    p.setDefaultTimeout(7000);
    const warnings=[];
    p.on('pageerror',e=>h.errors.push(e.message));
    p.on('console',m=>{if(/Excessive navigation|history\.(push|replace)State.*more than|throttling navigation/i.test(m.text()))warnings.push(m.text());});
    const one=s=>p.locator(s).first(),tap=s=>one(s).tap();
    const bar='.course-weekbar',pick=to=>p.selectOption(bar+' select',to);
    const wait=async hash=>{
      await one('#app [data-page-key^="'+hash+'?"]').waitFor();
      assert.equal(await one(bar+' select').inputValue(),hash);
      assert.ok(await p.evaluate(()=>!document.querySelector('dialog[open]')&&document.body.scrollWidth<=innerWidth+1));
    };
    const next=()=>tap(bar+' a[aria-label^="下一周"]');
    const prev=()=>tap(bar+' a[aria-label^="上一周"]');
    const current=async path=>p.waitForFunction(x=>location.hash.split('?')[0]===x,path);
    const quick=cid=>tap('.home-subjects [href^="#/c/'+cid+'/"]');
    await h.go(p,'#/',120);
    await quick('accounting');await wait(base+1);
    await one('#ans').fill('收了20，毛利8');
    await next();await wait(base+2);
    await p.goBack();await wait(base+1);
    assert.equal(await one('#ans').inputValue(),'收了20，毛利8');
    await p.goForward();await wait(base+2);
    await pick(base+5);await wait(base+5);
    await next();await wait(base+7);
    await next();await wait(base+6);
    await prev();await wait(base+7);
    await tap('[data-menu=directory]');
    await p.selectOption('[data-mobile-week]',base+1);
    await wait(base+1);
    assert.equal(await one('#ans').inputValue(),'收了20，毛利8');
    await tap(bar+' .week-return');
    await tap('.ed-course-card[href^="#/c/computing/"]');
    await wait('#/c/computing/term1/1');
    await pick('#/c/computing/term1/13');
    await wait('#/c/computing/term1/13');await next();
    await wait('#/c/computing/term2/1');
    await tap('.r-focus-link');
    const saved=await one('#subject-room').getAttribute('data-page-key');
    await tap('.ed-brand');
    await one('.ed-hero-actions a').waitFor();
    assert.equal(await one('.ed-hero-actions a').getAttribute('href'),saved);
    await tap('.ed-hero-actions a');
    await one('#subject-room[data-page-key="'+saved+'"]').waitFor();
    await tap('.ed-brand');
    const pre='[data-prepsel=mathematics]';
    await one('#edNewTask').fill('复习待办，尚未添加');
    await p.selectOption(pre,'mathematics:term2:3');
    assert.equal(await one('#edNewTask').inputValue(),'复习待办，尚未添加');
    await tap('.ed-home-prep-item:has('+pre+') a');
    await one('[data-pstep]').waitFor();
    assert.equal(await one(bar+' select').inputValue(),'#/c/mathematics/term2/3?mode=prep');
    await next();await p.waitForFunction(()=>location.hash.endsWith('/4?mode=prep')&&document.querySelector('[data-pstep]'));
    await tap('.ed-brand');
    await quick('economics');await wait('#/c/economics/term1/1');
    await tap('.week-quick a[href$="view=classic"]');
    await one('.ed-main-col').waitFor();
    await next();await p.waitForFunction(()=>location.hash.endsWith('/2?view=classic')&&document.querySelector('.ed-main-col'));
    console.log('PASS phone home, picker, syllabus order, back/forward, answer, resume, terms, preview and classic');
    // A pending request must not hold up a later choice, even if we return to A.
    let release,signal,calls=0;
    const gate=new Promise(r=>release=r),began=new Promise(r=>signal=r);
    const first='**/weeks/english/term1-1.json*';
    await p.route(first,async r=>{
      if(++calls!==1)return r.continue();
      signal();await gate;await r.fulfill({status:503}).catch(()=>{});
    });
    await tap('.ed-brand');await quick('english');
    await Promise.race([began,p.waitForTimeout(3000).then(()=>{throw Error('no first request')})]);
    await one('.course-opening select').waitFor();
    await pick('#/c/english/term1/2');await wait('#/c/english/term1/2');
    await prev();await wait('#/c/english/term1/1');
    release();await p.waitForTimeout(650);await wait('#/c/english/term1/1');
    assert.equal(calls,2);
    assert.ok(!h.reqs.some(r=>r.url.endsWith('courses/english.json')));
    console.log('PASS stalled A → B → A, old response and retry suppressed');
    await p.setViewportSize({width:320,height:720});
    await pick('#/c/english/term1/8');await wait('#/c/english/term1/8');
    const hit=await p.locator(bar+' :is(a,select)').evaluateAll(els=>els.map(e=>e.getBoundingClientRect()).every(b=>b.width>=44&&b.height>=44&&b.x>=0&&b.right<=innerWidth+1));
    assert.ok(hit,'mobile tap targets');
    // An engine can also reject an individual address write. The reader must
    // remain usable, and its delayed retry must not overwrite the next week.
    await p.waitForTimeout(320);
    await p.evaluate(()=>{
      const write=history.replaceState.bind(history);
      history.replaceState=()=>{
        history.replaceState=write;
        window.testRefused=true;
        throw new DOMException('simulated busy history','SecurityError');
      };
    });
    await tap('.r-focus-link');
    await p.waitForFunction(()=>window.testRefused);
    await next();await wait('#/c/english/term1/9');
    await p.waitForTimeout(1100);await current('#/c/english/term1/9');
    await prev();await wait('#/c/english/term1/8');
    console.log('PASS interrupted address writes cannot restore an old week');
    // Reproduce the original 101st change with the native hash, no pacing.
    await p.reload();await wait('#/c/english/term1/8');
    const weeks=await p.evaluate(async()=>{
      const list=(await LioraStore.loadIndex()).courses.filter(c=>!c.extra&&!c.placeholder);
      return list.flatMap(c=>c.terms.flatMap(t=>t.weeks.map(w=>'#/c/'+c.id+'/'+t.id+'/'+w.num)));
    });
    for(const hash of weeks){
      await p.evaluate(k=>{location.hash=k;},hash);
      await one('[data-page-key^="'+hash+'?"]').waitFor();
      await p.evaluate(()=>document.querySelector('.r-opening .r-focus-link')?.click());
    }
    assert.equal(weeks.length,107);
    await current(weeks.at(-1));
    console.log('PASS all 107 consecutive native week changes and lesson jumps');
    // A longer burst through real controls. Each selection must render with
    // its own picker, page key and resume target before the next selection.
    await p.reload();await wait(weeks.at(-1));
    const last=await p.evaluate(async()=>{
      const seen=[];
      for(let i=0;i<225;i++){
        const key='#/c/english/term1/'+(i%3+6);
        const ready=new Promise((ok,fail)=>{
          const timer=setTimeout(()=>{obs.disconnect();fail(Error('stuck at '+i+' '+key));},2800);
          const obs=new MutationObserver(()=>{
            if(document.querySelector('#subject-room')?.dataset.pageKey.startsWith(key+'?')){
              clearTimeout(timer);obs.disconnect();ok();
            }
          });
          obs.observe(document.querySelector('#app'),{childList:true,subtree:true});
        });
        const sel=document.querySelector('.course-weekbar select');
        sel.value=key;sel.dispatchEvent(new Event('change',{bubbles:true}));
        await ready;
        const root=document.querySelector('#subject-room');
        if(i%2)root.querySelector('.r-focus-link').click();
        if(!root.dataset.pageKey.startsWith(key+'?')||LioraStore.getLastVisit().hash!==root.dataset.pageKey||
           document.querySelector('.course-weekbar select').value!==key)throw Error('drift '+i);
        seen.push(root.dataset.pageKey);
      }
      return seen.at(-1);
    });
    await p.waitForFunction(key=>location.hash===key,last,{timeout:14000});
    await p.reload();await one('[data-page-key="'+last+'"]').waitFor();
    assert.deepEqual(warnings,[]);assert.deepEqual(h.errors,[]);assert.deepEqual(h.blocked,[]);
    console.log('PASS 225 uninterrupted picker changes, address and resume match after reload');
    await ctx.close();
  }finally{await h.finish();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
