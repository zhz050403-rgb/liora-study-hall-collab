// Exercise the same Worker routes as production with in-memory users and local assets.
const assert=require('node:assert/strict');
const {setup}=require('./harness.cjs');
async function test(){
  const h=await setup(process.argv[2]);
  try{
    await h.add('访问测试同学');
    const p=await h.page();
    const el=s=>p.locator(s).first();
    const viewport=width=>p.setViewportSize({width,height:844});
    const jump=hash=>p.evaluate(hash=>location.hash=hash,hash);
    const check=async()=>{
      const bad=await p.evaluate(()=>{
        const menu=document.querySelector('.week-quick');
        const failed=[];
        if(document.body.scrollWidth>innerWidth+2)failed.push('page width');
        if(!menu || menu.getBoundingClientRect().bottom>innerHeight*0.65)failed.push('menu too low');
        for(const e of menu?.children||[]){
          const box=e.getBoundingClientRect();
          if(box.left<0||box.right>innerWidth+1||box.height<35||e.scrollWidth>box.width+1)failed.push(e.textContent);
        }
        return failed;
      });
      assert.deepEqual(bad,[]);
    };
    const week='#/c/accounting/term1/2?part=read&item=sec-1';
    await viewport(390);await h.go(p,'#/courses',80);
    let requests=0;
    await p.route('**/weeks/accounting/term1-1.json*',r=>++requests===1?r.abort('failed'):r.continue());
    await el('a.ed-course-card[href*="/accounting/"]').click();
    await el('#week-one #ans').waitFor();
    assert.equal(requests,2);
    assert.ok(!h.reqs.some(r=>r.url.endsWith('courses/accounting.json')));
    assert.match(await el('#body').innerText(),/\$20/);
    assert.match(await el('#body').innerText(),/销货成本/);
    assert.equal(await p.locator('#body .answer').count(),0);
    await check();
    await el('#reveal').click();assert.match(await el('#body .ans-body').innerText(),/\$8/);
    await el('#body [data-teach]').click();
    assert.match(await el('#eyepage').innerText(),/04/);
    await el('#links [data-action=concepts]').click();
    assert.equal(await p.locator('#sheet .week-focus').count(),6);
    await el('#sheet [data-teach=u1p13]').click();
    assert.match(await el('#eyepage').innerText(),/13/);
    await jump(week);
    await el('#roomText .lesson-concept').waitFor();
    assert.equal(await p.locator('#roomText .lesson-concept .concept-line').count(),6);
    assert.match(await el('.concept-line [lang=en]').innerText(),/Assets/);
    for(const width of [320,390,768,1024,1440]){await viewport(width);await check();}
    await el('#roomText [data-lang]').click();
    assert.equal(await el('.concept-line [lang=zh-CN]').isVisible(),false);
    await el('#roomText [data-lang]').click();
    assert.ok(await el('.concept-line [lang=zh-CN]').isVisible());
    await el('.week-quick [data-menu=concepts]').click();
    assert.equal(await p.locator('#r-modal button[data-go^=bc]').count(),6);
    await el('#r-modal button[data-go^=bc]').click();
    await el('#roomText .r-en').waitFor();
    await el('.week-quick [data-menu=homework]').click();
    await el('.homework-page .answer-pair').waitFor();
    assert.match(p.url(),/mode=homework/);
    assert.equal(await p.locator('#r-modal').count(),0);
    await p.reload();
    await el('.homework-page .answer-pair').waitFor();
    await el('.homework-page > a').click();
    // A missing pack falls back to the original course, a malformed one retries.
    await p.route('**/weeks/mathematics/term1-2.json*',r=>r.fulfill({status:404,body:'missing'}));
    await jump('#/c/mathematics/term1/2');await el('[data-course=mathematics] .r-opening .katex').waitFor();
    assert.ok(h.reqs.some(r=>r.url.endsWith('courses/mathematics.json')));
    await p.route('**/weeks/computing/term1-1.json*',r=>r.fulfill({status:200,body:'{"truncated"'}),{times:1});
    await jump('#/c/computing/term1/1');await el('[data-course=computing] .r-opening').waitFor();
    assert.ok(!h.reqs.some(r=>r.url.endsWith('courses/computing.json')));
    // Keep previous navigation from painting an error over a new page.
    let release,started;
    const gate=new Promise(r=>release=r),ready=new Promise(r=>started=r);
    await p.route('**/weeks/economics/term1-1.json*',async r=>{started();await gate;await r.fulfill({status:403});});
    await jump('#/c/economics/term1/1');await ready;
    await jump('#/c/english/term1/1');await el('[data-course=english] .r-opening mark').waitFor();
    release();await p.waitForTimeout(120);assert.ok(await el('[data-course=english]').isVisible());
    const route='**/weeks/economics/term1-2.json*';
    for(const code of [401,403]){
      await p.route(route,r=>r.fulfill({status:code}));
      await jump('#/c/economics/term1/2');
      const alert=el('#app [role=alert]');await alert.waitFor();
      assert.match(await alert.innerText(),code===401?/重新登录/:/权限/);
      assert.ok(!h.reqs.some(r=>r.url.endsWith('courses/economics.json')));
      if(code===401){
        const url=new URL(await alert.locator('a').first().getAttribute('href'),h.origin);
        assert.equal(url.searchParams.get('next'),'/#/c/economics/term1/2');
      }
      await p.unroute(route);await jump('#/courses');await el('.ed-course-card').waitFor();
    }
    const full='**/courses/economics.json*';
    for(const path of [route,full])await p.route(path,r=>r.fulfill({status:503}));
    await jump('#/c/economics/term1/2');
    await el('[data-retry-week]').waitFor();
    for(const path of [route,full])await p.unroute(path);
    await el('[data-retry-week]').click();
    await el('[data-course=economics] .r-opening').waitFor();
    assert.match(p.url(),/economics\/term1\/2/);
    await jump('#/c/accounting/term1/999');
    await el('#app [role=alert]').waitFor();
    assert.match(await el('#app [role=alert]').innerText(),/周次暂不可用/);
    await el('#app [role=alert] a').click();
    await el('.ed-course-grid').waitFor();
    assert.match(await el('#app').innerText(),/107 组/);
    for(const cid of ['management','commercial-law']){
      await jump('#/c/'+cid+'/term2/1');
      await el('#app .ed-prose h4').waitFor();
      assert.match(await el('#app').innerText(),/不计入学习进度/);
      assert.equal(await p.locator('.week-quick').count(),0);
    }
    const registry=JSON.parse(h.map.get('users:registry'));
    registry.find(u=>u.username==='访问测试同学').perms.courses=false;
    h.map.set('users:registry',JSON.stringify(registry));
    await h.login('访问测试同学');
    const limited=await h.page();
    await h.go(limited,'#/courses');
    assert.match(await limited.locator('#app').innerText(),/尚未开通课程/);
    for(const rel of ['weeks/accounting/term1-1.json','courses/accounting.json','rooms/english.json','accounting-week1/lessons.json']){
      const res=await h.context.request.get(h.origin+'/data-chunks/'+rel);
      assert.equal(res.status(),403,rel);
    }
    assert.deepEqual(h.errors,[]);
    console.log('PASS retry, partial JSON, fallback, stale route, permissions, recovery and bilingual navigation');
  }finally{await h.finish();}
}
test().catch(e=>{console.error(e);process.exitCode=1;});
