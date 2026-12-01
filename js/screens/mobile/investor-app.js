/* =====================================================================
   iPhone app — investor companion screens (same data as the web)
   M9-02 Applications · M9-03 Detail · M10-01 Notifications
   M10-02 Query reply · M6-01 Locker · M6-03 Camera upload · More
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };

  function tabs(active) {
    var s = O.store.get(), p = O.persona();
    var unread = p ? O.notify.unreadCount(s, p) : 0;
    return O.m.tabbar(O.m.INVESTOR_TABS.map(function (t) { return t.key === 'msg' ? Object.assign({ badge: unread }, t) : t; }), active);
  }
  function guard(ctx) {
    if (!ctx.state.session.loggedIn || !ctx.persona || ctx.persona.role !== 'investor') return O.m.nav('NSWIIF', '#/app') + O.m.body('<div class="m-card">' + ui.empty({ icon: 'log-in', title: 'Log in as an investor', action: '<button class="btn btn-primary" data-open-demobar>Choose persona</button>' }) + '</div>');
    return null;
  }

  O.screen({
    id: 'M9-02', route: '/M9-02', area: 'mobile', title: 'Applications',
    render: function (ctx) {
      var g = guard(ctx); if (g) return g;
      var apps = E().appsFor(ctx.state, ctx.persona);
      return O.m.nav('Applications', null) + O.m.body(apps.length ? '<div class="m-list">' + apps.map(function (a) {
        return '<a href="#/M9-03/' + a.id + '"><span class="grow"><b style="display:block">' + esc(O.service(a.serviceId).name) + '</b><span class="text-xs text-muted">' + a.id + ' · ' + esc(O.agency(a.agency).short) + '</span><div class="row gap-2 mt-2">' + ui.statusChip(a.status) + '</div><div class="mt-2">' + ui.timeClock(a.clock, { compact: true }) + '</div></span>' + icon('chevron-right') + '</a>';
      }).join('') + '</div>' : '<div class="m-card">' + ui.empty({ icon: 'files', title: 'No applications yet' }) + '</div>') + tabs('apps');
    }
  });

  O.screen({
    id: 'M9-03', route: '/M9-03/:id', area: 'mobile', title: 'Application',
    render: function (ctx) {
      var g = guard(ctx); if (g) return g;
      var s = ctx.state, a = E().app(s, ctx.params.id);
      if (!a) return O.m.nav('Application', '#/M9-02') + O.m.body(ui.empty({ icon: 'file-x', title: 'Not found' }));
      var out = a.outputDocId && E().doc(s, a.outputDocId);
      return O.m.nav(a.id, '#/M9-02') + O.m.body(
        '<div class="m-card"><span class="text-xs text-muted">' + esc(O.agency(a.agency).name) + '</span><h3 style="margin:4px 0 8px">' + esc(O.service(a.serviceId).name) + '</h3>' + ui.statusChip(a.status) + '<div class="mt-4">' + ui.timeClock(a.clock) + '</div></div>' +
        (a.status === 'query' ? '<a class="m-card" href="#/M10-02/' + a.id + '" style="display:block;border-left:4px solid var(--accent);color:inherit;text-decoration:none"><b>' + icon('message-circle-question', 'ic-sm') + ' The agency asked a question</b><p class="text-sm text-2 mb-0">Tap to reply. The clock is paused.</p></a>' : '') +
        (out ? '<a class="m-card" href="#/M6-01" style="display:block;border-left:4px solid var(--ok);color:inherit;text-decoration:none"><b>' + icon('badge-check', 'ic-sm') + ' ' + esc(out.title) + '</b><p class="text-sm text-2 mb-0">No. ' + esc(out.number) + ' — in your locker</p></a>' : '') +
        '<div class="m-section-title">Timeline</div><div class="m-card"><ul class="timeline">' + a.timeline.slice().reverse().map(function (t, i) { return '<li class="' + (i ? 'done' : 'current') + '"><span class="tl-dot"></span><div class="tl-title">' + esc(O.workflow.status(t.status).label) + '</div><div class="tl-meta">' + O.fmt.dateTime(t.at) + '</div></li>'; }).join('') + '</ul></div>'
      ) + tabs('apps');
    }
  });

  O.screen({
    id: 'M10-01', route: '/M10-01', area: 'mobile', title: 'Messages',
    render: function (ctx) {
      var g = guard(ctx); if (g) return g;
      var list = O.notify.forUser(ctx.state, ctx.persona);
      return O.m.nav('Messages', null, '<button class="link-btn text-sm" data-readall>Read all</button>') + O.m.body('<a class="m-card wa-promo" href="#/M10-04">' + icon('message-circle') + '<span class="grow"><b>WhatsApp alerts</b><br><span class="text-xs text-muted">Get these messages on WhatsApp too</span></span>' + icon('chevron-right') + '</a>' + (list.length ? '<div class="m-list">' + list.map(function (n) {
        var link = (n.link || '').replace(/^#\/M6-02\/.*/, '#/M6-01').replace(/^#\/M14-01/, '#/M10-01');
        return '<a href="' + (link || '#/M10-01') + '" data-nid="' + n.id + '" style="' + (n.read ? '' : 'background:var(--blue-50)') + '">' + '<span style="color:var(--blue-700)">' + icon(n.icon) + '</span><span class="grow"><b style="display:block">' + esc(n.title) + '</b><span class="text-sm text-2">' + esc(n.body) + '</span><br><span class="text-xs text-muted">' + O.fmt.dateTime(n.at) + '</span></span></a>';
      }).join('') + '</div>' : '<div class="m-card">' + ui.empty({ icon: 'bell-off', title: 'No messages' }) + '</div>')) + tabs('msg');
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-readall]', function () { O.store.update(function (s) { O.notify.forUser(s, ctx.persona).forEach(function (n) { n.read = true; }); }); });
      O.on(root, 'click', '[data-nid]', function (e, el) { var id = el.getAttribute('data-nid'); O.store.update(function (s) { var n = s.notifications.find(function (x) { return x.id === id; }); if (n) n.read = true; }); });
    }
  });

  O.screen({
    id: 'M10-02', route: '/M10-02/:id', area: 'mobile', title: 'Reply', keep: true,
    render: function (ctx) {
      var g = guard(ctx); if (g) return g;
      var s = ctx.state, a = E().app(s, ctx.params.id);
      if (!a || !a.queries.length) return O.m.nav('Query', '#/M10-01') + O.m.body(ui.empty({ icon: 'message-circle', title: 'No query' }));
      var q = a.queries[a.queries.length - 1], open = a.status === 'query';
      var docs = E().docsFor(s, a.businessId).filter(function (d) { return !(d.expiry && O.parseDate(d.expiry) < O.parseDate(s.meta.today)); });
      return O.m.nav('Query', '#/M9-03/' + a.id) + O.m.body(
        (open ? '<div class="m-card" style="background:#eef0f3"><b>' + icon('circle-pause', 'ic-sm') + ' Clock paused</b><div class="text-sm">Reply by ' + O.fmt.date(q.due) + ' to restart it.</div></div>' : '<div class="m-card">' + ui.alert('ok', 'Reply sent', 'The clock is running again.') + '</div>') +
        '<div class="m-card"><span class="text-xs text-muted">' + esc(O.agency(a.agency).short) + ' · ' + O.fmt.dateTime(q.at) + '</span><p class="mb-0 mt-2" style="white-space:pre-line">' + esc(q.text) + '</p></div>' +
        (q.reply ? '<div class="m-card" style="background:var(--blue-50)"><b>You</b><p class="mb-0">' + esc(q.reply.text) + '</p></div>' : '') +
        (open ? '<div class="m-card"><textarea class="textarea" data-text rows="4" placeholder="Your reply…"></textarea><div class="m-section-title">Attach from locker</div>' + docs.map(function (d) { return '<label class="check mb-2"><input type="checkbox" data-att="' + d.id + '"><span class="text-sm">' + esc(d.title) + '</span></label>'; }).join('') +
          '<button class="btn btn-primary btn-block mt-2" data-send>' + icon('send') + 'Send reply</button><button class="link-btn text-sm mt-2" data-fill>Fill demo reply</button></div>' : '')
      ) + tabs('msg');
    },
    mount: function (ctx, root) {
      var id = ctx.params.id;
      O.on(root, 'click', '[data-fill]', function () {
        O.$('[data-text]', root).value = 'Renewed lease deed and the revised project report attached. Capital is NPR 9.8 billion as in the MoA.';
        O.$$('[data-att]', root).forEach(function (el) { var d = E().doc(O.store.get(), el.getAttribute('data-att')); if (d && /renewed|revised|joint venture/i.test(d.title)) el.checked = true; });
      });
      O.on(root, 'click', '[data-send]', function () {
        var t = O.$('[data-text]', root).value.trim(); if (!t) return;
        var ids = O.$$('[data-att]:checked', root).map(function (el) { return el.getAttribute('data-att'); });
        O.simulate({ system: 'agency', title: 'Sending reply', steps: ['Attaching documents…', 'Delivering to the desk officer…'], result: 'Reply delivered' }).then(function () {
          O.store.update(function (st) { E().replyQuery(st, E().app(st, id), t, ids, O.persona().id); }, { action: 'Query answered (iPhone)', target: id });
          O.router.refresh();
        });
      });
    }
  });

  O.screen({
    id: 'M6-01', route: '/M6-01', area: 'mobile', title: 'Locker',
    render: function (ctx) {
      var g = guard(ctx); if (g) return g;
      var s = ctx.state, seg = ctx.query.seg || 'issued';
      var docs = s.documents.filter(function (d) { return (ctx.persona.businesses || []).indexOf(d.businessId) > -1 && (seg === 'issued' ? d.kind === 'issued' : d.kind !== 'issued'); });
      return O.m.nav('Entity Locker', null, '<a class="link-btn" href="#/M6-03">' + icon('camera') + '</a>') + O.m.body(
        '<div class="seg"><a href="#/M6-01?seg=issued" class="' + (seg === 'issued' ? 'on' : '') + '">Issued</a><a href="#/M6-01?seg=up" class="' + (seg !== 'issued' ? 'on' : '') + '">Uploaded</a></div>' +
        (docs.length ? '<div class="col gap-2 mt-2">' + docs.map(function (d) { return ui.docCard(d, { actions: false }); }).join('') + '</div>' : '<div class="m-card mt-2">' + ui.empty({ icon: 'folder-open', title: 'Nothing here yet' }) + '</div>')
      ) + tabs('locker');
    }
  });

  O.screen({
    id: 'M6-03', route: '/M6-03', area: 'mobile', title: 'Scan document', keep: true,
    render: function (ctx) {
      var g = guard(ctx); if (g) return g;
      return O.m.nav('Scan a document', '#/M6-01') + '<div class="mapp-body" style="padding:0;background:#111">' +
        '<div class="viewfinder"><div class="vf-frame"><span></span><span></span><span></span><span></span></div><p>Place the document inside the frame</p></div>' +
        '<div class="cam-bar"><select class="select" data-type style="max-width:220px"><option value="board-resolution">Board resolution</option><option value="lease-deed">Lease deed</option><option value="jv-agreement">JV agreement</option><option value="other">Other</option></select><button class="shutter" data-shoot title="Capture"></button></div></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-shoot]', function () {
        var type = O.$('[data-type]', root).value, label = O.$('[data-type] option:checked', root).textContent;
        O.simulate({ system: 'agency', title: 'Scanning', subtitle: 'Edge detection and text reading', steps: ['Straightening the page…', 'Reading key fields…'], result: 'Saved to your locker' }).then(function () {
          O.store.update(function (s) { s.documents.unshift({ id: O.uid('d'), businessId: s.session.businessId, type: type, title: label, issuer: 'Self-uploaded (camera)', number: 'SCAN-' + Math.floor(Math.random() * 9000 + 1000), issued: s.meta.today, expiry: null, status: 'self', kind: 'uploaded', usedIn: [] }); }, { action: 'Document scanned (iPhone)' });
          O.go('/M6-01?seg=up');
        });
      });
    }
  });

  /* ---------- M3-02 Assistant (same conversation as the web) ---------- */
  O.screen({
    id: 'M3-02', route: '/M3-02', area: 'mobile', title: 'Assistant', keep: true,
    render: function (ctx) {
      var s = ctx.state, ch = (s.chats || {})[O.chat.key()] || { messages: [], lang: 'en' };
      var ne = ch.lang === 'ne';
      return O.m.nav(ne ? 'सहायक' : 'Assistant', '#/app', '<button class="link-btn text-sm" data-mlang>' + (ne ? 'EN' : 'ने') + '</button>') +
        '<div class="mapp-body m-chat" data-mbody>' + ch.messages.map(function (m) { return O.chat.messageHtml(s, m); }).join('') +
        (ch.messages.length <= 1 ? '<div class="c-suggest">' + O.chat.SUGGEST[ch.lang || 'en'].map(function (q) { return '<button class="chip chip-outline" data-mq="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' : '') + '</div>' +
        '<form class="m-chat-foot" data-mform><input data-min placeholder="' + (ne ? 'प्रश्न लेख्नुहोस्…' : 'Ask a question…') + '"><button class="cw-send" type="submit">' + icon('send-horizontal', 'ic-sm') + '</button></form>';
    },
    mount: function (ctx, root) {
      O.store.update(function (s) { var ch = O.chat.get(s); O.chat.greet(ch); });
      var body = O.$('[data-mbody]', root); if (body) body.scrollTop = body.scrollHeight;
      if (!(O.store.get().chats[O.chat.key()] || {}).messages.length || O.$$('.cm', root).length === 0) O.router.refresh();
      function send(t) { if (!t.trim()) return; O.store.update(function (s) { O.chat.send(s, t.trim()); }); O.router.refresh(); }
      O.$('[data-mform]', root).addEventListener('submit', function (e) { e.preventDefault(); send(O.$('[data-min]', root).value); });
      O.on(root, 'click', '[data-mq]', function (e, el) { send(el.getAttribute('data-mq')); });
      O.on(root, 'click', '[data-mlang]', function () { O.store.update(function (s) { var ch = O.chat.get(s); ch.lang = ch.lang === 'ne' ? 'en' : 'ne'; }); O.router.refresh(); });
      O.on(root, 'click', '[data-chat-act]', function (e, el) {
        var v = el.getAttribute('data-chat-act');
        if (v === 'mode:reg') { O.ui.toast('Log in on the app', 'Choose the investor profile in the Demo bar; NSWIIF AI then knows who you are.', 'info'); return; }
        O.store.update(function (s) { O.chat.action(s, v); });
        if (v.indexOf('griev:') === 0) location.href = 'index.html#/M13-01?from=chat'; else O.router.refresh();
      });
      O.on(root, 'click', '[data-chat-handover]', function () { O.store.update(function (s) { O.chat.handover(s, O.chat.get(s)); }); O.router.refresh(); });
      O.on(root, 'click', '[data-fb]', function (e, el) { var id = el.getAttribute('data-mid'), v = el.getAttribute('data-fb'); O.store.update(function (s) { var m = O.chat.get(s).messages.find(function (x) { return x.id === id; }); if (m) m.fb = v; }); O.router.refresh(); });
    }
  });

  O.screen({
    id: 'MOB-MORE', route: '/more', area: 'mobile', title: 'More',
    render: function (ctx) {
      var p = ctx.persona;
      return O.m.nav('More', null) + O.m.body('<div class="m-card row gap-4">' + (p ? ui.avatar(p.name, p.color) + '<div><b>' + esc(p.name) + '</b><div class="text-xs text-muted">' + esc(p.title) + '</div></div>' : 'Not logged in') + '</div>' +
        '<div class="m-list"><a href="index.html#/M5-01">' + icon('building-2') + '<span class="grow">Business profile (web)</span>' + icon('external-link', 'ic-sm') + '</a><a href="index.html#/M7-01">' + icon('square-pen') + '<span class="grow">Apply for a service (web)</span>' + icon('external-link', 'ic-sm') + '</a>' +
        '<a href="#/M10-04">' + icon('message-circle') + '<span class="grow">WhatsApp alerts</span>' + icon('chevron-right') + '</a>' + '<a href="#" data-open-demobar>' + icon('users') + '<span class="grow">Switch persona (demo)</span>' + icon('chevron-right') + '</a></div>') + tabs('more');
    }
  });
})(window.OSSC);
