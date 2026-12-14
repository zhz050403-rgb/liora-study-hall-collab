/* 首页驾驶舱 / 课程中心 / 课外拓展（零破图、锐利无切边 Hero、定制 SVG 课程卡） */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function todayStr() {
    return new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  }
  function diffDays(a, b) {
    return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000);
  }

  function firstWeekHref(c) {
    const term=c.terms?.[0];
    return term ? '#/c/'+c.id+'/'+term.id+'/'+(term.weeks[0]?.num||1) : '#/c/'+c.id;
  }

  function renderCourseCard(c) {
    var p = window.LioraStore.courseProgress(c);
    const resume=window.LioraStore.courseVisit(c);
    var href = resume?.hash || firstWeekHref(c);
    const [,,,term,num]=href.split('?')[0].split('/');
    const termLabel=({term2:'T2',term1x:'补充',term1:'T1'})[term];
    var figCount = Number(c.diagramCount) || 0;
    var badgeHtml = c.placeholder
      ? '<span class="ed-badge" style="font-size:11px;padding:1px 7px;background:#eef5fc;color:var(--navy-800)">🗓️ ' + esc(c.termBadge || 'Term 2 待开课') + '</span>'
      : (figCount ? '<span class="ed-badge ed-badge-gold" style="font-size:11px;padding:1px 7px">📊 ' + figCount + ' 张图解</span>' : '');
    var progMeta = c.placeholder
      ? '<span>开课前准备</span><span>待导入大纲</span>'
      : '<span>已完成 ' + p.done + '/' + p.total + ' 周</span><span>' + p.pct + '%</span>';
    return '<a class="ed-course-card" href="' + esc(href) + '">' +
      '<div class="ed-course-art">' + window.LioraCovers.svgFor(c.id) + '</div>' +
      '<div class="ed-course-body">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">' +
          '<div class="ed-course-code">' + esc(c.shortCode || c.id) + '</div>' +
          badgeHtml +
        '</div>' +
        '<div class="ed-course-title">' + esc(c.nameCn) + '</div>' +
        '<div class="ed-course-en">' + esc(c.name) + '</div>' +
        (resume?'<div class="ed-card-resume">继续上次 · '+esc(termLabel+' W'+num)+' →</div>':'') +
        '<div class="ed-prog-bar"><i style="width:' + (c.placeholder ? 0 : p.pct) + '%"></i></div>' +
        '<div class="ed-prog-meta">' + progMeta + '</div>' +
      '</div>' +
    '</a>';
  }

  async function renderHome(app,page) {
    var idx = await window.LioraStore.loadIndex();
    if (!page.current()) return;
    var api = window.LioraStudyApi;
    var st = await api.loadStudy();
    if (!page.current()) return;
    // Keep the original controls and timer alive across redraws and navigation.
    const dock=document.getElementById('lh-dock');
    const desktop=window.matchMedia('(min-width:1001px)');
    function placeDock() {
      if (!dock || !page.current()) return;
      const spot=desktop.matches && app.querySelector('.ed-course-tools');
      (spot || document.body).append(dock);
    }
    desktop.addEventListener('change',placeDock);
    page.signal.addEventListener('abort',()=>{
      desktop.removeEventListener('change',placeDock);
      if (dock && app.contains(dock)) document.body.append(dock);
    },{once:true});
    var today = todayStr();

    var hasSavedToday = !!(st.dailyFocus && st.dailyFocus.day === today && Array.isArray(st.dailyFocus.items));
    var daily = hasSavedToday
      ? st.dailyFocus.items.map(item => ({...item}))
      : [
          { id: 'd1', text: '预习本周内容，带着一道问题读讲义', minutes: 30, done: false },
          { id: 'd2', text: '回顾一道本周练习，写下仍不确定的地方', minutes: 15, done: false },
          { id: 'd3', text: '英语工作台：精读定位 + 生词复习打卡', minutes: 20, done: false }
        ];
    var editingIdx = -1;

    const now=Date.now();
    var dueMistakes = (st.mistakes || []).filter(function (m) { return !m.mastered && (!m.nextReviewAt || m.nextReviewAt <= now); }).length;
    var focusMins = (st.focusSessions || []).filter(function (f) { return f.day === today; }).reduce(function (a, b) { return a + (Number(b.minutes) || 0); }, 0);
    var last = window.LioraStore.getLastVisit();

    var curWeek = 0;
    var exams = (window.STUDY_PLAN && Array.isArray(window.STUDY_PLAN.exams)) ? window.STUDY_PLAN.exams : [];
    if (window.STUDY_PLAN && window.STUDY_PLAN.anchor && window.STUDY_PLAN.anchor.term1Start) {
      var ds = diffDays(window.STUDY_PLAN.anchor.term1Start, today);
      if (ds >= 0) curWeek = Math.floor(ds / 7) + 1;
    }
    var upcoming = exams
      .filter(function (e) { return !e.done && e.date && diffDays(today, e.date) >= -6; })
      .sort(function (a, b) { return a.date.localeCompare(b.date); })
      .slice(0, 4);

    if (curWeek > 14) curWeek = 0;
    var mainCourses = (idx.courses || []).filter(function (c) { return !c.extra; });
    var prepCourses = mainCourses.filter(function (c) { return !c.placeholder; });
    if (last?.hash?.startsWith('#/c/') && !idx.courses.some(c=>last.hash.startsWith('#/c/'+c.id+'/'))) last=null;
    var allPreps = st.prepDrafts || {};
    var selectedPrepWeek = {};
    const courseLinks=new Map();
    prepCourses.forEach(function (c) {
      const visit=window.LioraStore.courseVisit(c);
      const saved=visit?.hash.split('?')[0];
      for (const t of c.terms) for (const w of t.weeks) {
        const key=[c.id,t.id,w.num].join(':'), route='#/c/'+c.id+'/'+t.id+'/'+w.num;
        const match=saved===route;
        if (match) selectedPrepWeek[c.id]=key;
        const resume=match && !visit.hash.includes('mode=prep');
        courseLinks.set(key,{topic:window.LioraOrder.title(w),url:resume?visit.hash:route,
          link:resume?'继续学习':'进入本周',resume,preview:match&&!resume,
          short:window.LioraOrder.termText(t).replace('Term ','T')+' · '+window.LioraOrder.weekLabel(t,w).replace(/ /g,'')});
      }
      if (selectedPrepWeek[c.id]) return;
      var t0 = (c.terms && c.terms[0]) ? c.terms[0] : null;
      var ws = (t0 && t0.weeks) ? t0.weeks : [];
      var defW = ws.length ? ws[0].num : 1;
      if (curWeek > 0) {
        const aligned=ws.find(w=>{
          const [start,end]=window.LioraOrder.outlineWeeks(w);
          return start<=curWeek&&curWeek<=end;
        });
        if(aligned)defW=aligned.num;
      }
      /* 如果这门课有最近预习过的周次，默认停在最近预习的那一周 */
      var latestTs = 0;
      const valid = new Set(c.terms.flatMap(t=>t.weeks.map(w=>[c.id,t.id,w.num].join(':'))));
      Object.keys(allPreps).forEach(function (k) {
        if (valid.has(k)) {
          var rec = allPreps[k];
          if (rec && (rec.updatedAt || 0) > latestTs) {
            latestTs = rec.updatedAt || 0;
            selectedPrepWeek[c.id] = k;
          }
        }
      });
      if (!selectedPrepWeek[c.id] && t0) {
        selectedPrepWeek[c.id] = c.id + ':' + t0.id + ':' + defW;
      }
    });

    function prepStatus(curKey) {
      var rec = allPreps[curKey] || null;
      var sm = rec && rec.summary ? rec.summary : null;
      var watchCnt = sm ? ((sm.watchRead || 0) + (sm.unsure || 0) + (sm.stuck || 0)) : 0;
      const finished = sm && (sm.totalRead+sm.totalItems)>0 && sm.doneRead===sm.totalRead &&
        sm.solved+sm.cleared===sm.totalItems && !watchCnt;
      var statusBadge = st.unavailable ? '<span class="ed-badge">暂未读取</span>' : !sm
        ? '<span class="ed-badge" style="font-size:11px">待预习</span>'
        : (watchCnt > 0
          ? '<span class="ed-badge ed-badge-red" style="font-size:11px">🔴 ' + watchCnt + ' 处必盯</span>'
          : finished ? '<span class="ed-badge ed-badge-green" style="font-size:11px">✓ 已预习</span>' :
            '<span class="ed-badge">预习中</span>');
      var parts = curKey.split(':');
      var targetHref = parts.length === 3 ? ('#/c/' + parts[0] + '/' + parts[1] + '/' + parts[2] + '?mode=prep') : '#/courses';
      var metaTxt = st.unavailable ? '请在顶栏重试' : sm
        ? ('已读 ' + (sm.doneRead || 0) + '/' + (sm.totalRead || 0) + ' · 已做 ' + ((sm.solved || 0) + (sm.unsure || 0) + (sm.stuck || 0) + (sm.cleared || 0)) + '/' + (sm.totalItems || 0) + ' 题')
        : (courseLinks.get(curKey)?.preview ? '已打开预习 · 等待作答' : '未开始预习 · 约 20–30 分钟');
      const started=sm || courseLinks.get(curKey)?.preview;
      return {statusBadge,metaTxt,targetHref,label:finished ? '回顾预习' : started ? '继续预习' : '开始预习'};
    }

    function draw() {
      if (!page.current()) return;
      var taskRows = daily.length ? daily.map(function (it, i) {
        if (editingIdx === i) {
          return '<div class="ed-hero-task">' +
            '<div class="ed-task-edit-row">' +
              '<input id="edEditTaskTxt" maxlength="160" class="ed-task-edit-inp" value="' + esc(it.text) + '" placeholder="输入任务内容…">' +
              '<input id="edEditTaskMin" class="ed-task-min-inp" type="number" min="5" max="240" value="' + (Number(it.minutes) || 25) + '" title="预计分钟数">' +
              '<span style="font-size:11.5px;opacity:.75">m</span>' +
              '<button type="button" class="ed-btn ed-btn-gold ed-btn-sm" data-hsave="' + i + '" style="min-height:26px;padding:2px 8px;font-size:12px">保存</button>' +
              '<button type="button" class="ed-task-icon-btn" data-hcancel title="取消">✕</button>' +
            '</div>' +
          '</div>';
        }
        return '<div class="ed-hero-task' + (it.done ? ' done' : '') + '">' +
          '<input type="checkbox" data-hchk="' + i + '"' + (it.done ? ' checked' : '') + '>' +
          '<span class="ed-task-txt" data-hedit="' + i + '" title="点击编辑任务">' + esc(it.text) + '</span>' +
          '<small style="opacity:.78;white-space:nowrap">' + (Number(it.minutes) || 25) + 'm</small>' +
          '<button type="button" class="ed-task-icon-btn" data-hedit="' + i + '" title="编辑这条任务">✎</button>' +
          '<button type="button" class="ed-task-icon-btn" data-hdel="' + i + '" title="移除">×</button>' +
        '</div>';
      }).join('') : '<div style="padding:10px 4px;font-size:13px;color:rgba(240,245,251,.72);text-align:center">今日任务已清空，在下方添加一条新任务吧 ✨</div>';

      var examRows = upcoming.map(function (e) {
        var d = diffDays(today, e.date);
        var cls = d <= 14 ? 'ed-badge-red' : 'ed-badge-gold';
        var tag = d < 0 ? '本周进行中' : (d === 0 ? '今天' : ('剩 ' + d + ' 天'));
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px dashed var(--line-2);font-size:13.5px">' +
          '<div><b>' + esc(e.subj) + '</b> · ' + esc(e.name) + ' <span style="color:var(--muted);font-size:12px">(' + esc(e.weight) + ')</span></div>' +
          '<span class="ed-badge ' + cls + '">' + tag + '</span>' +
        '</div>';
      }).join('') || '<p style="color:var(--muted);font-size:13.5px;margin:0">近期无紧迫考核，按周节奏稳步推进即可。</p>';

      app.innerHTML = '<div class="ed-container">' +
        (prepCourses.length?'<nav class="home-subjects" aria-label="直接进入课程">'+prepCourses.map(c=>
          '<a href="'+esc(firstWeekHref(c))+'">'+esc(({accounting:'会计',economics:'经济学',mathematics:'数学',computing:'计算机',english:'英语'})[c.id]||c.nameCn)+'</a>'
        ).join('')+'</nav>':'')+
        '<section class="ed-hero ed-hero-art ed-hero-art-home">' +
          '<div>' +
            '<div class="ed-hero-kicker">UNSW FOUNDATION 2026 · PRIVATE STUDY HALL</div>' +
            '<h1>欢迎回到 Liora 的学习小屋</h1>' +
            '<p>' + (curWeek ? '当前推算 <b>Term 1 · Week ' + curWeek + '</b> · ' : '') +
              (st.unavailable ? '暂时无法统计专注时间' : '今日已专注 <b>' + focusMins + ' 分钟</b>') +
              (st.unavailable ? ' · 学习记录暂未读取' : dueMistakes ? ' · 今日待复习错题 <b>' + dueMistakes + ' 题</b>' : ' · 今日暂无待复习错题') +
              '。选好今天最重要的一件事，直接开始。</p>' +
            '<div class="ed-hero-actions">' +
              (last ? '<a class="ed-btn ed-btn-gold" href="' + esc(last.hash) + '">▶ 继续上次：' + esc(last.title) + '</a>'
                    : prepCourses.length ? '<a class="ed-btn ed-btn-gold" href="'+esc(firstWeekHref(prepCourses[0]))+'">开始第一周预习 →</a>'
                    : '<a class="ed-btn ed-btn-gold" href="#/courses">课程中心 →</a>') +
              '<a class="ed-btn" style="background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.32)" href="#/handbooks">📚 全科通关手册</a>' +
              ((!window.__CLOUD_BOOT__ || !window.__CLOUD_BOOT__.role || window.__CLOUD_BOOT__.role === 'admin' || (window.__CLOUD_BOOT__.perms && window.__CLOUD_BOOT__.perms.ai) || window.__CLOUD_BOOT__.hasAiPerm)
                ? '<button type="button" id="edHomeOpenAI" class="ed-btn" style="background:rgba(219,188,115,.22);color:#fff;border-color:rgba(235,208,148,.55)">🤖 打开 AI 伴学</button>'
                : '') +
              '<a class="ed-btn" style="background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.32)" href="guide.html">📖 怎么学最提分</a>' +
              '<a class="ed-btn" style="background:rgba(255,255,255,.10);color:#fde8e8;border-color:rgba(255,190,190,.42)" href="/__logout">🚪 退出 / 切换账号</a>' +
            '</div>' +
          '</div>' +
          '<div class="ed-hero-card">' +
            '<div class="ed-hero-card-head"><span>✦ 今日首要焦点（点 ✎ 可编辑）</span><span>' + esc(today) + '</span></div>' +
            taskRows +
            '<div style="display:flex;gap:6px;margin-top:10px;align-items:center">' +
              '<input id="edNewTask" maxlength="160" placeholder="添加今日任务（回车添加）…" style="flex:1;min-width:0;height:32px;padding:0 10px;border-radius:8px;border:1px solid rgba(255,255,255,.28);background:rgba(0,0,0,.28);color:#fff;font-size:13px">' +
              '<input id="edNewTaskMin" class="ed-task-min-inp" type="number" min="5" max="240" value="25" title="预计分钟数" style="height:32px">' +
              '<button id="edAddTask" class="ed-btn ed-btn-gold ed-btn-sm">添加</button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="ed-home-prep-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
            '<div>' +
              '<b style="font-family:var(--serif);font-size:17px;color:var(--navy-900)">选课与预习</b>' +
              '<div style="font-size:12.5px;color:var(--muted);margin-top:2px">每科保留上次学习的位置。选择周次后，可以先预习，也可以直接进入课程。</div>' +
            '</div>' +
            '<div class="ed-course-tools"><span class="ed-badge ed-badge-gold">先作答，再看中英解析</span></div>' +
          '</div>' +
          '<div class="ed-home-prep-grid">' + prepCourses.map(function (c) {
            var curKey = selectedPrepWeek[c.id] || '';
            const {statusBadge,metaTxt,targetHref,label}=prepStatus(curKey);
            const active=courseLinks.get(curKey);
            var optsHtml = [];
            (c.terms || []).forEach(function (t) {
              (t.weeks || []).forEach(function (w) {
                var k = c.id + ':' + t.id + ':' + w.num;
                var lbl = window.LioraOrder.termText(t)+' · '+window.LioraOrder.weekLabel(t,w)+'　'+window.LioraOrder.title(w);
                optsHtml.push('<option value="'+esc(k)+'" data-label="'+esc(lbl)+'"'+(k===curKey?' selected':'')+'>'+
                  esc(k===curKey?active.short:lbl)+'</option>');
              });
            });
            return '<div class="ed-home-prep-item">' +
              '<div class="ed-home-prep-top"><b>' + esc(c.nameCn) + '</b>' + statusBadge + '</div>' +
              '<select class="ed-home-prep-sel" aria-label="'+esc(c.nameCn)+'预习周次" data-prepsel="' + esc(c.id) + '">' + optsHtml.join('') + '</select>' +
              '<div class="ed-week-topic" title="'+esc(active.topic)+'">'+esc(active.topic)+'</div>'+
              '<div class="ed-home-prep-meta">' + esc(metaTxt) + '</div>' +
              '<div class="ed-course-actions"><a class="ed-btn ed-btn-sm ed-btn-primary" href="'+esc(targetHref)+'">'+esc(label)+' →</a>'+
              '<a class="ed-enter-week" data-resume="'+active.resume+'" href="'+esc(active.url)+'">'+esc(active.link)+' →</a></div>'+
            '</div>';
          }).join('') + '</div>' +
        '</section>' +

        '<div class="ed-section-head"><h2>我的核心课程</h2><span class="sub">先预习，再读讲义、做练习，最后复习疑问。</span></div>' +
        '<div class="ed-course-grid">' + mainCourses.map(renderCourseCard).join('') + '</div>' +

        '<div class="ed-section-head"><h2>提分工具与近期考期</h2><span class="sub">错题遗忘曲线 · 术语闪卡 · 多科刷题 · 4 色高光集</span></div>' +
        '<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:18px" class="ed-home-lower">' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px">' +
            '<a class="ed-card" style="border-left:3.5px solid var(--gold);text-decoration:none" href="#/handbooks"><b style="color:var(--navy-900)">📚 全科通关手册</b><div style="font-size:12.5px;color:var(--muted);margin-top:4px">双学期考核规则、公式卡、Excel 函数与避坑表</div></a>' +
            '<a class="ed-card" style="border-left:3.5px solid var(--gold);text-decoration:none" href="#/mistakes"><b style="color:var(--navy-900)">🔁 全科错题本 ' + (dueMistakes ? '<span class="ed-badge ed-badge-red">' + dueMistakes + '待复习</span>' : '') + '</b><div style="font-size:12.5px;color:var(--muted);margin-top:4px">1/3/7/14 天遗忘曲线自动推回重刷</div></a>' +
            '<a class="ed-card" style="border-left:3.5px solid var(--gold);text-decoration:none" href="#/flashcards"><b style="color:var(--navy-900)">🃏 中英术语闪卡</b><div style="font-size:12.5px;color:var(--muted);margin-top:4px">' + (idx.glossaryCount || 112) + ' 条全英文核心术语速背</div></a>' +
            '<a class="ed-card" style="border-left:3.5px solid var(--gold);text-decoration:none" href="#/exam-packs"><b style="color:var(--navy-900)">🎯 多科闭卷刷题</b><div style="font-size:12.5px;color:var(--muted);margin-top:4px">五科高频题 + 会计 U1–6 官方原题库</div></a>' +
            '<a class="ed-card" style="border-left:3.5px solid var(--gold);text-decoration:none" href="#/annotations"><b style="color:var(--navy-900)">🖍️ 我的高光集 (' + ((st.annotations || []).length) + ')</b><div style="font-size:12.5px;color:var(--muted);margin-top:4px">全站 4 色荧光笔高光与个人批注汇总</div></a>' +
            '<a class="ed-card" style="border-left:3.5px solid var(--gold);text-decoration:none" href="bilingual-video.html"><b style="color:var(--navy-900)">🎬 五科中英视频</b><div style="font-size:12.5px;color:var(--muted);margin-top:4px">会计 / 经济 / 数学 / 计算机 / 英语全覆盖</div></a>' +
          '</div>' +
          '<div class="ed-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-family:var(--serif);font-size:16px;color:var(--navy-900)">📅 近期考试倒计时</b><a href="#/prep" style="font-size:12.5px">完整周计划 →</a></div>' +
            examRows +
            '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">' +
              '<a class="ed-btn ed-btn-sm" href="#/profile">📊 成绩与学习档案</a>' +
              '<a class="ed-btn ed-btn-sm" href="english/index.html">🇬🇧 英语工作台</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

      if (st.unavailable) {
        app.querySelector('.ed-hero-card').textContent = '今日任务暂未读取，请稍后重试。';
      }
      function persistDaily() {
        window.LioraSession.stage('daily',{day:today,entries:daily});
      }

      placeDock();
      var openAiBtn = document.getElementById('edHomeOpenAI');
      if (openAiBtn) openAiBtn.addEventListener('click', function () {
        var dockBtn = document.getElementById('lhDockAI');
        if (dockBtn) dockBtn.click();
      });

      app.querySelectorAll('[data-prepsel]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          // Keep the native picker, page position and unfinished task inputs intact.
          selectedPrepWeek[sel.dataset.prepsel] = sel.value;
          const card=sel.closest('.ed-home-prep-item'), link=card.querySelector('a');
          const status=prepStatus(sel.value);
          card.querySelector('.ed-badge').outerHTML=status.statusBadge;
          card.querySelector('.ed-home-prep-meta').textContent=status.metaTxt;
          link.setAttribute('href',status.targetHref);
          link.textContent=status.label+' →';
          const active=courseLinks.get(sel.value),topic=card.querySelector('.ed-week-topic'),enter=card.querySelector('.ed-enter-week');
          for (const opt of sel.options) opt.textContent=opt.selected?active.short:opt.dataset.label;
          topic.textContent=topic.title=active.topic;
          enter.setAttribute('href',active.url);
          enter.textContent=active.link+' →';
          enter.dataset.resume=String(active.resume);
        });
      });

      app.querySelectorAll('[data-hchk]').forEach(function (chk) {
        chk.addEventListener('change', async function () {
          daily[Number(chk.getAttribute('data-hchk'))].done = chk.checked;
          draw();
          await persistDaily();
        });
      });
      app.querySelectorAll('[data-hedit]').forEach(function (el) {
        el.addEventListener('click', function () {
          editingIdx = Number(el.getAttribute('data-hedit'));
          draw();
          var inp = document.getElementById('edEditTaskTxt');
          if (inp) { inp.focus(); inp.select(); }
        });
      });
      async function saveEdit(idxToSave) {
        var inp = document.getElementById('edEditTaskTxt');
        var minInp = document.getElementById('edEditTaskMin');
        var txt = inp ? inp.value.trim() : '';
        var mins = Math.max(5, Math.min(240, Number(minInp && minInp.value) || 25));
        if (!txt) { api.toast('任务内容不能为空'); return; }
        daily[idxToSave].text = txt;
        daily[idxToSave].minutes = mins;
        editingIdx = -1;
        draw();
        await persistDaily();
        api.toast('今日任务已更新，同步状态见顶栏');
      }
      var saveBtn = app.querySelector('[data-hsave]');
      if (saveBtn) {
        var sIdx = Number(saveBtn.getAttribute('data-hsave'));
        saveBtn.addEventListener('click', function () { saveEdit(sIdx); });
        var editInp = document.getElementById('edEditTaskTxt');
        var editMin = document.getElementById('edEditTaskMin');
        [editInp, editMin].forEach(function (el) {
          if (!el) return;
          el.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter') { ev.preventDefault(); saveEdit(sIdx); }
            else if (ev.key === 'Escape') { editingIdx = -1; draw(); }
          });
        });
      }
      var cancelBtn = app.querySelector('[data-hcancel]');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { editingIdx = -1; draw(); });

      app.querySelectorAll('[data-hdel]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var delIdx = Number(btn.getAttribute('data-hdel'));
          daily.splice(delIdx, 1);
          if (editingIdx === delIdx) editingIdx = -1;
          draw();
          await persistDaily();
        });
      });

      async function doAddTask() {
        var inp = document.getElementById('edNewTask');
        var minInp = document.getElementById('edNewTaskMin');
        var txt = (inp && inp.value || '').trim();
        if (!txt) return;
        if (daily.length >= 6) { api.toast('今日焦点最多保留 6 条'); return; }
        var mins = Math.max(5, Math.min(240, Number(minInp && minInp.value) || 25));
        daily.push({ id: 'd' + Date.now(), text: txt, minutes: mins, done: false });
        editingIdx = -1;
        draw();
        await persistDaily();
        api.toast('已添加今日任务');
      }
      var addBtn = document.getElementById('edAddTask');
      if (addBtn) addBtn.addEventListener('click', doAddTask);
      var newInp = document.getElementById('edNewTask');
      if (newInp) newInp.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); doAddTask(); }
      });
    }
    draw();
  }

  async function renderCourses(app,page) {
    var idx = await window.LioraStore.loadIndex();
    if (!page.current()) return;
    var mainCourses = (idx.courses || []).filter(function (c) { return !c.extra; });
    const active=mainCourses.filter(c=>!c.placeholder);
    const total=active.reduce((n,c)=>n+window.LioraStore.courseProgress(c).total,0);
    const upcoming=mainCourses.filter(c=>c.placeholder).map(c=>c.nameCn).join('、');
    const summary=mainCourses.length?
      (active.length?active.length+' 门课，共 '+total+' 组周课及补充资料。先预习，再跟课和练习。':'')+
      (upcoming?upcoming+'待补充课件。':''):'当前账号尚未开通课程，请联系管理员。';
    app.innerHTML = '<div class="ed-container">' +
      '<section class="ed-hero ed-hero-art ed-hero-art-courses" style="grid-template-columns:1fr;padding:24px 28px;margin-bottom:20px">' +
        '<div>' +
          '<div class="ed-hero-kicker">UNSW FOUNDATION 2026 · CORE CURRICULUM</div>' +
          '<h1>课程中心 · 全科核心课程</h1>' +
          '<p style="margin-bottom:0">'+esc(summary)+'</p>' +
        '</div>' +
      '</section>' +
      '<div class="ed-course-grid">' + mainCourses.map(renderCourseCard).join('') + '</div>' +
    '</div>';
  }

  async function renderExtra(app,page) {
    var idx = await window.LioraStore.loadIndex();
    if (!page.current()) return;
    var extra = (idx.courses || []).find(function (c) { return c.extra; });
    if (!extra) {
      app.innerHTML = '<div class="ed-container"><div class="ed-card">🔒 课外拓展（企业法律与财富管理）需要管理员授权开通。如需阅读，请联系管理员开通对应权限。<br><br><a class="ed-btn ed-btn-sm ed-btn-primary" href="#/">返回首页</a></div></div>';
      return;
    }
    var term = extra.terms[0];
    var cards = (term && term.weeks || []).map(function (w) {
      var done = window.LioraStore.isWeekDone(extra.id, term.id, w.num);
      var figs = Number(w.diagramCount) || 0;
      return '<a class="ed-card" style="text-decoration:none;border-left:3.5px solid ' + (done ? 'var(--green)' : 'var(--gold)') + '" href="#/c/' + extra.id + '/' + term.id + '/' + w.num + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:6px">' +
          '<span class="ed-badge ed-badge-gold">Module ' + w.num + '</span>' +
          (figs ? '<span class="ed-badge" style="background:var(--navy-050);color:var(--navy-800)">📊 ' + figs + ' 张图解</span>' : '') +
          (done ? '<span class="ed-badge ed-badge-green">已完成</span>' : '') +
        '</div>' +
        '<div style="font-family:var(--serif);font-size:15.5px;font-weight:700;color:var(--navy-900);margin-bottom:4px">' + esc(window.LioraOrder.title(w)) + '</div>' +
        '<div style="font-size:12.5px;color:var(--muted)">' + (w.taskCount || 0) + ' 项任务 · 点击进入模块学习 →</div>' +
      '</a>';
    }).join('');

    app.innerHTML = '<div class="ed-container">' +
      '<div class="ed-hero ed-hero-art ed-hero-art-extra" style="grid-template-columns:1fr;padding:24px 28px">' +
        '<div><div class="ed-hero-kicker">EXTRACURRICULAR · 课外拓展</div>' +
        '<h1>' + esc(extra.nameCn) + '</h1>' +
        '<p style="margin-bottom:0">' + esc(extra.name) + ' · 共 ' + (term ? term.weeks.length : 0) + ' 个专题模块。</p></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px;margin-top:20px">' + cards + '</div>' +
    '</div>';
  }

  window.LioraViewsHome = { renderHome: renderHome, renderCourses: renderCourses, renderExtra: renderExtra };
})();
