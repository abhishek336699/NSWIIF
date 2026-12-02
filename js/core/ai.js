/* =====================================================================
   NSWIIF AI — reusable AI interaction components (spec §2.3)
   O.ai.stream(el, text)        progressive (streamed) text, returns a Promise
   O.ai.chat(host, opts)        chat window: bot/user bubbles, typing dots,
                                in-message action buttons, chips, input box
   O.ai.agentSteps(el, steps)   sequential agent activities with spinner → tick
   O.ai.md(text)                tiny formatter: **bold**, line breaks, • bullets
   The AI in this demonstration is SIMULATED (rule- and keyword-based, offline).
   A real LLM can later replace the reply functions behind the same interface.
   ===================================================================== */
(function (O) {
  'use strict';
  var esc = O.esc, icon = O.icon;
  var NAME = 'NSWIIF AI';

  function md(text) {
    return esc(text || '').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n• /g, '<br>• ').replace(/\n/g, '<br>');
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  /* AI text runs at 0.75× of the original speed everywhere (Dec 2026: Know Your Approvals, chat, AI form filling).
     O.ai.pace: 1 in the application; the journey player raises it (2 at 0.5×) so AI text is shown at reading speed. */
  var BASE_SPEED = 0.75;
  function pace() { return ((O.ai && O.ai.pace) || 1) / BASE_SPEED; }
  /* While a demo journey is paused, AI text, agent steps and AI form filling stop where they are (Dec 2026) */
  function paused() { return !!(O.player && O.player.isPaused && O.player.isPaused()); }
  /* a wait that does not count paused time */
  function wait(ms) {
    if (O.ai && O.ai.instant) return Promise.resolve();
    return new Promise(function (resolve) { var left = ms; (function t() { if (left <= 0) return resolve(); if (paused()) return setTimeout(t, 100); var s = Math.min(left, 100), t0 = Date.now(); setTimeout(function () { left -= Date.now() - t0; t(); }, s); })(); });
  }
  /* smooth, paced scrolling of an element into view (follows the demo speed and pauses with it) */
  function scrollParent(el) { for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) { var cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 4) return p; } return document.scrollingElement || document.documentElement; }
  function scrollTo(el, block) {
    if (!el || !el.isConnected) return Promise.resolve();
    var sp = scrollParent(el), doc = sp === (document.scrollingElement || document.documentElement);
    var r = el.getBoundingClientRect(), top = doc ? 0 : sp.getBoundingClientRect().top, h = doc ? innerHeight : sp.clientHeight;
    var off = block === 'start' ? 80 : block === 'nearest' ? (r.top - top < 80 ? 80 : r.bottom - top > h - 90 ? h - 90 - r.height : r.top - top) : Math.max(60, (h - Math.min(r.height, h - 120)) / 2);
    var from = sp.scrollTop, to = Math.max(0, Math.min(sp.scrollHeight - sp.clientHeight, from + (r.top - top) - off));
    if (Math.abs(to - from) < 3) return Promise.resolve();
    if (O.ai && O.ai.instant) { sp.scrollTop = to; return Promise.resolve(); }
    var total = Math.min(1400, 320 + Math.abs(to - from) * 0.6) * ((O.ai && O.ai.pace) || 1), done = 0;
    return new Promise(function (resolve) {
      (function step() {
        if (!el.isConnected) return resolve();
        if (paused()) return setTimeout(step, 100);
        var t0 = Date.now();
        requestAnimationFrame(function () { done += Math.max(8, Date.now() - t0); var k = Math.min(1, done / total), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; sp.scrollTop = from + (to - from) * e; if (k < 1) step(); else resolve(); });
      })();
    });
  }

  /* Stream text word by word into el (formatted when done) */
  function stream(el, text, opts) {
    opts = opts || {};
    if (O.ai && O.ai.instant) { el.innerHTML = md(text); return Promise.resolve(); } /* test hook */
    var words = String(text || '').split(/(\s+)/), i = 0, speed = Math.round((opts.speed || 16) * pace());
    el.classList.add('ai-streaming');
    return new Promise(function (resolve) {
      (function tick() {
        if (!el.isConnected) { resolve(); return; }
        if (paused()) { setTimeout(tick, 100); return; }
        if (O.ai.instant) i = words.length; /* the demo's Next finishes the text at once */
        else i = Math.min(words.length, i + (opts.chunk || 2));
        el.innerHTML = md(words.slice(0, i).join('')) + (i < words.length ? '<span class="ai-caret"></span>' : '');
        if (opts.onTick) opts.onTick();
        if (i < words.length) setTimeout(tick, speed); else { el.classList.remove('ai-streaming'); resolve(); }
      })();
    });
  }

  function avatar() { return '<span class="ai-av">' + icon('sparkles', 'ic-sm') + '</span>'; }
  function actionsHtml(actions) {
    return actions && actions.length ? '<div class="ai-actions">' + actions.map(function (a) {
      return '<button class="btn ' + (a.primary ? 'btn-primary' : 'btn-secondary') + ' btn-sm" data-ai-act="' + esc(a.value) + '">' + (a.icon ? icon(a.icon, 'ic-sm') : '') + esc(a.label) + '</button>';
    }).join('') + '</div>' : '';
  }

  /* Chat window controller */
  function chat(host, opts) {
    opts = opts || {};
    host.innerHTML = '<div class="ai-chat' + (opts.compact ? ' compact' : '') + '">' +
      (opts.header === false ? '' : '<div class="ai-head">' + avatar() + '<div class="grow"><b>' + NAME + '</b><span>' + esc(opts.subtitle || 'Your digital assistant from Invest Nepal') + '</span></div>' +
        '<span class="tag tag-sim">' + icon('flask-conical', 'ic-sm') + 'Simulated AI</span>' + (opts.headActions || '') + '</div>') +
      '<div class="ai-log" data-ai-log></div><div class="ai-chips" data-ai-chips></div>' +
      '<form class="ai-input" data-ai-form><input data-ai-input autocomplete="off" placeholder="' + esc(opts.placeholder || 'Message NSWIIF AI…') + '"><button type="submit" class="ai-send" title="Send">' + icon('arrow-up', 'ic-sm') + '</button></form>' +
      '<div class="ai-note">' + icon('info', 'ic-sm') + ' ' + esc(opts.note || 'NSWIIF AI can make mistakes — an officer confirms every decision.') + '</div></div>';
    var log = O.$('[data-ai-log]', host), chips = O.$('[data-ai-chips]', host), form = O.$('[data-ai-form]', host), input = O.$('[data-ai-input]', host);
    var busy = false;
    function scroll() { log.scrollTop = log.scrollHeight; }
    function add(cls, html) { var d = document.createElement('div'); d.className = 'ai-msg ' + cls; d.innerHTML = html; log.appendChild(d); scroll(); return d; }

    var ctl = {
      el: host, log: log,
      /* AI message: typing dots, then streamed text, then action buttons */
      say: function (text, o) {
        o = o || {}; busy = true; ctl.chips([]);
        var m = add('bot', avatar() + '<div class="ai-bubble"><div class="ai-typing"><span></span><span></span><span></span></div></div>');
        var bubble = O.$('.ai-bubble', m);
        return wait(o.instant || O.ai.instant ? 0 : Math.round((o.think || 450) * pace())).then(function () {
          if (o.instant) { bubble.innerHTML = '<div class="ai-text">' + md(text) + '</div>'; return; }
          bubble.innerHTML = '<div class="ai-text"></div>';
          return stream(O.$('.ai-text', bubble), text, { onTick: scroll });
        }).then(function () {
          if (o.html) bubble.insertAdjacentHTML('beforeend', o.html);
          if (o.actions) bubble.insertAdjacentHTML('beforeend', actionsHtml(o.actions));
          if (o.chips) ctl.chips(o.chips);
          busy = false; scroll(); return m;
        });
      },
      user: function (text) { add('user', '<div class="ai-bubble">' + md(text) + '</div>'); },
      /* AI message drawn at once (saved conversations), with optional extra HTML and buttons */
      bot: function (text, o) { o = o || {}; return add('bot' + (o.cls ? ' ' + o.cls : ''), avatar() + '<div class="ai-bubble">' + (o.who ? '<div class="ai-who">' + o.who + '</div>' : '') + '<div class="ai-text">' + md(text) + '</div>' + (o.html || '') + actionsHtml(o.actions) + '</div>'); },
      system: function (html) { add('sys', html); },
      chips: function (list) { chips.innerHTML = (list || []).map(function (c) { var v = typeof c === 'string' ? c : c.value, l = typeof c === 'string' ? c : c.label; return '<button class="chip chip-outline" data-ai-chip="' + esc(v) + '">' + esc(l) + '</button>'; }).join(''); },
      disableActions: function (scope) { O.$$('[data-ai-act]', scope || log).forEach(function (b) { b.disabled = true; }); },
      /* Re-draw a saved conversation without streaming */
      replay: function (msgs) { (msgs || []).forEach(function (m) { if (m.from === 'user') ctl.user(m.text); else add('bot', avatar() + '<div class="ai-bubble"><div class="ai-text">' + md(m.text) + '</div></div>'); }); },
      clear: function () { log.innerHTML = ''; ctl.chips([]); },
      focus: function () { if (!input.disabled) input.focus(); },
      /* Choice-only steps: the text box is switched off with an instruction (brief §3.2) */
      lock: function (msg) {
        if (!input.disabled) input.setAttribute('data-ph', input.placeholder);
        input.disabled = true; input.value = ''; input.placeholder = msg || 'Please select from the options above';
        form.classList.add('locked');
      },
      unlock: function (ph) {
        if (input.disabled || ph) input.placeholder = ph || input.getAttribute('data-ph') || input.placeholder;
        input.disabled = false; form.classList.remove('locked');
      },
      isLocked: function () { return input.disabled; },
      isBusy: function () { return busy; }
    };
    form.addEventListener('submit', function (e) { e.preventDefault(); var v = input.value.trim(); if (!v || busy || input.disabled) return; input.value = ''; ctl.user(v); if (opts.onSend) opts.onSend(v); });
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ai-act]');
      if (b && !b.disabled) { ctl.disableActions(b.closest('.ai-actions')); b.classList.add('chosen'); if (opts.onAction) opts.onAction(b.getAttribute('data-ai-act'), b.textContent); return; }
      var c = e.target.closest('[data-ai-chip]');
      if (c && !busy) { var v = c.getAttribute('data-ai-chip'); ctl.user(c.textContent); ctl.chips([]); if (opts.onSend) opts.onSend(v, true); }
    });
    return ctl;
  }

  /* Agent activity list: each step spins, then ticks (spec §12.6) */
  function agentSteps(el, steps, opts) {
    opts = opts || {};
    el.innerHTML = '<ul class="ai-steps">' + steps.map(function (s) { return '<li><span class="ai-st-ic">' + icon('circle', 'ic-sm') + '</span><span>' + esc(s.label || s) + '</span></li>'; }).join('') + '</ul>';
    var lis = O.$$('li', el), i = 0;
    return new Promise(function (resolve) {
      (function next() {
        if (paused() && el.isConnected) { setTimeout(next, 100); return; }
        if (i > 0) { lis[i - 1].className = 'done'; O.$('.ai-st-ic', lis[i - 1]).innerHTML = icon('circle-check', 'ic-sm'); }
        if (i >= lis.length || !el.isConnected) { resolve(); return; }
        lis[i].className = 'active'; O.$('.ai-st-ic', lis[i]).innerHTML = '<span class="spinner" style="width:14px;height:14px;border-width:2px"></span>';
        if (opts.follow) scrollTo(lis[i], 'nearest');
        var ms = O.ai.instant ? 0 : Math.round(((steps[i] && steps[i].ms) || opts.ms || 520) * pace()); i++;
        setTimeout(next, ms);
      })();
    });
  }

  O.ai = { instant: false, pace: 1, BASE_SPEED: BASE_SPEED, timeScale: pace, paused: paused, wait: wait, scrollTo: scrollTo, NAME: NAME, stream: stream, chat: chat, agentSteps: agentSteps, md: md, sleep: sleep, avatar: avatar };
})(window.OSSC);
