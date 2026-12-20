/* 同一浏览器的个人数据通道。服务端的签名会话仍是唯一身份依据。 */
(function () {
  'use strict';
  if (window.LioraSession) return;
  const boot = window.__CLOUD_BOOT__ || {};
  const uid = String(boot.uid || '');
  const ownerKey = 'liora.active.v2';
  const prefix = 'liora.v2:' + encodeURIComponent(uid) + ':';
  const queuePrefix = prefix + 'pending:';
  // Old pages only know about prep, progress and daily slots.
  const notePrefix=prefix+'notes:';
  const isNote=slot=>slot.startsWith('annotation:');
  const slotPrefix=slot=>(isNote(slot)?notePrefix:queuePrefix)+slot+'/';
  const queuedKey=k=>k.startsWith(queuePrefix)||k.startsWith(notePrefix);
  const slotOf=k=>k.slice(k.startsWith(notePrefix)?notePrefix.length:queuePrefix.length).split('/')[0];
  const timers = new Map(), retries = new Map(), tails = new Map(), volatile = new Map();
  const labels = new Map();
  let closed = false;

  function read(key) {
    if (volatile.has(key)) return volatile.get(key);
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function put(key, text) {
    try {
      localStorage.setItem(key, text);
      volatile.delete(key);
      return true;
    } catch { volatile.set(key, text); return false; }
  }
  function keys() {
    let all = [];
    try { all = Object.keys(localStorage); } catch {}
    return [...new Set(all.concat([...volatile.keys()]))].filter(queuedKey);
  }
  function leave() {
    if (closed) return;
    closed = true;
    timers.forEach(clearTimeout);
    document.documentElement.style.visibility = 'hidden';
    location.replace('/__login?logged_out=1');
  }
  function check() {
    if (!uid || closed || read(ownerKey) !== uid) throw new Error('登录账号已变化，请刷新后再试');
  }
  if (uid) {
    put(ownerKey, uid);
    window.addEventListener('storage', e => {
      if (e.key === ownerKey && e.newValue !== uid) leave();
      if (e.key === prefix + 'restored' && !closed) location.reload();
      if (e.key && queuedKey(e.key)) {
        const affected = slotOf(e.key);
        if (!e.newValue && !slots().includes(affected)) labels.delete(affected);
        reflect();
      }
    });
    document.addEventListener('click', e => {
      if (e.target.closest('a[href="/__logout"],a[href*="/__login?switch=1"]')) {
        put(ownerKey, '');
        closed = true;
        timers.forEach(clearTimeout);
      }
    }, true);
    window.addEventListener('pageshow', e => {
      if (e.persisted) {
        document.documentElement.style.visibility = 'hidden';
        location.reload();
      }
    });
    window.addEventListener('beforeunload',e=>{
      if (closed || ![...volatile.keys()].some(queuedKey)) return;
      e.preventDefault();
      e.returnValue='';
    });
    window.addEventListener('pagehide', e => {
      if (e.persisted) document.documentElement.style.visibility = 'hidden';
    });
  }

  function reflect() {
    const bad = [...labels.values()].find(l => l.error);
    const waiting = keys().length || timers.size;
    const text = bad ? bad.text : waiting ? '待同步' : '已同步';
    const el = document.getElementById('edSyncText'), dot = document.getElementById('edSyncDot');
    if (el) {
      el.textContent = text;
      el.hidden = false;
      el.style.display = 'inline';
      el.setAttribute('role', 'status');
      el.style.color = bad ? '#952d21' : waiting ? '#795019' : '#235c49';
    }
    if (dot) dot.style.background = bad ? '#a92a2a' : waiting ? '#aa741e' : '#1d6b48';
    const chip = document.getElementById('edSyncChip');
    if (chip) chip.title = bad?.description || text;
    const retry = document.getElementById('lhRetrySync');
    if (retry) retry.hidden = !(bad && (waiting || labels.has('read') || labels.has('boot')));
  }
  function status(slot, text, error, description) {
    if (error) labels.set(slot,{text, error, description});
    else labels.delete(slot);
    reflect();
    window.dispatchEvent(new CustomEvent('liora:sync',{detail:{slot,text,error:!!error}}));
  }

  async function request(url, options = {}) {
    check();
    const headers = new Headers(options.headers);
    headers.set('X-Study-Owner', encodeURIComponent(uid));
    headers.set('Accept','application/json');
    const c = new AbortController();
    const timer = setTimeout(() => c.abort(), 15000);
    try {
      const response = await fetch(url, {...options, headers, credentials:'same-origin',cache:'no-store',signal:c.signal});
      check();
      const json = await response.json().catch(() => null);
      check();
      if (!response.ok || !json || json.ok === false || (options.method === 'POST' && json.ok !== true)) {
        const error = new Error(json?.error || '请求失败，请重试');
        // A 2xx response with a missing/truncated body is not a receipt.
        error.status = response.ok ? 0 : response.status;
        if (json?.ownerChanged) leave();
        throw error;
      }
      return json;
    } finally { clearTimeout(timer); }
  }
  function lock(bucket, work) {
    const name = prefix + 'lock:' + bucket;
    if (navigator.locks) return navigator.locks.request(name, work);
    const p = (tails.get(name) || Promise.resolve()).catch(() => {}).then(work);
    tails.set(name,p);
    return p;
  }
  // 同一用户、同一 KV 键的写入串行；计时跨标签共享。
  function write(bucket, work) {
    return lock(bucket, async () => {
      const key = prefix + 'wrote:' + bucket;
      const last=Math.max(Number(read(key))||0,Number(read(prefix+'sent:'+bucket))||0);
      const wait = Math.min(1050, last + 1050 - Date.now());
      if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
      // Same account, one active save across tabs. Different KV partitions
      // cool down independently, so a delayed retry does not block other edits.
      return lock('sending',async () => {
        check();
        const result = await work();
        if (result !== false) put(key,String(Date.now()));
        return result;
      });
    });
  }
  function post(path, body) {
    const json=JSON.stringify(body);
    const queued=path==='/__api/state'||path==='/__api/study/prep'||
      (path==='/__api/study/annotations' && body.note!==undefined)||
      (path==='/__api/study/focus' && body.action==='set_daily');
    // A closing page may not receive the response. Leave its local revision
    // pending and pace the next tab from dispatch, not only from acknowledgement.
    if (queued) put(prefix+'sent:'+(path==='/__api/state'?'state':'study'),String(Date.now()));
    const keepalive=queued && new TextEncoder().encode(json).length<=48*1024;
    return request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:json,keepalive});
  }

  // 每个被修改字段各有记录，未修改字段不会随整页旧快照上传。
  function pending(slot) {
    const start = slotPrefix(slot);
    const raw = {}, patch = {};
    for (const k of keys()) {
      if (!k.startsWith(start)) continue;
      const text = read(k);
      if (!text) continue;
      const field = k.slice(start.length);
      const [name,...ids] = field.split('/');
      const id = ids.join('/');
      let v;
      try { v = JSON.parse(text).value; } catch { labels.set('corrupt',{text:'待传记录损坏',error:true}); continue; }
      if (id) (patch[name] ||= {})[id] = v;
      else patch[name] = v;
      raw[k] = text;
    }
    return {raw,patch};
  }
  function stage(slot, patch, immediate) {
    check();
    const add = (name, value) => {
      const key = slotPrefix(slot) + name;
      put(key,JSON.stringify({value, rev:crypto.randomUUID()}));
    };
    for (const [k,v] of Object.entries(patch)) {
      if (['weeks','tasks','courseVisits','items','readNotes','readChecks'].includes(k)) {
        for (const [id,val] of Object.entries(v)) add(k+'/'+id,val);
      } else add(k,v);
    }
    retries.delete(slot);
    const memoryOnly = [...volatile.keys()].some(queuedKey);
    status(slot,memoryOnly ? '本机存储不足' : '待同步',memoryOnly);
    if (isNote(slot)) return flush(slot,true);
    plan(slot,immediate ? 0 : 520);
  }
  function plan(slot,ms) {
    clearTimeout(timers.get(slot));
    timers.set(slot,setTimeout(() => { timers.delete(slot); flush(slot); },ms));
  }
  function confirms(slot,patch,data) {
    if (data?.ok!==true || !Number.isFinite(data.updatedAt) || data.updatedAt<=0) return false;
    if (slot==='state') {
      let progress;
      try { progress=JSON.parse(data.data['xinnan-portal-state-v1']); } catch { return false; }
      if (!progress || !progress.weeks || !progress.tasks) return false;
      for (const group of ['weeks','tasks']) {
        for (const [k,v] of Object.entries(patch[group]||{})) {
          if (!!progress[group][k]!==v) return false;
        }
      }
      const visited=(a,b)=>a && (a.at>b.at || (a.at===b.at && a.hash===b.hash));
      if (patch.lastVisit && !visited(progress.lastVisit,patch.lastVisit)) return false;
      return Object.entries(patch.courseVisits||{}).every(([k,v])=>visited(progress.courseVisits?.[k],v));
    }
    if (isNote(slot)) return data.item?.id===patch.note.id && data.item.note===patch.note.note;
    if (slot==='daily') return data.dailyFocus?.day===patch.day && Array.isArray(data.dailyFocus.items);
    const rec=data.record;
    if (data.weekKey!==slot || !rec?.items || !rec.readChecks || !rec.readNotes) return false;
    for (const field of ['step','activeItemId']) {
      if (field in patch && rec[field]!==patch[field]) return false;
    }
    for (const field of ['readChecks','readNotes']) {
      for (const [id,value] of Object.entries(patch[field]||{})) {
        if ((rec[field][id]??'')!==value) return false;
      }
    }
    // Match the fields we actually submitted, including structured answers.
    // The server supplies updatedAt and fills in missing journal columns.
    function matches(expected,actual) {
      if (expected===null) return actual==='' || actual===null;
      if (typeof expected!=='object') return expected===actual;
      if (!actual || typeof actual!=='object') return false;
      if (Array.isArray(expected) && expected.length!==actual.length) return false;
      return Object.keys(expected).every(k=>k==='updatedAt'||matches(expected[k],actual[k]));
    }
    return matches(patch.items||{},rec.items);
  }
  async function saveAnnotation(input) {
    check();
    const path='/__api/study/annotations';
    const id=input.id || 'hl_'+crypto.randomUUID();
    const slot='annotation:'+encodeURIComponent(id);
    if (input.action==='delete' && pending(slot).patch.note) throw new Error('还有未上传的批注，请先重试同步');
    if (input.note===undefined || (input.action && input.action!=='update') ||
        (!input.note && !input.action) || (boot.perms?.highlight===false && boot.role!=='admin')) {
      return write('study',()=>post(path,input));
    }
    const note=String(input.note).trim();
    if (note.length>2000) throw new Error('批注请控制在 2000 字以内');
    return stage(slot,{note:{...input,id,note}});
  }
  async function flush(slot,interactive=false) {
    if (closed) return;
    const state = slot === 'state';
    try {
      const receipt=await write(state?'state':'study',async () => {
        const {raw,patch} = pending(slot);
        if (!Object.keys(raw).length) return false;
        const data = state ? await post('/__api/state',{patch})
          : isNote(slot) ? await post('/__api/study/annotations',patch.note)
          : slot === 'daily' ? await post('/__api/study/focus',{action:'set_daily',day:patch.day,items:patch.entries})
          : await post('/__api/study/prep',{weekKey:slot, patch});
        if (!confirms(slot,patch,data)) throw new Error('云端未确认这次修改，已保留待传内容');
        // 只清理确认成功、其间没有改写的队列项。
        for (const [key,original] of Object.entries(raw)) {
          if (read(key) !== original) continue;
          try { localStorage.removeItem(key); } catch {}
          volatile.delete(key);
        }
        window.dispatchEvent(new CustomEvent('liora:saved',{detail:{slot,data}}));
        if (isNote(slot) && !interactive) window.LioraHighlighter?.refresh();
        return data;
      });
      retries.delete(slot);
      status(slot,Object.keys(pending(slot).raw).length ? '待同步' : '已同步');
      return receipt;
    } catch (e) {
      if (closed) return;
      const n = retries.get(slot) || 0;
      const recoverable = !e.status || e.status === 429 || e.status >= 500;
      if (recoverable && n < 3) {
        retries.set(slot,n+1);
        plan(slot,[1800,4200,9000][n]);
      }
      const detail=recoverable && !volatile.size ? '本机已保留，'+(n<3?'正在自动重试':'请点击重试') : e.message;
      status(slot,e.status === 401 ? '登录已失效' : volatile.size ? '尚未保存' :
        e.status===400 ? (state ? '学习进度' : isNote(slot) ? '高亮或批注' :
          slot==='daily' ? '每日任务' : '预习草稿')+'未同步' : '未上传',true,detail);
      if (interactive) throw new Error('批注未确认。'+detail);
      if (!recoverable) window.LioraStudyApi?.toast(e.message);
    }
  }
  function slots() { return [...new Set(keys().map(slotOf))]; }
  function retry() {
    for (const slot of slots()) { retries.delete(slot); plan(slot, 10); }
    if (labels.has('read') || labels.has('boot')) location.reload();
  }
  window.LioraSession = {uid,prefix,read,put,request,write,post,saveAnnotation,pending,stage,slots,check,reflect,retry,status};
  if (uid && document.getElementById('app')) retry();
  if (boot.stateUnavailable) status('boot','进度未读取',true);
  window.addEventListener('online',retry);
  document.addEventListener('visibilitychange',()=>{
    if (closed || document.hidden || navigator.onLine===false) return;
    for (const slot of slots()) {
      if (retries.get(slot)===3 && !timers.has(slot)) {
        retries.delete(slot);
        plan(slot,100);
      }
    }
  });
})();
