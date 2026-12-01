/* =====================================================================
   NSWIIF AI chat window (M3-01 … M3-07) on web pages — built on the shared
   NSWIIF AI components (js/core/ai.js): streamed answers, typing indicator,
   buttons inside messages, chips and an input box (spec §2.3, §5).
   Conversation logic is in js/core/chat.js and is stored in the demo
   state, so it survives page changes and refresh and continues on the
   iPhone. Shown on public, sign-in and investor pages.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc;
  var lastDef = null, ctl = null, shown = 0, chainP = Promise.resolve();

  function show(def) { return def && (def.area === 'public' || def.area === 'investor' || def.area === 'auth'); }
  function chat() { return O.chat.get(O.store.get()); }
  function win() { return O.$('.chat-window'); }

  /* Extra HTML under an answer: application card, source, feedback */
  function extra(s, m) {
    var card = '';
    if (m.appCard) { var a = O.engine.app(s, m.appCard); if (a) card = '<div class="c-card"><b>' + a.id + '</b><div class="text-xs">' + esc(O.service(a.serviceId).name) + ' · ' + esc(O.agency(a.agency).short) + '</div><div class="mt-2">' + O.ui.statusChip(a.status) + '</div><div class="mt-2">' + O.ui.timeClock(a.clock, { compact: true }) + '</div></div>'; }
    return card + (m.source ? '<div class="c-src">' + icon('book-open', 'ic-sm') + ' Source: <a href="' + m.source[1] + '">' + esc(m.source[0]) + '</a></div>' : '') +
      (m.from === 'bot' ? '<div class="c-meta"><span>' + (m.ai ? icon('sparkles', 'ic-sm') + ' AI-generated — check the source' : '') + '</span><span class="c-fb"><button data-fb="up" data-mid="' + m.id + '" class="' + (m.fb === 'up' ? 'on' : '') + '" title="Helpful">' + icon('thumbs-up', 'ic-sm') + '</button><button data-fb="down" data-mid="' + m.id + '" class="' + (m.fb === 'down' ? 'on' : '') + '" title="Not helpful">' + icon('thumbs-down', 'ic-sm') + '</button></span></div>' : '');
  }
  function acts(m) { return (m.actions || []).map(function (x, i) { return { label: x[0], value: x[1], primary: i === 0 && (m.intent === 'grievance' || /^mode:reg/.test(x[1])) }; }); }

  /* Draw messages: saved ones at once, new ones streamed one after another */
  function render(m, instant) {
    var s = O.store.get();
    if (m.from === 'user') { ctl.user(m.text); return Promise.resolve(); }
    if (m.from === 'system') { ctl.system(icon('info', 'ic-sm') + ' ' + esc(m.text)); return Promise.resolve(); }
    if (m.from === 'agent') { ctl.bot(m.text, { cls: 'agent', who: icon('headset', 'ic-sm') + ' ' + esc(m.name || 'Helpdesk agent') }); return Promise.resolve(); }
    if (instant) { ctl.bot(m.text, { html: extra(s, m), actions: acts(m) }); return Promise.resolve(); }
    return ctl.say(m.text, { html: extra(s, m), actions: acts(m) });
  }
  function flush(instant) {
    var msgs = chat().messages;
    var todo = msgs.slice(shown); shown = msgs.length;
    todo.forEach(function (m) { chainP = chainP.then(function () { return ctl ? render(m, instant) : null; }); });
    chainP = chainP.then(function () { if (ctl && chat().messages.length <= 2 && !chat().ticketId) ctl.chips(O.chat.SUGGEST[chat().lang || 'en']); });
    return chainP;
  }
  function subtitle(ch) {
    var ne = ch.lang === 'ne';
    return ch.ticketId ? (ne ? 'कर्मचारीसँग जोडिएको' : 'Connected to the helpdesk · ' + ch.ticketId) : ch.mode === 'registered' ? (ne ? 'दर्ता भएको लगानीकर्ता' : 'Registered investor mode') : ch.mode === 'guest' ? (ne ? 'अतिथि' : 'Guest mode') : (ne ? 'उद्योग तथा लगानी सहजीकरणका लागि राष्ट्रिय एकल विन्डोको डिजिटल सहायक' : 'Digital assistant of the National Single Window for Industry and Investment Facilitation');
  }

  function build() {
    var ch = chat(), ne = ch.lang === 'ne', w = win();
    if (!w) { w = document.createElement('div'); w.className = 'chat-window ai-window'; document.body.appendChild(w); }
    ctl = O.ai.chat(w, {
      compact: true, subtitle: subtitle(ch),
      placeholder: ne ? 'प्रश्न लेख्नुहोस्… (रोमन नेपाली पनि चल्छ)' : 'Ask NSWIIF AI… (English or Nepali)',
      note: ne ? 'पासवर्ड वा ओटीपी कहिल्यै नलेख्नुहोस्। NSWIIF AI ले गल्ती गर्न सक्छ।' : 'Never share passwords or OTPs here. NSWIIF AI can make mistakes — check the source.',
      headActions: '<span class="lang-switch sm"><button data-chat-lang="en" class="' + (ne ? '' : 'active') + '">EN</button><button data-chat-lang="ne" class="' + (ne ? 'active' : '') + '">ने</button></span>' +
        '<button class="cw-x" data-chat-mic title="Speak your question">' + icon('mic', 'ic-sm') + '</button><button class="cw-x" data-chat-end title="End chat and rate">' + icon('log-out', 'ic-sm') + '</button><button class="cw-x" data-chat-close title="Minimise">' + icon('minus') + '</button>',
      onSend: send, onAction: action
    });
    shown = 0; chainP = Promise.resolve();
    flush(true);
  }
  function close() { var w = win(); if (w) w.remove(); ctl = null; }
  function refreshHead() { var sub = O.$('.chat-window .ai-head .grow span'); if (sub) sub.textContent = subtitle(chat()); }

  function open() {
    O.store.update(function (s) { O.chat.get(s).open = true; });
    if (!ctl) build();
    if (!chat().messages.length) { O.store.update(function (s) { O.chat.greet(O.chat.get(s)); }); flush(false); }
    setTimeout(function () { if (ctl) ctl.focus(); }, 60);
  }
  function send(text) {
    text = (text || '').trim(); if (!text) return;
    O.store.update(function (s) { O.chat.send(s, text); });
    shown++; /* the user's bubble is already drawn by the chat component */
    refreshHead(); flush(false);
  }
  function action(v) {
    if (v === 'mode:reg') {
      var go = function () { O.store.update(function (s) { O.chat.loggedIn(s); }); refreshHead(); flush(false); };
      if (O.kya && O.kya.authThen) O.kya.authThen(go); else O.go('/M4-05');
      return;
    }
    if (v === 'mode:guest' || v === 'handover') { O.store.update(function (s) { O.chat.action(s, v); }); refreshHead(); flush(false); return; }
    if (v.indexOf('griev:') === 0) { O.store.update(function (s) { O.chat.action(s, v); }); O.go('/M13-01?from=chat'); return; }
    if (v.charAt(0) === '#') O.go(v.slice(1));
  }

  /* M3-07 Voice input — simulated speech-to-text */
  var VOICE = { en: ['What approvals do I need for a hotel in Pokhara?', 'How long does a work permit take?', 'My application has been pending for weeks'],
                ne: ['पोखरामा होटल खोल्न कुन कुन स्वीकृति चाहिन्छ?', 'कम्पनी दर्ता गर्न कति दिन लाग्छ?', 'मेरो निवेदन कहाँ पुग्यो?'] };
  var vi = 0, listening = false;
  function voice() {
    if (listening) return; if (!ctl) open();
    var lang = chat().lang === 'ne' ? 'ne' : 'en', phrase = VOICE[lang][vi++ % VOICE[lang].length], inp = O.$('.chat-window [data-ai-input]');
    if (!inp) return; listening = true; inp.placeholder = lang === 'ne' ? 'सुनिँदैछ… बोल्नुहोस्' : 'Listening… speak now';
    var words = phrase.split(' '), n = 0;
    setTimeout(function () {
      var t = setInterval(function () {
        inp = O.$('.chat-window [data-ai-input]'); if (!inp) { clearInterval(t); listening = false; return; }
        inp.value = words.slice(0, ++n).join(' ');
        if (n >= words.length) { clearInterval(t); listening = false; setTimeout(function () { var f = O.$('.chat-window [data-ai-form]'); if (f) f.dispatchEvent(new Event('submit', { cancelable: true })); }, 350); }
      }, 120);
    }, 600);
  }

  O.chatbot = {
    open: open, voice: function () { voice(); },
    ensure: function (def) {
      lastDef = def;
      var fab = O.$('.chat-fab');
      if (!show(def)) { if (fab) fab.remove(); close(); return; }
      if (!fab) {
        fab = document.createElement('button');
        fab.className = 'chat-fab'; fab.title = 'Ask NSWIIF AI';
        fab.innerHTML = '<span class="cf-av">' + icon('sparkles') + '</span><span class="cf-l"></span>';
        fab.addEventListener('click', function () { if (ctl) { O.store.update(function (s) { O.chat.get(s).open = false; }); close(); } else open(); });
        document.body.appendChild(fab);
      }
      O.$('.cf-l', fab).textContent = 'Ask NSWIIF AI';
      if (chat().open && !ctl) build();
      if (!chat().open && ctl) close();
    }
  };

  document.addEventListener('click', function (e) {
    var w = e.target.closest('.chat-window'); if (!w) return;
    var el;
    if (e.target.closest('[data-chat-close]')) { O.store.update(function (s) { O.chat.get(s).open = false; }); close(); return; }
    if ((el = e.target.closest('[data-chat-lang]'))) { O.store.update(function (s) { O.chat.get(s).lang = el.getAttribute('data-chat-lang'); }); build(); return; }
    if (e.target.closest('[data-chat-mic]')) { voice(); return; }
    if ((el = e.target.closest('[data-fb]'))) { var id = el.getAttribute('data-mid'), v = el.getAttribute('data-fb'); O.store.update(function (s) { var m = O.chat.get(s).messages.find(function (x) { return x.id === id; }); if (m) m.fb = v; }); O.$$('[data-mid="' + id + '"]', w).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-fb') === v); }); return; }
    if (e.target.closest('[data-chat-end]')) {
      var m = O.ui.modal({ title: 'How was this chat?', body: '<p class="text-sm">Your rating helps us improve NSWIIF AI.</p><div class="stars">' + [1, 2, 3, 4, 5].map(function (n) { return '<button data-star="' + n + '">' + icon('star') + '</button>'; }).join('') + '</div>', foot: '<button class="btn btn-secondary" data-close>Skip</button>' });
      O.on(m.el, 'click', '[data-star]', function (ev, b) { var n = +b.getAttribute('data-star'); O.store.update(function (s) { O.chat.get(s).rated = n; }, { action: 'Chat rated', detail: n + '/5' }); m.close(); if (ctl) ctl.system(icon('star', 'ic-sm') + ' Thank you! You rated this chat ' + n + '/5'); O.ui.toast('Thank you', 'Your feedback was recorded.', 'ok'); });
    }
  });
  /* Agent replies arrive through the store (helpdesk console, another tab) */
  O.store.subscribe(function (s, src) { if (src !== 'local' && ctl && O.chat.get(s).messages.length > shown) flush(true); });
})(window.OSSC);
