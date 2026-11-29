/* =====================================================================
   iPhone — M10-04 WhatsApp alerts (simulated business channel)
   Opt-in, OSSC alerts as chat messages with quick replies, and simple
   keyword commands (STATUS, HELP, STOP). Generic styling: no WhatsApp
   artwork; clearly marked "Simulated".
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  function W(s) { s.later = s.later || {}; s.later.wa = s.later.wa || {}; return s.later.wa; }
  function thread(s, p) { var w = W(s); w[p.id] = w[p.id] || { opted: false, msgs: [] }; return w[p.id]; }
  function time(iso) { return String(iso || '').slice(11, 16) || '09:00'; }
  function whead(sub) { return '<div class="wa-head"><a href="#/more" class="wa-back">' + icon('chevron-left') + '</a><span class="wa-av"><img src="assets/emblem.png" alt=""></span><span class="grow"><b>OSSC Nepal ' + icon('badge-check', 'ic-sm') + '</b><span>' + sub + '</span></span>' + icon('ellipsis-vertical') + '</div>'; }
  function mlink(l) { return (l || '#/M10-01').replace(/^#\/M6-02\/.*/, '#/M6-01').replace(/^#\/M14-01/, '#/M10-01'); }

  function reply(s, p, text) {
    var t = text.trim().toUpperCase(), apps = E().appsFor(s, p);
    if (t === 'STOP') { thread(s, p).opted = false; return 'You will no longer get OSSC alerts on WhatsApp. You still get them in the app, by SMS and email. Send START to turn them on again.'; }
    if (t === 'START') { thread(s, p).opted = true; return 'Alerts are on again.'; }
    if (t === 'STATUS' || /status|where|कहाँ/.test(text.toLowerCase())) {
      if (!apps.length) return 'You have no applications yet.';
      return 'Your applications:\n' + apps.slice(0, 5).map(function (a) { return '• ' + a.id + ' — ' + O.service(a.serviceId).name + ': ' + O.workflow.STATUSES[a.status].label; }).join('\n') + '\nOpen the OSSC app for details.';
    }
    return 'I can help with: STATUS (your applications), HELP, STOP. For anything else, use the OSSC assistant in the app or call +977 00000-00000.';
  }

  O.screen({
    id: 'M10-04', route: '/M10-04', area: 'mobile', title: 'WhatsApp alerts', lightStatus: true,
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona;
      if (!s.session.loggedIn || !p || p.role !== 'investor') return whead('WhatsApp alerts') + O.m.body('<div class="m-card">' + ui.empty({ icon: 'log-in', title: 'Log in as an investor', action: '<button class="btn btn-primary" data-open-demobar>Choose persona</button>' }) + '</div>');
      var th = thread(s, p);
      if (!th.opted) return whead('Official business account · Simulated') + O.m.body(
        '<div class="m-card text-center"><span class="wa-logo">' + icon('message-circle') + '</span><h3 style="margin:10px 0 4px">Get alerts on WhatsApp</h3><p class="text-sm text-2">Queries, approvals, payment receipts and renewal reminders — on the number ' + esc(p.mobile || '') + '.</p>' +
        '<ul class="wa-list text-sm"><li>' + icon('check', 'ic-sm') + ' Only from the verified OSSC Nepal account</li><li>' + icon('check', 'ic-sm') + ' We never ask for passwords or OTPs</li><li>' + icon('check', 'ic-sm') + ' Send STOP at any time</li></ul>' +
        '<button class="btn btn-primary btn-block btn-lg" data-optin>' + icon('bell-ring') + 'Turn on WhatsApp alerts</button><p class="text-xs text-muted mt-2 mb-0">' + ui.simTag() + ' Business messaging provider to be decided by OIBN.</p></div>');
      var notes = O.notify.forUser(s, p).slice(0, 8).reverse();
      var bubbles = notes.map(function (n) {
        return '<div class="wa-msg in"><b>' + esc(n.title) + '</b><span>' + esc(n.body) + '</span><span class="wa-t">' + O.fmt.date(n.at) + ' ' + time(n.at) + '</span>' +
          '<div class="wa-quick"><a href="' + mlink(n.link) + '">' + icon('external-link', 'ic-sm') + (n.type === 'query' ? 'Reply in app' : 'Open') + '</a><button data-wa-send="STATUS">Status</button></div></div>';
      }).join('') + th.msgs.map(function (m) { return '<div class="wa-msg ' + (m.from === 'me' ? 'out' : 'in') + '"><span>' + esc(m.text).replace(/\n/g, '<br>') + '</span><span class="wa-t">' + time(m.at) + (m.from === 'me' ? ' ' + icon('check-check', 'ic-sm') : '') + '</span></div>'; }).join('');
      return whead('Official business account · Simulated') +
        '<div class="mapp-body wa-body" data-wa-body><div class="wa-day">Alerts from the OSSC single window</div>' + bubbles + '</div>' +
        '<form class="wa-foot" data-wa-form><input data-wa-input placeholder="Message (try STATUS)" autocomplete="off"><button type="submit">' + icon('send-horizontal', 'ic-sm') + '</button></form>';
    },
    mount: function (ctx, root) {
      var b = O.$('[data-wa-body]', root); if (b) b.scrollTop = b.scrollHeight;
      O.on(root, 'click', '[data-optin]', function () {
        O.simulate({ system: 'otp', title: 'Confirm your WhatsApp number', subtitle: 'One-time code', steps: ['Sending a code to WhatsApp…', 'Code confirmed'], result: 'Alerts turned on' }).then(function () {
          O.store.update(function (s) { var p = O.persona(), th = thread(s, p); th.opted = true; th.msgs.push({ from: 'ossc', text: 'Namaste ' + p.name.split(' ')[0] + '! You will now get OSSC alerts here. Send STATUS any time to see your applications.', at: O.store.now() }); }, { action: 'WhatsApp alerts turned on' });
        });
      });
      function send(text) {
        text = (text || '').trim(); if (!text) return;
        O.store.update(function (s) { var p = O.persona(), th = thread(s, p); th.msgs.push({ from: 'me', text: text, at: O.store.now() }); }, null);
        setTimeout(function () { O.store.update(function (s) { var p = O.persona(); var r = reply(s, p, text); thread(s, p).msgs.push({ from: 'ossc', text: r, at: O.store.now() }); }, null); }, 700);
      }
      O.on(root, 'submit', '[data-wa-form]', function (e) { e.preventDefault(); send(O.$('[data-wa-input]', root).value); });
      O.on(root, 'click', '[data-wa-send]', function (e, el) { send(el.getAttribute('data-wa-send')); });
    }
  });
})(window.OSSC);
