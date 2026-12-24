/* Liora 学习小屋 · 超级管理员总控台（#/admin）
   仅超级管理员（role === 'admin'）可见与可用：
   - 一键直接创建新账号（无需退出登录，直接生效、随机生成密码、勾选权限、一键复制账号密码与登录地址）
   - 兼容历史待审核账号（若有 pending 账号仍可一键同意通过 / 拒绝删除）
   - 查看全部账号的实时学习进度、各科完成周数、课前预习周数、错题数、高光数与专注时长
   - 精细开关每个账号的访问权限（核心课程 / 读书 / 课外拓展 / 英语台 / 高光 / AI）
   - 停用/启用、重置密码、删除账号及其全部隔离数据 */
(function () {
  'use strict';

  var DEFAULT_COURSE_TOTALS = [
    { id: 'accounting', name: '会计学', total: 13 },
    { id: 'economics', name: '经济学', total: 27 },
    { id: 'mathematics', name: '商业数学', total: 27 },
    { id: 'computing', name: '计算机应用', total: 26 },
    { id: 'english', name: '学术英语', total: 14 }
  ];

  var DEFAULT_PERMS = {
    courses: true,
    reading: true,
    extra: false,
    english: true,
    highlight: true,
    ai: false
  };

  var PERM_ITEMS = [
    { key: 'courses',   label: '全部核心课程', desc: '课程中心全科笔记、图解、课前预习工作室、手册与刷题（默认开启）' },
    { key: 'reading',   label: '读书书架',     desc: '9 本完整书库与想读书单（默认开启）' },
    { key: 'english',   label: '英语工作台',   desc: 'SDG 11 精读定位与生词本（默认开启）' },
    { key: 'highlight', label: '全站高光标注', desc: '4 色荧光笔标注与云端同步（默认开启）' },
    { key: 'ai',        label: 'AI 伴学',      desc: '开启站内 AI 对话与批改（默认关闭，需管理员按需授权）' },
    { key: 'extra',     label: '课外拓展',     desc: '企业法律、财富管理与商业能力（默认关闭）' }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtTime(ts) {
    if (!ts) return '尚未登录';
    var d = new Date(Number(ts) + 8 * 3600000);
    return d.toISOString().slice(0, 16).replace('T', ' ');
  }

  function genPassword(len) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    var out = '';
    var arr = new Uint8Array(len || 8);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
      for (var i = 0; i < arr.length; i++) out += chars[arr[i] % chars.length];
    } else {
      for (var j = 0; j < (len || 8); j++) out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    }
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      return true;
    } catch (e) {
      return false;
    }
  }

  async function adminFetch(url, opts) {
    var r = await fetch(url, Object.assign({
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' }
    }, opts || {}));
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok || j.ok === false) throw new Error(j.error || ('请求失败 HTTP ' + r.status));
    return j;
  }

  function statusBadge(st) {
    if (st === 'pending') return '<span class="ed-badge ed-badge-gold">⏳ 待审核</span>';
    if (st === 'active') return '<span class="ed-badge ed-badge-green">● 正常</span>';
    return '<span class="ed-badge ed-badge-red">⛔ 已停用</span>';
  }

  function showModal(title, bodyHtml) {
    var old = document.getElementById('edAdminModal');
    if (old) old.remove();
    var ov = document.createElement('div');
    ov.id = 'edAdminModal';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10080;background:rgba(11,25,46,.65);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:18px';
    ov.innerHTML =
      '<div style="width:100%;max-width:680px;max-height:88vh;overflow:auto;background:#fff;border-radius:16px;padding:22px 24px;box-shadow:0 20px 60px rgba(0,0,0,.3)">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:12px;border-bottom:1px solid var(--line);margin-bottom:16px">' +
          '<h3 style="margin:0;font-family:var(--serif);font-size:18px;color:var(--navy-900)">' + esc(title) + '</h3>' +
          '<button type="button" class="ed-btn ed-btn-sm" id="edAdminModalClose">✕ 关闭</button>' +
        '</div>' +
        '<div id="edAdminModalBody">' + bodyHtml + '</div>' +
      '</div>';
    document.body.appendChild(ov);
    function close() { ov.remove(); }
    document.getElementById('edAdminModalClose').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    return { close: close, el: ov };
  }

  async function getCourseTotals() {
    try {
      var idx = await window.LioraStore.loadIndex();
      var list = (idx.courses || [])
        .filter(function (c) { return !c.extra && !c.placeholder; })
        .map(function (c) {
          var total = 0;
          (c.terms || []).forEach(function (t) { total += (t.weeks || []).length; });
          return { id: c.id, name: c.nameCn || c.name || c.id, total: total || 1 };
        });
      if (list.length) return list;
    } catch (e) {}
    return DEFAULT_COURSE_TOTALS;
  }

  function openCreateAccountModal(app, api) {
    var permHtml = PERM_ITEMS.map(function (it) {
      var checked = !!DEFAULT_PERMS[it.key];
      return '<label style="display:flex;align-items:flex-start;gap:10px;padding:9px 11px;border-radius:10px;border:1px solid var(--line);margin-bottom:7px;cursor:pointer">' +
        '<input type="checkbox" data-cpk="' + it.key + '"' + (checked ? ' checked' : '') + ' style="width:17px;height:17px;margin-top:2px;accent-color:var(--navy-900)">' +
        '<div><b style="font-size:13.5px;color:var(--navy-900)">' + esc(it.label) + '</b><div style="font-size:12px;color:var(--muted)">' + esc(it.desc) + '</div></div>' +
      '</label>';
    }).join('');

    var html =
      '<div style="font-size:13px;color:var(--muted);margin-bottom:14px;padding:10px 12px;border-radius:10px;background:#f4f7fb;border:1px solid var(--line)">' +
        '✨ 在后台直接创建账号，<b>无需退出当前管理员会话</b>，账号创建后立即生效。默认开通「核心课程 / 读书 / 英语 / 高光」，「AI 伴学」与「课外拓展」按需勾选。' +
      '</div>' +
      '<form id="edCreateAccForm">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">' +
          '<div>' +
            '<label style="display:block;font-size:13px;font-weight:700;color:var(--navy-900);margin-bottom:5px" for="edCreateUser">用户名（2–24 位中英文/数字）*</label>' +
            '<input id="edCreateUser" class="lh-input" style="width:100%;height:38px" placeholder="例如：Alice 或 小明" required>' +
          '</div>' +
          '<div>' +
            '<label style="display:block;font-size:13px;font-weight:700;color:var(--navy-900);margin-bottom:5px" for="edCreatePass">初始密码（至少 6 位）*</label>' +
            '<div style="display:flex;gap:6px">' +
              '<input id="edCreatePass" class="lh-input" style="flex:1;height:38px" placeholder="输入或随机生成" required>' +
              '<button type="button" class="ed-btn ed-btn-sm" id="edGenPassBtn" title="随机生成 8 位密码">🎲 随机</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="margin-bottom:12px">' +
          '<label style="display:block;font-size:13px;font-weight:700;color:var(--navy-900);margin-bottom:5px" for="edCreateNote">备注（选填，仅管理员可见）</label>' +
          '<input id="edCreateNote" class="lh-input" style="width:100%;height:38px" maxlength="120" placeholder="例如：2026 STD 同学 / 仅测试用">' +
        '</div>' +
        '<div style="font-size:13px;font-weight:700;color:var(--navy-900);margin:12px 0 6px">权限配置</div>' +
        permHtml +
        '<div id="edCreateErr" style="display:none;margin-top:10px;padding:9px 12px;border-radius:9px;background:#fdf0ee;border:1px solid #ebb8b2;color:#b4322a;font-size:13px"></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">' +
          '<button type="button" class="ed-btn" id="edCreateCancel">取消</button>' +
          '<button type="submit" class="ed-btn ed-btn-primary" id="edCreateSubmit">✅ 立即创建并生效</button>' +
        '</div>' +
      '</form>';

    var modal = showModal('➕ 创建新学习账号', html);
    var passInp = document.getElementById('edCreatePass');
    var userInp = document.getElementById('edCreateUser');
    if (userInp) userInp.focus();

    document.getElementById('edGenPassBtn').addEventListener('click', function () {
      passInp.value = genPassword(8);
    });
    document.getElementById('edCreateCancel').addEventListener('click', modal.close);

    document.getElementById('edCreateAccForm').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var errEl = document.getElementById('edCreateErr');
      var subBtn = document.getElementById('edCreateSubmit');
      errEl.style.display = 'none';
      var username = (userInp.value || '').trim();
      var password = passInp.value || '';
      var note = (document.getElementById('edCreateNote').value || '').trim();
      var perms = {};
      modal.el.querySelectorAll('[data-cpk]').forEach(function (chk) {
        perms[chk.getAttribute('data-cpk')] = chk.checked;
      });
      subBtn.disabled = true;
      subBtn.textContent = '创建中…';
      try {
        var res = await adminFetch('/__api/admin/users', {
          method: 'POST',
          body: JSON.stringify({ username: username, password: password, note: note, perms: perms })
        });
        var loginUrl = location.origin + '/__login';
        var enabledLabels = PERM_ITEMS.filter(function (it) { return perms[it.key]; }).map(function (it) { return it.label; }).join('、') || '无';
        var shareText =
          'Liora 的学习小屋 · 登录信息\n' +
          '登录地址：' + loginUrl + '\n' +
          '用户名：' + username + '\n' +
          '初始密码：' + password + '\n' +
          '已开通模块：' + enabledLabels;

        var bodyEl = document.getElementById('edAdminModalBody');
        bodyEl.innerHTML =
          '<div style="padding:14px 16px;border-radius:12px;background:#ebf7f1;border:1px solid #a8d8c0;color:#14532d;margin-bottom:14px">' +
            '<b style="font-size:15px">✅ 账号「' + esc(res.user.username) + '」已创建并立即生效！</b>' +
            '<div style="font-size:13px;margin-top:4px">对方无需审核，直接打开登录页即可使用（个人学习进度、高光与错题完全独立隔离）。</div>' +
          '</div>' +
          '<pre id="edShareCredBox" style="margin:0 0 14px;padding:12px 14px;border-radius:10px;background:#f8fafc;border:1px solid var(--line);font-size:13px;line-height:1.75;white-space:pre-wrap;font-family:ui-monospace,SFMono-Regular,Menlo,monospace">' + esc(shareText) + '</pre>' +
          '<div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap">' +
            '<button type="button" class="ed-btn ed-btn-gold" id="edCopyCredBtn">📋 一键复制账号密码与登录地址</button>' +
            '<button type="button" class="ed-btn ed-btn-primary" id="edDoneCreateBtn">完成并刷新列表</button>' +
          '</div>';
        document.getElementById('edCopyCredBtn').addEventListener('click', async function () {
          var ok = await copyText(shareText);
          api.toast(ok ? '已复制登录地址与账号密码，可直接发送给对方' : '复制失败，请手动选中上方文本框复制');
        });
        document.getElementById('edDoneCreateBtn').addEventListener('click', function () {
          modal.close();
          renderAdmin(app);
        });
      } catch (ex) {
        errEl.textContent = ex.message || '创建失败，请检查输入';
        errEl.style.display = 'block';
        subBtn.disabled = false;
        subBtn.textContent = '✅ 立即创建并生效';
      }
    });
  }

  async function renderAdmin(app) {
    var boot = window.__CLOUD_BOOT__ || {};
    if (boot.role !== 'admin') {
      app.innerHTML = '<div class="ed-container"><div class="ed-card" style="text-align:center;padding:36px">' +
        '<h1 style="font-size:20px;margin:0 0 8px">⛔ 权限不足</h1>' +
        '<p style="color:var(--muted);margin:0 0 16px">管理窗口仅对超级管理员开放。</p>' +
        '<a class="ed-btn ed-btn-primary" href="#/">返回首页</a>' +
      '</div></div>';
      return;
    }

    app.innerHTML = '<div class="ed-container"><div class="ed-card">正在加载全部账号与学习进度…</div></div>';
    var data, aiCfg = { configured: false, provider: 'deepseek', baseUrl: '', model: '', keyPreview: '' };
    var briefCfg = { hasToken: false, token: '', tokenPreview: '', count: 0, latestEdition: '', items: [] };
    var courseTotals = await getCourseTotals();
    var totalCoreWeeks = courseTotals.reduce(function (acc, c) { return acc + c.total; }, 0) || 107;
    try {
      var pair = await Promise.all([
        adminFetch('/__api/admin/users', { method: 'GET' }),
        adminFetch('/__api/admin/ai-config', { method: 'GET' }).catch(function () { return aiCfg; }),
        adminFetch('/__api/admin/daily-brief-config', { method: 'GET' }).catch(function () { return briefCfg; })
      ]);
      data = pair[0];
      aiCfg = pair[1] || aiCfg;
      briefCfg = pair[2] || briefCfg;
    } catch (e) {
      app.innerHTML = '<div class="ed-container"><div class="ed-card">' +
        '<h1 style="font-size:20px;margin:0 0 8px">🛡️ 管理员总控台</h1>' +
        '<p style="color:var(--red)">' + esc(e.message) + '</p>' +
        '<p style="font-size:13px;color:var(--muted)">提示：完整多账号 KV 账号管理运行在 Cloudflare 线上环境。</p>' +
      '</div></div>';
      return;
    }

    var users = data.users || [];
    var counts = data.counts || { total: 0, pending: 0, active: 0, disabled: 0 };
    var pendingUsers = users.filter(function (u) { return u.status === 'pending'; });
    var api = window.LioraStudyApi;

    var pendingBanner = pendingUsers.length ? (
      '<div class="ed-card" style="margin-bottom:18px;border:1.5px solid var(--gold);background:linear-gradient(135deg,#fffbf0 0%,#fdf5e2 100%)">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">' +
          '<b style="font-size:15.5px;color:#7a540e">⏳ 有 ' + pendingUsers.length + ' 位历史待审核用户</b>' +
          '<span style="font-size:12.5px;color:#7a540e">新自助注册已改为免审核即开即用；历史待审核账号可在此一键放行</span>' +
        '</div>' +
        pendingUsers.map(function (u) {
          return '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 12px;background:#fff;border-radius:10px;border:1px solid var(--gold-border);margin-top:8px">' +
            '<div><b style="font-size:14.5px;color:var(--navy-900)">' + esc(u.username) + '</b> <span style="font-size:12px;color:var(--muted);margin-left:8px">申请时间：' + esc(fmtTime(u.createdAt)) + '</span></div>' +
            '<div style="display:flex;gap:8px">' +
              '<button class="ed-btn ed-btn-sm ed-btn-primary" data-approve="' + esc(u.uid) + '">✅ 同意通过</button>' +
              '<button class="ed-btn ed-btn-sm" style="color:var(--red);border-color:#ebb8b2" data-del="' + esc(u.uid) + '" data-uname="' + esc(u.username) + '">❌ 拒绝并删除</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>'
    ) : '';

    var rowsHtml = users.length ? users.map(function (u) {
      var pr = u.progress || {};
      var pct = Math.min(100, Math.round(((pr.completedWeeks || 0) / totalCoreWeeks) * 100));
      var extraOn = !!(u.perms && u.perms.extra);
      var aiOn = !!(u.perms && u.perms.ai);
      var readOn = !(u.perms && u.perms.reading === false);
      return '<div class="ed-card" style="margin-bottom:12px">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:10px">' +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">' +
              '<b style="font-size:16px;color:var(--navy-900)">' + esc(u.username) + '</b>' +
              statusBadge(u.status) +
              (u.note ? '<span class="ed-badge" style="background:#fdf8ec;color:#7a540e;border:1px solid var(--gold-border)">🏷️ ' + esc(u.note) + '</span>' : '') +
              (readOn ? '<span class="ed-badge" style="background:#eef7f1;color:#1d6b48">读书：开</span>' : '<span class="ed-badge" style="background:#f3f5f8;color:var(--muted)">读书：关</span>') +
              (aiOn ? '<span class="ed-badge" style="background:#eef5fc;color:var(--navy-800)">AI：已开通</span>' : '<span class="ed-badge" style="background:#f3f5f8;color:var(--muted)">AI：关闭</span>') +
              (extraOn ? '<span class="ed-badge" style="background:#eef5fc;color:var(--navy-800)">课外拓展：开</span>' : '<span class="ed-badge" style="background:#f3f5f8;color:var(--muted)">课外拓展：关</span>') +
            '</div>' +
            '<div style="font-size:12.5px;color:var(--muted);margin-top:4px">' +
              (u.createdBy ? '由 ' + esc(u.createdBy) + ' 创建 · ' : '自助注册 · ') +
              esc(fmtTime(u.createdAt)) +
              '<div style="display:flex;flex-wrap:wrap;gap:4px 16px;margin:5px 0">' +
                '<span>最近登录：' + esc(fmtTime(u.lastLoginAt)) + '</span>' +
                '<span>最近访问课程：' + (pr.lastVisit && Number(pr.lastVisit.at) > 0 ? esc(fmtTime(pr.lastVisit.at)) : '暂无记录') + '</span>' +
                '<span>学习数据同步：' + (u.lastSyncAt ? esc(fmtTime(u.lastSyncAt)) : '暂无记录') + '</span>' +
              '</div>' +
              (pr.lastVisit && pr.lastVisit.title ? '最近学到：<b>' + esc(pr.lastVisit.title.slice(0, 28)) + '</b>' : '') +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            (u.status === 'pending'
              ? '<button class="ed-btn ed-btn-sm ed-btn-gold" data-approve="' + esc(u.uid) + '">✅ 同意通过</button>'
              : '<button class="ed-btn ed-btn-sm" data-toggle="' + esc(u.uid) + '" data-next="' + (u.status === 'active' ? 'disabled' : 'active') + '">' + (u.status === 'active' ? '⏸ 停用' : '▶ 启用') + '</button>') +
            '<button class="ed-btn ed-btn-sm ed-btn-primary" data-detail="' + esc(u.uid) + '">📊 详细进度</button>' +
            '<button class="ed-btn ed-btn-sm" data-perms="' + esc(u.uid) + '">⚙️ 调权限</button>' +
            '<button class="ed-btn ed-btn-sm" data-reset="' + esc(u.uid) + '" data-uname="' + esc(u.username) + '">🔑 重置密码</button>' +
            '<button class="ed-btn ed-btn-sm" style="color:var(--red);border-color:#ebb8b2" data-del="' + esc(u.uid) + '" data-uname="' + esc(u.username) + '">🗑 删除</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1.5fr repeat(5,1fr);gap:10px;align-items:center;padding-top:10px;border-top:1px dashed var(--line-2);font-size:13px">' +
          '<div>' +
            '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:4px"><span>主课完成进度</span><b>' + (pr.completedWeeks || 0) + ' / ' + totalCoreWeeks + ' 周 (' + pct + '%)</b></div>' +
            '<div class="ed-prog-bar"><i style="width:' + pct + '%"></i></div>' +
          '</div>' +
          '<div><span style="color:var(--muted);font-size:12px">课前预习</span><br><b>' + (pr.prepWeeksCount || 0) + ' 周</b></div>' +
          '<div><span style="color:var(--muted);font-size:12px">高光标注</span><br><b>' + (pr.highlightsCount || 0) + ' 条</b></div>' +
          '<div><span style="color:var(--muted);font-size:12px">错题本</span><br><b>' + (pr.mistakesCount || 0) + ' 题</b></div>' +
          '<div><span style="color:var(--muted);font-size:12px">累计专注</span><br><b>' + (pr.focusMinutes || 0) + ' 分钟</b></div>' +
          '<div><span style="color:var(--muted);font-size:12px">闪卡掌握</span><br><b>' + (pr.flashcardsKnown || 0) + ' 词</b></div>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="ed-card" style="text-align:center;color:var(--muted);padding:28px">目前还没有其他学员账号。你可以直接点右上角 <b>「➕ 创建新账号」</b> 即开即用，或分享注册页 <a href="/__register" target="_blank">/__register</a>（无需邀请码与审核，注册后自动登录看全部课程与书库）。</div>';

    var aiPanelHtml =
      '<details class="ed-card" style="margin-bottom:18px;padding:0;overflow:hidden;border-left:4px solid ' + (aiCfg.configured ? 'var(--green)' : 'var(--gold)') + '">' +
        '<summary style="cursor:pointer;list-style:none;padding:13px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<b style="font-size:15px;color:var(--navy-900)">🤖 全站 AI 伴学通道配置（可选 · 密钥仅存服务端 KV）</b>' +
            (aiCfg.configured
              ? '<span class="ed-badge ed-badge-green">🟢 已就绪 · ' + esc(aiCfg.model) + ' (' + esc(aiCfg.keyPreview) + ')</span>'
              : '<span class="ed-badge ed-badge-gold">⚪ 暂未填入 API 密钥（点击展开随时配置）</span>') +
          '</div>' +
          '<span style="font-size:12px;color:var(--muted)">展开 / 收起 ▾</span>' +
        '</summary>' +
        '<div style="padding:14px 16px 16px;border-top:1px solid var(--line-2)">' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;align-items:center">' +
            '<span style="font-size:12.5px;color:var(--muted)">快捷预设：</span>' +
            '<button type="button" class="ed-btn ed-btn-sm" data-aipreset="deepseek">DeepSeek</button>' +
            '<button type="button" class="ed-btn ed-btn-sm" data-aipreset="qwen">通义千问 DashScope</button>' +
            '<button type="button" class="ed-btn ed-btn-sm" data-aipreset="siliconflow">硅基流动 SiliconFlow</button>' +
            '<button type="button" class="ed-btn ed-btn-sm" data-aipreset="openai">OpenAI</button>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:10px;margin-bottom:10px">' +
            '<div><label style="display:block;font-size:12px;font-weight:700;color:var(--navy-900);margin-bottom:4px">Base URL（兼容 OpenAI /v1）</label>' +
              '<input id="edAiBaseUrl" class="lh-input" style="width:100%;height:36px" value="' + esc(aiCfg.baseUrl || '') + '" placeholder="https://api.deepseek.com/v1"></div>' +
            '<div><label style="display:block;font-size:12px;font-weight:700;color:var(--navy-900);margin-bottom:4px">模型名称 Model</label>' +
              '<input id="edAiModel" class="lh-input" style="width:100%;height:36px" value="' + esc(aiCfg.model || '') + '" placeholder="deepseek-chat"></div>' +
            '<div><label style="display:block;font-size:12px;font-weight:700;color:var(--navy-900);margin-bottom:4px">API Key' + (aiCfg.keyPreview ? '（已存 ' + esc(aiCfg.keyPreview) + '，留空保持不变）' : '') + '</label>' +
              '<input id="edAiKey" type="password" autocomplete="off" class="lh-input" style="width:100%;height:36px" placeholder="sk-..."></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
            '<button type="button" class="ed-btn ed-btn-sm ed-btn-primary" id="edAiSaveBtn">💾 保存 AI 配置</button>' +
            '<button type="button" class="ed-btn ed-btn-sm" id="edAiTestBtn">🔌 测试连接</button>' +
            (aiCfg.configured ? '<button type="button" class="ed-btn ed-btn-sm" style="color:var(--red);border-color:#ebb8b2" id="edAiClearBtn">🗑 清空停用</button>' : '') +
            '<span id="edAiCfgMsg" style="font-size:12.5px;color:var(--muted)"></span>' +
          '</div>' +
        '</div>' +
      '</details>';

    var ag = briefCfg.autoGen || { configured: false, enabled: true, model: 'deepseek-flash', keyPreview: '', schedule: '每天北京时间 07:00', lastRun: null };
    var lastRunHtml = ag.lastRun
      ? ('最近运行：<b>' + esc(fmtTime(ag.lastRun.at)) + '</b>（' + (ag.lastRun.trigger === 'cron' ? '自动定时' : '手动触发') + '）· ' +
         (ag.lastRun.ok
           ? ('✅ 成功生成 ' + esc(ag.lastRun.edition || '') + '《' + esc((ag.lastRun.title || '').slice(0, 32)) + '》' +
              (ag.lastRun.promptTokens ? ' · tokens: ' + ag.lastRun.promptTokens + '/' + ag.lastRun.completionTokens : ''))
           : ('❌ ' + esc(ag.lastRun.error || '失败'))))
      : '尚无运行记录，点击下方「⚡ 立即生成今日简报」即可立刻试跑一期。';

    var briefListHtml = (briefCfg.items && briefCfg.items.length)
      ? briefCfg.items.slice(0, 20).map(function (it) {
          return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 10px;border-radius:8px;background:#fff;border:1px solid var(--line-2);margin-top:6px;font-size:12.5px">' +
            '<div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
              '<b style="color:var(--navy-900)">' + esc(it.edition) + '</b> · ' +
              '<span style="color:var(--muted)">[' + esc(it.category) + ']</span> ' +
              esc(it.titleCn || it.title) +
              (it.url ? ' <a href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer" style="color:var(--navy-700);margin-left:4px">原文↗</a>' : '') +
            '</div>' +
            '<button type="button" class="ed-btn ed-btn-sm" style="color:var(--red);border-color:#ebb8b2;flex-shrink:0" data-brief-del="' + esc(it.id) + '" data-brief-ed="' + esc(it.edition) + '">删除</button>' +
          '</div>';
        }).join('')
      : '<div style="font-size:12.5px;color:var(--muted);padding:6px 0">云端 KV 暂无动态新期（页面自动保留 2026-11-16 及之前的 14 篇历史存档）。</div>';

    var briefPanelHtml =
      '<details class="ed-card" style="margin-bottom:18px;padding:0;overflow:hidden;border-left:4px solid ' + (ag.configured ? 'var(--green)' : 'var(--gold)') + '">' +
        '<summary style="cursor:pointer;list-style:none;padding:13px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<b style="font-size:15px;color:var(--navy-900)">📰 每日简报 · 云端自动生成（DeepSeek）与存档管理</b>' +
            (ag.configured
              ? '<span class="ed-badge ed-badge-green">🟢 云端定时已就绪 · ' + esc(ag.model) + ' · ' + (briefCfg.count ? ('最新 ' + esc(briefCfg.latestEdition)) : '待生成首期') + '</span>'
              : '<span class="ed-badge ed-badge-gold">⚪ 暂未配置每日简报专用 Key</span>') +
          '</div>' +
          '<span style="font-size:12px;color:var(--muted)">展开 / 收起 ▾</span>' +
        '</summary>' +
        '<div style="padding:14px 16px 16px;border-top:1px solid var(--line-2);background:#fbfcfe">' +
          '<div style="padding:10px 12px;border-radius:9px;background:#eef5fc;border:1px solid #d0e1f4;font-size:12.5px;color:var(--ink-2);line-height:1.65;margin-bottom:12px">' +
            '⏰ <b>自动调度：</b>' + esc(ag.schedule) + ' · 仅拉取近 14 天真实公开英文学术/财经原文，自动去重，由 <code>' + esc(ag.model) + '</code> 精写上线（<b>与全站 AI 伴学完全隔离</b>）。<br>' +
            '📋 ' + lastRunHtml +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">' +
            '<button type="button" class="ed-btn ed-btn-sm ed-btn-primary" id="edBriefGenNow">⚡ 立即生成今日简报</button>' +
            '<button type="button" class="ed-btn ed-btn-sm" id="edBriefGenForce">🔄 重新生成今日一期</button>' +
            '<a class="ed-btn ed-btn-sm ed-btn-gold" href="daily-brief.html" target="_blank">📰 打开每日简报</a>' +
            '<span id="edBriefGenMsg" style="font-size:12.5px;color:var(--muted)"></span>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:8px;align-items:end;padding:10px 12px;border-radius:9px;background:#fff;border:1px solid var(--line-2);margin-bottom:12px">' +
            '<div><label style="display:block;font-size:12px;font-weight:700;color:var(--navy-900);margin-bottom:4px">每日简报专用 DeepSeek API Key' + (ag.keyPreview ? '（当前 ' + esc(ag.keyPreview) + '，留空保持不变）' : '') + '</label>' +
              '<input id="edBriefDsKey" type="password" autocomplete="off" class="lh-input" style="width:100%;height:34px" placeholder="sk-..."></div>' +
            '<div><label style="display:block;font-size:12px;font-weight:700;color:var(--navy-900);margin-bottom:4px">模型选择</label>' +
              '<select id="edBriefDsModel" class="lh-input" style="width:100%;height:34px">' +
                '<option value="deepseek-flash"' + (ag.model === 'deepseek-flash' ? ' selected' : '') + '>deepseek-flash（推荐 · 约 ¥0.01/天）</option>' +
                '<option value="deepseek-v4-pro"' + (ag.model === 'deepseek-v4-pro' ? ' selected' : '') + '>deepseek-v4-pro（旗舰 · 约 ¥0.06/天）</option>' +
              '</select></div>' +
            '<div style="display:flex;gap:6px">' +
              '<button type="button" class="ed-btn ed-btn-sm ed-btn-primary" id="edBriefDsSave">💾 保存</button>' +
              '<button type="button" class="ed-btn ed-btn-sm" style="color:var(--red);border-color:#ebb8b2;' + (ag.configured ? '' : 'display:none') + '" id="edBriefDsClear">停用</button>' +
            '<div role="status" id="briefSaveStatus" style="grid-column:1/-1;overflow-wrap:anywhere"></div>' +
          '</div>' +
          '</div>' +
          '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)">' +
            '<div style="font-size:12.5px;font-weight:700;color:var(--navy-900);margin-bottom:4px">已自动生成 / 云端发布的简报（最近 20 篇）</div>' +
            briefListHtml +
          '</div>' +
        '</div>' +
      '</details>';

    app.innerHTML = '<div class="ed-container">' +
      '<div class="ed-page-head" style="margin-bottom:14px">' +
        '<h1>🛡️ 管理员总控台 · 学员账号与权限管理</h1>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="ed-btn ed-btn-sm ed-btn-primary" id="edAdminCreate">➕ 创建新账号</button>' +
          '<button class="ed-btn ed-btn-sm" id="edAdminRefresh">🔄 刷新数据</button>' +
          '<a class="ed-btn ed-btn-sm ed-btn-gold" href="/__register" target="_blank">🔗 打开自助注册页</a>' +
        '</div>' +
      '</div>' +
      '<div style="margin-bottom:14px;padding:10px 14px;border-radius:10px;background:#f4f7fb;border:1px solid var(--line);font-size:13px;color:var(--ink-2)">' +
        '时间均为北京时间。最近登录记录登录成功或注册后自动登录的时间。保持登录时再次打开网站不会更新该时间。点击「刷新数据」查看最新记录。<br>💡 <b>当前权限策略：</b>自助注册（无需邀请码/审核）与后台新建账号默认自动开通<b>全部课程中心 + 读书书架 + 英语工作台 + 高光标注</b>；<b>AI 伴学</b>与<b>课外拓展</b>默认关闭，可随时点击下方「⚙️ 调权限」按人开启（调整后让对方刷新页面立即生效）。' +
      '</div>' +
      aiPanelHtml +
      briefPanelHtml +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:18px">' +
        '<div class="ed-card"><div style="font-size:12px;color:var(--muted)">总学员账号</div><b style="font-size:24px;color:var(--navy-900)">' + counts.total + '</b></div>' +
        '<div class="ed-card"><div style="font-size:12px;color:var(--muted)">● 正常学习中</div><b style="font-size:24px;color:var(--green)">' + counts.active + '</b></div>' +
        (counts.pending ? '<div class="ed-card"><div style="font-size:12px;color:var(--muted)">⏳ 历史待审核</div><b style="font-size:24px;color:#b27a12">' + counts.pending + '</b></div>' : '') +
        '<div class="ed-card"><div style="font-size:12px;color:var(--muted)">⛔ 已停用账号</div><b style="font-size:24px;color:var(--red)">' + counts.disabled + '</b></div>' +
      '</div>' +
      pendingBanner +
      '<div class="ed-section-head"><h2>全部账号与学习进度总览</h2><span class="sub">每个账号数据完全物理隔离 · 仅超级管理员 ' + esc(boot.user || 'Liora') + ' 可见</span></div>' +
      rowsHtml +
    '</div>';

    document.getElementById('edAdminCreate').addEventListener('click', function () {
      openCreateAccountModal(app, api);
    });
    document.getElementById('edAdminRefresh').addEventListener('click', function () { renderAdmin(app); });

    /* 全站 AI 通道配置（可选） */
    var AI_PRESETS = {
      deepseek: { baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
      qwen: { baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
      siliconflow: { baseUrl: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-72B-Instruct' },
      openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' }
    };
    var selectedProvider = aiCfg.provider || 'custom';
    app.querySelectorAll('[data-aipreset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.getAttribute('data-aipreset');
        var pr = AI_PRESETS[k];
        if (!pr) return;
        selectedProvider = k;
        var bEl = document.getElementById('edAiBaseUrl');
        var mEl = document.getElementById('edAiModel');
        if (bEl) bEl.value = pr.baseUrl;
        if (mEl) mEl.value = pr.model;
      });
    });
    var aiSaveBtn = document.getElementById('edAiSaveBtn');
    if (aiSaveBtn) aiSaveBtn.addEventListener('click', async function () {
      var msg = document.getElementById('edAiCfgMsg');
      aiSaveBtn.disabled = true;
      try {
        await adminFetch('/__api/admin/ai-config', {
          method: 'POST',
          body: JSON.stringify({
            provider: selectedProvider,
            baseUrl: (document.getElementById('edAiBaseUrl').value || '').trim(),
            model: (document.getElementById('edAiModel').value || '').trim(),
            apiKey: (document.getElementById('edAiKey').value || '').trim()
          })
        });
        api.toast('AI 伴学通道已保存，授权学员刷新后即可对话');
        renderAdmin(app);
      } catch (ex) {
        if (msg) msg.textContent = '❌ ' + ex.message;
        aiSaveBtn.disabled = false;
      }
    });
    var aiTestBtn = document.getElementById('edAiTestBtn');
    if (aiTestBtn) aiTestBtn.addEventListener('click', async function () {
      var msg = document.getElementById('edAiCfgMsg');
      aiTestBtn.disabled = true;
      if (msg) msg.textContent = '正在测试连接…';
      try {
        var r = await adminFetch('/__api/admin/ai-test', { method: 'POST', body: '{}' });
        if (msg) msg.textContent = '✅ 连通成功（' + r.model + '）：' + r.reply;
      } catch (ex) {
        if (msg) msg.textContent = '❌ ' + ex.message;
      }
      aiTestBtn.disabled = false;
    });
    var aiClearBtn = document.getElementById('edAiClearBtn');
    if (aiClearBtn) aiClearBtn.addEventListener('click', async function () {
      if (!window.confirm('确定清空并停用全站 AI API 密钥吗？')) return;
      try {
        await adminFetch('/__api/admin/ai-config', { method: 'POST', body: JSON.stringify({ action: 'clear' }) });
        api.toast('已清空 AI 密钥配置');
        renderAdmin(app);
      } catch (ex) { api.toast(ex.message); }
    });

    /* 每日简报云端 DeepSeek 自动生成与存档交互 */
    async function triggerBriefGen(force) {
      var msg = document.getElementById('edBriefGenMsg');
      var b1 = document.getElementById('edBriefGenNow');
      var b2 = document.getElementById('edBriefGenForce');
      if (b1) b1.disabled = true;
      if (b2) b2.disabled = true;
      if (msg) msg.textContent = '正在抓取近 14 天真实英文原文并用 DeepSeek 撰写简报（约 10–25 秒）…';
      try {
        var r = await adminFetch('/__api/admin/daily-brief/generate', {
          method: 'POST',
          body: JSON.stringify({ force: !!force })
        });
        if (r.skipped) {
          if (msg) msg.textContent = 'ℹ️ ' + (r.message || '今日简报已存在');
          if (b1) b1.disabled = false;
          if (b2) b2.disabled = false;
          return;
        }
        api.toast('今日简报已生成上线：' + (r.item && (r.item.titleCn || r.item.title) || r.edition));
        renderAdmin(app);
      } catch (ex) {
        if (msg) msg.textContent = '❌ ' + ex.message;
        if (b1) b1.disabled = false;
        if (b2) b2.disabled = false;
      }
    }
    var bGenNow = document.getElementById('edBriefGenNow');
    if (bGenNow) bGenNow.addEventListener('click', function () { triggerBriefGen(false); });
    var bGenForce = document.getElementById('edBriefGenForce');
    if (bGenForce) bGenForce.addEventListener('click', function () {
      if (!window.confirm('将用另一篇近 14 天最新原文重新覆盖今天这一期简报，确定继续吗？')) return;
      triggerBriefGen(true);
    });
    var bDsSave = document.getElementById('edBriefDsSave');
    if (bDsSave) bDsSave.addEventListener('click', async function () {
      var key = document.getElementById('edBriefDsKey');
      var model = document.getElementById('edBriefDsModel');
      var panel = bDsSave.closest('details');
      var msg = document.getElementById('briefSaveStatus');
      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, 15000);
      bDsSave.disabled = key.disabled = model.disabled = bDsClear.disabled = true;
      bDsSave.textContent = '保存中…';
      msg.textContent = '正在保存到云端…';
      try {
        var saved = await adminFetch('/__api/admin/daily-brief-config', {
          method: 'POST', signal: controller.signal,
          body: JSON.stringify({ action: 'set-deepseek', apiKey: key.value.trim(), model: model.value, enabled: true })
        });
        if (!saved.ok || !saved.configured || saved.model !== model.value || !saved.enabled)
          throw new Error('未收到保存确认，请检查登录状态后重试');
        key.value = '';
        panel.querySelector('label').textContent =
          '每日简报专用 DeepSeek API Key（已配置，留空保持不变）';
        var badge = panel.querySelector('summary .ed-badge');
        badge.className = 'ed-badge ed-badge-green';
        badge.textContent = '已启用 · ' + saved.model;
        panel.querySelector('code').textContent = saved.model;
        bDsClear.style.display = '';
        msg.style.color = 'var(--green)';
        msg.textContent = '已保存 · ' + saved.model + ' · 自动生成已启用';
      } catch (ex) {
        msg.style.color = 'var(--red)';
        msg.textContent = ex.name === 'AbortError' ? '等待超时，未确认保存结果，请重试' : '保存未确认，请检查登录和网络后重试。' + (ex.message === '请填写 DeepSeek API Key' ? ex.message : '');
      } finally {
        clearTimeout(timer);
        bDsSave.disabled = key.disabled = model.disabled = bDsClear.disabled = false;
        bDsSave.textContent = '保存';
      }
    });
    var bDsClear = document.getElementById('edBriefDsClear');
    if (bDsClear) bDsClear.addEventListener('click', async function () {
      if (!window.confirm('确定停用并清除每日简报专用的 DeepSeek API Key 吗？')) return;
      try {
        await adminFetch('/__api/admin/daily-brief-config', {
          method: 'POST',
          body: JSON.stringify({ action: 'clear-deepseek' })
        });
        api.toast('已停用每日简报自动生成');
        renderAdmin(app);
      } catch (ex) { api.toast(ex.message); }
    });
    app.querySelectorAll('[data-brief-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-brief-del');
        var ed = btn.getAttribute('data-brief-ed');
        if (!window.confirm('确定从云端移除简报「' + ed + '」吗？')) return;
        try {
          await adminFetch('/__api/admin/daily-brief/' + encodeURIComponent(id), { method: 'DELETE' });
          api.toast('已移除 ' + ed);
          renderAdmin(app);
        } catch (ex) { api.toast(ex.message); }
      });
    });

    /* 同意通过（历史待审核） */
    app.querySelectorAll('[data-approve]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var uid = btn.getAttribute('data-approve');
        try {
          await adminFetch('/__api/admin/users/' + encodeURIComponent(uid) + '/approve', { method: 'POST', body: '{}' });
          api.toast('已审核通过，对方现在可以登录学习了');
          renderAdmin(app);
        } catch (ex) { api.toast(ex.message); }
      });
    });

    /* 停用 / 启用 */
    app.querySelectorAll('[data-toggle]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var uid = btn.getAttribute('data-toggle');
        var next = btn.getAttribute('data-next');
        try {
          await adminFetch('/__api/admin/users/' + encodeURIComponent(uid) + '/status', { method: 'POST', body: JSON.stringify({ status: next }) });
          api.toast(next === 'active' ? '账号已重新启用' : '账号已停用并立刻踢下线');
          renderAdmin(app);
        } catch (ex) { api.toast(ex.message); }
      });
    });

    /* 重置密码 */
    app.querySelectorAll('[data-reset]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var uid = btn.getAttribute('data-reset');
        var uname = btn.getAttribute('data-uname');
        var pw = window.prompt('给用户「' + uname + '」设置新密码（至少 6 位，设置后对方旧登录态将失效）：');
        if (!pw) return;
        try {
          await adminFetch('/__api/admin/users/' + encodeURIComponent(uid) + '/reset-password', { method: 'POST', body: JSON.stringify({ password: pw }) });
          api.toast('密码已重置！请把新密码告知 ' + uname);
        } catch (ex) { api.toast(ex.message); }
      });
    });

    /* 删除账号与全部数据 */
    app.querySelectorAll('[data-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var uid = btn.getAttribute('data-del');
        var uname = btn.getAttribute('data-uname');
        if (!window.confirm('确定彻底删除用户「' + uname + '」及其所有学习进度、预习草稿、错题与高光数据吗？此操作不可恢复。')) return;
        try {
          await adminFetch('/__api/admin/users/' + encodeURIComponent(uid), { method: 'DELETE' });
          api.toast('已删除用户「' + uname + '」及其数据');
          renderAdmin(app);
        } catch (ex) { api.toast(ex.message); }
      });
    });

    /* 调整权限 */
    app.querySelectorAll('[data-perms]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var uid = btn.getAttribute('data-perms');
        var u = users.find(function (x) { return x.uid === uid; });
        if (!u) return;
        var cur = Object.assign({}, u.perms || {});
        var html = PERM_ITEMS.map(function (it) {
          return '<label style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:10px;border:1px solid var(--line);margin-bottom:8px;cursor:pointer">' +
            '<input type="checkbox" data-pk="' + it.key + '"' + (cur[it.key] ? ' checked' : '') + ' style="width:18px;height:18px;margin-top:2px;accent-color:var(--navy-900)">' +
            '<div><b style="font-size:14px;color:var(--navy-900)">' + esc(it.label) + '</b><div style="font-size:12.5px;color:var(--muted)">' + esc(it.desc) + '</div></div>' +
          '</label>';
        }).join('') +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">' +
          '<button type="button" class="ed-btn ed-btn-primary" id="edSavePermsBtn">💾 保存权限设置</button>' +
        '</div>';
        var modal = showModal('⚙️ 权限配置 · ' + u.username, html);
        document.getElementById('edSavePermsBtn').addEventListener('click', async function () {
          var nextPerms = {};
          modal.el.querySelectorAll('[data-pk]').forEach(function (chk) {
            nextPerms[chk.getAttribute('data-pk')] = chk.checked;
          });
          try {
            await adminFetch('/__api/admin/users/' + encodeURIComponent(uid) + '/perms', { method: 'POST', body: JSON.stringify({ perms: nextPerms }) });
            modal.close();
            api.toast('已更新「' + u.username + '」的访问权限（对方刷新页面后立即生效）');
            renderAdmin(app);
          } catch (ex) { api.toast(ex.message); }
        });
      });
    });

    /* 查看详细进度 */
    app.querySelectorAll('[data-detail]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var uid = btn.getAttribute('data-detail');
        try {
          var d = await adminFetch('/__api/admin/users/' + encodeURIComponent(uid), { method: 'GET' });
          var pr = d.progress || {};
          var byC = pr.byCourse || {};
          var barsHtml = courseTotals.map(function (c) {
            var done = byC[c.id] || 0;
            var pct = Math.min(100, Math.round((done / c.total) * 100));
            return '<div style="margin-bottom:10px">' +
              '<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px"><b>' + esc(c.name) + '</b><span>' + done + ' / ' + c.total + ' 周 (' + pct + '%)</span></div>' +
              '<div class="ed-prog-bar"><i style="width:' + pct + '%"></i></div>' +
            '</div>';
          }).join('');

          var hls = (d.recentHighlights || []).slice(0, 6).map(function (h) {
            return '<div style="padding:8px 10px;border-radius:8px;background:var(--surface-2);border:1px solid var(--line-2);margin-bottom:6px;font-size:12.5px">' +
              '<div style="color:var(--muted);font-size:11.5px">' + esc(h.title || h.route) + '</div>' +
              '<div style="margin-top:2px">「' + esc((h.quote || '').slice(0, 90)) + '」</div>' +
              (h.note ? '<div style="color:var(--navy-800);margin-top:2px">📝 ' + esc(h.note) + '</div>' : '') +
            '</div>';
          }).join('') || '<p style="font-size:13px;color:var(--muted);margin:0">暂无高光记录</p>';

          var body =
            (d.user.note ? '<div style="margin-bottom:12px;padding:8px 12px;border-radius:8px;background:#fdf8ec;border:1px solid var(--gold-border);font-size:13px">🏷️ 备注：' + esc(d.user.note) + '</div>' : '') +
            '<div style="margin-bottom:16px"><h4 style="margin:0 0 10px;font-size:14.5px;color:var(--navy-900)">📚 核心课程学习进度</h4>' + barsHtml + '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px">' +
              '<div style="padding:10px;border-radius:10px;background:var(--surface-2);text-align:center"><div style="font-size:12px;color:var(--muted)">课前预习</div><b>' + (pr.prepWeeksCount || 0) + ' 周</b></div>' +
              '<div style="padding:10px;border-radius:10px;background:var(--surface-2);text-align:center"><div style="font-size:12px;color:var(--muted)">错题本</div><b>' + (pr.mistakesCount || 0) + ' 题</b></div>' +
              '<div style="padding:10px;border-radius:10px;background:var(--surface-2);text-align:center"><div style="font-size:12px;color:var(--muted)">累计专注</div><b>' + (pr.focusMinutes || 0) + ' 分钟</b></div>' +
              '<div style="padding:10px;border-radius:10px;background:var(--surface-2);text-align:center"><div style="font-size:12px;color:var(--muted)">高光/批注</div><b>' + (pr.highlightsCount || 0) + ' 条</b></div>' +
            '</div>' +
            '<div><h4 style="margin:0 0 8px;font-size:14.5px;color:var(--navy-900)">🖍️ 最近高光标注</h4>' + hls + '</div>';
          showModal('📊 学员学习详情 · ' + d.user.username, body);
        } catch (ex) { api.toast(ex.message); }
      });
    });
  }

  window.LioraViewsAdmin = { renderAdmin: renderAdmin };
})();
