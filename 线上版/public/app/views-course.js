/* 紧凑双栏「一条龙」中英双语课程学习室（逐行中英概念、全单元必考大题、797张图解速览、高清灯箱、3档背诵切换） */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* 清洗旧 HTML 里重复打印的主标题与多余大横幅，保证页面只有 1 个干净标题 */
  function cleanNoteHtml(raw) {
    if (!raw) return '<p style="color:var(--muted)">本周笔记整理中。</p>';
    return String(raw)
      .replace(/<div[^>]*class="[^"]*(?:note-head|wp-banner|notes-banner)[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '');
  }

  function applyKatex(el) {
    if (!el || typeof window.renderMathInElement !== 'function') return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '\\[', right: '\\]', display: true },
          // A single $ denotes money or an Excel reference in these handouts.
          { left: '\\(', right: '\\)', display: false }
        ],
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option', 'svg'],
        throwOnError: false
      });
    } catch (e) {}
  }

  /* 提取本节小标题（兼容新折叠专题卡 .ed-topic-acc 与传统 h2/h3/h4），供「知识点目录」与「思维导图」使用 */
  function extractHeadings(container) {
    var list = [];
    if (!container) return list;
    var accs = container.querySelectorAll('details.ed-topic-acc');
    if (accs.length) {
      accs.forEach(function (det, i) {
        var span = det.querySelector('.ed-topic-acc-title > span:last-child');
        var txt = (span ? span.textContent : det.querySelector('summary')?.textContent || '').trim();
        if (!txt) return;
        var id = det.id || ('kp-' + i);
        det.id = id;
        list.push({ id: id, text: txt.slice(0, 56) });
      });
      return list;
    }
    container.querySelectorAll('h2, h3, h4.kp-h').forEach(function (h, i) {
      var txt = (h.textContent || '').trim();
      if (!txt) return;
      var id = 'kp-' + i;
      h.id = id;
      list.push({ id: id, text: txt.slice(0, 56) });
    });
    return list;
  }

  /* 全屏高清图解放大灯箱（支持 SVG 矢量无损放大与图片高清查看） */
  function openLightbox(targetEl, captionText) {
    var existing = document.getElementById('edLightbox');
    if (existing) existing.remove();

    var overlay = document.createElement('div');
    overlay.id = 'edLightbox';
    overlay.className = 'ed-lightbox';

    var card = document.createElement('div');
    card.className = 'ed-lightbox-card';

    var closeBtn = document.createElement('button');
    closeBtn.className = 'ed-lightbox-close';
    closeBtn.textContent = '✕ 关闭 (Esc)';
    card.appendChild(closeBtn);

    var mediaWrap = document.createElement('div');
    mediaWrap.style.marginTop = '8px';
    if (targetEl.tagName.toLowerCase() === 'svg') {
      var clone = targetEl.cloneNode(true);
      clone.removeAttribute('width');
      clone.removeAttribute('height');
      mediaWrap.appendChild(clone);
    } else if (targetEl.tagName.toLowerCase() === 'img') {
      var img = document.createElement('img');
      img.src = targetEl.currentSrc || targetEl.src;
      img.alt = targetEl.alt || '';
      mediaWrap.appendChild(img);
    }
    card.appendChild(mediaWrap);

    if (captionText) {
      var cap = document.createElement('p');
      cap.style.cssText = 'margin:12px 0 0;font-size:13.5px;color:#475a70;line-height:1.55';
      cap.textContent = captionText;
      card.appendChild(cap);
    }

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    function close() {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', onKey);
  }

  /* 自动收集本周全部图解（核心笔记 + 课后答案解析），绑定点击放大并生成顶部速览条 */
  function wireVisuals(rootEl, stripHost) {
    var visuals = [];
    var seen = new Set();

    function labelFor(container, media, idx, sourceTag) {
      var cap = container.querySelector('.cap, figcaption');
      var txt = cap ? (cap.textContent || '').trim() : '';
      if (!txt) txt = media.getAttribute('aria-label') || media.getAttribute('alt') || '';
      if (!txt) {
        var prev = container.previousElementSibling;
        while (prev && !/^H[2-5]$/i.test(prev.tagName)) prev = prev.previousElementSibling;
        if (prev) txt = (prev.textContent || '').trim();
      }
      txt = txt.replace(/^图解[：:]\s*/, '').replace(/\s+/g, ' ').trim();
      if (!txt) txt = (sourceTag ? sourceTag + ' ' : '') + '图解 ' + (idx + 1);
      return txt.slice(0, 34);
    }

    var zones = [
      { el: rootEl.querySelector('#edBiConcepts'), tag: '必会' },
      { el: rootEl.querySelector('#edNoteBody'), tag: '' },
      { el: rootEl.querySelector('#edTutBody'), tag: '解析' }
    ];

    zones.forEach(function (z) {
      if (!z.el) return;
      z.el.querySelectorAll('svg, img').forEach(function (media) {
        if (seen.has(media)) return;
        seen.add(media);
        var host = media.closest('.diagram, figure.cfig, figure') || media;
        var idx = visuals.length;
        var id = 'ed-fig-' + idx;
        if (!host.id) host.id = id;
        var label = labelFor(host, media, idx, z.tag);
        var capEl = host.querySelector('.cap, figcaption');
        var fullCap = (capEl && capEl.textContent.trim()) || media.getAttribute('aria-label') || media.getAttribute('alt') || label;

        visuals.push({ id: host.id, label: label, tag: z.tag, host: host, media: media, fullCap: fullCap });

        host.style.cursor = 'zoom-in';
        host.addEventListener('click', function (e) {
          if (e.target && e.target.closest('a')) return;
          e.preventDefault();
          openLightbox(media, fullCap);
        });
      });
    });

    if (!stripHost) return visuals.length;
    if (!visuals.length) {
      stripHost.innerHTML = '';
      return 0;
    }

    var INITIAL_SHOW = 8;
    var expanded = false;

    function renderStrip() {
      var list = expanded ? visuals : visuals.slice(0, INITIAL_SHOW);
      stripHost.innerHTML =
        '<div class="ed-fig-strip">' +
          '<div class="ed-fig-strip-head">' +
            '<span><b>📊 本周图解速览（共 ' + visuals.length + ' 张）</b> · 点击标签直达对应图解，点图可高清放大</span>' +
            (visuals.length > INITIAL_SHOW
              ? '<button type="button" class="ed-btn ed-btn-sm" id="edFigToggle">' + (expanded ? '收起部分标签' : '展开全部 ' + visuals.length + ' 张图解') + '</button>'
              : '') +
          '</div>' +
          '<div class="ed-fig-chips">' +
            list.map(function (v, i) {
              var badge = v.tag ? ('[' + v.tag + '] ') : '';
              return '<button type="button" class="ed-fig-chip" data-fig-jump="' + esc(v.id) + '">' +
                '<span style="color:var(--gold-deep);font-weight:700">图 ' + (i + 1) + '</span>' +
                '<span>' + esc(badge + v.label) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>';

      var tgl = stripHost.querySelector('#edFigToggle');
      if (tgl) tgl.addEventListener('click', function () { expanded = !expanded; renderStrip(); });

      stripHost.querySelectorAll('[data-fig-jump]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var target = document.getElementById(btn.getAttribute('data-fig-jump'));
          if (!target) return;
          var det = target.closest('details');
          while (det) {
            det.open = true;
            det = det.parentElement ? det.parentElement.closest('details') : null;
          }
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          target.classList.remove('ed-fig-pulse');
          void target.offsetWidth;
          target.classList.add('ed-fig-pulse');
        });
      });
    }

    renderStrip();
    return visuals.length;
  }

  /* 精准考点词填空：只遮盖真正的专业术语、定义关键词与公式，绝不随机乱遮 */
  function escRe(s) { return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function makeClozeEn(text, term, glossTerms) {
    var escaped = esc(text);
    var targets = [];
    /* 1. 提取当前概念标题中的英文核心术语（括号前部分） */
    var enHead = String(term || '').replace(/[（(][^）)]*[）)]/g, ' ').trim();
    enHead.split(/\s*(?:vs\.?|&|\/|,|and|\+)\s*/i).forEach(function (part) {
      var p = part.trim();
      if (p.length >= 3 && /^[A-Za-z]/.test(p)) targets.push(p);
    });
    /* 2. 加入本周术语表中的英文专业术语 */
    (glossTerms || []).forEach(function (g) {
      var t = String(g && g.term || '').trim();
      if (t.length >= 3 && /^[A-Za-z]/.test(t)) targets.push(t);
    });
    /* 去重并按长度降序优先匹配完整词组 */
    var seen = {};
    targets = targets.filter(function (x) {
      var k = x.toLowerCase();
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    }).sort(function (a, b) { return b.length - a.length; });

    var count = 0;
    targets.forEach(function (kw) {
      if (count >= 4) return;
      // Work on plain text runs only. Older WebKit cannot compile lookbehind.
      var re = new RegExp('\\b(' + escRe(kw) + ')\\b', 'i');
      var found = false;
      escaped = escaped.split(/(<span[^>]*>.*?<\/span>)/g).map(function (part, i) {
        if (found || i % 2 || !re.test(part)) return part;
        found = true;
        count++;
        return part.replace(re, '<span class="ed-cloze-blank" title="点击翻开英文考点词">$1</span>');
      }).join('');
    });
    /* 3. 若句中未出现标题原词，兜底只遮盖专业缩写/公式（如 GDP / PED / MR = MC / XLOOKUP） */
    if (count === 0) {
      escaped = escaped.replace(/\b([A-Z]{2,}(?:\s*=\s*[A-Z]{2,})?)\b/g, function (m) {
        if (count >= 3) return m;
        count++;
        return '<span class="ed-cloze-blank" title="点击翻开英文缩写/公式">' + m + '</span>';
      });
    }
    return escaped;
  }

  function makeClozeZh(text, term) {
    var escaped = esc(text);
    var count = 0;
    /* 1. 优先遮盖当前概念的中文专业术语（来自标题括号内中文，绝不遮中文句里的英文词） */
    var zhMatch = String(term || '').match(/[（(]([^）)]+)[）)]/);
    if (zhMatch && zhMatch[1]) {
      zhMatch[1].split(/[、，,\/与及和\s]+/).forEach(function (part) {
        var p = part.trim();
        if (p.length >= 2 && /[\u4e00-\u9fa5]/.test(p) && !/[A-Za-z]/.test(p) && count < 3) {
          var idx = escaped.indexOf(p);
          if (idx >= 0) {
            escaped = escaped.slice(0, idx) + '<span class="ed-cloze-blank" title="点击翻开中文核心概念">' + p + '</span>' + escaped.slice(idx + p.length);
            count++;
          }
        }
      });
    }
    /* 2. 遮盖中文「…」内标注的核心定义词（仅纯中文） */
    escaped = escaped.replace(/「([\u4e00-\u9fa5]{2,14})」/g, function (full, inner) {
      if (count >= 4) return full;
      count++;
      return '「<span class="ed-cloze-blank" title="点击翻开中文要点">' + inner + '</span>」';
    });
    /* 3. 若仍未命中，遮盖「是指/等于/核心是/分为/包括」紧跟的纯中文核心短语 */
    if (count === 0) {
      escaped = escaped.replace(/(是指|指的是|即|本质是|核心是|等于|包括|分为)([\u4e00-\u9fa5]{2,12})/, function (full, lead, body) {
        count++;
        return lead + '<span class="ed-cloze-blank" title="点击翻开中文核心定义">' + body + '</span>';
      });
    }
    return escaped;
  }

  /* 按 PPT / 讲义章节顺序重排核心概念（保留 origIdx 确保已完成打卡记录零丢失；必考拓展卡自动归到讲义后方） */
  function orderConceptsByPpt(concepts, week, pptOrderOn) {
    var list = (concepts || []).map(function (c, i) { return { item: c, origIdx: i }; });
    if (!pptOrderOn || list.length <= 1) return list;
    if (week?.conceptOrder?.length===list.length) {
      const order = week.conceptOrder;
      return list.sort((a,b)=>order.indexOf(a.origIdx)-order.indexOf(b.origIdx));
    }
    var topics = Array.isArray(week && week.topics) ? week.topics.map(function (t) { return String(t || '').toLowerCase(); }) : [];
    var notesPlain = String((week && week.notesHtml) || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toLowerCase();
    var graphicPlain = String((week && week.graphicHtml) || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toLowerCase();

    function scoreConcept(entry) {
      var c = entry.item || {};
      if (c.mustKnow) return 900000 + entry.origIdx;
      var term = String(c.term || '').toLowerCase();
      var parts = term
        .replace(/[（）()：:·—\-]/g, ' ')
        .split(/\s+/)
        .filter(function (w) { return w.length >= 3 || /[\u4e00-\u9fa5]{2,}/.test(w); })
        .filter(function (w) { return !/^(the|and|for|with|from|into|vs|of|in|to|on)$/.test(w); });
      for (var ti = 0; ti < topics.length; ti++) {
        var tp = topics[ti];
        if (!tp) continue;
        for (var pi = 0; pi < parts.length; pi++) {
          if (tp.indexOf(parts[pi]) !== -1) return ti * 1000 + entry.origIdx;
        }
      }
      var bestPos = 800000;
      for (var k = 0; k < parts.length; k++) {
        var pos = notesPlain.indexOf(parts[k]);
        if (pos >= 0 && pos < bestPos) bestPos = pos;
      }
      if (bestPos < 800000) return 50000 + bestPos;
      for (var g = 0; g < parts.length; g++) {
        var gpos = graphicPlain.indexOf(parts[g]);
        if (gpos >= 0 && gpos < bestPos) bestPos = gpos;
      }
      if (bestPos < 800000) return 200000 + bestPos;
      return 500000 + entry.origIdx;
    }

    return list.slice().sort(function (a, b) {
      return scoreConcept(a) - scoreConcept(b) || (a.origIdx - b.origIdx);
    });
  }

  /* 渲染「核心概念中英逐行精讲」可折叠逐卡阅读区（ADHD 友好：默认全部收起，点一条看一条，支持微进度勾选、分点展开与 PPT 顺序） */
  function renderBilingualConcepts(concepts, isCloze, isRecall, glossTerms, opts) {
    if (!concepts || !concepts.length) return '';
    opts = opts || {};
    var adhdOn = opts.adhdMode !== false;
    var singleFocus = opts.singleFocus !== false;
    var pptOrderOn = opts.pptOrder !== false;
    var courseId = opts.courseId || '';
    var termId = opts.termId || '';
    var weekNum = opts.weekNum || 1;
    var ordered = orderConceptsByPpt(concepts, opts.week, pptOrderOn);
    var doneCnt = 0;
    var mustKnowCnt = 0;
    ordered.forEach(function (entry) {
      if (window.LioraStore && window.LioraStore.isTaskDone(courseId + ':' + termId + ':' + weekNum + ':bc' + entry.origIdx)) doneCnt++;
      if (entry.item && entry.item.mustKnow) mustKnowCnt++;
    });
    var pct = Math.round((doneCnt / ordered.length) * 100);

    return '<div class="bi-concept-wrap" id="edBiConcepts">' +
      '<div class="bi-concept-banner" style="flex-direction:column;align-items:stretch;gap:8px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<h3 style="margin:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span>📌 核心概念与考点补充 · Core Concepts（共 ' + ordered.length + ' 项）</span>' +
            (mustKnowCnt > 0 ? '<span class="bi-mustknow-pill">🔥 含 ' + mustKnowCnt + ' 项讲义未细讲必考破题法' + (pptOrderOn ? '（已归至末尾）' : '') + '</span>' : '') +
          '</h3>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' +
            '<label style="display:inline-flex;align-items:center;gap:4px;font-size:12px;color:var(--navy-800);cursor:pointer;font-weight:600"><input type="checkbox" id="edSingleFocusChk"' + (singleFocus ? ' checked' : '') + '> 🎯 一次只开一张</label>' +
            '<button type="button" class="ed-btn ed-btn-sm" id="edBiExpandAll">📂 全部展开</button>' +
            '<button type="button" class="ed-btn ed-btn-sm" id="edBiCollapseAll">📁 全部收起</button>' +
          '</div>' +
        '</div>' +
        '<div class="bi-mini-prog">' +
          '<span style="font-size:12px;color:var(--muted);white-space:nowrap">本节概念已搞懂 <b style="color:var(--green)">' + doneCnt + ' / ' + ordered.length + '</b></span>' +
          '<div class="bi-mini-bar"><i style="width:' + pct + '%"></i></div>' +
          '<span style="font-size:12px;color:var(--muted);white-space:nowrap">' + (adhdOn ? '点击任意标题逐条展开，不堆满屏幕' : '上行英文规范句 · 下行中文精解') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="bi-concept-list">' +
        ordered.map(function (entry, dispIdx) {
          var c = entry.item;
          var origIdx = entry.origIdx;
          var isOfficial = !/讲义提炼/.test(c.src || '') && /课件原话|真题|官方核心文本|Lecture Slides/.test(c.src || '');
          var isMustKnow = Boolean(c && c.mustKnow);
          var enHtml = (isCloze && !isRecall) ? makeClozeEn(c.en, c.term, glossTerms) : esc(c.en);
          var zhHtml = isCloze ? makeClozeZh(c.zh, c.term) : esc(c.zh);
          var bcKey = courseId + ':' + termId + ':' + weekNum + ':bc' + origIdx;
          var isDone = window.LioraStore && window.LioraStore.isTaskDone(bcKey);
          var hasBullets = Array.isArray(c.bullets) && c.bullets.length > 0;
          var svgBlock = c.svgHtml ? ('<div class="bi-svg-box">' + c.svgHtml + '</div>') : '';
          var bulletsHtml = '';
          if (hasBullets) {
            bulletsHtml = '<div class="bi-bullets">' +
              '<div style="font-size:12px;color:var(--muted);margin-bottom:2px">👇 共 ' + c.bullets.length + ' 条明细，点哪一条展开哪一条（可一次看一条，不眼花）：</div>' +
              c.bullets.map(function (b) {
                var bEn = (isCloze && !isRecall) ? makeClozeEn(b.en, b.label, glossTerms) : esc(b.en);
                var bZh = isCloze ? makeClozeZh(b.zh, b.label) : esc(b.zh);
                return '<details class="bi-bullet-acc"' + (adhdOn ? '' : ' open') + '>' +
                  '<summary>' + esc(b.label) + '</summary>' +
                  '<div class="bi-bullet-body">' +
                    '<ul class="ed-doc-sub">' +
                      '<li class="bi-en"><span class="bi-lang-tag en">English</span> ' + bEn + '</li>' +
                      '<li class="bi-zh"><strong class="bi-zh-lbl">中文解释：</strong>' + bZh + '</li>' +
                    '</ul>' +
                  '</div>' +
                '</details>';
              }).join('') +
            '</div>';
          }
          /* ADHD 舒缓模式下默认全部收起，点一个看一个；切回标准模式才全部展开 */
          var openAttr = adhdOn ? '' : ' open';
          return '<details class="bi-concept-card bi-concept-acc' + (isMustKnow ? ' bi-concept-mustknow' : '') + (isDone ? ' is-done' : '') + '" id="bi-item-' + origIdx + '"' + openAttr + '>' +
            '<summary>' +
              '<span class="bi-acc-left">' +
                '<span class="bi-acc-arrow">▸</span>' +
                '<span class="bi-concept-term">' + (dispIdx + 1) + '. ' + esc(c.term) + '</span>' +
              '</span>' +
              '<span style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
                (isMustKnow ? '<span class="bi-mustknow-pill">🔥 必考必会</span>' : '') +
                (c.svgHtml ? '<span class="ed-badge">📊 含矢量图解</span>' : '') +
                (hasBullets ? '<span class="ed-badge ed-badge-gold">' + c.bullets.length + ' 步破题</span>' : '') +
                (c.src && !isMustKnow ? '<span class="bi-src-badge' + (isOfficial ? ' official' : '') + '">' + (isOfficial ? '✓ ' : '') + esc(c.src) + '</span>' : '') +
                '<button type="button" class="bi-done-btn' + (isDone ? ' done' : '') + '" data-bc-done="' + esc(bcKey) + '">' + (isDone ? '✓ 已搞懂' : '○ 看懂了') + '</button>' +
              '</span>' +
            '</summary>' +
            '<div class="bi-acc-body">' +
              '<ul class="ed-doc-sub">' +
                '<li class="bi-en"><span class="bi-lang-tag en">English</span> ' + enHtml + '</li>' +
                '<li class="bi-zh"><strong class="bi-zh-lbl">中文解释：</strong>' + zhHtml + '</li>' +
              '</ul>' +
              svgBlock +
              bulletsHtml +
            '</div>' +
          '</details>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  /* 安全保留节点内 <strong> 粗体强调（避免 textContent 把加粗重点全抹掉） */
  function safeInlineStrongHtml(node) {
    var out = '';
    Array.prototype.slice.call(node.childNodes || []).forEach(function (ch) {
      if (ch.nodeType === 3) {
        out += esc(ch.nodeValue || '');
      } else if (ch.nodeType === 1) {
        var t = ch.tagName;
        if (t === 'STRONG' || t === 'B') out += '<strong>' + safeInlineStrongHtml(ch) + '</strong>';
        else if (t === 'CODE') out += '<code>' + esc(ch.textContent || '') + '</code>';
        else if (t === 'EM' || t === 'I') out += '<em>' + safeInlineStrongHtml(ch) + '</em>';
        else if (t === 'BR') out += ' ';
        else out += safeInlineStrongHtml(ch);
      }
    });
    return out.replace(/\s+/g, ' ').trim();
  }

  /* 严格按完整句界拆分英中双语，绝不在 "(" / "/" / 术语名中间硬截断 */
  function parseRichNoteNode(node) {
    var fullText = (node.textContent || '').replace(/\s+/g, ' ').trim();
    if (!fullText || fullText.length <= 3) return null;

    /* Pattern A: 官方定义 + <q> 英文原句 + <small> 幻灯片页码 */
    var qEl = node.querySelector && node.querySelector('q');
    if (qEl) {
      var stEl = node.querySelector('strong, b');
      var smEl = node.querySelector('small');
      var termA = stEl ? (stEl.textContent || '').replace(/\s*[·\-—]\s*Definition\s*$/i, '').trim() : '';
      var enA = (qEl.textContent || '').replace(/\s+/g, ' ').trim();
      var refA = smEl ? (smEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
      return { kind: 'def', term: termA, ref: refA, en: enA, zh: '' };
    }

    /* Pattern B: 英文整句 + <strong>术语</strong>（中文）：中文解释 */
    var firstStrong = node.querySelector && node.querySelector('strong, b');
    var firstZh = fullText.search(/[\u4e00-\u9fa5]/);
    if (firstZh > 0) {
      var beforeZh = fullText.slice(0, firstZh);
      /* 仅当中文前存在完整的英文句子（以 . / ? / ! 结尾且长度 >= 24）才拆成英/中两层 */
      var sentEnd = Math.max(beforeZh.lastIndexOf('. '), beforeZh.lastIndexOf('? '), beforeZh.lastIndexOf('! '));
      if (sentEnd >= 24) {
        var enPart = fullText.slice(0, sentEnd + 1).trim();
        var restPart = fullText.slice(sentEnd + 1).trim();
        /* 提取 restPart 开头的「术语（中文）：」作为清晰主标题 */
        var colM = restPart.match(/^([^：:]{2,72})[：:]\s*([\s\S]+)$/);
        if (colM && !/[。！？]/.test(colM[1])) {
          return {
            kind: 'bilingual',
            term: colM[1].trim(),
            en: enPart,
            zh: colM[2].trim()
          };
        }
        return { kind: 'bilingual', term: '', en: enPart, zh: restPart };
      }
    }

    /* Pattern C: 纯英文整句（无中文） */
    if (firstZh < 0) {
      var enCol = fullText.match(/^([^:]{2,56}):\s+([\s\S]+)$/);
      if (enCol && !/[.?!]/.test(enCol[1])) {
        return { kind: 'lead', lead: enCol[1].trim(), body: enCol[2].trim(), isEn: true };
      }
      return { kind: 'bilingual', term: '', en: fullText, zh: '' };
    }

    /* Pattern D: 「术语（中文）：解释」或「情境 / 例题 / 注意：正文」——绝不截断括号！ */
    var colonM = fullText.match(/^([^：:]{2,64})[：:]\s*([\s\S]+)$/);
    if (colonM && !/[。！？]/.test(colonM[1])) {
      var leadTxt = colonM[1].trim();
      var bodyTxt = colonM[2].trim();
      var isCallout = /^(情境|例题|Lecture\s*例题|注意|易错|公式|提示|步骤|口诀|核心结论)/.test(leadTxt);
      return { kind: isCallout ? 'callout' : 'lead', lead: leadTxt, body: bodyTxt, isEn: false };
    }

    /* Pattern E: 普通中文段落（保留原有 <strong> 强调） */
    return {
      kind: 'prose',
      html: firstStrong ? safeInlineStrongHtml(node) : esc(fullText)
    };
  }

  function renderStructuredBilingualNotes(notesHtml, isCloze, isRecall, glossTerms, adhdOn) {
    if (!notesHtml || !String(notesHtml).trim()) return '';
    var tmp = document.createElement('div');
    tmp.innerHTML = notesHtml;
    var sections = [];
    var cur = null;

    Array.prototype.slice.call(tmp.childNodes).forEach(function (node) {
      if (node.nodeType !== 1) return;
      var tag = node.tagName;
      if (/^H[234]$/.test(tag)) {
        cur = { title: node.textContent.replace(/\s+/g, ' ').trim(), items: [] };
        sections.push(cur);
      } else {
        if (!cur) {
          cur = { title: '讲义重点精讲 · Lecture Notes', items: [] };
          sections.push(cur);
        }
        if (tag === 'UL' || tag === 'OL') {
          node.querySelectorAll(':scope > li').forEach(function (li) {
            var parsed = parseRichNoteNode(li);
            if (parsed) cur.items.push(parsed);
          });
        } else {
          var parsedP = parseRichNoteNode(node);
          if (parsedP) cur.items.push(parsedP);
        }
      }
    });

    sections = sections.filter(function (s) { return s.items.length > 0; });
    if (!sections.length) return '';

    return '<div class="ed-bi-notes-wrap" id="edBiNotes">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<h3 style="margin:0;font-family:var(--serif);font-size:16px;color:var(--navy-900)">📖 本周讲义同步精讲 · Lecture Notes（清晰大纲排版 · 点击小节展开）</h3>' +
        '<div style="display:flex;gap:6px">' +
          '<button type="button" class="ed-btn ed-btn-sm" id="edBnExpandAll">展开全部</button>' +
          '<button type="button" class="ed-btn ed-btn-sm" id="edBnCollapseAll">收起全部</button>' +
        '</div>' +
      '</div>' +
      sections.map(function (sec, si) {
        var rowsHtml = sec.items.map(function (it) {
          if (it.kind === 'def') {
            var defEn = (isCloze && !isRecall) ? makeClozeEn(it.en, it.term || sec.title, glossTerms) : esc(it.en);
            return '<li class="ed-doc-item">' +
              '<div class="ed-doc-head">' +
                '<span class="ed-doc-term">' + esc(it.term || 'Definition') + '</span>' +
                (it.ref ? '<span class="ed-doc-ref">' + esc(it.ref) + '</span>' : '') +
              '</div>' +
              '<ul class="ed-doc-sub">' +
                '<li class="bi-en"><span class="bi-lang-tag en">English</span> ' + defEn + '</li>' +
              '</ul>' +
            '</li>';
          }
          if (it.kind === 'bilingual') {
            var enOut = it.en ? ((isCloze && !isRecall) ? makeClozeEn(it.en, it.term || sec.title, glossTerms) : esc(it.en)) : '';
            var zhOut = it.zh ? (isCloze ? makeClozeZh(it.zh, it.term || sec.title) : esc(it.zh)) : '';
            return '<li class="ed-doc-item">' +
              (it.term ? '<div class="ed-doc-head"><span class="ed-doc-term">' + esc(it.term) + '</span></div>' : '') +
              '<ul class="ed-doc-sub' + (it.term ? '' : ' no-head') + '">' +
                (enOut ? '<li class="bi-en"><span class="bi-lang-tag en">English</span> ' + enOut + '</li>' : '') +
                (zhOut ? '<li class="bi-zh"><strong class="bi-zh-lbl">中文解释：</strong>' + zhOut + '</li>' : '') +
              '</ul>' +
            '</li>';
          }
          if (it.kind === 'callout') {
            var cBody = isCloze ? makeClozeZh(it.body, it.lead) : esc(it.body);
            return '<li class="ed-doc-item ed-doc-callout">' +
              '<strong class="ed-doc-callout-lbl">' + esc(it.lead) + '：</strong>' +
              '<span class="ed-doc-body">' + cBody + '</span>' +
            '</li>';
          }
          if (it.kind === 'lead') {
            var lBody = it.isEn
              ? ((isCloze && !isRecall) ? makeClozeEn(it.body, it.lead, glossTerms) : esc(it.body))
              : (isCloze ? makeClozeZh(it.body, it.lead) : esc(it.body));
            return '<li class="ed-doc-item ed-doc-compact' + (it.isEn ? ' bi-en' : '') + '">' +
              '<strong class="ed-doc-lead">' + esc(it.lead) + (it.isEn ? ': ' : '：') + '</strong>' +
              '<span class="ed-doc-body">' + lBody + '</span>' +
            '</li>';
          }
          return '<li class="ed-doc-item ed-doc-prose"><span class="ed-doc-body">' + it.html + '</span></li>';
        }).join('');
        /* ADHD 舒缓模式下默认收起，避免一次扑面而来几十行字 */
        var openAttr = adhdOn ? '' : ' open';
        return '<details class="ed-bi-notes-sec" id="bi-note-sec-' + si + '"' + openAttr + '>' +
          '<summary>' +
            '<span class="ed-sec-sum-title"><span class="ed-sec-idx">' + (si + 1) + '.</span> ' + esc(sec.title) + '</span>' +
            '<span class="ed-badge">' + sec.items.length + ' 条</span>' +
          '</summary>' +
          '<div class="ed-bi-notes-body"><ul class="ed-doc-list">' + rowsHtml + '</ul></div>' +
        '</details>';
      }).join('') +
    '</div>';
  }

  /* 将长篇 graphicHtml 按 <h4 class="kp-h"> 自动拆分为清晰可折叠的专题卡片（ADHD 舒缓模式下默认全部收起，按需逐个打开） */
  function formatGraphicIntoAccordions(rawHtml, weekTitle, adhdOn) {
    if (!rawHtml || !String(rawHtml).trim()) return '';
    var parts = String(rawHtml).split(/(?=<h4\b[^>]*>)/i).filter(function (s) { return s.trim().length > 0; });
    if (parts.length <= 1) return rawHtml;

    var hasLaterLecture = parts.some(function (p) { return /Lecture|讲座|需求|供给|均衡|弹性|核心/i.test(p.slice(0, 180)); });
    var secNum = 0;
    return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:14px 0 10px">' +
        '<h3 style="margin:0;font-family:var(--serif);font-size:16px;color:var(--navy-900)">📊 图解推导与课堂例题精讲（按专题折叠，点哪节看哪节）</h3>' +
        '<div style="display:flex;gap:6px">' +
          '<button type="button" class="ed-btn ed-btn-sm" id="edAccExpandAll">展开全部</button>' +
          '<button type="button" class="ed-btn ed-btn-sm" id="edAccCollapseAll">折叠全部</button>' +
        '</div>' +
      '</div>' +
      parts.map(function (chunk) {
        var hm = chunk.match(/^<h4\b[^>]*>([\s\S]*?)<\/h4>/i);
        if (!hm) return '<div class="ed-card" style="margin-bottom:12px">' + chunk + '</div>';
        var title = hm[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        var body = chunk.slice(hm[0].length);
        var figs = (body.match(/<svg\b|<img\b/gi) || []).length;
        var exs = (body.match(/<details\b/gi) || []).length;
        var isGuide = /本周导览|自测清单/.test(title);
        var isPrevTut = hasLaterLecture && /Tutorial/i.test(title) && secNum <= 2;
        secNum++;
        var openAttr = adhdOn ? '' : ((isGuide || isPrevTut) ? '' : ' open');
        var badges = '';
        if (isPrevTut) badges += '<span class="ed-badge ed-badge-gold">上单元 Tutorial 解析</span>';
        if (figs) badges += '<span class="ed-badge">📊 ' + figs + ' 图</span>';
        if (exs) badges += '<span class="ed-badge">📝 ' + exs + ' 例题</span>';
        return '<details class="ed-topic-acc" id="ed-acc-' + secNum + '"' + openAttr + '>' +
          '<summary>' +
            '<span class="ed-topic-acc-title"><span class="ed-topic-acc-num">§' + secNum + '</span><span>' + esc(title) + '</span></span>' +
            '<span style="display:flex;gap:5px;flex-wrap:wrap">' + badges + '</span>' +
          '</summary>' +
          '<div class="ed-topic-acc-body">' + body + '</div>' +
        '</details>';
      }).join('');
  }

  /* 渲染「本单元必考大题与中英对照标准答案」专区 */
  function renderExamQA(qaList) {
    if (!qaList || !qaList.length) return '';
    return '<div id="sec-exam-qa" class="ed-stage-head" style="background:linear-gradient(90deg,#1d4374 0%,#7a5818 100%)">' +
      '<h2>🎯 本单元必考大题与标准答案（中英对照 · 共 ' + qaList.length + ' 题）</h2>' +
      '<span class="sub">先看题自己想思路，再展开核对英文高分踩分句与中文解析</span>' +
    '</div>' +
    '<div class="ed-exam-qa">' +
      qaList.map(function (q, idx) {
        var ptsHtml = window.LioraAnswers.exam(q);
        var kwHtml = (q.keywords && q.keywords.length)
          ? '<div class="ed-qa-kws"><span>🔑 英文采分关键词：</span>' + q.keywords.map(function (k) {
              return '<span class="ed-qa-kw">' + esc(k) + '</span>';
            }).join('') + '</div>'
          : '';
        return '<div class="ed-qa-card" id="qa-item-' + idx + '">' +
          '<div class="ed-qa-top">' +
            '<span class="ed-qa-num">必考大题 Q' + (idx + 1) + '</span>' +
            (q.tag ? '<span class="ed-qa-tag">' + esc(q.tag) + '</span>' : '') +
          '</div>' +
          '<div class="ed-qa-q-en"><span class="bi-lang-tag en">EN</span> ' + esc(q.qEn) + '</div>' +
          '<div class="ed-qa-q-zh"><strong class="bi-zh-lbl">题意：</strong>' + esc(q.qZh) + '</div>' +
          '<details class="ed-qa-details">' +
            '<summary>▶ 点击展开中英对照高分标准答案与采分点</summary>' +
            '<div class="ed-qa-points">' + ptsHtml + '</div>' +
            kwHtml +
            '<div class="ed-qa-foot">' +
              '<button type="button" class="ed-btn ed-btn-sm ed-btn-gold" data-qa-save="' + idx + '">➕ 没答全，收入遗忘曲线错题本</button>' +
            '</div>' +
          '</details>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  /* 找相邻周（支持跨 Term 无缝衔接） */
  function findAdjacentWeeks(course, curTermId, curWeekNum) {
    var flat = [];
    window.LioraOrder.pathFor(course.terms || [],{id:curTermId}).forEach(function (t) {
      (t.weeks || []).forEach(function (w) {
        flat.push({ termId: t.id, termName: t.name || t.id, num: w.num, title: w.title || ('Week ' + w.num) });
      });
    });
    var idx = flat.findIndex(function (x) { return x.termId === curTermId && Number(x.num) === Number(curWeekNum); });
    return {
      prev: idx > 0 ? flat[idx - 1] : null,
      next: (idx >= 0 && idx < flat.length - 1) ? flat[idx + 1] : null
    };
  }

  // Use the same syllabus order and routes in the reader, studio and loading state.
  function weekBar(course,tid,num,suffix='') {
    const term=course?.terms?.find(t=>t.id===tid);
    if (!term || course.placeholder || !term.weeks.some(w=>w.num===Number(num))) return '';
    const order=window.LioraOrder, adjacent=findAdjacentWeeks(course,tid,num);
    const href=(t,n)=>'#/c/'+course.id+'/'+t+'/'+n+suffix;
    const dest=course.extra?'#/extra':'#/courses';
    const next=(item,direction,text)=>item?
      '<a class="week-step" href="'+esc(href(item.termId,item.num))+'" aria-label="'+direction+' · '+esc(order.title(item))+'">'+text+'</a>':
      '<span class="week-step" aria-disabled="true">'+text+'</span>';
    const short=({accounting:'会计',mathematics:'数学',economics:'经济学',computing:'计算机',english:'英语'})[course.id]||'专题';
    const econ=course.id==='economics';
    const currentUnit=econ&&order.economicsCatalog(course).find(group=>group.term===term)?.rows.find(row=>row.num===Number(num)&&row.unit!==0);
    const label=currentUnit?order.termText(term)+' · '+(currentUnit.unit===null?currentUnit.label:'U'+currentUnit.unit):course.extra?'M'+num:(tid==='term1x'?'补充':tid==='term2'?'T2':'T1')+' · W'+num;
    const options=econ?order.economicsOptions(course,tid,num,suffix):course.terms.map(t=>'<optgroup label="'+esc(order.termText(t))+'">'+t.weeks.map(w=>
      '<option value="'+esc(href(t.id,w.num))+'"'+(t===term&&w.num===Number(num)?' selected':'')+'>'+
      esc(order.weekLabel(t,w)+'　'+order.title(w))+'</option>').join('')+'</optgroup>').join('');
    return '<nav class="course-weekbar" aria-label="切换课程和周次">'+
      '<a class="week-return" href="'+dest+'">← '+(course.extra?'专题':'课程')+'</a>'+
      '<label class="week-choice"><span aria-hidden="true">'+esc(short+'　'+label)+' <i></i></span>'+
      '<select aria-label="切换学期和周次，当前'+esc(short+' '+label)+'">'+options+'</select></label>'+
      next(adjacent.prev,course.extra?'上个专题':'上一周','‹')+next(adjacent.next,course.extra?'下个专题':'下一周','›')+'</nav>';
  }
  function bindWeekBar(app) {
    const picker=app.querySelector('.course-weekbar select');
    if (picker) picker.onchange=()=>window.LioraNav.go(picker.value);
  }

  function desktopWeeks(app) {
    const bar=app.querySelector('.course-weekbar');
    const anchor=app.querySelector('.acc-week,#r-week,.ed-sidebar-title');
    if (!anchor || !bar) return;
    // Keep the same term boundaries and outline order as the week picker.
    const steps=document.createElement('nav');
    steps.className='desktop-weeks';
    steps.setAttribute('aria-label','周次导航');
    const back=bar.querySelector('.week-return').cloneNode(true);
    steps.append(back);
    bar.querySelectorAll('.week-step').forEach((source,i)=>{
      const link=source.cloneNode(true);
      if (link.hasAttribute('href')) link.title=source.getAttribute('aria-label');
      link.textContent=back.hash==='#/extra'?(i?'下节 ›':'‹ 上节'):(i?'下周 ›':'‹ 上周');
      steps.append(link);
    });
    anchor.after(steps);
  }

  async function renderCourse(app, courseId, termId, weekNum, page) {
    const startHash=page.hash;
    const names={accounting:'会计',economics:'经济学',computing:'计算机',english:'英语',mathematics:'数学',management:'管理学','commercial-law':'商业环境',extracurricular:'课外拓展'};
    const label=esc(names[courseId]||'课程')+(/^\d+$/.test(weekNum)?' · '+(courseId==='extracurricular'?'M':'W')+weekNum:'');
    const options=new URLSearchParams(startHash.split('?')[1]);
    const suffix=options.get('mode')==='homework'?'?mode=homework':options.get('mode')==='prep'?'?mode=prep':options.get('view')==='classic'?'?view=classic':'';
    const preview=weekBar(window.LioraStore.courseOutline(courseId),termId,weekNum,suffix);
    app.innerHTML='<div class="course-opening">'+preview+'<div class="ed-container"><div class="ed-card" role="status">正在打开'+label+
      '… <a href="'+(courseId==='extracurricular'?'#/extra':'#/courses')+'">返回目录</a></div></div></div>';
    bindWeekBar(app);
    const loading=app.firstElementChild;
    var course;
    try {
      course=await window.LioraStore.loadWeek(courseId,termId,weekNum,page.signal);
    } catch (e) {
      if (!page.current() || app.firstElementChild!==loading) return;
      const reason=e.status===401?'登录已过期，重新登录后会回到这一周。':
        e.status===403?'当前账号没有这门课的访问权限。':
        navigator.onLine===false?'设备已离线。请在网络恢复后重试。':
        e.status===404?'没有找到这份课程资料，请重试或从课程中心重新选择。':'未完整收到课程资料，请检查网络后重试。';
      const action=e.status===401?'<a class="ed-btn ed-btn-primary" href="/__login?next='+encodeURIComponent('/'+startHash)+'">重新登录</a>':
        e.status===403?'':'<button type="button" class="ed-btn ed-btn-primary" data-retry-week>重新加载本周</button>';
      app.innerHTML=(e.status===401||e.status===403?'':preview)+'<div class="ed-container"><section class="ed-card" role="alert"><h2>'+label+'</h2><p>'+reason+'</p>'+
        action+' <a class="ed-btn" href="#/courses">返回课程中心</a></section></div>';
      bindWeekBar(app);
      app.querySelector('[data-retry-week]')?.addEventListener('click',window.LioraNav.retry,{once:true});
      return;
    }
    if (!page.current() || app.firstElementChild!==loading) return;
    var terms = course.terms || [];
    var term = termId ? terms.find(function (t) { return t.id === termId; }) : terms[0];
    var weeks = term?.weeks || [];
    var week = weekNum ? weeks.find(function (w) { return Number(w.num) === Number(weekNum); }) : weeks[0];
    if (!week) {
      const dest=course.extra?'#/extra':'#/courses';
      app.innerHTML='<div class="ed-container"><section class="ed-card" role="alert"><h2>该学期或周次暂不可用</h2>'+
        '<p>链接中的内容不在当前课程目录中，请重新选择。</p>'+
        '<a class="ed-btn ed-btn-primary" href="'+dest+'">返回目录</a></section></div>';
      return;
    }

    if (course.placeholder) {
      app.innerHTML='<div class="ed-container"><section class="ed-card"><p>Term 2 · 课程资料待补充</p>'+
        '<h1>'+esc(course.nameCn)+' · '+esc(course.name)+'</h1>'+
        '<p>这门课的官方大纲和讲义尚未收齐。目前没有可学习的周次，也不计入学习进度。</p>'+
        '<div class="ed-prose">'+String(week.graphicHtml||'').replace(/^<div class="callout blue">[\s\S]*?<\/div>/,'')+'</div>'+
        '<a class="ed-btn ed-btn-primary" href="#/courses">返回课程中心</a></section></div>';
      return;
    }
    var route = '#/c/' + course.id + '/' + term.id + '/' + week.num;
    const isSample = route === '#/c/accounting/term1/1';
    function readerBar() {
      if (!page.current()) return;
      app.insertAdjacentHTML('afterbegin',weekBar(course,term.id,week.num));
      bindWeekBar(app);
      desktopWeeks(app);
    }
    if (options.get('mode')==='homework') {
      const body=week.tutorialAnswers?window.LioraAnswers.tutorial(week):'<p>本周暂无独立作业。</p>';
      app.innerHTML=weekBar(course,term.id,week.num,suffix)+
        '<article id="subject-room" class="homework-page" data-course="'+esc(course.id)+'">'+
        '<a href="'+esc(route)+'">← 返回本周课程</a><h1>'+esc(course.nameCn)+' · '+esc(window.LioraOrder.termText(term))+' · W'+week.num+' 作业与中英答案</h1>'+
        '<div id="edTutBody" class="ed-prose r-homework">'+body+'</div></article>';
      bindWeekBar(app);
      const content=app.querySelector('.r-homework');
      content.querySelectorAll('table').forEach(table=>{
        const wrap=document.createElement('div');
        wrap.className='homework-table';
        wrap.tabIndex=0;
        table.before(wrap);
        wrap.append(table);
      });
      window.LioraCourseRoom.typeset(content);
      wireVisuals(app);
      window.scrollTo(0,0);
      return;
    }
    if (isSample && options.get('mode') !== 'prep' && options.get('view') !== 'classic' && window.LioraWeekOne) {
      try {
        await window.LioraWeekOne.open(app,course,term,week,page);
        readerBar();
        return;
      } catch {
        if (!page.current()) return;
        window.LioraStudyApi.toast('跟课页暂时未打开，已切回原版精读');
      }
    }
    const hasRoom = !isSample && window.LioraCourseRoom?.supports(course.id);
    if (hasRoom && options.get('mode') !== 'prep' && options.get('view') !== 'classic') {
      try {
        await window.LioraCourseRoom.open(app,course,term,week,page);
        readerBar();
        return;
      } catch {
        if (!page.current()) return;
        window.LioraCourseRoom.close();
        window.LioraStudyApi.toast('跟课页暂时未打开，已切回原版精读');
      }
    }
    const hasReader = isSample || hasRoom;
    const order=window.LioraOrder;
    const classLink=route+(isSample?'?lesson=class':'?part=read&item=sec-0');
    const switcher=hasReader?'<div class="week-switch"><a href="'+classLink+'">进入本周讲义 →</a></div>':'';
    function enterClass(){ window.LioraNav.go(classLink); }
    function remember() {
      window.LioraStore.setLastVisit(route + (prepMode ? '?mode=prep' : hasReader ? '?view=classic' : ''), (course.nameCn || course.id) + ' · ' + (week.title || 'Week ' + week.num));
    }
    var noteMode = 'full';   // full | mindmap | cloze | outline
    var biMode = 'both';     // both | en | recall
    var prepMode = options.get('mode')==='prep';
    var activePrepInst = null;
    var adhdMode = true;
    var singleFocus = true;
    var pptOrder = true;
    try {
      if (localStorage.getItem('liora-adhd-mode') === '0') adhdMode = false;
      if (localStorage.getItem('liora-single-focus') === '0') singleFocus = false;
      if (localStorage.getItem('liora-ppt-order') === '0') pptOrder = false;
    } catch (e) {}
    var api = window.LioraStudyApi;
    var st = await api.loadStudy();
    if (!page.current()) return;
    var adj = findAdjacentWeeks(course, term.id, week.num);

    function draw() {
      if (!page.current()) return;
      remember();
      if (activePrepInst && typeof activePrepInst.destroy === 'function') {
        activePrepInst.destroy();
        activePrepInst = null;
      }
      var weekDone = window.LioraStore.isWeekDone(course.id, term.id, week.num);
      var weekAnns = (st.annotations || []).filter(function (a) { return a.route === route; });
      var biConcepts = week.bilingualConcepts || [];
      var qaList = week.examQA || [];

      var termPills = course.id!=='economics' && terms.length > 1 ? (
        '<div class="ed-term-pills">' + terms.map(function (t) {
          var firstW = (t.weeks && t.weeks[0]) ? t.weeks[0].num : 1;
          var qSuffix = prepMode ? '?mode=prep' : hasReader ? '?view=classic' : '';
          return '<button class="ed-term-pill' + (t.id === term.id ? ' active' : '') + '" data-goto="#/c/' + esc(course.id) + '/' + esc(t.id) + '/' + firstW + qSuffix + '">' + esc(order.termText(t)) + '</button>';
        }).join('') + '</div>'
      ) : '';

      var weekListHtml = course.id==='economics' ? order.economicsCatalog(course).map(({term:group,rows})=>
        '<section class="econ-unit-group" aria-label="'+esc(order.termText(group))+'"><h4>'+esc(order.termText(group))+'</h4>'+rows.map(row=>{
          const current=group===term&&row.num===Number(week.num)&&row.unit!==0;
          const done=window.LioraStore.isWeekDone(course.id,group.id,row.num);
          const suffix=prepMode?'?mode=prep':hasReader?'?view=classic':'';
          return '<button class="ed-week-btn'+(current?' active':'')+(done?' done':'')+
            '" data-goto="#/c/economics/'+group.id+'/'+row.num+suffix+'"><span class="ed-week-name">'+
            (done?'<b>✓ </b>':'')+'- '+esc(row.label)+'</span></button>';
        }).join('')+'</section>').join('') : weeks.map(function (w) {
        var isCur = Number(w.num) === Number(week.num);
        var isDone = window.LioraStore.isWeekDone(course.id, term.id, w.num);
        var dCnt = Number(w.diagramCount) || 0;
        var qSuffix = prepMode ? '?mode=prep' : hasReader ? '?view=classic' : '';
        return '<button class="ed-week-btn' + (isCur ? ' active' : '') + (isDone ? ' done' : '') + '" data-goto="#/c/' + esc(course.id) + '/' + esc(term.id) + '/' + w.num + qSuffix + '">' +
          '<span class="ed-week-num">' + (course.extra?'M':'W') + w.num + '</span>' +
          '<span class="ed-week-name">' + (isDone ? '<b>✓ </b>':'') + esc(order.title(w)) +
          (w.outline?.label && w.outline.label!=='大纲第 '+w.num+' 周'?'<small>'+esc(w.outline.label)+'</small>':'')+'</span>' +
          (dCnt > 0 ? '<span class="ed-week-fig-tag">图' + dCnt + '</span>' : '') +
        '</button>';
      }).join('');

      const mobileWeek=weekBar(course,term.id,week.num,prepMode?'?mode=prep':'?view=classic');
      function connectWeeks(){
        bindWeekBar(app);
        desktopWeeks(app);
        const current=app.querySelector('.ed-week-btn.active'),box=current?.closest('.ed-sidebar');
        if(current&&box){
          current.setAttribute('aria-current','page');
          const top=current.getBoundingClientRect().top-box.getBoundingClientRect().top;
          if(top+current.offsetHeight>box.clientHeight)box.scrollTop=top-box.clientHeight*.45;
        }
      }

      /* 🎒 课前预习工作室模式（独立聚焦流：5分钟扫盲 → 原文预读 → 锁答案提前做一遍 → 课堂听讲雷达卡） */
      if (prepMode && window.LioraPreClassStudio) {
        app.innerHTML = '<div class="ed-container ed-course-shell">' + mobileWeek + switcher +
          '<div class="ed-study-layout">' +
            '<aside class="ed-sidebar">' +
              '<div class="ed-sidebar-title">' + esc(course.nameCn || course.name) + '</div>' +
              termPills +
              '<div class="ed-week-list">' + weekListHtml + '</div>' +
            '</aside>' +
            '<section class="ed-main-col ed-prep-active">' +
              '<div class="ed-crumb"><a href="#/courses">课程中心</a> <span>›</span> <span>' + esc(course.nameCn) + '</span> <span>›</span> <span>' + esc(term.name || term.id) + '</span> <span>›</span> <span>🎒 课前预习</span></div>' +
              '<div class="ed-page-head">' +
                '<h1>' + esc(order.weekLabel(term,week)+' · '+order.title(week)) + '</h1>' +
                '<div class="ed-tools-slot"></div>' +
              '</div>' +
              '<div id="edPrepStudioMount"></div>' +
              '<div class="ed-stage-end"><button id="edTogglePrepBtn" class="ed-btn ed-btn-primary">进入本周讲义 →</button>' +
                '<button id="edToggleDoneTop" class="ed-btn ed-btn-sm">' + (weekDone ? '✓ 已学完本周' : '标记整周学完') + '</button></div>' +
            '</section>' +
          '</div>' +
        '</div>';

        connectWeeks();
        app.querySelectorAll('[data-goto]').forEach(function (b) {
          b.addEventListener('click', function () {
            window.LioraNav.go(b.getAttribute('data-goto'));
          });
        });
        // The end action opens the current week, without changing its completion state.
        var exitTop = document.getElementById('edTogglePrepBtn');
        if (exitTop) exitTop.addEventListener('click', enterClass);
        var doneTop = document.getElementById('edToggleDoneTop');
        if (doneTop) doneTop.addEventListener('click', function () {
          var next = !window.LioraStore.isWeekDone(course.id, term.id, week.num);
          window.LioraStore.setWeekDone(course.id, term.id, week.num, next);
          api.toast(next ? '✓ 已标记本周学完' : '已取消完成标记');
          draw();
        });
        activePrepInst = window.LioraPreClassStudio.render(document.getElementById('edPrepStudioMount'), {
          page: page,
          course: course,
          term: term,
          week: week,
          api: api,
          studyState: st
        });
        if (window.LioraLayout && typeof window.LioraLayout.enhance === 'function') {
          window.LioraLayout.enhance(app);
        }
        return;
      }

      var rawHtml = window.LioraAnswers.lecture(week,cleanNoteHtml(week.graphicHtml || week.notesHtml));
      if (biMode==='recall' && rawHtml.includes('lesson-concept')) {
        const panel=document.createElement('template');
        panel.innerHTML=rawHtml;
        panel.content.querySelectorAll('.concept-line [lang=en]').forEach(row=>row.classList.add('bi-en'));
        rawHtml=panel.innerHTML;
      }

      var tasks = week.tasks || [];
      var tasksHtml = tasks.length ? tasks.map(function (t, i) {
        var tKey = course.id + ':' + term.id + ':' + week.num + ':t' + i;
        var tDone = window.LioraStore.isTaskDone(tKey);
        var txt = typeof t === 'string' ? t : (t.text || t.title || '');
        return '<label style="display:flex;align-items:flex-start;gap:10px;padding:9px 10px;border-bottom:1px solid var(--line-2);cursor:pointer">' +
          '<input type="checkbox" data-task-key="' + esc(tKey) + '"' + (tDone ? ' checked' : '') + ' style="width:17px;height:17px;margin-top:2px;accent-color:var(--navy-800)">' +
          '<span style="flex:1;' + (tDone ? 'text-decoration:line-through;opacity:.6' : '') + '">' + esc(txt) + '</span>' +
        '</label>';
      }).join('') : '<p style="color:var(--muted);font-size:13.5px;margin:0">本周暂无额外打卡任务，直接精读双语概念、图解与必考大题即可。</p>';

      var tutHtml = week.tutorialAnswers
        ? window.LioraAnswers.tutorial(week)
        : '<p style="color:var(--muted);margin:0">本周暂无独立课后答案，可先刷上方「本单元必考大题」或前往「多科闭卷刷题」。</p>';

      var onlinePdfs = [...(week.onlineSources || []),...(week.linkedSources || [])];
      var courseSources = week.courseSources || [];
      var gloss = week.glossary || [];
      var offlineFiles = week.files || [];

      var biCls = (biMode === 'en' ? ' ed-bi-en-only' : (biMode === 'recall' ? ' ed-bi-recall' : '')) + (adhdMode ? ' ed-adhd' : '');

      app.innerHTML = '<div class="ed-container ed-course-shell">' + mobileWeek + switcher +
        '<div class="ed-study-layout">' +
          '<aside class="ed-sidebar">' +
            '<div class="ed-sidebar-title">' + esc(course.nameCn || course.name) + '</div>' +
            termPills +
            '<div class="ed-week-list">' + weekListHtml + '</div>' +
          '</aside>' +
          '<section class="ed-main-col' + biCls + '">' +
            '<div class="ed-crumb"><a href="#/courses">课程中心</a> <span>›</span> <span>' + esc(course.nameCn) + '</span> <span>›</span> <span>' + esc(term.name || term.id) + '</span></div>' +
            '<div class="ed-page-head">' +
              '<h1>' + esc(week.title || ('Week ' + week.num)) + '</h1>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                '<button id="edTogglePrepBtn" class="ed-btn ed-btn-sm ed-btn-gold" title="遮住答案，提前把明天的文章读完、原题做一遍并生成听课雷达卡">🎒 课前预习模式</button>' +
                '<button id="edToggleDoneTop" class="ed-btn ed-btn-sm ' + (weekDone ? 'ed-btn-primary' : '') + '">' + (weekDone ? '✓ 已学完本周' : '○ 标记本周学完') + '</button>' +
                '<button id="edAddNoteBtn" class="ed-btn ed-btn-sm">🖍️ 记批注</button>' +
              '</div>' +
            '</div>' +

            /* 吸顶「一条龙」顺滑导航条（打卡置顶，课后解析保留在原位置，中英视频一点直接进入视频页） */
            '<div class="ed-step-bar">' +
              '<button type="button" class="ed-step-pill" id="edStepPrepBtn" style="background:#fdf5e2;border-color:#d8b35e;color:#7a5308;font-weight:700">🎒 课前预习</button>' +
              '<button type="button" class="ed-step-pill active" data-sec="sec-checklist">✅ 本周打卡</button>' +
              '<button type="button" class="ed-step-pill" data-sec="sec-figs">📊 本周图解 <span id="edFigCountBadge">' + (Number(week.diagramCount) || 0) + '</span></button>' +
              '<button type="button" class="ed-step-pill" data-sec="sec-notes">📖 概念与笔记</button>' +
              (qaList.length ? '<button type="button" class="ed-step-pill" data-sec="sec-exam-qa">🎯 必考大题 ' + qaList.length + '</button>' : '') +
              '<button type="button" class="ed-step-pill" data-sec="sec-tutorial">📝 课后解析</button>' +
              '<button type="button" class="ed-step-pill" data-sec="sec-resources">📄 课件与术语</button>' +
              '<a class="ed-step-pill" href="bilingual-video.html?course=' + esc(course.id) + ((course.id === 'computing' || course.id === 'english') ? '#lh-extra-videos' : '') + '" style="text-decoration:none">🎬 中英视频 ↗</a>' +
            '</div>' +

            /* 第 1 站（置顶）：仅放本周学习任务打卡清单，清爽直接打勾 */
            '<div id="sec-checklist" class="ed-card" style="margin:6px 0 14px;border-left:4px solid var(--gold)">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
                '<h3 style="margin:0;font-family:var(--serif);font-size:15.5px;color:var(--navy-900)">✅ 本周学习任务打卡清单</h3>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
                  '<a class="ed-btn ed-btn-sm ed-btn-gold" href="#/mistakes">➕ 错题本</a>' +
                  '<a class="ed-btn ed-btn-sm" href="#/exam-packs">🎯 闭卷刷题</a>' +
                '</div>' +
              '</div>' +
              tasksHtml +
            '</div>' +

            /* 本周图解速览 */
            '<div id="sec-figs"></div>' +

            /* 第 2 站：按 PPT / 讲义顺序呈现精讲、图解与核心概念（支持一键定位与切回必考优先） */
            '<div id="sec-notes" class="ed-stage-head" style="margin-top:6px">' +
              '<h2>📖 ' + (pptOrder ? '讲义同步精讲（按 PPT 顺序）与知识点速查' : '核心概念（必考优先）与图解笔记') + '</h2>' +
              '<span class="sub">' + (pptOrder ? '按讲义/PPT 推进顺序排列，上方地图一点直达任意知识点' : '必考概念置顶，适合考前冲刺速刷') + '</span>' +
            '</div>' +
            '<div class="ed-guide-bar">' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' +
                '<b style="font-size:12.5px">语言模式：</b>' +
                '<button class="ed-btn ed-btn-sm' + (biMode === 'both' ? ' ed-btn-primary' : '') + '" data-bm="both">🌐 中英对照</button>' +
                '<button class="ed-btn ed-btn-sm' + (biMode === 'en' ? ' ed-btn-primary' : '') + '" data-bm="en">🇬🇧 纯英文</button>' +
                '<button class="ed-btn ed-btn-sm' + (biMode === 'recall' ? ' ed-btn-primary' : '') + '" data-bm="recall">🧠 看中文背英文</button>' +
              '</div>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
                '<button class="ed-btn ed-btn-sm' + (pptOrder ? ' ed-btn-primary' : '') + '" id="edTogglePptOrder" title="切换「按 PPT/讲义章节顺序」或「必考概念置顶」">' + (pptOrder ? '📽️ 按 PPT 顺序' : '🔥 必考优先') + '</button>' +
                '<button class="ed-btn ed-btn-sm' + (adhdMode ? ' ed-btn-gold' : '') + '" id="edToggleAdhd" title="大行距 + 默认全部折叠，一次只看一张卡片，减轻密集文字压迫感">' + (adhdMode ? '🧘 舒缓逐卡：开' : '🧘 舒缓逐卡：关') + '</button>' +
                '<button class="ed-btn ed-btn-sm' + (noteMode === 'full' ? ' ed-btn-primary' : '') + '" data-nm="full">精读全文</button>' +
                '<button class="ed-btn ed-btn-sm' + (noteMode === 'mindmap' ? ' ed-btn-primary' : '') + '" data-nm="mindmap">🧠 思维导图</button>' +
                '<button class="ed-btn ed-btn-sm' + (noteMode === 'cloze' ? ' ed-btn-primary' : '') + '" data-nm="cloze">填空自测</button>' +
                '<button class="ed-btn ed-btn-sm' + (noteMode === 'outline' ? ' ed-btn-primary' : '') + '" data-nm="outline">知识点目录</button>' +
                '<button class="ed-btn ed-btn-sm" onclick="window.print()">🖨️ 打印</button>' +
              '</div>' +
            '</div>' +

            '<div class="ed-inpage-search">' +
              '<span style="font-size:14px">🔍</span>' +
              '<input id="edInPageSearch" type="search" placeholder="搜任意知识点 / PPT 关键词（如 6.2 / diminishing / 成本 / MC… 实时过滤下方定位地图）" autocomplete="off">' +
              '<span id="edFindCount" style="font-size:12px;color:var(--muted);white-space:nowrap"></span>' +
              '<button type="button" class="ed-btn ed-btn-sm" id="edFindPrev" style="display:none">↑ 上一处</button>' +
              '<button type="button" class="ed-btn ed-btn-sm" id="edFindNext" style="display:none">↓ 下一处</button>' +
              '<button type="button" class="ed-btn ed-btn-sm" id="edFindClear" style="display:none">清除</button>' +
            '</div>' +

            '<div id="edPptMapSlot"></div>' +

            '<div id="edModeSlot"></div>' +

            (function () {
              var conceptsBlock = renderBilingualConcepts(biConcepts, noteMode === 'cloze', biMode === 'recall', gloss, {
                adhdMode: adhdMode,
                singleFocus: singleFocus,
                pptOrder: pptOrder,
                week: week,
                courseId: course.id,
                termId: term.id,
                weekNum: week.num
              });
              var notesBlock = renderStructuredBilingualNotes(week.notesHtml, noteMode === 'cloze', biMode === 'recall', gloss, adhdMode);
              var annsBlock = weekAnns.length ? (
                '<div style="margin-bottom:14px;padding:10px 14px;border-radius:10px;background:var(--navy-050);border:1px solid var(--line);font-size:13px">' +
                  '<b>🖍️ 我在本周记过的批注（' + weekAnns.length + ' 条）：</b>' +
                  weekAnns.slice(0, 3).map(function (a) {
                    return '<div style="margin-top:4px">• ' + (a.quote ? '<em>「' + esc(a.quote.slice(0, 60)) + '」</em> ' : '') + esc(a.note || '') + '</div>';
                  }).join('') +
                '</div>'
              ) : '';
              var graphicBlock = '<div id="edNoteBody" class="ed-prose' + (noteMode === 'cloze' ? ' cloze-on' : '') + '">' + formatGraphicIntoAccordions(rawHtml, week.title, adhdMode) + '</div>';
              return pptOrder
                ? (notesBlock + annsBlock + graphicBlock + conceptsBlock)
                : (conceptsBlock + notesBlock + annsBlock + graphicBlock);
            })() +

            /* 必考大题与中英对照标准答案 */
            renderExamQA(qaList) +

            /* 课后作业参考解析（保留在原位置：必考大题下方） */
            '<div id="sec-tutorial" class="ed-stage-head">' +
              '<h2>📝 课后作业参考解析与图解核对</h2>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
                '<a class="ed-btn ed-btn-sm ed-btn-gold" href="#/mistakes">➕ 记入错题本</a>' +
                '<a class="ed-btn ed-btn-sm" style="background:rgba(255,255,255,.16);color:#fff;border-color:rgba(255,255,255,.3)" href="#/exam-packs">🎯 去做本课闭卷刷题</a>' +
              '</div>' +
            '</div>' +
            '<div class="ed-card" style="margin-bottom:14px"><div class="ed-prose" id="edTutBody">' + tutHtml + '</div></div>' +

            (course.moodleUrl ?
              '<details class="ed-card"><summary>课程大纲、考核与通用资料</summary><ul>' +
              courseSources.map(f=>'<li><a href="'+esc(f.path)+'" target="_blank" rel="noopener noreferrer">'+esc(f.name)+'</a></li>').join('') +
              '</ul><p>原件使用 Google Drive 的现有权限。可在 <a target="_blank" rel="noopener noreferrer" href="'+
              esc(course.moodleUrl)+'">Moodle 课程</a> 查看完整资料与视频。</p></details>' : '') +
            /* 第 3 站：站内原件 PDF 与核心中英术语 */
            '<div id="sec-resources" class="ed-stage-head">' +
              '<h2>📄 课件原件与核心中英术语</h2>' +
              '<span class="sub">随学随查原件、背考场术语</span>' +
            '</div>' +
            '<div class="ed-card" style="margin-bottom:14px">' +
              '<h3 style="margin:0 0 10px;font-family:var(--serif);font-size:15.5px;color:var(--navy-900)">📄 本周课件原件</h3>' +
              (onlinePdfs.length
                ? '<div style="display:flex;flex-wrap:wrap;gap:8px">' + onlinePdfs.map(function (f) {
                    return '<a class="ed-btn ed-btn-sm ed-btn-primary" target="_blank" rel="noopener" href="' + esc(f.path) + '">📎 ' + esc(f.name) + ' ↗</a>';
                  }).join('') + '</div>'
                : '<p style="font-size:13.5px;color:var(--muted);margin:0">本周没有单独列出的课件，请查看课程通用资料。</p>') +
            '</div>' +
            '<div class="ed-card" style="margin-bottom:14px">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">' +
                '<h3 style="margin:0;font-family:var(--serif);font-size:15.5px;color:var(--navy-900)">🃏 本周核心中英术语（' + gloss.length + ' 条）</h3>' +
                '<a class="ed-btn ed-btn-sm ed-btn-gold" href="#/flashcards?course=' + esc(course.id) + '&term=' + esc(term.id) + '&week=' + esc(week.num) + '">去闪卡模式速背本单元 →</a>' +
              '</div>' +
              (gloss.length
                ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px">' + gloss.map(function (g) {
                    return '<div style="padding:10px 12px;border-radius:9px;background:var(--surface-2);border:1px solid var(--line-2)">' +
                      '<div style="font-weight:700;color:var(--navy-900);font-size:13.5px">' + esc(g.term) + '</div>' +
                      '<div style="color:var(--gold-deep);font-size:13px;font-weight:600;margin:2px 0">' + esc(g.zh) + '</div>' +
                      '<div style="font-size:12.5px;color:var(--ink-2)">' + esc(g.def) + '</div>' +
                    '</div>';
                  }).join('') + '</div>'
                : '<p style="font-size:13.5px;color:var(--muted);margin:0">全科 112 条中英核心术语均可直接在「术语闪卡」按学科集中复习。</p>') +
            '</div>' +
            (offlineFiles.length ? (
              '<details class="ed-card" style="margin-bottom:14px"><summary style="cursor:pointer;font-size:13.5px;font-weight:600;color:var(--muted)">本机课程文件夹原始课件清单（' + offlineFiles.length + ' 份 · 仅原电脑离线保存）</summary>' +
              '<ul style="margin:10px 0 0;padding-left:20px;font-size:13px;color:var(--muted)">' + offlineFiles.map(function (f) {
                return '<li>' + esc(f.name || f.title || f.path || '') + '</li>';
              }).join('') + '</ul></details>'
            ) : '') +

            '<div class="ed-card" style="margin-bottom:14px">' +
              '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
                '<a class="ed-btn ed-btn-gold" href="#/handbooks/' + esc(course.id) + '">📚 打开本课通关手册（公式/避坑）</a>' +
                (course.id === 'accounting' ? '<a class="ed-btn" href="exam-prep.html">🎯 会计 U1–U6 官方引文闭卷库</a>' : '') +
                (course.id === 'english' ? '<a class="ed-btn" href="english/index.html">🇬🇧 打开英语精读与生词工作台</a>' : '') +
              '</div>' +
            '</div>' +

            /* 底部「一条龙收尾栏」 */
            '<div class="ed-next-bar">' +
              '<div>' +
                (adj.prev
                  ? '<a class="ed-btn ed-btn-sm" href="#/c/' + esc(course.id) + '/' + esc(adj.prev.termId) + '/' + adj.prev.num + '?view=classic">← 上一周：' + esc(adj.prev.title) + '</a>'
                  : '<a class="ed-btn ed-btn-sm" href="#/courses">← 返回课程中心</a>') +
              '</div>' +
              '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' +
                '<button id="edToggleDoneBot" class="ed-btn ' + (weekDone ? 'ed-btn-primary' : 'ed-btn-gold') + '">' + (weekDone ? '✓ 本周已学完' : '✓ 标记本周已学完') + '</button>' +
                (adj.next
                  ? '<a class="ed-btn ed-btn-primary" href="#/c/' + esc(course.id) + '/' + esc(adj.next.termId) + '/' + adj.next.num + '?view=classic">继续下一周：' + esc(adj.next.title) + ' →</a>'
                  : '<a class="ed-btn ed-btn-primary" href="#/exam-packs">🎓 本课全部学完 · 去模拟刷题 →</a>') +
              '</div>' +
            '</div>' +
          '</section>' +
        '</div>' +
      '</div>';

      connectWeeks();
      /* 事件绑定 */
      ['edTogglePrepBtn', 'edStepPrepBtn'].forEach(function (bid) {
        var el = document.getElementById(bid);
        if (el) el.addEventListener('click', function () {
          window.LioraNav.go(route+'?mode=prep');
        });
      });
      app.querySelectorAll('[data-goto]').forEach(function (b) {
        b.addEventListener('click', function () { window.LioraNav.go(b.getAttribute('data-goto')); });
      });
      app.querySelectorAll('[data-nm]').forEach(function (b) {
        b.addEventListener('click', function () { noteMode = b.getAttribute('data-nm'); draw(); });
      });
      app.querySelectorAll('[data-bm]').forEach(function (b) {
        b.addEventListener('click', function () { biMode = b.getAttribute('data-bm'); draw(); });
      });
      app.querySelectorAll('[data-sec]').forEach(function (b) {
        b.addEventListener('click', function () {
          app.querySelectorAll('[data-sec]').forEach(function (x) { x.classList.remove('active'); });
          b.classList.add('active');
          var target = document.getElementById(b.getAttribute('data-sec'));
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });

      /* 背诵模式：点击被遮住的英文原句逐句翻开核对 */
      if (biMode === 'recall') {
        app.querySelectorAll('.bi-en, .bi-add').forEach(function (el) {
          el.title = '点击翻开/隐藏英文原句';
          el.addEventListener('click', function () { el.classList.toggle('revealed'); });
        });
      }

      /* 必考大题一键收入遗忘曲线错题本 */
      app.querySelectorAll('[data-qa-save]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var q = qaList[Number(btn.getAttribute('data-qa-save'))];
          if (!q) return;
          var ansText = (q.points || []).map(function (p, i) { return '(' + (i + 1) + ') ' + p.en + '\n' + p.zh; }).join('\n');
          btn.disabled = true;
          btn.textContent = '保存中…';
          try {
            await api.saveMistake({
              course: course.id,
              topic: week.title || ('Week ' + week.num),
              question: q.qEn + '\n' + q.qZh,
              answer: ansText,
              myError: '本单元必考大题自测未完全答出，待按遗忘曲线重背',
              tags: (q.keywords || []).slice(0, 4)
            });
            btn.textContent = '✓ 已收入错题本';
            api.toast('已加入错题本（1/3/7/14天自动提醒复习）');
          } catch (e) {
            btn.disabled = false;
            btn.textContent = '➕ 没答全，收入遗忘曲线错题本';
            api.toast('保存失败，请重试');
          }
        });
      });

      function onToggleDone() {
        var nowDone = window.LioraStore.toggleWeekDone(course.id, term.id, week.num);
        api.toast(nowDone ? '已标记学完本周！' : '已取消完成标记');
        draw();
      }
      var doneTop = document.getElementById('edToggleDoneTop');
      var doneBot = document.getElementById('edToggleDoneBot');
      if (doneTop) doneTop.addEventListener('click', onToggleDone);
      if (doneBot) doneBot.addEventListener('click', onToggleDone);

      var noteBtn = document.getElementById('edAddNoteBtn');
      if (noteBtn) noteBtn.addEventListener('click', async function () {
        var txt = window.prompt('写一句本周（' + (week.title || 'Week ' + week.num) + '）的学习批注或避坑提醒：');
        if (!txt || !txt.trim()) return;
        try {
          await api.saveAnnotation({ route: route, course: course.id, title: week.title || ('Week ' + week.num), kind: 'note', note: txt.trim() });
        } catch (e) { api.toast(e.message); return; }
        st = await api.loadStudy(true);
        if (!page.current()) return;
        api.toast('批注已保存到云端');
        draw();
      });

      app.querySelectorAll('[data-task-key]').forEach(function (chk) {
        chk.addEventListener('change', function () {
          window.LioraStore.setTaskDone(chk.getAttribute('data-task-key'),chk.checked);
          draw();
        });
      });

      var noteBody = document.getElementById('edNoteBody');
      var biNotesEl = document.getElementById('edBiNotes');
      var biConceptsEl = document.getElementById('edBiConcepts');
      var modeSlot = document.getElementById('edModeSlot');
      if (noteBody) applyKatex(noteBody);
      if (course.id === 'mathematics') {
        if (biNotesEl) applyKatex(biNotesEl);
        if (biConceptsEl) applyKatex(biConceptsEl);
      }

      /* 跳转辅助（自动展开目标折叠卡并滚到标题顶部） */
      function jumpToId(targetId) {
        var t = document.getElementById(targetId);
        if (!t) return;
        if (t.tagName === 'DETAILS') t.open = true;
        var det = t.parentElement ? t.parentElement.closest('details') : null;
        while (det) { det.open = true; det = det.parentElement ? det.parentElement.closest('details') : null; }
        t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        t.classList.remove('ed-fig-pulse');
        void t.offsetWidth;
        t.classList.add('ed-fig-pulse');
      }

      /* 始终可见的「本课 PPT / 知识点一键定位地图」（按页面实际 PPT 顺序聚合所有讲义、Lecture 图解与概念） */
      var pptMapEntries = [];
      (function buildPptMap() {
        var slot = document.getElementById('edPptMapSlot');
        if (!slot) return;
        function addFrom(selector, kind, tagText) {
          app.querySelectorAll(selector).forEach(function (el) {
            var id = el.id;
            if (!id) return;
            var sum = el.querySelector(':scope > summary');
            var label = sum ? sum.textContent.replace(/\s+/g, ' ').trim() : (el.textContent || '').trim().slice(0, 40);
            label = label
              .replace(/^▸\s*/, '')
              .replace(/(\d+\s*条\s*·\s*点开阅读|○\s*看懂了|✓\s*已搞懂|🔥\s*必考必会|📊\s*含矢量图解|\d+\s*步破题|✓\s*[^·]+$)/g, '')
              .replace(/^§\d+\s*/, '')
              .replace(/\s+/g, ' ')
              .trim();
            if (!label) return;
            var isMust = el.classList.contains('bi-concept-mustknow');
            var badge = isMust ? '🔥 必考' : (kind === 'graphic' && /Lecture/i.test(label) ? '📽️ Lecture' : tagText);
            pptMapEntries.push({
              id: id,
              kind: isMust ? 'must' : kind,
              badge: badge,
              label: label.length > 42 ? (label.slice(0, 42) + '…') : label,
              haystack: (label + ' ' + (el.textContent || '')).replace(/\s+/g, ' ').toLowerCase()
            });
          });
        }
        if (pptOrder) {
          addFrom('#edBiNotes details.ed-bi-notes-sec', 'notes', '📽️ 讲义');
          addFrom('#edNoteBody details.ed-topic-acc', 'graphic', '📊 课堂');
          addFrom('#edBiConcepts details.bi-concept-acc', 'concept', '📌 概念');
        } else {
          addFrom('#edBiConcepts details.bi-concept-acc', 'concept', '📌 概念');
          addFrom('#edBiNotes details.ed-bi-notes-sec', 'notes', '📽️ 讲义');
          addFrom('#edNoteBody details.ed-topic-acc', 'graphic', '📊 课堂');
        }
        if (!pptMapEntries.length) return;
        slot.innerHTML =
          '<details class="ed-ppt-map" open>' +
            '<summary>' +
              '<span>🧭 <b>本课 PPT / 知识点一键定位地图</b>（共 ' + pptMapEntries.length + ' 项 · 按' + (pptOrder ? '讲义/PPT 顺序' : '必考优先') + ' · 点击任意一项自动展开直达）</span>' +
              '<span id="edPptMapStatus" class="ed-ppt-map-status"></span>' +
            '</summary>' +
            '<div class="ed-ppt-map-chips" id="edPptMapChips">' +
              pptMapEntries.map(function (m, idx) {
                return '<button type="button" class="ed-ppt-chip ed-ppt-kind-' + esc(m.kind) + '" data-map-idx="' + idx + '" data-jump="' + esc(m.id) + '">' +
                  '<span class="ed-ppt-tag">' + esc(m.badge) + '</span>' +
                  '<span>' + esc(m.label) + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</details>';
        slot.querySelectorAll('[data-jump]').forEach(function (btn) {
          btn.addEventListener('click', function () { jumpToId(btn.getAttribute('data-jump')); });
        });
      })();

      if (noteMode === 'mindmap' && modeSlot) {
        var mmHeads = noteBody ? extractHeadings(noteBody) : [];
        var branches = [];
        if (biConcepts.length) {
          branches.push({
            title: '📌 核心概念（中英对照 · ' + biConcepts.length + ' 条）',
            jump: 'edBiConcepts',
            kids: biConcepts.map(function (c, i) {
              return { label: '<b>' + esc(c.term) + '</b> — ' + esc((c.zh || '').slice(0, 64)), jump: 'bi-item-' + i };
            })
          });
        }
        mmHeads.forEach(function (h) {
          var hEl = document.getElementById(h.id);
          var pts = [];
          if (hEl) {
            var cur = hEl.nextElementSibling;
            while (cur && !/^H[234]$/.test(cur.tagName) && pts.length < 6) {
              if (cur.tagName === 'UL' || cur.tagName === 'OL') {
                cur.querySelectorAll('li').forEach(function (li) {
                  if (pts.length < 6) {
                    var tx = li.textContent.replace(/\s+/g, ' ').trim();
                    if (tx.length > 4) pts.push({ label: esc(tx.slice(0, 78) + (tx.length > 78 ? '…' : '')), jump: h.id });
                  }
                });
              } else if (cur.tagName === 'P') {
                var ptx = cur.textContent.replace(/\s+/g, ' ').trim();
                if (ptx.length > 8) pts.push({ label: esc(ptx.slice(0, 78) + (ptx.length > 78 ? '…' : '')), jump: h.id });
              }
              cur = cur.nextElementSibling;
            }
          }
          branches.push({ title: '📖 ' + h.text, jump: h.id, kids: pts });
        });
        if (qaList.length) {
          branches.push({
            title: '🎯 本单元必考大题（' + qaList.length + ' 题）',
            jump: 'sec-exam-qa',
            kids: qaList.map(function (q, i) {
              return { label: '<b>Q' + (i + 1) + '.</b> ' + esc((q.qZh || q.qEn || '').slice(0, 66)), jump: 'qa-item-' + i };
            })
          });
        }

        modeSlot.innerHTML =
          '<div class="mm-wrap">' +
            '<div class="mm-bar">' +
              '<b style="font-size:14px;color:var(--navy-900)">🧠 本周知识思维导图（点击任意节点直达原文，点 −/+ 折叠分支）</b>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
                '<button type="button" class="ed-btn ed-btn-sm" id="mmExpandAll">展开全部</button>' +
                '<button type="button" class="ed-btn ed-btn-sm" id="mmCollapseAll">折叠全部</button>' +
                '<button type="button" class="ed-btn ed-btn-sm ed-btn-primary" id="mmClose">返回精读</button>' +
              '</div>' +
            '</div>' +
            '<div class="mm-root">' + esc(course.nameCn + ' · ' + (week.title || ('Week ' + week.num))) + '</div>' +
            '<div class="mm-branches">' +
              branches.map(function (b, bi) {
                return '<div class="mm-branch">' +
                  '<div class="mm-node">' +
                    (b.kids.length ? '<button type="button" class="mm-tog" data-mm-tog="' + bi + '" title="展开/折叠">−</button>' : '') +
                    '<button type="button" class="mm-jump" data-jump="' + esc(b.jump) + '">' + esc(b.title) + '</button>' +
                  '</div>' +
                  (b.kids.length ? (
                    '<div class="mm-kids" id="mm-kids-' + bi + '">' +
                      b.kids.map(function (k) {
                        return '<div class="mm-leaf" data-jump="' + esc(k.jump) + '">' + k.label + '</div>';
                      }).join('') +
                    '</div>'
                  ) : '') +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';

        modeSlot.querySelectorAll('[data-mm-tog]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var kids = document.getElementById('mm-kids-' + btn.getAttribute('data-mm-tog'));
            if (!kids) return;
            var collapsed = kids.classList.toggle('collapsed');
            btn.textContent = collapsed ? '+' : '−';
          });
        });
        var exAll = document.getElementById('mmExpandAll');
        var coAll = document.getElementById('mmCollapseAll');
        var mmClose = document.getElementById('mmClose');
        if (exAll) exAll.addEventListener('click', function () {
          modeSlot.querySelectorAll('.mm-kids').forEach(function (k) { k.classList.remove('collapsed'); });
          modeSlot.querySelectorAll('[data-mm-tog]').forEach(function (b) { b.textContent = '−'; });
        });
        if (coAll) coAll.addEventListener('click', function () {
          modeSlot.querySelectorAll('.mm-kids').forEach(function (k) { k.classList.add('collapsed'); });
          modeSlot.querySelectorAll('[data-mm-tog]').forEach(function (b) { b.textContent = '+'; });
        });
        if (mmClose) mmClose.addEventListener('click', function () { noteMode = 'full'; draw(); });
        modeSlot.querySelectorAll('[data-jump]').forEach(function (el) {
          el.addEventListener('click', function () { jumpToId(el.getAttribute('data-jump')); });
        });
      } else if (noteMode === 'cloze') {
        var allBlanks = Array.prototype.slice.call(
          app.querySelectorAll('#edBiConcepts .ed-cloze-blank, #edBiNotes .ed-cloze-blank, #edNoteBody strong, #edNoteBody .c-red')
        );
        allBlanks.forEach(function (el) {
          el.title = '点击翻开/隐藏考点词';
          el.addEventListener('click', function () { el.classList.toggle('revealed'); });
        });
        if (modeSlot) {
          modeSlot.innerHTML =
            '<div class="ed-mode-banner">' +
              '<span>🧠 <b>填空自测模式</b>：已精准遮盖本节 <b>' + allBlanks.length + '</b> 处专业术语与核心定义（英文遮英文术语、中文遮中文核心概念），点击任意浅蓝遮罩核对。</span>' +
              '<div style="display:flex;gap:6px">' +
                '<button type="button" class="ed-btn ed-btn-sm ed-btn-gold" id="edClozeRevealAll">👁️ 全部翻开</button>' +
                '<button type="button" class="ed-btn ed-btn-sm" id="edClozeHideAll">🙈 重新遮盖</button>' +
              '</div>' +
            '</div>';
          var rBtn = document.getElementById('edClozeRevealAll');
          var hBtn = document.getElementById('edClozeHideAll');
          if (rBtn) rBtn.addEventListener('click', function () { allBlanks.forEach(function (el) { el.classList.add('revealed'); }); });
          if (hBtn) hBtn.addEventListener('click', function () { allBlanks.forEach(function (el) { el.classList.remove('revealed'); }); });
        }
      } else if (noteMode === 'outline' && modeSlot) {
        var heads = noteBody ? extractHeadings(noteBody) : [];
        var tocGroups = [];
        if (biConcepts.length) {
          tocGroups.push(
            '<div style="margin-top:8px"><div style="font-size:12px;font-weight:700;color:var(--gold-deep);margin-bottom:5px">📌 核心概念（' + biConcepts.length + ' 条）</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px">' +
            biConcepts.map(function (c, idx) {
              return '<button type="button" data-jump="bi-item-' + idx + '" style="text-align:left;cursor:pointer;font-size:13px;padding:6px 10px;border-radius:7px;background:var(--surface-2);border:1px solid var(--line-2);color:var(--navy-900)">' + (idx + 1) + '. ' + esc(c.term) + '</button>';
            }).join('') + '</div></div>'
          );
        }
        if (heads.length) {
          tocGroups.push(
            '<div style="margin-top:10px"><div style="font-size:12px;font-weight:700;color:var(--navy-700);margin-bottom:5px">📖 笔记正文小节（' + heads.length + ' 节）</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px">' +
            heads.map(function (h, idx) {
              return '<button type="button" data-jump="' + h.id + '" style="text-align:left;cursor:pointer;font-size:13px;padding:6px 10px;border-radius:7px;background:var(--surface-2);border:1px solid var(--line-2);color:var(--navy-900)">' + (idx + 1) + '. ' + esc(h.text) + '</button>';
            }).join('') + '</div></div>'
          );
        }
        if (qaList.length) {
          tocGroups.push(
            '<div style="margin-top:10px"><div style="font-size:12px;font-weight:700;color:#8a4f16;margin-bottom:5px">🎯 本单元必考大题（' + qaList.length + ' 题）</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px">' +
            qaList.map(function (q, idx) {
              return '<button type="button" data-jump="qa-item-' + idx + '" style="text-align:left;cursor:pointer;font-size:13px;padding:6px 10px;border-radius:7px;background:#fdf8ec;border:1px solid var(--gold-border);color:var(--navy-900)">Q' + (idx + 1) + '. ' + esc((q.qZh || q.qEn || '').slice(0, 34)) + '</button>';
            }).join('') + '</div></div>'
          );
        }
        var totalItems = biConcepts.length + heads.length + qaList.length;
        modeSlot.innerHTML = '<div class="ed-card" style="margin-bottom:16px;border-left:4px solid var(--navy-800)">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<b style="font-size:14.5px;color:var(--navy-900)">📑 本节知识点速览目录（共 ' + totalItems + ' 项 · 点击任意一条直达）</b>' +
            '<button type="button" class="ed-btn ed-btn-sm" id="edCloseToc">返回精读</button>' +
          '</div>' +
          (tocGroups.join('') || '<p style="font-size:13px;color:var(--muted);margin:8px 0 0">本节暂无二级目录项。</p>') +
        '</div>';
        var closeToc = document.getElementById('edCloseToc');
        if (closeToc) closeToc.addEventListener('click', function () { noteMode = 'full'; draw(); });
        modeSlot.querySelectorAll('[data-jump]').forEach(function (a) {
          a.addEventListener('click', function () { jumpToId(a.getAttribute('data-jump')); });
        });
      } else if (biMode === 'recall' && modeSlot) {
        modeSlot.innerHTML =
          '<div class="ed-mode-banner">' +
            '<span>🧠 <b>看中文背英文模式</b>：下方英文原句已温柔隐藏，先看中文自己口头复述英文，再点浅蓝卡片翻开核对。</span>' +
            '<div style="display:flex;gap:6px">' +
              '<button type="button" class="ed-btn ed-btn-sm ed-btn-gold" id="edRecallRevealAll">👁️ 全部翻开</button>' +
              '<button type="button" class="ed-btn ed-btn-sm" id="edRecallHideAll">🙈 全部遮盖</button>' +
            '</div>' +
          '</div>';
        var rAll = document.getElementById('edRecallRevealAll');
        var hAll = document.getElementById('edRecallHideAll');
        if (rAll) rAll.addEventListener('click', function () { app.querySelectorAll('.bi-en, .bi-add').forEach(function (el) { el.classList.add('revealed'); }); });
        if (hAll) hAll.addEventListener('click', function () { app.querySelectorAll('.bi-en, .bi-add').forEach(function (el) { el.classList.remove('revealed'); }); });
      }
      var tutBody = document.getElementById('edTutBody');
      if (tutBody) applyKatex(tutBody);

      /* 按 PPT 顺序 vs 必考优先 一键切换 */
      var pptBtn = document.getElementById('edTogglePptOrder');
      if (pptBtn) pptBtn.addEventListener('click', function () {
        pptOrder = !pptOrder;
        try { localStorage.setItem('liora-ppt-order', pptOrder ? '1' : '0'); } catch (e) {}
        api.toast(pptOrder ? '📽️ 已切换为「按 PPT / 讲义章节顺序」排列' : '🔥 已切换为「必考概念置顶」排列');
        draw();
      });

      /* ADHD 舒缓逐卡模式开关 + 一次只开一张手风琴 + 概念微进度勾选 + 全部展开/收起 */
      var adhdBtn = document.getElementById('edToggleAdhd');
      if (adhdBtn) adhdBtn.addEventListener('click', function () {
        adhdMode = !adhdMode;
        try { localStorage.setItem('liora-adhd-mode', adhdMode ? '1' : '0'); } catch (e) {}
        api.toast(adhdMode ? '🧘 已开启舒缓逐卡模式（大行距 + 默认折叠，一次看一条）' : '已切换为全部展开模式');
        draw();
      });

      var sfChk = document.getElementById('edSingleFocusChk');
      if (sfChk) sfChk.addEventListener('change', function () {
        singleFocus = sfChk.checked;
        try { localStorage.setItem('liora-single-focus', singleFocus ? '1' : '0'); } catch (e) {}
        api.toast(singleFocus ? '🎯 已开启「一次只开一张」防分心模式' : '已允许同时展开多张卡片');
      });

      /* 手风琴防分心：开启 singleFocus 时，打开一张概念卡/分点卡/笔记小节自动轻轻收起同组其他卡片 */
      function bindSingleFocus(selector) {
        var list = Array.prototype.slice.call(app.querySelectorAll(selector));
        list.forEach(function (det) {
          det.addEventListener('toggle', function () {
            if (!singleFocus || !det.open) return;
            list.forEach(function (other) {
              if (other !== det && other.open) other.open = false;
            });
          });
        });
      }
      bindSingleFocus('#edBiConcepts details.bi-concept-acc');
      bindSingleFocus('#edBiNotes details.ed-bi-notes-sec');
      bindSingleFocus('#edNoteBody details.ed-topic-acc');
      app.querySelectorAll('#edBiConcepts details.bi-concept-acc').forEach(function (card) {
        var bList = Array.prototype.slice.call(card.querySelectorAll('details.bi-bullet-acc'));
        bList.forEach(function (b) {
          b.addEventListener('toggle', function () {
            if (!singleFocus || !b.open) return;
            bList.forEach(function (other) { if (other !== b && other.open) other.open = false; });
          });
        });
      });

      /* 概念「看懂了 / 已搞懂」微进度勾选（阻止冒泡避免触发折叠切换） */
      app.querySelectorAll('[data-bc-done]').forEach(function (btn) {
        btn.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          var now = window.LioraStore.toggleTaskDone(btn.getAttribute('data-bc-done'));
          api.toast(now ? '🎉 又搞懂一个核心概念！' : '已取消完成标记');
          draw();
        });
      });

      var biExp = document.getElementById('edBiExpandAll');
      var biCol = document.getElementById('edBiCollapseAll');
      if (biExp) biExp.addEventListener('click', function () {
        var prevSf = singleFocus; singleFocus = false;
        app.querySelectorAll('#edBiConcepts details').forEach(function (d) { d.open = true; });
        singleFocus = prevSf;
      });
      if (biCol) biCol.addEventListener('click', function () {
        app.querySelectorAll('#edBiConcepts details').forEach(function (d) { d.open = false; });
      });

      var bnExp = document.getElementById('edBnExpandAll');
      var bnCol = document.getElementById('edBnCollapseAll');
      if (bnExp) bnExp.addEventListener('click', function () {
        var prevSf = singleFocus; singleFocus = false;
        app.querySelectorAll('#edBiNotes details.ed-bi-notes-sec').forEach(function (d) { d.open = true; });
        singleFocus = prevSf;
      });
      if (bnCol) bnCol.addEventListener('click', function () {
        app.querySelectorAll('#edBiNotes details.ed-bi-notes-sec').forEach(function (d) { d.open = false; });
      });

      /* 图解与例题折叠卡全部展开/折叠按钮 */
      var accExp = document.getElementById('edAccExpandAll');
      var accCol = document.getElementById('edAccCollapseAll');
      if (accExp) accExp.addEventListener('click', function () {
        var prevSf = singleFocus; singleFocus = false;
        app.querySelectorAll('#edNoteBody details.ed-topic-acc').forEach(function (d) { d.open = true; });
        singleFocus = prevSf;
      });
      if (accCol) accCol.addEventListener('click', function () {
        app.querySelectorAll('#edNoteBody details.ed-topic-acc').forEach(function (d) { d.open = false; });
      });

      /* 本周页内实时检索（支持英文/中文多关键词、自动展开折叠块、上下跳转 + 来自全站搜索的 ?q= 直达） */
      (function wireInPageSearch() {
        var inp = document.getElementById('edInPageSearch');
        var cntEl = document.getElementById('edFindCount');
        var prevBtn = document.getElementById('edFindPrev');
        var nextBtn = document.getElementById('edFindNext');
        var clrBtn = document.getElementById('edFindClear');
        if (!inp) return;
        var hits = [];
        var curHit = -1;

        function clearHits() {
          app.querySelectorAll('mark.ed-find-hit').forEach(function (mk) {
            var p = mk.parentNode;
            if (!p) return;
            p.replaceChild(document.createTextNode(mk.textContent), mk);
            p.normalize();
          });
          hits = [];
          curHit = -1;
          if (cntEl) cntEl.textContent = '';
          if (prevBtn) prevBtn.style.display = 'none';
          if (nextBtn) nextBtn.style.display = 'none';
          if (clrBtn) clrBtn.style.display = 'none';
        }

        function focusHit(index) {
          if (!hits.length) return;
          hits.forEach(function (h) { h.classList.remove('active'); });
          curHit = (index + hits.length) % hits.length;
          var target = hits[curHit];
          var det = target.closest('details');
          while (det) { det.open = true; det = det.parentElement ? det.parentElement.closest('details') : null; }
          target.classList.add('active');
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (cntEl) cntEl.textContent = '第 ' + (curHit + 1) + ' / ' + hits.length + ' 处';
        }

        function updateMapFilter(q) {
          var mapStatus = document.getElementById('edPptMapStatus');
          var chips = app.querySelectorAll('#edPptMapChips .ed-ppt-chip');
          if (!chips.length) return;
          var s = String(q || '').trim().toLowerCase();
          if (!s) {
            chips.forEach(function (ch) { ch.classList.remove('hit', 'dim'); });
            if (mapStatus) mapStatus.textContent = '';
            return;
          }
          var toks = s.split(/[\s,，、/]+/).filter(Boolean);
          var matched = 0;
          chips.forEach(function (ch) {
            var idx = Number(ch.getAttribute('data-map-idx'));
            var ent = pptMapEntries[idx];
            var ok = ent && toks.every(function (tk) { return ent.haystack.indexOf(tk) !== -1; });
            ch.classList.toggle('hit', !!ok);
            ch.classList.toggle('dim', !ok);
            if (ok) matched++;
          });
          if (mapStatus) mapStatus.textContent = matched ? ('🎯 命中 ' + matched + ' 个知识点（已高亮）') : '未匹配到知识点';
        }

        function runFind(qText) {
          clearHits();
          var q = String(qText || '').trim();
          updateMapFilter(q);
          var hasZh = /[\u4e00-\u9fa5]/.test(q);
          if (!q || (!hasZh && q.length < 2)) return;
          var toks = q.split(/[\s,，、/]+/).filter(function (x) { return /[\u4e00-\u9fa5]/.test(x) ? x.length >= 1 : x.length >= 2; });
          if (!toks.length) toks = [q];
          var pat = new RegExp('(' + toks.map(escRe).join('|') + ')', 'gi');
          var scopes = [
            document.getElementById('edBiConcepts'),
            document.getElementById('edBiNotes'),
            document.getElementById('edNoteBody'),
            document.getElementById('sec-exam-qa') && document.getElementById('sec-exam-qa').nextElementSibling
          ].filter(Boolean);

          scopes.forEach(function (scope) {
            var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
              acceptNode: function (n) {
                if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
                var pe = n.parentElement;
                if (!pe || pe.closest('svg, script, style, button, input, .katex, mark.ed-find-hit')) return NodeFilter.FILTER_REJECT;
                return pat.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
              }
            });
            var textNodes = [];
            var tn;
            while ((tn = walker.nextNode())) { pat.lastIndex = 0; textNodes.push(tn); }
            textNodes.forEach(function (node) {
              pat.lastIndex = 0;
              var val = node.nodeValue;
              var frag = document.createDocumentFragment();
              var last = 0, m;
              while ((m = pat.exec(val)) !== null) {
                if (m.index > last) frag.appendChild(document.createTextNode(val.slice(last, m.index)));
                var mk = document.createElement('mark');
                mk.className = 'ed-find-hit';
                mk.textContent = m[0];
                frag.appendChild(mk);
                hits.push(mk);
                last = m.index + m[0].length;
                if (hits.length >= 120) break;
              }
              if (last < val.length) frag.appendChild(document.createTextNode(val.slice(last)));
              if (node.parentNode) node.parentNode.replaceChild(frag, node);
            });
          });

          if (clrBtn) clrBtn.style.display = 'inline-flex';
          if (!hits.length) {
            if (cntEl) cntEl.textContent = '本周未找到匹配，可试试顶部全站搜索';
            return;
          }
          if (prevBtn) prevBtn.style.display = 'inline-flex';
          if (nextBtn) nextBtn.style.display = 'inline-flex';
          focusHit(0);
        }

        var tmr = null;
        inp.addEventListener('input', function () {
          clearTimeout(tmr);
          tmr = setTimeout(function () { runFind(inp.value); }, 180);
        });
        inp.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            if (hits.length) focusHit(curHit + 1);
            else runFind(inp.value);
          }
        });
        if (prevBtn) prevBtn.addEventListener('click', function () { focusHit(curHit - 1); });
        if (nextBtn) nextBtn.addEventListener('click', function () { focusHit(curHit + 1); });
        if (clrBtn) clrBtn.addEventListener('click', function () { inp.value = ''; clearHits(); updateMapFilter(''); inp.focus(); });

        /* 若从顶部全站搜索带 ?q=... 跳转过来，自动填入并滚动高亮直达！ */
        var urlQ = new URLSearchParams(startHash.split('?')[1] || '').get('q');
        if (urlQ && !inp.dataset.autoRan) {
          inp.dataset.autoRan = '1';
          inp.value = urlQ;
          setTimeout(function () { runFind(urlQ); }, 120);
        }
      })();

      /* 扫描全页图解（核心笔记 + 课后答案），生成顶部速览条并绑定点击放大灯箱 */
      var totalVis = wireVisuals(app, document.getElementById('sec-figs'));
      var badgeEl = document.getElementById('edFigCountBadge');
      if (badgeEl) badgeEl.textContent = String(totalVis);

      /* 增强双栏目录折叠 / 拖拽调宽 / 沉浸全屏 */
      if (window.LioraLayout && typeof window.LioraLayout.enhance === 'function') {
        window.LioraLayout.enhance(app);
      }

      /* 重新着色本页所有已保存的 4 色高光 */
      if (window.LioraHighlighter && typeof window.LioraHighlighter.refresh === 'function') {
        window.LioraHighlighter.refresh();
      }
    }

    draw();
  }

  window.LioraViewsCourse = { renderCourse: renderCourse };
})();
