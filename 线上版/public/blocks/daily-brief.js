/* ============================================================
   每日简报 · 独立页的行为层
   ------------------------------------------------------------
   - 挂载点 API 保留：window.DailyBrief.render / clear / slots
   - 2026-11-07：统一主站导航（汉堡菜单）、报纸式折叠、
     展开/收起全部、本期搜索、无结果提示。
   - 兼容 ChatGPT 后续用 DailyBrief.render() 注入平铺 <article>，
     渲染后会自动转成 <details> 折叠卡，不改内容。
   - 2026-11-09：期号日期不再用「今天」冒充新一期，改由内容算出；
     单期页 = 卡片 .rc-date[datetime] 最大值 →「本期收录 · 截至 …」；
     多期存档页（卡片带 data-edition）= 最大期号 →「收录至 …」；
     每次渲染/搜索都会重算，ChatGPT 注入新内容后也能自动对齐。
   - 2026-11-16：所有卡片统一按「时间」排序（简报期号优先；早期没写
     期号的文章用它自己的原文发表日），同一天再按原文日期排；工具栏可
     一键切换「最新在前 / 最早在前」。卡片头部只留一个主日期（简报日），
     原文日期降为次要信息，避免日期忽早忽晚看起来像乱序。
   改完请同步升 daily-brief.html 里的 ?v=（.js 是 immutable 长缓存）。
   ============================================================ */
