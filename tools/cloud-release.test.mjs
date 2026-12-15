import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { branch, repo, workerOnly, production } from './collab.mjs';
import { execute, job, request } from './cloud-release.mjs';

const commit='b'.repeat(40);
const run={
  GITHUB_ACTIONS:'true', GITHUB_EVENT_NAME:'workflow_dispatch', GITHUB_RUN_ATTEMPT:'1',
  GITHUB_REPOSITORY:repo, GITHUB_REPOSITORY_ID:'1450905994', GITHUB_REPOSITORY_OWNER_ID:'255896455',
  GITHUB_ACTOR_ID:'191439069', GITHUB_ACTOR:'tester', GITHUB_TRIGGERING_ACTOR:'tester',
  GITHUB_REF:'refs/heads/'+branch, GITHUB_SHA:commit, STUDY_COMMIT:commit, STUDY_OPERATION:'check'
};

test('manual runs only, on the original repository and at the requested revision',()=>{
  assert.deepEqual(job(run),{mode:'check',commit});
  assert.deepEqual(job({...run,GITHUB_ACTOR_ID:'255896455',STUDY_COMMIT:'',STUDY_OPERATION:'deploy'}),{mode:'deploy',commit});
  for(const changes of [
    {GITHUB_EVENT_NAME:'push'}, {GITHUB_EVENT_NAME:'pull_request_target'}, {GITHUB_TRIGGERING_ACTOR:'other'},
    {GITHUB_REPOSITORY:'fork/repo'}, {GITHUB_REPOSITORY_ID:'123'}, {GITHUB_REPOSITORY_OWNER_ID:'123'},
    {GITHUB_RUN_ATTEMPT:'2'}, {GITHUB_ACTOR_ID:'123'}, {STUDY_OPERATION:'publish'},
    {GITHUB_REF:'refs/heads/main'}, {GITHUB_REF:'refs/tags/'+branch}, {GITHUB_SHA:'abc'}, {STUDY_COMMIT:'a'.repeat(40)}
  ]) assert.throws(()=>job({...run,...changes}));
});

function fixture(t){
  const cwd=mkdtempSync(join(tmpdir(),'cloud-release-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  mkdirSync(join(cwd,'线上版/cloudflare'),{recursive:true});
  const state={head:commit,builds:0,writes:0,version:40,onBuild:()=>{},
    active:{id:'one',version:'initial',short:'a'.repeat(10),release:'20261214-v39'}};
  state.label=n=>writeFileSync(join(cwd,'线上版/cloudflare/worker.js'),"release: '20261215-v"+n+"'");
  state.label(40);
  const tree={cwd, head:()=>commit, tip:()=>state.head, fetchBase:()=>state.head,
    verify:(local,remote,publishing)=>assert.ok(local===commit && local===remote && publishing,'stale'),
    liveCommit:sha=>sha,ancestor:()=>true};
  const service={live:()=>({...state.active}),build:(_folder,sha,release)=>{
    state.builds++;
    state.onBuild();
    return ()=>{state.writes++;state.active={id:'two',version:'new',short:sha,release};};
  }};
  return {tree,service,state};
}

test('one command pins the local and shared revisions and refuses local drift',t=>{
  const {tree,state}=fixture(t);
  assert.deepEqual(request(tree,'check'),{ref:branch,inputs:{commit,operation:'check'}});
  assert.throws(()=>request(tree,'force'));
  state.head='c'.repeat(40);
  assert.throws(()=>request(tree,'deploy'),/stale/);
});
test('read-only mode builds the same or newer version without publishing either',t=>{
  const {tree,service,state}=fixture(t);
  for(const n of [39,40]){
    state.label(n);
    assert.match(execute(tree,service,job(run)),/未部署/);
  }
  assert.equal(state.builds,2);
  assert.equal(state.writes,0);
});
test('only an explicit deploy with a version bump can publish and cannot repeat',t=>{
  const {tree,service,state}=fixture(t);
  const task={mode:'deploy',commit};
  state.label(39);
  assert.throws(()=>execute(tree,service,task),/递增/);
  assert.equal(state.writes,0);
  state.label(40);
  assert.match(execute(tree,service,task),/已发布并验证/);
  assert.throws(()=>execute(tree,service,task),/递增/);
  assert.equal(state.writes,1);
});
test('a concurrent publish or a new commit cancels delivery even after tests pass',t=>{
  for(const field of ['id','version','short','head']){
    const {tree,service,state}=fixture(t);
    state.onBuild=()=>{(field==='head'?state:state.active)[field]='changed';};
    assert.throws(()=>execute(tree,service,{mode:'deploy',commit}),/正式站已变化|stale/);
    assert.equal(state.writes,0);
  }
});
test('Actions configuration confines the token to the final step',()=>{
  const yaml=readFileSync(new URL('../.github/workflows/study-hall.yml',import.meta.url),'utf8');
  assert.match(yaml,/^on:\n  workflow_dispatch:/m);
  assert.doesNotMatch(yaml,/^  (push|pull_request|pull_request_target|schedule|workflow_run):/m);
  assert.match(yaml,/default: check/);
  assert.match(yaml,/permissions:\n  contents: read/);
  assert.match(yaml,/cancel-in-progress: false/);
  assert.match(yaml,/needs: test/);
  assert.equal((yaml.match(/secrets\./g)||[]).length,1);
  assert.ok(yaml.indexOf('secrets.')>yaml.indexOf('npm ci --ignore-scripts'));
  for(const line of yaml.split('\n').filter(s=>s.includes('uses:'))) assert.match(line,/@[a-f0-9]{40} #/);
});

test('the Worker bundle preserves the existing domain without any zone writes',()=>{
  const config={name:'liora-study-hall',domains:['study.jiaweidong.com'],workersDev:true,previewUrls:false,
    env:{STUDY_KV:{type:'kv',id:'test'}},triggers:[{type:'scheduled',schedule:'0 23 * * *'}]};
  const result=workerOnly(config);
  assert.ok(!('domains' in result));
  assert.deepEqual(result.env,config.env);
  assert.deepEqual(result.triggers,config.triggers);
  for(const changes of [{name:'different'}, {domains:['elsewhere.test']}, {domains:[]}, {domains:[...config.domains,'elsewhere.test']},
    {routes:['other']},{route:'other'}, {previewUrls:true}, {workersDev:false}])
    assert.throws(()=>workerOnly({...config,...changes}));
});

test('a missing or changed briefing schedule blocks publication, with no redirect or retry',async t=>{
  const {tree}=fixture(t);
  const id='f'.repeat(32);
  writeFileSync(join(tree.cwd,'HANDOFF-CURRENT.md'),'Account ID '+id+' Namespace ID '+id);
  const service=production(tree.cwd,'test-only');
  let response=[{cron:'0 23 * * *'}],calls=0;
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    calls++;
    assert.equal(url,'https://api.cloudflare.com/client/v4/accounts/'+id+'/workers/scripts/liora-study-hall/schedules');
    assert.equal(opts.redirect,'error');
    assert.equal(opts.method??'GET','GET');
    assert.equal(opts.headers.Authorization,'Bearer test-only');
    return Response.json({success:true,result:{schedules:response}});
  });
  await service.checkSchedule();
  for(response of [null,[],[{cron:'1 1 * * *'}],[{cron:'0 23 * * *'},{cron:'1 1 * * *'}]])
    await assert.rejects(()=>service.checkSchedule(),/定时任务/);
  assert.equal(calls,5);
});
