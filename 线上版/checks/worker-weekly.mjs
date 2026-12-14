// All traffic, including the CLI client's network adapter, stays in memory.
import assert from 'node:assert/strict';
import test from 'node:test';
import {randomBytes} from 'node:crypto';
import worker from '../cloudflare/worker.js';
import {submit} from '../scripts/weekly-reads.mjs';
import {weeklyFixture} from './learning/weekly-fixture.cjs';

const root='https://local.invalid';
const path='/__api/weekly-reads', publish=path+'/publish', admin='/__api/admin/weekly-publisher';
const article={edition:'2026-12-13',title:'Sample 书',titleEn:'A local check',body:'## Start\n\n第一段\n\nSecond paragraph.',url:'https://example.org/'};
async function make() {
  const db=new Map([['daily_brief:items','[{"title":"daily"}]'],['study:fixture','{}']]);
  const env={AUTH_USER:'LocalOwner',SESSION_SECRET:crypto.randomUUID(),STUDY_KV:{
    async get(k,t){const val=db.get(k);return val && t==='json'?JSON.parse(val):val??null;},
    async put(k,v){db.set(k,v);},async delete(k){db.delete(k);}
  }};
  const creds=await weeklyFixture(env,2);
  const exec = (url,init) => worker.fetch(new Request(url,init),env,{waitUntil(p){p.catch(()=>{})}});
  async function call(route,body,expected=200,cookie=master,extra={},method=body?'POST':'GET') {
    const res=await exec(root+route,{method,headers:{'content-type':'application/json',origin:root,cookie,...extra},body:body&&JSON.stringify(body)});
    assert.equal(res.status,expected,route);
    if(route==='/__login'||route==='/__register')return res.headers.get('set-cookie').split(';')[0];
    return res.json();
  }
  const master=await call('/__login',creds,200,'');
  const guest=await call('/__register',{user:'TestReader',pass:crypto.randomUUID()},201,'');
  const preview = a=>call(publish,{article:a});
  async function append(a) {
    const {id}=await preview(a);
    const response=await call(publish,{mode:'publish',confirm:id,article:a},201);
    assert.equal(response.id,id);
    return response;
  }
  return {call,master,guest,exec,db,env,append,preview};
}
test('anonymous, reader, disabled reading, wrong origin and method are isolated',async()=>{
  const {call,guest,master,db,exec}=await make();
  const before=[...db];
  await call(path,null,401,'');
  await call(publish,{article},401,'');
  await call(publish,{article},403,guest);
  await call(admin,null,403,guest);
  await call(admin,{disable:true},403,guest);
  for (const origin of ['','https://foreign.invalid']) {
    await call(publish,{article},403,master,{origin});
    await call(admin,{disable:true},403,master,{origin});
  }
  await call(publish,null,405);
  await call(path,{article},405);
  await call(path+'/bad',null,404);
  assert.deepEqual([...db],before);
  const users=JSON.parse(db.get('users:registry'));
  users[0].perms.reading=false;
  db.set('users:registry',JSON.stringify(users));
  await call(path,null,403,guest);
  await call(path+'/invalid',null,403,guest);
  for(const page of ['/weekly-reads','/weekly-reads.html']){
    assert.equal((await exec(root+page,{headers:{cookie:guest}})).status,403);
  }
});
test('exact preview, unchanged daily and personal records, same date, pagination and retry',async()=>{
  const {call,guest,db,append,preview}=await make();
  const before=[...db], first=await preview(article);
  assert.equal(first.exists,false);
  const payload={mode:'publish',confirm:first.id,article};
  await call(publish,{...payload,article:{...article,body:'Changed'}},409);
  await call(publish,{mode:'publish',article},409);
  assert.deepEqual([...db],before);
  const a=await append(article);
  assert.equal((await call(publish,payload)).added,false);
  assert.equal((await preview(article)).exists,true);
  const b=await append({...article,body:'Another article, same date'});
  const c=await append({...article,edition:'2026-12-14'});
  const page1=await call(path,null,200,guest);
  assert.equal(page1.items[0].id,c.id);
  assert.equal(page1.items.length,2);
  assert.ok(!JSON.stringify(page1.items).includes('Second paragraph'));
  const page2=await call(path+'?cursor='+page1.cursor,null,200,guest);
  assert.equal(page2.cursor,'');
  assert.deepEqual(new Set([...page1.items,...page2.items].map(x=>x.id)),new Set([a.id,b.id,c.id]));
  assert.equal((await call(path+'/'+a.id,null,200,guest)).article.body,article.body);
  for(const [key,v] of before)assert.equal(db.get(key),v);
  assert.equal(db.size,before.length+3);
});
test('short or malformed submissions never change the archive',async()=>{
  const {call,master,db}=await make();
  const before=[...db];
  for(const fields of [{title:''},{body:'  '},{edition:'2026-02-30'},{edition:'2026-02-01Z'},{url:'javascript:void(0)'},{url:'https://a:@example.org'},{body:'x'.repeat(100001)},{source:{}},{overwrite:true},{title:'A'.repeat(121)}]) {
    await call(publish,{article:{...article,...fields}},400);
  }
  await call(publish,{article,overwrite:true},400);
  await call(publish,{article},415,master,{'content-type':'text/plain'});
  await call(publish,{article:{...article,body:'x'.repeat(530000)}},413);
  assert.deepEqual([...db],before);
});
test('a lost write receipt, simultaneous additions and storage failure preserve originals',async()=>{
  const {call,env,db,preview,append}=await make();
  const original=env.STUDY_KV.put;
  const {id}=await preview(article);
  const payload={mode:'publish',article,confirm:id};
  env.STUDY_KV.put=async(...args)=>{await original(...args);throw Error('lost receipt')};
  await call(publish,payload,503);
  env.STUDY_KV.put=original;
  assert.equal((await call(publish,payload)).added,false);
  await Promise.all(['a','b'].map(title=>append({...article,title})));
  assert.equal([...db.keys()].filter(k=>k.startsWith('weekly_reads:v1:article:')).length,3);
  const key=[...db.keys()].find(k=>k.endsWith(id.slice(8)));
  db.set(key,'{}');
  await call(publish,payload,409);
  await call(path+'/'+id,null,503);
  assert.equal(db.get(key),'{}');
  env.STUDY_KV.list=async()=>{throw Error('list unavailable')};
  await call(path,null,503);
});
test('publisher client checks live capability, binds a fingerprint, cannot read or manage, revoke works',async()=>{
  const {exec,call,db,master}=await make();
  const key='wr_'+randomBytes(32).toString('hex');
  const fingerprint=await submit(['--fingerprint'],key,[]);
  const run=(args,keyUsed=key)=>submit(args,keyUsed,[JSON.stringify(article)],(url,init)=>{
    assert.equal(new URL(url).origin,'https://study.jiaweidong.com');
    assert.equal(init.redirect,'error');
    return exec(url,init);
  });
  await assert.rejects(run(['--preview']),/401/);
  await assert.rejects(run([]));
  await call(admin,{digest:'bad'},400);
  assert.equal((await call(admin,fingerprint)).configured,true);
  assert.ok(!JSON.stringify([...db]).includes(key));
  await call(publish,{article},401,master,{authorization:'Bearer invalid'});
  await call(path,null,401,'',{authorization:'Bearer '+key});
  await call(admin,null,401,'',{authorization:'Bearer '+key});
  const {id,exists}=await run(['--preview']);
  assert.ok(!exists);
  assert.equal((await run(['--publish',id])).added,true);
  assert.equal((await run(['--publish',id])).added,false);
  assert.deepEqual(await call(admin,null),{ok:true,configured:true});
  await call(admin,{disable:true});
  await assert.rejects(run(['--preview']),/401/);
  assert.equal((await call(path)).items.length,1);
});
