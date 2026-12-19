// node --test checks/worker-learning.mjs — all storage is an in-memory fake.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare/worker.js';
const origin = 'https://local.invalid';
const save = '/__api/state', prep = '/__api/study/prep', restore = '/__api/backup/import';
const weekKey = 'accounting:term1:1';
async function fixture() {
  const store = new Map(), retained=[];
  const env = {AUTH_USER:'LocalAdmin',SESSION_SECRET:crypto.randomUUID(),STUDY_KV:{
    async get(k,t) {const raw=store.get(k);return raw && t==='json'?JSON.parse(raw):raw || null;},
    async put(k,v) {store.set(k,v);}
  }};
  async function user(name) {
    let cookie='', owner;
    async function call(path,body,expected=200,uid=owner) {
      const headers={origin,cookie,accept:'application/json','content-type':'application/json'};
      if (uid) headers['X-Study-Owner']=encodeURIComponent(uid);
      const req = new Request(origin+path,{method:body?'POST':'GET',headers,body:body&&JSON.stringify(body)});
      const res = await worker.fetch(req,env,{waitUntil(p){retained.push(p)}});
      assert.equal(res.status,expected,path);
      if (path==='/__register') cookie=res.headers.get('Set-Cookie').split(';')[0];
      return res.json();
    }
    await call('/__register',{user:name,pass:crypto.randomUUID()},201);
    owner=(await call('/__api/backup/export')).uid;
    return {call,owner};
  }
  return {env,store,user,retained,...await user('SampleAccount')};
}
test('session identity, updates, cancellation and failures',async()=>{
  const {call,owner,user,env}=await fixture();
  await call(save,{patch:{tasks:{t:true}}});
  await call(save,{patch:{weeks:{w:true}}});
  const x=await call(save,{patch:{tasks:{t:false}}});
  assert.deepEqual(JSON.parse(x.data['xinnan-portal-state-v1']),{weeks:{w:true},tasks:{}});
  const b=await user('AnotherAccount');
  await b.call(save,{patch:{weeks:{w:true}}},409,owner);
  await b.call(save,{patch:{weeks:{w:true}}},409,'');
  assert.deepEqual((await b.call(save)).data,{});
  await call(save,{data:{}},400);
  await call(save,{patch:{tasks:{constructor:true}}},400);
  env.STUDY_KV.put=async()=>{throw Error('limit 429')};
  await call(save,{patch:{tasks:{t:true}}},429);
});
test('draft fields, explicit clears, retained page, no silent truncation',async()=>{
  const {call}=await fixture();
  await call(prep,{weekKey,patch:{activeItemId:'two',readNotes:{p:'note'},items:{q:{answer:'first'}}}});
  const {record}=await call(prep,{weekKey,patch:{readNotes:{p:''},items:{q:{status:'solved'}}}});
  assert.deepEqual(record.readNotes,{});
  assert.equal(record.activeItemId,'two');
  assert.equal(record.items.q.answer,'first');
  await call(prep,{weekKey,patch:{readNotes:{p:'x'.repeat(601)}}},400);
  await call(prep,{weekKey:'__proto__',patch:{}},400);
});
for (const part of ['state','study']) test('backup '+part+' checks owner, signature, preview, revision, merge and undo',async()=>{
  const {call,store,user}=await fixture();
  const change=(k,v)=>part==='state'?call(save,{patch:{tasks:{[k]:v}}}):call(prep,{weekKey,patch:{readNotes:{[k]:v?'yes':''}}});
  const snapshot=()=>call('/__api/backup/export');
  const data=async()=>{const x=await snapshot();return part==='state'?JSON.parse(x.state.data['xinnan-portal-state-v1']).tasks:x.study.prepDrafts[weekKey].readNotes;};
  await change('a',true);
  const backup=await snapshot();
  await change('a',false);
  await change('b',true);
  const args={mode:'preview',part,strategy:'merge',backup};
  const b=await user('AccountB');
  await b.call(restore,args,400);
  await call(restore,{...args,backup:{...backup,[part]:{}}},400);
  await call(restore,backup,400);
  const before=[...store];
  const preview=await call(restore,args);
  assert.deepEqual([...store],before);
  const commit={...args,mode:'commit',confirm:true,base:preview.base,proof:preview.proof};
  await call(restore,{...commit,strategy:'replace'},409);
  await change('c',true);
  await call(restore,commit,409);
  const run=async opt=>{
    const {base,proof}=await call(restore,opt);
    return call(restore,{...opt,mode:'commit',confirm:true,base,proof});
  };
  const old=await data();
  const {undo}=await run(args);
  assert.deepEqual(Object.keys(await data()).sort(),['a','b','c']);
  await run({...args,backup:undo,strategy:'replace'});
  assert.deepEqual(await data(),old);
});

test('delayed writes in one instance preserve unrelated progress and drafts',async()=>{
  const {call,env}=await fixture();
  const put=env.STUDY_KV.put;
  env.STUDY_KV.put=async(k,v)=>{
    await new Promise(resolve=>setTimeout(resolve,15));
    await put(k,v);
  };
  await Promise.all(['a','b'].flatMap(k=>[
    call(save,{patch:{tasks:{[k]:true}}}),
    call(prep,{weekKey,patch:{readNotes:{[k]:k}}})
  ]));
  const result=await call('/__api/backup/export');
  assert.deepEqual(JSON.parse(result.state.data['xinnan-portal-state-v1']).tasks,{a:true,b:true});
  assert.deepEqual(result.study.prepDrafts[weekKey].readNotes,{a:'a',b:'b'});
});
test('malformed stored records fail closed rather than resetting personal data',async()=>{
  const {call,store}=await fixture();
  await call(prep,{weekKey,patch:{readNotes:{a:'a'}}});
  const k=[...store.keys()].find(k=>k.startsWith('study:'));
  const raw=JSON.stringify({mistakes:'broken',retained:'kept'});
  store.set(k,raw);
  await call(prep,{weekKey,patch:{readNotes:{b:'b'}}},503);
  assert.equal(store.get(k),raw);
});

