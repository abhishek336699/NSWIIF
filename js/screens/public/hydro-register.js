/* =====================================================================
   Hydropower — from 39 touch points to 9 (Dec 2026, energy slides p.18–21)
   HY-01 #/hydro       Before → after: the to-be green channel (5 gateways,
                       9 front-door interactions), the as-is 39 touch points,
                       the bottlenecks and the 21-row clearances register.
                       ?biz= shows where that project stands.
   HY-02 #/gateways    The investor's green channel: one case, one shared
                       clock, parallel lanes, front-door interactions.
   O.gateway.panel(s, bizId, {viewer})  the green-channel tracker, also on
                       the investor dashboard and the case overview.
   O.hydroRegister.html()  the register, reused by Know Your Approvals.
   ===================================================================== */
(function (O) {
  'use strict';
  var esc = O.esc, icon = O.icon, ui = O.ui, E = function () { return O.engine; };
  function D() { return O.data; }
  function tiers(t) { return (Array.isArray(t) ? t : String(t || '').split('/')).filter(Boolean).map(function (x) { return O.tierTag(x); }).join(''); }
  function stageOf(k) { return D().HYDRO_STAGES.find(function (x) { return x.key === k; }) || {}; }
  function gwDef(k) { return D().HYDRO_GATEWAYS.find(function (g) { return g.key === k; }) || {}; }
  function circled(n) { return '<span class="gw-n">' + n + '</span>'; }

  /* ---------- the 21-row register ---------- */
  function chan(r) {
    return r.mode === 'offline' ? '<span class="chan-off">' + icon('truck', 'ic-sm') + ' ' + esc(r.channel) + '</span>'
      : r.mode === 'mixed' ? '<span>' + icon('shuffle', 'ic-sm') + ' ' + esc(r.channel) + '</span>'
      : '<span class="chan-on">' + icon('globe', 'ic-sm') + ' ' + esc(r.channel) + '</span>';
  }
  function rowStatus(s, bizId, r) {
    if (!bizId) return '';
    var apps = s.applications.filter(function (a) { return a.businessId === bizId && r.services.indexOf(a.serviceId) > -1 && a.status !== 'draft'; });
    if (!apps.length) return ui.chip('Not started', 'idle');
    var done = r.services.filter(function (x) { return apps.some(function (a) { return a.serviceId === x && a.status === 'approved'; }); }).length;
    return done === r.services.length ? ui.chip('Done', 'ok', 'circle-check') : ui.chip(done + ' of ' + r.services.length + ' done', 'info', 'loader');
  }
  function html(opts) {
    opts = opts || {}; var s = O.store.get(), inPlan = opts.inPlan, biz = opts.bizId;
    var body = D().HYDRO_STAGES.map(function (st) {
      var rows = D().HYDRO_CLEARANCES.filter(function (r) { return r.stage === st.key; });
      return rows.map(function (r, i) {
        var plan = inPlan ? (r.services.some(function (x) { return inPlan.indexOf(x) > -1; }) ? ui.chip('In your plan', 'ok', 'check') : ui.chip('Not triggered', 'idle')) : '';
        var g = gwDef(st.gateway);
        return '<tr class="hy-stage">' + (i === 0 ? '<td class="hy-st" rowspan="' + rows.length + '">' + st.n + '<br>' + esc(st.label) + '</td>' : '') +
          '<td><b>' + esc(r.name) + '</b><div class="text-xs text-muted">' + r.services.map(function (x) { var sv = O.service(x); return sv ? esc(sv.name) : x; }).join(' · ') + '</div></td>' +
          '<td>' + tiers(r.tier) + '</td><td>' + esc(r.authority) + '</td><td class="text-xs' + (r.red.law ? ' t-red' : '') + '">' + esc(r.law) + '</td><td' + (r.red.channel ? ' class="t-red"' : '') + '>' + chan(r) + '</td>' +
          '<td' + (r.red.time ? ' class="t-red"' : '') + '>' + esc(r.time) + '</td><td class="text-xs">' + esc(r.fee) + '</td><td class="text-xs">' + esc(r.docs) + '</td><td class="text-xs">' + esc(r.validity) + '</td>' +
          '<td><span class="gw-tag">' + esc(g.kicker === 'Gateway ' + g.n ? 'G' + g.n + ' ' + g.label : g.label) + '</span></td>' +
          (inPlan ? '<td>' + plan + '</td>' : '') + (biz ? '<td>' + rowStatus(s, biz, r) + '</td>' : '') + '</tr>';
      }).join('');
    }).join('');
    var red = D().HYDRO_CLEARANCES.filter(function (r) { return r.red.time; }).length, n = D().HYDRO_CLEARANCES.length;
    return '<section class="card"><div class="card-head"><h3>' + icon('zap') + ' Hydropower clearances register (as-is)</h3><span class="row gap-2 text-xs">' + Object.keys(D().HYDRO_TIERS).map(function (k) { return O.tierTag(k) + ' ' + esc(D().HYDRO_TIERS[k].label); }).join(' &nbsp; ') + '</span></div>' +
      '<div class="card-body text-sm text-2">' + n + ' approvals and compliances in journey order. <span class="t-red">Red</span>: no published time (' + red + ' of ' + n + '), in person only, or no legal basis. The last column shows the to-be gateway that now carries each one.</div>' +
      '<div class="table-wrap"><table class="table hy-reg"><thead><tr><th>Stage</th><th>Clearance or compliance</th><th>Tier</th><th>Authority</th><th>Law</th><th>Channel</th><th>Time</th><th>Fee</th><th>Key documents</th><th>Validity / renewal</th><th>To-be</th>' + (inPlan ? '<th>Your plan</th>' : '') + (biz ? '<th>Status</th>' : '') + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="card-body text-xs text-muted">' + icon('info', 'ic-sm') + ' Tier: N national, P provincial, L local; two tags mean the office depends on size, ownership or class. ' + esc(D().HYDRO_SOURCE) + '</div></section>';
  }

  /* ---------- as-is: 39 touch points ---------- */
  function asis() {
    var A = D().HYDRO_ASIS, TP = D().HYDRO_TOUCHPOINTS;
    var cols = D().HYDRO_STAGES.map(function (st) {
      var items = TP.filter(function (t) { return t.stage === st.key; });
      return '<div class="tp-col"><div class="tp-head">' + st.n + ' ' + esc(st.label) + '</div><div class="tp-count"><b>' + items.length + '</b> touch points</div>' + items.map(function (t) {
        return '<div class="tp tp-' + t.shade + (t.unwritten ? ' tp-unwritten' : '') + '">' + (t.tier ? tiers(t.tier) : '<span class="tier-tag tier-none"></span>') + '<span class="grow">' + esc(t.name) + '</span>' + (t.red ? '<span class="tp-dot" title="No published time"></span>' : '') + '</div>';
      }).join('') + '</div>';
    }).join('');
    return '<section class="card"><div class="card-head"><div><h3>' + icon('footprints') + ' As-is: a hydropower developer meets ' + A.touchpoints + ' touch points</h3><span class="text-sm text-muted">Hydropower IPP above 1 MW (DoED route; Invest Nepal above 200 MW or NPR 6 bn), from intent to exit — nearly all at national level.</span></div></div>' +
      '<div class="card-body"><div class="tp-legend text-xs">' + O.tierTag('N') + ' National ' + O.tierTag('P') + ' Provincial ' + O.tierTag('L') + ' Local <span class="tp tp-on">Online</span><span class="tp tp-mix">Online + visit or paper</span><span class="tp tp-paper">Paper or in person</span><span><span class="tp-dot"></span> No published time</span><span class="tp tp-on tp-unwritten">Unwritten step (no rule)</span></div>' +
      '<div class="tp-board">' + cols + '</div>' +
      '<div class="tp-glance"><b>At a glance</b> ' + A.touchpoints + ' touch points · ' + A.offices + ' offices · ' + A.noTime + ' with no published time · ' + A.paper + ' paper or in person only · ' + A.unwritten + ' unwritten</div></div></section>';
  }

  /* ---------- bottlenecks ---------- */
  function bottlenecks() {
    return '<section class="card"><div class="card-head"><div><h3>' + icon('triangle-alert') + ' Bottlenecks — and what the to-be demo shows instead</h3><span class="text-sm text-muted">' + esc(D().HYDRO_ASIS.ppaQueue) + ' · 3 consents with no time limit · the developer can plan the river but not the calendar.</span></div></div>' +
      '<div class="table-wrap">' + ui.table([{ key: 'c', label: '', render: function (b) { return '<span class="bn-code bn-' + b.group.charAt(0) + '">' + b.code + '</span>'; } },
        { key: 't', label: 'Bottleneck (as-is)', render: function (b) { return '<b>' + esc(b.title) + '</b><div class="text-xs text-2">' + esc(b.text) + '</div><div class="text-xs text-muted">' + esc(b.group) + ' · bites at ' + esc(b.stages) + '</div>'; } },
        { key: 'a', label: 'To-be answer', render: function (b) { return '<span class="text-sm">' + icon('arrow-right', 'ic-sm') + ' ' + esc(b.answer) + '</span>'; } },
        { key: 'ch', label: 'Shown in', render: function (b) { return '<span class="tag">Chapter ' + esc(b.chapter) + '</span>'; } }], D().HYDRO_BOTTLENECKS) + '</div></section>';
  }

  /* ---------- to-be: the 5 gateways ---------- */
  function fixedClock(g, gw, s) {
    var marks = gw ? gw.marks : {}, ms = g.milestones || [];
    return '<div class="gw-fixed"><div class="gw-fixed-h">' + icon('timer') + ' <b>Fixed clock for the green channel</b></div><ol class="gw-ms">' + ms.map(function (m) {
      var done = !!marks[m.key], cls = done ? (m.key === 'cabinet' && gw && gw.issueId ? 'esc' : m.key === 'query' ? 'pause' : 'done') : '';
      return '<li class="' + cls + '"><span class="gw-ms-day">' + (m.day == null ? 'Paused' : 'Day ' + m.day) + '</span><span class="gw-ms-dot"></span><span class="gw-ms-l">' + esc(m.label) + (m.sub ? '<small>' + esc(m.sub) + '</small>' : '') + '</span>' +
        (done ? '<span class="gw-ms-at">' + esc(marks[m.key].text) + '</span>' : '') + '</li>';
    }).join('') + '</ol></div>';
  }
  function tobe(s, bizId) {
    var T = D().HYDRO_TOBE, A = D().HYDRO_ASIS, b = bizId && s.businesses.find(function (x) { return x.id === bizId; });
    var used = b && E().gateway ? E().gateway.count(s, bizId) : null;
    var cards = D().HYDRO_GATEWAYS.map(function (g) {
      var gw = b && E().gateway ? E().gateway.of(s, bizId, g.key) : null, st = gw ? E().gateway.status(s, gw) : null;
      return '<div class="gw-card' + (st === 'done' ? ' done' : gw ? ' cur' : '') + '"><div class="gw-k">' + esc(g.kicker.toUpperCase()) + '</div><div class="row row-between"><b class="gw-l">' + esc(g.label) + '</b><span>' + tiers(g.tiers) + '</span></div>' +
        '<ul class="gw-b">' + g.bullets.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<div class="gw-cut"><span class="gw-from">' + g.asis + '</span> → <span class="gw-to">' + g.tobe + '</span></div><div class="gw-sla">' + esc(g.slaText) + '</div>' +
        (st ? '<div class="gw-st">' + (st === 'done' ? ui.chip('Done', 'ok', 'circle-check') : ui.chip('In progress', 'info', 'loader')) + '</div>' : '') + '</div>';
    }).join('<span class="gw-arrow">' + icon('arrow-right') + '</span>');
    var ba = [['Touch points', A.touchpoints, T.touchpoints], ['Offices dealt with', A.offices, T.offices], ['Consents with no time limit', A.noLimitConsents, T.noLimitConsents], ['Paper copies per licence file', A.paperCopies, T.paperCopies]];
    return '<section class="card"><div class="card-head"><div><h3>' + icon('door-open') + ' To-be: a green channel and parallel licensing cut ' + A.touchpoints + ' touch points to ' + T.touchpoints + '</h3><span class="text-sm text-muted">Agencies keep their decisions; the investor deals with one front door, one case number and one clock.</span></div>' + (used != null ? '<span class="gw-count"><b>' + used + '</b> of ' + T.touchpoints + ' front-door interactions used</span>' : '') + '</div>' +
      '<div class="gw-band">' + T.frontDoor.map(function (x, i) { return '<span>' + icon(['door-open', 'hash', 'refresh-cw', 'bot'][i]) + ' ' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="card-body"><div class="gw-flow">' + cards + '</div>' +
      '<div class="gw-ba">' + ba.map(function (x) { return '<div><span class="text-xs text-muted">' + esc(x[0]) + '</span><div><span class="gw-from">' + x[1] + '</span> → <span class="gw-to">' + x[2] + '</span></div></div>'; }).join('') + '</div>' +
      '<div class="gw-3">' + fixedClock(gwDef('site'), b && E().gateway ? E().gateway.of(s, bizId, 'site') : null, s) +
        '<div class="gw-box"><div class="gw-fixed-h">' + icon('clipboard-list') + ' <b>Joint inspections</b></div><ul>' + T.joint.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="gw-box"><div class="gw-fixed-h">' + icon('gavel') + ' <b>Deregulate and decriminalise</b></div><ul>' + T.dereg.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>' +
      '<p class="text-xs text-muted mt-2">' + icon('info', 'ic-sm') + ' Targets are indicative, to be validated with agencies during process re-engineering (slide p.21). Sources: Nepal gap analysis; Denmark DEA and EU RED III (single contact point, time limits); Singapore CORENET X (concurrent review).</p></div></section>';
  }

  /* ---------- the green-channel tracker of one project ---------- */
  function clockBar(c) {
    if (!c.sla) return '<div class="gw-clock"><b>' + (c.done ? 'Done' : 'Online') + '</b><span class="text-xs text-muted">Filed online; no gateway clock</span></div>';
    var pct = Math.min(100, Math.round(c.day / c.sla * 100)), cls = { ok: 'ok', warn: 'warn', breach: 'bad', late: 'bad', paused: 'pause', done: 'ok' }[c.state];
    var lbl = c.done ? 'Done on day ' + c.day + ' of ' + c.sla : c.pausedNow ? 'Paused on day ' + c.day + ' of ' + c.sla : 'Day ' + c.day + ' of ' + c.sla;
    return '<div class="gw-clock ' + cls + '"><div class="row row-between"><b>' + icon(c.pausedNow ? 'circle-pause' : c.done ? 'circle-check' : 'clock', 'ic-sm') + ' ' + lbl + '</b><span class="text-xs">' + (c.paused ? c.paused + ' day' + (c.paused > 1 ? 's' : '') + ' paused (query) · ' : '') + (c.done ? (c.day <= c.sla ? 'within the SLA' : (c.day - c.sla) + ' days over the SLA') : c.left >= 0 ? c.left + ' days left' : (-c.left) + ' days over — escalated') + '</span></div>' +
      '<div class="gw-bar"><span style="width:' + pct + '%"></span></div></div>';
  }
  function panel(s, bizId, opts) {
    opts = opts || {}; var G = E().gateway, b = s.businesses.find(function (x) { return x.id === bizId; });
    if (!G || !b || !b.greenChannel) return '';
    var viewer = opts.viewer || 'investor', c = E().caseOf(s, bizId), gws = G.list(s, bizId), used = G.count(s, bizId), T = D().HYDRO_TOBE;
    var cur = gws.filter(function (g) { return G.status(s, g) !== 'done'; }).pop() || gws[gws.length - 1];
    var steps = D().HYDRO_GATEWAYS.map(function (d) {
      var g = G.of(s, bizId, d.key), st = g ? G.status(s, g) : null, ck = g ? G.clock(s, g) : null;
      return '<div class="gw-step ' + (st === 'done' ? 'done' : g ? 'cur' : '') + (cur && g && cur.id === g.id ? ' focus' : '') + '"><span class="gw-k">' + esc(d.kicker) + '</span><b>' + esc(d.label) + '</b><span class="text-xs">' + (st === 'done' ? icon('circle-check', 'ic-sm') + ' Done' + (ck.sla ? ' · day ' + ck.day + '/' + ck.sla : '') : g ? (ck.sla ? 'Day ' + ck.day + ' of ' + ck.sla : 'Online') : esc(d.slaText.replace('SLA ', ''))) + '</span></div>';
    }).join('');
    var body = '';
    if (cur) {
      var d = gwDef(cur.key), ck = G.clock(s, cur), lanes = G.lanes(s, cur);
      var q = cur.query;
      var qbox = q ? '<div class="gw-query' + (q.answer ? ' done' : '') + '">' + icon(q.answer ? 'circle-check' : 'circle-pause') + '<div class="grow"><b>' + (q.answer ? 'Query answered' : 'One query — the clock is paused') + '</b> <span class="text-xs text-muted">' + esc(O.agency(q.from).short) + ', ' + O.fmt.date(q.raisedAt) + (q.answer ? ' · answered ' + O.fmt.date(q.answeredAt) : ' · answer within 15 days') + '</span><div class="text-sm">' + esc(q.text) + '</div>' +
        (q.answer ? '<div class="text-sm text-2 mt-1"><b>Answer:</b> ' + esc(q.answer) + '</div>' : viewer === 'investor' ? '<textarea class="textarea mt-2" rows="3" data-gw-ans="' + cur.id + '" placeholder="Your answer…"></textarea><button class="btn btn-primary btn-sm mt-2" data-gw-answer="' + cur.id + '">' + icon('send', 'ic-sm') + 'Send the answer and restart the clock</button>' : '<div class="text-xs text-muted mt-1">Waiting for the investor\'s answer.</div>') + '</div></div>'
        : (viewer === 'cm' && G.status(s, cur) !== 'done' && d.green ? '<button class="btn btn-secondary btn-sm" data-gw-q="' + cur.id + '">' + icon('message-circle-question', 'ic-sm') + 'Record the office\'s one query (pauses the clock)</button>' : '');
      body = '<div class="gw-cur"><div class="gw-cur-h"><div><span class="gw-k">' + esc(d.kicker) + ' · ' + esc(cur.id) + '</span><h4>' + esc(d.label) + ' — ' + esc(d.bullets[0]) + '</h4><span class="text-xs text-muted">' + esc(cur.rules) + '</span></div>' + clockBar(ck) + '</div>' +
        (d.milestones ? fixedClock(d, cur, s) : '') + qbox +
        '<div class="gw-lanes-h text-sm"><b>' + lanes.length + ' lanes in parallel</b> <span class="text-muted">— each agency keeps its decision; online agencies act in their own profile, paper offices through the Case Manager</span></div>' +
        ui.table([{ key: 'w', label: 'Agency / office', render: function (l) { return '<b>' + esc(l.who) + '</b><div class="text-xs text-muted">' + (l.offline ? icon('truck', 'ic-sm') + ' via Case Manager' : icon('globe', 'ic-sm') + ' agency profile') + '</div>'; } },
          { key: 's', label: 'Approval', render: function (l) { return esc(l.svc.name) + (l.step ? '<div class="text-xs text-muted">' + esc(l.step) + '</div>' : ''); } },
          { key: 'd', label: 'Days', num: true, render: function (l) { return l.days + (l.limit ? ' <span class="text-xs text-muted">/ ' + l.limit + '</span>' : ''); } },
          { key: 'st', label: 'Status', render: function (l) { return ui.statusChip(l.app.status); } }], lanes) + '</div>';
    }
    var list = G.interactions(s, bizId), plannedN = 0;
    var inter = D().HYDRO_GATEWAYS.map(function (d) { return d.interactions.map(function (lab) { plannedN++; var x = list[plannedN - 1]; return '<li class="' + (x ? 'done' : '') + '">' + circled(plannedN) + '<span class="grow"><b>' + esc(x ? x.label : lab) + '</b><span class="text-xs text-muted"> · ' + esc(d.label) + (x ? ' · ' + O.fmt.date(x.at) : '') + '</span></span>' + (x ? icon('circle-check', 'ic-sm') : '') + '</li>'; }).join(''); }).join('');
    return '<section class="card gw-panel' + (opts.bare ? ' bare' : '') + '"><div class="card-head"><div><h3>' + icon('door-open') + ' Green channel — one front door</h3><span class="text-sm text-muted">' + esc(b.name) + (c ? ' · case <b>' + esc(c.id) + '</b>' : '') + ' · one shared clock and tracker for every agency</span></div><span class="gw-count"><b>' + used + '</b> of ' + T.touchpoints + ' front-door interactions <small>(as-is: ' + D().HYDRO_ASIS.touchpoints + ' touch points)</small></span></div>' +
      '<div class="gw-steps">' + steps + '</div><div class="card-body">' + body +
      '<details class="gw-inter mt-3"' + (opts.open ? ' open' : '') + '><summary><b>The 9 front-door interactions</b> <span class="text-xs text-muted">— everything else happens behind the front door</span></summary><ol>' + inter + '</ol></details></div></section>';
  }

  /* answer / record a query — delegated, so it works on every screen that shows the panel */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-gw-answer]');
    if (a) {
      var id = a.getAttribute('data-gw-answer'), t = document.querySelector('[data-gw-ans="' + id + '"]'), txt = t && t.value.trim();
      if (!txt) { ui.toast('Type your answer first', 'The answer goes to the office that asked.', 'warn'); return; }
      O.store.update(function (s) { var g = E().gateway.get(s, id); E().gateway.answer(s, g, txt); }, { action: 'Query answered', target: id });
      ui.toast('Answer sent', 'The shared clock runs again.', 'ok'); O.router.refresh(); return;
    }
    var q = e.target.closest('[data-gw-q]');
    if (q) {
      var gid = q.getAttribute('data-gw-q'), s0 = O.store.get(), g0 = E().gateway.get(s0, gid), offs = E().gateway.lanes(s0, g0).filter(function (l) { return l.app.status !== 'approved'; }).map(function (l) { return l.file ? E().offline.leg(l.file).office : l.app.agency; }).filter(function (v, i, x) { return x.indexOf(v) === i; });
      var m = ui.modal({ title: 'Record the office\'s one query', body: '<p class="text-sm text-2">The green channel allows one query. The shared clock pauses until the investor answers (at most 15 days) — it does not restart.</p>' +
        '<div class="field"><label>From</label><select class="select" data-gq-from>' + offs.map(function (o) { return '<option value="' + esc(o) + '">' + esc(O.agency(o).name) + '</option>'; }).join('') + '</select></div><div class="field"><label>Query</label><textarea class="textarea" rows="3" data-gq-text></textarea></div>',
        foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-gq-ok>' + icon('circle-pause') + 'Record and pause the clock</button>' });
      O.on(m.el, 'click', '[data-gq-ok]', function () {
        var from = O.$('[data-gq-from]', m.el).value, txt = O.$('[data-gq-text]', m.el).value.trim(); if (!txt) return;
        O.store.update(function (s) { E().gateway.query(s, E().gateway.get(s, gid), { from: from, text: txt }); }, { action: 'Gateway query recorded', target: gid });
        m.close(); ui.toast('Query recorded', 'The investor is notified; the shared clock is paused.', 'ok'); O.router.refresh();
      });
    }
  });

  O.hydroRegister = { html: html, asis: asis, tobe: tobe, bottlenecks: bottlenecks };
  O.gateway = { panel: panel, clockBar: clockBar };

  O.screen({
    id: 'HY-01', route: '/hydro', area: 'public', title: 'Hydropower: 39 touch points to 9',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, q = ctx.query, tab = q.tab || 'tobe';
      var biz = q.biz || (p && p.role === 'investor' ? (s.businesses.find(function (b) { return b.id === s.session.businessId && b.sector === 'energy'; }) || {}).id : null);
      var b = biz && s.businesses.find(function (x) { return x.id === biz; });
      var href = function (t) { return '#/hydro?tab=' + t + (biz ? '&biz=' + biz : ''); };
      var tabs = '<div class="tabs mb-4">' + [['tobe', 'To-be: green channel', 'door-open'], ['asis', 'As-is: 39 touch points', 'footprints'], ['issues', 'Bottlenecks', 'triangle-alert'], ['register', 'Clearances register', 'zap']].map(function (t) { return '<button data-href="' + href(t[0]) + '" class="' + (tab === t[0] ? 'active' : '') + '">' + icon(t[2], 'ic-sm') + ' ' + t[1] + '</button>'; }).join('') + '</div>';
      var body = tab === 'asis' ? asis() : tab === 'issues' ? bottlenecks() : tab === 'register' ? html({ bizId: biz }) : tobe(s, biz) + (b && b.greenChannel ? '<div class="mt-4">' + panel(s, biz, { viewer: p ? (p.role === 'casemanager' ? 'cm' : p.role) : 'guest' }) + '</div>' : '');
      return O.shell.pageHead('Hydropower: from 39 touch points to 9', b ? esc(b.name) + ' — where the project stands' : 'Every clearance a hydropower project needs, and the green channel that replaces 39 touch points with 9 front-door interactions', [{ label: 'Home', href: '#/home' }, { label: 'Hydropower' }]) +
        '<div class="container col gap-4">' + tabs + body +
        '<div class="row gap-2 row-wrap"><a class="btn btn-primary" href="#/M2-01">' + icon('sparkles') + 'Find the approvals for my project</a><a class="btn btn-secondary" href="#/M3-01?sector=energy">' + icon('library') + 'Energy services in the catalogue</a></div></div>';
    },
    mount: function (ctx, root) { O.on(root, 'click', '[data-href]', function (e, el) { location.hash = el.getAttribute('data-href'); }); }
  });

  O.screen({
    id: 'HY-02', route: '/gateways', area: 'investor', title: 'My green channel',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, biz = ctx.query.biz || s.session.businessId, b = s.businesses.find(function (x) { return x.id === biz; });
      var viewer = p && p.role === 'casemanager' ? 'cm' : p ? p.role : 'guest';
      var pn = b ? panel(s, b.id, { viewer: viewer, open: true }) : '';
      return O.shell.wsHead('My green channel', b ? esc(b.name) + ' — one front door, one case, one clock' : 'Green channel', '<a class="btn btn-ghost" href="#/hydro?biz=' + (b ? b.id : '') + '">' + icon('footprints', 'ic-sm') + 'Before → after</a>', [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'My green channel' }]) +
        (pn || ui.empty({ icon: 'door-open', title: 'This business is not in the green channel', text: 'Large hydropower projects (above 200 MW or NPR 6 bn) handled by Invest Nepal use the green channel.' }));
    }
  });

})(window.OSSC);