(function () {
  'use strict';

  var slots = { 'main': document.getElementById('dailyBriefContent') };
  var root = slots.main;
  var searchInput = document.getElementById('briefSearch');
  var foldBtn = document.getElementById('briefFoldAll');
  var emptyTip = document.getElementById('briefEmpty');
  var countTip = document.getElementById('briefCount');
  var sortBtn = document.getElementById('briefSort');
  var sortDesc = true;               /* true = 最新在前（默认） */

  function box(name) {
    var el = slots[name];
    if (!el) {
      console.warn('[DailyBrief] 未找到挂载点：' + name);
      return null;
    }
    return el;
  }

  function cardList() {
    if (!root) return [];
    return Array.prototype.slice.call(root.querySelectorAll('.reading-card'));
  }

  function visibleCards() {
    return cardList().filter(function (c) { return !c.hidden; });
  }

  /* 平铺文章自动转成报纸式折叠卡，保证别人注入的内容也一律可折叠 */
  function normalize(container) {
    if (!container) return;
    var flat = Array.prototype.slice.call(container.querySelectorAll('.reading-card:not(details)'));
    var existing = container.querySelectorAll('details.reading-card').length;

    flat.forEach(function (card, i) {
      if (card.closest('details')) return;
      var small = card.querySelector('small');
      var heading = card.querySelector('h1,h2,h3,.rc-title');
      var timeEl = small ? small.querySelector('time') : null;
      var date = timeEl ? (timeEl.textContent || '').trim() : '';
      var cat = (small ? (small.textContent || '').replace(/\s+/g, ' ').trim() : '本期简报')
        .replace(date, '').replace(/[·\s]+$/, '').trim() || '本期简报';
      var title = heading ? (heading.textContent || '').trim() : '本期简报';

      var detail = document.createElement('details');
      detail.className = card.className;
      Array.prototype.forEach.call(card.attributes, function (a) {
        if (a.name !== 'class') detail.setAttribute(a.name, a.value);
      });

      var summary = document.createElement('summary');
      var no = document.createElement('span');
      no.className = 'rc-no';
      no.textContent = String(existing + i + 1).padStart(2, '0');
      var meta = document.createElement('span');
      meta.className = 'rc-meta';
      var catSpan = document.createElement('span');
      catSpan.className = 'rc-cat';
      catSpan.textContent = cat;
      meta.appendChild(catSpan);
      if (date) {
        var t = document.createElement('time');
        t.className = 'rc-date';
        t.setAttribute('datetime', (timeEl && timeEl.getAttribute('datetime')) || date);
        t.textContent = date;
        meta.appendChild(t);
      }
      var titleSpan = document.createElement('span');
      titleSpan.className = 'rc-title';
      titleSpan.textContent = title;
      var hint = document.createElement('span');
      hint.className = 'rc-hint';
      hint.textContent = '展开';
      summary.appendChild(no);
      summary.appendChild(meta);
      summary.appendChild(titleSpan);
      summary.appendChild(hint);

      var body = document.createElement('div');
      body.className = 'rc-body';
      Array.prototype.slice.call(card.childNodes).forEach(function (node) {
        if (node === small || node === heading) return;
        body.appendChild(node.cloneNode(true));
      });

      detail.appendChild(summary);
      detail.appendChild(body);
      if (card.parentNode) card.parentNode.replaceChild(detail, card);
    });
  }

  function syncHints() {
    cardList().forEach(function (card) {
      var hint = card.querySelector('summary .rc-hint');
      if (hint) hint.textContent = card.open ? '收起' : '展开';
    });
  }

  function syncFoldLabel() {
    if (!foldBtn) return;
    var list = visibleCards();
    var allOpen = list.length > 0 && list.every(function (c) { return c.open; });
    foldBtn.textContent = allOpen ? '收起全部' : '展开全部';
    foldBtn.setAttribute('aria-expanded', allOpen ? 'true' : 'false');
  }

  function cardText(card) {
    var parts = [];
    var title = card.querySelector('.rc-title, h3');
    var meta = card.querySelector('.rc-meta, small');
    var body = card.querySelector('.rc-body');
    if (title) parts.push(title.textContent || '');
    if (meta) parts.push(meta.textContent || '');
    if (body) parts.push(body.textContent || '');
    return parts.join(' ').replace(/\s+/g, ' ').toLowerCase();
  }

  /* 期号日期由本期收录内容决定，避免把标题日期伪装成「今天」。
     多期存档页（卡片带 data-edition）优先用期号，单期页退回用文章发表日。 */
  function syncEditionDate() {
    var el = document.getElementById('briefDate');
    var host = document.getElementById('dailyBriefContent');
    if (!el || !host) return;
    var editionCards = host.querySelectorAll('.reading-card[data-edition]');
    var archive = editionCards.length > 0;
    var source = archive ? editionCards : host.querySelectorAll('.rc-date[datetime]');
    var dates = Array.prototype.map.call(source, function (node) {
      var raw = archive ? node.getAttribute('data-edition') : node.getAttribute('datetime');
      return (raw || '').slice(0, 10);
    }).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
    if (!dates.length) return;
    var latest = dates[dates.length - 1];
    var d = new Date(latest + 'T12:00:00+08:00');
    var parts = new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: 'numeric', day: 'numeric'
    }).formatToParts(d);
    var y = '', m = '', day = '';
    parts.forEach(function (p) {
      if (p.type === 'year') y = p.value;
      if (p.type === 'month') m = p.value;
      if (p.type === 'day') day = p.value;
    });
    el.setAttribute('datetime', latest);
    el.textContent = (archive ? '收录至 ' : '本期收录 · 截至 ') + y + ' 年 ' + m + ' 月 ' + day + ' 日';
  }

  var categorySelect = document.getElementById('briefCategory');

  function categoryOf(card) {
    var label = card.querySelector('.rc-cat');
    return label ? label.textContent.split('·')[0].trim() : '';
  }

  /* ---------- 时间顺序（2026-11-16） ----------
     主时间 = 简报期号 data-edition；早期文章没写期号，就退回用它自己
     的原文发表日。这样整页只有一个时间轴，从上到下严格递减（或递增），
     不会再出现「简报日期有序、原文日期乱跳」的错觉。
     同一天再按原文日期排；完全相同则保留 HTML 里的原次序（sort 稳定）。 */
  function isoDate(raw) {
    var d = (raw || '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
  }

  function editionOf(card) { return isoDate(card.getAttribute('data-edition')); }

  function publishedOf(card) {
    var t = card.querySelector('.rc-date');
    return t ? isoDate(t.getAttribute('datetime') || t.dateTime) : '';
  }

  function sortKeyOf(card) {
    return editionOf(card) || publishedOf(card) || '0000-00-00';
  }

  function dateOf(card) { return sortKeyOf(card); }   /* 旧名保留，行为统一 */

  function sortCards(cards) {
    return cards.slice().sort(function (a, b) {
      var ka = sortKeyOf(a), kb = sortKeyOf(b);
      if (ka !== kb) return sortDesc ? kb.localeCompare(ka) : ka.localeCompare(kb);
      var pa = publishedOf(a), pb = publishedOf(b);
      if (pa !== pb) return sortDesc ? pb.localeCompare(pa) : pa.localeCompare(pb);
      return 0;
    });
  }

  function syncSortLabel() {
    if (!sortBtn) return;
    sortBtn.textContent = sortDesc ? '最新在前 ⇅' : '最早在前 ⇅';
    sortBtn.setAttribute('aria-label', sortDesc
      ? '当前按时间从新到旧排列，点击改为从早到晚'
      : '当前按时间从早到晚排列，点击改为从新到旧');
    sortBtn.setAttribute('aria-pressed', sortDesc ? 'true' : 'false');
  }

  function applySearch() {
    var q = ((searchInput && searchInput.value) || '').trim().toLowerCase();
    var shown = 0;
    var all = cardList();
    var selected = categorySelect ? categorySelect.value : '';
    if (categorySelect) {
      var categories = Array.from(new Set(all.map(categoryOf).filter(Boolean))).sort();
      categorySelect.options.length = 1;
      categories.forEach(function (category) {
        categorySelect.add(new Option(category, category));
      });
      selected = categories.includes(selected) ? selected : '';
      categorySelect.value = selected;
    }
    var cards = sortCards(all);
    cards.forEach(function (card, index) {
      root.insertBefore(card, emptyTip);
      /* 卡片头部的主日期：有期号写「简报 …」，没有期号的早期文章写
         「原文 …」，明确用的是哪一天，绝不凭空编一个期号出来。 */
      var published = card.querySelector('.rc-date');
      if (published && published.getAttribute('datetime')) {
        published.textContent = '原文 ' + published.getAttribute('datetime');
      }
      if (editionOf(card)) {
        if (!card.querySelector('.rc-edition')) {
          var edition = document.createElement('time');
          edition.className = 'rc-edition';
          edition.dateTime = editionOf(card);
          edition.textContent = '简报 ' + edition.dateTime;
          var meta = card.querySelector('.rc-meta');
          if (meta) meta.insertBefore(edition, meta.firstChild);
          else if (published && published.parentNode) {
            published.parentNode.insertBefore(edition, published);
          }
        }
        card.classList.remove('no-edition');
      } else {
        card.classList.add('no-edition');
      }
      var number = card.querySelector('.rc-no');
      if (number) number.textContent = String(index + 1).padStart(2, '0');
      var hit = (!selected || categoryOf(card) === selected) &&
        (!q || cardText(card).indexOf(q) !== -1);
      card.hidden = !hit;
      if (hit) shown++;
    });
    if (emptyTip) emptyTip.hidden = shown !== 0;
    if (countTip) {
      countTip.textContent = (q || selected ? '匹配 ' + shown + ' 篇' : '共 ' + shown + ' 篇') +
        ' · ' + (sortDesc ? '按时间从新到旧' : '按时间从早到晚') + ' · 点击标题展开';
    }
    syncEditionDate();
    syncFoldLabel();
    syncSortLabel();
  }

  function bindCards() {
    cardList().forEach(function (card) {
      if (card.dataset.briefBound === '1') return;
      card.dataset.briefBound = '1';
      card.addEventListener('toggle', function () {
        syncHints();
        syncFoldLabel();
      });
    });
    syncHints();
    syncFoldLabel();
  }

  /* 顶部导航：与主站同款汉堡菜单 */
  function bindNav() {
    var header = document.querySelector('.site-header');
    var toggle = document.getElementById('navToggle');
    if (header && toggle) {
      toggle.addEventListener('click', function () {
        var open = header.classList.toggle('nav-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
      });
      Array.prototype.forEach.call(document.querySelectorAll('.main-nav a'), function (a) {
        a.addEventListener('click', function () {
          header.classList.remove('nav-open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  function render(name, content) {
    var el = box(name);
    if (!el) return null;
    if (content instanceof Node) {
      el.innerHTML = '';
      el.appendChild(content);
    } else {
      el.innerHTML = (content == null) ? '' : String(content);
    }
    if (name === 'main') {
      root = el;
      normalize(el);
      bindCards();
      applySearch();
    }
    return el;
  }

  function clear(name) { return render(name, ''); }

  var api = { slots: slots, render: render, clear: clear };
  window.DailyBrief = api;

  if (foldBtn) {
    foldBtn.addEventListener('click', function () {
      var list = visibleCards();
      var allOpen = list.length > 0 && list.every(function (c) { return c.open; });
      list.forEach(function (c) { c.open = !allOpen; });
      syncHints();
      syncFoldLabel();
    });
  }
  if (searchInput) searchInput.addEventListener('input', applySearch);
  if (categorySelect) categorySelect.addEventListener('change', applySearch);
  if (sortBtn) sortBtn.addEventListener('click', function () {
    sortDesc = !sortDesc;
    applySearch();
  });

  function makeExternalLink(href, text, cls) {
    var a = document.createElement('a');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    if (cls) a.className = cls;
    a.textContent = text;
    return a;
  }

  function buildStepBlock(num, label, paragraphs) {
    var sec = document.createElement('div');
    sec.className = 'rc-step-block';
    var head = document.createElement('div');
    head.className = 'rc-step-head';
    var badge = document.createElement('span');
    badge.className = 'rc-step-num';
    badge.textContent = num;
    var h3 = document.createElement('h3');
    h3.textContent = label;
    head.appendChild(badge);
    head.appendChild(h3);
    sec.appendChild(head);
    paragraphs.forEach(function (txt) {
      var p = document.createElement('p');
      p.textContent = String(txt);
      sec.appendChild(p);
    });
    return sec;
  }

  function buildKvCard(item) {
    var detail = document.createElement('details');
    detail.className = 'reading-card rc-editorial';
    if (item.edition) detail.setAttribute('data-edition', item.edition);
    if (item.id) detail.setAttribute('data-kv-id', item.id);

    var summary = document.createElement('summary');
    var no = document.createElement('span');
    no.className = 'rc-no';
    no.textContent = '00';
    var meta = document.createElement('span');
    meta.className = 'rc-meta';
    var catSpan = document.createElement('span');
    catSpan.className = 'rc-cat';
    catSpan.textContent = (item.category || '精选') + (item.source ? (' · ' + item.source) : '');
    meta.appendChild(catSpan);
    if (item.published) {
      var t = document.createElement('time');
      t.className = 'rc-date';
      t.setAttribute('datetime', item.published);
      t.textContent = item.published;
      meta.appendChild(t);
    }

    var titleWrap = document.createElement('span');
    titleWrap.className = 'rc-title';
    if (item.titleCn) {
      var cn = document.createElement('span');
      cn.className = 'rc-title-cn';
      cn.textContent = item.titleCn;
      var en = document.createElement('span');
      en.className = 'rc-title-en';
      en.textContent = item.title || '';
      titleWrap.appendChild(cn);
      titleWrap.appendChild(en);
    } else {
      titleWrap.textContent = item.title || '每日简报';
    }

    var hint = document.createElement('span');
    hint.className = 'rc-hint';
    hint.textContent = '展开';
    summary.appendChild(no);
    summary.appendChild(meta);
    summary.appendChild(titleWrap);
    summary.appendChild(hint);

    var body = document.createElement('div');
    body.className = 'rc-body rc-editorial-body';

    /* 1. 顶部元信息与直达原文按钮栏 */
    var topbar = document.createElement('div');
    topbar.className = 'rc-topbar';
    var metaParts = [];
    if (item.metaLine) {
      metaParts.push(item.metaLine);
    } else {
      if (item.edition) {
        var mParts = item.edition.split('-');
        if (mParts.length === 3) metaParts.push(Number(mParts[1]) + ' 月 ' + Number(mParts[2]) + ' 日简报');
      }
      if (item.authors) metaParts.push('作者：' + item.authors);
      if (item.access) metaParts.push(item.access);
      if (item.sourceNote) metaParts.push(item.sourceNote);
    }
    var metaSpan = document.createElement('span');
    metaSpan.className = 'rc-topbar-meta';
    metaSpan.textContent = metaParts.join(' · ');
    topbar.appendChild(metaSpan);
    if (item.url && /^https:\/\//i.test(item.url)) {
      topbar.appendChild(makeExternalLink(item.url, '🔗 阅读原文 ↗', 'rc-source-btn'));
    }
    body.appendChild(topbar);

    if (item.sections && typeof item.sections === 'object') {
      var sec = item.sections;
      /* 2. 核心结论高亮框 (TL;DR) */
      if (Array.isArray(sec.conclusion) && sec.conclusion.length) {
        var tldr = document.createElement('div');
        tldr.className = 'rc-tldr';
        var tk = document.createElement('div');
        tk.className = 'rc-tldr-kicker';
        tk.textContent = '✦ 一句话核心结论';
        tldr.appendChild(tk);
        sec.conclusion.forEach(function (txt) {
          var p = document.createElement('p');
          p.textContent = String(txt);
          tldr.appendChild(p);
        });
        body.appendChild(tldr);
      }

      /* 3. 三段递进主叙事：背景 -> 方法数据 -> 详细发现 */
      var narrative = document.createElement('div');
      narrative.className = 'rc-narrative';
      if (Array.isArray(sec.background) && sec.background.length) {
        narrative.appendChild(buildStepBlock('01', '研究与现实背景', sec.background));
      }
      if (Array.isArray(sec.method) && sec.method.length) {
        narrative.appendChild(buildStepBlock('02', '研究方法与关键数据', sec.method));
      }
      if (Array.isArray(sec.findings) && sec.findings.length) {
        narrative.appendChild(buildStepBlock('03', '详细发现与机制分析', sec.findings));
      }
      if (narrative.childNodes.length) body.appendChild(narrative);

      /* 4. 双栏对照：证据局限 vs 实际应用 */
      var hasLim = Array.isArray(sec.limits) && sec.limits.length;
      var hasApp = Array.isArray(sec.application) && sec.application.length;
      if (hasLim || hasApp) {
        var grid = document.createElement('div');
        grid.className = 'rc-dual-grid';
        if (hasLim) {
          var limBox = document.createElement('div');
          limBox.className = 'rc-box rc-card-warn';
          var lh = document.createElement('h3');
          lh.textContent = '⚠️ 证据局限与不同解释';
          limBox.appendChild(lh);
          sec.limits.forEach(function (txt) {
            var p = document.createElement('p');
            p.textContent = String(txt);
            limBox.appendChild(p);
          });
          grid.appendChild(limBox);
        }
        if (hasApp) {
          var appBox = document.createElement('div');
          appBox.className = 'rc-box rc-card-apply';
          var ah = document.createElement('h3');
          ah.textContent = '🎯 实际应用（商科 / 英语衔接）';
          appBox.appendChild(ah);
          sec.application.forEach(function (txt) {
            var p = document.createElement('p');
            p.textContent = String(txt);
            appBox.appendChild(p);
          });
          grid.appendChild(appBox);
        }
        body.appendChild(grid);
      }

      /* 5. 15 分钟行动练习盒 */
      if (Array.isArray(sec.practice) && sec.practice.length) {
        var prac = document.createElement('div');
        prac.className = 'rc-practice-box';
        var ph = document.createElement('h3');
        ph.textContent = '⏱️ 15 分钟思考与实践';
        prac.appendChild(ph);
        sec.practice.forEach(function (txt) {
          var p = document.createElement('p');
          p.textContent = String(txt);
          prac.appendChild(p);
        });
        body.appendChild(prac);
      }
    } else if (Array.isArray(item.dl) && item.dl.length) {
      var dl = document.createElement('dl');
      item.dl.forEach(function (row) {
        if (!row || !row.dt || !row.dd) return;
        var dt = document.createElement('dt');
        dt.textContent = row.dt;
        var dd = document.createElement('dd');
        dd.textContent = row.dd;
        dl.appendChild(dt);
        dl.appendChild(dd);
      });
      body.appendChild(dl);
    } else if (Array.isArray(item.paragraphs) && item.paragraphs.length) {
      item.paragraphs.forEach(function (txt) {
        var p = document.createElement('p');
        p.textContent = String(txt);
        body.appendChild(p);
      });
    }

    /* 底部原文跳转栏 */
    if (item.url && /^https:\/\//i.test(item.url)) {
      var foot = document.createElement('div');
      foot.className = 'rc-footer-bar';
      foot.appendChild(makeExternalLink(item.url, '🔗 跳转阅读英文原文完整版 ↗', 'rc-source-btn rc-source-btn-primary'));
      if (Array.isArray(item.alternates)) {
        item.alternates.forEach(function (alt) {
          if (!alt || !alt.url || !/^https:\/\//i.test(alt.url) || !alt.label) return;
          foot.appendChild(makeExternalLink(alt.url, alt.label + ' ↗', 'rc-source-btn'));
        });
      }
      body.appendChild(foot);
    }

    detail.appendChild(summary);
    detail.appendChild(body);
    return detail;
  }

  function enhanceStaticLinks() {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('.reading-card:not(.rc-editorial) .rc-body > a[href^="https://"]'), function (a) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.classList.add('rc-source-btn');
    });
  }

  function loadDynamicBriefs() {
    if (!root || typeof fetch !== 'function') return;
    fetch('/__api/daily-brief', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.ok || !Array.isArray(data.items) || !data.items.length) return;
        var changed = false;
        data.items.forEach(function (item) {
          if (!item || !item.edition || !item.title) return;
          // 同日不同来源保留两篇，云端同一原文只显示一次。
          var existing = Array.from(root.querySelectorAll('.reading-card')).find(function (node) {
            return item.url && Array.from(node.querySelectorAll('a[href]')).some(function (a) {
              return a.getAttribute('href') === item.url;
            });
          });
          var card = buildKvCard(item);
          if (existing) {
            if (existing.parentNode) existing.parentNode.replaceChild(card, existing);
          } else {
            root.insertBefore(card, root.firstChild);
          }
          changed = true;
        });
        if (changed) {
          bindCards();
          applySearch();
          /* 默认展开最新一期，打开页面即可直接顺畅阅读 */
          var firstCard = root.querySelector('.reading-card:not([hidden])');
          if (firstCard && !root.querySelector('.reading-card[open]')) {
            firstCard.open = true;
            syncHints();
            syncFoldLabel();
          }
        }
      })
      .catch(function () {});
  }

  normalize(root);
  enhanceStaticLinks();
  bindCards();
  applySearch();
  bindNav();
  loadDynamicBriefs();

  document.dispatchEvent(new CustomEvent('daily-brief:ready', { detail: api }));
})();