test('Term 2 subjects can sync queued visits with other progress', async()=>{
  const {call}=await fixture();
  const courseVisits={};
  for(const id of ['management','commercial-law']){
    courseVisits[id]={hash:'#/c/'+id+'/term2/1?view=classic',at:75,title:id};
  }
  await call(save,{patch:{courseVisits,lastVisit:courseVisits.management}});
  const state=JSON.parse((await call(save)).data['xinnan-portal-state-v1']);
  assert.deepEqual(state.courseVisits,courseVisits);
  await call(save,{patch:{courseVisits:{management:courseVisits['commercial-law']}}},400);
});

test('course visits survive a subject change, older writes, account switches and legacy clients',async()=>{
  const {call,user}=await fixture();
  const a={hash:'#/c/accounting/term1/2?part=read&item=sec-1',at:50,title:'A'};
  const b={hash:'#/c/english/term1/4',at:75,title:'B'};
  const m={hash:'#/c/mathematics/term2/1?mode=prep',at:65,title:'M'};
  await call(save,{patch:{lastVisit:a}});
  await call(save,{patch:{lastVisit:b,courseVisits:{mathematics:m,english:b}}});
  await call(save,{patch:{lastVisit:{...a,at:10},courseVisits:{english:{...b,at:70}}}});
  await call(save,{patch:{courseVisits:{computing:a}}},400);
  await call(save,{patch:{courseVisits:{english:{...b,hash:'#/c/english/term1/4<script>'}}}},400);
  const state=JSON.parse((await call(save)).data['xinnan-portal-state-v1']);
  assert.deepEqual(state.lastVisit,b);
  assert.deepEqual(state.courseVisits,{accounting:a,english:b,mathematics:m});
  const other=await user('OtherDesktop');
  assert.deepEqual((await other.call(save)).data,{});
});

test('a slow progress put does not hold up a study put, saves stay alive after disconnect',async()=>{
  const {call,env,retained}=await fixture();
  const put=env.STUDY_KV.put;
  let resume,seen;
  const started=new Promise(r=>seen=r),blocked=new Promise(r=>resume=r);
  env.STUDY_KV.put=async(k,v)=>{
    if(k.startsWith('state:')) { seen();await blocked; }
    return put(k,v);
  };
  const before=retained.length;
  const pending=call(save,{patch:{weeks:{a:true}}});
  await started;
  try {
    const {record}=await call(prep,{weekKey,patch:{readNotes:{q:'note'},items:{q:{answer:'retained'}}}});
    assert.equal(record.readNotes.q,'note');
    assert.equal(record.items.q.answer,'retained');
    assert.equal(retained.length,before+2);
  } finally { resume();await pending; }
  await Promise.all(retained);
  assert.equal(JSON.parse((await call(save)).data['xinnan-portal-state-v1']).weeks.a,true);
});
test('transient storage failures preserve earlier records and expose only their stage',async()=>{
  const {call,env}=await fixture();
  const io=env.STUDY_KV, patch={weekKey,patch:{readNotes:{x:'new'}}};
  await call(prep,{weekKey,patch:{readNotes:{x:'old'},items:{q:{answer:'first'}}}});
  for(const [op,code] of [['get','study_read'],['put','study_write']]) {
    const old=io[op];
    io[op]=async(k,...args)=>{
      if(k.startsWith('study:')) throw new Error('example private text');
      return old(k,...args);
    };
    const failed=await call(prep,patch,503);
    assert.equal(failed.code,code);
    assert.doesNotMatch(JSON.stringify(failed),/private text/);
    io[op]=old;
    assert.equal((await call('/__api/study')).prepDrafts[weekKey].readNotes.x,'old');
  }
  const {record}=await call(prep,patch);
  assert.equal(record.readNotes.x,'new');
  assert.equal(record.items.q.answer,'first');
});
test('a lost note receipt can be replayed without duplicates or overwriting edits',async()=>{
  const {call}=await fixture();
  const api='/__api/study/annotations';
  const note={id:'hl_replay',route:'#/c/accounting/term1/1',kind:'note',note:'remember this'};
  const ack=await call(api,note);
  assert.deepEqual(await call(api,note),ack);
  await call(api,{id:note.id,action:'update',note:'corrected'});
  await call(api,note,409);
  const {annotations}=await call('/__api/study');
  assert.deepEqual(annotations.map(x=>x.note),['corrected']);
});
test('do not truncate structured answers or replace the prior draft on invalid input',async()=>{
  const {call}=await fixture();
  const draft=item=>({weekKey,patch:{items:{q:item}}});
  const valid={answer:'text',journal:[{drAcct:'cash'}],math:{steps:'x'.repeat(2200)},
    blanks:['first','last'],comp:{steps:'open'},econ:{shift:'up'}};
  const saved=(await call(prep,draft(valid))).record;
  for(const item of [{journal:Array(17).fill({})},{journal:[{crAmt:'1'.repeat(25)}]},
    {math:{steps:'x'.repeat(2201)}},{comp:{steps:'x'.repeat(1801)}},
    {econ:{shift:'x'.repeat(301)}},{blanks:['z'.repeat(141)]},{blanks:Array(41).fill('')}]) {
    await call(prep,draft(item),400);
  }
  assert.deepEqual((await call('/__api/study')).prepDrafts[weekKey],saved);
});
