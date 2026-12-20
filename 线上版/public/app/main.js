/* Liora 学习小屋 · 主路由与全局交互（零旧外挂冲突、唯一收纳浮条、划词批注、全局搜索） */
(function () {
  'use strict';

  var boot = window.__CLOUD_BOOT__ || {};
  if (boot.personalMode !== false) document.body.classList.add('lh-personal-mode');

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- 1. 顶部全局搜索 ---------- */
  function initSearch() {
    var inp = document.getElementById('edSearchInput');
    var pop = document.getElementById('edSearchPop');
    if (!inp || !pop) return;
    var timer = null;
    inp.addEventListener('input', function () {
      clearTimeout(timer);
      var q = inp.value.trim();
      if (!q) { pop.classList.remove('open'); return; }
      timer = setTimeout(async function () {
        var hits = await window.LioraStore.searchAll(q);
        if (!hits.length) {
          pop.innerHTML = '<div style="padding:14px;font-size:13px;color:var(--muted);text-align:center">没有匹配内容，换个关键词试试</div>';
        } else {
          pop.innerHTML = hits.map(function (h) {
            return '<a class="ed-sr-item" href="' + esc(h.href) + '"><div class="ed-sr-t">' + esc(h.title) + '</div><div class="ed-sr-s">' + esc(h.sub) + '</div></a>';
          }).join('');
        }
        pop.classList.add('open');
      }, 150);
    });
    document.addEventListener('click', function (ev) {
      if (!ev.target.closest('.ed-search-wrap')) pop.classList.remove('open');
    });
    pop.addEventListener('click', function () { pop.classList.remove('open'); inp.value = ''; });
  }

  /* ---------- 2. 按角色与权限动态渲染导航与账号身份 ---------- */
  function initRoleAndNav() {
    var nav = document.getElementById('edMainNav');
    var isAdmin = boot.role === 'admin';
    var perms = boot.perms || {};

    if (nav) {
      /* 非管理员默认隐藏未授权模块（课外拓展默认关闭） */
      if (!isAdmin) {
        if (perms.extra !== true) {
          var extraLink = nav.querySelector('a[href="#/extra"]');
          if (extraLink) extraLink.style.display = 'none';
        }
        if (perms.reading === false) {
          nav.querySelectorAll('a[href="#/reading"],a[href="weekly-reads.html"]').forEach(function (link) {
            link.style.display = 'none';
          });
        }
        if (perms.english === false) {
          var engLink = nav.querySelector('a[href="english/index.html"]');
          if (engLink) engLink.style.display = 'none';
        }
      }

      /* 全员可见：我的高光集入口 */
      if (!nav.querySelector('a[href="#/annotations"]')) {
        var hlA = document.createElement('a');
        hlA.href = '#/annotations';
        hlA.textContent = '🖍️ 高光集';
        var mistakesA = nav.querySelector('a[href="#/mistakes"]');
        if (mistakesA && mistakesA.nextSibling) nav.insertBefore(hlA, mistakesA.nextSibling);
        else nav.appendChild(hlA);
      }

      /* 仅超级管理员可见：管理员后台窗口入口 */
      if (isAdmin && !nav.querySelector('a[href="#/admin"]')) {
        var admA = document.createElement('a');
        admA.href = '#/admin';
        admA.textContent = '🛡️ 管理员';
        admA.style.cssText = 'color:#9f7820;font-weight:700';
        nav.appendChild(admA);
      }
    }

    /* 将云端同步圆点与当前账号合并为一枚紧凑身份胶囊，桌面与移动端均清晰展示退出按钮 */
    var syncEl = document.getElementById('edSyncChip') || document.querySelector('.ed-sync-dot');
    if (syncEl) {
      syncEl.style.cssText = 'gap:6px;padding:3px 6px 3px 9px;border-radius:999px;background:var(--navy-050);border:1px solid var(--line);color:var(--navy-900);font-weight:600;flex-shrink:0';
      syncEl.title = boot.user ? ('学习进度自动同步云端 · 当前登录：' + boot.user) : '点击切换或退出当前登录账号';
      syncEl.innerHTML =
        '<i id="edSyncDot"></i>' +
        '<span id="edSyncText" role="status">读取中</span><button type="button" id="lhRetrySync" hidden>重试</button>' +
        (boot.user ? ('<span class="ed-user-name">' + (isAdmin ? '🛡️ ' : '👤 ') + esc(boot.user) + '</span>') : '') +
        '<a class="ed-logout-link" href="/__logout" title="退出当前账号并切换登录">退出</a>';
      document.getElementById('lhRetrySync').onclick = window.LioraSession.retry;
      window.LioraSession.reflect();
    }
  }

  /* ---------- 3. 全站右下角唯一收纳悬浮工具条 ---------- */
  function initDock() {
    if (document.getElementById('lh-dock')) return;
    var dock = document.createElement('div');
    dock.id = 'lh-dock';
    dock.setAttribute('role', 'toolbar');
    dock.setAttribute('aria-label', '个人学习快捷工具条');
    dock.innerHTML =
      '<button id="lhDockPomo" title="番茄钟">🍅 <span id="lhPomoLbl">25:00</span></button>' +
      '<button id="lhDockFocus" title="一键专注阅读模式">📖 专注</button>' +
      '<button id="lhDockFont" title="切换字号（小/中/大）">Aa</button>' +
      '<button id="lhDockBackup" title="数据备份与设置">💾 备份</button>' +
      '<button id="lhDockAI" class="lh-dock-ai" title="统一 AI 伴学与批改">🤖 AI 伴学</button>';
    document.body.appendChild(dock);

    /* Drawer A: 番茄钟 */
    var pomoDrawer = document.createElement('div');
    pomoDrawer.className = 'lh-drawer';
    pomoDrawer.innerHTML =
      '<div class="lh-drawer-head"><h3>🍅 专注番茄钟</h3><button class="lh-btn lh-btn-sm" data-close>关闭</button></div>' +
      '<div class="lh-drawer-body" style="text-align:center">' +
        '<div id="lhPomoBig" style="font-family:var(--serif);font-size:44px;font-weight:700;color:var(--navy-900);margin:8px 0">25:00</div>' +
        '<input id="lhPomoTask" class="lh-input" style="width:100%;margin-bottom:10px" placeholder="本轮专注目标（如：会计 U4 折扣分录）">' +
        '<div style="display:flex;justify-content:center;gap:8px;margin-bottom:12px">' +
          '<button class="lh-btn lh-btn-sm" data-pm="15">15 分钟</button>' +
          '<button class="lh-btn lh-btn-sm" data-pm="25">25 分钟</button>' +
          '<button class="lh-btn lh-btn-sm" data-pm="45">45 分钟</button>' +
        '</div>' +
        '<div style="display:flex;justify-content:center;gap:10px">' +
          '<button class="lh-btn lh-btn-primary" id="lhPomoStart">▶ 开始专注</button>' +
          '<button class="lh-btn" id="lhPomoReset">重置</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(pomoDrawer);

    /* Drawer B: 统一 AI 伴学 */
    var hasAiPerm = !boot.role || boot.role === 'admin' || !!(boot.perms && boot.perms.ai) || !!boot.hasAiPerm || !!boot.canAI;
    var aiRestricted = !hasAiPerm;
    var dockAiBtn = document.getElementById('lhDockAI');
    if (dockAiBtn) {
      dockAiBtn.textContent = aiRestricted ? '🔒 AI 伴学' : '🤖 AI 伴学';
      dockAiBtn.title = aiRestricted ? 'AI 伴学需管理员授权开通' : '打开统一 AI 伴学与批改助手';
      if (aiRestricted) dockAiBtn.style.opacity = '0.78';
    }
    var aiDrawer = document.createElement('div');
    aiDrawer.className = 'lh-drawer';
    aiDrawer.innerHTML =
      '<div class="lh-drawer-head"><h3>🤖 统一 AI 伴学助手</h3><button class="lh-btn lh-btn-sm" data-close>关闭</button></div>' +
      '<div class="lh-drawer-body">' +
        '<div id="lhAiStatus" style="font-size:12px;color:var(--muted);margin-bottom:8px">' +
          (aiRestricted ? '🔒 当前账号未开通 AI 伴学权限，如需使用请联系管理员在后台开启。' : '正在检测 AI 通道状态…') +
        '</div>' +
        '<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">' +
          '<button class="lh-btn lh-btn-sm lh-btn-primary" data-am="socratic">苏格拉底引导</button>' +
          '<button class="lh-btn lh-btn-sm" data-am="direct">直接给步骤答案</button>' +
          '<button class="lh-btn lh-btn-sm" data-am="grade">作业批改入档</button>' +
        '</div>' +
        '<div id="lhAiMsgs" class="lh-ai-msgs"><div class="lh-ai-msg bot">' +
          (aiRestricted
            ? '你好！你的账号目前暂未开通 AI 伴学功能；课程中心、课前预习台、全科手册、错题本与读书书库均可正常使用。如需开启 AI 答疑，请联系管理员。'
            : '你好！我会自动结合你的 UNSW 学习档案和当前页面内容答疑、拆题或批改作业。') +
        '</div></div>' +
        '<textarea id="lhAiInput" class="lh-textarea" style="min-height:54px"' + (aiRestricted ? ' disabled placeholder="AI 伴学权限未开通，请联系管理员开启…"' : ' placeholder="输入问题或粘贴作业内容（Ctrl/Cmd+Enter 发送）…"') + '></textarea>' +
        '<div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center">' +
          (boot.role === 'admin' ? '<a href="#/admin" data-close style="font-size:12px;color:var(--muted)">⚙️ 去管理员后台配置 AI 密钥</a>' : '<span style="font-size:12px;color:var(--muted)">' + (aiRestricted ? '仅限已授权账号' : '✅ 已由管理员授权开通') + '</span>') +
          '<button class="lh-btn lh-btn-primary" id="lhAiSend"' + (aiRestricted ? ' disabled' : '') + '>发送</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(aiDrawer);

    /* Drawer C: 一键备份与账号管理 */
    var isAdmin = boot.role === 'admin';
    var bkDrawer = document.createElement('div');
    bkDrawer.className = 'lh-drawer';
    bkDrawer.innerHTML =
      '<div class="lh-drawer-head"><h3>💾 账号与个人数据备份</h3><button class="lh-btn lh-btn-sm" data-close>关闭</button></div>' +
      '<div class="lh-drawer-body">' +
        (boot.user ? '<div style="padding:8px 10px;border-radius:8px;background:var(--navy-050);font-size:13px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center"><span>当前登录：<b>' + esc(boot.user) + '</b>（' + (isAdmin ? '超级管理员' : '普通学员 · 数据独立隔离') + '）</span><a href="/__logout" style="color:#a92a2a;font-weight:600">退出登录</a></div>' : '') +
        '<p style="font-size:13.5px;color:var(--ink-2);margin-top:0">云端备份包含进度、预习、批注、错题、闪卡、成绩与专注记录。独立待办仅存本机，<a href="english/index.html">英语工作台</a>请在设置里单独导出。</p>' +
        '<div style="display:flex;flex-direction:column;gap:9px">' +
          '<button class="lh-btn lh-btn-primary" id="lhExport">下载云端学习备份 (.json)</button>' +
          '<label class="lh-btn" style="cursor:pointer">选择同账号备份并预览 <input type="file" id="lhRestore" accept="application/json" style="display:none"></label><span id="lhRestoreInfo" role="status"></span>' +
          '<hr style="border:none;border-top:1px solid var(--line);margin:4px 0">' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<a class="lh-btn lh-btn-sm" href="#/annotations" data-close>🖍️ 我的高光集</a>' +
            '<a class="lh-btn lh-btn-sm" href="guide.html">📖 学习方法</a>' +
            '<a class="lh-btn lh-btn-sm" href="todo.html">✅ 桌面待办</a>' +
            (isAdmin ? '<a class="lh-btn lh-btn-sm lh-btn-gold" href="#/admin" data-close>🛡️ 管理员控制台</a>' : '') +
            (isAdmin ? '<a class="lh-btn lh-btn-sm" href="ai-console.html">🔑 AI 设置</a>' : '') +
            (isAdmin ? '<a class="lh-btn lh-btn-sm" href="board-editor.html">🧩 内容编辑</a>' : '') +
            '<a class="lh-btn lh-btn-sm" href="/__logout">退出登录</a>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(bkDrawer);

    function closeAll() { [pomoDrawer, aiDrawer, bkDrawer].forEach(function (d) { d.classList.remove('open'); }); }
    function toggle(t) { var was = t.classList.contains('open'); closeAll(); if (!was) t.classList.add('open'); }
    document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', closeAll); });

    /* 番茄钟 */
    var total = 25 * 60, left = total, timer = null;
    function fmt(sec) { return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }
    function syncP() { var s = fmt(left); document.getElementById('lhPomoLbl').textContent = s; document.getElementById('lhPomoBig').textContent = s; }
    document.getElementById('lhDockPomo').addEventListener('click', function () { toggle(pomoDrawer); });
    pomoDrawer.querySelectorAll('[data-pm]').forEach(function (b) {
      b.addEventListener('click', function () {
        clearInterval(timer); timer = null;
        total = Number(b.getAttribute('data-pm')) * 60; left = total;
        document.getElementById('lhPomoStart').textContent = '▶ 开始专注'; syncP();
      });
    });
    document.getElementById('lhPomoStart').addEventListener('click', function () {
      var btn = document.getElementById('lhPomoStart');
      if (timer) { clearInterval(timer); timer = null; btn.textContent = '▶ 继续专注'; return; }
      btn.textContent = '⏸ 暂停';
      timer = setInterval(async function () {
        left--; syncP();
        if (left <= 0) {
          clearInterval(timer); timer = null; btn.textContent = '▶ 开始专注';
          var mins = Math.round(total / 60);
          var task = (document.getElementById('lhPomoTask').value || '').trim();
          try {
            await window.LioraStudyApi.saveFocus({ minutes: mins, course: 'general', task: task || '番茄钟专注' });
            window.LioraStudyApi.toast('已将 ' + mins + ' 分钟专注记入学习档案');
          } catch { window.LioraStudyApi.toast('专注结束，未能写入档案。请保留本次时长 '+mins+' 分钟。'); }
          left = total; syncP();
        }
      }, 1000);
    });
    document.getElementById('lhPomoReset').addEventListener('click', function () {
      clearInterval(timer); timer = null; left = total;
      document.getElementById('lhPomoStart').textContent = '▶ 开始专注'; syncP();
    });

    /* 专注模式 & 字体三档（标准克制：14.5 / 15.5 / 17.5px） */
    var focusBtn = document.getElementById('lhDockFocus');
    focusBtn.addEventListener('click', function () {
      if (document.body.classList.contains('ed-has-study') && window.LioraLayout) {
        window.LioraLayout.toggleImmersive();
        return;
      }
      var on = document.body.classList.toggle('ed-focus');
      focusBtn.classList.toggle('active', on);
      window.LioraStudyApi.toast(on ? '已开启专注阅读模式' : '已退出专注模式');
    });
    var fontClasses = ['font-sm', 'font-md', 'font-lg'];
    var fontLabels = ['紧凑字号 (14.5px)', '标准字号 (15.5px)', '舒适大字 (17.5px)'];
    var fIdx = Number(localStorage.getItem('liora-ed-font') || 1);
    if (!fontClasses[fIdx]) fIdx = 1;
    document.body.classList.add(fontClasses[fIdx]);
    document.getElementById('lhDockFont').addEventListener('click', function () {
      document.body.classList.remove(fontClasses[fIdx]);
      fIdx = (fIdx + 1) % fontClasses.length;
      document.body.classList.add(fontClasses[fIdx]);
      try { localStorage.setItem('liora-ed-font', String(fIdx)); } catch (e) {}
      window.LioraStudyApi.toast('已切换：' + fontLabels[fIdx]);
    });

    /* 备份恢复 */
    document.getElementById('lhDockBackup').addEventListener('click', function () { toggle(bkDrawer); });
    window.LioraBackup.install(bkDrawer);

    /* AI 抽屉与通道自检 */
    var aiMode = 'socratic', aiHist = [], pinged = false;
    document.getElementById('lhDockAI').addEventListener('click', function () {
      toggle(aiDrawer);
      if (!pinged && !aiRestricted) {
        pinged = true;
        fetch('/__api/ai/ping', { credentials: 'same-origin' })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            var el = document.getElementById('lhAiStatus');
            if (!el) return;
            if (j && j.ready) {
              el.innerHTML = '🟢 AI 伴学已就绪（' + esc(j.model || j.provider || '云端通道') + '）';
            } else if (window.cloudLLM && hasAiPerm) {
              el.innerHTML = '🟡 当前走云端默认 AI；管理员也可在后台配置专用密钥';
            } else if (boot.role === 'admin') {
              el.innerHTML = '🟡 AI 权限已开启，但尚未填入服务端 API 密钥 → <a href="#/admin" style="color:var(--navy-800);font-weight:700">去管理员后台 10 秒配置</a>';
            } else {
              el.innerHTML = '🟢 管理员已为你开通「AI 伴学」权限！目前站点尚未配置大模型 API 密钥，待管理员填入后即可对话。';
            }
          }).catch(function () {});
      }
    });
    aiDrawer.querySelectorAll('[data-am]').forEach(function (b) {
      b.addEventListener('click', function () {
        aiMode = b.getAttribute('data-am');
        aiDrawer.querySelectorAll('[data-am]').forEach(function (x) { x.classList.toggle('lh-btn-primary', x === b); });
      });
    });
    async function sendAi() {
      var inp = document.getElementById('lhAiInput');
      var q = (inp.value || '').trim(); if (!q) return;
      inp.value = '';
      var box = document.getElementById('lhAiMsgs');
      var u = document.createElement('div'); u.className = 'lh-ai-msg user'; u.textContent = q; box.appendChild(u);
      var b = document.createElement('div'); b.className = 'lh-ai-msg bot'; b.textContent = '思考中…'; box.appendChild(b);
      box.scrollTop = box.scrollHeight;
      var h1 = (document.querySelector('#app h1') || {}).textContent || '';
      var acc = '';
      try {
        var full = await window.LioraStudyApi.askAI({
          question: q, mode: aiMode, context: '路由:' + (location.hash || '#/') + ' 标题:' + h1.trim(),
          history: aiHist,
          onDelta: function (d) { acc += d; b.textContent = acc; box.scrollTop = box.scrollHeight; }
        });
        var finalTxt = acc || full || '';
        b.textContent = finalTxt;
        aiHist.push({ role: 'user', content: q }, { role: 'assistant', content: finalTxt.slice(0, 1200) });
        var g = window.LioraStudyApi.parseGradeBlock(finalTxt);
        if (g) {
          var btn = document.createElement('button');
          btn.className = 'lh-btn lh-btn-gold lh-btn-sm';
          btn.style.marginTop = '8px';
          btn.textContent = '✅ 一键存入成绩档案 (' + g.score + '/' + g.maxScore + ')';
          btn.addEventListener('click', async function () {
            await window.LioraStudyApi.saveGrade(g);
            btn.disabled = true; btn.textContent = '✅ 已存入学习档案';
            window.LioraStudyApi.toast('成绩已写入档案');
          });
          b.appendChild(document.createElement('br'));
          b.appendChild(btn);
        }
      } catch (e) { b.textContent = '⚠️ ' + (e.message || '调用失败'); }
    }
    document.getElementById('lhAiSend').addEventListener('click', sendAi);
    document.getElementById('lhAiInput').addEventListener('keydown', function (ev) {
      if ((ev.metaKey || ev.ctrlKey) && ev.key === 'Enter') { ev.preventDefault(); sendAi(); }
    });
  }

  /* ---------- 3.5 双栏学习室：左侧目录隐藏 / 拖拽调宽 / 一键沉浸全屏阅读 ---------- */
  var LioraLayout = (function () {
    var WIDTH_KEY = 'liora-sidebar-width-v1';
    var COLLAPSE_KEY = 'liora-sidebar-collapsed-v1';
    var DEFAULT_W = 260;
    var MIN_W = 180;
    var MAX_W = 440;
    var keyWired = false;

    function loadWidth() {
      var v = Number(localStorage.getItem(WIDTH_KEY) || 0);
      if (!Number.isFinite(v) || v < MIN_W || v > MAX_W) return DEFAULT_W;
      return Math.round(v);
    }

    function applyWidth(px, persist) {
      var w = Math.max(MIN_W, Math.min(MAX_W, Math.round(px)));
      document.documentElement.style.setProperty('--ed-sidebar-w', w + 'px');
      if (persist) {
        try { localStorage.setItem(WIDTH_KEY, String(w)); } catch (e) {}
      }
      return w;
    }

    function isCollapsed() { return document.body.classList.contains('ed-sidebar-collapsed'); }
    function isImmersive() { return document.body.classList.contains('ed-immersive'); }

    function syncButtons() {
      var col = isCollapsed();
      var imm = isImmersive();
      var peek = document.body.classList.contains('ed-imm-peek');
      document.querySelectorAll('[data-layout-toggle-sb]').forEach(function (b) {
        if (imm) {
          b.textContent = peek ? '◧ 收起目录' : '◨ 展开目录';
          b.classList.toggle('ed-btn-primary', peek);
        } else {
          b.textContent = col ? '◨ 显示目录' : '◧ 隐藏目录';
          b.classList.toggle('ed-btn-primary', col);
        }
      });
      document.querySelectorAll('[data-layout-toggle-imm]').forEach(function (b) {
        b.textContent = imm ? '✕ 退出全屏' : '⛶ 沉浸全屏';
        b.classList.toggle('ed-btn-gold', imm);
      });
      var peekBtn = document.getElementById('edImmPeekBtn');
      if (peekBtn) peekBtn.textContent = peek ? '◧ 收起目录' : '◨ 展开目录';
      var dockFocus = document.getElementById('lhDockFocus');
      if (dockFocus && document.body.classList.contains('ed-has-study')) {
        dockFocus.classList.toggle('active', imm);
      }
    }

    function setCollapsed(next, silent) {
      document.body.classList.toggle('ed-sidebar-collapsed', !!next);
      try { localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0'); } catch (e) {}
      syncButtons();
      if (!silent && window.LioraStudyApi) {
        window.LioraStudyApi.toast(next ? '已隐藏左侧目录（点左侧「◨ 目录」或按 [ 随时恢复）' : '已展开左侧目录');
      }
    }

    function setImmersive(next, silent) {
      document.body.classList.toggle('ed-immersive', !!next);
      if (!next) document.body.classList.remove('ed-imm-peek');
      syncButtons();
      if (!silent && window.LioraStudyApi) {
        window.LioraStudyApi.toast(next ? '已进入全屏沉浸阅读（按 Esc 或点右上角退出）' : '已退出沉浸全屏');
      }
    }

    function ensureFloatingChrome() {
      if (!document.getElementById('edSidebarEdgeTab')) {
        var tab = document.createElement('button');
        tab.id = 'edSidebarEdgeTab';
        tab.type = 'button';
        tab.className = 'ed-sidebar-edge-tab';
        tab.title = '展开左侧课程目录（快捷键 [）';
        tab.textContent = '◨ 目录';
        tab.addEventListener('click', function () { setCollapsed(false); });
        document.body.appendChild(tab);
      }
      if (!document.getElementById('edImmBar')) {
        var bar = document.createElement('div');
        bar.id = 'edImmBar';
        bar.className = 'ed-imm-bar';
        bar.innerHTML =
          '<button type="button" id="edImmPeekBtn" title="在全屏模式下临时滑出目录切换周次">◨ 展开目录</button>' +
          '<button type="button" id="edImmExitBtn" class="ed-imm-exit" title="退出全屏沉浸阅读（快捷键 Esc）">✕ 退出全屏</button>';
        document.body.appendChild(bar);
        document.getElementById('edImmPeekBtn').addEventListener('click', function () {
          document.body.classList.toggle('ed-imm-peek');
          syncButtons();
        });
        document.getElementById('edImmExitBtn').addEventListener('click', function () {
          setImmersive(false);
        });
      }
      if (!keyWired) {
        keyWired = true;
        applyWidth(loadWidth(), false);
        try {
          if (localStorage.getItem(COLLAPSE_KEY) === '1') {
            document.body.classList.add('ed-sidebar-collapsed');
          }
        } catch (e) {}
        document.addEventListener('keydown', function (ev) {
          var tag = (ev.target && ev.target.tagName || '').toLowerCase();
          var editable = tag === 'input' || tag === 'textarea' || tag === 'select' || (ev.target && ev.target.isContentEditable);
          if (ev.key === 'Escape' && isImmersive()) {
            if (document.getElementById('edLightbox') || document.getElementById('edAdminModal')) return;
            if (document.body.classList.contains('ed-imm-peek')) {
              document.body.classList.remove('ed-imm-peek');
              syncButtons();
            } else {
              setImmersive(false);
            }
          } else if (ev.key === '[' && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !editable && document.body.classList.contains('ed-has-study')) {
            if (isImmersive()) {
              document.body.classList.toggle('ed-imm-peek');
              syncButtons();
            } else {
              setCollapsed(!isCollapsed());
            }
          }
        });
      }
    }

    function wireResizer(layout) {
      if (layout.querySelector('.ed-sidebar-resizer')) return;
      var handle = document.createElement('div');
      handle.className = 'ed-sidebar-resizer';
      handle.title = '左右拖动调整目录宽度 · 双击恢复默认宽度';
      layout.appendChild(handle);

      handle.addEventListener('dblclick', function (ev) {
        ev.preventDefault();
        applyWidth(DEFAULT_W, true);
        if (window.LioraStudyApi) window.LioraStudyApi.toast('目录宽度已恢复默认 (260px)');
      });

      handle.addEventListener('pointerdown', function (ev) {
        if (ev.button !== 0) return;
        ev.preventDefault();
        var startX = ev.clientX;
        var sb = layout.querySelector('.ed-sidebar');
        var startW = sb ? sb.getBoundingClientRect().width : loadWidth();
        handle.classList.add('dragging');
        document.body.classList.add('ed-resizing');
        var lastW = startW;

        function onMove(e) {
          lastW = applyWidth(startW + (e.clientX - startX), false);
        }
        function onUp() {
          handle.classList.remove('dragging');
          document.body.classList.remove('ed-resizing');
          applyWidth(lastW, true);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
        }
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      });
    }

    function enhance(root) {
      ensureFloatingChrome();
      var scope = root || document.getElementById('app') || document;
      var layout = scope.querySelector('.ed-study-layout');
      if (!layout) {
        document.body.classList.remove('ed-has-study', 'ed-immersive', 'ed-imm-peek');
        syncButtons();
        return;
      }
      document.body.classList.add('ed-has-study');
      wireResizer(layout);

      /* 1) 在左侧目录顶部注入「◧ 收起」小按钮 */
      var sbTitle = layout.querySelector('.ed-sidebar-title');
      if (sbTitle && !sbTitle.querySelector('.ed-sb-mini-btn')) {
        var mini = document.createElement('button');
        mini.type = 'button';
        mini.className = 'ed-sb-mini-btn';
        mini.title = '隐藏左侧目录（也可拖动右侧竖线调宽 · 快捷键 [）';
        mini.textContent = '◧ 收起';
        mini.addEventListener('click', function () {
          if (isImmersive()) {
            document.body.classList.remove('ed-imm-peek');
            syncButtons();
          } else {
            setCollapsed(true);
          }
        });
        sbTitle.appendChild(mini);
      }

      /* 2) 在主栏标题操作区注入「◧ 隐藏目录」与「⛶ 沉浸全屏」按钮 */
      var head = layout.querySelector('.ed-main-col .ed-page-head');
      if (head && !head.querySelector('[data-layout-toggle-imm]')) {
        var actions = head.querySelector(':scope > div');
        if (!actions) {
          actions = document.createElement('div');
          actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center';
          head.appendChild(actions);
        }
        var btnSb = document.createElement('button');
        btnSb.type = 'button';
        btnSb.className = 'ed-btn ed-btn-sm';
        btnSb.setAttribute('data-layout-toggle-sb', '1');
        btnSb.title = '隐藏或展开左侧目录（快捷键 [；也可拖拽目录右边缘自由调宽）';
        btnSb.addEventListener('click', function () {
          if (isImmersive()) {
            document.body.classList.toggle('ed-imm-peek');
            syncButtons();
          } else {
            setCollapsed(!isCollapsed());
          }
        });

        var btnImm = document.createElement('button');
        btnImm.type = 'button';
        btnImm.className = 'ed-btn ed-btn-sm';
        btnImm.setAttribute('data-layout-toggle-imm', '1');
        btnImm.title = '隐藏顶栏与目录，全屏放大沉浸阅读（按 Esc 退出）';
        btnImm.addEventListener('click', function () { setImmersive(!isImmersive()); });

        actions.insertBefore(btnImm, actions.firstChild);
        actions.insertBefore(btnSb, actions.firstChild);
      }

      /* 沉浸模式下点目录切换周次/章节后，自动收起浮层目录 */
      layout.querySelectorAll('.ed-sidebar [data-goto]').forEach(function (el) {
        if (el.dataset.immCloseWired) return;
        el.dataset.immCloseWired = '1';
        el.addEventListener('click', function () {
          if (document.body.classList.contains('ed-imm-peek')) {
            document.body.classList.remove('ed-imm-peek');
            syncButtons();
          }
        });
      });

      syncButtons();
    }

    return {
      enhance: enhance,
      toggleSidebar: function () { setCollapsed(!isCollapsed()); },
      toggleImmersive: function () { setImmersive(!isImmersive()); },
      setImmersive: setImmersive
    };
  })();
  window.LioraLayout = LioraLayout;

  /* ---------- 4. 路由总分发 ---------- */
  function highlightNav(hash) {
    var target = '#/';
    if (hash.startsWith('#/courses') || hash.startsWith('#/c/')) target = hash.startsWith('#/c/extracurricular') ? '#/extra' : '#/courses';
    else if (hash.startsWith('#/extra')) target = '#/extra';
    else if (hash.startsWith('#/reading') || hash.startsWith('#/book/')) target = '#/reading';
    else if (hash.startsWith('#/handbooks')) target = '#/handbooks';
    else if (hash.startsWith('#/mistakes') || hash.startsWith('#/exam-packs') || hash.startsWith('#/flashcards')) target = '#/mistakes';
    else if (hash.startsWith('#/annotations')) target = '#/annotations';
    else if (hash.startsWith('#/admin')) target = '#/admin';
    else if (hash.startsWith('#/prep') || hash.startsWith('#/profile')) target = '#/prep';
    document.querySelectorAll('#edMainNav a').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === target);
    });
  }

  async function route(page) {
    var hash = page.hash;
    const legacyEconomics = /^#\/c\/economics\/term1x(?:\/(\d+))?(?:\?.*)?$/.exec(hash);
    if (legacyEconomics) {
      const week = {5:5,6:6,7:7,8:6,9:7,10:8,11:9,12:9}[legacyEconomics[1]];
      const options = new URLSearchParams(hash.split('?')[1]);
      // Only carry reading modes. Exercise IDs are specific to the old course.
      const mode = options.get('view')==='classic' ? '?view=classic' :
        options.get('mode')==='prep' ? '?mode=prep' : '';
      window.LioraNav.go('#/c/economics/term1' + (week ? '/'+week+mode : ''));
      return;
    }
    if (hash === '#' || hash === '') hash = '#/';
    var app = document.getElementById('app');
    if (!app) return;
    window.LioraWeekOne?.close();
    window.LioraCourseRoom?.close();
    highlightNav(hash);
    window.scrollTo(0, 0);

    var cleanHash = hash.split('?')[0];
    var parts = cleanHash.replace(/^#\//, '').split('/').filter(Boolean);
    var p0 = parts[0] || '';
    try {
      if (!p0) await window.LioraViewsHome.renderHome(app,page);
      else if (p0 === 'courses') await window.LioraViewsHome.renderCourses(app,page);
      else if (p0 === 'extra') await window.LioraViewsHome.renderExtra(app,page);
      else if (p0 === 'c' && parts[1]) await window.LioraViewsCourse.renderCourse(app, parts[1], parts[2], parts[3], page);
      else if (p0 === 'reading') await window.LioraViewsReading.renderReadingShelf(app);
      else if (p0 === 'book' && parts[1]) await window.LioraViewsReading.renderBookReader(app, parts[1], parts[2] || 1);
      else if (p0 === 'read' && parts[1]) await window.LioraViewsReading.renderBookReader(app, parts[1], parts[3] || 1);
      else if (p0 === 'prep' || p0 === 'plan') window.LioraViewsPrep.renderPrep(app);
      else if (p0 === 'profile') await window.LioraViewsPrep.renderProfile(app);
      else if (p0 === 'handbooks') await window.LioraStudyViews.renderHandbooks(app, parts[1] || '');
      else if (p0 === 'mistakes') await window.LioraStudyViews.renderMistakes(app);
      else if (p0 === 'flashcards') await window.LioraStudyViews.renderFlashcards(app);
      else if (p0 === 'exam-packs') await window.LioraStudyViews.renderExamPacks(app);
      else if (p0 === 'annotations') await window.LioraStudyViews.renderAnnotations(app);
      else if (p0 === 'admin' && window.LioraViewsAdmin) await window.LioraViewsAdmin.renderAdmin(app);
      else await window.LioraViewsHome.renderHome(app,page);

      if (!page.current()) return;
      /* 增强双栏学习室：目录收起 / 拖拽调宽 / 沉浸全屏 */
      if (window.LioraLayout && typeof window.LioraLayout.enhance === 'function') {
        window.LioraLayout.enhance(app);
      }
      /* 每次页面渲染完成后，自动回显本账号在该页画过的 4 色永久高光 */
      if (window.LioraHighlighter && typeof window.LioraHighlighter.refresh === 'function') {
        window.LioraHighlighter.refresh();
      }
    } catch (e) {
      if (!page.current()) return;
      app.innerHTML = '<div class="ed-container"><div class="ed-card">页面渲染异常：' + esc(e && e.message) + ' · <a href="#/">返回首页</a></div></div>';
    }
  }

  function bootApp() {
    initRoleAndNav();
    initSearch();
    initDock();
    window.LioraNav.start(route);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootApp);
  else bootApp();
})();
