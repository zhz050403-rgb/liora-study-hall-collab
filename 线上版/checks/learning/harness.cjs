// Real Worker and public assets; in-memory users and KV, loopback HTTP only.
const fs=require('fs'), path=require('path'), crypto=require('crypto'), http=require('http');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_PATH || 'playwright');
const root=path.resolve(__dirname,'../..'), pub=path.join(root,'public');
const instance=()=>crypto.randomBytes(20).toString('hex');
const mime={js:'application/javascript',html:'text/html',css:'text/css',ico:'image/x-icon',jpeg:'image/jpeg',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',webp:'image/webp',pdf:'application/pdf',woff:'font/woff',woff2:'font/woff2',webmanifest:'application/manifest+json',json:'application/json',mp3:'audio/mpeg'};
async function setup(engine='chrome'){
 const worker=(await import(require("node:url").pathToFileURL(path.join(root,'cloudflare/worker.js')).href)).default;
 const {weekPacks}=await import(require('node:url').pathToFileURL(path.join(root,'scripts/week-packs.mjs')).href);
 const packs=new Map(weekPacks(pub));
 const map=new Map(), reqs=[], errors=[], blocked=[],storeOps=[], fsFail=[];
 const env={SESSION_SECRET:instance(), AUTH_USER:'AuditOwner', STUDY_KV:{
   async get(k,t){storeOps.push(['read',k.split(':')[0]]);const v=map.get(k);return !v?null:t==='json'?JSON.parse(v):v},
   async put(k,v){storeOps.push(['write',k.split(':')[0]]);map.set(k,v)},
   async delete(k){map.delete(k)}
 }, ASSETS:{fetch:async req=>{
   const p=decodeURIComponent(new URL(req.url).pathname),f=path.resolve(pub,'.'+p);
   if(p.startsWith('/data-chunks/weeks/')){
     const data=packs.get(p.slice('/data-chunks/weeks/'.length));
     if(data)return new Response(data,{headers:{'Content-Type':'application/json'}});
   }
   if(!f.startsWith(pub+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){fsFail.push(p);return new Response('not found',{status:404})}
   return new Response(fs.readFileSync(f),{headers:{'Content-Type':(mime[path.extname(f).slice(1)]||'application/octet-stream')}})
 }}};
 const server=http.createServer(async (r,s)=>{
   try{
    const chunks=[];for await(const c of r) chunks.push(c);
    const req=new Request('http://127.0.0.1:'+server.address().port+r.url,{method:r.method,headers:r.headers,body:chunks.length?Buffer.concat(chunks):undefined});
    const result=await worker.fetch(req,env,{waitUntil:prom=>prom.catch(()=>errors.push('local-write'))});
    const body=Buffer.from(await result.arrayBuffer());
    reqs.push({url:r.url.split('?')[0],verb:r.method,status:result.status,bytes:body.length});
    s.writeHead(result.status,Object.fromEntries(result.headers));s.end(body);
   }catch(e){console.log(e.message);s.writeHead(500);s.end('failed');}
 });
 const channel={chrome:'chrome',edge:'msedge'}[engine];
 const browser=await (engine==='webkit'
   ?webkit.launch({executablePath:process.env.WEBKIT_PATH || undefined,headless:true})
   :chromium.launch({channel,headless:true}));
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const origin='http://127.0.0.1:'+server.address().port;
 const pw=instance();
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'zh-CN',timezoneId:'Asia/Shanghai',serviceWorkers:'block'});
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin||['data:','blob:'].includes(u.protocol))return r.continue();blocked.push(u.host);return r.abort()});
 async function add(name){const reg=await context.request.post(origin+'/__register',{data:{user:name,pass:pw},headers:{Origin:origin}});if(!reg.ok()) throw new Error('local synthetic user setup '+reg.status());}
 async function login(user){
  let result=await context.request.post(origin+'/__login',{data:{user,pass:pw},headers:{Origin:origin}});
  if(!result.ok()) throw new Error('test sign-in '+result.status());
 }
 async function page(){const p=await context.newPage();p.on('pageerror',e=>{errors.push(e.message)});p.setDefaultTimeout(5500);return p;}
 const finish=async()=>{await browser.close();server.closeAllConnections();server.close()};
 const go=async(p,hash,wait=380)=>{await p.goto(origin+'/'+hash,{waitUntil:'load'});await p.waitForTimeout(wait);await p.evaluate(()=>document.fonts.ready);};
 return {env,map,origin,browser,context,reqs,storeOps,errors,blocked,fsFail,page,go,add,login,finish};
}
module.exports={setup};
