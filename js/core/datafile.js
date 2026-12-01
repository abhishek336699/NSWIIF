/* =====================================================================
   Shared demo data file — a JSON file used as a temporary database
   (brief §2). Chrome and Edge can read and write a file the presenter
   picks (File System Access API), so two browsers on the same computer
   connected to the same file share one set of demo data:
   a message sent as NSWIIF Manager in Chrome appears for the Investor in Edge.

   File: { format:'ossc-demo', seedVersion, rev, savedAt, savedBy, state }
   - Every change made here (O.store.update) is written to the file.
   - Each connected window checks the file about once a second and takes
     newer data (O.store.adopt → screens refresh as 'remote').
   - Safe for two writers: before writing, the file is read again. If the
     other browser wrote in between, our changes (the store's mutator
     functions) are re-applied on top of its data, then saved as rev + 1.
   - 'session' (who is signed in here) is never written to the file.
   Without a connected file the demo works exactly as before (this browser only).
   ===================================================================== */
(function (O) {
  'use strict';
  var supported = !!(window.showOpenFilePicker && window.showSaveFilePicker && window.indexedDB);
  var IDB = 'ossc-demo', ST = 'handles', KEY = 'datafile', LOCK = 'ossc-datafile';
  var POLL_MS = 1000;
  var TYPES = [{ description: 'NSWIIF demo data', accept: { 'application/json': ['.json'] } }];

  var handle = null, status = supported ? 'off' : 'unsupported', message = '';
  var lastJson = '', rev = 0, lastMod = 0, lastSync = 0, lastBy = '', pending = [], timer = null, poller = null, busy = false;
  var listeners = [];

  function browserName() { var u = navigator.userAgent; return /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : 'browser'; }
  function who() { var p = O.persona && O.persona(); return (p ? p.name : 'Public visitor') + ' in ' + browserName(); }
  function notify() { listeners.slice().forEach(function (fn) { try { fn(api.info()); } catch (e) { console.error(e); } }); chip(); }
  function setStatus(st, msg) { status = st; message = msg || ''; notify(); }

  /* ---------- IndexedDB: remember the file between page loads ---------- */
  function idb(mode, fn) {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(IDB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST); };
      r.onerror = function () { rej(r.error); };
      r.onsuccess = function () {
        var db = r.result, tx = db.transaction(ST, mode), q = fn(tx.objectStore(ST));
        tx.oncomplete = function () { db.close(); res(q && q.result); };
        tx.onerror = function () { db.close(); rej(tx.error); };
      };
    });
  }
  function keepHandle(h) { return idb('readwrite', function (st) { return h ? st.put(h, KEY) : st.delete(KEY); }); }
  function storedHandle() { return idb('readonly', function (st) { return st.get(KEY); }); }

  /* ---------- File access ---------- */
  function locked(fn) { return navigator.locks && navigator.locks.request ? navigator.locks.request(LOCK, fn) : fn(); }
  async function readFile() {
    var f = await handle.getFile(), txt = await f.text();
    lastMod = f.lastModified;
    if (!txt.trim()) return null;
    var d; try { d = JSON.parse(txt); } catch (e) { throw new Error('The file is not valid JSON.'); }
    if (!d || d.format !== 'ossc-demo' || !d.state) throw new Error('This is not an NSWIIF demo data file.');
    return d;
  }
  async function writeFile(data, newRev) {
    lastJson = JSON.stringify(data);
    var w = await handle.createWritable();
    await w.write(JSON.stringify({ format: 'ossc-demo', seedVersion: O.SEED_VERSION, rev: newRev, savedAt: new Date().toISOString(), savedBy: who(), state: data }, null, 1));
    await w.close();
    rev = newRev; lastBy = who(); lastSync = Date.now();
    try { lastMod = (await handle.getFile()).lastModified; } catch (e) { /* ignore */ }
  }

  /* ---------- Writing our changes ---------- */
  O.store.onWrite = function (fn, audit) {
    if (status !== 'connected') return;
    pending.push({ fn: fn, audit: audit });
    clearTimeout(timer); timer = setTimeout(flush, 120);
  };
  O.store.onReset = function () {
    if (status !== 'connected') return;
    pending = [];
    locked(async function () { var d = null; try { d = await readFile(); } catch (e) { /* overwrite */ } await writeFile(O.store.shared(), ((d && d.rev) || rev) + 1); })
      .then(notify, fail);
  };

  async function flush() {
    if (status !== 'connected' || !pending.length) return;
    if (busy) { clearTimeout(timer); timer = setTimeout(flush, 150); return; }
    busy = true;
    try {
      await locked(async function () {
        var d = await readFile();
        if (d && d.rev !== rev) {
          /* The other browser saved first: re-apply our changes on top of its data */
          var batch = pending.slice(), base = JSON.parse(JSON.stringify(d.state));
          base.session = JSON.parse(JSON.stringify(O.store.get().session));
          batch.forEach(function (p) { try { O.store.apply(base, p.fn, p.audit); } catch (e) { console.warn('[NSWIIF] a change could not be re-applied to the shared data', e); } });
          delete base.session;
          await writeFile(base, (d.rev || 0) + 1);
          pending.splice(0, batch.length);
          /* Show the merged data here, plus anything changed while we were saving */
          var local = JSON.parse(JSON.stringify(base));
          local.session = JSON.parse(JSON.stringify(O.store.get().session));
          pending.forEach(function (p) { try { O.store.apply(local, p.fn, p.audit); } catch (e) { /* ignore */ } });
          delete local.session;
          O.store.adopt(local, 'remote');
        } else {
          var n = pending.length, data = O.store.shared();
          /* Only this browser's session changed (e.g. profile switch): nothing to share */
          if (!d || JSON.stringify(data) !== lastJson) await writeFile(data, rev + 1);
          pending.splice(0, n);
        }
      });
      if (status === 'connected') notify();
    } catch (e) { fail(e); }
    busy = false;
    if (pending.length && status === 'connected') { clearTimeout(timer); timer = setTimeout(flush, 120); }
  }

  /* ---------- Reading the other browser's changes ---------- */
  async function tick() {
    if (status !== 'connected' || busy || pending.length) return;
    try {
      var f = await handle.getFile();
      if (f.lastModified === lastMod) return;
      var d = await readFile();
      if (!d || busy || pending.length) return;
      if (d.seedVersion !== O.SEED_VERSION) { versionProblem(d); return; }
      if (d.rev !== rev) {
        rev = d.rev; lastBy = d.savedBy || ''; lastSync = Date.now();
        var j = JSON.stringify(d.state);
        if (j !== lastJson) { lastJson = j; O.store.adopt(d.state, 'remote'); }
        notify();
      }
    } catch (e) { fail(e); }
  }
  function startPolling() {
    clearInterval(poller); poller = setInterval(tick, POLL_MS);
  }
  window.addEventListener('focus', function () { tick(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });

  function fail(e) {
    console.warn('[NSWIIF] shared data file:', e);
    if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) setStatus('permission', 'The browser needs your permission again to use the shared data file.');
    else if (e && e.name === 'NotFoundError') setStatus('error', 'The shared data file was moved or deleted. Connect it again.');
    else setStatus('error', (e && e.message) || 'The shared data file could not be read.');
  }
  function versionProblem(d) {
    setStatus('version', (d.seedVersion || '?') < O.SEED_VERSION
      ? 'The shared file was made by an older version of the demo. Re-seed it to continue.'
      : 'The shared file was made by a newer version of the demo. Reload this page (Ctrl+F5) to update it.');
  }

  /* Start using a file: take its data (or start it with ours / a fresh seed) */
  async function attach(h, mode) {
    handle = h; pending = [];
    await locked(async function () {
      var d = null, bad = null;
      try { d = await readFile(); } catch (e) { bad = e; }
      if (mode === 'create' || (!d && !bad)) {
        await writeFile(O.store.shared(), d ? d.rev + 1 : 1);
      } else if (bad) {
        if (!confirm(bad.message + '\n\nReplace its contents with this browser\'s demo data?')) throw bad;
        await writeFile(O.store.shared(), 1);
      } else if (d.seedVersion !== O.SEED_VERSION) {
        rev = d.rev || 0;
        status = 'connected';
        versionProblem(d);
        return;
      } else {
        rev = d.rev || 0; lastBy = d.savedBy || ''; lastSync = Date.now();
        lastJson = JSON.stringify(d.state);
        O.store.adopt(d.state, 'remote');
      }
      status = 'connected';
    });
    await keepHandle(h);
    if (status === 'connected') setStatus('connected');
    startPolling();
  }

  async function pick(kind) {
    if (!supported) { alert('A shared data file needs Chrome or Edge on a computer.'); return; }
    try {
      var h = kind === 'create'
        ? await window.showSaveFilePicker({ suggestedName: 'nswiif-demo-data.json', types: TYPES })
        : (await window.showOpenFilePicker({ types: TYPES, multiple: false }))[0];
      if ((await h.requestPermission({ mode: 'readwrite' })) !== 'granted') { setStatus('off', 'Permission to edit the file was not given.'); return; }
      await attach(h, kind);
      O.ui.toast('Shared data connected', 'This window now reads and writes ' + h.name + '.', 'ok');
    } catch (e) { if (e && e.name === 'AbortError') return; fail(e); }
  }

  var api = {
    supported: supported,
    info: function () { return { status: status, message: message, name: handle ? handle.name : '', rev: rev, lastSync: lastSync, lastBy: lastBy, pending: pending.length }; },
    on: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
    create: function () { return pick('create'); },
    open: function () { return pick('open'); },
    /* Needs a click (browser rule) */
    reconnect: async function () {
      if (!handle) return;
      try {
        if ((await handle.requestPermission({ mode: 'readwrite' })) !== 'granted') return;
        await attach(handle, 'open');
      } catch (e) { fail(e); }
    },
    disconnect: async function () {
      clearInterval(poller); clearTimeout(timer); pending = []; handle = null; rev = 0;
      try { await keepHandle(null); } catch (e) { /* ignore */ }
      setStatus('off');
    },
    syncNow: function () { if (pending.length) return flush(); lastMod = -1; return tick(); },
    /* Replace the shared file's contents with a fresh seed (all connected browsers follow) */
    reseed: async function () {
      if (!handle) return;
      status = 'connected'; pending = [];
      O.store.reset(); /* onReset writes the fresh data to the file */
      startPolling(); notify();
    },
    /* Test hook: use a file handle without the picker (e.g. the browser's private file storage) */
    _attach: function (h, mode) { return attach(h, mode || 'open'); }
  };
  O.datafile = api;

  /* ---------- Small status chip next to the Demo button ---------- */
  function ago(t) { if (!t) return 'not yet'; var s = Math.round((Date.now() - t) / 1000); return s < 5 ? 'just now' : s < 60 ? s + ' s ago' : Math.round(s / 60) + ' min ago'; }
  api.ago = ago;
  function chip() {
    var c = O.$('.df-chip');
    if (status === 'off' || status === 'unsupported') { if (c) c.remove(); return; }
    if (!c) { c = document.createElement('button'); c.className = 'df-chip'; document.body.appendChild(c); }
    c.className = 'df-chip ' + status;
    var label = status === 'connected' ? 'Shared data' : status === 'permission' ? 'Reconnect shared data' : status === 'version' ? 'Shared data: update needed' : 'Shared data problem';
    c.innerHTML = O.icon(status === 'connected' ? 'database' : 'triangle-alert', 'ic-sm') + '<span>' + label + '</span>';
    c.title = status === 'connected' ? 'Reading and writing ' + (handle ? handle.name : '') + ' · rev ' + rev : message;
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.df-chip')) return;
    if (status === 'permission') { api.reconnect(); return; }
    if (O.demobar) O.demobar.open('time');
  });

  /* ---------- On page load: reconnect the remembered file ---------- */
  async function init() {
    if (!supported) return;
    try {
      var h = await storedHandle();
      if (!h) return;
      handle = h;
      var p = await h.queryPermission({ mode: 'readwrite' });
      if (p === 'granted') await attach(h, 'open');
      else setStatus('permission', 'Click to let this page use ' + h.name + ' again.');
    } catch (e) { fail(e); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
  else setTimeout(init, 0);
})(window.OSSC);
