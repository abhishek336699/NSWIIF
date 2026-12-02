/* =====================================================================
   Automated journey playback (brief §7). Demo → Journeys → Play.
   The player drives the REAL screens like a presenter: a visible cursor
   moves to each control, clicks, types, opens menus, switches profile
   through the Demo menu and moves between the web, iPhone and iPad pages
   (a resume token in sessionStorage continues the journey on the next page).
   Controls: Pause / Resume, Previous / Next step, speed (0.5× default),
   Stop, Replay. All delays come from one TIMING table (presenter pace:
   0.5× = twice today's 1× timing), and every wait is pause-aware. After each
   step the player holds for its caption's reading time. Each step waits for its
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
  /* ---------- Central timing (presenter pace) ----------
     Every delay of the player is a TIMING entry (ms at 1×) passed through dur().
     Speeds: 0.5× (default, for a live presentation) · 0.75× · 1× · 2× · 4×. 1× is the
     earlier timing; PACE keeps the earlier 0.85 adjustment. Only the player
     uses these: the application's own speed is unchanged. */
  var SPEEDS = [0.5, 0.75, 1, 2, 4], DEFAULT_SPEED = 0.75, SPEED_KEY = KEY + '-speed3';
  var PACE = 0.85;
  var TIMING = {
    typeChar: 38, typeCharFast: 14,   /* typing, per letter */
    cursorMove: 650, cursorSettle: 700, /* cursor glide, and the pause after it arrives */
    scroll: 520, scrollSettle: 250,   /* page scrolling */
    click: 180, afterClick: 450, typeSettle: 300, choose: 500,
    nav: 650, navLink: 150,           /* screen transitions */
    menu: 300, menuItem: 700,         /* Demo menu and profile switch */
    device: 400,                      /* before moving to the iPhone / iPad page */
    between: 500,                     /* between two steps */
    readPerWord: 260, minHold: 2600, maxHold: 7000 /* holding time on each step, from its caption */
  };
  /* fast-forward (Next): every wait shrinks to at most 0.15 s, enough for the screens and the store to keep up */
  function dur(ms) { if (st && st.turbo) return Math.min(ms, 150); return Math.round(ms / (((st && st.speed) || DEFAULT_SPEED) * PACE)); }
  /* AI text (chat streaming, agent steps, AI form filling) follows the playback speed while a journey plays */
  function aiPace() { if (O.ai) O.ai.pace = st ? 1 / (st.speed || DEFAULT_SPEED) : 1; }
  var skipHold = false, hist = [];
  /* a pause-aware wait: time spent paused does not count; Previous / Stop end it at once */
  async function nap(ms, o) {
    var left = ms;
    while (left > 0 && st) {
      if (st.jump != null) return;
      if (o && o.skippable && skipHold) return;
      if (st.paused) { await held(); continue; }
      var t0 = Date.now(); await sleep(Math.min(left, 100)); left -= Date.now() - t0;
    }
  }
  function jumpErr() { var e = new Error('jump'); e.jump = true; return e; }
  async function gate() { await held(); if (!st) throw stopErr(); if (st.jump != null) throw jumpErr(); }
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
  async function idle(max) { var t0 = Date.now(); while (busy() && Date.now() - t0 < (max || 15000)) { await sleep(120); await held(); if (st && st.jump != null) return; } }
  async function wait(t, ms) {
    var t0 = Date.now(), limit = ms || 12000, el;
    for (;;) {
      await gate();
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
    if (r.top < 60 || r.bottom > innerHeight - 90) { await scrollTo(el, 'center'); r = el.getBoundingClientRect(); }
    await dodge(el); r = el.getBoundingClientRect();
    await gate();
    var c = ensureCursor(), x = Math.round(r.left + Math.min(r.width / 2, 40)), y = Math.round(r.top + r.height / 2);
    c.style.transitionDuration = dur(TIMING.cursorMove) + 'ms';
    c.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    ss(KEY + '-xy', { x: x, y: y });
    await nap(dur(TIMING.cursorSettle));
  }
  /* Smooth, paced scrolling of the element's scroll container (the page, a modal, the iPhone screen) */
  function scrollParent(el) {
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) { var cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 4) return p; }
    return document.scrollingElement || document.documentElement;
  }
  async function scrollTo(el, block) {
    if (!el || !el.isConnected) return;
    var sp = scrollParent(el), isDoc = sp === (document.scrollingElement || document.documentElement);
    var r = el.getBoundingClientRect(), top = isDoc ? 0 : sp.getBoundingClientRect().top, h = isDoc ? innerHeight : sp.clientHeight;
    var off = block === 'start' ? 80 : Math.max(60, (h - Math.min(r.height, h - 120)) / 2);
    var from = sp.scrollTop, to = Math.max(0, Math.min(sp.scrollHeight - sp.clientHeight, from + (r.top - top) - off));
    if (Math.abs(to - from) < 4) return;
    var total = Math.max(1, dur(TIMING.scroll) * Math.min(2, 0.6 + Math.abs(to - from) / 900)), done = 0;
    while (done < total && st) {
      if (st.paused) { await held(); continue; }
      if (st.jump != null) return;
      var t0 = Date.now(); await sleep(16); done += Date.now() - t0;
      var k = Math.min(1, done / total), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      sp.scrollTop = from + (to - from) * e;
    }
    sp.scrollTop = to;
    await nap(dur(TIMING.scrollSettle));
  }
  /* the target must never sit under the Demo dock: scroll it clear, else move the dock to the other side */
  function overlaps(a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
  async function dodge(el) {
    if (!bar || !bar.isConnected || bar.contains(el) || el.closest('.demo-drawer')) return;
    bar.classList.remove('aside');
    var r = el.getBoundingClientRect(), d = bar.getBoundingClientRect();
    if (!overlaps(r, d)) return;
    var before = r.top; await scrollBy(r.bottom - d.top + 24); r = el.getBoundingClientRect();
    if (r.top === before || overlaps(r, bar.getBoundingClientRect())) bar.classList.add('aside');
  }
  /* paced scrolling of the page by dy pixels */
  async function scrollBy(dy) {
    var sp = document.scrollingElement || document.documentElement, from = sp.scrollTop, to = Math.max(0, Math.min(sp.scrollHeight - sp.clientHeight, from + dy));
    if (Math.abs(to - from) < 3) return;
    var total = dur(TIMING.scroll), done = 0;
    while (done < total && st) { if (st.paused) { await held(); continue; } if (st.jump != null) return; var t0 = Date.now(); await sleep(16); done += Date.now() - t0; var k = Math.min(1, done / total), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; sp.scrollTop = from + (to - from) * e; }
    sp.scrollTop = to;
  }
  /* nothing on the page may hide under the Demo pill: scroll it clear, or move the pill aside (Dec 2026) */
  function underPill() {
    if (!bar || !bar.isConnected) return false;
    var d = (bar.querySelector('.pl-pill') || bar).getBoundingClientRect(), pts = [[d.left + 12, d.top + 8], [d.right - 12, d.top + 8], [(d.left + d.right) / 2, (d.top + d.bottom) / 2], [d.left + 12, d.bottom - 8], [d.right - 12, d.bottom - 8]];
    return pts.some(function (p) { return document.elementsFromPoint(p[0], p[1]).some(function (el) { return !bar.contains(el) && !el.classList.contains('player-cursor') && el.closest('.view') && !el.children.length && (el.textContent || '').trim(); }); });
  }
  async function clearView(o) {
    if (!underPill()) return;
    if (o && o.paused) { bar.classList.add('aside'); return; } /* paused: the screen stays exactly as it is; the pill moves */
    var sp = document.scrollingElement || document.documentElement, d = (bar.querySelector('.pl-pill') || bar).getBoundingClientRect();
    if (sp.scrollTop + sp.clientHeight < sp.scrollHeight - 8) { await scrollBy(innerHeight - d.top + 24); if (!underPill()) return; }
    bar.classList.add('aside');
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
    sleep: function (ms) { return nap(dur(ms)); },
    find: find, wait: wait, idle: idle, TIMING: TIMING,
    /* scroll an element into view at presenter pace ('center' or 'start') */
    scrollTo: async function (t, block) { var el = typeof t === 'string' ? document.querySelector(t) : t; if (el) await scrollTo(el, block || 'center'); },
    click: async function (t, o) {
      o = o || {};
      var el = await wait(t, o.timeout);
      await moveTo(el); ripple(); await nap(dur(TIMING.click)); await gate();
      if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) { if (o.check === false ? el.checked : !el.checked) el.click(); }
      else el.click();
      await nap(dur(o.after || TIMING.afterClick)); await idle();
      return el;
    },
    /* Type into a field, letter by letter */
    type: async function (t, text, o) {
      o = o || {};
      var el = await wait(t, o.timeout); await moveTo(el); ripple();
      el.focus(); el.value = '';
      var per = Math.max(8, dur(o.fast ? TIMING.typeCharFast : TIMING.typeChar));
      if (el.type === 'date') { el.value = text; el.dispatchEvent(new Event('input', { bubbles: true })); } /* a date can only be set whole */
      else if (st && st.turbo) { el.value = text; el.dispatchEvent(new Event('input', { bubbles: true })); await sleep(450); /* forms save typed text after 0.4 s */ }
      else for (var i = 0; i < text.length; i++) { await gate(); el.value += text[i]; el.dispatchEvent(new Event('input', { bubbles: true })); await sleep(per); }
      el.dispatchEvent(new Event('change', { bubbles: true }));
      if (o.enter) { var f = el.closest('form'); if (f) f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }
      await nap(dur(TIMING.typeSettle)); return el;
    },
    /* a single choice: a dropdown, or a group of side-by-side options (radio pills) */
    choose: async function (t, value) {
      var el = await wait(t);
      if (el.hasAttribute && el.hasAttribute('data-single')) {
        var rb = Array.prototype.slice.call(el.querySelectorAll('input[type=radio]')).find(function (q) { return q.value === value; }) || el.querySelector('input[type=radio]');
        await moveTo(rb.closest('label') || rb); ripple(); await nap(dur(TIMING.click)); await gate();
        if (!rb.checked) rb.click();
        await nap(dur(TIMING.choose)); await idle(); return el;
      }
      await moveTo(el); ripple(); await gate();
      var all = Array.prototype.slice.call(el.options), opt = all.find(function (o) { return o.value === value || o.textContent.trim() === value; }) || all.find(function (o) { return value && o.value && o.value.indexOf(value) === 0; });
      el.value = opt ? opt.value : value; el.dispatchEvent(new Event('change', { bubbles: true }));
      await nap(dur(TIMING.choose)); await idle(); return el;
    },
    /* Open a screen through the menu when it has a link there; otherwise by address */
    go: async function (hash, label) {
      var link = label ? find({ text: label, sel: '.app-nav a, .site-nav a, nav a, .m-tabbar a, .tabs a' }) : null;
      if (!link) link = Array.prototype.slice.call(document.querySelectorAll('.app-nav a, .site-nav a, nav a')).find(function (a) { return a.getAttribute('href') === hash && visible(a); });
      if (link) { await moveTo(link); ripple(); await nap(dur(TIMING.navLink)); await gate(); link.click(); }
      else { await gate(); location.hash = hash; }
      await nap(dur(TIMING.nav)); await idle();
    },
    /* Switch profile through the Demo menu, like the presenter */
    as: async function (id, o) {
      o = o || {};
      if (!document.querySelector('.demo-drawer')) await P.click(fab(), { after: TIMING.menu });
      var tab = find('[data-demo-tab="personas"]'); if (tab && !tab.classList.contains('active')) await P.click(tab, { after: TIMING.menu });
      await P.click('[data-persona="' + (id || 'guest') + '"]', { after: TIMING.menuItem });
      if (o.biz || o.org) O.store.update(function (s) { if (o.biz) s.session.businessId = o.biz; if (o.org) s.session.orgId = o.org; });
      if (O.demobar) O.demobar.close();
      await nap(dur(TIMING.device));
    },
    /* Demo menu → Time & data action */
    demo: async function (sel) {
      if (!document.querySelector('.demo-drawer')) await P.click(fab(), { after: TIMING.menu });
      var tab = find('[data-demo-tab="time"]'); if (tab && !tab.classList.contains('active')) await P.click(tab, { after: TIMING.menu });
      await P.click(sel, { after: TIMING.menuItem });
      if (O.demobar) O.demobar.close();
    },
    /* Move to another device page: the journey continues there */
    device: async function (url) {
      st.i += 1; st.next = true; save();
      await nap(dur(TIMING.device));
      location.href = url;
      await new Promise(function () {}); /* this page is being replaced */
    },
    /* Fill required fields that are still empty: the project's own values (dossier) when it has them */
    fillRequired: async function (scope) {
      /* look the next empty required field up afresh each time: filling one can re-draw the form */
      var done = {};
      var bizNow = function () { var s = O.store.get(), m = /(?:M7-02|M7-AI)\/([^?/]+)/.exec(location.hash), d = m && O.engine.draft ? O.engine.draft(s, m[1]) : null; return d ? d.businessId : s.session.businessId; };
      var projectValue = function (key) { return key && O.dossier ? O.dossier.value(O.store.get(), bizNow(), key) : null; };
      for (var n = 0; n < 40; n++) {
        var root = document.querySelector(scope || '.view'); if (!root) break;
        var pickEl = function (x) { return x.querySelector('[data-single]') || x.querySelector('[data-multi]') || x.querySelector('input:not([type=checkbox]):not([type=radio]):not([readonly]), textarea, select'); };
        var f = Array.prototype.slice.call(root.querySelectorAll('.field')).find(function (x) {
          if (!visible(x) || !x.querySelector('.req')) return false;
          var el = pickEl(x); if (!el) return false;
          var key = el.getAttribute('data-k') || (x.querySelector('label') || {}).textContent;
          if (done[key]) return false;
          if (el.hasAttribute('data-single') || el.hasAttribute('data-multi')) return !el.querySelector('input:checked');
          return !el.disabled && !String(el.value).trim();
        });
        if (!f) break;
        var el = pickEl(f), k = el.getAttribute('data-k'), pv = projectValue(k);
        done[k || (f.querySelector('label') || {}).textContent] = 1;
        if (el.hasAttribute('data-single')) { await P.choose(el, pv || (el.querySelector('input') || {}).value); continue; }
        if (el.hasAttribute('data-multi')) { var box = (pv && Array.prototype.slice.call(el.querySelectorAll('input')).find(function (q) { return q.value === pv; })) || el.querySelector('input'); await P.click(box); continue; }
        if (el.tagName === 'SELECT') { var ok = pv && Array.prototype.slice.call(el.options).some(function (o) { return o.value === pv || o.textContent.trim() === pv; }); await P.choose(el, ok ? pv : (el.options[1] || {}).value); continue; }
        var mn = el.min !== '' && el.min != null ? +el.min : null, mx = el.max !== '' && el.max != null ? +el.max : null, num = mn != null ? Math.max(mn, 100) : 100;
        if (mx != null && num > mx) num = mx;
        var v = pv != null ? pv : el.type === 'number' ? String(num) : el.type === 'date' ? '2027-01-15' : el.type === 'email' ? 'investor@example.com' : el.type === 'tel' ? '+977 9800000000' : 'Demo entry for the presentation';
        await P.type(el, v, { fast: v.length > 40 });
        await nap(dur(TIMING.afterClick)); /* let the form save and re-draw */
      }
      await nap(dur(600));
    },
    /* The AI-assisted Common Application Form, start to finish (the demo always shows AI-assisted mode):
       choose AI-assisted → documents from the Entity Locker, the rest uploaded → Process documents →
       NSWIIF AI fills the form field by field → complete what it marked Missing → review → validate */
    aiForm: async function () { await P.aiDocs(); await P.aiFill(); await P.aiReview(); },
    /* 1. AI-assisted mode; documents from the Entity Locker, the rest uploaded */
    aiDocs: async function () {
      await P.click('[data-mode="ai"]', { timeout: 15000, after: 1200 });
      await wait('[data-ai-process]', 15000);
      for (var i = 0; i < 25; i++) { var lk = find('[data-ai-locker]'); if (!lk) break; await P.click(lk, { after: 500 }); }
      var up = find('[data-ai-sample]'); if (up) { await P.click(up, { after: 900 }); await idle(); }
      var pr = find('[data-ai-process]'); if (pr) await moveTo(pr);
    },
    /* 2. Process documents: NSWIIF AI reads them and fills the form field by field */
    aiFill: async function () {
      await P.click('[data-ai-process]:not(:disabled)', { timeout: 15000, after: 900 });
      await wait('[data-ai-validate]', 180000);
      await nap(dur(900));
    },
    /* 3. The investor completes what the AI marked Missing, reviews and validates */
    aiReview: async function () {
      for (var k = 0; k < 3; k++) {
        await P.fillRequired('.ai-form');
        var r = find('[data-ai-reviewed]'); if (r && !r.checked) await P.click(r);
        await P.click('[data-ai-validate]', { after: 1200 });
        if (find('[data-agree]') || /step=declaration/.test(location.hash)) break;
      }
      await wait('[data-agree]', 15000);
    },
    note: function (text) { caption(text); }
  };

  /* ---------- Run state ---------- */
  function save() { ss(KEY, st ? { id: st.id, i: st.i, speed: st.speed, next: !!st.next, chain: !!st.chain, turbo: !!st.turbo, aiInstant: !!st.aiInstant } : null); }
  /* Previous: the data and screen just before each step (in memory, on this page) */
  function snapshot(i) { hist = hist.filter(function (h) { return h.i < i; }); hist.push({ i: i, hash: location.hash, data: JSON.stringify(O.store.get()) }); if (hist.length > 12) hist.shift(); }
  function endTurbo() { if (!st || !st.turbo) return; st.turbo = false; if (O.ai) O.ai.instant = !!st.aiInstant; aiPace(); if (cursor) cursor.style.visibility = ''; }
  async function doJump() {
    endTurbo();
    var k = st.jump; st.jump = null; skipHold = false;
    var h = hist.find(function (x) { return x.i === k; }); if (!h) return;
    hist = hist.filter(function (x) { return x.i < k; });
    var data = JSON.parse(h.data);
    O.store.update(function (s) { Object.keys(s).forEach(function (key) { delete s[key]; }); Object.assign(s, data); }, { action: 'Journey ' + st.id + ': back to step ' + (k + 1) });
    st.i = k; save(); lastExtra = '';
    if (O.demobar) O.demobar.close();
    document.querySelectorAll('.modal-backdrop').forEach(function (m) { m.remove(); });
    if (location.hash !== h.hash) location.hash = h.hash; else if (O.router) O.router.refresh();
    caption(); await sleep(dur(TIMING.nav)); freezeCursor(); if (st.paused) clearView({ paused: true });
  }
  /* the holding time after a step: long enough to read and explain its caption */
  function holdMs(say) { var w = String(say || '').split(/\s+/).filter(Boolean).length; return Math.min(TIMING.maxHold, Math.max(TIMING.minHold, w * TIMING.readPerWord)); }
  /* Chapters (hydropower journey): a chapter builds its own starting data, so it also plays on its own */
  function prepare(j) { if (j && j.prepare) O.store.update(function (s) { j.prepare(s); }, { action: 'Journey ' + j.id + ' starting data' }); }
  var pauseResolve = null;
  async function held() { while (st && st.paused && st.jump == null) await new Promise(function (r) { pauseResolve = r; setTimeout(r, 400); }); }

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
        '<div class="pl-ctrl"><button class="pl-btn" data-pl-prev title="Go back to the previous step (its data and screen are restored)">' + O.icon('skip-back', 'ic-sm') + 'Previous</button><button class="pl-btn" data-pl-pause></button><button class="pl-btn" data-pl-nextstep title="Next step now (when paused: play one step, then pause)">' + O.icon('skip-forward', 'ic-sm') + 'Next</button><button class="pl-btn" data-pl-speed title="Playback speed"></button><button class="pl-btn" data-pl-replay-now title="Start the journey again">' + O.icon('rotate-ccw', 'ic-sm') + 'Replay</button><span class="grow"></span><button class="pl-btn pl-stop" data-pl-stop>' + O.icon('square', 'ic-sm') + 'Stop</button></div></div>' +
      '<div class="pl-pill"><button class="pl-demo" data-open-demobar title="Demo menu"><span class="dot"></span>Demo</button><button class="pl-icon" data-pl-prev title="Previous step">' + O.icon('skip-back', 'ic-sm') + '</button><button class="pl-icon" data-pl-pause></button><button class="pl-icon" data-pl-nextstep title="Next step">' + O.icon('skip-forward', 'ic-sm') + '</button><span class="pl-mini" data-pl-mini-step></span><button class="pl-icon" data-pl-toggle></button><div class="pl-prog"><span></span></div></div>';
    document.body.appendChild(bar);
    return bar;
  }
  function removeUi() { if (bar) bar.remove(); bar = null; if (cursor) cursor.remove(); cursor = null; document.body.classList.remove('demo-playing'); hist = []; if (O.ai) O.ai.pace = 1; }
  /* pausing stops the cursor where it is */
  function freezeCursor() { if (!cursor || !cursor.isConnected) return; var t = getComputedStyle(cursor).transform; var m = /matrix\(([^)]+)\)/.exec(t); if (!m) return; var v = m[1].split(',').map(parseFloat); cursor.style.transitionDuration = '0ms'; cursor.style.transform = 'translate(' + Math.round(v[4]) + 'px,' + Math.round(v[5]) + 'px)'; }

  /* only one journey runs at a time: a new one starts after the old loop (and its step in progress) has ended */
  var looping = false, loopDone = Promise.resolve();
  function afterOld(fn) {
    if (!looping) return fn();
    st = null; if (O.ai) O.ai.instant = false;
    document.querySelectorAll('.modal-backdrop').forEach(function (m) { m.remove(); });
    loopDone.then(fn, fn);
  }
  function run() { if (looping) return loopDone; /* never two loops at once */ looping = true; loopDone = runLoop().catch(function () {}).then(function () { looping = false; }); return loopDone; }
  async function runLoop() {
    var j = JOURNEYS[st.id];
    aiPace();
    while (st && st.i < j.steps.length) {
      await held(); if (!st) return;
      if (st.jump != null) { await doJump(); continue; }
      snapshot(st.i); skipHold = false;
      save(); caption();
      var say = (j.steps[st.i] || {}).say;
      try { await j.steps[st.i].run(P, O); }
      catch (e) {
        if (!st || e.stopped) return;
        if (e.jump) continue;
        if (st.turbo) { endTurbo(); st.paused = true; }
        var choice = await problem(e.message || String(e));
        if (choice === 'retry') continue;
        if (choice === 'stop') return finish('stopped');
      }
      if (!st) return;
      if (st.jump != null) continue;
      st.i++; save();
      if (st.turbo) { endTurbo(); st.paused = true; freezeCursor(); caption(''); clearView({ paused: true }); continue; }
      caption();
      await clearView();
      if (st.i < j.steps.length) { st.inHold = true; await nap(dur(holdMs(say)), { skippable: true }); await nap(dur(TIMING.between), { skippable: true }); st.inHold = false; }
      if (st && st.pauseNext) { st.pauseNext = false; st.paused = true; freezeCursor(); caption(''); clearView({ paused: true }); }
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
    var j = JOURNEYS[st.id], id = st.id, chain = st.chain, wasPaused = !!st.paused;
    st = null; save(); ss(KEY + '-xy', null);
    if (how === 'done' && chain && j.next && JOURNEYS[j.next]) { removeUi(); O.ui.toast('Chapter ' + id + ' finished', 'Next: ' + JOURNEYS[j.next].title, 'ok'); setTimeout(function () { start(j.next, { replay: true, chain: true, keep: true, paused: wasPaused }); }, 900); return; }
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
    var go = function () { afterOld(go2); };
    var go2 = function () {
      if (!ss(SNAP)) ss(SNAP, O.store.get());
      if (O.demobar) O.demobar.close();
      /* a chained chapter continues from the data the previous chapter left; it only moves the demo clock on */
      if (o.keep) { if (j.jump) O.store.update(function (s) { j.jump(s); }, { action: 'Journey ' + j.id + ' time jump' }); }
      else { O.store.reset(); prepare(j); }
      st = { id: id, i: 0, speed: (ss(SPEED_KEY) || DEFAULT_SPEED), paused: !!o.paused, chain: !!o.chain };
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
    if (e.target.closest('[data-pl-pause]')) { if (st.turbo) return; st.paused = !st.paused; if (st.paused) { freezeCursor(); clearView({ paused: true }); } caption(''); if (!st.paused && pauseResolve) pauseResolve(); }
    /* Next: the running step finishes at once (its cursor, typing, AI and simulations complete instantly), then the
       journey waits PAUSED at the start of the next step; Play runs that step. In the holding time after a step,
       Next simply moves on and waits paused. */
    else if (e.target.closest('[data-pl-nextstep]')) {
      if (st.turbo) return;
      if (st.inHold) { skipHold = true; st.pauseNext = true; caption('Next step — paused'); return; }
      st.aiInstant = !!(O.ai && O.ai.instant); st.turbo = true; st.paused = false; if (O.ai) O.ai.instant = true;
      if (cursor) { cursor.style.transitionDuration = '0ms'; cursor.style.visibility = 'hidden'; }
      if (pauseResolve) pauseResolve(); caption('Moving to the next step…');
    }
    /* Previous: everything in progress stops at once, the data and screen before the previous step come back, and the
       journey waits PAUSED there; Play runs that step again */
    else if (e.target.closest('[data-pl-prev]')) {
      if (st.turbo) return;
      var want = st.inHold ? st.i - 1 : st.i - 1, has = function (k) { return hist.some(function (h) { return h.i === k; }); };
      if (!has(want)) want = st.i;
      if (!has(want)) { O.ui.toast('Previous is not available here', 'The journey has just moved to this page; Previous works from the next step on.', 'warn'); return; }
      st.jump = want; st.paused = true; skipHold = true; freezeCursor(); if (pauseResolve) pauseResolve(); caption('Back to step ' + (want + 1) + ' — paused');
    }
    else if (e.target.closest('[data-pl-toggle]')) { ss(KEY + '-open', expanded() ? null : true); caption(); }
    else if (e.target.closest('[data-pl-speed]')) { st.speed = SPEEDS[(SPEEDS.indexOf(st.speed) + 1) % SPEEDS.length] || DEFAULT_SPEED; ss(SPEED_KEY, st.speed); save(); aiPace(); caption(); }
    else if (e.target.closest('[data-pl-replay-now]')) { var rid = st.id; st = null; save(); removeUi(); start(rid, { replay: true }); }
    else if (e.target.closest('[data-pl-stop]')) { if (confirm('Stop the journey here?')) finish('stopped'); }
  }, true);

  O.player = {
    define: function (j) { if (!JOURNEYS[j.id]) ORDER.push(j.id); JOURNEYS[j.id] = j; },
    list: function () { return ORDER.map(function (id) { return JOURNEYS[id]; }); },
    play: start,
    running: function () { return !!st; },
    isPaused: function () { return !!(st && st.paused && !st.turbo); },
    aborting: function () { return !st || st.jump != null; },
    state: function () { return st ? { id: st.id, i: st.i, speed: st.speed, paused: !!st.paused } : null; },
    SPEEDS: SPEEDS, DEFAULT_SPEED: DEFAULT_SPEED, TIMING: TIMING,
    P: P,
    /* test hook: run a journey without the confirmation and at a given speed */
    _run: function (id, speed, chain) { return new Promise(function (res) { afterOld(function () { res(_run(id, speed, chain)); }); }); }
  };
  function _run(id, speed, chain) { return (function () { ss(SNAP, ss(SNAP) || O.store.get()); ss(KEY + '-open', null); O.store.reset(); prepare(JOURNEYS[id]); st = { id: id, i: 0, speed: speed || 4, paused: false, chain: !!chain }; save(); location.hash = '#/home'; return sleep(500).then(run); })(); }

  /* Continue a journey after moving to another page */
  function resume() {
    if (st || looping) return; /* a journey was already started on this page */
    var r = ss(KEY); if (!r || !JOURNEYS[r.id]) return;
    st = { id: r.id, i: r.i, speed: r.speed || DEFAULT_SPEED, paused: !!r.turbo, chain: !!r.chain };
    if (r.turbo && O.ai) O.ai.instant = !!r.aiInstant;
    setTimeout(run, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(resume, 50); }); else setTimeout(resume, 50);
})(window.OSSC);
