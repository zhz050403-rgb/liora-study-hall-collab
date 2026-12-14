/* Liora 个人学习中心 · 统一数据与 AI 客户端（零依赖） */
(function () {
  'use strict';

  var cache = {
    study: null,
    handbooks: null,
    glossary: null,
    examPacks: null,
    videosExtra: null,
    wishlist: null
  };

  function toast(msg) {
    var el = document.getElementById('lh-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'lh-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.style.display = 'none'; }, 3200);
  }

  const sync = window.LioraSession;
  let loading, confirmedDuringRead, generation = 0;
  async function apiGet(path) { return sync.request(path); }
  async function apiPost(path, body) {
    try {
      const result = await sync.write('study',() => sync.post(path,body || {}));
      generation++;
      cache.study = null;
      sync.status('write','已同步');
      return result;
    } catch (e) {
      sync.status('write','保存失败',true);
      toast('保存失败，保留页面并重试。' + e.message);
      throw e;
    }
  }
  function localDrafts() {
    const records = {};
    for (const k of sync.slots()) {
      if (k !== 'state' && k !== 'daily' && !k.startsWith('annotation:')) records[k] = sync.pending(k).patch;
    }
    return records;
  }
  function mergeDraft(a,b) {
    const obj = {...a,...b};
    for (const field of ['readNotes','readChecks','items']) {
      obj[field] = {...a?.[field],...b?.[field]};
    }
    return obj;
  }
  function withPending(st) {
    const copies = {...st.prepDrafts};
    for (const [k,patch] of Object.entries(localDrafts())) copies[k] = mergeDraft(copies[k],patch);
    const daily = sync.pending('daily').patch;
    const dailyFocus = daily.entries ? {day:daily.day,items:daily.entries} : st.dailyFocus;
    return {...st,dailyFocus,prepDrafts:copies};
  }
  async function loadStudy(force) {
    if (!force && cache.study) return withPending(cache.study);
    if (!loading) {
      // A slow read can arrive after a save has already removed its local
      // queue entry. Include confirmations received during this exact read.
      const reading=new Map();
      confirmedDuringRead=reading;
      loading = (async () => {
        let start=generation;
        let data=await apiGet('/__api/study');
        if (start!==generation) {
          start=generation;
          data=await apiGet('/__api/study');
        }
        for (const [slot,ack] of reading) {
          if (data.updatedAt>ack.updatedAt) continue;
          if (ack.dailyFocus) data.dailyFocus=ack.dailyFocus;
          if (ack.record) (data.prepDrafts||={})[slot]=ack.record;
        }
        if (start===generation) cache.study=data;
        sync.status('read','已同步');
        return data;
      })().catch(() => {
        sync.status('read','读取失败',true);
        return {...(cache.study || {mistakes:[],annotations:[],grades:[],flashcards:{},dailyFocus:{day:'',items:[]},focusSessions:[],prepDrafts:{}}),unavailable:true};
      }).finally(() => { loading = null; confirmedDuringRead=null; });
    }
    return withPending(await loading);
  }
  window.addEventListener('liora:saved',e => {
    if (e.detail.slot.startsWith('annotation:')) {
      generation++;
      cache.study=null;
      return;
    }
    if (e.detail.data.dailyFocus || e.detail.data.record) {
      confirmedDuringRead?.set(e.detail.slot,e.detail.data);
    }
    if (e.detail.data.dailyFocus) {
      if (cache.study) cache.study.dailyFocus = e.detail.data.dailyFocus;
    }
    if (!e.detail.data.record) return;
    if (cache.study) {
      cache.study.prepDrafts ||= {};
      cache.study.prepDrafts[e.detail.slot] = e.detail.data.record;
    }
  });
  window.addEventListener('storage',e=>{
    if (e.key===sync.prefix+'wrote:study') {
      generation++;
      cache.study=null;
    }
  });
  function savePrep(key, patch, immediate) {
    sync.stage(key,patch,immediate);
  }
  function getLocalPrep(key) {
    const drafts = localDrafts();
    return key ? drafts[key] || null : drafts;
  }


  async function loadJsonChunk(key, url) {
    if (cache[key]) return cache[key];
    var r = await fetch(url, { credentials: 'same-origin' });
    if (!r.ok) throw new Error('加载数据失败：' + url);
    cache[key] = await r.json();
    return cache[key];
  }

  async function saveMistake(payload) {
    var res = await apiPost('/__api/study/mistakes', payload);
    cache.study = null;
    return res;
  }

  async function saveAnnotation(payload) {
    const result=await sync.saveAnnotation(payload);
    generation++;
    cache.study=null;
    return result;
  }

  async function saveFocus(payload) {
    var res = await apiPost('/__api/study/focus', payload);
    cache.study = null;
    return res;
  }

  async function saveGrade(payload) {
    var res = await apiPost('/__api/study/grades', payload);
    cache.study = null;
    return res;
  }

  async function saveFlashcard(termId, status) {
    var res = await apiPost('/__api/study/flashcards', { termId: termId, status: status });
    cache.study = null;
    return res;
  }

  async function importBackup(jsonObj) {
    var res = await apiPost('/__api/backup/import', jsonObj);
    cache.study = null;
    return res;
  }

  /* 统一 AI 调用：严格校验权限；仅管理员或已开通 AI 权限账号可调用 */
  async function askAI(opts) {
    var boot = window.__CLOUD_BOOT__ || {};
    var hasAiPerm = !boot.role || boot.role === 'admin' || !!(boot.perms && boot.perms.ai) || !!boot.hasAiPerm || !!boot.canAI;
    if (!hasAiPerm) {
      throw new Error('AI 伴学功能需管理员授权开通（请联系管理员在后台开启你的 AI 权限）。');
    }
    var question = String(opts.question || '').trim();
    var mode = opts.mode || 'socratic';
    var context = opts.context || '';
    var history = opts.history || [];
    var onDelta = opts.onDelta || function () {};

    var useServer = false;
    try {
      var info = await apiGet('/api/ai-info');
      if (info && info.ready) useServer = true;
    } catch (e) {}

    if (useServer) {
      var r = await fetch('/__api/ai/chat', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question, mode: mode, context: context, history: history })
      });
      var ct = r.headers.get('content-type') || '';
      if (ct.indexOf('text/event-stream') >= 0 && r.body) {
        var reader = r.body.getReader();
        var dec = new TextDecoder('utf-8');
        var buf = '';
        var full = '';
        while (true) {
          var step = await reader.read();
          if (step.done) break;
          buf += dec.decode(step.value, { stream: true });
          var idx;
          while ((idx = buf.indexOf('\n')) >= 0) {
            var line = buf.slice(0, idx).trim();
            buf = buf.slice(idx + 1);
            if (!line.startsWith('data:')) continue;
            var raw = line.slice(5).trim();
            if (!raw || raw === '[DONE]') continue;
            try {
              var j = JSON.parse(raw);
              var delta = j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content;
              if (delta) { full += delta; onDelta(delta); }
            } catch (e) {}
          }
        }
        return full;
      }
      var errJ = await r.json().catch(function () { return {}; });
      throw new Error(errJ.error || '服务端 AI 调用失败');
    }

    if (window.cloudLLM && typeof window.cloudLLM.stream === 'function') {
      var modeHint = mode === 'direct'
        ? '请直接给出清晰定义、完整分步解答与避坑提醒。'
        : mode === 'grade'
          ? '请先逐题批改并指出错误类型，然后在末尾输出 ```grade-json\n{"course":"accounting","title":"...","score":8,"maxScore":10,"sourceType":"ai_estimate","weakPoints":[],"errorTags":[],"summary":"..."}\n```。'
          : '请用苏格拉底式引导，先定位学生卡点再拆解。';
      var sys = '你是 UNSW 预科学生的私人学习伴学助手。术语保留英文并附中文解释。' + modeHint +
        (context ? '\n当前学习页面上下文：' + context.slice(0, 1200) : '');
      var msgs = [{ role: 'system', content: sys }]
        .concat(history.slice(-6))
        .concat([{ role: 'user', content: question }]);
      return await window.cloudLLM.stream(msgs, { onDelta: onDelta });
    }

    throw new Error('AI 伴学权限已开启，但管理员尚未在后台配置大模型 API 密钥（填入后刷新即可对话）。');
  }

  function parseGradeBlock(text) {
    var m = String(text || '').match(/```grade-json\s*([\s\S]*?)```/i);
    if (!m) return null;
    try {
      var obj = JSON.parse(m[1].trim());
      if (obj && obj.course && obj.title && Number.isFinite(Number(obj.score)) && Number.isFinite(Number(obj.maxScore))) {
        return obj;
      }
    } catch (e) {}
    return null;
  }

  window.LioraStudyApi = {
    toast: toast,
    loadStudy: loadStudy,
    loadHandbooks: function () { return loadJsonChunk('handbooks', '/data-chunks/handbooks.json?v=20261209-v21'); },
    loadGlossary: function () { return loadJsonChunk('glossary', '/data-chunks/glossary.json?v=20261212-v32'); },
    loadExamPacks: function () { return loadJsonChunk('examPacks', '/data-chunks/exam-packs.json?v=20261212-v34'); },
    loadVideosExtra: function () { return loadJsonChunk('videosExtra', '/data-chunks/videos-extra.json?v=20261122-v2'); },
    loadWishlist: function () { return loadJsonChunk('wishlist', '/data-chunks/wishlist-books.json?v=20261122-v2'); },
    saveMistake: saveMistake,
    saveAnnotation: saveAnnotation,
    saveFocus: saveFocus,
    saveGrade: saveGrade,
    saveFlashcard: saveFlashcard,
    savePrep: savePrep,
    getLocalPrep: getLocalPrep,
    importBackup: importBackup,
    askAI: askAI,
    parseGradeBlock: parseGradeBlock
  };
})();
