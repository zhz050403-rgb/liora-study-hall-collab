// Two disposable Git clients, local-only bare remote, simulated Cloudflare.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { branch, checkout, release, releaseInfo } from './collab.mjs';

function git(cwd,...args) {
  const r=spawnSync('git',args,{cwd,encoding:'utf8'});
  if (r.status!==0) throw Error(r.stderr);
  return r.stdout.trim();
}
function pair(t) {
  const dir=mkdtempSync(join(tmpdir(),'study-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const remote=join(dir,'shared.git').replaceAll('\\','/');
  git(dir,'init','--bare','-b',branch,remote);
  function clone(name) {
    const cwd=join(dir,name);
    git(dir,'clone',remote,cwd);
    const g=(...args)=>git(cwd,...args);
    g('config','user.name',name);
    g('config','user.email',name+'@localhost');
    g('config','commit.gpgsign','false');
    g('config','core.autocrlf','false');
    const tree=checkout(cwd,[remote]);
    const write=(file,text)=>writeFileSync(join(cwd,file),text);
    function commit(f,v) {
      write(f,v);
      g('add','--',f);
      g('commit','-m','local change');
      return tree.head();
    }
    return {...tree,g,write,commit};
  }
  const mac=clone('mac');
  mkdirSync(join(mac.cwd,'线上版','cloudflare'),{recursive:true});
  const base=mac.commit('线上版/cloudflare/worker.js',"release: '20261214-v40'");
  mac.g('push','origin',branch);
  const win=clone('win');
  return {mac,win,base};
}

test('both clients advance without overwriting a concurrent task',t=>{
  const {mac,win}=pair(t);
  mac.install();
  mac.install();
  mac.start('mac/reading');
  win.start('win/study');
  const winCommit=win.commit('windows.txt','work');
  const macCommit=mac.commit('mac.txt','other work');
  assert.throws(()=>mac.g('push','origin','HEAD:refs/heads/'+branch),/Shared branch blocked/);
  mac.checkPush(macCommit);
  win.push(winCommit);
  assert.throws(()=>mac.push(macCommit),/未包含/);
  assert.equal(mac.tip(),winCommit);
  mac.start('mac/reading');
  assert.throws(()=>mac.push(macCommit),/不一致/);
  const tested=mac.head();
  mac.push(tested);
  win.start('win/next');
  assert.equal(win.head(),tested);
  assert.equal(win.g('rev-parse',branch),tested);
  assert.equal(win.g('show','HEAD:windows.txt'),'work');
  assert.equal(win.g('show','HEAD:mac.txt'),'other work');
  const later=win.commit('follow.txt','follow');
  win.push(later);
  mac.start('mac/reading');
  assert.equal(mac.head(),later);
});

test('an automatic merge preserves both sides when the same line conflicts',t=>{
  const {mac,win}=pair(t);
  const file='线上版/cloudflare/worker.js';
  mac.start('mac/reading');
  win.start('win/study');
  const macCommit=mac.commit(file,"release: '20261214-v41'\n");
  const winCommit=win.commit(file,"release: '20261214-v42'\n");
  win.push(winCommit);
  assert.throws(()=>mac.start('mac/reading'),/合并有冲突/);
  assert.equal(mac.head(),macCommit);
  assert.equal(mac.g('rev-parse','MERGE_HEAD'),winCommit);
  assert.equal(mac.g('show',':2:'+file),"release: '20261214-v41'");
  assert.equal(mac.g('show',':3:'+file),"release: '20261214-v42'");
});

test('dirty, in-progress, existing hook and incorrect remotes fail safely',t=>{
  const {mac,base}=pair(t);
  mac.write('.git/hooks/pre-push','existing');
  assert.throws(()=>mac.install(),/已有 pre-push/);
  assert.equal(readFileSync(join(mac.cwd,'.git/hooks/pre-push'),'utf8'),'existing');
  mac.write('draft.txt','keep');
  assert.throws(()=>mac.start('mac/work'),/工作树有改动/);
  assert.equal(readFileSync(join(mac.cwd,'draft.txt'),'utf8'),'keep');
  mac.g('add','draft.txt');
  assert.throws(()=>mac.checkPush(base),/工作树有改动/);
  mac.g('commit','-m','draft');
  assert.throws(()=>mac.start('mac/other'),/尚未整合/);
  mac.write('.git/CHERRY_PICK_HEAD',base);
  assert.throws(()=>mac.start('mac/other'),/Git 操作/);
  mac.g('remote','set-url','--push','origin','wrong');
  assert.throws(()=>mac.tip(),/origin/);
});

test('Cloudflare metadata must identify one deployment, health marker and code',()=>{
  const d={id:crypto.randomUUID(),versions:[{version_id:crypto.randomUUID(),percentage:100}]};
  const h={ok:true,runtime:'cloudflare-workers',release:'20261214-v39'};
  const msg='Study Hall 20261214-v39 '+ 'a'.repeat(10)+' title';
  assert.equal(releaseInfo(d,msg,h).short,'a'.repeat(10));
  assert.equal(releaseInfo(d,'Study-Hall-20261214-v39-'+'f'.repeat(40),h).short,'f'.repeat(40));
  assert.throws(()=>releaseInfo(d,'unknown',h),/互证/);
  assert.throws(()=>releaseInfo(d,msg,{...h,release:'20261214-v40'}),/互证/);
  assert.throws(()=>releaseInfo({...d,versions:d.versions.concat(d.versions)},msg,h),/流量/);
});

test('reject stale deployment before and during build, and when remote advances',t=>{
  const {mac,win,base}=pair(t);
  const first={id:'1',version:'x',short:base.slice(0,10),release:'20261213-v39'};
  const next={...first,id:'2',version:'y'};
  let current=first, onBuild=()=>{}, count=0;
  const service={live:()=>current,build:(_dir,sha,version)=>{
    onBuild();
    return ()=>{count++;current={...next,short:sha,release:version};};
  }};
  assert.throws(()=>release(mac,service,base,'old'),/正式站已变化/);
  assert.match(release(mac,service,base),/预检通过/);
  onBuild=()=>{current=next;};
  assert.throws(()=>release(mac,service,base,'1'),/构建期间/);
  win.start('win/lesson');
  const pending=win.commit('lesson.txt','win');
  assert.throws(()=>release(win,service,pending,'2'),/三者一致/);
  current={...next,short:pending};
  assert.throws(()=>release(win,service,base,'2'),/不一致/);
  mac.fetchBase();
  win.g('push','origin','HEAD:refs/heads/win/unmerged');
  mac.g('fetch','origin','win/unmerged');
  assert.throws(()=>release(mac,service,base,'2'),/未包含线上版本/);
  current=next;
  onBuild=()=>win.push(pending);
  assert.throws(()=>release(mac,service,base,'2'),/未包含/);
  assert.equal(count,0);
  onBuild=()=>{};
  assert.match(release(win,service,pending,'2'),/已核实正式站/);
  assert.equal(count,1);
  assert.throws(()=>release(win,service,pending,'2'),/发布版本/);
  assert.equal(count,1);
});
