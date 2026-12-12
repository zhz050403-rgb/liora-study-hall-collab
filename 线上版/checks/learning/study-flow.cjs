// Learning route regression. Local Worker, synthetic learner, no external traffic.
const assert = require('node:assert/strict');
const { setup } = require('./harness.cjs');
(async () => {
  const h = await setup(process.argv[2]);
  try {
    await h.add('随堂练习');
    const p = await h.page();
    const first = s => p.locator(s).first();
    const click = s => first(s).click();
    await p.setViewportSize({width:390,height:780});
    await h.go(p,'#/c/mathematics/term1/5?item=sec-0');
    await p.waitForSelector('#subject-room');
    const keys = await p.evaluate(async () => {
      const c = await (await fetch('/data-chunks/courses/mathematics.json')).json();
      const m = await LioraCourseRoom.load('mathematics');
      const t = c.terms[0],w = t.weeks.find(x=>x.num===5);
      return LioraCourseRoom.compile(c,t,w,m['term1:5']).sections.filter(s=>s.tasks.length>1).map(s=>[s.id,...s.tasks]);
    });
    assert.ok(keys.length);
    const [section,a,b] = keys[0];
    await click('[data-menu=directory]');
    await click('.r-mobile-list [data-go="'+section+'"]');
    assert.equal(await first('.r-inline-start').getAttribute('data-go'),a);
    const scroll = await p.evaluate(()=>{window.scrollTo(0,420);return window.scrollY;});
    assert.ok(scroll>100);
    await click('#r-tabs [data-go="'+a+'"]');
    await p.fill('[data-field="math.steps"]','检查真数大于零');
    await click('[data-status="solved"]');
    await click('.r-return');
    assert.ok(Math.abs(await p.evaluate(()=>scrollY)-scroll)<5,'restore lecture position');
    assert.equal(await first('.r-inline-start').getAttribute('data-go'),b);
    assert.match(await first('.r-inline-practice').innerText(),/1\s*\/\s*\d+/);
    await click('.r-inline-start');
    await click('[data-reveal]');
    await click('[data-status="unsure"]');
    await click('#r-revisit');
    assert.equal(await p.locator('#r-modal .r-progress progress').count(),2);
    assert.equal(await p.locator('#r-modal [data-go="'+b+'"]').count(),1);
    await click('#r-modal [data-go="'+b+'"]');
    assert.equal(await p.locator('.r-answer.r-prose').count(),0,'retry with answer hidden');
    await click('[data-menu=directory]');
    await click('.r-mobile-list [data-go="'+a+'"]');
    assert.equal(await p.inputValue('[data-field="math.steps"]'),'检查真数大于零');
    // The last section leads to practice, with the subject lab between them. Original slides remain available.
    await h.go(p,'#/c/accounting/term1/3');
    await p.waitForSelector('#subject-room');
    await p.setViewportSize({width:1280,height:850});
    await p.locator('#r-list [data-go^="sec-"]').last().click();
    await click('.r-pager button.r-solid');
    assert.equal(await first('#subject-room').getAttribute('data-part'),'lab');
    await click('.r-pager button.r-solid');
    assert.equal(await first('#subject-room').getAttribute('data-part'),'practice');
    await click('#r-list [data-go="page-1"]');
    await p.waitForFunction(()=>document.querySelector('img.r-original')?.naturalWidth>0);
    assert.deepEqual(h.errors,[]);
    assert.deepEqual(h.blocked,[]);
    assert.deepEqual(h.fsFail,[]);
    console.log('PASS lecture position, linked practice, saved answer, no duplicate retry, slide access');
  } finally { await h.finish(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
