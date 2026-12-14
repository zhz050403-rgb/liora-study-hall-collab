// Loopback only. Exercise close/reload and transport failures without student data.
const assert=require('node:assert/strict');
const {setup}=require('./harness.cjs');
const key='accounting:term1:2',lesson='#/c/accounting/term1/2?part=read&item=sec-1';
const engine=process.argv[2]||'chrome';
const text='A receipt for the latest change.';
const prep='**/__api/study/prep';
async function run(){
  const h=await setup(engine);
  try {
    await h.add('同步故障回归');
    let p=await h.page();
    const read=async path=>(await h.context.request.get(h.origin+'/__api/'+path)).json();
    const study=()=>read('study');
    const idle=()=>p.waitForFunction(()=>window.LioraSession && !LioraSession.slots().length,null,{timeout:15000});
    const warning=()=>p.waitForFunction(()=>document.querySelector('#edSyncText')?.textContent==='未上传');
    const note=()=>p.locator('[data-note]').first();
    await h.go(p,lesson,100);
    await idle();
    if(!await note().isVisible()) await p.locator('details:has([data-note]) summary').first().click();
    const old=await study();
    await note().fill(text);
    await p.close();

    // Hold an old GET until a restarted POST has received its acknowledgement.
    p=await h.page();
    let release,started;
    const hold=new Promise(done=>release=done),began=new Promise(done=>started=done);
    await p.route('**/__api/study',async r=>{
      started();await hold;await r.fulfill({json:old});
    },{times:1});
    await p.goto(h.origin+'/'+lesson,{waitUntil:'domcontentloaded'});
    await began;await idle();release();
    await note().waitFor({state:'attached'});
    assert.equal(await note().inputValue(),text);
    assert.ok(Object.values((await study()).prepDrafts[key].readNotes).includes(text));

    // Fail each bucket once. Reopen a page with both pending at the same time.
    const flaky=new Set(['state','study']);
    let parallel=0,peak=0;
    const put=h.env.STUDY_KV.put;
    h.env.STUDY_KV.put=async(k,v)=>{
      peak=Math.max(peak,++parallel);
      try {
        await new Promise(r=>setTimeout(r,95));
        if(flaky.delete(k.split(':')[0])) throw Error('test failure');
        await put(k,v);
      } finally {parallel--;}
    };
    await p.evaluate(slot=>{
      LioraStore.setWeekDone('accounting','term1',2,true);
      LioraSession.stage(slot,{items:{a:{answer:'first',journal:[{drAcct:'cash'}]}}});
    },key);
    await p.reload({waitUntil:'domcontentloaded'});await warning();
    await idle();
    assert.equal(peak,1);
    assert.equal(flaky.size,0);
    for(const path of ['/__api/state','/__api/study/prep']){
      assert.deepEqual(h.reqs.filter(r=>r.url===path&&r.verb==='POST').slice(-2).map(r=>r.status),[503,200]);
    }
    const state=JSON.parse((await read('state')).data['xinnan-portal-state-v1']);
    assert.equal(state.weeks[key],true);
    assert.equal((await study()).prepDrafts[key].items.a.answer,'first');
    h.env.STUDY_KV.put=put;

    // A success envelope without the saved fields must leave a local copy.
    await p.route(prep,r=>r.fulfill({json:{ok:true,updatedAt:Date.now()}}),{times:1});
    const edit=answer=>p.evaluate(([id,answer])=>LioraSession.stage(id,{items:{a:{answer}}},true),[key,answer]);
    await edit('unconfirmed');await warning();
    const queued=()=>p.evaluate(id=>LioraSession.pending(id).patch.items?.a?.answer,key);
    assert.equal(await queued(),'unconfirmed');
    await idle();
    assert.equal((await study()).prepDrafts[key].items.a.answer,'unconfirmed');

    // A delayed receipt must not erase a newer edit to the same answer.
    let finish,committed;
    const pause=new Promise(done=>finish=done),saved=new Promise(done=>committed=done);
    await p.route(prep,async r=>{
      const response=await r.fetch();
      committed();await pause;await r.fulfill({response});
    },{times:1});
    await edit('older');await saved;await edit('latest');finish();await idle();
    const draft=(await study()).prepDrafts[key];
    assert.equal(draft.items.a.answer,'latest');
    assert.equal(draft.items.a.journal[0].drAcct,'cash');

    // The server committed this annotation but the connection lost its reply.
    await p.route('**/__api/study/annotations',async r=>{
      const response=await r.fetch();
      assert.equal(response.status(),200);
      await r.abort('failed');
    },{times:1});
    const pending=await p.evaluate(async route=>{
      try { await LioraStudyApi.saveAnnotation({route,kind:'note',note:'only one'}); }
      catch { return LioraSession.slots().some(s=>s.startsWith('annotation:')); }
      return false;
    },lesson);
    assert.equal(pending,true);await idle();
    assert.equal((await study()).annotations.filter(a=>a.note==='only one').length,1);
    await p.reload();await note().waitFor({state:'attached'});
    assert.equal(await note().inputValue(),text);
    assert.deepEqual(h.errors,[]);
    console.log('PASS delayed read, progress and draft 503s, retry, latest answer and exact-once annotation',engine);
  } finally {await h.finish();}
}
run().catch(e=>{console.error(e);process.exitCode=1});
