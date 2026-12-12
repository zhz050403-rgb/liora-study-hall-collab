const {setup}=require('./harness.cjs'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const {page,go,add,login,finish,reqs,errors,fsFail,context,origin}=await setup(process.argv[2]);
 const p=await page(), $=s=>p.locator(s).first(), course='#/c/accounting/term1/1';
 try{
 await add('模拟甲');await go(p,'todo.html');await $('#tdInput').fill('独立练习');await $('#tdAdd').click();assert.match(await p.locator('body').innerText(),/独立练习/);
 await go(p,'english/index.html');
 await p.evaluate(()=>{Store.data.vocab.push({id:'abc',word:'receipt'});Store.data.settings.apiKey='local-fixture-only';Store.save()});
 await $('[data-view=settings]').click();
 const download=p.waitForEvent('download');await $('[data-action=settings-export]').click();const artifact=await download;const data=JSON.parse(fs.readFileSync(await artifact.path(),'utf8'));
 assert.equal(data.data.settings.apiKey,undefined);assert.equal(data.data.vocab[0].word,'receipt');
 await p.evaluate(()=>{Store.data.vocab=[];Store.save()});p.once('dialog',d=>d.accept());await $('#importFile').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 await p.waitForFunction(()=>Store.data.vocab.length===1);
 console.log('PASS 英语备份排除私密配置，确认后恢复');
 await go(p,course+'?unit=1&page=13');
 await p.evaluate(()=>{const node=document.querySelector('#body .cn');const range=document.createRange();range.selectNodeContents(node);const sl=getSelection();sl.removeAllRanges();sl.addRange(range);node.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));});
 await $('[data-hl-pick]').click();await $('mark.lh-hl').waitFor();
 await $('#next').click();await $('#prev').click();await $('mark.lh-hl').waitFor();
 await go(p,'#/annotations');await $('[data-an-jump]').click();await $('mark.lh-hl').waitFor();assert.match(p.url(),/page=13/);
 console.log('PASS 高光创建、翻回原页、从高光集定位');
 await p.route('**/__api/study/prep',r=>r.fulfill({status:503,json:{ok:false}}));
 await $('#pin').click();await $('#note').fill('离线问题 A');
 await p.waitForFunction(()=>document.querySelector('#edSyncText').innerText==='未上传');
 await $('.ed-logout-link').click();await p.waitForURL('**/__login**');
 await add('模拟乙');await go(p,'todo.html');assert.doesNotMatch(await p.locator('body').innerText(),/独立练习/);
 await go(p,'english/index.html');assert.equal(await p.evaluate(()=>Store.data.vocab.length),0);
 await go(p,course+'?unit=1&page=13');assert.equal(await $('#note').count(),0);assert.equal(await $('mark.lh-hl').count(),0);
 await $('.ed-logout-link').click();await p.waitForURL('**/__login**');await p.unroute('**/__api/study/prep');
 await login('模拟甲');await go(p,course+'?unit=1&page=13');await $('#note').waitFor();assert.equal(await $('#note').inputValue(),'离线问题 A');
 await p.waitForFunction(()=>!LioraSession.slots().length);
 await go(p,'english/index.html');assert.equal(await p.evaluate(()=>Store.data.vocab[0].word),'receipt');
 await go(p,'todo.html');assert.match(await p.locator('body').innerText(),/独立练习/);
 assert.equal((await(await context.request.get(origin+'/__api/study')).json()).prepDrafts['accounting:term1:1'].readNotes.u1p13,'离线问题 A');
 console.log('PASS 甲 → 乙 → 甲，包括离线笔记、英语、待办、高光与重登录后补传');
 assert.deepEqual(errors,[]);
 }catch(e){console.log('page',p.url().split('#')[1]);console.error(e,errors.slice(-3),reqs.slice(-3));process.exitCode=1}finally{await finish()}
})()
