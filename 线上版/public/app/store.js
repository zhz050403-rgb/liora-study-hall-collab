/* Liora 学习小屋 · 统一按需数据加载 + 自动防抖云端同步 + 全局搜索 */
(function () {
  'use strict';

  var STATE_KEY = 'xinnan-portal-state-v1';
  var boot = window.__CLOUD_BOOT__ || {};
  var sync = window.LioraSession;
  var LOCAL_KEY = sync.prefix + 'progress';
  var chunks = {index:null, courses:{}, books:{}};
  function decode(raw) {
    try { return JSON.parse(raw || 'null'); } catch { return null; }
  }
  function visitCourse(hash) {
    return typeof hash==='string' && hash.match(/^#\/c\/(accounting|mathematics|computing|economics|english|management|commercial-law|extracurricular)\/(?:term1x?|term2|modules)\/\d+(?:\?|$)/)?.[1];
  }
  function overlay(base,patch) {
    const copy = Object.assign({lastVisit:null},base,patch);
    const prior=visitCourse(base?.lastVisit?.hash);
    copy.courseVisits={...base?.courseVisits};
    if (prior && !copy.courseVisits[prior]) copy.courseVisits[prior]=base.lastVisit;
    Object.assign(copy.courseVisits,patch.courseVisits);
    for (const name of ['tasks','weeks']) {
      copy[name] = Object.assign({},base?.[name]);
      for (const [k,v] of Object.entries(patch[name] || {})) {
        if (v) copy[name][k] = true;
        else delete copy[name][k];
      }
    }
    return copy;
  }
  function snapshot(base) {
    const next = overlay(base,sync.pending('state').patch);
    sync.put(LOCAL_KEY,JSON.stringify(next));
    return next;
  }
  const cloud = decode(boot.data?.[STATE_KEY]);
  const local = decode(sync.read(LOCAL_KEY)) || decode(sync.read(STATE_KEY + ':' + boot.uid));
  // 老版同账号缓存只作首次离线兜底。未确认的编辑另存队列，优先于旧云副本。
  var state = snapshot(cloud || local || {});
  window.addEventListener('liora:saved', e => {
    if (e.detail.slot !== 'state') return;
    const fresh = decode(e.detail.data.data?.[STATE_KEY]);
    if (fresh) state = snapshot(fresh);
  });
  window.addEventListener('storage', e => {
    if (e.key === LOCAL_KEY && e.newValue) state = overlay(decode(e.newValue),sync.pending('state').patch);
  });
  function update(patch) {
    sync.stage('state',patch);
    state = snapshot(overlay(state,patch));
  }
  function weekKey(cid,tid,w) { return cid+':'+tid+':'+w; }
  function isWeekDone(cid,tid,w) { return !!state.weeks[weekKey(cid,tid,w)]; }
  function setWeekDone(cid,tid,w,value) {
    update({weeks:{[weekKey(cid,tid,w)]:!!value}});
    return !!value;
  }
  function toggleWeekDone(cid,tid,w) { return setWeekDone(cid,tid,w,!isWeekDone(cid,tid,w)); }
  function isTaskDone(k) { return !!state.tasks[k]; }
  function setTaskDone(k,value) {
    update({tasks:{[k]:!!value}});
    return !!value;
  }
  function toggleTaskDone(k) { return setTaskDone(k,!isTaskDone(k)); }
  function setLastVisit(hash,title) {
    const last = state.lastVisit;
    if (last && last.hash === hash && last.title === title) return;
    const lastVisit={hash,title:String(title||'').slice(0,80),at:Date.now()};
    const cid=visitCourse(hash);
    update(cid?{lastVisit,courseVisits:{[cid]:lastVisit}}:{lastVisit});
  }
  function getLastVisit() { return state.lastVisit; }
  function courseVisit(course) {
    if (course.placeholder) return null;
    const last=state.lastVisit;
    const saved=last?.hash?.startsWith('#/c/'+course.id+'/')?last:state.courseVisits?.[course.id];
    if (visitCourse(saved?.hash)!==course.id) return null;
    const [,,,term,n]=saved.hash.split('?')[0].split('/');
    const t=course.terms.find(x=>x.id===term);
    return t?.weeks.some(w=>String(w.num)===n)?saved:null;
  }


  function courseProgress(courseMeta) {
    var total = 0, done = 0;
    (courseMeta.terms || []).forEach(function (t) {
      (t.weeks || []).forEach(function (w) {
        total++;
        if (isWeekDone(courseMeta.id, t.id, w.num)) done++;
      });
    });
    return { total: total, done: done, pct: total ? Math.round(done / total * 100) : 0 };
  }

  /* 轻索引按需加载（首屏仅 ~32 KB） */
  // Display order never changes the term/week keys used for drafts, highlights or links.
  function outlineWeeks(w) {
    const match = (w.outline?.label||'').match(/^大纲第\s*(\d+)(?:[–—-](\d+))?\s*周/);
    return match ? [+match[1],+(match[2]||match[1])] : [w.num,w.num];
  }
  function orderCourse(course) {
    const rank = {term1:1, term1x:2, term2:3};
    course.terms?.sort((a,b)=>(rank[a.id]??9)-(rank[b.id]??9));
    for (const t of course.terms||[]) {
      const order=w=>outlineWeeks(w)[0];
      t.weeks.sort((a,b)=>order(a)-order(b)||a.num-b.num);
    }
    return course;
  }
  const title=w=>String(w.title||'').replace(/^(?:Week|模块)\s*\d+\s*[·\-—:：]?\s*/i,'');
  const termText=t=>({term1:'Term 1',term1x:'Term 1 补充',term2:'Term 2',modules:'专题'})[t.id]||t.name||t.id;
  function weekLabel(t,w) {
    if (w.displayLabel) return w.displayLabel;
    const id=(t.id==='modules'?'M':'W')+w.num;
    const pos=w.outline?.label;
    return id+(pos&&pos!=='大纲第 '+w.num+' 周'?' · '+pos:'');
  }
  // Past-paper supplements are opt-in. Never route a student out of the current syllabus.
  function pathFor(terms,current) {
    return terms.filter(t=>(t.id==='term1x')===(current.id==='term1x'));
  }

  // A unit can share its reader with another topic. Only the visible catalogue is flattened.
  const economicsUnits = {
    term1: [
      [0,1,'经济学导航'],
      [1,1,'Introduction to Economics 经济学导论'],
      [2,2,'Production and Technology 生产与技术'],
      [3,3,'Demand and Supply 需求与供给'],
      [4,4,'Market Successes and Failures 市场成效与失灵'],
      [5,5,'Pricing and Income of the Firm and Its Customers 企业定价与收入'],
      [6,6,'Equilibria in Production 生产均衡'],
      [7,7,'Perfect Competition 完全竞争'],
      [8,8,'Monopoly 垄断'],
      [9,9,'Monopolistic Competition and Oligopoly 垄断竞争与寡头垄断']
    ],
    term2: [
      [0,1,'The Circular Flow Model 循环流量模型'],
      [1,1,'Economic Growth and GDP 经济增长与 GDP'],
      [2,2,'Inflation 通货膨胀'],
      [3,3,'Unemployment 失业'],
      [4,4,'Aggregate Demand and Supply 总需求与总供给'],
      [5,5,'Trade and Protection 贸易与保护'],
      [6,6,'Exchange Rates 汇率'],
      [null,7,'复习与巩固'],
      [7,8,'The Financial Sector 金融部门'],
      [8,9,'Monetary Policy 货币政策'],
      [9,10,'The Government Budget and Fiscal Policy 政府预算与财政政策'],
      [10,11,'Interpretation of Economic Statistics 经济统计解读'],
      [11,12,'Using Economic Policy 经济政策应用'],
      [null,13,'Unit 11 Tutorial 与期末复习']
    ]
  };
  function economicsCatalog(course) {
    return course.terms.filter(term=>economicsUnits[term.id]).map(term=>({
      term, rows:economicsUnits[term.id]
        .filter(([,num])=>term.weeks.some(week=>week.num===num))
        .map(([unit,num,name])=>({num,unit,label:unit===null?name:'U'+unit+' '+name}))
    }));
  }
  function economicsOptions(course, termId, weekNum, suffix='') {
    return economicsCatalog(course).map(({term,rows})=>
      '<optgroup label="'+termText(term)+'">'+rows.map(row=>{
        const selected=term.id===termId&&row.num===Number(weekNum)&&row.unit!==0;
        return '<option value="#/c/economics/'+term.id+'/'+row.num+suffix+'"'+(selected?' selected':'')+'>- '+row.label+'</option>';
      }).join('')+'</optgroup>'
    ).join('');
  }
  window.LioraOrder={economicsCatalog,economicsOptions,title,termText,weekLabel,pathFor,orderCourse,outlineWeeks};

  // No persistent course cache across account changes. Only share concurrent requests.
  const inflight = new Map(), recentWeeks = new Map();
  const denied = e => e.status===401 || e.status===403;
  function readJSON(path, validate, attempts=2, owner) {
    // A route owns its week request. Other callers share long-lived reads
    // (index/search/review) that must not be cancelled when switching weeks.
    if (!owner && inflight.has(path)) return inflight.get(path);
    const run=async()=>{
      for (let attempt=1; ; attempt++) {
        if (owner?.aborted) throw new DOMException('已离开本周','AbortError');
        const controller=new AbortController();
        const cancel=()=>controller.abort();
        owner?.addEventListener('abort',cancel,{once:true});
        const timer=setTimeout(()=>controller.abort(),12000);
        try {
          const r=await fetch(path,{credentials:'same-origin',cache:attempt>1?'reload':'default',signal:controller.signal});
          const login = r.redirected && new URL(r.url).pathname==='/__login';
          if (login || !r.ok) throw Object.assign(new Error('课程请求未完成'),{status:login?401:r.status});
          const data=await r.json();
          if (!validate(data)) throw Error('课程内容不完整');
          return data;
        } catch (error) {
          if (owner?.aborted || denied(error) || error.status===404 || attempt>=attempts || navigator.onLine===false) throw error;
        } finally { clearTimeout(timer); owner?.removeEventListener('abort',cancel); }
        await new Promise(ok=>setTimeout(ok,400));
      }
    };
    if (owner) return run();
    const pending=run().finally(()=>inflight.delete(path));
    inflight.set(path,pending);
    return pending;
  }
  async function loadIndex() {
    if (chunks.index) return chunks.index;
    const idx=await readJSON('/data-chunks/index.json?v=20261217-v40',x=>Array.isArray(x?.courses));
    idx.courses.forEach(orderCourse);
    chunks.index=idx;
    return idx;
  }
  async function loadWeek(id,term,num,signal) {
    if (!boot.weekPacks || !['accounting','mathematics','economics','computing','english'].includes(id) ||
        !/^term[12]x?$/.test(term) || !/^\d+$/.test(num)) return loadCourse(id,2,signal);
    const key=id+'/'+term+'-'+Number(num);
    if (recentWeeks.has(key)) return recentWeeks.get(key);
    try {
      const pack=await readJSON('/data-chunks/weeks/'+key+'.json?v=20261217-v40',data=>
        data?.course?.id===id && data.term===term && data.week?.num===Number(num) &&
        data.course.terms?.find(t=>t.id===term)?.weeks?.some(w=>w.num===Number(num)) &&
        (key==='accounting/term1-1'?data.lessons?.length===35:!!data.model?.en),2,signal);
      // Navigation uses all titles, but only this week has a lesson body. Keep it
      // separate from loadCourse() so the flashcard and review views stay complete.
      const course=orderCourse(pack.course);
      const weeks=course.terms.find(t=>t.id===term).weeks;
      weeks[weeks.findIndex(w=>w.num===Number(num))]=pack.week;
      if (id==='english') pack.week.readingLab=pack.model;
      course.weekModel=pack.model;
      course.weekLessons=pack.lessons;
      if (recentWeeks.size>=5) recentWeeks.delete(recentWeeks.keys().next().value);
      recentWeeks.set(key,course);
      return course;
    } catch (e) {
      if (signal?.aborted || denied(e) || navigator.onLine===false) throw e;
      return loadCourse(id,1,signal);
    }
  }

  async function loadCourse(courseId,attempts=2,signal) {
    if (Object.prototype.hasOwnProperty.call(chunks.courses,courseId)) return chunks.courses[courseId];
    const data=await readJSON('/data-chunks/courses/' + encodeURIComponent(courseId) + '.json?v=' + (courseId==='economics'?'20261218-v42':'20261217-v40'),
      x=>x?.id===courseId && Array.isArray(x.terms),attempts,signal);
    const course=orderCourse(data);
    // Pre-class and the new reader use the very same excerpts and task IDs.
    if (courseId === 'english' && window.LioraCourseRoom) {
      try {
        const models = await window.LioraCourseRoom.load(courseId);
        for (const t of course.terms) for (const w of t.weeks) {
          w.readingLab = models[t.id+':'+w.num];
        }
      } catch { /* Original course remains usable offline or during a partial rollout. */ }
    }
    chunks.courses[courseId] = course;
    return chunks.courses[courseId];
  }

  async function loadBook(bookId) {
    if (chunks.books[bookId]) return chunks.books[bookId];
    var r = await fetch('/data-chunks/books/' + encodeURIComponent(bookId) + '.json?v=20261123-v10', { credentials: 'same-origin' });
    if (!r.ok) throw new Error('书籍数据加载失败：' + bookId);
    chunks.books[bookId] = await r.json();
    return chunks.books[bookId];
  }

  /* 全文检索引擎：覆盖全部 107 周核心概念、非价格因素分点、双语笔记、小节标题、必考大题与 112 术语 */
  var searchIdxCache = null;
  async function loadSearchIndex() {
    if (searchIdxCache) return searchIdxCache;
    try {
      var r = await fetch('/data-chunks/search-index.json?v=20261217-v40', { credentials: 'same-origin' });
      if (r.ok) searchIdxCache = await r.json();
    } catch (e) {}
    return searchIdxCache;
  }

  function stemTok(tok) {
    return tok.replace(/(?:ies)$/, 'y').replace(/(?:es|s)$/, '');
  }

  async function searchAll(query) {
    var raw = String(query || '').trim();
    if (!raw) return [];
    var qLower = raw.toLowerCase();
    var tokens = qLower.split(/[\s,，、/]+/).filter(Boolean);
    var scored = [];

    var sIdx = await loadSearchIndex();
    var entries = (sIdx && Array.isArray(sIdx.entries)) ? sIdx.entries : [];
    var allowExtra = boot.role === 'admin' || (boot.perms && boot.perms.extra === true);

    if (entries.length) {
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        if (e.x && !allowExtra) continue;
        var titleL = String(e.t || '').toLowerCase();
        var bodyL = String(e.b || '').toLowerCase();
        var subL = String(e.s || '').toLowerCase();
        var full = titleL + ' ' + subL + ' ' + bodyL;

        var matched = 0;
        var titleHits = 0;
        for (var ti = 0; ti < tokens.length; ti++) {
          var tk = tokens[ti];
          var st = stemTok(tk);
          if (full.indexOf(tk) >= 0 || (st.length >= 3 && full.indexOf(st) >= 0)) {
            matched++;
            if (titleL.indexOf(tk) >= 0 || (st.length >= 3 && titleL.indexOf(st) >= 0)) titleHits++;
          }
        }
        /* 多词查询必须全部命中（或 >= 3 词时至少命中 n-1 词） */
        var minNeed = tokens.length <= 2 ? tokens.length : Math.max(2, tokens.length - 1);
        if (matched < minNeed) continue;

        var score = matched * 20 + titleHits * 35;
        if (titleL.indexOf(qLower) >= 0) score += 80;
        else if (bodyL.indexOf(qLower) >= 0) score += 45;
        if (e.k === 'concept') score += 30;
        else if (e.k === 'note') score += 16;
        else if (e.k === 'qa') score += 12;

        /* 截取命中上下文片段 */
        var bodyRaw = String(e.b || '');
        var pos = bodyL.indexOf(qLower);
        if (pos < 0) {
          for (var j = 0; j < tokens.length; j++) {
            var p2 = bodyL.indexOf(tokens[j]);
            if (p2 >= 0) { pos = p2; break; }
          }
        }
        var snip = '';
        if (bodyRaw) {
          var stPos = Math.max(0, (pos >= 0 ? pos : 0) - 24);
          snip = (stPos > 0 ? '…' : '') + bodyRaw.slice(stPos, stPos + 92) + (stPos + 92 < bodyRaw.length ? '…' : '');
        }
        var href = e.h;
        if (href && href.indexOf('#/c/') === 0) {
          href = href + '?q=' + encodeURIComponent(raw);
        }
        scored.push({ score: score, title: e.t, sub: e.s + (snip ? ' · ' + snip : ''), href: href });
      }
    }

    /* 补充书架匹配 */
    try {
      var idx = await loadIndex();
      (idx.books || []).forEach(function (b) {
        if ((b.nameCn + ' ' + b.name).toLowerCase().indexOf(qLower) >= 0) {
          scored.push({ score: 50, title: '📖 ' + b.nameCn, sub: b.name + ' · ' + b.chapters + ' 章', href: '#/book/' + b.id });
        }
      });
    } catch (e) {}

    scored.sort(function (a, b) { return b.score - a.score; });
    var seenHrefTitle = {};
    var out = [];
    for (var k = 0; k < scored.length && out.length < 18; k++) {
      var key = scored[k].href + '|' + scored[k].title;
      if (seenHrefTitle[key]) continue;
      seenHrefTitle[key] = true;
      out.push(scored[k]);
    }
    return out;
  }

  window.LioraStore = {
    loadIndex, loadWeek, readJSON,
    courseOutline(id) {
      return chunks.index?.courses.find(c=>c.id===id) || chunks.courses[id] ||
        Array.from(recentWeeks.values()).find(c=>c.id===id);
    },
    loadCourse: loadCourse,
    loadBook: loadBook,
    isWeekDone: isWeekDone,
    setWeekDone, setTaskDone,
    toggleWeekDone: toggleWeekDone,
    isTaskDone: isTaskDone,
    toggleTaskDone: toggleTaskDone,
    setLastVisit: setLastVisit,
    getLastVisit: getLastVisit, courseVisit,
    courseProgress: courseProgress,
    searchAll: searchAll
  };
})();
