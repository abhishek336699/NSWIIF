/* =====================================================================
   AI assistant window (M3-01 launcher … M3-06 feedback) for web pages.
   Shown on public, auth and investor pages. Conversation logic is in
   js/core/chat.js; the same conversation continues on the iPhone.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc;
  var lastDef = null, typing = false;

  function panelHtml() {
    var s = O.store.get(), ch = O.chat.get(s), ne = ch.lang === 'ne';
    var msgs = ch.messages.map(function (m) { return O.chat.messageHtml(s, m); }).join('');
    var showSuggest = ch.messages.length <= 1;
    var ended = ch.rated != null;
    return '<div class="cw-head"><span class="cw-av">' + icon('bot') + '</span><div class="grow"><b>' + (ne ? 'एकल बिन्दु सेवा सहायक' : 'OSSC Assistant') + '</b><span>' + (ch.ticketId ? icon('headset', 'ic-sm') + ' ' + (ne ? 'कर्मचारीसँग जोडिएको' : 'Connected to helpdesk') : (ne ? 'प्रायः तुरुन्त जवाफ' : 'Usually replies instantly')) + '</span></div>' +
      '<span class="lang-switch sm"><button data-chat-lang="en" class="' + (ne ? '' : 'active') + '">EN</button><button data-chat-lang="ne" class="' + (ne ? 'active' : '') + '">ने</button></span>' +
      '<button class="cw-x" data-chat-end title="End chat">' + icon('log-out', 'ic-sm') + '</button><button class="cw-x" data-chat-close title="Minimise">' + icon('minus') + '</button></div>' +
      '<div class="cw-body" data-chat-body>' + msgs + (typing ? '<div class="cm bot"><div class="cb typing"><span></span><span></span><span></span></div></div>' : '') +
        (showSuggest ? '<div class="c-suggest">' + O.chat.SUGGEST[ch.lang].map(function (q) { return '<button class="chip chip-outline" data-chat-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' : '') +
        (ended ? '<div class="cm sys">' + icon('star', 'ic-sm') + ' ' + (ne ? 'धन्यवाद! तपाईंको मूल्याङ्कन: ' : 'Thank you! You rated this chat ') + ch.rated + '/5</div>' : '') + '</div>' +
      '<form class="cw-foot" data-chat-form><button type="button" class="cw-mic' + (listening ? ' on' : '') + '" data-chat-mic title="' + (ne ? 'बोलेर सोध्नुहोस्' : 'Speak your question') + '">' + icon(listening ? 'audio-lines' : 'mic', 'ic-sm') + '</button>' +
      '<input data-chat-input autocomplete="off" placeholder="' + (listening ? (ne ? 'सुनिँदैछ… बोल्नुहोस्' : 'Listening… speak now') : ne ? 'प्रश्न लेख्नुहोस्… (रोमन नेपाली पनि चल्छ)' : 'Type your question… (English or Nepali)') + '"><button class="cw-send" type="submit" title="Send">' + icon('send-horizontal', 'ic-sm') + '</button></form>' +
      '<div class="cw-note">' + icon('shield-check', 'ic-sm') + ' ' + (ne ? 'पासवर्ड वा ओटीपी कहिल्यै नलेख्नुहोस्।' : 'Never share passwords or OTPs. No file uploads in chat.') + '</div>';
  }

  function draw() {
    var s = O.store.get(), ch = O.chat.get(s), w = O.$('.chat-window');
    if (!ch.open || !lastDef || !show(lastDef)) { if (w) w.remove(); return; }
    if (!w) { w = document.createElement('div'); w.className = 'chat-window'; document.body.appendChild(w); }
    var val = (O.$('[data-chat-input]', w) || {}).value || '';
    w.innerHTML = panelHtml();
    var inp = O.$('[data-chat-input]', w); inp.value = val;
    var body = O.$('[data-chat-body]', w); body.scrollTop = body.scrollHeight;
  }
  function show(def) { return def && (def.area === 'public' || def.area === 'investor' || def.area === 'auth'); }

  function open() {
    O.store.update(function (s) { var ch = O.chat.get(s); ch.open = true; O.chat.greet(ch); });
    draw();
    setTimeout(function () { var i = O.$('[data-chat-input]'); if (i) i.focus(); }, 50);
  }
  function send(text) {
    text = (text || '').trim(); if (!text) return;
    var inp = O.$('[data-chat-input]'); if (inp) inp.value = '';
    O.store.update(function (s) { var ch = O.chat.get(s); ch.messages.push({ id: O.uid('m'), from: 'user', text: text, at: O.store.now() }); });
    typing = true; draw();
    setTimeout(function () {
      typing = false;
      O.store.update(function (s) { var ch = O.chat.get(s); ch.messages.pop(); O.chat.send(s, text); });
      draw();
    }, 700);
  }

  /* M3-07 Voice input — simulated speech-to-text (a live build would use an
     on-device or government-hosted Nepali/English speech service) */
  var VOICE = { en: ['What approvals do I need for a hotel in Pokhara?', 'How long does a work permit take?', 'Where is my application?'],
                ne: ['पोखरामा होटल खोल्न कुन कुन स्वीकृति चाहिन्छ?', 'कम्पनी दर्ता गर्न कति दिन लाग्छ?', 'मेरो निवेदन कहाँ पुग्यो?'] };
  var listening = false, vi = 0;
  function voice() {
    if (listening) return;
    var lang = O.chat.get(O.store.get()).lang === 'ne' ? 'ne' : 'en', phrase = VOICE[lang][vi++ % VOICE[lang].length];
    listening = true; draw();
    setTimeout(function () {
      var words = phrase.split(' '), n = 0;
      var t = setInterval(function () {
        var inp = O.$('.chat-window [data-chat-input]'); if (!inp) { clearInterval(t); listening = false; draw(); return; }
        inp.value = words.slice(0, ++n).join(' ');
        if (n >= words.length) { clearInterval(t); setTimeout(function () { listening = false; send(phrase); }, 450); }
      }, 140);
    }, 900);
  }

  O.chatbot = {
    open: open, voice: function () { voice(); },
    ensure: function (def) {
      lastDef = def;
      var fab = O.$('.chat-fab');
      if (!show(def)) { if (fab) fab.remove(); draw(); return; }
      if (!fab) {
        fab = document.createElement('button');
        fab.className = 'chat-fab'; fab.title = 'Ask the assistant';
        fab.innerHTML = '<span class="cf-av">' + icon('bot') + '</span><span class="cf-l"></span>';
        fab.addEventListener('click', function () { var ch = O.chat.get(O.store.get()); if (ch.open) { O.store.update(function (s) { O.chat.get(s).open = false; }); draw(); } else open(); });
        document.body.appendChild(fab);
      }
      O.$('.cf-l', fab).textContent = O.t('chat.ask', 'Ask the assistant');
      draw();
    }
  };

  document.addEventListener('click', function (e) {
    var w = e.target.closest('.chat-window'); if (!w) return;
    var el;
    if (e.target.closest('[data-chat-close]')) { O.store.update(function (s) { O.chat.get(s).open = false; }); draw(); return; }
    if ((el = e.target.closest('[data-chat-lang]'))) { O.store.update(function (s) { O.chat.get(s).lang = el.getAttribute('data-chat-lang'); }); draw(); return; }
    if ((el = e.target.closest('[data-chat-q]'))) { send(el.getAttribute('data-chat-q')); return; }
    if (e.target.closest('[data-chat-mic]')) { voice(); return; }
    if (e.target.closest('[data-chat-handover]')) { O.store.update(function (s) { O.chat.handover(s, O.chat.get(s)); }); draw(); return; }
    if ((el = e.target.closest('[data-fb]'))) { var id = el.getAttribute('data-mid'), v = el.getAttribute('data-fb'); O.store.update(function (s) { var m = O.chat.get(s).messages.find(function (x) { return x.id === id; }); if (m) m.fb = v; }); draw(); return; }
    if (e.target.closest('[data-chat-end]')) {
      var m = O.ui.modal({ title: 'How was this chat?', body: '<p class="text-sm">Your rating helps us improve the assistant.</p><div class="stars">' + [1, 2, 3, 4, 5].map(function (n) { return '<button data-star="' + n + '">' + icon('star') + '</button>'; }).join('') + '</div>', foot: '<button class="btn btn-ghost" data-close>Skip</button>' });
      O.on(m.el, 'click', '[data-star]', function (ev, b) { var n = +b.getAttribute('data-star'); O.store.update(function (s) { O.chat.get(s).rated = n; }, { action: 'Chat rated', detail: n + '/5' }); m.close(); draw(); O.ui.toast('Thank you', 'Your feedback was recorded.', 'ok'); });
      return;
    }
    if (e.target.closest('a[href^="#"]')) { /* links inside chat navigate; keep window open */ }
  });
  document.addEventListener('submit', function (e) {
    if (!e.target.matches('[data-chat-form]')) return;
    e.preventDefault(); send(O.$('[data-chat-input]', e.target).value);
  });
  /* Agent replies arrive through the store (other tab or console) */
  O.store.subscribe(function (s, src) { if (src !== 'local') draw(); });
})(window.OSSC);
