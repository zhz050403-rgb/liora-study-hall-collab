const {setup}=require('./harness.cjs'),assert=require('node:assert/strict');
(async()=>{
const {add,page,finish,errors,go,origin,context,reqs}=await setup(process.argv[2]);
try{
 const p=await page();await add('测试恢复');await go(p,'#/');
 await p.locator('#edNewTask').fill('临时演算');await p.locator('#edAddTask').click();
 const wait=()=>p.waitForFunction(()=>!LioraSession.slots().length);
 await wait();const backup=async()=>await(await context.request.get(origin+'/__api/backup/export')).json();
 assert.ok((await backup()).study.dailyFocus.items.some(x=>x.text==='临时演算'));
 await p.evaluate(()=>LioraStore.setWeekDone('accounting','term1',1,true));await wait();
 const before=await backup();
 const done=async()=>JSON.parse((await backup()).state.data['xinnan-portal-state-v1']).weeks['accounting:term1:1'];
 await p.evaluate(()=>LioraStore.setWeekDone('accounting','term1',1,false));await wait();
 await p.locator('#lhDockBackup').click();
 const pick=s=>p.locator('#lhRestore').setInputFiles({name:'sample.json',mimeType:'application/json',buffer:Buffer.from(s)});
 await pick('non-json');await p.waitForFunction(()=>document.getElementById('lhRestoreInfo').innerText.includes('无效'));
 await pick(JSON.stringify(before));await p.waitForFunction(()=>document.getElementById('lhCounts').innerText.includes('0 → 1'));
 assert.equal(await done(),undefined);await p.locator('#lhCommit').click();await p.locator('#lhUndo').waitFor();assert.ok(await done());
 await p.locator('#lhUndo').click();await p.waitForFunction(()=>document.getElementById('lhCounts').innerText.includes('已撤回'));
 assert.equal(await done(),undefined);
 await p.locator('#lhCancel').click();await p.waitForTimeout(470);
 assert.deepEqual(errors,[]);console.log('PASS 今日任务、损坏文件、预览无写入、合并、撤回和刷新');
} catch(e){console.error(e,errors,reqs.slice(-3));process.exitCode=1;}finally{await finish()}
})()
