const {setup}=require('./harness.cjs'), assert=require('node:assert/strict');
(async()=>{
 const {origin,page,context,go,add,finish,reqs,errors,storeOps}=await setup(process.argv[2]);
 const path='#/c/accounting/term1/1', classic=path+'?view=classic';
 const get=async url=>await(await context.request.get(origin+url)).json();
 const state=async()=>JSON.parse((await get('/__api/state')).data['xinnan-portal-state-v1']);
 const synced=async p=>p.waitForFunction(()=>window.LioraSession && LioraSession.slots().length===0,null,{timeout:8500});
 try{
 const p=await page(); await add('体验同学');await go(p,path+'?mode=prep');
 await p.locator('[data-pstep="2"]').click();
 const note=p.locator('[data-rnote]').first();
 await note.fill('预读试验');await p.reload();await note.waitFor();assert.equal(await note.inputValue(),'预读试验');
 await p.locator('[data-pstep="3"]').click();await p.locator('#prepNextQ').click();await p.locator('#prepAnsMain').fill('乙题作答');
 await p.reload();await p.locator('#prepAnsMain').waitFor();assert.equal(await p.locator('#prepAnsMain').inputValue(),'乙题作答');
 await p.locator('#edToggleDoneTop').click();await synced(p);assert.equal((await state()).weeks['accounting:term1:1'],true);
 assert.equal((await state()).lastVisit.hash,path+'?mode=prep');
 console.log('PASS 预读即时刷新、题位、答案、标记本周完成、继续预习');
 await go(p,classic);await synced(p);
 const box=p.locator('[data-task-key]').first();await box.check();await synced(p);
 await p.route('**/__api/state',r=>r.fulfill({status:503,json:{ok:false}}));
 await box.uncheck();await p.waitForFunction(()=>document.querySelector('#edSyncText').textContent.includes('未上传'));
 await p.reload();await box.waitFor();assert.equal(await box.isChecked(),false);await p.unroute('**/__api/state');
 await p.evaluate(()=>LioraSession.retry());await synced(p);assert.equal(Object.keys((await state()).tasks).length,0);
 console.log('PASS 失败可见、取消完成离线保留、刷新补传');
 const q=await page();await go(q,classic);
 await Promise.all([p.evaluate(()=>LioraStore.setTaskDone('test1',true)),q.evaluate(()=>LioraStore.setTaskDone('test2',true))]);await synced(p);
 const tasks=(await state()).tasks;assert.ok(tasks.test1&&tasks.test2);
 console.log('PASS 双标签并行修改');
 await go(p,'english/index.html');await p.locator('button[data-view="library"]').first().click();
 await p.locator('#importTitle').fill('Synthetic Apple Reading 01');await p.locator('#importText').fill('At the end of a school day, we review the class notes and prepare for the next session. '.repeat(5));
 await p.locator('button[data-action="import-article"]').click();await p.waitForTimeout(230);
 assert.ok(await p.evaluate(()=>Store.data.articles.some(a=>a.title.includes('Apple Reading'))));
 assert.ok(!JSON.stringify(await get('/__api/backup/export')).includes('Apple Reading'));
 const a=await p.evaluate(()=>LioraSession.uid);
 await q.locator('.ed-logout-link').click();await p.waitForURL('**/__login**');
 await add('体验小乙');await go(q,'english/index.html');assert.equal(await q.evaluate(()=>Store.data.articles.length),0);
 await go(q,path+'?mode=prep');await q.locator('[data-pstep="2"]').click();assert.equal(await q.locator('[data-rnote]').first().inputValue(),'');
 assert.equal((await context.request.post(origin+'/__api/state',{headers:{Origin:origin,'X-Study-Owner':encodeURIComponent(a)},data:{patch:{weeks:{x:true}}}})).status(),409);
 console.log('PASS 退出关闭旧页，英语、预习、写入身份隔离');
 await q.route('**/__api/study',r=>r.fulfill({status:503,json:{ok:false}}));await go(q,'#/');await q.reload();await q.waitForTimeout(390);
 assert.ok(!(await q.locator('body').innerText()).includes('错题已清零'));
 assert.match(await q.locator('#edSyncText').innerText(),/失败/);assert.deepEqual(errors,[]);console.log('PASS 读取失败提示、无脚本异常');
 }catch(e){console.error(e,errors,reqs.slice(-8));process.exitCode=1;}finally{await finish()}
})()
