// Real desktop browser, loopback Worker, disposable accounts. No personal data.
const {setup}=require('./harness.cjs');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chrome';
const accounting='#/c/accounting/term1/';
const lesson=accounting+'2?part=read&item=sec-1';
const card=cid=>'.ed-home-prep-item:has([data-prepsel="'+cid+'"])';
const enter=cid=>card(cid)+' .ed-enter-week';
const answer='The gross profit is 8.';
const note='An expense reduces equity.';
async function run() {
  const h=await setup(engine);
  try {
    await h.add('电脑验收同学');
    let p=await h.page();
    const one=sel=>p.locator(sel).first();
    const click=sel=>one(sel).click();
    const idle=()=>p.waitForFunction(()=>!window.LioraSession.slots().length,null,{timeout:12000});
    const check=async hash=>{
      await one('[data-page-key^="'+hash+'?"]').waitFor();
      assert.equal(await one('.acc-week,#r-week').inputValue(),hash);
      assert.ok(await one('.desktop-weeks').isVisible());
    };
    const home=async()=>{
      await h.go(p,'#/',90);
      await one(enter('accounting')).waitFor();
    };
    await h.go(p,'#/courses',80);
    await p.evaluate(()=>window.LioraSession.post('/__api/study/mistakes',{prompt:'Next review is scheduled.'}));
    await p.setViewportSize({width:1024,height:720});
    await home();
    assert.match(await one('.ed-hero p').textContent(),/今日暂无待复习错题/);
    assert.ok(await one('.ed-course-tools #lh-dock').isVisible());
    const hit=await p.evaluate(()=>[...document.querySelectorAll('.ed-course-actions a')].filter(a=>{
      const b=a.getBoundingClientRect();
      return a.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
    }).length);
    assert.equal(hit,10);
    await click('.ed-course-card[href*="/accounting/"]');
    await check(accounting+1);
    assert.equal(await p.locator('body > #lh-dock').count(),1);
    await one('#ans').fill(answer);
    const start=await one('#week-one').getAttribute('data-page-key');
    await one('#ans').press('ArrowRight');
    await p.evaluate(()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'ArrowRight',metaKey:true})));
    assert.equal(await one('#week-one').getAttribute('data-page-key'),start);
    const next=()=>click('.desktop-weeks a[aria-label^="下一周"]');
    await next();await check(accounting+2);
    await p.goBack();await check(accounting+1);
    assert.equal(await one('#ans').inputValue(),answer);
    await p.goForward();await check(accounting+2);
    await p.selectOption('#r-week',accounting+5);
    await check(accounting+5);await next();await check(accounting+7);await next();await check(accounting+6);
    await p.selectOption('#r-week',accounting+2);await check(accounting+2);
    await click('#r-list [data-go="sec-1"]');
    await one('[data-page-key="'+lesson+'"]').waitFor();
    if (!await one('[data-note]').isVisible()) await click('details:has([data-note]) summary');
    await one('[data-note]').fill(note);
    // Close before the save timer fires. The local queue must survive.
    await p.close();
    p=await h.page();
    await home();
    assert.equal(await one(enter('accounting')).getAttribute('href'),lesson);
    await click(enter('accounting'));
    await one('[data-page-key="'+lesson+'"]').waitFor();
    assert.equal(await one('[data-note]').inputValue(),note);
    await idle();
    await click('.ed-brand');
    await p.selectOption('[data-prepsel=mathematics]','mathematics:term2:3');
    await click(enter('mathematics'));
    await check('#/c/mathematics/term2/3');
    await click('.r-focus-link');
    const math=await one('#subject-room').getAttribute('data-page-key');
    await click('.ed-brand');
    const both=async()=>{
      assert.equal(await one('.ed-hero-actions a').getAttribute('href'),math);
      for (const [cid,hash] of [['mathematics',math],['accounting',lesson]]) {
        assert.equal(await one(enter(cid)).getAttribute('href'),hash);
        assert.equal(await one('.ed-course-card[href*="/'+cid+'/"]').getAttribute('href'),hash);
        assert.equal(await one(card(cid)+' select').inputValue(),hash.split('?')[0].slice(4).replaceAll('/',':'));
      }
    };
    await both();await idle();await p.close();
    // No local cache in this browser. Only carry the test login cookie.
    const ctx=await h.browser.newContext({viewport:{width:1366,height:768},
      storageState:{cookies:await h.context.cookies(),origins:[]},serviceWorkers:'block'});
    await ctx.route('**/*',r=>new URL(r.request().url()).origin===h.origin?r.continue():r.abort());
    p=await ctx.newPage();
    p.setDefaultTimeout(7000);
    p.on('pageerror',e=>h.errors.push(e.message));
    await home();await both();
    await click(enter('accounting'));
    await one('[data-page-key="'+lesson+'"]').waitFor();
    await p.reload();await one('[data-page-key="'+lesson+'"]').waitFor();
    assert.equal(await one('[data-note]').inputValue(),note);
    await idle();await ctx.close();
    await h.add('新同学电脑验收');
    p=await h.page();await home();
    assert.equal(await p.locator('.ed-enter-week[data-resume=true],.ed-card-resume').count(),0);
    await click('.ed-course-card[href*="/accounting/"]');await check(accounting+1);
    assert.equal(await one('#ans').inputValue(),'');
    assert.deepEqual(h.errors,[]);
    console.log('PASS desktop navigation, shortcuts, immediate close, per-course resume, cold reload and isolation',engine);
  } finally { await h.finish(); }
}
run().catch(e=>{console.error(e);process.exitCode=1});
