/* 课前预习工作室（Pre-Class Studio）— 全 5 科 107 周通用预习引擎（桌面端宽屏优先）
   核心闭环：1. 5分钟扫盲 → 2. 原文预读（去答案干扰 / 英语逐句点译）→ 3. 锁答案提前做一遍（5科专属答题板 + 英语行内填空）→ 4. 课堂听讲雷达卡
   所有作答通过 /__api/study/prep 同步云端 KV，并做 localStorage 瞬时兜底，刷新/换设备不丢字。 */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function stripTags(html) {
    return String(html || '')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function countWords(str) {
    var m = String(str || '').trim().match(/[A-Za-z0-9''-]+/g);
    return m ? m.length : 0;
  }

  function parseNum(v) {
    var s = String(v || '').replace(/[$,，\s]/g, '');
    if (!s) return 0;
    var n = Number(s);
    return Number.isFinite(n) ? n : 0;
  }

  function applyKatex(el) {
    if (!el || typeof window.renderMathInElement !== 'function') return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          // A single $ denotes money or an Excel reference in these handouts.
          { left: '\\(', right: '\\)', display: false },
          { left: '\\[', right: '\\]', display: true }
        ],
        throwOnError: false
      });
    } catch (e) {}
  }

  /* ---------- 1. 智能抽取本周预习包（原文 + 课堂原题 + 综合练习 + 术语） ---------- */
  function extractBundle(course, term, week) {
    var cid = course.id;
    var rawHtml = String(week.graphicHtml || week.notesHtml || '');
    var doc = new DOMParser().parseFromString('<div id="prepRoot">' + rawHtml + '</div>', 'text/html');
    var root = doc.getElementById('prepRoot');

    // Do not cut off a heading inside a bracket or append its inline translation twice.
    function stableQuestionTitle(node) {
      const h=node.cloneNode(true);
      h.querySelectorAll('.bi-add').forEach(el=>el.remove());
      return h.textContent.trim();
    }
    var readings = [];
    var items = [];

    /* --- A. 抽取原文预读材料 --- */
    if (cid === 'english') {
      /* 1) W14 SDG 11 逐句精译分组 */
      var gxDefs = root.querySelectorAll('.gx-def');
      if (gxDefs.length >= 10) {
        var curGroup = null;
        Array.prototype.forEach.call(root.children, function (el) {
          if (el.tagName === 'H3' && el.classList.contains('gx-h')) {
            if (curGroup && curGroup.sentences.length) readings.push(curGroup);
            curGroup = {
              id: 'r-sdg-' + readings.length,
              kind: 'en-sentences',
              badge: 'SDG 11 原文精读',
              title: el.textContent.trim(),
              sentences: []
            };
          } else if (el.classList && el.classList.contains('gx-def')) {
            if (!curGroup) {
              curGroup = { id: 'r-sdg-' + readings.length, kind: 'en-sentences', badge: 'SDG 11 原文', title: 'Core Text', sentences: [] };
            }
            var enEl = el.querySelector('.en');
            var cnEl = el.querySelector('.cn');
            if (enEl) {
              curGroup.sentences.push({
                en: enEl.innerHTML,
                zh: cnEl ? cnEl.innerHTML : ''
              });
            }
          }
        });
        if (curGroup && curGroup.sentences.length) readings.push(curGroup);
      }

      /* 2) Student Book 双语精读盒 (.en-bi-box) 与官方范文 (.en-model-box) */
      var curH4 = week.title || ('Week ' + week.num);
      Array.prototype.forEach.call(root.children, function (el) {
        if (el.tagName === 'H4') {
          curH4 = el.textContent.trim();
        } else if (el.classList && el.classList.contains('en-bi-box')) {
          var enP = el.querySelector('.bi-en');
          var zhP = el.querySelector('.bi-zh');
          var enTxt = enP ? enP.innerHTML : el.innerHTML;
          var zhTxt = zhP ? zhP.innerHTML : '';
          readings.push({
            id: 'r-bi-' + readings.length,
            kind: 'en-bi',
            badge: '教材精读原文',
            title: curH4,
            enHtml: enTxt,
            zhHtml: zhTxt
          });
        } else if (el.classList && el.classList.contains('en-model-box')) {
          readings.push({
            id: 'r-mod-' + readings.length,
            kind: 'en-model',
            badge: '官方高分范文 / 示范稿',
            title: curH4,
            html: el.innerHTML
          });
        }
      });

      /* 兜底：若某周无 .en-bi-box（如 W7 期中周），用双语核心概念补足 */
      if (!readings.length) {
        (week.bilingualConcepts || []).forEach(function (c, i) {
          readings.push({
            id: 'r-con-' + i,
            kind: 'en-bi',
            badge: c.mustKnow ? '核心重点' : '核心概念预读',
            title: c.term,
            enHtml: esc(c.en || ''),
            zhHtml: esc(c.zh || '')
          });
        });
      }
    } else {
      /* 非英语 4 科（会计 / 经济 / 数学 / 计算机）：核心双语概念 + 去答案后的讲义框架 */
      (week.bilingualConcepts || []).forEach(function (c, i) {
        var bulletsHtml = (c.bullets || []).map(function (b) {
          return '<div class="prep-b-row"><b>' + esc(b.label) + '</b><div class="prep-b-en">' + esc(b.en) + '</div><div class="prep-b-zh">' + esc(b.zh) + '</div></div>';
        }).join('');
        readings.push({
          id: 'r-con-' + i,
          kind: 'concept',
          badge: c.mustKnow ? '重点概念' : '核心概念 ' + (i + 1),
          title: c.term,
          enHtml: esc(c.en || ''),
          zhHtml: esc(c.zh || ''),
          extraHtml: bulletsHtml
        });
      });

      /* 抽取讲义中的纯理论讲解与图解（自动剥离例题与 <details> 解答，绝不剧透答案） */
      var curSec = null;
      Array.prototype.forEach.call(root.children, function (el) {
        var tag = el.tagName;
        if (tag === 'H4' || (tag === 'H3' && el.classList.contains('gx-h'))) {
          var t = el.textContent.trim();
          if (/本周导览|自测清单|解题流程/.test(t)) { curSec = null; return; }
          if (curSec && curSec.parts.length) readings.push(curSec);
          curSec = {
            id: 'r-sec-' + readings.length,
            kind: 'theory',
            badge: '讲义要点与图解',
            title: t,
            parts: []
          };
        } else if (curSec) {
          if (tag === 'DETAILS') return;
          if (el.classList && el.classList.contains('c-blue')) return;
          if (el.querySelector && el.querySelector('details')) return;
          var clone = el.cloneNode(true);
          Array.prototype.forEach.call(clone.querySelectorAll('details'), function (d) { d.remove(); });
          var h = clone.outerHTML;
          if (h && stripTags(h).length > 12 || /<svg|<img/i.test(h)) {
            curSec.parts.push(h);
          }
        }
      });
      if (curSec && curSec.parts.length) readings.push(curSec);
    }

    /* --- B. 抽取本周全部可提前做的课堂原题 / 任务 --- */
    /* B1. 英语 .en-task-card 任务卡 */
    var taskCards = root.querySelectorAll('.en-task-card');
    Array.prototype.forEach.call(taskCards, function (card, idx) {
      var headNum = card.querySelector('.en-task-num');
      var headTitle = card.querySelector('.en-task-title');
      var badge = headNum ? headNum.textContent.trim() : ('教材任务 ' + (idx + 1));
      var title = headTitle ? headTitle.textContent.trim() : badge;
      var dets = card.querySelectorAll('details');
      var answerParts = [];
      Array.prototype.forEach.call(dets, function (d) {
        var c = d.cloneNode(true);
        var sm = c.querySelector('summary');
        if (sm) sm.remove();
        answerParts.push(c.innerHTML);
      });
      var promptClone = card.cloneNode(true);
      var ph = promptClone.querySelector('.en-task-head');
      if (ph) ph.remove();
      Array.prototype.forEach.call(promptClone.querySelectorAll('details'), function (d) { d.remove(); });
      var blanksCount = promptClone.querySelectorAll('.en-blank').length;
      var promptInner = promptClone.innerHTML;
      const guided = !stripTags(promptInner) && week.readingLab?.prompts?.[idx];
      if (guided) promptInner = '<p><small>根据本周教材设计的练习 · 展开后对照课内资料</small></p><p>'+esc(guided)+'</p>';
      if (!stripTags(promptInner)) {
        promptInner = '<p style="margin:0"><strong>' + esc(title) + '</strong></p>' +
          '<p style="font-size:13px;color:var(--muted);margin:6px 0 0">请先结合第 2 步「原文预读」与教材图表，在下方预写作板中独立完成本题要点或改写，写完后再点「核对中英参考答案」。</p>';
      }
      items.push({
        id: 'task-' + idx,
        kind: 'en-task',guided:!!guided,
        badge: badge,
        title: title,
        promptHtml: promptInner,
        answerHtml: answerParts.join('<hr class="prep-ans-hr">') || '<p>请结合课后解析与范文对照检查。</p>',
        blanksCount: blanksCount
      });
    });

    // Append only. Earlier r-bi, r-mod and sentence ids carry pupils' notes.
    (week.readingLab?.texts || []).forEach(function (text,i) {
      readings.push({id:'r-text-'+i,kind:'en-bi',badge:'课程原文节选 · 阅读提示',title:text.title,
        enHtml:text.lines.map(x=>'<p>'+esc(x)+'</p>').join(''),
        zhHtml:esc(text.note || week.readingLab.note)});
    });

    /* B2. 通用课堂例题（<p class="c-blue"> + 紧跟的 <details> 解答，覆盖会计 191 / 经济 384 / 数学 444 题！） */
    var children = Array.prototype.slice.call(root.children);
    var curH4Name = '';
    var exIdx = 0;
    for (var i = 0; i < children.length; i++) {
      var node = children[i];
      if (/^H[234]$/.test(node.tagName)) { curH4Name = stableQuestionTitle(node); continue; }
      if (node.tagName === 'DETAILS' && !node.hasAttribute('data-source-index') && !(cid === 'computing' && node.matches('.cfig-gallery')) && !node.closest('.en-task-card')) {
        /* 向上回溯紧邻的题干块（直到前一个 details / h4 / h3 / 普通理论块） */
        var promptEls = [];
        for (var j = i - 1; j >= 0 && promptEls.length < 4; j--) {
          var prev = children[j];
          var pt = prev.tagName;
          if (pt === 'DETAILS' || pt === 'H4' || pt === 'H3') break;
          if (prev.classList && (prev.classList.contains('kp-box') || prev.classList.contains('en-task-card') || prev.classList.contains('liora-auto-fig'))) break;
          promptEls.unshift(prev);
          if (prev.classList && prev.classList.contains('c-blue')) break;
        }
        var pHtml = promptEls.map(function (n) { return n.outerHTML; }).join('');
        if (!stripTags(pHtml)) {
          pHtml = '<p><strong>' + esc(curH4Name || ('课堂例题 ' + (exIdx + 1))) + '</strong>（请先思考解题步骤再解锁答案）</p>';
        }
        var firstStrong = promptEls[0] && promptEls[0].querySelector ? promptEls[0].querySelector('strong') : null;
        var labelTxt = firstStrong ? firstStrong.textContent.trim() : ('课堂例题 ' + (exIdx + 1));
        var ansClone = node.cloneNode(true);
        var sumEl = ansClone.querySelector('summary');
        if (sumEl) sumEl.remove();
        var figureKey = node.dataset.exercise || 'ex-'+exIdx;
        var solutionOnly = week.solutionFigures?.includes(figureKey);
        if (solutionOnly || week.questionFigures?.includes(figureKey)) {
          var box = document.createElement('div');
          box.innerHTML = pHtml;
          var reveal = document.createElement('div');
          box.querySelectorAll(solutionOnly ? '.diagram' : '.diagram .cap').forEach(function (el) {
            reveal.appendChild(el);
          });
          pHtml = box.innerHTML;
          if (reveal.childElementCount) ansClone.prepend(reveal);
        }
        var supplement = week.supplementaryQuestions?.['ex-'+exIdx];
        if (supplement) {
          labelTxt = '补充自测 ' + (exIdx+1);
          pHtml = '<p>'+esc(supplement.q)+'</p><details class="r-tip"><summary>资料有缺页 · 查看原任务及已知条件</summary>'+pHtml+'</details>';
          var separateReview = window.LioraAnswers.answer(week,figureKey,ansClone.innerHTML);
          ansClone.innerHTML = window.LioraAnswers.answer(week,figureKey+'-sup','<p>'+esc(supplement.a)+'</p>')+
            '<details class="r-tip"><summary>原任务复习线索</summary>'+separateReview+'</details>';
        }

        items.push({
          id: figureKey,
          kind: 'example',
          badge: labelTxt.length <= 24 ? labelTxt : ('课堂例题 ' + (exIdx + 1)),
          title: stripTags(pHtml).slice(0, 72),
          section: curH4Name,
          promptHtml: pHtml + (week.practiceOptions?.['ex-'+exIdx] ?
            '<p>配对选项 · 据习题册整理</p><ol type="A" style="list-style:upper-alpha">'+
            week.practiceOptions['ex-'+exIdx].map(v=>'<li>'+esc(v)+'</li>').join('')+'</ol>' : ''),
          answerHtml: ansClone.innerHTML
        });
        exIdx++;
      }
    }

    /* B3. 计算机实操 Activity 块（computing 大多以 <h3 class="gx-h"> 组织活动） */
    if (cid === 'computing' && exIdx === 0) {
      // ID follows the old non-empty heading count, not the visible group number.
      // Keep the subordinate IDs so the reader can recover earlier step drafts.
      const headings = children.filter(el=>el.matches('h3.gx-h'));
      const grouped = headings.some(el=>/^💻/.test(el.textContent.trim()));
      let ordinal=0, current=null, group=0;
      for (const heading of headings) {
        const title = stableQuestionTitle(heading);
        const parts=[];
        for (let el=heading.nextElementSibling;el && el.tagName!=='H3';el=el.nextElementSibling) {
          if (!el.matches('.liora-auto-fig')) parts.push(el.outerHTML);
        }
        const id=parts.length ? 'act-'+ordinal++ : '';
        if (/^💻/.test(title) || (!grouped && !current)) {
          current={id:id || 'activity-'+group,kind:'computing-act',section:title,
            badge:'实操任务 '+(++group),title,steps:[],promptHtml:'<p><strong>'+esc(title)+'</strong></p>',
            answerHtml:'<p>按步骤复核最终作品。重新打开文件，检查内容、格式和结果是否保留。把问题记在本题下方。</p>'};
          items.push(current);
        }
        if (!current) continue;
        if (title!==current.title) {
          current.steps.push({id,title});
          current.promptHtml+='<h4>'+esc(title)+'</h4>';
        }
        current.promptHtml+=parts.join('');
      }
    }

    /* B4. 本周综合练习 (examQA) */
    (week.examQA || []).forEach(function (q, qIdx) {
      var pts = window.LioraAnswers.exam(q);
      var kws = (q.keywords || []).length
        ? '<div class="prep-kw-row"><b>关键词 · </b>' + q.keywords.map(function (k) { return '<code>' + esc(k) + '</code>'; }).join(' ') + '</div>'
        : '';
      items.push({
        id: 'qa-' + qIdx,
        kind: 'exam-qa',
        badge: '综合练习 Q' + (qIdx + 1),
        title: (q.qZh || q.qEn || ''),
        tag: q.tag || '',
        promptHtml: '<div class="prep-qa-en" lang="en">' + esc(q.qEn || '') + '</div>' + (q.qZh ? '<div class="prep-qa-zh" lang="zh">' + esc(q.qZh) + '</div>' : ''),
        answerHtml: pts + kws
      });
    });

    /* Keep legacy indices for links, but use the teaching order for navigation. */
    (week.prepQuestions || []).forEach(function (pq, pIdx) {
      var qTxt = typeof pq === 'string' ? pq : (pq.q || pq.question || '');
      if (!qTxt) return;
      items.push({
        id: 'pq-' + pIdx,
        kind: 'prep-q',
        badge: '课前思考 ' + (pIdx + 1),
        title: qTxt,
        promptHtml: '<p class="prep-pq-text">💡 <strong>课前自问：</strong>' + esc(qTxt) + '</p><p style="font-size:12.5px;color:var(--muted);margin:6px 0 0">先用 2–3 句话写下你的直觉判断，上课时专门核对老师怎么解释这个问题。</p>',
        answerHtml: week.prepAnswers?.[pIdx] ? '<p>'+esc(week.prepAnswers[pIdx])+'</p>' : '<p>请对照本周「核心概念」与「课后解析」核验你的思考要点。</p>'
      });
    });

    let activityIndex=0;
    for (const it of items) {
      if(it.kind==='exam-qa'||week.supplementaryQuestions?.[it.id])continue;
      const key=it.kind==='computing-act'?'activity-'+activityIndex++:it.id;
      it.answerHtml=window.LioraAnswers.answer(week,key,it.answerHtml);
    }
    var glossary = (week.glossary && week.glossary.length) ? week.glossary : (week.terms || []).map(function (t) {
      return { term: t.en || t.term || '', zh: t.cn || t.zh || '', def: t.def || t.supplementaryDef || '' };
    });

    return {
      readings: readings,
      items: items.map((item,i)=>({...item,sourceIndex:i})).sort((a,b)=>Number(b.kind==='prep-q')-Number(a.kind==='prep-q')),
      glossary: glossary,
      tasks: week.tasks || []
    };
  }

  /* ---------- 2. 计算某周预习统计（供顶部状态栏、雷达卡、首页复用） ---------- */
  function computeSummary(bundle, draft) {
    var rc = (draft && draft.readChecks) || {};
    var itMap = (draft && draft.items) || {};
    var doneRead = 0, watchRead = 0;
    bundle.readings.forEach(function (r) {
      if (rc[r.id] === 'ok' || rc[r.id] === 'cleared') doneRead++;
      else if (rc[r.id] === 'watch') watchRead++;
    });
    var solved = 0, unsure = 0, stuck = 0, cleared = 0, touched = 0;
    bundle.items.forEach(function (it) {
      var d = itMap[it.id];
      if (!d) return;
      if (d.status === 'solved') { solved++; touched++; }
      else if (d.status === 'unsure') { unsure++; touched++; }
      else if (d.status === 'stuck') { stuck++; touched++; }
      else if (d.status === 'cleared') { cleared++; touched++; }
      else if (hasUserInput(d)) { touched++; }
    });
    return {
      totalRead: bundle.readings.length,
      doneRead: doneRead,
      watchRead: watchRead,
      totalItems: bundle.items.length,
      solved: solved,
      unsure: unsure,
      stuck: stuck,
      cleared: cleared,
      touched: touched
    };
  }

  function hasUserInput(d) {
    if (!d) return false;
    if (d.answer && d.answer.trim()) return true;
    if (Array.isArray(d.blanks) && d.blanks.some(function (x) { return x && x.trim(); })) return true;
    if (Array.isArray(d.journal) && d.journal.some(function (r) { return r && (r.drAcct || r.crAcct || r.drAmt || r.crAmt); })) return true;
    if (d.econ && (d.econ.shift || d.econ.eq || d.econ.reason)) return true;
    if (d.math && (d.math.formula || d.math.steps || d.math.final)) return true;
    if (d.comp && (d.comp.formula || d.comp.steps)) return true;
    return false;
  }

  function formatMyDraftSummary(cid, d) {
    if (!d) return '';
    var parts = [];
    if (Array.isArray(d.blanks) && d.blanks.some(Boolean)) {
      parts.push('【填空】' + d.blanks.map(function (v, idx) { return '#' + (idx + 1) + ' ' + (v || '___'); }).join(' | '));
    }
    if (cid === 'accounting' && Array.isArray(d.journal) && d.journal.some(function (r) { return r && (r.drAcct || r.crAcct); })) {
      var lines = d.journal.map(function (r) {
        var s = [];
        if (r.drAcct || r.drAmt) s.push('Dr ' + (r.drAcct || '?') + ' ' + (r.drAmt || ''));
        if (r.crAcct || r.crAmt) s.push('Cr ' + (r.crAcct || '?') + ' ' + (r.crAmt || ''));
        return s.join(' / ');
      }).filter(Boolean);
      if (lines.length) parts.push('【分录】' + lines.join('；'));
    }
    if (cid === 'economics' && d.econ) {
      if (d.econ.shift) parts.push('【曲线】' + d.econ.shift);
      if (d.econ.eq) parts.push('【均衡】' + d.econ.eq);
      if (d.econ.reason) parts.push('【传导】' + d.econ.reason);
    }
    if (cid === 'mathematics' && d.math) {
      if (d.math.formula) parts.push('【公式】' + d.math.formula);
      if (d.math.steps) parts.push('【步骤】' + d.math.steps);
      if (d.math.final) parts.push('【答案】' + d.math.final);
    }
    if (cid === 'computing' && d.comp) {
      if (d.comp.formula) parts.push('【公式】' + d.comp.formula);
      if (d.comp.steps) parts.push('【步骤】' + d.comp.steps);
    }
    if (d.answer && d.answer.trim()) parts.push(d.answer.trim());
    return parts.join('\n');
  }

  /* ---------- 3. 主渲染器（桌面宽屏 4 步工作室） ---------- */
  function render(mountEl, ctx) {
    var course = ctx.course;
    var term = ctx.term;
    var week = ctx.week;
    var api = ctx.api;
    var studyState = ctx.studyState || {};

    var cid = course.id;
    var weekKey = cid + ':' + term.id + ':' + week.num;
    if (studyState.unavailable) {
      mountEl.innerHTML='<div class="ed-card" role="alert">未能读取本周草稿，暂时不能作答。请在顶栏重试。</div>';
      return {destroy(){}};
    }

    var bundle = extractBundle(course, term, week);

    // loadStudy 已按账号叠加尚未确认的字段。
    studyState.prepDrafts ||= {};
    var draft = JSON.parse(JSON.stringify(studyState.prepDrafts[weekKey] || {step:1}));
    draft.readChecks = draft.readChecks || {};
    draft.readNotes = draft.readNotes || {};
    draft.items = draft.items || {};

    var activeStep = Number(draft.step) || 1;
    if (activeStep < 1 || activeStep > 4) activeStep = 1;
    var activeItemIdx = Math.max(0,bundle.items.findIndex(it => it.id === draft.activeItemId));
    const requestedQuestion = new URLSearchParams((ctx.page?.hash||location.hash).split('?')[1]).get('question');
    const requestedIndex = bundle.items.findIndex(it=>it.id===requestedQuestion);
    if(requestedIndex>=0){activeItemIdx=requestedIndex;activeStep=3;}
    var itemFilter = 'all'; // all | todo | watch
    var readShowAllZh = false;
    var syncStatus = studyState.unavailable ? '云端未读取' : window.LioraSession.slots().includes(weekKey) ? '待同步' : '已就绪';

    /* 课堂模拟计时器状态 */
    var timerTotalSec = 25 * 60;
    var timerLeftSec = timerTotalSec;
    var timerRunning = false;
    var timerIv = null;

    function fmtTime(sec) {
      var m = Math.floor(sec / 60);
      var s = sec % 60;
      return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }

    function stopTimer() {
      timerRunning = false;
      if (timerIv) { clearInterval(timerIv); timerIv = null; }
    }

    // 输入当天即可恢复；仅网络写入延迟，按字段提交，避免冲掉另一标签的答案。
    let baseline = JSON.parse(JSON.stringify(draft));
    function showStatus(value) {
      syncStatus = value;
      const badge = mountEl.querySelector('#prepSyncBadge');
      if (badge) badge.textContent = value;
    }
    function onSync(e) {
      if (e.detail.slot === weekKey) showStatus(e.detail.text);
    }
    window.addEventListener('liora:sync',onSync);
    function scheduleSave(immediate) {
      draft.summary = computeSummary(bundle,draft);
      draft.step = activeStep;
      draft.activeItemId = bundle.items[activeItemIdx]?.id || '';
      const delta = {step:activeStep,activeItemId:draft.activeItemId,summary:draft.summary};
      for (const field of ['readChecks','readNotes','items']) {
        delta[field] = {};
        for (const [key,value] of Object.entries(draft[field])) {
          if (JSON.stringify(value) !== JSON.stringify(baseline[field]?.[key])) delta[field][key] = value;
        }
      }
      studyState.prepDrafts[weekKey] = draft;
      api.savePrep(weekKey,delta,immediate);
      baseline = JSON.parse(JSON.stringify(draft));
    }

    function getItemDraft(id) {
      if (!draft.items[id]) draft.items[id] = {};
      return draft.items[id];
    }

    /* ---------- 5 科定制答题板 HTML ---------- */
    function renderSubjectPad(item, itemDraft) {
      if (weekKey === 'accounting:term1:1' && !itemDraft.journal?.length && !['ex-11','ex-14','ex-18','ex-21','ex-25'].includes(item.id)) {
        return '<label for="prepAnsMain">我的回答</label><textarea class="prep-ta" id="prepAnsMain" maxlength="3500" rows="5" placeholder="写下判断、依据和例子…">'+esc(itemDraft.answer || '')+'</textarea>';
      }
      if (cid === 'accounting') {
        var rows = (Array.isArray(itemDraft.journal) && itemDraft.journal.length)
          ? itemDraft.journal
          : [{ drAcct: '', drAmt: '', crAcct: '', crAmt: '' }, { drAcct: '', drAmt: '', crAcct: '', crAmt: '' }];
        var drSum = 0, crSum = 0;
        rows.forEach(function (r) { drSum += parseNum(r.drAmt); crSum += parseNum(r.crAmt); });
        var diff = Math.round((drSum - crSum) * 100) / 100;
        var balHtml = (drSum === 0 && crSum === 0)
          ? '<span class="prep-bal-idle">填入金额后自动校验借贷平衡</span>'
          : (diff === 0
            ? '<span class="prep-bal-ok">✅ 借贷平衡（Dr = Cr = ' + drSum.toLocaleString() + '）</span>'
            : '<span class="prep-bal-err">⚠️ 借贷不平：Dr ' + drSum.toLocaleString() + ' vs Cr ' + crSum.toLocaleString() + '（差额 ' + Math.abs(diff).toLocaleString() + '）</span>');
        return '<div class="prep-pad-box prep-pad-acc">' +
          '<div class="prep-pad-head"><span>📒 会计分录借贷格（General Journal Scratchpad）</span><span id="prepAccBal">' + balHtml + '</span></div>' +
          '<div class="prep-j-table">' +
            '<div class="prep-j-row prep-j-th"><span>借方科目 (Dr Account)</span><span>借方金额</span><span>贷方科目 (Cr Account)</span><span>贷方金额</span><span></span></div>' +
            rows.map(function (r, ri) {
              return '<div class="prep-j-row" data-jrow="' + ri + '">' +
                '<input class="prep-in" data-jf="drAcct" maxlength="80" data-ji="' + ri + '" placeholder="如 Accounts Receivable" value="' + esc(r.drAcct || '') + '">' +
                '<input class="prep-in prep-in-num" data-jf="drAmt" maxlength="24" data-ji="' + ri + '" placeholder="0" value="' + esc(r.drAmt || '') + '">' +
                '<input class="prep-in" data-jf="crAcct" maxlength="80" data-ji="' + ri + '" placeholder="如 Sales Revenue" value="' + esc(r.crAcct || '') + '">' +
                '<input class="prep-in prep-in-num" data-jf="crAmt" maxlength="24" data-ji="' + ri + '" placeholder="0" value="' + esc(r.crAmt || '') + '">' +
                '<button type="button" class="prep-j-del" data-jdel="' + ri + '" title="删除此行">×</button>' +
              '</div>';
            }).join('') +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0 10px">' +
            '<button type="button" class="ed-btn ed-btn-sm" id="prepAddJRow">+ 添加分录行</button>' +
            '<span style="font-size:12px;color:var(--muted)">提示：贷方书写规范记得缩进 + 写 Narration 摘要</span>' +
          '</div>' +
          '<label class="prep-lbl">交易分析 / 计算过程 / 摘要（Narration）</label>' +
          '<textarea class="prep-ta" id="prepAnsMain" maxlength="3500" rows="3" placeholder="写出你的要素增减分析（A / L / OE / Rev / Exp）或计算过程…">' + esc(itemDraft.answer || '') + '</textarea>' +
        '</div>';
      }

      if (cid === 'economics') {
        var ec = itemDraft.econ || {};
        return '<div class="prep-pad-box prep-pad-eco">' +
          '<div class="prep-pad-head"><span>📈 UNSW 经济学三步得分链（Movement vs Shift 防扣分板）</span></div>' +
          '<div class="prep-grid-2">' +
            '<div>' +
              '<label class="prep-lbl">① 曲线变动判断（沿线移动 vs 整线平移 + 决定因素）</label>' +
              '<input class="prep-in" id="prepEcoShift" maxlength="300" placeholder="例：Demand shifts RIGHT (non-price determinant: income rises)" value="' + esc(ec.shift || '') + '">' +
            '</div>' +
            '<div>' +
              '<label class="prep-lbl">② 均衡价格与数量变化（Equilibrium P &amp; Q）</label>' +
              '<input class="prep-in" id="prepEcoEq" maxlength="300" placeholder="例：Equilibrium P ↑, Q ↑ (movement UP ALONG Supply)" value="' + esc(ec.eq || '') + '">' +
            '</div>' +
          '</div>' +
          '<label class="prep-lbl" style="margin-top:8px">③ 完整机制解释 / 简答草稿（先自己用英文或双语写一遍）</label>' +
          '<textarea class="prep-ta" id="prepEcoReason" maxlength="1800" rows="4" placeholder="按「定义 → 机制传导（Ceteris paribus）→ 市场结果/局限」写下你的答案…">' + esc(ec.reason || itemDraft.answer || '') + '</textarea>' +
        '</div>';
      }

      if (cid === 'mathematics') {
        var ma = itemDraft.math || {};
        var syms = ['²', '³', '√()', '∫', '∞', 'π', '±', '≤', '≥', '≠', '→', 'Δ', '×', '÷', 'ln()', 'e^x'];
        return '<div class="prep-pad-box prep-pad-math">' +
          '<div class="prep-pad-head"><span>📐 商业数学分步草稿板（点击符号一键插入）</span></div>' +
          '<div class="prep-sym-bar">' + syms.map(function (s) {
            return '<button type="button" class="prep-sym-btn" data-sym="' + esc(s) + '">' + esc(s) + '</button>';
          }).join('') + '</div>' +
          '<label class="prep-lbl">① 已知条件与选用公式 / 定理</label>' +
          '<input class="prep-in prep-mono" id="prepMathFormula" maxlength="400" placeholder="例：dy/dx = ... 或 Present Value PV = ..." value="' + esc(ma.formula || '') + '">' +
          '<label class="prep-lbl" style="margin-top:8px">② 推导步骤（先自己算到底，别急着偷看答案！）</label>' +
          '<textarea class="prep-ta prep-mono" id="prepMathSteps" maxlength="2200" rows="5" placeholder="Step 1:\nStep 2:\nStep 3:">' + esc(ma.steps || itemDraft.answer || '') + '</textarea>' +
          '<label class="prep-lbl" style="margin-top:8px">③ 最终答案（Final Answer）</label>' +
          '<input class="prep-in prep-mono" id="prepMathFinal" maxlength="300" placeholder="例：(a) -27   (b) 5" value="' + esc(ma.final || '') + '">' +
        '</div>';
      }

      if (cid === 'computing') {
        var cp = itemDraft.comp || {};
        var fns = ['=SUM()', '=AVERAGE()', '=IF(,,)', '=IF(AND(,),,)', '=XLOOKUP(,,,)', '=COUNTIF(,)', '=VLOOKUP(,,,FALSE)', '$'];
        return '<div class="prep-pad-box prep-pad-comp">' +
          '<div class="prep-pad-head"><span>💻 Excel 公式 &amp; 实操步骤预演板</span></div>' +
          '<div class="prep-sym-bar">' + fns.map(function (f) {
            return '<button type="button" class="prep-sym-btn prep-mono" data-cfn="' + esc(f) + '">' + esc(f) + '</button>';
          }).join('') + '</div>' +
          '<label class="prep-lbl">① 目标公式 / 语法（检查绝对引用 $ 与参数逗号）</label>' +
          '<input class="prep-in prep-mono" id="prepCompFormula" maxlength="500" placeholder="例：=B2*$F$1 或 =XLOOKUP(A2, $E$2:$E$20, $F$2:$F$20)" value="' + esc(cp.formula || '') + '">' +
          '<label class="prep-lbl" style="margin-top:8px">② 操作路径 / 原理说明 / 易错点自查</label>' +
          '<textarea class="prep-ta" id="prepCompSteps" maxlength="1800" rows="4" placeholder="写下关键步骤、菜单路径或为什么这样写公式…">' + esc(cp.steps || itemDraft.answer || '') + '</textarea>' +
        '</div>';
      }

      /* 学术英语专属答题板 */
      var chips = [
        'may / might / tend to',
        'is likely to',
        'According to (Author, Year), ',
        'result in / lead to',
        'stem from / due to',
        'Furthermore, / Conversely, / Consequently, '
      ];
      var wc = countWords(itemDraft.answer || '');
      return '<div class="prep-pad-box prep-pad-eng">' +
        '<div class="prep-pad-head"><span>🇬🇧 学术英语预写作 / 口语发言预演板</span><span class="prep-wc" id="prepEnWc">词数：' + wc + ' words</span></div>' +
        (item.blanksCount > 0 ? '<div class="prep-blank-tip">✨ 本题包含 <b>' + item.blanksCount + '</b> 处行内填空：直接点击上方题干里的蓝色输入框即可填写，写完自动保存！</div>' : '') +
        '<div class="prep-sym-bar"><span style="font-size:11.5px;color:var(--muted);margin-right:4px">高频学术表达一键插入：</span>' +
          chips.map(function (c) {
            return '<button type="button" class="prep-sym-btn" data-echip="' + esc(c) + '">' + esc(c) + '</button>';
          }).join('') +
        '</div>' +
        '<label class="prep-lbl">我的答案 / 改写句 / 课堂口语发言要点（上课时直接对照着说！）</label>' +
        '<textarea class="prep-ta" id="prepAnsMain" maxlength="3500" rows="5" placeholder="先自己写一遍完整英文句子、要点提纲或改写版本；写完再点下方「核对参考答案」…">' + esc(itemDraft.answer || '') + '</textarea>' +
      '</div>';
    }

    /* ---------- 将英语 .en-blank 转为可实时打字输入框 ---------- */
    function injectInteractiveBlanks(promptHtml, blanksArr) {
      var idx = 0;
      return String(promptHtml || '').replace(/<span\b[^>]*class="[^"]*\ben-blank\b[^"]*"[^>]*>[\s\S]*?<\/span>/gi, function () {
        var cur = idx++;
        var val = (Array.isArray(blanksArr) && blanksArr[cur]) ? blanksArr[cur] : '';
        return '<input type="text" class="prep-blank-in" maxlength="140" data-bidx="' + cur + '" placeholder="填空 #' + (cur + 1) + '" value="' + esc(val) + '">';
      });
    }

    /* ---------- 主视图渲染 ---------- */
    function paint() {
      var sum = computeSummary(bundle, draft);
      var watchTotal = sum.watchRead + sum.unsure + sum.stuck;

      var headerHtml =
        '<div class="prep-shell">' +
          '<div class="prep-top-bar">' +
            '<div class="prep-top-left">' +
              '<span class="prep-pill-badge">🎒 课前预习工作室</span>' +
              '<div class="prep-top-title">' + esc(course.nameCn) + ' · Week ' + esc(week.num) + ' <span>（先读，再答，带着问题上课）</span></div>' +
            '</div>' +
            '<div class="prep-top-right">' +
              '<div class="prep-timer" title="模拟课堂节奏倒计时">' +
                '<span>⏱️ <b id="prepTimerDisp">' + fmtTime(timerLeftSec) + '</b></span>' +
                '<select id="prepTimerMin" class="prep-timer-sel" title="设定预习时长">' +
                  [10, 15, 25, 40].map(function (m) {
                    return '<option value="' + m + '"' + (timerTotalSec === m * 60 ? ' selected' : '') + '>' + m + 'm</option>';
                  }).join('') +
                '</select>' +
                '<button type="button" class="prep-t-btn" id="prepTimerToggle">' + (timerRunning ? '暂停' : '开始') + '</button>' +
                '<button type="button" class="prep-t-btn" id="prepTimerReset" title="重置">↺</button>' +
              '</div>' +
              '<span class="prep-sync-badge" id="prepSyncBadge">' + esc(syncStatus) + '</span>' +
            '</div>' +
          '</div>' +

          '<div class="prep-steps-nav">' +
            '<button type="button" class="prep-step-tab' + (activeStep === 1 ? ' active' : '') + '" data-pstep="1">' +
              '<span class="n">1</span><div><b>认识关键词</b><small>' + bundle.glossary.length + ' 术语 + 课堂地图</small></div>' +
            '</button>' +
            '<button type="button" class="prep-step-tab' + (activeStep === 2 ? ' active' : '') + '" data-pstep="2">' +
              '<span class="n">2</span><div><b>预读讲义</b><small>已读 ' + sum.doneRead + '/' + sum.totalRead + (sum.watchRead ? ' · 🔴' + sum.watchRead : '') + '</small></div>' +
            '</button>' +
            '<button type="button" class="prep-step-tab' + (activeStep === 3 ? ' active' : '') + '" data-pstep="3">' +
              '<span class="n">3</span><div><b>独立作答</b><small>已做 ' + sum.touched + '/' + sum.totalItems + ' 题</small></div>' +
            '</button>' +
            '<button type="button" class="prep-step-tab' + (activeStep === 4 ? ' active' : '') + '" data-pstep="4">' +
              '<span class="n">4</span><div><b>课堂疑问</b><small>' + (watchTotal ? '🔴 ' + watchTotal + ' 处上课必盯' : (sum.doneRead === sum.totalRead && sum.totalItems && sum.solved + sum.cleared === sum.totalItems ? '本周预习已完成' : '暂无标记，继续预习')) + '</small></div>' +
            '</button>' +
          '</div>' +

          '<div id="prepStage" class="prep-stage"></div>' +
        '</div>';

      mountEl.innerHTML = headerHtml;
      var stage = mountEl.querySelector('#prepStage');

      if (activeStep === 1) renderStep1(stage, sum);
      else if (activeStep === 2) renderStep2(stage);
      else if (activeStep === 3) renderStep3(stage);
      else renderStep4(stage, sum);

      /* 绑定顶栏事件 */
      mountEl.querySelectorAll('[data-pstep]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeStep = Number(btn.getAttribute('data-pstep'));
          scheduleSave(false);
          paint();
        });
      });

      /* 绑定计时器 */
      var tSel = mountEl.querySelector('#prepTimerMin');
      var tTog = mountEl.querySelector('#prepTimerToggle');
      var tRes = mountEl.querySelector('#prepTimerReset');
      if (tSel) tSel.addEventListener('change', function () {
        stopTimer();
        timerTotalSec = Number(tSel.value) * 60;
        timerLeftSec = timerTotalSec;
        var disp = mountEl.querySelector('#prepTimerDisp');
        if (disp) disp.textContent = fmtTime(timerLeftSec);
        if (tTog) tTog.textContent = '开始';
      });
      if (tTog) tTog.addEventListener('click', function () {
        if (timerRunning) {
          stopTimer();
          tTog.textContent = '继续';
        } else {
          timerRunning = true;
          tTog.textContent = '暂停';
          timerIv = setInterval(function () {
            if (timerLeftSec > 0) {
              timerLeftSec--;
              var disp = mountEl.querySelector('#prepTimerDisp');
              if (disp) disp.textContent = fmtTime(timerLeftSec);
            } else {
              stopTimer();
              api.toast('⏰ 预习倒计时结束！切到「第 4 步：课堂听讲雷达卡」核查卡壳点吧');
              var b = mountEl.querySelector('#prepTimerToggle');
              if (b) b.textContent = '开始';
            }
          }, 1000);
        }
      });
      if (tRes) tRes.addEventListener('click', function () {
        stopTimer();
        timerLeftSec = timerTotalSec;
        var disp = mountEl.querySelector('#prepTimerDisp');
        if (disp) disp.textContent = fmtTime(timerLeftSec);
        if (tTog) tTog.textContent = '开始';
      });
    }

    /* ---------- Step 1: 5 分钟扫盲 + 课堂地图 ---------- */
    function renderStep1(stage, sum) {
      var glossHtml = bundle.glossary.length
        ? '<div class="prep-gloss-grid">' + bundle.glossary.map(function (g, i) {
            return '<div class="prep-gloss-card" data-gflip="' + i + '">' +
              '<div class="prep-gloss-en">' + esc(g.term) + '</div>' +
              '<div class="prep-gloss-reveal">' +
                '<div class="prep-gloss-zh">' + esc(g.zh) + '</div>' +
                '<div class="prep-gloss-def">' + esc(g.def) + '</div>' +
              '</div>' +
              '<div class="prep-gloss-hint">点击卡片翻看中文释义</div>' +
            '</div>';
          }).join('') + '</div>'
        : '<p style="color:var(--muted);font-size:13.5px;margin:0">本周暂无独立术语表，可直接进入「第 2 步：原文预读」。</p>';

      var tasksMap = bundle.tasks.length
        ? '<ul class="prep-map-ul">' + bundle.tasks.map(function (t) {
            return '<li>' + esc(typeof t === 'string' ? t : (t.text || t.title || '')) + '</li>';
          }).join('') + '</ul>'
        : '<p style="font-size:13.5px;color:var(--muted);margin:0">按「原文预读 → 提前做一遍 → 生成听讲雷达卡」三步推进即可。</p>';

      stage.innerHTML =
        '<div class="prep-s1-grid">' +
          '<div class="ed-card">' +
            '<h3 style="margin:0 0 8px;font-family:var(--serif);color:var(--navy-900)">🗺️ 明天这节课要讲什么（预习全景）</h3>' +
            '<div class="prep-stat-row">' +
              '<div class="prep-stat-box"><b>' + sum.totalRead + '</b><span>段原文 / 概念待预读</span></div>' +
              '<div class="prep-stat-box"><b>' + sum.totalItems + '</b><span>道预习练习</span></div>' +
              '<div class="prep-stat-box"><b>' + bundle.glossary.length + '</b><span>个高频专业术语</span></div>' +
              '<div class="prep-stat-box"><b>~' + Math.max(15, Math.min(45, sum.totalItems * 3 + sum.totalRead * 2)) + 'm</b><span>建议预习耗时</span></div>' +
            '</div>' +
            '<div style="margin-top:14px"><b style="font-size:13.5px;color:var(--navy-900)">📌 本周课堂任务清单：</b>' + tasksMap + '</div>' +
            '<div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">' +
              '<button type="button" class="ed-btn ed-btn-primary" id="prepGoStep2">开始第 2 步：原文预读 →</button>' +
              '<button type="button" class="ed-btn ed-btn-gold" id="prepGoStep3">直接去做题（第 3 步）→</button>' +
            '</div>' +
          '</div>' +
          '<div class="ed-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
              '<h3 style="margin:0;font-family:var(--serif);color:var(--navy-900)">🔤 60 秒生词与术语扫盲</h3>' +
              '<button type="button" class="ed-btn ed-btn-sm" id="prepFlipAllG">👁️ 全部翻开</button>' +
            '</div>' +
            glossHtml +
          '</div>' +
        '</div>';

      stage.querySelectorAll('[data-gflip]').forEach(function (c) {
        c.addEventListener('click', function () { c.classList.toggle('flipped'); });
      });
      var fa = stage.querySelector('#prepFlipAllG');
      if (fa) fa.addEventListener('click', function () {
        var cards = stage.querySelectorAll('.prep-gloss-card');
        var allOpen = Array.prototype.every.call(cards, function (c) { return c.classList.contains('flipped'); });
        cards.forEach(function (c) { c.classList.toggle('flipped', !allOpen); });
        fa.textContent = allOpen ? '👁️ 全部翻开' : '🙈 全部遮盖';
      });
      stage.querySelector('#prepGoStep2').addEventListener('click', function () { activeStep = 2; scheduleSave(false); paint(); });
      stage.querySelector('#prepGoStep3').addEventListener('click', function () { activeStep = 3; scheduleSave(false); paint(); });
    }

    /* ---------- Step 2: 原文预读（英语纯英文点句看译 / 商科去答案纯理论图解） ---------- */
    function renderStep2(stage) {
      var banner =
        '<div class="prep-read-bar">' +
          '<div>' +
            '<b>📖 ' + (cid === 'english' ? '无干扰英文原文预读（点任意一句「译」单独看中文，不整页剧透）' : '无剧透讲义预读（已自动隐藏所有例题解答，专注先看懂核心概念与图解）') + '</b>' +
            '<div style="font-size:12.5px;color:var(--muted);margin-top:2px">读完一段随手点「✅ 读懂了」或「🔴 上课盯紧」，标红段落会自动进入你的《课堂听讲雷达卡》。</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            (cid === 'english' ? '<button type="button" class="ed-btn ed-btn-sm" id="prepToggleAllZh">' + (readShowAllZh ? '切回纯英文点译' : '🌐 展开全部中文') + '</button>' : '') +
            '<button type="button" class="ed-btn ed-btn-primary ed-btn-sm" id="prepReadNext">读完了，去做题（第 3 步）→</button>' +
          '</div>' +
        '</div>';

      var cardsHtml = bundle.readings.length ? bundle.readings.map(function (r, idx) {
        var st = draft.readChecks[r.id] || '';
        var note = draft.readNotes[r.id] || '';
        var bodyHtml = '';
        if (r.kind === 'en-sentences') {
          bodyHtml = '<div class="prep-sent-list">' + r.sentences.map(function (s, si) {
            return '<div class="prep-sent-row' + (readShowAllZh ? ' show-zh' : '') + '">' +
              '<div class="prep-sent-en"><span class="prep-sent-no">' + (si + 1) + '</span><span>' + s.en + '</span><button type="button" class="prep-zh-btn" data-stog>译</button></div>' +
              (s.zh ? '<div class="prep-sent-zh">' + s.zh + '</div>' : '') +
            '</div>';
          }).join('') + '</div>';
        } else if (r.kind === 'en-bi') {
          bodyHtml = '<div class="prep-bi-read' + (readShowAllZh ? ' show-zh' : '') + '">' +
            '<div class="prep-bi-en-block">' + r.enHtml + '</div>' +
            (r.zhHtml ? '<button type="button" class="prep-zh-inline-btn" data-btog>' + (readShowAllZh ? '🙈 收起本段中文译文' : '👁️ 卡壳了？点击核对本段中文精译') + '</button><div class="prep-bi-zh-block">' + r.zhHtml + '</div>' : '') +
          '</div>';
        } else if (r.kind === 'en-model') {
          bodyHtml = '<div class="prep-theory-body">' + r.html + '</div>';
        } else if (r.kind === 'concept') {
          bodyHtml = '<div class="prep-bi-read show-zh">' +
            '<div class="prep-bi-en-block">' + r.enHtml + '</div>' +
            (r.zhHtml ? '<div class="prep-bi-zh-block" style="display:block">' + r.zhHtml + '</div>' : '') +
            (r.extraHtml || '') +
          '</div>';
        } else {
          bodyHtml = '<div class="prep-theory-body ed-prose">' + r.parts.join('') + '</div>';
        }

        return '<article class="prep-read-card' + (st === 'ok' ? ' is-ok' : (st === 'watch' ? ' is-watch' : '')) + '" data-rid="' + esc(r.id) + '">' +
          '<div class="prep-read-head">' +
            '<div><span class="ed-badge">' + esc(r.badge) + '</span> <b class="prep-read-title">' + (idx + 1) + '. ' + esc(r.title) + '</b></div>' +
            '<div class="prep-read-acts">' +
              '<button type="button" class="prep-st-btn' + (st === 'ok' ? ' active-ok' : '') + '" data-rchk="' + esc(r.id) + '" data-val="ok">✅ 读懂了</button>' +
              '<button type="button" class="prep-st-btn' + (st === 'watch' ? ' active-watch' : '') + '" data-rchk="' + esc(r.id) + '" data-val="watch">🔴 上课盯紧</button>' +
            '</div>' +
          '</div>' +
          bodyHtml +
          '<div class="prep-read-note-row">' +
            '<input type="text" class="prep-in" maxlength="600" data-rnote="' + esc(r.id) + '" placeholder="顺手记一句预读疑问（如：这句话为什么用 would？/ 哪一步没看懂）…" value="' + esc(note) + '">' +
          '</div>' +
        '</article>';
      }).join('') : '<div class="ed-card">本周无独立原文段落，直接进入「第 3 步：提前做一遍」。</div>';

      stage.innerHTML = banner + '<div class="prep-read-list">' + cardsHtml + '</div>';
      applyKatex(stage);

      var togAll = stage.querySelector('#prepToggleAllZh');
      if (togAll) togAll.addEventListener('click', function () {
        readShowAllZh = !readShowAllZh;
        renderStep2(stage);
      });
      stage.querySelector('#prepReadNext').addEventListener('click', function () {
        activeStep = 3;
        scheduleSave(false);
        paint();
      });
      stage.querySelectorAll('[data-stog]').forEach(function (b) {
        b.addEventListener('click', function () { b.closest('.prep-sent-row').classList.toggle('show-zh'); });
      });
      stage.querySelectorAll('[data-btog]').forEach(function (b) {
        b.addEventListener('click', function () {
          var box = b.closest('.prep-bi-read');
          var on = box.classList.toggle('show-zh');
          b.textContent = on ? '🙈 收起本段中文译文' : '👁️ 卡壳了？点击核对本段中文精译';
        });
      });
      stage.querySelectorAll('[data-rchk]').forEach(function (b) {
        b.addEventListener('click', function () {
          var rid = b.getAttribute('data-rchk');
          var val = b.getAttribute('data-val');
          draft.readChecks[rid] = (draft.readChecks[rid] === val) ? '' : val;
          scheduleSave(false);
          paint();
        });
      });
      stage.querySelectorAll('[data-rnote]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          draft.readNotes[inp.getAttribute('data-rnote')] = inp.value;
          scheduleSave(false);
        });
      });
    }

    /* ---------- Step 3: 桌面双栏「锁答案提前做一遍」 ---------- */
    function renderStep3(stage) {
      if (!bundle.items.length) {
        stage.innerHTML = '<div class="ed-card">本周暂无可抽取的练习题，可直接前往「多科闭卷刷题」或返回精读笔记。</div>';
        return;
      }

      var filtered = bundle.items.map(function (it, idx) { return { it: it, idx: idx }; }).filter(function (x) {
        var d = draft.items[x.it.id];
        if (itemFilter === 'todo') return !d || !d.status;
        if (itemFilter === 'watch') return d && (d.status === 'unsure' || d.status === 'stuck');
        return true;
      });
      if (activeItemIdx < 0 || activeItemIdx >= bundle.items.length) activeItemIdx = 0;

      let visibleIndex=filtered.findIndex(x=>x.idx===activeItemIdx);
      if(visibleIndex<0&&filtered.length){visibleIndex=0;activeItemIdx=filtered[0].idx;}
      var curItem = bundle.items[activeItemIdx];
      var curDraft = getItemDraft(curItem.id);
      var promptRendered = (cid === 'english' && curItem.blanksCount > 0)
        ? injectInteractiveBlanks(curItem.promptHtml, curDraft.blanks)
        : curItem.promptHtml;

      var navRows = filtered.length ? filtered.map(function (x) {
        var d = draft.items[x.it.id] || {};
        var dot = d.status === 'solved' ? '✅' : (d.status === 'cleared' ? '🎉' : (d.status === 'unsure' ? '🟡' : (d.status === 'stuck' ? '🔴' : (hasUserInput(d) ? '✏️' : '○'))));
        var row = '<button type="button" class="prep-q-nav-btn' + (x.idx === activeItemIdx ? ' active' : '') + '" data-qidx="' + x.it.sourceIndex + '" data-question-id="'+esc(x.it.id)+'">' +
          '<span class="dot">' + dot + '</span>' +
          '<span class="txt"><b>' + esc(x.it.badge) + '</b><small>' + esc(x.it.title) + '</small></span>' +
        '</button>';
        if(cid!=='mathematics'||x.it.kind!=='example'||!x.it.answerHtml)return row;
        return '<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center">'+row+
          '<button type="button" class="ed-btn ed-btn-sm" data-quick-key="'+esc(x.it.id)+'" aria-label="直接看答案 · '+esc(x.it.badge)+'">看答案</button></div>';
      }).join('') : '<div style="padding:14px;font-size:12.5px;color:var(--muted);text-align:center">当前筛选下暂无题目</div>';

      stage.innerHTML =
        '<div class="prep-work-grid">' +
          '<aside class="prep-q-rail">' +
            '<div class="prep-rail-head">' +
              '<b>题目列表（' + bundle.items.length + '）</b>' +
              '<div class="prep-rail-filters">' +
                '<button type="button" class="' + (itemFilter === 'all' ? 'on' : '') + '" data-qfilt="all">全部</button>' +
                '<button type="button" class="' + (itemFilter === 'todo' ? 'on' : '') + '" data-qfilt="todo">未评</button>' +
                '<button type="button" class="' + (itemFilter === 'watch' ? 'on' : '') + '" data-qfilt="watch">🔴 卡壳</button>' +
              '</div>' +
            '</div>' +
            '<div class="prep-q-rail-list">' + navRows + '</div>' +
          '</aside>' +

          '<section class="prep-q-main">' +
            '<div class="prep-q-card">' +
              '<div class="prep-q-meta">' +
                '<div><span class="ed-badge ed-badge-gold">' + esc(curItem.badge) + '</span>' +
                  (curItem.section ? ' <span class="prep-sec-chip">' + esc(curItem.section) + '</span>' : '') +
                  (curItem.tag ? ' <span class="prep-sec-chip">' + esc(curItem.tag) + '</span>' : '') +
                '</div>' +
                '<div style="display:flex;gap:6px">' +
                  '<button type="button" class="ed-btn ed-btn-sm" id="prepPrevQ"' + (visibleIndex <= 0 ? ' disabled' : '') + '>← 上一题</button>' +
                  '<button type="button" class="ed-btn ed-btn-sm" id="prepNextQ"' + (visibleIndex < 0 || visibleIndex >= filtered.length - 1 ? ' disabled' : '') + '>下一题 →</button>' +
                '</div>' +
              '</div>' +

              '<div class="prep-prompt-box ed-prose" id="prepPromptBox">' + promptRendered + '</div>' +

              (cid==='mathematics'&&curItem.kind==='example'&&curItem.answerHtml?
                '<button type="button" class="ed-btn ed-btn-sm" data-quick-key="'+esc(curItem.id)+'">直接看答案 ↓</button>':'')+
              renderSubjectPad(curItem, curDraft) +

              '<div class="prep-eval-bar">' +
                '<button type="button" class="ed-btn ' + (curDraft.revealed ? '' : 'ed-btn-primary') + '" id="prepToggleAns">' +
                  (curDraft.revealed ? '🙈 收起参考答案' : '核对中英参考答案') +
                '</button>' +
                '<div class="prep-rate-group">' +
                  '<span style="font-size:12px;color:var(--muted)">做完自评：</span>' +
                  '<button type="button" class="prep-st-btn' + (curDraft.status === 'solved' ? ' active-ok' : '') + '" data-rate="solved">✅ 独立做出</button>' +
                  '<button type="button" class="prep-st-btn' + (curDraft.status === 'unsure' ? ' active-unsure' : '') + '" data-rate="unsure">🟡 半懂卡壳</button>' +
                  '<button type="button" class="prep-st-btn' + (curDraft.status === 'stuck' ? ' active-watch' : '') + '" data-rate="stuck">🔴 不会·进雷达</button>' +
                '</div>' +
              '</div>' +

              '<div class="prep-stuck-row">' +
                '<input type="text" class="prep-in" id="prepStuckNote" maxlength="500" placeholder="卡壳备忘（选填）：记下你哪一步卡住了，明天上课直接听老师讲这一步…" value="' + esc(curDraft.stuckNote || '') + '">' +
                '<button type="button" class="ed-btn ed-btn-sm ed-btn-gold" id="prepPushMistake" style="white-space:nowrap">➕ 收入错题本</button>' +
              '</div>' +

              '<div class="prep-ans-box ed-prose' + (curDraft.revealed ? ' open' : '') + '" id="prepAnsBox">' +
                '<div class="prep-ans-head">📖 官方原书解答与采分点（请先对照自己的草稿找差异）</div>' +
                '<div class="prep-ans-body">' + curItem.answerHtml + '</div>' +
              '</div>' +
            '</div>' +
          '</section>' +
        '</div>';

      applyKatex(stage);

      const rail=stage.querySelector('.prep-q-rail-list'),current=rail?.querySelector('[data-question-id].active');
      if(current){
        const box=rail.scrollHeight>rail.clientHeight?rail:rail.parentElement;
        const y=current.getBoundingClientRect().top-box.getBoundingClientRect().top;
        if(y+current.offsetHeight>box.clientHeight)box.scrollTop=Math.max(0,y-box.clientHeight*.35);
      }else if(!filtered.length){
        const pane=stage.querySelector('.prep-work-grid > section');
        if(pane)pane.innerHTML='<p class="ed-card">当前筛选没有题目。切回「全部」继续学习。</p>';
      }
      /* 绑定左侧切题与筛选 */
      stage.querySelectorAll('[data-quick-key]').forEach(b=>b.addEventListener('click',()=>{
        const i=bundle.items.findIndex(it=>it.id===b.dataset.quickKey);
        if(i<0)return;
        activeItemIdx=i;
        if(curItem.id!==b.dataset.quickKey)renderStep3(stage);
        const toggle=stage.querySelector('#prepToggleAns');
        if(!stage.querySelector('#prepAnsBox.open'))toggle?.click();
        const target=stage.querySelector('#prepToggleAns');
        target?.focus({preventScroll:true});
        target?.scrollIntoView({block:'center'});
      }));
      stage.querySelectorAll('[data-qidx]').forEach(function (b) {
        b.addEventListener('click', function () {
          activeItemIdx = bundle.items.findIndex(it=>it.id===b.dataset.questionId);
          scheduleSave(false);
          renderStep3(stage);
        });
      });
      stage.querySelectorAll('[data-qfilt]').forEach(function (b) {
        b.addEventListener('click', function () {
          itemFilter = b.getAttribute('data-qfilt');
          renderStep3(stage);
        });
      });
      var prevB = stage.querySelector('#prepPrevQ');
      var nextB = stage.querySelector('#prepNextQ');
      if (prevB) prevB.addEventListener('click', function () { if (visibleIndex>0) { activeItemIdx=filtered[visibleIndex-1].idx; scheduleSave(false); renderStep3(stage); } });
      if (nextB) nextB.addEventListener('click', function () { if (visibleIndex>=0&&visibleIndex<filtered.length-1) { activeItemIdx=filtered[visibleIndex+1].idx; scheduleSave(false); renderStep3(stage); } });

      /* 绑定英语行内填空 input */
      stage.querySelectorAll('.prep-blank-in').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var bi = Number(inp.getAttribute('data-bidx'));
          if (!Array.isArray(curDraft.blanks)) curDraft.blanks = [];
          curDraft.blanks[bi] = inp.value;
          scheduleSave(false);
        });
      });

      /* 绑定主答案框 */
      var mainTa = stage.querySelector('#prepAnsMain');
      if (mainTa) {
        mainTa.addEventListener('input', function () {
          curDraft.answer = mainTa.value;
          var wcEl = stage.querySelector('#prepEnWc');
          if (wcEl) wcEl.textContent = '词数：' + countWords(mainTa.value) + ' words';
          scheduleSave(false);
        });
      }

      /* 绑定英语学术短语插入 */
      stage.querySelectorAll('[data-echip]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (!mainTa) return;
          var txt = btn.getAttribute('data-echip');
          var s = mainTa.selectionStart || mainTa.value.length;
          mainTa.value = mainTa.value.slice(0, s) + txt + mainTa.value.slice(mainTa.selectionEnd || s);
          mainTa.focus();
          mainTa.dispatchEvent(new Event('input'));
        });
      });

      /* 绑定会计借贷分录格 */
      if (cid === 'accounting' && stage.querySelector('[data-jrow]')) {
        var syncJournal = function () {
          var jRows = [];
          var drS = 0, crS = 0;
          stage.querySelectorAll('[data-jrow]').forEach(function (rowEl) {
            var r = {
              drAcct: (rowEl.querySelector('[data-jf="drAcct"]') || {}).value || '',
              drAmt: (rowEl.querySelector('[data-jf="drAmt"]') || {}).value || '',
              crAcct: (rowEl.querySelector('[data-jf="crAcct"]') || {}).value || '',
              crAmt: (rowEl.querySelector('[data-jf="crAmt"]') || {}).value || ''
            };
            drS += parseNum(r.drAmt);
            crS += parseNum(r.crAmt);
            jRows.push(r);
          });
          curDraft.journal = jRows;
          var bal = stage.querySelector('#prepAccBal');
          if (bal) {
            var d = Math.round((drS - crS) * 100) / 100;
            bal.innerHTML = (drS === 0 && crS === 0)
              ? '<span class="prep-bal-idle">填入金额后自动校验借贷平衡</span>'
              : (d === 0
                ? '<span class="prep-bal-ok">✅ 借贷平衡（Dr = Cr = ' + drS.toLocaleString() + '）</span>'
                : '<span class="prep-bal-err">⚠️ 借贷不平：Dr ' + drS.toLocaleString() + ' vs Cr ' + crS.toLocaleString() + '（差额 ' + Math.abs(d).toLocaleString() + '）</span>');
          }
          scheduleSave(false);
        };
        stage.querySelectorAll('[data-jf]').forEach(function (inp) { inp.addEventListener('input', syncJournal); });
        var addJr = stage.querySelector('#prepAddJRow');
        if (addJr) addJr.addEventListener('click', function () {
          if (!Array.isArray(curDraft.journal) || !curDraft.journal.length) {
            curDraft.journal = [{ drAcct: '', drAmt: '', crAcct: '', crAmt: '' }, { drAcct: '', drAmt: '', crAcct: '', crAmt: '' }];
          }
          if (curDraft.journal.length>=16) { api.toast('每道题最多保存 16 行分录'); return; }
          curDraft.journal.push({ drAcct: '', drAmt: '', crAcct: '', crAmt: '' });
          scheduleSave(false);
          renderStep3(stage);
        });
        stage.querySelectorAll('[data-jdel]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var ri = Number(btn.getAttribute('data-jdel'));
            if (Array.isArray(curDraft.journal) && curDraft.journal.length > 1) {
              curDraft.journal.splice(ri, 1);
              scheduleSave(false);
              renderStep3(stage);
            }
          });
        });
      }

      /* 绑定经济学三步得分链 */
      if (cid === 'economics') {
        var eSh = stage.querySelector('#prepEcoShift');
        var eEq = stage.querySelector('#prepEcoEq');
        var eRe = stage.querySelector('#prepEcoReason');
        var syncEco = function () {
          curDraft.econ = { shift: eSh ? eSh.value : '', eq: eEq ? eEq.value : '', reason: eRe ? eRe.value : '' };
          scheduleSave(false);
        };
        [eSh, eEq, eRe].forEach(function (el) { if (el) el.addEventListener('input', syncEco); });
      }

      /* 绑定数学草稿板 + 符号快捷插入 */
      if (cid === 'mathematics') {
        var mF = stage.querySelector('#prepMathFormula');
        var mS = stage.querySelector('#prepMathSteps');
        var mA = stage.querySelector('#prepMathFinal');
        var lastMathTarget = mS || mF;
        [mF, mS, mA].forEach(function (el) {
          if (!el) return;
          el.addEventListener('focus', function () { lastMathTarget = el; });
          el.addEventListener('input', function () {
            curDraft.math = { formula: mF ? mF.value : '', steps: mS ? mS.value : '', final: mA ? mA.value : '' };
            scheduleSave(false);
          });
        });
        stage.querySelectorAll('[data-sym]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (!lastMathTarget) return;
            var sym = btn.getAttribute('data-sym');
            var s = lastMathTarget.selectionStart ?? lastMathTarget.value.length;
            const next=lastMathTarget.value.slice(0,s)+sym+lastMathTarget.value.slice(lastMathTarget.selectionEnd??s);
            if (next.length>lastMathTarget.maxLength) { api.toast('已达到本栏的字数上限'); return; }
            lastMathTarget.value=next;
            lastMathTarget.focus();
            lastMathTarget.dispatchEvent(new Event('input'));
          });
        });
      }

      /* 绑定计算机公式板 */
      if (cid === 'computing') {
        var cF = stage.querySelector('#prepCompFormula');
        var cS = stage.querySelector('#prepCompSteps');
        [cF, cS].forEach(function (el) {
          if (!el) return;
          el.addEventListener('input', function () {
            curDraft.comp = { formula: cF ? cF.value : '', steps: cS ? cS.value : '' };
            scheduleSave(false);
          });
        });
        stage.querySelectorAll('[data-cfn]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (!cF) return;
            var fn = btn.getAttribute('data-cfn');
            var s = cF.selectionStart || cF.value.length;
            cF.value = cF.value.slice(0, s) + fn + cF.value.slice(cF.selectionEnd || s);
            cF.focus();
            cF.dispatchEvent(new Event('input'));
          });
        });
      }

      /* 绑定解锁答案 / 三态自评 / 卡壳备忘 / 收入错题本 */
      stage.querySelector('#prepToggleAns').addEventListener('click', function () {
        curDraft.revealed = !curDraft.revealed;
        scheduleSave(false);
        renderStep3(stage);
      });
      stage.querySelectorAll('[data-rate]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var v = btn.getAttribute('data-rate');
          curDraft.status = (curDraft.status === v) ? '' : v;
          scheduleSave(true);
          paint();
        });
      });
      var snInp = stage.querySelector('#prepStuckNote');
      if (snInp) snInp.addEventListener('input', function () {
        curDraft.stuckNote = snInp.value;
        scheduleSave(false);
      });
      stage.querySelector('#prepPushMistake').addEventListener('click', async function () {
        try {
          await api.saveMistake({
            course: cid,
            term: term.id,
            week: String(week.num),
            topic: curItem.badge + ' · ' + curItem.title.slice(0, 60),
            errorTag: '课前预习卡壳',
            prompt: stripTags(curItem.promptHtml).slice(0, 1200),
            myAnswer: formatMyDraftSummary(cid, curDraft).slice(0, 1000) || '（预习未填）',
            correctAnswer: window.LioraAnswers.forReview(curItem.answerHtml),
            note: curDraft.stuckNote || '课前预习标红待复习',
            sourceHref: '#/c/' + cid + '/' + term.id + '/' + week.num + '?mode=prep&question=' + encodeURIComponent(curItem.id)
          });
          api.toast('已带着你的预习草稿收入「全科错题本」✓');
        } catch (e) {
          api.toast('收录失败：' + (e.message || '请稍后重试'));
        }
      });
    }

    /* ---------- Step 4: 课堂听讲雷达卡（带进教室版） ---------- */
    function renderStep4(stage, sum) {
      var watchReads = bundle.readings.filter(function (r) { return draft.readChecks[r.id] === 'watch'; });
      var watchItems = bundle.items.map(function (it, idx) { return { it: it, idx: idx, d: draft.items[it.id] || {} }; })
        .filter(function (x) { return x.d.status === 'stuck' || x.d.status === 'unsure'; });
      var draftedItems = bundle.items.map(function (it, idx) { return { it: it, idx: idx, d: draft.items[it.id] || {} }; })
        .filter(function (x) { return hasUserInput(x.d) || x.d.status; });

      var watchHtml = '';
      if (!watchReads.length && !watchItems.length) {
        watchHtml = '<div class="prep-empty-ok">还没有标记的疑问。可回到预读和练习，把没有把握的地方加入这里。</div>';
      } else {
        watchHtml =
          watchReads.map(function (r) {
            return '<div class="prep-radar-item is-watch">' +
              '<div class="prep-radar-head"><div><span class="ed-badge ed-badge-red">🔴 原文必盯</span> <b>' + esc(r.title) + '</b></div>' +
                '<button type="button" class="ed-btn ed-btn-sm ed-btn-primary" data-clear-read="' + esc(r.id) + '">🎉 课上已听懂</button></div>' +
              (draft.readNotes[r.id] ? '<div class="prep-radar-note">我的疑问：' + esc(draft.readNotes[r.id]) + '</div>' : '') +
            '</div>';
          }).join('') +
          watchItems.map(function (x) {
            var myAns = formatMyDraftSummary(cid, x.d);
            return '<div class="prep-radar-item ' + (x.d.status === 'stuck' ? 'is-watch' : 'is-unsure') + '">' +
              '<div class="prep-radar-head">' +
                '<div><span class="ed-badge ' + (x.d.status === 'stuck' ? 'ed-badge-red' : 'ed-badge-gold') + '">' + (x.d.status === 'stuck' ? '🔴 完全不会' : '🟡 半懂卡壳') + '</span> <b>' + esc(x.it.badge) + ' · ' + esc(x.it.title) + '</b></div>' +
                '<div style="display:flex;gap:6px">' +
                  '<button type="button" class="ed-btn ed-btn-sm" data-jump-q="' + x.idx + '">回题面</button>' +
                  '<button type="button" class="ed-btn ed-btn-sm ed-btn-primary" data-clear-q="' + esc(x.it.id) + '">🎉 课上已听懂</button>' +
                '</div>' +
              '</div>' +
              (x.d.stuckNote ? '<div class="prep-radar-note">⚠️ 卡壳点：' + esc(x.d.stuckNote) + '</div>' : '') +
              (myAns ? '<pre class="prep-radar-draft">' + esc(myAns) + '</pre>' : '') +
            '</div>';
          }).join('');
      }

      var cheatsHtml = draftedItems.length ? draftedItems.map(function (x) {
        var myAns = formatMyDraftSummary(cid, x.d);
        var stLbl = x.d.status === 'solved' ? '✅ 独立做出' : (x.d.status === 'cleared' ? '🎉 课上已消化' : (x.d.status === 'unsure' ? '🟡 半懂' : (x.d.status === 'stuck' ? '🔴 待听讲' : '✏️ 已作答')));
        return '<div class="prep-cheat-row">' +
          '<div class="prep-cheat-head"><b>' + esc(x.it.badge) + '</b><span>' + esc(x.it.title.slice(0, 48)) + '</span><span class="prep-cheat-st">' + stLbl + '</span></div>' +
          (myAns ? '<pre class="prep-radar-draft">' + esc(myAns) + '</pre>' : '<div style="font-size:12px;color:var(--muted)">（仅标记了自评，未填文字草稿）</div>') +
        '</div>';
      }).join('') : '<p style="color:var(--muted);font-size:13.5px;margin:0">还没有预习作答记录。去「第 3 步」写下你的答案后，这里会自动生成一屏速览，老师上课点名直接看！</p>';

      stage.innerHTML =
        '<div class="prep-stat-row" style="margin-bottom:14px">' +
          '<div class="prep-stat-box"><b>' + sum.doneRead + '/' + sum.totalRead + '</b><span>原文已预读</span></div>' +
          '<div class="prep-stat-box"><b>' + sum.solved + '</b><span>✅ 独立做出</span></div>' +
          '<div class="prep-stat-box"><b>' + (sum.unsure + sum.stuck) + '</b><span>🔴 上课必盯题</span></div>' +
          '<div class="prep-stat-box"><b>' + sum.cleared + '</b><span>🎉 课上已消化</span></div>' +
        '</div>' +
        '<div class="prep-radar-grid">' +
          '<div class="ed-card" style="border-top:4px solid #b83232">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
              '<h3 style="margin:0;font-family:var(--serif);color:var(--navy-900)">课堂重点核对清单</h3>' +
              '<button type="button" class="ed-btn ed-btn-sm" onclick="window.print()">🖨️ 打印带进教室</button>' +
            '</div>' +
            watchHtml +
          '</div>' +
          '<div class="ed-card" style="border-top:4px solid var(--navy-800)">' +
            '<h3 style="margin:0 0 10px;font-family:var(--serif);color:var(--navy-900)">📝 我的预习答案速览（老师点名直接看）</h3>' +
            cheatsHtml +
          '</div>' +
        '</div>';

      stage.querySelectorAll('[data-clear-read]').forEach(function (b) {
        b.addEventListener('click', function () {
          draft.readChecks[b.getAttribute('data-clear-read')] = 'cleared';
          scheduleSave(true);
          api.toast('🎉 课上已消化，继续盯下一条！');
          paint();
        });
      });
      stage.querySelectorAll('[data-clear-q]').forEach(function (b) {
        b.addEventListener('click', function () {
          var qid = b.getAttribute('data-clear-q');
          getItemDraft(qid).status = 'cleared';
          scheduleSave(true);
          api.toast('🎉 已标为「课上已听懂」');
          paint();
        });
      });
      stage.querySelectorAll('[data-jump-q]').forEach(function (b) {
        b.addEventListener('click', function () {
          activeItemIdx = Number(b.getAttribute('data-jump-q'));
          activeStep = 3;
          scheduleSave(false);
          paint();
        });
      });
    }

    paint();
    function destroy() {
      stopTimer();
      window.removeEventListener('liora:sync',onSync);
      ctx.page?.signal.removeEventListener('abort',destroy);
      window.removeEventListener('hashchange',destroy);
    }
    if (ctx.page) ctx.page.signal.addEventListener('abort',destroy,{once:true});
    else window.addEventListener('hashchange',destroy);
    return {destroy};
  }

  window.LioraPreClassStudio = {
    render: render,
    computeSummary,
    extractBundle: extractBundle
  };
})();
