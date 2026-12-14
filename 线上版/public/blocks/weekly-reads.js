(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const root = document.querySelector('.wr');
  const base = '/__api/weekly-reads';
  const publisher = '/__api/admin/weekly-publisher';
  const paper = el('paper');
  const editor = el('editor');
  const library = el('library');
  const entry = el('entry');
  const idFormat = /^\d{8}-[a-f0-9]{64}$/;
  let archive = [], opened = '', readNumber = 0, listNumber = 0, size = 18;
  let latest = null;

  function node(tag, text = '', className = '') {
    const n = document.createElement(tag);
    n.textContent = text;
    if (className) n.className = className;
    return n;
  }
  async function api(path, data) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const res = await fetch(path, {credentials:'same-origin',cache:'no-store',redirect:'error',
        signal:controller.signal, ...(data ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)} : {})});
      const value = await res.json();
      if (res.status === 401) throw new Error('登录已过期，请重新登录。');
      if (!res.ok || !value.ok) throw new Error(value.error || '存档暂不可用');
      return value;
    } catch (e) {
      if (e.name !== 'Error') throw new Error('暂时无法确认结果，请检查网络后重试。');
      throw e;
    } finally { clearTimeout(timer); }
  }

  // Only interpret a small set of text marks. Never insert supplied HTML.
  function richLine(parent, line) {
    for (const part of line.split(/(\*\*[^*\n]+\*\*)/g)) {
      if (part.startsWith('**') && part.endsWith('**') && part.length>4) parent.append(node('strong',part.slice(2,-2)));
      else parent.append(part);
    }
  }
  function articleView(a) {
    const view = document.createDocumentFragment();
    const words = (a.body.match(/[a-zA-Z0-9]+/g)||[]).length;
    const han = (a.body.match(/[\u3400-\u9fff]/g)||[]).length;
    const minutes = Math.max(1, Math.ceil(words/180 + han/320));
    view.append(node('p',a.edition.replaceAll('-','  /  ')+'      ·      约 '+minutes+' 分钟','date'),node('h2',a.title));
    if (a.titleEn) {
      const en = node('p',a.titleEn,'en');
      en.lang = 'en';
      view.append(en);
    }
    if (a.source || a.url) {
      const by = node('p',a.source,'by');
      if (a.url && new URL(a.url).protocol === 'https:') {
        const link = node('a','阅读原文 ↗');
        link.href = a.url;
        link.target = '_blank';
        link.rel = 'noreferrer noopener';
        by.append(a.source ? '　·　' : '',link);
      }
      view.append(by);
    }
    if (a.intro) view.append(node('p',a.intro,'lead'));
    let list;
    for (const line of a.body.split(/\n/)) {
      const mark = /^(#{1,4}|>|[-*])\s+(.+)$/.exec(line);
      const bullet = mark && ['-','*'].includes(mark[1]);
      if (!bullet) list = null;
      if (!line.trim()) continue;
      if (bullet && !list) { list = node('ul'); view.append(list); }
      const tag = !mark ? 'p' : bullet ? 'li' : mark[1] === '>' ? 'blockquote' : mark[1].length > 2 ? 'h4' : 'h3';
      const block = node(tag);
      richLine(block,mark ? mark[2] : line);
      (list || view).append(block);
    }
    return view;
  }
  function indicate() {
    const box = paper.getBoundingClientRect();
    const full = Math.max(1,box.height - innerHeight + 120);
    const amount = el('readingTools').hidden || library.hidden ? 0 : Math.max(0,Math.min(1,(120-box.top)/full));
    el('readProgress').style.transform = 'scaleX('+amount+')';
  }
  function links() {
    const q = el('find').value.toLowerCase().trim();
    const matches = archive.filter(a => [a.title,a.titleEn,a.edition].join(' ').toLowerCase().includes(q));
    el('count').textContent = matches.length + ' 篇';
    el('issues').replaceChildren(...matches.map(a => {
      const link = node('a');
      link.href = '#'+a.id;
      if (opened === a.id) link.setAttribute('aria-current','page');
      link.append(node('small',a.edition),a.title);
      return link;
    }));
    if (!matches.length) el('issues').append(node('p','没有匹配的标题或日期。'));
  }
  function retry(where, message, action) {
    const button = node('button','重试');
    button.onclick = action;
    where.hidden = false;
    where.replaceChildren(node('span',message+' '),button);
    if (message.includes('登录已过期')) {
      const login = node('a','重新登录 ↗');
      login.href = '/__login?next=/weekly-reads.html';
      login.target = '_blank';
      login.rel = 'noopener';
      where.append('　',login);
    }
  }
  async function openArticle(scroll = false) {
    const n = ++readNumber;
    const id = location.hash.slice(1) || archive[0]?.id;
    opened = id || '';
    links();
    el('readingTools').hidden = true;
    document.title = '每周精选长文 · Liora 的学习小屋';
    paper.replaceChildren();
    indicate();
    if (!id) {
      paper.append(el('empty').content.cloneNode(true));
      return;
    }
    paper.textContent = '正在打开长文…';
    try {
      if (!idFormat.test(id)) throw new Error('文章地址不正确，请从存档选择。');
      const a = latest?.id === id ? latest : (await api(base+'/'+id)).article;
      if (n !== readNumber) return;
      if (a.id !== id) throw new Error('文章编号不符。');
      const at = archive.findIndex(x => x.id === id);
      el('position').textContent = at < 0 ? '每周长文' : (at+1)+' / '+archive.length+'　·　'+(at === 0 ? '最新收录' : '往期长文');
      el('readingTools').hidden = false;
      paper.replaceChildren(articleView(a));
      const end = node('div','','row end');
      const up = node('button','回到篇首 ↑');
      up.onclick = () => el('desk').scrollIntoView({block:'start'});
      end.append(up);
      if (at >= 0 && archive[at+1]) {
        const earlier = node('a','上一篇 · '+archive[at+1].title+' →');
        earlier.href = '#'+archive[at+1].id;
        end.append(earlier);
      }
      paper.append(end);
      document.title = a.title + ' · 每周精选长文';
      if (scroll && !library.hidden) { paper.focus({preventScroll:true}); window.scrollTo(0,0); }
      indicate();
    } catch (e) {
      if (n === readNumber) {
        if (library.classList.contains('focus')) el('focus').click();
        retry(paper,e.message,()=>openArticle());
      }
    }
  }
  async function load() {
    const n = ++listNumber;
    el('notice').hidden = true;
    const items = new Map();
    const seen = new Set();
    let cursor = '';
    try {
      do {
        const page = await api(base+(cursor ? '?cursor='+encodeURIComponent(cursor) : ''));
        if (n !== listNumber) return;
        for (const a of page.items) items.set(a.id,a);
        cursor = page.cursor;
        if (cursor && seen.has(cursor)) throw new Error('存档翻页未完成。');
        seen.add(cursor);
      } while (cursor);
    } catch (e) {
      if (n !== listNumber) return;
      retry(el('notice'),e.message,load);
      if (!location.hash && !latest) {
        if (!opened) paper.textContent = '存档尚未载入，请稍后重试。';
        return;
      }
    }
    if (latest && !items.has(latest.id)) items.set(latest.id,latest);
    archive = [...items.values()].sort((a,b) => b.edition.localeCompare(a.edition));
    el('shelf').hidden = !archive.length;
    await openArticle();
  }
  el('find').oninput = links;
  el('focus').onclick = () => {
    const on = library.classList.toggle('focus');
    el('focus').setAttribute('aria-pressed',String(on));
    el('focus').textContent = on ? '显示存档' : '专注阅读';
    indicate();
  };
  function resize(delta) {
    size = Math.min(26,Math.max(16,size+delta));
    root.style.setProperty('--size',size+'px');
    el('smaller').disabled = size <= 16;
    el('larger').disabled = size >= 26;
    indicate();
  }
  el('smaller').onclick = () => resize(-2);
  el('larger').onclick = () => resize(2);
  window.addEventListener('hashchange',()=>openArticle(true));
  window.addEventListener('scroll',indicate,{passive:true});
  window.addEventListener('resize',indicate);

  if (window.__CLOUD_BOOT__?.role === 'admin') {
    let preview, busy = false;
    const status = el('editorMessage');
    const showEditor = on => {
      editor.hidden = !on;
      library.hidden = on;
      el('compose').hidden = on;
      window.scrollTo(0,0);
      indicate();
    };
    const review = on => {
      entry.hidden = on;
      el('review').hidden = !on;
      el('config').hidden = on;
      status.textContent = '';
      if (!on) { preview = null; el('proof').replaceChildren(); }
    };
    el('compose').hidden = false;
    el('compose').onclick = () => {
      const date = entry.elements.edition;
      if (!date.value) date.value = new Date(Date.now()+28800000).toISOString().slice(0,10);
      showEditor(true);
    };
    el('closeEditor').onclick = () => { if (!busy) showEditor(false); };
    el('revise').onclick = () => { review(false); window.scrollTo(0,0); };
    function wait(on) {
      busy = on;
      for (const x of [entry.querySelector('fieldset'), el('revise'),el('closeEditor'),el('send')]) x.disabled = on;
    }
    const data = () => Object.fromEntries(new FormData(entry));
    entry.onsubmit = async event => {
      event.preventDefault();
      if (busy) return;
      const article = data();
      wait(true);
      status.textContent = '正在检查文章…';
      try {
        const value = await api(base+'/publish',{mode:'preview',article});
        preview = value;
        el('proof').replaceChildren(articleView(value.article));
        review(true);
        el('send').textContent = value.exists ? '打开已收录文章' : '确认发布';
        el('audience').hidden = value.exists;
        if (value.exists) status.textContent = '已收录相同内容，无需重复发布。';
        window.scrollTo(0,0);
      } catch (e) { status.textContent = e.message; }
      finally { wait(false); }
    };
    el('send').onclick = async () => {
      if (!preview || busy) return;
      const article = data();
      wait(true);
      status.textContent = '正在核对收录结果…';
      try {
        if (!preview.exists) {
          const saved = await api(base+'/publish',{mode:'publish',article,confirm:preview.id});
          if (saved.id !== preview.id || saved.mode !== 'publish') throw new Error('尚未收到正确回执，请重试。');
        }
        latest = preview.article;
        history.replaceState(null,'','#'+latest.id);
        entry.reset();
        el('find').value = '';
        review(false);
        showEditor(false);
        await load();
      } catch (e) { status.textContent = e.message+' 编辑内容已留在当前页。'; }
      finally { wait(false); }
    };
    async function configure(payload) {
      const form = el('bind');
      const out = el('connection');
      out.textContent = '正在核对…';
      const buttons = form.querySelectorAll('button');
      buttons.forEach(b=>b.disabled = true);
      try {
        const r = await api(publisher,payload);
        out.textContent = r.configured ? '已配置长文发布工具。' : '外部发布已关闭。';
        el('unbind').hidden = !r.configured;
        if (payload) form.reset();
      } catch (e) { out.textContent = e.message; }
      finally { buttons.forEach(b=>b.disabled = false); }
    }
    el('config').ontoggle = () => { if (el('config').open) configure(); };
    el('bind').onsubmit = e => {
      e.preventDefault();
      if (confirm('允许此指纹对应的工具追加长文？已有指纹将失效。')) configure({digest:e.target.elements.digest.value});
    };
    el('unbind').onclick = () => { if (confirm('停用外部发布工具？已收录的文章会保留。')) configure({disable:true}); };
    window.addEventListener('beforeunload',e=>{
      if (entry.elements.body.value.trim() || entry.elements.title.value.trim()) {e.preventDefault();e.returnValue='';}
    });
  }
  load();
})();
