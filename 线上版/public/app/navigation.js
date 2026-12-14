// The lesson renders and records progress immediately. The address bar can lag
// behind when a browser limits same-document navigation during a burst.
(function () {
  'use strict';
  const address=()=>location.hash||'#/';
  const changes=[], writes=[];
  let page,render,timer;
  const now=()=>performance.now();
  function trim(times) {
    while (times.length && now()-times[0]>11000) times.shift();
  }
  function note(list) {
    trim(list);
    list.push(now());
  }
  function hot() {
    trim(changes);trim(writes);
    return changes.length+writes.length>=135;
  }
  function sync(owner) {
    if (!owner.current() || owner.url===owner.address) return;
    trim(writes);
    const push=owner.pending;
    // Reserve room for week switches and browser back/forward. Count across
    // both readers, including remounts and programmatic changes.
    if (writes.length>=(push?72:55) || changes.length+writes.length>=165) {
      timer=setTimeout(()=>sync(owner),600);
      return;
    }
    try {
      if (push) history.pushState(null,'',owner.url);
      else history.replaceState(history.state,'',owner.url);
      note(writes);
      owner.address=address();
      if (owner.address===owner.url) {
        owner.pending=false;
        return;
      }
    } catch (error) {
      if (error.name!=='SecurityError') throw error;
    }
    // Some engines just ignore the update. A newer navigation cancels this.
    timer=setTimeout(()=>sync(owner),1000);
  }
  function enter(hash) {
    clearTimeout(timer);
    page?.controller.abort();
    const controller=new AbortController();
    let opening=true;
    const current={
      controller,signal:controller.signal,hash,url:hash,address:address(),
      pending:hash!==address(),
      current:()=>current===page && current.address===address() && !controller.signal.aborted,
      position(link) {
        const first=opening;
        opening=false;
        if (!current.current() || current.url===link) return;
        clearTimeout(timer);
        current.url=link;
        const burst=changes.length>=5 && now()-changes[changes.length-5]<1200;
        if (first || current.pending || burst) timer=setTimeout(()=>sync(current),250);
        else sync(current);
      }
    };
    page=current;
    if (current.pending) timer=setTimeout(()=>sync(current),250);
    render(current);
  }
  function go(target) {
    if (!target?.startsWith('#/')) return;
    const hash=new URL(target,location.href).hash;
    if (page?.current() && hash===page.url) return;
    const before=address();
    if (hash!==before && !hot()) {
      try { location.hash=hash; } catch (e) { if (e.name!=='SecurityError') throw e; }
      if (address()!==before) return; // Normal path via native hashchange.
    }
    // A select can change visibly even when WebKit silently drops the hash.
    // Render the intended route now, then commit only the latest address.
    enter(hash);
  }
  function start(handler) {
    render=handler;
    // Mobile browsers freeze timers in background tabs.
    document.addEventListener('visibilitychange',()=>{
      if (document.hidden && page?.current()) {
        clearTimeout(timer);
        sync(page);
      }
    });
    window.addEventListener('hashchange',event=>{
      if (event.newURL && event.newURL!==location.href) return;
      if (page?.pending && page.current()) return;
      note(changes);
      enter(address());
    });
    document.addEventListener('click',event=>{
      if (event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey) return;
      const a=event.target.closest?.('a[href^="#/"]');
      if (!a || a.target || a.hasAttribute('download')) return;
      const to=a.getAttribute('href');
      if (to.startsWith('#/c/') || ['#/','#/courses','#/extra'].includes(to)) {
        event.preventDefault();
        go(to);
      }
    });
    enter(address());
  }
  window.LioraNav={start,go,retry(){enter(page.hash);}};
})();
