/* =====================================================================
   Automated journey playback (brief §7). Demo → Journeys → Play.
   The player drives the REAL screens like a presenter: a visible cursor
   moves to each control, clicks, types, opens menus, switches profile
   through the Demo menu and moves between the web, iPhone and iPad pages
   (a resume token in sessionStorage continues the journey on the next page).
   Controls: Pause / Resume, speed, Stop, Replay. Each step waits for its
   screen; if a control is not found the player stops with a clear message
   (Retry / Skip / Stop) — it never skips silently.
   Data: Play starts from the seeded starting point (reset); the presenter's
   own data is kept and can be restored at the end.
   Journey scripts: js/widgets/journeys.js (O.player.define).
   ===================================================================== */
(function (O) {
  'use strict';
  var KEY = 'ossc-player', SNAP = 'ossc-player-snapshot';
  var JOURNEYS = {}, ORDER = [];
  var st = null, bar = null, cursor = null, waiters = [];

  function ss(k, v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || 'null'); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  var PACE = 0.85; /* overall playback pace: 0.85 = 15% slower than the original timing, at every speed setting */
  function dur(ms) { return Math.round(ms / (((st && st.speed) || 1) * PACE)); }
  function visible(el) { if (!el || !el.isConnected) return false; var r = el.getBoundingClientRect(); var cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; }
  function page() { return /mobile\.html/.test(location.pathname) ? 'mobile' : /tablet\.html/.test(location.pathname) ? 'tablet' : 'web'; }

  /* ---------- Finding controls ---------- */
  var CLICKABLE = 'button, a, label, summary, .option, .hd-item, .chip, [data-ai-act], [data-ai-chip], [role="button"], .m-list > a, .persona';
  function find(t) {
    if (!t) return null;
    if (t.nodeType === 1) return visible(t) ? t : null;
    if (typeof t === 'string') { var all = Array.prototype.slice.call(document.querySelectorAll(t)); return all.find(visible) || null; }
    var root = t.within ? document.querySelector(t.within) : document;
    if (!root) return null;
    var cands = Array.prototype.slice.call(root.querySelectorAll(t.sel || CLICKABLE)).filter(visible);
    var want = String(t.text).toLowerCase();
    var exact = cands.filter(function (el) { return (el.innerText || el.textContent || '').trim().toLowerCase() === want; });
    if (exact.length) return exact[exact.length - 1 + (t.first ? 1 - exact.length : 0)];
    var part = cands.filter(function (el) { return (el.innerText || el.textContent || '').toLowerCase().indexOf(want) > -1; });
    /* prefer the innermost match */
    part = part.filter(function (el) { return !part.some(function (o) { return o !== el && el.contains(o); }); });
    return part.length ? (t.first ? part[0] : part[part.length - 1]) : null;
  }
  function describe(t) { return typeof t === 'string' ? t : t.nodeType === 1 ? (t.getAttribute('data-k') || t.tagName.toLowerCase()) : '"' + t.text + '"'; }
  /* something is still happening on screen: integration simulation, AI typing or streaming, AI agent steps */
  function busy() { return !!document.querySelector('.ai-live') || !!document.querySelector('.modal-backdrop .sim') || !!document.querySelector('.ai-typing') || !!document.querySelector('.ai-streaming') || !!document.querySelector('.ai-steps li.active'); }
  async function idle(max) { var t0 = Date.now(); while (busy() && Date.now() - t0 < (max || 15000)) { await sleep(120); await held(); } }
  async function wait(t, ms) {
    var t0 = Date.now(), limit = ms || 12000, el;
    for (;;) {
      await held(); if (!st) throw stopErr();
      await idle();
      el = find(t);
      if (el) return el;
      if (Date.now() - t0 > limit) throw new Error('Could not find ' + describe(t) + ' on this screen (' + location.hash + ').');
      await sleep(150);
    }
  }
  function stopErr() { var e = new Error('stopped'); e.stopped = true; return e; }

  /* ---------- Cursor ---------- */
  function ensureCursor() {
    if (cursor && cursor.isConnected) return cursor;
    cursor = document.createElement('div'); cursor.className = 'player-cursor';
    cursor.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2l15 9.5-6.6 1.3 3.9 7.6-2.9 1.5-3.9-7.6L4 19z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    var p = ss(KEY + '-xy') || { x: innerWidth / 2, y: innerHeight / 2 };
    cursor.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
    document.body.appendChild(cursor); return cursor;
  }
  async function moveTo(el) {
    var r = el.getBoundingClientRect();
    if (r.top < 60 || r.bottom > innerHeight - 90) { el.scrollIntoView({ block: 'center', behavior: 'auto' }); await sleep(dur(250)); r = el.getBoundingClientRect(); }
    await dodge(el); r = el.getBoundingClientRect();
    var c = ensureCursor(), x = Math.round(r.left + Math.min(r.width / 2, 40)), y = Math.round(r.top + r.height / 2);
    c.style.transitionDuration = dur(650) + 'ms';
    c.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    ss(KEY + '-xy', { x: x, y: y });
    await sleep(dur(700));
  }
  /* the target must never sit under the Demo dock: scroll it clear, else move the dock to the other side */
  function overlaps(a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
  async function dodge(el) {
    if (!bar || !bar.isConnected || bar.contains(el) || el.closest('.demo-drawer')) return;
    bar.classList.remove('aside');
    var r = el.getBoundingClientRect(), d = bar.getBoundingClientRect();
    if (!overlaps(r, d)) return;
    var before = r.top; window.scrollBy(0, r.bottom - d.top + 24); await sleep(dur(200)); r = el.getBoundingClientRect();
    if (r.top === before || overlaps(r, bar.getBoundingClientRect())) bar.classList.add('aside');
  }
  function ripple() {
    var c = ensureCursor(), r = document.createElement('span'); r.className = 'player-ripple';
    var m = /translate\((-?\d+)px,\s*(-?\d+)px\)/.exec(c.style.transform) || [0, 0, 0];
    r.style.left = m[1] + 'px'; r.style.top = m[2] + 'px'; document.body.appendChild(r); setTimeout(function () { r.remove(); }, 600);
  }

  /* the Demo pill: inside the player dock while a journey plays */
  function fab() { return document.querySelector('.player-dock .pl-demo') ? '.player-dock .pl-demo' : '.demo-fab'; }
  /* ---------- Actions used by the journey scripts ---------- */
  var P = {
    sleep: function (ms) { return sleep(dur(ms)); },
    find: find, wait: wait, idle: idle,
    click: async function (t, o) {
      o = o || {};
      var el = await wait(t, o.timeout);
      await moveTo(el); ripple(); await sleep(dur(180));
      if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) { if (o.check === false ? el.checked : !el.checked) el.click(); }
      else el.click();
      await sleep(dur(o.after || 450)); await idle();
      return el;
    },
    /* Type into a field, letter by letter */
    type: async function (t, text, o) {
      o = o || {};
      var el = await wait(t, o.timeout); await moveTo(el); ripple();
      el.focus(); el.value = '';
      var per = Math.max(8, dur(o.fast ? 12 : 38));
      if (el.type === 'date') { el.value = text; el.dispatchEvent(new Event('input', { bubbles: true })); } /* a date can only be set whole */
      else for (var i = 0; i < text.length; i++) { await held(); el.value += text[i]; el.dispatchEvent(new Event('input', { bubbles: true })); await sleep(per); }
      el.dispatchEvent(new Event('change', { bubbles: true }));
      if (o.enter) { var f = el.closest('form'); if (f) f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }
      await sleep(dur(300)); return el;
    },
    choose: async function (t, value) {
      var el = await wait(t); await moveTo(el); ripple();
      var opt = Array.prototype.slice.call(el.options).find(function (o) { return o.value === value || o.textContent.trim() === value; });
      el.value = opt ? opt.value : value; el.dispatchEvent(new Event('change', { bubbles: true }));
      await sleep(dur(500)); await idle(); return el;
    },
    /* Open a screen through the menu when it has a link there; otherwise by address */
    go: async function (hash, label) {
      var link = label ? find({ text: label, sel: '.app-nav a, .site-nav a, nav a, .m-tabbar a, .tabs a' }) : null;
      if (!link) link = Array.prototype.slice.call(document.querySelectorAll('.app-nav a, .site-nav a, nav a')).find(function (a) { return a.getAttribute('href') === hash && visible(a); });
      if (link) { await moveTo(link); ripple(); await sleep(dur(150)); link.click(); }
      else location.hash = hash;
      await sleep(dur(650)); await idle();
    },
    /* Switch profile through the Demo menu, like the presenter */
    as: async function (id, o) {
      o = o || {};
      if (!document.querySelector('.demo-drawer')) await P.click(fab(), { after: 300 });
      var tab = find('[data-demo-tab="personas"]'); if (tab && !tab.classList.contains('active')) await P.click(tab, { after: 250 });
      await P.click('[data-persona="' + (id || 'guest') + '"]', { after: 700 });
      if (o.biz || o.org) O.store.update(function (s) { if (o.biz) s.session.businessId = o.biz; if (o.org) s.session.orgId = o.org; });
      if (O.demobar) O.demobar.close();
      await sleep(dur(400));
    },
    /* Demo menu → Time & data action */
    demo: async function (sel) {
      if (!document.querySelector('.demo-drawer')) await P.click(fab(), { after: 300 });
      var tab = find('[data-demo-tab="time"]'); if (tab && !tab.classList.contains('active')) await P.click(tab, { after: 250 });
      await P.click(sel, { after: 700 });
      if (O.demobar) O.demobar.close();
    },
    /* Move to another device page: the journey continues there */
    device: async function (url) {
      st.i += 1; st.next = true; save();
      await sleep(dur(400));
      location.href = url;
      await new Promise(function () {}); /* this page is being replaced */
    },
    /* Fill required fields that are still empty, with demo values */
    fillRequired: async function (scope) {
      /* look the next empty required field up afresh each time: filling one can re-draw the form */
      var done = {};
      for (var n = 0; n < 40; n++) {
        var root = document.querySelector(scope || '.view'); if (!root) break;
        var f = Array.prototype.slice.call(root.querySelectorAll('.field')).find(function (x) {
          if (!visible(x) || !x.querySelector('.req')) return false;
          var multi = x.querySelector('[data-multi]'), el = x.querySelector('input:not([type=checkbox]):not([readonly]), textarea, select');
          var key = (multi || el || {}).getAttribute ? ((multi || el).getAttribute('data-k') || (x.querySelector('label') || {}).textContent) : '';
          if (done[key]) return false;
          if (multi) return !multi.querySelector('input:checked');
          return el && !el.disabled && !String(el.value).trim();
        });
        if (!f) break;
        var multi = f.querySelector('[data-multi]'), el = f.querySelector('input:not([type=checkbox]):not([readonly]), textarea, select');
        done[(multi || el).getAttribute('data-k') || (f.querySelector('label') || {}).textContent] = 1;
        if (multi) { await P.click(multi.querySelector('input')); continue; }
        if (el.tagName === 'SELECT') { await P.choose(el, (el.options[1] || {}).value); continue; }
        var mn = el.min !== '' && el.min != null ? +el.min : null, mx = el.max !== '' && el.max != null ? +el.max : null, num = mn != null ? Math.max(mn, 100) : 100;
        if (mx != null && num > mx) num = mx;
        var v = el.type === 'number' ? String(num) : el.type === 'date' ? '2027-01-15' : el.type === 'email' ? 'investor@example.com' : el.type === 'tel' ? '+977 9800000000' : 'Demo entry for the presentation';
        await P.type(el, v, { fast: true });
        await sleep(dur(450)); /* let the form save and re-draw */
      }
      await sleep(dur(600));
    },
    note: function (text) { caption(text); }
  };

  /* ---------- Run state ---------- */
  function save() { ss(KEY, st ? { id: st.id, i: st.i, speed: st.speed, next: !!st.next, chain: !!st.chain } : null); }
  /* Chapters (hydropower journey): a chapter builds its own starting data, so it also plays on its own */
  function prepare(j) { if (j && j.prepare) O.store.update(function (s) { j.prepare(s); }, { action: 'Journey ' + j.id + ' starting data' }); }
  var pauseResolve = null;
  async function held() { while (st && st.paused) await new Promise(function (r) { pauseResolve = r; setTimeout(r, 400); }); }

  /* ---------- Player dock: the controls live inside the Demo pill (brief 2 §27–29) ----------
     Minimised (default): Demo · Play/Pause · step x/n · expand chevron.
     Expanded: journey, step x of n, progress, the list of done / current / pending steps, speed, Stop,
     Replay — and Retry / Skip / Stop when a step fails (the dock opens itself then).
     Minimising never interrupts playback; switching profile keeps the session. */
  var lastExtra = '';
  function expanded() { return !!ss(KEY + '-open'); }
  function caption(extra) {
    if (!st) return;
    if (extra !== undefined) lastExtra = extra || '';
    var j = JOURNEYS[st.id], n = j.steps.length, i = Math.min(st.i, n - 1), cur = j.steps[i] || {};
    ensureBar();
    bar.classList.toggle('open', expanded());
    bar.classList.toggle('paused', !!st.paused);
    var pct = Math.round(st.i / n * 100);
    bar.querySelector('[data-pl-mini-step]').textContent = j.id + ' · ' + Math.min(st.i + 1, n) + '/' + n;
    bar.querySelectorAll('[data-pl-pause]').forEach(function (b) { b.innerHTML = O.icon(st.paused ? 'play' : 'pause', 'ic-sm') + (b.classList.contains('pl-icon') ? '' : (st.paused ? 'Resume' : 'Pause')); b.title = st.paused ? 'Resume' : 'Pause'; });
    bar.querySelector('[data-pl-toggle]').innerHTML = O.icon(expanded() ? 'chevron-down' : 'chevron-up', 'ic-sm');
    bar.querySelector('[data-pl-toggle]').title = expanded() ? 'Minimise' : 'Show journey details';
    bar.querySelectorAll('.pl-prog span').forEach(function (x) { x.style.width = pct + '%'; });
    var panel = bar.querySelector('.pl-panel');
    panel.querySelector('[data-pl-title]').textContent = 'Journey ' + j.id + ': ' + j.title;
    panel.querySelector('[data-pl-step]').textContent = 'Step ' + Math.min(st.i + 1, n) + ' of ' + n + (st.paused ? ' · paused' : '') + ' — ' + (lastExtra || cur.say || '');
    panel.querySelector('[data-pl-speed]').textContent = st.speed + '×';
    var ol = panel.querySelector('.pl-steps');
    ol.innerHTML = j.steps.map(function (x, k) { return '<li class="' + (k < st.i ? 'done' : k === st.i ? 'cur' : '') + '">' + O.icon(k < st.i ? 'circle-check' : k === st.i ? 'circle-play' : 'circle', 'ic-sm') + '<span>' + O.esc(x.say || 'Step ' + (k + 1)) + '</span></li>'; }).join('');
    if (expanded()) { var c = ol.querySelector('li.cur'); if (c) ol.scrollTop = Math.max(0, c.offsetTop - ol.clientHeight / 2); }
  }
  function ensureBar() {
    if (bar && bar.isConnected) return bar;
    document.body.classList.add('demo-playing');
    bar = document.createElement('div'); bar.className = 'player-dock';
    bar.innerHTML = '<div class="pl-panel"><div class="pl-head"><span class="pl-live">' + O.icon('circle-play', 'ic-sm') + '</span><div class="grow"><b data-pl-title></b><div data-pl-step class="text-xs"></div></div></div>' +
        '<div class="pl-prog"><span></span></div><ol class="pl-steps"></ol><div data-pl-msg></div>' +
        '<div class="pl-ctrl"><button class="pl-btn" data-pl-pause></button><button class="pl-btn" data-pl-speed title="Playback speed"></button><button class="pl-btn" data-pl-replay-now title="Start the journey again">' + O.icon('rotate-ccw', 'ic-sm') + 'Replay</button><span class="grow"></span><button class="pl-btn pl-stop" data-pl-stop>' + O.icon('square', 'ic-sm') + 'Stop</button></div></div>' +
      '<div class="pl-pill"><button class="pl-demo" data-open-demobar title="Demo menu"><span class="dot"></span>Demo</button><button class="pl-icon" data-pl-pause></button><span class="pl-mini" data-pl-mini-step></span><button class="pl-icon" data-pl-toggle></button><div class="pl-prog"><span></span></div></div>';
    document.body.appendChild(bar);
    return bar;
  }
  function removeUi() { if (bar) bar.remove(); bar = null; if (cursor) cursor.remove(); cursor = null; document.body.classList.remove('demo-playing'); }

  async function run() {
    var j = JOURNEYS[st.id];
    while (st && st.i < j.steps.length) {
      await held(); if (!st) return;
      save(); caption();
      try { await j.steps[st.i].run(P, O); }
      catch (e) {
        if (!st || e.stopped) return;
        var choice = await problem(e.message || String(e));
        if (choice === 'retry') continue;
        if (choice === 'stop') return finish('stopped');
      }
      if (!st) return;
      st.i++;
      await sleep(dur(500));
    }
    if (st) finish('done');
  }
  function problem(msg) {
    return new Promise(function (resolve) {
      ss(KEY + '-open', true); caption();
      bar.classList.add('error');
      var box = bar.querySelector('[data-pl-msg]');
      box.innerHTML = '<div class="pl-err">' + O.icon('triangle-alert', 'ic-sm') + '<span class="grow"><b>Step ' + (st.i + 1) + ' could not finish.</b> ' + O.esc(msg) + '</span><div class="row gap-1"><button class="pl-btn" data-pl-r="retry">Retry</button><button class="pl-btn" data-pl-r="skip">Skip step</button><button class="pl-btn" data-pl-r="stop">Stop</button></div></div>';
      O.on(box, 'click', '[data-pl-r]', function (e, b) { box.innerHTML = ''; bar.classList.remove('error'); resolve(b.getAttribute('data-pl-r')); });
    });
  }
  function finish(how) {
    var j = JOURNEYS[st.id], id = st.id, chain = st.chain;
    st = null; save(); ss(KEY + '-xy', null);
    if (how === 'done' && chain && j.next && JOURNEYS[j.next]) { removeUi(); O.ui.toast('Chapter ' + id + ' finished', 'Next: ' + JOURNEYS[j.next].title, 'ok'); setTimeout(function () { start(j.next, { replay: true, chain: true, keep: true }); }, 900); return; }
    removeUi();
    var snap = ss(SNAP);
    var m = O.ui.modal({ title: how === 'done' ? 'Journey ' + id + ' finished' : 'Journey ' + id + ' stopped', body:
      '<p>' + (how === 'done' ? 'The journey ran on the real screens. Its results are in the demo data now: ' + O.esc(j.outcome || '') : 'The journey was stopped. What it did so far is in the demo data.') + '</p>' +
      (snap ? '<p class="text-sm text-muted">Your data from before the journey is kept. Restore it, or keep the journey\'s results to show them.</p>' : ''),
      foot: (snap ? '<button class="btn btn-ghost" data-pl-restore>' + O.icon('history') + 'Restore my previous data</button>' : '') + '<button class="btn btn-secondary" data-pl-replay>' + O.icon('rotate-ccw') + 'Replay</button>' + (how === 'done' && j.next && JOURNEYS[j.next] ? '<button class="btn btn-secondary" data-pl-next>' + O.icon('skip-forward') + 'Next chapter (' + j.next + ')</button>' : '') + '<button class="btn btn-primary" data-close>Keep results</button>' });
    O.on(m.el, 'click', '[data-pl-next]', function () { m.close(); start(j.next, { replay: true }); });
    O.on(m.el, 'click', '[data-pl-replay]', function () { m.close(); start(id, { replay: true }); });
    O.on(m.el, 'click', '[data-pl-restore]', function () { m.close(); restore(); });
  }
  function restore() {
    var snap = ss(SNAP); if (!snap) return;
    /* one update replaces the data, so a connected shared file follows too */
    O.store.update(function (s) { Object.keys(s).forEach(function (k) { delete s[k]; }); Object.assign(s, JSON.parse(JSON.stringify(snap))); });
    ss(SNAP, null);
    O.ui.toast('Previous data restored', 'The demo is back to where you were before the journey.', 'ok');
    location.hash = '#/home'; O.router.refresh();
  }

  function start(id, o) {
    o = o || {};
    var j = JOURNEYS[id]; if (!j) return;
    var shared = O.datafile && O.datafile.info().status === 'connected';
    var go = function () {
      if (!ss(SNAP)) ss(SNAP, O.store.get());
      if (O.demobar) O.demobar.close();
      /* a chained chapter continues from the data the previous chapter left; it only moves the demo clock on */
      if (o.keep) { if (j.jump) O.store.update(function (s) { j.jump(s); }, { action: 'Journey ' + j.id + ' time jump' }); }
      else { O.store.reset(); prepare(j); }
      st = { id: id, i: 0, speed: (ss(KEY + '-speed') || 1), paused: false, chain: !!o.chain };
      ss(KEY + '-open', null);
      save();
      var url = j.start === 'mobile' ? 'mobile.html#/app' : j.start === 'tablet' ? 'tablet.html#/app' : 'index.html#/home';
      if (page() !== (j.start || 'web')) { location.href = url; return; }
      location.hash = '#/home';
      setTimeout(run, 600);
    };
    if (o.replay) return go();
    var m = O.ui.modal({ title: (o.chain ? 'Play all chapters from ' : 'Play journey ') + id + ': ' + j.title, body: '<p class="text-sm">' + O.esc(j.summary || '') + '</p>' +
      O.ui.alert('info', 'Starts from the demo\'s starting data', 'The demo data is reset to the starting point so the journey runs the same every time. Your current data is kept — you can restore it at the end.' + (shared ? ' A shared data file is connected: every connected browser follows the journey live.' : '')) +
      (o.chain ? '<p class="text-sm"><b>All chapters:</b> they play one after the other; each continues from the data the previous one left.</p>' : '') +
      '<p class="text-xs text-muted mt-2">' + j.steps.length + ' steps · The controls sit in the Demo pill at the bottom left: Play/Pause, and the arrow for the steps, speed, Replay and Stop.</p>',
      foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-pl-go>' + O.icon('play') + 'Play</button>' });
    O.on(m.el, 'click', '[data-pl-go]', function () { m.close(); go(); });
  }

  document.addEventListener('click', function (e) {
    if (!st) return;
    if (e.target.closest('.player-dock [data-open-demobar]') && expanded()) { ss(KEY + '-open', null); caption(); return; }
    if (e.target.closest('[data-pl-pause]')) { st.paused = !st.paused; caption(''); if (!st.paused && pauseResolve) pauseResolve(); }
    else if (e.target.closest('[data-pl-toggle]')) { ss(KEY + '-open', expanded() ? null : true); caption(); }
    else if (e.target.closest('[data-pl-speed]')) { st.speed = st.speed >= 4 ? 1 : st.speed * 2; ss(KEY + '-speed', st.speed); save(); caption(); }
    else if (e.target.closest('[data-pl-replay-now]')) { var rid = st.id; st = null; save(); removeUi(); start(rid, { replay: true }); }
    else if (e.target.closest('[data-pl-stop]')) { if (confirm('Stop the journey here?')) finish('stopped'); }
  }, true);

  O.player = {
    define: function (j) { if (!JOURNEYS[j.id]) ORDER.push(j.id); JOURNEYS[j.id] = j; },
    list: function () { return ORDER.map(function (id) { return JOURNEYS[id]; }); },
    play: start,
    running: function () { return !!st; },
    P: P,
    /* test hook: run a journey without the confirmation and at a given speed */
    _run: function (id, speed, chain) { ss(SNAP, ss(SNAP) || O.store.get()); ss(KEY + '-open', null); O.store.reset(); prepare(JOURNEYS[id]); st = { id: id, i: 0, speed: speed || 4, paused: false, chain: !!chain }; save(); location.hash = '#/home'; return sleep(500).then(run); }
  };

  /* Continue a journey after moving to another page */
  function resume() {
    var r = ss(KEY); if (!r || !JOURNEYS[r.id]) return;
    st = { id: r.id, i: r.i, speed: r.speed || 1, paused: false, chain: !!r.chain };
    setTimeout(run, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(resume, 50); }); else setTimeout(resume, 50);
})(window.OSSC);
