/* =====================================================================
   Round 4 — aftercare "Later" screens (SoP Annex 8 operating model)
   M14-07 Aftercare (established projects only): New request / My aftercare requests,
          case manager panel; lifecycle T0–T5, classes A/B/C
   M14-03 Incentive claims · M14-04 Expansion and changes
   M14-05 Repatriation tracker · M14-06 Exit and closure checklist
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, C = function () { return O.charts; };
  var INV = ['investor'];
  function L(s) { s.later = s.later || {}; ['claims', 'tickets', 'repat'].forEach(function (k) { s.later[k] = s.later[k] || []; }); s.later.exit = s.later.exit || {}; return s.later; }
  function head(t, lead, crumbs, actions) { return O.shell.wsHead(t, lead, actions, crumbs); }
  var CRUMB = { label: 'Aftercare', href: '#/M14-07' };

  /* Annex 8 §2 lifecycle and §3 ticket classes */
  var STAGES = [['T0', 'PDA / PIA signed'], ['T1', 'Financial close'], ['T2', 'Construction'], ['T3', 'Operations'], ['T4', 'Expansion'], ['T5', 'Exit / handover']];
  var STAGE_OF = { new: 0, setup: 1, construction: 2, operating: 3 };
  var CLASSES = {
    A: { label: 'Class A — statutory critical path', ack: 1, resolve: 30, sub: 'Permits, foreign exchange, land, environment and social' },
    B: { label: 'Class B — operational', ack: 1, resolve: 15, sub: 'Utilities, immigration, customs, tax' },
    C: { label: 'Class C — advisory', ack: 2, resolve: 10, sub: 'Expansion, local linkages, policy questions' }
  };
  var CATS = [['Land or environment permit stuck', 'A'], ['Foreign exchange / NRB issue', 'A'], ['Power, water or road access', 'B'], ['Visa or work permit', 'B'], ['Customs clearance', 'B'], ['Tax or VAT issue', 'B'], ['Expansion advice', 'C'], ['Local suppliers and linkages', 'C'], ['Policy question', 'C']];

  function stageIdx(b) { return STAGE_OF[b.status] != null ? STAGE_OF[b.status] : 0; }
  function segment(b) { return b.investment >= 6e9 ? ['Strategic', 'Quarterly executive review'] : b.status === 'operating' ? ['Growth', 'Expansion potential in 12–24 months'] : ['Stabilise', 'Monthly check-in']; }

  function tickets(s, b) { return L(s).tickets.filter(function (t) { return t.biz === b.id; }); }

  /* Spec §8: Aftercare is available only for an ESTABLISHED project */
  function project(s, b) { return (s.projects || []).find(function (p) { return p.businessId === b.id; }) || null; }
  function gate(ctx) {
    var s = ctx.state, b = O.business(), prj = project(s, b);
    if (prj && prj.established) return null;
    var u = ctx.persona, est = (s.projects || []).filter(function (p) { return p.established && (u.businesses || []).indexOf(p.businessId) > -1; });
    var stage = prj ? { 'pre-registration': 'Pre-registration', 'pre-establishment': 'Pre-establishment', 'post-establishment': 'Post-establishment' }[prj.stage] || prj.stage : 'not yet started';
    return head('Aftercare', 'Support after your project is established — operations, expansion, repatriation and exit.', [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Aftercare' }]) +
      '<div class="card card-pad aft-gate"><div class="row gap-4" style="align-items:flex-start">' + '<span class="aft-gate-ic">' + icon('lock') + '</span><div class="grow">' +
      '<h3 class="mt-0">Aftercare starts once your project is established</h3><p><b>' + esc(b.name) + '</b>' + (prj ? ' — ' + esc(prj.name) : '') + ' is at the <b>' + esc(stage) + '</b> stage. Aftercare covers operating projects: incentive claims, expansion, repatriation, operational issues and exit.</p>' +
      '<p class="text-sm text-muted">Until then, your applications, approval plan and compliance calendar keep you on track.</p>' +
      '<div class="row row-wrap gap-2"><a class="btn btn-secondary" href="#/M9-04">' + icon('route') + 'My plans</a><a class="btn btn-secondary" href="#/M9-02">' + icon('files') + 'My applications</a></div>' +
      (est.length ? '<hr><p class="text-sm mb-2"><b>Your established project' + (est.length > 1 ? 's' : '') + ':</b></p>' + est.map(function (p) { var eb = s.businesses.find(function (x) { return x.id === p.businessId; }) || {}; return '<a class="btn btn-primary" href="#/M14-07?biz=' + p.businessId + '">' + icon('handshake') + 'Open Aftercare for ' + esc(eb.name || p.name) + '</a>'; }).join(' ') : '') +
      '</div></div></div>';
  }
  O.aftercareGate = gate;

  var SERVICES = [['M14-03', 'badge-percent', 'Incentive claims', 'Tax and customs concessions under the Industrial Enterprises Act'], ['M14-04', 'expand', 'Expansion and changes', 'Capacity, ownership or location changes'],
    ['M14-05', 'banknote', 'Repatriation', 'Dividends, loan repayments and sale proceeds'], ['M15-03', 'file-up', 'Progress update', 'Monthly report on your project'], ['M14-06', 'door-open', 'Exit and closure', 'Checklist for winding up or handover']];
  var CAT_IC = { A: 'shield-alert', B: 'wrench', C: 'lightbulb' };
  var STEPS = ['Received', 'Assigned to a case manager', 'In progress', 'Resolved'];
  function stepOf(t) { return { assigned: 1, acknowledged: 1, 'in progress': 2, 'waiting for investor': 2, escalated: 2, resolved: 3 }[t.status] || 0; }
  var AC_KIND = { received: ['Received — awaiting assignment', 'warn', 'inbox'], assigned: ['Assigned', 'info', 'user-round-check'], 'in progress': ['In progress', 'info', 'loader'], 'waiting for investor': ['Waiting for you', 'warn', 'user-round'], resolved: ['Resolved', 'ok', 'circle-check'], escalated: ['Escalated to the NSWIIF Head', 'bad', 'circle-arrow-up'] };

  /* ---------------- M14-07 Aftercare (sequential; New request / My aftercare requests) ---------------- */
  O.screen({
    id: 'M14-07', route: '/M14-07', aliases: ['/aftercare'], area: 'investor', roles: INV, title: 'Aftercare', keep: true,
    render: function (ctx) {
      var g = gate(ctx); if (g) return g;
      var s = ctx.state, b = O.business(), prj = project(s, b), si = stageIdx(b), seg = segment(b), cse = O.engine.caseOf(s, b.id), acm = (cse && O.engine.caseManager(s, cse)) || { name: 'Not assigned yet', title: '' };
      var tab = ctx.query.tab === 'mine' ? 'mine' : 'new', list = tickets(s, b).sort(function (x, y) { return x.at < y.at ? 1 : -1; }), open = list.filter(function (t) { return t.status !== 'resolved'; }).length;
      var st = function (t) { var k = AC_KIND[t.status] || [t.status, 'idle', 'circle']; return ui.chip(k[0], k[1], k[2]); };
      var body = '';
      if (tab === 'new') {
        body = '<h4 class="aft-h">' + icon('life-buoy') + ' Ask your case manager for help</h4><div class="aft-list">' + CATS.map(function (c, i) {
          var k = CLASSES[c[1]];
          return '<div class="aft-row" data-row="' + i + '"><div class="aft-row-head"><span class="aft-ic cls-' + c[1] + '">' + icon(CAT_IC[c[1]]) + '</span><div class="grow"><b>' + esc(c[0]) + '</b><div class="text-xs text-muted">' + esc(k.label) + ' · acknowledged within ' + k.ack + ' working day' + (k.ack > 1 ? 's' : '') + ', resolved within ' + k.resolve + '</div></div>' +
            '<button class="btn btn-secondary btn-sm" data-start="' + i + '">' + icon('play', 'ic-sm') + 'Start</button></div>' +
            '<div class="aft-form hidden" data-form="' + i + '"><div class="field"><label>Subject <span class="req">*</span></label><input class="input" data-subj placeholder="In one line, what do you need?"></div>' +
            '<div class="field"><label>Details</label><textarea class="textarea" rows="3" data-det placeholder="What has happened so far, who you have contacted, any reference numbers"></textarea></div>' +
            '<div class="row gap-2"><button class="btn btn-primary" data-send="' + i + '">' + icon('send') + 'Send to my case manager</button><button class="btn btn-ghost" data-cancel="' + i + '">Cancel</button></div></div></div>';
        }).join('') + '</div>' +
        '<h4 class="aft-h mt-4">' + icon('layers') + ' Aftercare services</h4><div class="aft-list">' + SERVICES.map(function (x) {
          return '<div class="aft-row"><div class="aft-row-head"><span class="aft-ic">' + icon(x[1]) + '</span><div class="grow"><b>' + x[2] + '</b><div class="text-xs text-muted">' + x[3] + '</div></div><a class="btn btn-secondary btn-sm" href="#/' + x[0] + '">' + icon('play', 'ic-sm') + 'Start</a></div></div>';
        }).join('') + '</div>';
      } else {
        body = list.length ? '<div class="aft-list">' + list.map(function (t) {
          var c = CLASSES[t.cls], k = stepOf(t);
          return '<details class="aft-row aft-req"' + (ctx.query.open === t.id ? ' open' : '') + '><summary class="aft-row-head"><span class="aft-ic cls-' + t.cls + '">' + icon(CAT_IC[t.cls]) + '</span><div class="grow"><b>' + esc(t.subject) + '</b><div class="text-xs text-muted">' + t.id + ' · ' + esc(t.cat) + ' · raised ' + O.fmt.date(t.at) + '</div></div>' + st(t) + icon('chevron-down') + '</summary>' +
            '<div class="aft-detail">' + ui.hstepper(STEPS.map(function (x, i) { return { label: x, state: i < k || (k === 3 && i === 3) ? 'done' : i === k ? 'current' : '' }; })) +
            '<dl class="kv mt-4"><dt>Class</dt><dd>' + esc(c.label) + '</dd><dt>Resolve by</dt><dd>' + O.fmt.date(O.clock.addWorkingDays(t.at, c.resolve)) + '</dd>' + (t.detail ? '<dt>Your details</dt><dd>' + esc(t.detail) + '</dd>' : '') + '</dl>' +
            '<div class="text-sm mt-2">' + icon('user-round-check', 'ic-sm') + ' Case manager: <b>' + esc(t.assignedTo ? ((s.users.find(function (u) { return u.id === t.assignedTo; }) || {}).name || '') : 'not assigned yet — the NSWIIF assigns one') + '</b></div>' +
            (t.history || []).filter(function (h) { return h.kind === 'update' || h.status === 'assigned'; }).map(function (h) { var hu = s.users.find(function (u) { return u.id === h.by; }) || {}; return '<div class="msg off"><b>' + esc(hu.name || 'NSWIIF') + (hu.role === 'casemanager' ? ' (case manager)' : hu.role === 'manager' ? ' (NSWIIF Manager)' : '') + '</b> · <span class="text-xs text-muted">' + O.fmt.dateTime(h.at) + '</span><p class="mb-0">' + esc(h.text) + '</p></div>'; }).join('') +
            (t.status === 'waiting for investor' ? '<div class="field mt-2"><label>Your answer to the case manager</label><textarea class="textarea" rows="2" data-ac-reply="' + t.id + '"></textarea></div><button class="btn btn-primary btn-sm" data-ac-send="' + t.id + '">' + icon('send', 'ic-sm') + 'Send</button>' : '') +
            (t.status === 'resolved' ? (t.csat ? '<p class="text-xs text-muted mb-0">You rated this ' + t.csat + ' / 5. Thank you.</p>' : '<div class="row gap-2 mt-2"><span class="text-sm">How satisfied are you?</span>' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="btn btn-ghost btn-sm" data-csat="' + t.id + '" data-n="' + n + '">' + n + '</button>'; }).join('') + '</div>') : '') +
            '</div></details>';
        }).join('') + '</div>' : ui.empty({ icon: 'inbox', title: 'No aftercare requests yet', text: 'Start one from the New request tab.' });
      }
      return head('Aftercare', 'Support for <b>' + esc(b.name) + '</b> after establishment' + (prj && prj.establishedOn ? ' (operating since ' + O.fmt.date(prj.establishedOn) + ')' : '') + ' — SoP Annex 8.', [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Aftercare' }]) +
        '<div class="aft-layout"><div class="aft-main col gap-4">' +
          '<div class="card card-pad"><div class="row row-between mb-2"><h4 class="mb-0">Where your project is</h4>' + ui.chip(seg[0] + ' segment', 'info', 'target') + '</div>' +
            ui.hstepper(STAGES.map(function (x, i) { return { label: x[0] + ' ' + x[1], state: i < si ? 'done' : i === si ? 'current' : '' }; })) +
            '<p class="text-sm text-muted mt-2 mb-0">' + icon('info', 'ic-sm') + ' ' + esc(seg[1]) + '. Your Aftercare Service Plan is updated at each stage.</p></div>' +
          '<div class="card"><div class="tabs">' + [['new', 'New request'], ['mine', 'My aftercare requests (' + list.length + ')']].map(function (t) { return '<a href="#/M14-07?tab=' + t[0] + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + '</a>'; }).join('') + '</div><div class="card-body">' + body + '</div></div></div>' +
        '<aside class="aft-side col gap-4"><div class="card card-pad"><h4>Your Aftercare Case Manager</h4><div class="row gap-4">' + ui.avatar(acm.name, acm.color) + '<div><b>' + esc(acm.name) + '</b><div class="text-sm text-muted">NSWIIF case manager · Invest Nepal</div><div class="text-xs mt-1">' + icon('phone', 'ic-sm') + ' 01-XXXXXXX ext. 214 ' + ui.todoTag('contacts') + '</div></div></div>' +
          '<div class="kpi-mini mt-4"><div><b>' + open + '</b><span>open requests</span></div><div><b>' + (list.length - open) + '</b><span>resolved</span></div></div>' +
          '<p class="text-xs text-muted mt-2 mb-0">One contact from PDA/PIA to handover. Escalation: case manager → NSWIIF Head → ICC chaired by the CEO.</p>' +
          '<a class="btn btn-secondary btn-block mt-4" href="#/M13-01">' + icon('megaphone') + 'Not resolved? Raise a grievance</a></div></aside></div>';
    },
    mount: function (ctx, root) {
      if (ctx.query.biz && (ctx.persona.businesses || []).indexOf(ctx.query.biz) > -1 && O.store.get().session.businessId !== ctx.query.biz) { O.store.update(function (s) { s.session.businessId = ctx.query.biz; }); O.go('/M14-07'); return; }
      if (gate(ctx)) return;
      O.on(root, 'click', '[data-start]', function (e, el) { var i = el.getAttribute('data-start'); O.$$('[data-form]', root).forEach(function (f) { f.classList.toggle('hidden', f.getAttribute('data-form') !== i || !f.classList.contains('hidden')); }); var inp = O.$('[data-form="' + i + '"] [data-subj]', root); if (inp) inp.focus(); });
      O.on(root, 'click', '[data-cancel]', function (e, el) { O.$('[data-form="' + el.getAttribute('data-cancel') + '"]', root).classList.add('hidden'); });
      O.on(root, 'click', '[data-send]', function (e, el) {
        var i = +el.getAttribute('data-send'), f = O.$('[data-form="' + i + '"]', root), c = CATS[i], subj = O.$('[data-subj]', f).value.trim(), det = O.$('[data-det]', f).value.trim();
        if (subj.length < 5) { ui.toast('Add a subject', 'Say in one line what you need.', 'warn'); return; }
        O.simulate({ system: 'agency', title: 'Aftercare request', subtitle: 'NSWIIF aftercare module', steps: ['Creating the request…', 'Sending it to the NSWIIF for assignment…'], result: 'Request received' }).then(function () {
          var id;
          O.store.update(function (s) {
            var b = O.business(); id = 'AC-2026-0' + (340 + L(s).tickets.length);
            var t = { id: id, biz: b.id, cat: c[0], cls: c[1], subject: subj, detail: det, at: s.meta.today, status: 'received', csat: null, history: [] };
            L(s).tickets.unshift(t);
            O.engine.ac.add(s, t, 'Request raised' + (ctx.persona.role === 'casemanager' ? ' by the case manager on behalf of the investor' : ' by the investor'), 'received');
            O.notify.add(s, { to: 'role:manager', type: 'info', title: 'New aftercare request (Class ' + c[1] + ') — assign a case manager', body: b.name + ': ' + subj, link: '#/manager?tab=aftercare&open=' + id });
            O.notify.add(s, { to: ctx.persona.id, type: 'info', title: 'Aftercare request ' + id, body: 'Received by the NSWIIF — Class ' + c[1] + ', resolve within ' + CLASSES[c[1]].resolve + ' working days. A case manager is assigned next.', link: '#/M14-07?tab=mine&open=' + id });
          }, { action: 'Aftercare request raised', target: id });
          ui.toast('Request ' + id + ' sent', 'The NSWIIF assigns it to your case manager.', 'ok'); O.go('/M14-07?tab=mine&open=' + id);
        });
      });
      O.on(root, 'click', '[data-ac-send]', function (e, el) {
        var id = el.getAttribute('data-ac-send'), txt = (O.$('[data-ac-reply="' + id + '"]', root) || {}).value || '';
        if (txt.trim().length < 3) { ui.toast('Write your answer first', '', 'warn'); return; }
        O.store.update(function (s) { var t = O.engine.ac.get(s, id); O.engine.ac.add(s, t, 'Investor: ' + txt.trim(), 'in progress', { kind: 'update' }); if (t.assignedTo) O.notify.add(s, { to: t.assignedTo, type: 'info', title: 'The investor answered ' + id, body: txt.trim(), link: '#/cm/aftercare/' + id }); }, { action: 'Aftercare information sent', target: id });
        ui.toast('Sent to your case manager', '', 'ok'); O.router.refresh();
      });
      O.on(root, 'click', '[data-csat]', function (e, el) {
        var id = el.getAttribute('data-csat'), n = +el.getAttribute('data-n');
        O.store.update(function (s) { var t = L(s).tickets.find(function (x) { return x.id === id; }); if (t) t.csat = n; }, { action: 'Aftercare CSAT given', target: id });
        ui.toast('Thank you for rating', 'Ratings feed the NSWIIF satisfaction (CSAT) report.', 'ok'); O.router.refresh();
      });
    }
  });

  /* ---------------- M14-03 Incentive claims ---------------- */
  var INCENTIVES = [
    { id: 'inc-tour', name: 'Tourism industry above NPR 2 billion — income tax exemption', law: 'Industrial Enterprises Act 2076 s.24(2)(k)', agency: 'IRD', rate: '100% for the first 5 years of transactions, then 50% for 3 years', docs: ['Industry registration certificate', 'Proof of investment above NPR 2 billion', 'Audited financial statements', 'DoI recommendation'] },
    { id: 'inc-cust', name: 'Minimum customs duty on machinery', law: 'Industrial Enterprises Act 2076 s.25(e)', agency: 'DOC', rate: 'Minimum customs duty rate on machinery, generators and industrial equipment', docs: ['Pro-forma invoice and packing list', 'DoI recommendation letter', 'Machinery list'] },
    { id: 'inc-energy', name: 'Hydropower / renewable energy income tax exemption', law: 'Industrial Enterprises Act 2076 s.24(2)(i)', agency: 'IRD', rate: '100% for 10 years, then 50% for 5 years', docs: ['Generation licence', 'Commercial operation certificate', 'Audited financial statements'] },
    { id: 'inc-mfg', name: 'Manufacturing industry concession', law: 'Industrial Enterprises Act 2076 s.24(2)(a), (h)', agency: 'IRD', rate: '20% off the tax rate (+5% on exports); 100% for 5 years and 50% for 3 if above NPR 1 bn and 500+ jobs', docs: ['Industry registration certificate', 'Employment records', 'Audited financial statements'] },
    { id: 'inc-jobs', name: 'Employment-based concession', law: 'Industrial Enterprises Act 2076 s.24(2)(m)', agency: 'IRD', rate: '15% (300+ Nepali employees) or 25% (1,200+); +15% if half are women, Dalit or persons with disabilities', docs: ['SSF contribution records', 'Employee list', 'Audited financial statements'] }
  ];
  function claimSeed(b) { return b.status === 'new' ? [] : [{ id: 'CL-2026-0113', biz: b.id, inc: 'inc-cust', period: 'FY 2082/83', amount: 18400000, at: '2026-09-14', status: 'approved', note: 'Approved by the Department of Customs; letter in your Entity Locker.' }]; }
  O.screen({
    id: 'M14-03', route: '/M14-03', area: 'investor', roles: INV, title: 'Incentive claims', keep: true,
    render: function (ctx) {
      var gt = gate(ctx); if (gt) return gt;
      var s = ctx.state, b = O.business(), q = ctx.query.inc || (b.sector === 'tourism' ? 'inc-tour' : b.sector === 'energy' ? 'inc-energy' : 'inc-cust'), sel = INCENTIVES.find(function (i) { return i.id === q; }) || INCENTIVES[1];
      var claims = L(s).claims.filter(function (c) { return c.biz === b.id; }).concat(claimSeed(b));
      var stChip = function (c) { return c.status === 'approved' ? ui.chip('Approved', 'ok', 'circle-check') : ui.chip('Under review · ' + O.agency(INCENTIVES.find(function (i) { return i.id === c.inc; }).agency).short, 'warn', 'clock'); };
      return head('Incentive claims', 'Concessions ' + esc(b.name) + ' may be eligible for under the Industrial Enterprises Act 2076, and claims you have made.', [CRUMB, { label: 'Incentive claims' }]) +
        ui.alert('info', 'Eligibility is checked by the agency', 'The single window prepares the claim; the Department of Industry recommends it (about 20 working days, SoP) and the agency that grants the concession decides.') +
        '<div class="grid mt-4" style="grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);align-items:start"><div class="card"><div class="card-head"><h4>Incentives</h4></div><div class="card-body col gap-2">' +
          INCENTIVES.map(function (i) { return '<button class="option' + (i.id === sel.id ? ' selected' : '') + '" data-href="#/M14-03?inc=' + i.id + '">' + icon('badge-percent') + '<span><span class="o-title">' + esc(i.name) + '</span><span class="o-sub">' + esc(i.rate) + '</span><span class="o-sub">' + esc(i.law) + ' · ' + esc(O.agency(i.agency).name) + '</span></span></button>'; }).join('') + '</div></div>' +
        '<div class="card card-pad"><h4>' + icon('file-plus-2') + ' Claim: ' + esc(sel.name) + '</h4><div class="grid grid-2"><div class="field"><label>Period</label><select class="select" data-per><option>FY 2082/83</option><option>FY 2083/84</option></select></div><div class="field"><label>Amount claimed (NPR)</label><input class="input" type="number" data-amt value="12500000"></div></div>' +
          '<div class="field"><label>Documents (from your Entity Locker)</label>' + sel.docs.map(function (d) { return '<label class="check mb-2"><input type="checkbox" checked><span>' + esc(d) + ' ' + ui.sourceTag('Entity Locker') + '</span></label>'; }).join('') + '</div>' +
          '<button class="btn btn-primary btn-block" data-claim="' + sel.id + '">' + icon('send') + 'Sign with OTP and submit claim</button></div></div>' +
        '<div class="card mt-4"><div class="card-head"><h4>My claims</h4></div>' + ui.table([{ key: 'id', label: 'Claim', render: function (c) { return '<b>' + c.id + '</b>'; } }, { key: 'i', label: 'Incentive', render: function (c) { return esc(INCENTIVES.find(function (i) { return i.id === c.inc; }).name); } }, { key: 'p', label: 'Period', render: function (c) { return esc(c.period); } },
          { key: 'a', label: 'Amount (NPR)', num: true, render: function (c) { return O.fmt.num(c.amount); } }, { key: 'd', label: 'Submitted', render: function (c) { return O.fmt.date(c.at); } }, { key: 's', label: 'Status', render: stChip }], claims, { empty: 'No claims yet.' }) + '</div>';
    },
    mount: function (ctx, root) {
      if (gate(ctx)) return;
      O.on(root, 'click', '[data-claim]', function (e, el) {
        var inc = el.getAttribute('data-claim'), amt = +O.$('[data-amt]', root).value || 0, per = O.$('[data-per]', root).value, agency = INCENTIVES.find(function (i) { return i.id === inc; }).agency;
        O.simulate({ system: 'otp', title: 'Sign and send claim', subtitle: 'To ' + O.agency(agency).name, steps: ['OTP confirmed — claim signed', 'Sending claim to ' + O.agency(agency).short + '…'], result: 'Claim submitted' }).then(function () {
          O.store.update(function (s) { L(s).claims.unshift({ id: 'CL-2026-0' + (140 + L(s).claims.length), biz: O.business().id, inc: inc, period: per, amount: amt, at: s.meta.today, status: 'review' }); }, { action: 'Incentive claim submitted' });
          ui.toast('Claim submitted', 'You will be told when ' + O.agency(agency).short + ' decides.', 'ok'); O.router.refresh();
        });
      });
    }
  });

  /* ---------------- M14-04 Expansion and changes ---------------- */
  /* Changes after registration that need DoI approval — doind.gov.np post-registration requirements and FAQ */
  var CHANGES = [
    { id: 'cap', icon: 'trending-up', title: 'Increase capital or capacity, or add objectives', sub: 'More rooms, MW, tonnes per day', svcs: ['DOI-AMEND', 'MOFE-IEE', 'NEA-PERM', 'DOC-EXEMPT'], docs: ['Application form \'Kha\'', 'Production details', 'Comparison of approved and additional capacity and capital'], note: 'If the increase crosses the IEE/EIA threshold (for hotels: 51–100 beds IEE, over 100 beds EIA), a new environmental study is needed.' },
    { id: 'power', icon: 'zap', title: 'Increase electricity load', sub: 'More installed power', svcs: ['DOI-AMEND', 'NEA-PERM'], docs: ['Proof of installed electricity', 'Approved machinery list', 'Proposed additional power'], note: 'NEA load enhancement takes 10–15 working days (SoP).' },
    { id: 'own', icon: 'users', title: 'Change ownership or bring in a foreign investor', sub: 'Share transfer to a new partner', svcs: ['OCR-SHARE', 'DOI-AMEND', 'DOI-FDI', 'NRB-FDI'], docs: ['Requests from transferor and transferee', 'Share transfer agreement', 'Board minute', 'Shareholder list certified by the OCR', 'Auditor\'s report', 'Tax clearance', 'Financial Credibility Certificate of the investor'], note: 'Foreign investment in an existing industry below NPR 20 million per investor is not considered (doind.gov.np).' },
    { id: 'loc', icon: 'map-pin', title: 'Move the industry', sub: 'Relocation to a new site', svcs: ['DOI-AMEND', 'LAND-LEASE', 'MOFE-IEE'], docs: ['Application', 'Decision of the company\'s general meeting', 'IEE or EIA report (if required)', 'Land or building certificate, or lease agreement'], note: 'Land and environment approvals depend on the new site.' },
    { id: 'ext', icon: 'calendar-plus', title: 'Extend the date to start operation', sub: 'More time to finish set-up', svcs: ['DOI-AMEND'], docs: ['Application', 'Progress report and future work plan', 'Prior approval letter for operation', 'Details of work done so far'], note: 'Apply before the approved date expires.' },
    { id: 'fdi', icon: 'landmark', title: 'Foreign loan or technology transfer', sub: 'Loan, licence or know-how agreement', svcs: ['DOI-TTA', 'NRB-LOAN', 'NRB-FDI'], docs: ['Loan agreement or technology transfer agreement', 'Board minute of the recipient company', 'Industry registration certificate', 'Company profile of the lender or supplier'], note: 'NRB consents to foreign loans before drawdown (30 working days, SoP).' }
  ];
  O.screen({
    id: 'M14-04', route: '/M14-04', area: 'investor', roles: INV, title: 'Expansion and changes',
    render: function (ctx) {
      var gt = gate(ctx); if (gt) return gt;
      var b = O.business(), sel = CHANGES.find(function (c) { return c.id === ctx.query.c; }) || CHANGES[0];
      var svcs = sel.svcs.map(O.service), days = svcs.reduce(function (m, x) { return Math.max(m, x.days || 0); }, 0);
      return head('Expansion and changes', 'Tell us what is changing at ' + esc(b.name) + ' and we list the approvals — using your existing profile, so you only fill in what is new.', [CRUMB, { label: 'Expansion and changes' }]) +
        '<div class="grid" style="grid-template-columns:minmax(260px,1fr) minmax(0,1.6fr);align-items:start"><div class="col gap-2">' + CHANGES.map(function (c) { return '<button class="option' + (c === sel ? ' selected' : '') + '" data-href="#/M14-04?c=' + c.id + '">' + icon(c.icon) + '<span><span class="o-title">' + c.title + '</span><span class="o-sub">' + c.sub + '</span></span></button>'; }).join('') + '</div>' +
        '<div class="card"><div class="card-head"><h4>' + icon(sel.icon) + ' ' + sel.title + ': approvals you need</h4>' + ui.chip(svcs.length + ' approvals', 'info') + '</div><div class="card-body">' +
          '<table class="table"><thead><tr><th>Approval</th><th>Agency</th><th class="num">Time standard</th></tr></thead><tbody>' + svcs.map(function (x) { return '<tr><td><a href="#/M1-04/' + x.id + '">' + esc(x.name) + '</a></td><td>' + esc(O.agency(x.agency).short) + '</td><td class="num">' + (x.days ? O.fmt.days(x.days) : '—') + '</td></tr>'; }).join('') + '</tbody></table>' +
          '<h5 class="mt-4">Documents (doind.gov.np)</h5><ul class="text-sm">' + sel.docs.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' + ui.alert('info', null, esc(sel.note)) +
          '<div class="row row-between mt-4"><span class="text-sm text-muted">Longest single approval: <b>' + O.fmt.days(days) + '</b>. Prefilled from your business profile ' + ui.sourceTag('profile') + '</span><a class="btn btn-primary" href="#/M7-01?add=' + sel.svcs.join(',') + '">' + icon('square-pen') + 'Start one combined application</a></div></div></div></div>';
    }
  });

  /* ---------------- M14-05 Repatriation tracker ---------------- */
  var REPAT_STEPS = ['Request', 'IBN recommendation', 'Tax clearance (IRD)', 'NRB approval', 'Funds sent'];
  /* Documents per type — doind.gov.np repatriation page; NRB list from SoP §5.3 */
  var REPAT_DOCS = {
    'Dividend': ['Bank certificate of the investment made (first time only)', 'Auditor\'s report with balance sheet and profit and loss account', 'Tax clearance certificate', 'Proof of dividend declaration (board resolution)', 'FDI recording certificate (NRB)'],
    'Loan principal': ['Bank certificate of the loan brought into Nepal', 'Letter approving the loan agreement', 'Tax clearance certificate'],
    'Loan interest': ['Bank certificate of the loan brought into Nepal', 'Letter approving the loan agreement', 'Tax clearance certificate', 'Proof of tax deducted at source on interest'],
    'Royalty / technical fee': ['Approved technology transfer / licence agreement', 'Amount due certified by the auditor', 'Certificate of income tax paid on the royalty'],
    'Sale proceeds of shares': ['Proof of investment and number of shares', 'Company letter on the share transfer, certified by the OCR', 'DoI prior approval (if sold to a foreign national)', 'Tax clearance certificate', 'Board of directors\' resolution']
  };
  function repatSeed(b) {
    if (!b.foreignShare || b.status === 'new') return [];
    return [
      { id: 'RP-2025-0042', biz: b.id, kind: 'Dividend', fy: 'FY 2080/81', npr: 182000000, usd: 1365000, at: '2025-02-10', step: 4, ref: 'NRB/FXM/2081/1182' },
      { id: 'RP-2026-0019', biz: b.id, kind: 'Dividend', fy: 'FY 2081/82', npr: 214000000, usd: 1592000, at: '2026-01-22', step: 4, ref: 'NRB/FXM/2082/0417' },
      { id: 'RP-2026-0077', biz: b.id, kind: 'Loan interest', fy: 'H1 2083', npr: 61000000, usd: 452000, at: '2026-11-17', step: 3, ref: null }
    ];
  }
  O.screen({
    id: 'M14-05', route: '/M14-05', area: 'investor', roles: INV, title: 'Repatriation tracker', keep: true,
    render: function (ctx) {
      var gt = gate(ctx); if (gt) return gt;
      var s = ctx.state, b = O.business();
      var list = L(s).repat.filter(function (r) { return r.biz === b.id; }).concat(repatSeed(b));
      var crumbs = [CRUMB, { label: 'Repatriation' }];
      if (!b.foreignShare) return head('Repatriation tracker', esc(b.name)) + ui.empty({ icon: 'banknote', title: 'Not applicable', text: 'Repatriation applies to businesses with foreign investment. ' + b.name + ' is fully Nepali-owned.' });
      var sent = list.filter(function (r) { return r.step === 4; }).reduce(function (n, r) { return n + r.npr; }, 0);
      var form = '<div class="card card-pad"><h4>' + icon('plus') + ' New repatriation request</h4><div class="grid grid-3"><div class="field"><label>Type</label><select class="select" data-rk><option>Dividend</option><option>Loan principal</option><option>Loan interest</option><option>Royalty / technical fee</option><option>Sale proceeds of shares</option></select></div><div class="field"><label>Period</label><input class="input" data-rf value="FY 2082/83"></div><div class="field"><label>Amount (NPR)</label><input class="input" type="number" data-ra value="240000000"></div></div>' +
        '<div class="text-xs text-muted" data-rdocs></div><button class="btn btn-primary" data-rp>' + icon('send') + 'Submit to NRB through the NSWIIF</button></div>';
      if (b.status === 'new') return head('Repatriation tracker', 'Send dividends, loan repayments and sale proceeds home — tracked to the bank transfer.', null, crumbs) + ui.alert('info', 'Nothing to repatriate yet', 'Repatriation becomes available after NRB records your foreign investment (application NRB-FDI) and the company earns profit.') + '<div class="mt-4">' + ui.hstepper(REPAT_STEPS.map(function (x) { return { label: x }; })) + '</div>';
      return head('Repatriation tracker', 'Dividends, loan repayments and sale proceeds of ' + esc(b.name) + ' (' + b.foreignShare + '% foreign) — from request to bank transfer.', null, crumbs) +
        '<div class="kpi-row">' + ui.kpi({ label: 'Repatriated to date', value: O.fmt.nprShort(sent), icon: 'banknote' }) + ui.kpi({ label: 'In process', value: String(list.filter(function (r) { return r.step < 4; }).length), icon: 'loader' }) + ui.kpi({ label: 'NRB time standard', value: '20 working days', sub: 'after complete documents (SoP §5.3)', icon: 'timer' }) + '</div>' +
        '<div class="col gap-4 mt-4">' + list.map(function (r) {
          return '<div class="card card-pad"><div class="row row-between"><span><b>' + r.kind + ' · ' + esc(r.fy) + '</b><br><span class="text-xs text-muted">' + r.id + ' · requested ' + O.fmt.date(r.at) + (r.ref ? ' · NRB approval ' + r.ref : '') + '</span></span><span class="text-right"><b>' + O.fmt.npr(r.npr) + '</b><br><span class="text-xs text-muted">≈ USD ' + O.fmt.num(r.usd) + '</span></span></div>' +
            '<div class="mt-2">' + ui.hstepper(REPAT_STEPS.map(function (x, i) { return { label: x, state: i < r.step || r.step === 4 ? 'done' : i === r.step ? 'current' : '' }; })) + '</div></div>';
        }).join('') + form + '</div>';
    },
    mount: function (ctx, root) {
      if (gate(ctx)) return;
      function docs() { var el = O.$('[data-rdocs]', root), k = O.$('[data-rk]', root); if (el && k) el.innerHTML = icon('info', 'ic-sm') + ' <b>Documents for ' + esc(k.value.toLowerCase()) + ':</b> ' + REPAT_DOCS[k.value].map(esc).join(' · ') + ' ' + ui.sourceTag('Entity Locker'); }
      docs(); O.on(root, 'change', '[data-rk]', docs);
      O.on(root, 'click', '[data-rp]', function () {
        var amt = +O.$('[data-ra]', root).value || 0;
        O.simulate({ system: 'ird', title: 'Preparing repatriation request', steps: ['Requesting IBN recommendation…', 'Fetching tax clearance from IRD…', 'Sending request to NRB…'], result: 'Submitted — NRB decides within 20 working days' }).then(function () {
          O.store.update(function (s) { L(s).repat.unshift({ id: 'RP-2026-0' + (80 + L(s).repat.length), biz: O.business().id, kind: O.$('[data-rk]', root).value, fy: O.$('[data-rf]', root).value, npr: amt, usd: Math.round(amt / 134.4), at: s.meta.today, step: 1, ref: null }); }, { action: 'Repatriation request submitted' });
          ui.toast('Request submitted to NRB', 'IBN recommends it first; tax clearance and the FDI record were attached automatically.', 'ok'); O.router.refresh();
        });
      });
    }
  });

  /* ---------------- M14-06 Exit and closure checklist ---------------- */
  /* Exit steps — doind.gov.np (closing an industry needs DoI approval; repatriation of sale proceeds), Companies Act s.158,
     SoP §5.3 time standards, Annex 9 (OCR liquidation 3 months). Durations in working days. */
  var EXIT = [
    ['Board and shareholder resolution to close or sell', 'Company', 'Board minutes, special resolution of the general meeting', 0],
    ['Settle staff dues and gratuity; close Social Security Fund accounts', 'DOLOS', 'Staff settlement sheet, SSF clearance', 15],
    ['Cancel work permits of foreign staff', 'DOLOS', 'Employer termination letter, existing permit, exit clearance, tax clearance (SoP: 5 days)', 5],
    ['Exit permits / visa transfer for foreign staff', 'DOIMM', 'Passport, existing visa, exit request letter (SoP: 3–5 days)', 5],
    ['Final audited accounts and tax clearance', 'IRD', 'Audited final accounts, proof of tax paid (Annex 9: 5 days)', 5],
    ['Cancel the industry registration (closing approval)', 'DOI', 'Application, industry registration certificate, incentive register (doind.gov.np)', 10],
    ['Recommendation and NRB approval to repatriate sale proceeds or capital', 'NRB', 'Proof of investment and shares, OCR-certified transfer letter, tax clearance, board resolution (SoP: 20 days)', 20],
    ['Liquidation or deregistration of the company', 'OCR', 'Liquidator report, final accounts (Companies Act s.158; Annex 9: about 3 months)', 60],
    ['Terminate the land lease and hand back the site', 'MOLMCPA', 'Lease deed, site condition survey', 15],
    ['Deregister VAT, cancel PAN; close power, water and telecom connections', 'IRD', 'Tax clearance certificate, final utility bills', 5]
  ];
  O.screen({
    id: 'M14-06', route: '/M14-06', area: 'investor', roles: INV, title: 'Exit and closure checklist', keep: true,
    render: function (ctx) {
      var gt = gate(ctx); if (gt) return gt;
      var s = ctx.state, b = O.business(), done = L(s).exit[b.id] || [], pct = Math.round(done.length / EXIT.length * 100);
      return head('Exit and closure checklist', 'Everything ' + esc(b.name) + ' must do to close down or sell out, in order. The NSWIIF sends each step to the agency for you.', [CRUMB, { label: 'Exit and closure' }]) +
        ui.alert('warn', 'Planning only', 'This checklist does not start any closure. Each step opens its own application when you are ready.') +
        '<div class="grid mt-4" style="grid-template-columns:minmax(0,1.8fr) minmax(240px,1fr);align-items:start"><div class="card"><div class="card-body col gap-2">' + EXIT.map(function (x, i) {
          var ok = done.indexOf(i) > -1;
          return '<label class="exit-row' + (ok ? ' done' : '') + '"><input type="checkbox" data-ex="' + i + '"' + (ok ? ' checked' : '') + '><span class="grow"><b>' + (i + 1) + '. ' + esc(x[0]) + '</b><br><span class="text-xs text-muted">' + (x[1] === 'Company' ? 'Your company' : esc(O.agency(x[1]).name)) + ' · ' + esc(x[2]) + '</span></span><span class="text-xs text-muted nowrap">' + (x[3] ? '≈ ' + O.fmt.days(x[3]) : '—') + '</span></label>';
        }).join('') + '</div></div>' +
        '<div class="card card-pad text-center"><div class="ring" data-label="' + pct + '% done" style="--p:' + pct + ';--size:132px"></div><p class="text-sm mt-4">' + done.length + ' of ' + EXIT.length + ' steps ticked</p><p class="text-xs text-muted">Typical total: 4–6 months. Steps 2–5 can run in parallel. Sources: doind.gov.np, Companies Act s.158, SoP time standards.</p><a class="btn btn-secondary btn-block" href="#/M14-07">' + icon('life-buoy') + 'Ask my case manager</a></div></div>';
    },
    mount: function (ctx, root) {
      if (gate(ctx)) return;
      O.on(root, 'change', '[data-ex]', function (e, el) {
        var i = +el.getAttribute('data-ex');
        O.store.update(function (s) { var b = O.business(), l = L(s).exit[b.id] = L(s).exit[b.id] || []; var k = l.indexOf(i); if (el.checked && k === -1) l.push(i); if (!el.checked && k > -1) l.splice(k, 1); }, { action: 'Exit checklist updated' });
        O.router.refresh();
      });
    }
  });
})(window.OSSC);
