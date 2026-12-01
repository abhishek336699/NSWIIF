/* =====================================================================
   iPad app — approving authority and senior officials
   TAB-HOME  decisions waiting, at-risk cases, quick figures
   /decide/:id (M11-06 on tablet)  short summary, risks flagged, e-sign
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };

  function awaiting(s, p) { return s.applications.filter(function (a) { return a.recommendation && O.workflow.isOpen(a.status) && (p.agency === 'OIBN' || a.agency === p.agency); }); }
  function biz(s, id) { return s.businesses.find(function (b) { return b.id === id; }) || {}; }

  O.screen({
    id: 'TAB-HOME', route: '/app', area: 'tablet', title: 'iPad home', lightStatus: true,
    render: function (ctx) {
      var p = ctx.persona, s = ctx.state;
      if (!s.session.loggedIn || !p) {
        return O.m.header('NSWIIF', 'National Single Window for Industry and Investment Facilitation') + O.m.body('<div class="m-card text-center" style="max-width:520px;margin:40px auto;padding:32px"><img src="assets/emblem.png" alt="" style="width:80px"><h3 class="mt-4">Officials\' tablet</h3><p class="text-2">Decisions, e-signatures and performance at a glance.</p><button class="btn btn-primary btn-lg" data-open-demobar>' + icon('log-in') + 'Log in (choose persona)</button></div>');
      }
      if (p.role === 'investor') return O.m.header('NSWIIF', p.name) + O.m.body('<div class="m-card" style="max-width:560px;margin:30px auto">' + ui.empty({ icon: 'tablet', title: 'The iPad app is for officials', text: 'It is used by the Agency profile (decisions, assisted applications at the NSWIIF desk) and by the NSWIIF Manager (project monitoring). Investors use the web workspace or the iPhone app.', action: '<a class="btn btn-primary" href="mobile.html#/app">' + icon('smartphone') + 'Open the iPhone app</a> <a class="btn btn-secondary" href="index.html#/M9-01">' + icon('monitor') + 'Web workspace</a>' }) + '</div>');
      if (p.role === 'admin') return O.m.header('NSWIIF', p.name) + O.m.body('<div class="m-card" style="max-width:560px;margin:30px auto">' + ui.empty({ icon: 'tablet', title: 'No iPad view for administrators', text: 'The administration console is on the web.', action: '<a class="btn btn-primary" href="index.html#/M18-01">' + icon('monitor') + 'Open the console</a>' }) + '</div>');
      var wait = awaiting(s, p);
      var queue = s.applications.filter(function (a) { return (p.agency === 'OIBN' || a.agency === p.agency) && O.workflow.isOpen(a.status); });
      var risky = queue.filter(function (a) { var c = O.clock.evaluate(a.clock).state; return c === 'amber' || c === 'red'; });
      var decided = s.applications.filter(function (a) { return a.agency === p.agency && a.status === 'approved' && a.timeline.some(function (t) { return t.by === p.id; }); });
      return O.m.header('Good morning, ' + p.name.split(' ')[0], p.title, '<span class="mh-btn">' + icon('bell') + '</span>') + O.m.body(
        '<div class="grid grid-3" style="gap:14px">' +
          ui.kpi({ icon: 'pen-line', label: 'Awaiting my decision', value: String(wait.length) }) +
          ui.kpi({ icon: 'timer', label: 'At risk or breached in my agency', value: String(risky.length) }) +
          ui.kpi({ icon: 'badge-check', label: 'Signed by me today', value: String(decided.length) }) + '</div>' +
        '<a class="m-card tab-cta mt-4" href="#/assist">' + icon('user-plus', 'ic-lg') + '<span class="grow"><b>Assisted application at the NSWIIF desk</b><br><span class="text-sm text-2">File for a walk-in investor — services of ' + esc(O.agency(p.agency).short) + ' only; goes straight to the work queue</span></span>' + icon('chevron-right') + '</a>' +
        '<div class="m-section-title mt-4">Decisions waiting for you</div>' +
        (wait.length ? '<div class="m-list">' + wait.map(function (a) {
          return '<a href="#/decide/' + a.id + '">' + icon('file-pen-line', 'ic-lg') + '<span class="grow"><b>' + esc(O.service(a.serviceId).name) + '</b><br><span class="text-sm text-2">' + esc(biz(s, a.businessId).name) + ' · ' + a.id + '</span><br><span class="text-xs text-muted">Recommended by ' + esc((s.users.find(function (u) { return u.id === a.recommendation.by; }) || {}).name) + ' · ' + O.fmt.dateTime(a.recommendation.at) + '</span></span>' + ui.timeClock(a.clock, { compact: true }) + icon('chevron-right') + '</a>';
        }).join('') + '</div>' : '<div class="m-card">' + ui.empty({ icon: 'inbox', title: 'Nothing to sign', text: 'Cases recommended by desk officers appear here.' }) + '</div>') +
        '<div class="m-section-title">At risk in my agency</div><div class="m-list">' + risky.slice(0, 5).map(function (a) {
          return '<div class="m-item"><span class="grow"><b>' + a.id + '</b> · ' + esc(O.service(a.serviceId).name) + '<br><span class="text-xs text-muted">' + esc(biz(s, a.businessId).name) + '</span></span>' + ui.timeClock(a.clock, { compact: true }) + '</div>';
        }).join('') + '</div>');
    }
  });

  O.screen({
    id: 'TAB-DECIDE', route: '/decide/:id', area: 'tablet', title: 'Decision', lightStatus: false,
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, a = E().app(s, ctx.params.id);
      if (!a) return O.m.nav('Decision', '#/app') + O.m.body(ui.empty({ icon: 'file-x', title: 'Case not found' }));
      var b = biz(s, a.businessId), svc = O.service(a.serviceId), sc = E().scrutiny(s, a);
      var rec = a.recommendation;
      if (!O.workflow.isOpen(a.status)) {
        var doc = E().doc(s, a.outputDocId);
        return O.m.nav(a.id, '#/app') + O.m.body('<div class="m-card">' + ui.alert('ok', 'Approved and signed', doc ? doc.title + ' No. ' + esc(doc.number) + ' issued to the investor\'s Entity Locker. The business profile has been updated.' : '') + '</div>' + (doc ? '<div class="m-card">' + O.ui.certificate(doc, b) + '</div>' : ''));
      }
      return O.m.nav('Decision · ' + a.id, '#/app') + O.m.body(
        '<div class="grid" style="grid-template-columns:1.3fr 1fr;gap:14px;align-items:start"><div>' +
          '<div class="m-card"><span class="text-sm text-muted">' + esc(O.agency(a.agency).name) + '</span><h2 style="margin:4px 0">' + esc(svc.name) + '</h2><b>' + esc(b.name) + '</b><div class="text-sm text-2">' + esc(b.activity) + ' · ' + esc(b.location.district) + ' · ' + O.fmt.nprShort(b.investment) + ' (' + b.foreignShare + '% foreign)</div>' +
            '<div class="mt-4">' + ui.timeClock(a.clock) + '</div></div>' +
          '<div class="m-card"><b>' + icon('message-square-text', 'ic-sm') + ' Desk recommendation</b><p class="mb-0 mt-2">' + esc(rec ? rec.note : 'No recommendation yet.') + '</p><div class="text-xs text-muted mt-2">' + esc(rec ? (s.users.find(function (u) { return u.id === rec.by; }) || {}).name + ' · ' + O.fmt.dateTime(rec.at) : '') + '</div></div>' +
          '<div class="m-card"><b>' + icon('history', 'ic-sm') + ' Case history</b><ul class="timeline mt-2">' + a.timeline.slice(-4).reverse().map(function (t) { return '<li class="done"><span class="tl-dot"></span><div class="tl-title">' + esc(O.workflow.status(t.status).label) + '</div><div class="tl-meta">' + O.fmt.dateTime(t.at) + (t.note ? ' · ' + esc(t.note) : '') + '</div></li>'; }).join('') + '</ul></div></div>' +
        '<div><div class="m-card"><b>' + icon('sparkles', 'ic-sm') + ' Risks flagged</b>' + (sc.flags.length ? sc.flags.map(function (f) { return '<div class="flag ' + f.sev + ' mt-2"><b>' + esc(f.title) + '</b><div class="text-xs">' + esc(f.why) + '</div></div>'; }).join('') : '<p class="text-sm mt-2 mb-2" style="color:var(--ok)">' + icon('circle-check', 'ic-sm') + ' No open risks</p>') +
            '<div class="text-xs text-muted">' + sc.passes.length + ' checks passed</div></div>' +
          '<div class="m-card"><b>' + icon('files', 'ic-sm') + ' Documents</b><div class="col gap-2 mt-2 text-sm">' + sc.docs.map(function (d) { return '<span>' + icon('file-text', 'ic-sm') + ' ' + esc(d.title) + '</span>'; }).join('') + '</div></div>' +
          '<div class="m-card"><button class="btn btn-success btn-lg btn-block" data-approve>' + icon('signature') + 'Approve and e-sign</button><button class="btn btn-secondary btn-block mt-2" data-return>' + icon('undo-2') + 'Return to desk</button><button class="btn btn-danger btn-block mt-2" data-reject>' + icon('circle-x') + 'Reject</button></div></div></div>');
    },
    mount: function (ctx, root) {
      var p = ctx.persona, id = ctx.params.id;
      O.on(root, 'click', '[data-approve]', function () {
        O.simulate({ system: 'esign', title: 'Digital signature', subtitle: p.name + ', ' + O.agency(p.agency).short, steps: ['Reading signing certificate…', 'Signing the decision and certificate…', 'Issuing certificate to the Entity Locker…'], result: 'Approved — certificate issued' }).then(function () {
          O.store.update(function (st) { E().approve(st, E().app(st, id), p.id); }, { action: 'Approved and e-signed (iPad)', target: id });
        });
      });
      O.on(root, 'click', '[data-return]', function () { O.store.update(function (st) { var a = E().app(st, id); a.recommendation = null; a.timeline.push({ at: O.store.now(), status: a.status, by: p.id, note: 'Returned to desk for further review' }); }); O.go('/app'); });
      O.on(root, 'click', '[data-reject]', function () { O.store.update(function (st) { E().reject(st, E().app(st, id), p.id, 'Does not meet eligibility conditions'); }); });
    }
  });
  /* ---------- TAB-ASSIST Assisted application on the iPad (brief §4.2, §5.1) — same module as web M11-08 ---------- */
  O.screen({
    id: 'TAB-ASSIST', route: '/assist', area: 'tablet', title: 'Assisted application', keep: true,
    render: function (ctx) {
      var p = ctx.persona;
      if (!ctx.state.session.loggedIn || !p || (p.role !== 'agency' && p.role !== 'manager')) return O.m.nav('Assisted application', '#/app') + O.m.body('<div class="m-card">' + ui.empty({ icon: 'user-round-cog', title: 'For the NSWIIF desk', text: 'Choose the Agency profile or the NSWIIF Manager in the demo bar.', action: '<button class="btn btn-primary" data-open-demobar>Choose profile</button>' }) + '</div>');
      return O.m.nav('Assisted application', '#/app') + O.m.body('<p class="text-sm text-2" style="margin:0 0 12px">Walk-in investor at the NSWIIF desk. Same form and rules as online; the application goes straight to the work queue.</p>' + O.assisted.render(ctx, { base: '/assist', device: 'tablet' }));
    },
    mount: function (ctx, root) { if (O.assisted && ctx.persona && (ctx.persona.role === 'agency' || ctx.persona.role === 'manager')) O.assisted.mount(ctx, root, { base: '/assist', device: 'tablet' }); }
  });
})(window.OSSC);
