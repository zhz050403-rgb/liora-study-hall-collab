/* 同账号分区恢复。后端签名绑定备份、模式、分区和预览时的版本。 */
window.LioraBackup = {
  install(root) {
    const sync = window.LioraSession;
    const q = selector => root.querySelector(selector);
    const toast = window.LioraStudyApi.toast;
    const file = q('#lhRestore');
    const info = q('#lhRestoreInfo');
    function ready() {
      sync.check();
      if (sync.slots().length) throw new Error('还有待上传的记录，请先完成同步');
    }
    q('#lhExport').onclick = async () => {
      try {
        ready();
        const data = await sync.request('/__api/backup/export');
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
        link.download = 'liora-' + data.exportedAt.slice(0,10) + '.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href),2000);
      } catch (e) { toast(e.message); }
    };
    const dialog = document.createElement('dialog');
    dialog.id = 'lhRestoreDialog';
    dialog.innerHTML = '<h2>恢复学习记录</h2><p id="lhOrigin"></p>' +
      '<label>恢复范围 <select id="lhPart"><option value="state">课程打卡和上次位置</option><option value="study">预习、批注、错题、闪卡、专注和成绩</option></select></label>' +
      '<label>遇到同一条记录 <select id="lhStrategy"><option value="merge">合并，保留当前记录</option><option value="replace">覆盖整个分区，含备份中没有的记录</option></select></label>' +
      '<p id="lhCounts" role="status"></p><p id="lhRestoreError" role="alert"></p>' +
      '<div><button class="lh-btn" id="lhCancel">取消</button> <button class="lh-btn lh-btn-primary" id="lhCommit">确认恢复</button> ' +
      '<button class="lh-btn" id="lhUndo" hidden>撤回本次恢复</button></div>';
    document.body.appendChild(dialog);
    const el = id => dialog.querySelector('#lh'+id);
    const part = el('Part'), strategy = el('Strategy'), commit = el('Commit'), cancel = el('Cancel'), undo = el('Undo');
    const report = e => el('RestoreError').textContent = e.message;
    const send = body => sync.post('/__api/backup/import',body);
    let backup, preview, result, version = 0, busy = false;
    function finish() {
      if (busy) return;
      dialog.close();
      version++;
      backup = preview = null;
      if (result) {
        sync.put(sync.prefix+'restored',String(Date.now()));
        location.reload();
      }
    }
    dialog.oncancel = e => { e.preventDefault(); finish(); };
    cancel.onclick = finish;
    function busyMode(on) {
      busy = on;
      part.disabled = strategy.disabled = commit.disabled = on || !!result;
      undo.disabled = cancel.disabled = on;
    }
    async function show() {
      const token = ++version;
      preview = null;
      commit.disabled = true;
      el('RestoreError').textContent = '';
      el('Counts').textContent = '正在检查分区与版本…';
      try {
        ready();
        const view = await send({mode:'preview',backup,part:part.value,strategy:strategy.value});
        if (token !== version) return;
        preview = view;
        el('Counts').textContent = '当前 → 恢复后\n' + Object.keys(view.before).map(k =>
          k + '  ' + view.before[k] + ' → ' + view.after[k]).join('\n') +
          (strategy.value === 'merge' ? '\n重名记录以当前版本为准。' : '\n覆盖将移除该分区中备份未包含的内容。');
        commit.disabled = false;
      } catch (e) {
        if (token === version) { el('Counts').textContent = '未执行恢复'; report(e); }
      }
    }
    part.onchange = strategy.onchange = show;
    file.onchange = async () => {
      const input = file.files[0];
      file.value = '';
      if (!input) return;
      try {
        ready();
        if (input.size > 52*1024*1024) throw new Error('文件过大，请检查备份来源');
        const data = JSON.parse(await input.text());
        if (data?.schema !== 2 || data.uid !== sync.uid || !data.study || !data.state || !data.signatures) {
          throw new Error('账号不符或版本不兼容，未写入。请保留原文件。');
        }
        backup = data;
        info.textContent = '';
        strategy.value = 'merge';
        el('Origin').textContent = '当前账号 · ' + String(data.exportedAt).slice(0,10) + ' 的备份。每次只恢复一个分区。';
        dialog.showModal();
        await show();
      } catch (e) { info.textContent = e instanceof SyntaxError ? '文件格式无效，未写入。' : e.message; }
    };
    function apply(data,kind,view) {
      return sync.write(part.value,() => {
        ready();
        return send({mode:'commit',backup:data,part:part.value,strategy:kind,confirm:true,base:view.base,proof:view.proof});
      });
    }
    commit.onclick = async () => {
      if (busy || !preview) return;
      if (strategy.value === 'replace' && !confirm('确认覆盖所选分区？请先保管好现有备份。')) return;
      busyMode(true);
      try {
        result = await apply(backup,strategy.value,preview);
        el('Counts').textContent = '已恢复所选分区。可在离开此窗口前撤回。';
        cancel.textContent = '完成并刷新';
        commit.hidden = true;
        undo.hidden = false;
        el('RestoreError').textContent = '';
      } catch(e) { await show(); report(e); }
      finally { busyMode(false); if (!preview) commit.disabled = true; }
    };
    undo.onclick = async () => {
      if (!result || busy) return;
      busyMode(true);
      try {
        const view = await send({mode:'preview',backup:result.undo,part:part.value,strategy:'replace'});
        if (view.base !== result.updatedAt) throw new Error('记录版本已变化，未撤回。请刷新核对。');
        await apply(result.undo,'replace',view);
        undo.style.display = 'none';
        el('Counts').textContent = '本次恢复已撤回。';
        el('RestoreError').textContent = '';
      } catch(e) { report(e); }
      finally { busyMode(false); }
    };
  }
};
