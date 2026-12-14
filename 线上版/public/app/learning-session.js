/* 同一浏览器的个人数据通道。服务端的签名会话仍是唯一身份依据。 */
(function () {
  'use strict';
  if (window.LioraSession) return;
  const boot = window.__CLOUD_BOOT__ || {};
  const uid = String(boot.uid || '');
  const ownerKey = 'liora.active.v2';
  const prefix = 'liora.v2:' + encodeURIComponent(uid) + ':';
  const queuePrefix = prefix + 'pending:';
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
    return [...new Set(all.concat([...volatile.keys()]))].filter(k => k.startsWith(queuePrefix));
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
      if (e.key?.startsWith(queuePrefix)) {
        const affected = e.key.slice(queuePrefix.length).split('/')[0];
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
        error.status = response.status;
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
      const wait = Math.min(1050, Number(read(key)) + 1050 - Date.now());
      if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
      check();
      const result = await work();
      if (result !== false) put(key,String(Date.now()));
      return result;
    });
  }
  function post(path, body) {
    return request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  }

  // 每个被修改字段各有记录，未修改字段不会随整页旧快照上传。
  function pending(slot) {
    const start = queuePrefix + slot + '/';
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
      const key = queuePrefix + slot + '/' + name;
      put(key,JSON.stringify({value, rev:crypto.randomUUID()}));
    };
    for (const [k,v] of Object.entries(patch)) {
      if (['weeks','tasks','courseVisits','items','readNotes','readChecks'].includes(k)) {
        for (const [id,val] of Object.entries(v)) add(k+'/'+id,val);
      } else add(k,v);
    }
    retries.delete(slot);
    const memoryOnly = [...volatile.keys()].some(k => k.startsWith(queuePrefix));
    status(slot,memoryOnly ? '本机存储不足' : '待同步',memoryOnly);
    plan(slot,immediate ? 0 : 520);
  }
  function plan(slot,ms) {
    clearTimeout(timers.get(slot));
    timers.set(slot,setTimeout(() => { timers.delete(slot); flush(slot); },ms));
  }
  async function flush(slot) {
    if (closed) return;
    const state = slot === 'state';
    try {
      await write(state?'state':'study',async () => {
        const {raw,patch} = pending(slot);
        if (!Object.keys(raw).length) return false;
        const data = state ? await post('/__api/state',{patch})
          : slot === 'daily' ? await post('/__api/study/focus',{action:'set_daily',day:patch.day,items:patch.entries})
          : await post('/__api/study/prep',{weekKey:slot, patch});
        if (!data.ok || !data.updatedAt) throw new Error('未收到保存回执');
        // 只清理确认成功、其间没有改写的队列项。
        for (const [key,original] of Object.entries(raw)) {
          if (read(key) !== original) continue;
          try { localStorage.removeItem(key); } catch {}
          volatile.delete(key);
        }
        window.dispatchEvent(new CustomEvent('liora:saved',{detail:{slot,data}}));
      });
      retries.delete(slot);
      status(slot,Object.keys(pending(slot).raw).length ? '待同步' : '已同步');
    } catch (e) {
      if (closed) return;
      const n = retries.get(slot) || 0;
      const recoverable = !e.status || e.status === 429 || e.status >= 500;
      if (recoverable && n < 3) {
        retries.set(slot,n+1);
        plan(slot,[1800,4200,9000][n]);
      }
      status(slot,e.status === 401 ? '登录已失效' : volatile.size ? '尚未保存' : '未上传',true,e.message);
      if (!recoverable) window.LioraStudyApi?.toast(e.message);
    }
  }
  function slots() { return [...new Set(keys().map(k => k.slice(queuePrefix.length).split('/')[0]))]; }
  function retry() {
    for (const slot of slots()) { retries.delete(slot); plan(slot, 10); }
    if (labels.has('read') || labels.has('boot')) location.reload();
  }
  window.LioraSession = {uid,prefix,read,put,request,write,post,pending,stage,slots,check,reflect,retry,status};
  if (uid && document.getElementById('app')) retry();
  if (boot.stateUnavailable) status('boot','进度未读取',true);
  window.addEventListener('online',retry);
})();
