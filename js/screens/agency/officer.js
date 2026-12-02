/* =====================================================================
   M11 Agency workspace with AI auto-scrutiny — journey B
   M11-01 Agency dashboard (selected organisation) · M11-02 Work queue
   M11-03 Case view · M11-04 AI scrutiny (overview, full report) · M11-05 Suggested queries
   M11-06 Actions (query, recommend, approve/e-sign, reject, template preview)
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var OFF = ['agency', 'manager'];

  function queue(s, p) {
    return s.applications.filter(function (a) { return (p.agency === 'OIBN' || a.agency === p.agency) && !a.offline && O.workflow.isOpen(a.status); });
  }
  function bucket(a) {
    var c = O.clock.evaluate(a.clock);
    if (a.status === 'submitted' && !a.assignedTo) return 'new';
    if (a.status === 'replied') return 'returned';
    if (c.state === 'red') return 'breached';
    if (c.state !== 'paused' && c.remaining === 0) return 'today';
    if (c.state === 'amber') return 'risk';
    return 'other';
  }
  function biz(s, id) { return s.businesses.find(function (b) { return b.id === id; }) || {}; }
  function who(s, id) { var u = s.users.find(function (x) { return x.id === id; }); return u ? u.name : id === 'system' ? 'System' : (id || '—'); }

  /* Site inspections linked to the case (brief §4.2): request → joint visit → iPhone app → report back here */
  var INSP_ST = { proposed: ['Proposed — waiting for the investor', 'info'], confirmed: ['Confirmed', 'ok'], in_progress: ['Inspection under way', 'info'], pending_sync: ['Signed off — waiting to sync', 'warn'], done: ['Signed off', 'ok'], reported: ['Report ready', 'ok'] };
  function inspPanel(s, a) {
    var p = O.persona() || {}, list = E().inspectionsForApp(s, a.id).filter(function (i) { return i.kind === 'joint' || i.kind === 'single'; });
    var cons = (s.consultations || []).filter(function (c) { return c.appId === a.id; });
    var out = '';
    if (list.length) out += '<div class="card card-pad insp-panel"><h4>' + icon('calendar-check') + ' Site inspection</h4>' + list.map(function (i) {
      var nc = i.report ? i.report.nonCompliance.length : 0;
      return '<div class="insp-item"><div class="row row-between gap-2"><b>' + O.ui.rippleFor(i.id) + esc(i.id) + '</b>' + ui.chip(E().insp2.label(i), E().insp2.kind(i)) + '</div>' +
        '<div class="text-xs text-muted">' + (i.kind === 'joint' ? 'Joint · ' : 'Single agency · ') + i.agencies.map(function (x) { return O.agency(x).short; }).join(' + ') + (i.date ? ' · ' + O.fmt.date(i.date) + ' ' + esc(i.time || '') : '') + '</div><div class="text-xs">Next: ' + esc(E().insp2.next(s, i)) + '</div>' +
        (i.report ? '<div class="text-sm mt-1">' + (nc ? icon('triangle-alert', 'ic-sm') + ' ' + nc + ' corrective action' + (nc > 1 ? 's' : '') : icon('circle-check', 'ic-sm') + ' No non-compliance found') + '</div>' : '') +
        '<div class="row gap-1 row-wrap mt-2">' + (p.role === 'agency' && O.inspRowActions ? O.inspRowActions(s, p, i) : '') + '<a class="btn btn-ghost btn-sm" href="#/M12-06/' + i.id + '">' + (i.report ? 'Report ' + esc(i.report.id) : 'Details') + '</a></div></div>';
    }).join('') + '</div>';
    if (cons.length) out += '<div class="card card-pad insp-panel"><h4>' + icon('messages-square') + ' Consultations</h4>' + cons.map(function (c) {
      var st = E().consult.status(c), k = E().consult.ST[st] || [st, 'idle'];
      return '<div class="insp-item"><div class="row row-between gap-2"><b>' + O.ui.rippleFor(c.id) + '<a href="#/M11-07?open=' + c.id + '">' + esc(c.id) + '</a></b>' + ui.chip(k[0], k[1]) + '</div><div class="text-xs text-muted">' + esc(O.agency(c.from).short + ' → ' + O.agency(c.to).short) + ' · ' + esc(c.subject || c.question || '') + '</div>' + (c.reply ? '<div class="text-sm mt-1">' + icon('corner-down-right', 'ic-sm') + ' ' + esc(c.reply) + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    return out;
  }
  /* Agency dashboard: what needs this organisation's action now (brief 2 §12) */
  function actionPanel(s, p, q) {
    var tasks = O.tasks.list(s, p), cnt = function (m) { return tasks.filter(function (t) { return t.module === m; }).length; };
    var dec = q.filter(function (a) { return a.recommendation; }).length;
    var g = [['queue', 'Applications requiring action', 'list-checks', '#/M11-02', cnt('queue')], ['consult', 'Consultations to answer or review', 'messages-square', '#/M11-07', cnt('consult')], ['inspections', 'Inspection actions', 'calendar-check', '#/M12-01', cnt('inspections')], ['dec', 'Pending decisions', 'signature', '#/M11-02?status=scrutiny', dec]];
    return '<div class="card mt-4"><div class="card-head"><h4>' + icon('bell-ring') + ' Action required</h4><span class="text-xs text-muted">' + tasks.length + ' item' + (tasks.length === 1 ? '' : 's') + ' waiting for ' + esc(O.agency(p.agency).short) + '</span></div><div class="card-body"><div class="act-grid">' +
      g.map(function (x) { return '<a class="act-tile" href="' + x[3] + '">' + icon(x[2]) + '<span class="grow">' + x[1] + '</span>' + (x[4] && x[0] !== 'dec' ? O.ui.ripple() : '') + '<b>' + x[4] + '</b></a>'; }).join('') + '</div>' +
      (tasks.length ? '<ul class="act-list">' + tasks.slice(0, 6).map(function (t) { return '<li>' + O.ui.ripple() + '<a href="' + t.href + '">' + esc(t.label) + '</a></li>'; }).join('') + '</ul>' : '<p class="text-sm text-muted mb-0 mt-2">Nothing is waiting for your action.</p>') + '</div></div>';
  }
  function agencyProcessing(s, a, closed) {
    var org = O.agency(a.agency), r = a.aiReport, cons = (s.consultations || []).filter(function (c) { return c.appId === a.id; }), c = E().caseOf(s, a.businessId);
    var qs = a.queries || [], last = (a.timeline || []).slice(-1)[0] || {}, clk = a.clock && a.clock.start ? O.clock.evaluate(a.clock) : null;
    var nextWho = a.status === 'query' ? 'Investor — answer the query' : closed ? '—' : org.short + ' — ' + (a.status === 'replied' ? 'review the reply' : a.status === 'submitted' ? 'start scrutiny' : a.recommendation ? 'decide (recommended for approval)' : 'scrutiny and decision');
    return '<div class="card card-pad mgr-proc"><h4>' + icon('eye') + ' Agency processing</h4><p class="text-xs text-muted">' + esc(org.name) + ' processes and decides this application. You monitor and coordinate.</p>' +
      '<dl class="kv"><dt>Status</dt><dd>' + ui.statusChip(a.status) + '</dd><dt>Pending action</dt><dd>' + esc(nextWho) + '</dd>' + (clk ? '<dt>SLA</dt><dd>' + ui.timeClock(a.clock, { compact: true }) + '</dd>' : '') +
        '<dt>Scrutiny</dt><dd>' + (r ? 'NSWIIF AI run ' + r.run + ' — ' + (r.findings ? r.findings + ' finding(s)' : 'no findings') + ' · ' + O.fmt.dateTime(r.at) : 'Not run by the agency yet') + '</dd>' +
        '<dt>Queries</dt><dd>' + (qs.length ? qs.map(function (q) { return esc(O.fmt.date(String(q.at).slice(0, 10))) + ': ' + (q.reply ? 'answered' : 'waiting for the investor'); }).join('<br>') : 'None') + '</dd>' +
        '<dt>Consultations</dt><dd>' + (cons.length ? cons.map(function (x) { return '<a href="#/M11-07?open=' + x.id + '">' + esc(x.id) + '</a> → ' + esc(O.agency(x.to).short) + ' (' + esc(E().consult.status(x)) + ')'; }).join('<br>') : 'None') + '</dd>' +
        '<dt>Recommendation</dt><dd>' + (a.recommendation ? 'Recommended for approval · ' + O.fmt.dateTime(a.recommendation.at) : '—') + '</dd>' +
        (closed ? '<dt>Decision</dt><dd>' + esc(O.workflow.status(a.status).label) + (a.decisionReason ? ' — ' + esc(a.decisionReason) : '') + '</dd>' : '') +
        '<dt>Last action</dt><dd>' + esc(last.note || O.workflow.status(last.status || a.status).label) + '</dd></dl>' +
      (r && r.findings ? '<details class="acc mt-2"><summary>Scrutiny findings' + icon('chevron-down') + '</summary><div class="acc-body text-sm">' + O.ai.md(r.summary || '') + '</div></details>' : '') +
      '<div class="col gap-2 mt-4">' + (c ? '<a class="btn btn-secondary" href="#/case/' + c.id + '">' + icon('panel-top-open') + 'Case overview ' + esc(c.id) + '</a>' : '') +
        '<button class="btn btn-secondary" data-act="preview">' + icon('file-badge') + 'Preview certificate</button>' +
        (!closed ? '<button class="btn btn-ghost" data-act="recommend"' + (a.recommendation || a.status === 'query' ? ' disabled' : '') + '>' + icon('thumbs-up') + 'Recommend approval (non-binding)</button>' : '') + '</div></div>';
  }
  /* searchable text of an application: case, business and service (brief 2 §17) */
  function hay(s, a, field) {
    var c = E().caseOf(s, a.businessId), b = s.businesses.find(function (x) { return x.id === a.businessId; }) || {}, sv = O.service(a.serviceId).name;
    var parts = { case: (c ? c.id : '') + ' ' + a.id, business: b.name, service: sv };
    return (field && parts[field] != null ? parts[field] : parts.case + ' ' + parts.business + ' ' + parts.service).toLowerCase();
  }
  function caseCell(s) { return function (a) { var c = E().caseOf(s, a.businessId); return c ? '<a href="#/case/' + c.id + '" data-stop>' + esc(c.id) + '</a>' : '—'; }; }
  function sectorCell(s) { return function (a) { var x = E().sectorOf(s, a); return '<span class="sector-tag">' + esc(x.label) + '</span>'; }; }
  function sectorFilter(f, list, s) {
    var ids = list.map(function (a) { return E().sectorOf(s, a).id; }).filter(function (v, i, x) { return v && x.indexOf(v) === i; });
    return '<select class="select" data-f="sec" style="max-width:220px"><option value="">Sector: all</option>' + O.sectors(true).filter(function (x) { return ids.indexOf(x.id) > -1; }).map(function (x) { return '<option value="' + x.id + '"' + (f.sec === x.id ? ' selected' : '') + '>' + esc(x.label) + '</option>'; }).join('') + '</select>';
  }
  function aiState(a) { var r = a.aiReport; return !r ? ui.chip('Not run', 'idle') : r.findings ? ui.chip(r.findings + ' finding' + (r.findings > 1 ? 's' : ''), 'warn', 'sparkles') : ui.chip('No findings', 'ok', 'sparkles'); }
  function orgCard(org) {
    if (!org.links) return '<div class="card card-pad"><b>' + esc(org.name) + '</b><p class="text-sm mb-0">NSWIIF Manager view — all ' + O.orgs().length + ' participating organisations. <a href="#/manager">Open the single window overview</a>.</p></div>';
    var svcs = O.orgServices(org.id);
    return '<div class="card card-pad org-card"><div class="row gap-2 mb-2"><span class="org-badge">' + esc(org.short) + '</span><div class="grow"><b>' + esc(org.name) + '</b><div class="text-xs text-muted">' + esc(org.type) + ' · ' +
      ({ digital: 'Fully digitised', semi: 'Semi-digitised', paper: 'Paper-based' }[org.tier] || '') + ' · ' + esc(org.system) + '</div></div></div>' +
      '<p class="text-sm mb-2">' + esc(org.description) + '</p>' +
      '<div class="text-xs"><b>Services through the NSWIIF (' + svcs.length + '):</b> ' + svcs.map(function (x) { return esc(x.name); }).join(' · ') + '</div>' +
      (org.links.length ? '<div class="text-xs mt-2"><b>Coordinates with:</b> ' + org.links.map(function (l) { return esc(O.agency(l).short); }).join(', ') + '</div>' : '') +
      (org.concern ? '<div class="text-xs mt-2 text-muted"><b>Key concern (study):</b> ' + esc(org.concern) + '</div>' : '') + '</div>';
  }

  /* ---------------- M11-01 Agency dashboard (selected organisation) ---------------- */
  O.screen({
    id: 'M11-01', route: '/M11-01', aliases: ['/officer'], area: 'agency', roles: OFF, title: 'Agency dashboard',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, q = queue(s, p), org = O.agency(p.agency);
      var all = s.applications.filter(function (a) { return p.agency === 'OIBN' || a.agency === p.agency; });
      var b = { new: [], today: [], risk: [], breached: [], returned: [], other: [] };
      q.forEach(function (a) { b[bucket(a)].push(a); });
      var mine = q.slice().sort(function (x, y) { return O.clock.evaluate(x.clock).remaining - O.clock.evaluate(y.clock).remaining; });
      var waiting = q.filter(function (a) { return a.status === 'query'; }).length, approved = all.filter(function (a) { return a.status === 'approved'; }).length;
      var cons = (s.consultations || []).filter(function (c) { return c.to === p.agency || c.from === p.agency; });
      var tiles = [['new', 'New', 'inbox', 'info', b.new.length], ['returned', 'Replies received', 'message-circle-reply', 'info', b.returned.length], ['query', 'Waiting for investor', 'hourglass', 'info', waiting],
        ['risk', 'At risk', 'clock-alert', 'warn', b.risk.length + b.today.length], ['breached', 'Breached', 'siren', 'bad', b.breached.length], ['approved', 'Approved', 'badge-check', 'ok', approved]];
      var noAi = q.filter(function (a) { return !a.aiReport && ['submitted', 'scrutiny', 'replied'].indexOf(a.status) > -1; });
      return O.shell.wsHead(org.name, 'Agency workspace · ' + esc(p.name) + ' · ' + O.fmt.date(s.meta.today) + ' · change the organisation with the switcher at the top', '<a class="btn btn-secondary" href="#/M11-04">' + icon('file-check-2') + 'Process application</a><a class="btn btn-primary" href="#/M11-02">' + icon('list-checks') + 'Open work queue</a>') +
        '<div class="grid off-tiles">' + tiles.map(function (t) {
          var href = t[0] === 'query' ? '#/M11-02?status=query' : t[0] === 'approved' ? '#/M11-02?status=approved' : '#/M11-02?bucket=' + t[0];
          return '<a class="card card-link kpi" href="' + href + '"><span class="k-label">' + icon(t[2], 'ic-sm') + t[1] + '</span><span class="k-value" style="color:var(--' + (t[3] === 'bad' ? 'bad' : t[3] === 'warn' ? 'warn' : t[3] === 'ok' ? 'ok' : 'blue-800') + ')">' + t[4] + '</span></a>';
        }).join('') + '</div>' + actionPanel(s, p, q) +
        (noAi.length ? '<div class="due-banner mt-4">' + icon('sparkles') + '<div class="grow"><b>' + noAi.length + ' open case' + (noAi.length > 1 ? 's have' : ' has') + ' not been checked by NSWIIF AI yet.</b> Start AI-Assisted Form Scrutiny from the case to get a structured check and suggested queries.</div><a class="btn btn-accent" href="#/M11-03/' + noAi[0].id + '">Open ' + noAi[0].id + '</a></div>' : '') +
        '<div class="grid mt-4" style="grid-template-columns:minmax(0,1.6fr) minmax(320px,1fr);align-items:start">' +
          '<div class="col gap-4"><div class="card"><div class="card-head"><h3>Open cases</h3><span class="text-sm text-muted">' + q.length + ' open · sorted by time left</span></div>' + ui.table([
            { key: 'id', label: 'Case', render: function (a) { return O.ui.rippleFor(a.id) + '<b>' + a.id + '</b>' + (a.priority === 'high' ? ' ' + icon('flag', 'ic-sm') : ''); } },
            { key: 'svc', label: 'Service / business', render: function (a) { return esc(O.service(a.serviceId).name) + '<div class="text-xs text-muted">' + esc(biz(s, a.businessId).name) + '</div>'; } },
            { key: 'sec', label: 'Sector', render: sectorCell(s) },
            { key: 'st', label: 'Status', render: function (a) { return ui.statusChip(a.status); } },
            { key: 'cl', label: 'Time clock', sort: false, render: function (a) { return ui.timeClock(a.clock, { compact: true }); } }], mine, { rowLink: function (a) { return '#/M11-03/' + a.id; }, emptyTitle: 'No open cases', empty: 'This organisation has no open applications.' }) + '</div>' +
          O.charts.card('svcmix', 'Applications by service', 'All applications received by ' + esc(org.short) + ' through the NSWIIF', O.charts.simpleTable(['Service', 'Open', 'Decided'], O.orgServices(p.agency).map(function (x) { var l = all.filter(function (a) { return a.serviceId === x.id; }); return [x.name, l.filter(function (a) { return O.workflow.isOpen(a.status); }).length, l.length - l.filter(function (a) { return O.workflow.isOpen(a.status); }).length]; }).filter(function (r) { return r[1] + r[2]; })), { h: 220 }) + '</div>' +
          '<div class="col gap-4">' + orgCard(org) +
            O.charts.card('clockmix', 'Open cases by time clock', 'Count of open cases', O.charts.simpleTable(['Time clock', 'Cases'], clockCounts(q).map(function (r) { return [r[0], r[1]]; })), { h: 170 }) +
            '<div class="card"><div class="card-head"><h4>' + icon('messages-square') + ' Consultations</h4><a class="text-sm" href="#/M11-07">Open</a></div><div class="card-body">' + (cons.length ? cons.slice(0, 4).map(function (c) {
              var out = c.from === p.agency;
              return '<div class="text-sm mb-2">' + (out ? 'Asked ' : 'From ') + '<b>' + esc(O.agency(out ? c.to : c.from).short) + '</b> · ' + (c.reply ? ui.chip('Replied', 'ok') : ui.chip('Due ' + O.fmt.date(c.due), 'warn')) + '<div class="text-xs text-muted">' + esc(c.question) + '</div></div>';
            }).join('') : '<p class="text-sm text-muted mb-0">No consultations with other organisations.</p>') + '</div></div></div></div>';
    },
    mount: function (ctx) {
      var s = ctx.state, p = ctx.persona, all = s.applications.filter(function (a) { return p.agency === 'OIBN' || a.agency === p.agency; });
      var rows = O.orgServices(p.agency).map(function (x) { var l = all.filter(function (a) { return a.serviceId === x.id; }); var open = l.filter(function (a) { return O.workflow.isOpen(a.status); }).length; return { n: x.name, open: open, done: l.length - open }; }).filter(function (r) { return r.open + r.done; });
      O.charts.make('#svcmix', { tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, grid: { left: 170, right: 24, top: 8, bottom: 40 }, xAxis: { type: 'value', minInterval: 1, name: 'applications' },
        yAxis: { type: 'category', data: rows.map(function (r) { return r.n; }), axisLabel: { width: 160, overflow: 'truncate' } },
        series: [{ name: 'Open', type: 'bar', stack: 'a', barWidth: 14, data: rows.map(function (r) { return r.open; }), itemStyle: { color: O.charts.PALETTE[0], borderColor: '#fff', borderWidth: 2 } },
          { name: 'Decided', type: 'bar', stack: 'a', data: rows.map(function (r) { return r.done; }), itemStyle: { color: O.charts.PALETTE[1], borderColor: '#fff', borderWidth: 2, borderRadius: [0, 4, 4, 0] } }] });
      var cc = clockCounts(queue(s, p));
      O.charts.make('#clockmix', { tooltip: {}, grid: { left: 90, right: 30, top: 10, bottom: 20 }, xAxis: { type: 'value', minInterval: 1 }, yAxis: { type: 'category', data: cc.map(function (r) { return r[0]; }) },
        series: [{ type: 'bar', barWidth: 14, data: cc.map(function (r) { return { value: r[1], itemStyle: { color: r[2], borderRadius: [0, 4, 4, 0] } }; }), label: { show: true, position: 'right' } }] });
    }
  });
  function clockCounts(q) {
    var cnt = { green: 0, amber: 0, red: 0, paused: 0 };
    q.forEach(function (a) { var st = O.clock.evaluate(a.clock).state; if (cnt[st] != null) cnt[st]++; });
    var S = O.charts.STATUS;
    return [['Paused (query)', cnt.paused, S.neutral], ['Breached', cnt.red, S.critical], ['At risk (≥75%)', cnt.amber, S.warning], ['On track', cnt.green, S.good]];
  }

  /* ---------------- M11-02 Work queue (organisation; all organisations for the NSWIIF Manager) ---------------- */
  O.screen({
    id: 'M11-02', route: '/M11-02', aliases: ['/queue'], area: 'agency', roles: OFF, title: 'Work queue',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, f = ctx.query, mgr = p.agency === 'OIBN';
      var base = f.status === 'approved' ? s.applications.filter(function (a) { return (mgr || a.agency === p.agency) && a.status === 'approved'; }) : queue(s, p);
      var list = base.filter(function (a) { return (!f.bucket || bucket(a) === f.bucket || (f.bucket === 'risk' && bucket(a) === 'today')) && (!f.status || a.status === f.status) && (!f.svc || a.serviceId === f.svc) && (!f.org || a.agency === f.org) && (!f.sec || E().sectorOf(s, a).id === f.sec) && (!f.q || hay(s, a, f.qf).indexOf(String(f.q).toLowerCase()) > -1); })
        .sort(function (x, y) { return O.clock.evaluate(x.clock).remaining - O.clock.evaluate(y.clock).remaining; });
      var all = queue(s, p);
      var uniq = function (arr) { return arr.filter(function (v, i) { return arr.indexOf(v) === i; }); };
      var sel = function (k, label, opts) { return '<select class="select" data-f="' + k + '" style="max-width:220px"><option value="">' + label + ': all</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (f[k] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
      var cols = [
          { key: 'pr', label: '', sort: false, render: function (a) { return a.priority === 'high' ? '<span title="High priority" style="color:var(--bad)">' + icon('flag') + '</span>' : ''; } },
          { key: 'id', label: 'Case', render: function (a) { return O.ui.rippleFor(a.id) + '<b>' + a.id + '</b>' + (a.cafId ? '<div class="text-xs text-muted">CAF ' + esc(a.cafId) + '</div>' : ''); } }]
        .concat(mgr ? [{ key: 'case', label: 'Case', render: caseCell(s) }, { key: 'org', label: 'Organisation', render: function (a) { return esc(O.agency(a.agency).short); } }] : [])
        .concat([
          { key: 'biz', label: 'Business', render: function (a) { return esc(biz(s, a.businessId).name); } },
          { key: 'sec', label: 'Sector', render: sectorCell(s) },
          { key: 'svc', label: 'Service', render: function (a) { return esc(O.service(a.serviceId).name); } },
          { key: 'rec', label: 'Received', render: function (a) { return O.fmt.date(a.submittedAt); } },
          { key: 'st', label: 'Status', render: function (a) { return ui.statusChip(a.status); } },
          { key: 'cl', label: 'Time clock', sort: false, render: function (a) { return ui.timeClock(a.clock, { compact: true }); } },
          { key: 'as', label: 'Assigned to', render: function (a) { return a.assignedTo ? esc(who(s, a.assignedTo)) : O.workflow.isOpen(a.status) ? '<button class="btn btn-secondary btn-sm" data-assign="' + a.id + '">Assign to me</button>' : '—'; } }]);
      return O.shell.wsHead(mgr ? 'All applications' : 'Work queue', (mgr ? 'All ' + O.orgs().length + ' participating organisations' : esc(O.agency(p.agency).name)) + ' · ' + all.length + ' open cases. Sorted by time left.', null, [{ label: mgr ? 'Overview' : 'Agency dashboard', href: mgr ? '#/manager' : '#/M11-01' }, { label: mgr ? 'All applications' : 'Work queue' }]) +
        '<div class="row row-wrap gap-2 mb-4"><div class="row gap-1 q-box"><input class="input" data-fq placeholder="Search applications…" value="' + esc(f.q || '') + '" style="min-width:220px"><select class="select" data-fqf style="width:auto"><option value="">All fields</option><option value="case"' + (f.qf === 'case' ? ' selected' : '') + '>Case</option><option value="business"' + (f.qf === 'business' ? ' selected' : '') + '>Business</option><option value="service"' + (f.qf === 'service' ? ' selected' : '') + '>Service</option></select></div>' + (mgr ? sel('org', 'Organisation', O.orgs().map(function (o) { return [o.id, o.short + ' — ' + o.name]; })) : '') + sel('bucket', 'Time', [['new', 'New'], ['risk', 'At risk'], ['breached', 'Breached'], ['returned', 'Replies received']]) +
          sel('status', 'Status', uniq(all.map(function (a) { return a.status; }).concat(['approved'])).map(function (k) { return [k, O.workflow.status(k).label]; })) +
          sectorFilter(f, base, s) + sel('svc', 'Service', uniq(all.map(function (a) { return a.serviceId; })).map(function (k) { return [k, O.service(k).name]; })) + '</div>' +
        '<div class="card">' + ui.table(cols, list, { rowLink: function (a) { return '#/M11-03/' + a.id; }, emptyTitle: f.q ? 'No application matches “' + esc(f.q) + '”' : 'No cases match', empty: f.q ? 'Search looks at the case, business and service. Change the words or clear the search.' : 'Clear the filters to see the whole queue.' }) + '</div>';
    },
    mount: function (ctx, root) {
      var nav02 = function () { var parts = O.$$('[data-f]', root).filter(function (x) { return x.value; }).map(function (x) { return x.getAttribute('data-f') + '=' + x.value; }); var qv = O.$('[data-fq]', root).value.trim(), qf = O.$('[data-fqf]', root).value; if (qv) parts.push('q=' + encodeURIComponent(qv)); if (qf) parts.push('qf=' + qf); O.go('/M11-02' + (parts.length ? '?' + parts.join('&') : '')); };
      O.$$('[data-f]', root).forEach(function (el) { el.addEventListener('change', nav02); });
      O.$('[data-fq]', root).addEventListener('change', nav02); O.$('[data-fqf]', root).addEventListener('change', nav02);
      O.on(root, 'click', '[data-stop]', function (e) { e.stopPropagation(); });
      O.on(root, 'click', '[data-assign]', function (e, el) { e.preventDefault(); e.stopPropagation(); var id = el.getAttribute('data-assign'); O.store.update(function (s) { var a = E().app(s, id); a.assignedTo = ctx.persona.id; if (a.status === 'submitted') O.workflow.transition(s, a, 'scrutiny', { by: ctx.persona.id, note: 'Picked up by ' + ctx.persona.name }); }, { action: 'Case assigned', target: id }); });
    }
  });

  /* ---------------- M11-03 Case view ---------------- */
  O.screen({
    id: 'M11-03', route: '/M11-03/:id', area: 'agency', roles: OFF.concat(['manager']), title: 'Case view',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, a = E().app(s, ctx.params.id || ctx.params.rest);
      if (!a) a = queue(s, p).filter(function (x) { return bucket(x) === 'today'; }).sort(function (x, y) { return x.submittedAt < y.submittedAt ? -1 : 1; })[0] || queue(s, p)[0];
      if (!a) return ui.empty({ icon: 'inbox', title: 'No case selected', action: '<a class="btn btn-primary" href="#/M11-02">Work queue</a>' });
      if (p.role === 'agency' && a.agency !== p.agency) return ui.empty({ icon: 'building-2', title: a.id + ' belongs to ' + O.agency(a.agency).name, text: 'You are working as ' + O.agency(p.agency).short + '. Switch the organisation to open this case.', action: '<button class="btn btn-primary" data-org-to="' + a.agency + '">Switch to ' + esc(O.agency(a.agency).short) + '</button>' });
      var b = biz(s, a.businessId), svc = O.service(a.serviceId), c = O.clock.evaluate(a.clock), tab = ctx.query.tab || 'documents';
      var cdocs = E().caseDocs(s, a), docs = cdocs.filter(function (x) { return x.doc; }).map(function (x) { return x.doc; });
      var applicant = s.users.find(function (u) { return (u.businesses || []).indexOf(a.businessId) > -1; }) || {};
      var lastQ = a.queries[a.queries.length - 1];
      var coi = (a.coi || []).indexOf(p.id) > -1;
      var closed = !O.workflow.isOpen(a.status);

      /* centre tabs */
      var centre = '';
      if (tab === 'form' && a.cafId && a.formData) {
        centre = ui.alert('info', 'Received from the Common Application Form ' + esc(a.cafId), 'Only the fields this service needs were sent to ' + esc(O.agency(a.agency).short) + ' (spec §9.5).') +
          '<dl class="kv mt-4">' + Object.keys(a.formData).map(function (k) { return '<dt>' + esc(k) + '</dt><dd>' + (String(a.formData[k] || '').trim() ? esc(a.formData[k]) : '<span style="color:var(--bad)">Not provided</span>') + '</dd>'; }).join('') + '</dl>';
      } else if (tab === 'form') {
        var f = Object.assign({}, a.form);
        centre = '<dl class="kv">' + [['Business', b.name], ['Activity', b.activity], ['Capacity', f.capacity || (b.profile || {}).capacity], ['Total investment', O.fmt.npr(f.investment || b.investment)], ['Products', f.products || (b.profile || {}).products],
          ['Employment', (f.employmentNepali || ((b.profile || {}).employees || {}).nepali || '—') + ' Nepali, ' + (f.employmentForeign || ((b.profile || {}).employees || {}).foreign || 0) + ' foreign'], ['Land', f.landArea || '—'], ['Location', [b.location.municipality, b.location.district, b.location.province].join(', ')], ['Planned start', f.startDate ? O.fmt.date(f.startDate) : '—']]
          .map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>';
      }
      if (tab === 'documents') {
        var view = docs.find(function (d) { return d.id === ctx.query.doc; }) || docs[0];
        var cmp = ctx.query.compare ? (ctx.query.compare.split(',').map(function (id) { return E().doc(s, id); }).filter(Boolean)) : null;
        centre = manualPanel(a, cdocs, closed) + '<div class="doc-split"><div class="doc-list">' + cdocs.map(function (x) {
          var d = x.doc;
          if (!d && x.pending) return '<div class="doc-li missing pend">' + icon(x.pending.kind === 'link' ? 'link' : 'clock', 'ic-sm') + '<span>' + esc(x.label) + '<br><span class="text-xs text-muted">' + esc(x.pending.label) + '</span></span></div>';
          if (!d) return '<div class="doc-li missing">' + icon('file-question', 'ic-sm') + '<span>' + esc(x.label) + '<br>' + ui.chip('Not attached', 'bad') + '</span></div>';
          var exp = d.expiry && O.parseDate(d.expiry) < O.parseDate(s.meta.today);
          return '<a href="#/M11-03/' + a.id + '?tab=documents&doc=' + d.id + '" class="doc-li' + (view && d.id === view.id && !cmp ? ' active' : '') + '">' + icon(exp ? 'file-x' : 'file-text', 'ic-sm') + '<span>' + esc(x.extra ? d.title : x.label) + '<br><span class="text-xs text-muted">' + esc(d.number) + (x.extra ? ' · additional' : '') + '</span>' + (exp ? '<br>' + ui.chip('Expired', 'bad') : '') + '</span></a>';
        }).join('') + '</div><div class="doc-viewer">' + (cmp ? compareView(cmp) : view ? docView(view, b) : ui.empty({ icon: 'file', title: 'No documents' })) + '</div></div>';
      }
      if (tab === 'history') centre = '<ul class="timeline">' + a.timeline.slice().reverse().map(function (t) { return '<li class="done"><span class="tl-dot"></span><div class="tl-title">' + esc(O.workflow.status(t.status).label) + (t.note ? ' — ' + esc(t.note) : '') + '</div><div class="tl-meta">' + O.fmt.dateTime(t.at) + ' · ' + esc(who(s, t.by)) + '</div></li>'; }).join('') + '</ul>' +
        (a.queries.length ? '<h4 class="mt-4">Queries</h4>' + a.queries.map(function (q) { return '<div class="msg off"><b>Round ' + q.round + '</b> · ' + O.fmt.dateTime(q.at) + '<p style="white-space:pre-line" class="mb-0">' + esc(q.text) + '</p></div>' + (q.reply ? '<div class="msg me"><b>Investor reply</b> · ' + O.fmt.dateTime(q.reply.at) + '<p class="mb-0">' + esc(q.reply.text) + '</p></div>' : ''); }).join('') : '');
      if (tab === 'notes') centre = '<div class="field"><label>Internal note (visible to officers only)</label><textarea class="textarea" data-note rows="3"></textarea></div><button class="btn btn-secondary btn-sm" data-addnote>Add note</button>' +
        '<div class="mt-4">' + (a.notes || []).map(function (n) { return '<div class="msg off"><b>' + esc(who(s, n.by)) + '</b> · ' + O.fmt.dateTime(n.at) + '<p class="mb-0">' + esc(n.text) + '</p></div>'; }).join('') + '</div>';

      /* NSWIIF AI scrutiny panel (M11-04) — runs only when the officer starts it */
      var mgrView = p.role === 'manager';
      var ai = mgrView ? '' : aiPanel(s, a, closed);

      /* Actions (M11-06) */
      var isApprover = p.role === 'agency' || (a.serviceId === 'DOI-RENEW' && p.role === 'agency'); /* renewals: delegated to the desk */
      /* Generation licence above 100 MW: DoED recommends, the Ministry of Energy, Water Resources and Irrigation decides on paper (Annex 9, p.40) */
      var capMw = parseFloat((b.profile || {}).capacity) || 0, minNeed = !!(svc.ministryAbove && capMw > svc.ministryAbove), minWait = minNeed && !(a.ministry && a.ministry.status === 'decided');
      var minPanel = !minNeed || closed ? '' : '<div class="min-step mb-2">' + (!a.ministry ? ui.alert('info', 'Ministry decision needed (above ' + svc.ministryAbove + ' MW)', capMw + ' MW: DoED recommends and the Ministry of Energy, Water Resources and Irrigation decides. The ministry works on paper; the decision comes back as a letter.') + '<button class="btn btn-secondary btn-block" data-min="fwd">' + icon('send', 'ic-sm') + 'Forward DoED recommendation to MoEWRI</button>'
        : a.ministry.status === 'forwarded' ? ui.alert('info', 'With the ministry', 'Forwarded on ' + O.fmt.date(String(a.ministry.at).slice(0, 10)) + ' (letter ' + esc(a.ministry.ref) + '). Record the decision when it arrives.') + '<button class="btn btn-secondary btn-block" data-min="dec">' + icon('file-check', 'ic-sm') + 'Record the ministry decision</button>'
        : ui.alert('ok', 'Ministry decision received', 'MoEWRI decision ' + esc(a.ministry.decisionRef) + ' of ' + O.fmt.date(String(a.ministry.decidedAt).slice(0, 10)) + '. DoED can now issue the licence.')) + '</div>';
      var acts = closed ? '<div class="card card-pad">' + ui.alert(a.status === 'approved' ? 'ok' : 'info', 'Case ' + O.workflow.status(a.status).label.toLowerCase(), a.outputDocId ? 'Certificate ' + esc((E().doc(s, a.outputDocId) || {}).number) + ' issued to the investor\'s Entity Locker.' : '') + '</div>' :
        '<div class="card card-pad"><h4>' + icon('gavel') + ' Actions</h4>' + minPanel +
        (a.recommendation && !isApprover ? ui.alert('info', 'Recommended for approval', 'Sent to the approving authority (' + esc(who(s, 'u-desk')) + ') on ' + O.fmt.dateTime(a.recommendation.at) + '.') : '') +
        (a.status === 'query' ? ui.alert('warn', 'Waiting for the investor', 'Query sent ' + O.fmt.date(lastQ.at.slice(0, 10)) + ', due ' + O.fmt.date(lastQ.due) + '. The clock is paused.') : '') +
        '<div class="col gap-2 mt-2">' +
          '<button class="btn btn-secondary" data-act="query"' + (a.status === 'query' ? ' disabled' : '') + '>' + icon('message-circle-question') + 'Raise a query</button>' +
          '<button class="btn btn-secondary" data-act="refer">' + icon('messages-square') + 'Raise consultation request</button>' +
          '<button class="btn btn-secondary" data-act="inspect">' + icon('calendar-clock') + 'Raise inspection request</button>' +
          '<button class="btn btn-secondary" data-act="preview">' + icon('file-badge') + 'Preview certificate</button>' +
          (isApprover ? (minNeed ? '<button class="btn btn-primary" data-act="recommend"' + (a.status === 'query' || a.recommendation || minWait ? ' disabled' : '') + '>' + icon('tablet') + 'Send to the approving authority (iPad)</button>' : '') + '<button class="btn btn-success" data-act="approve"' + (a.status === 'query' || minWait ? ' disabled' : '') + '>' + icon('signature') + 'Approve and e-sign' + (p.role === 'agency' ? ' (delegated)' : '') + '</button>'
            : '<button class="btn btn-primary" data-act="recommend"' + (a.status === 'query' || a.recommendation || minWait ? ' disabled' : '') + '>' + icon('send') + 'Recommend approval</button>') +
          '<button class="btn btn-danger" data-act="reject"' + (a.status === 'query' ? ' disabled' : '') + '>' + icon('circle-x') + 'Reject</button></div>' +
        (a.aiReport && a.aiReport.findings && a.status !== 'query' ? '<p class="text-xs mt-2" style="color:var(--warn)">' + icon('triangle-alert', 'ic-sm') + ' NSWIIF AI reported ' + a.aiReport.findings + ' finding(s). Raise a query or record why they do not apply.</p>' : '') + '</div>';
      /* Brief 2 §15: the NSWIIF Manager monitors; the agency processes and decides. No scrutiny, query, referral,
         inspection, approval or rejection buttons — only what the agency did, plus a non-binding recommendation. */
      if (mgrView) acts = agencyProcessing(s, a, closed);

      return O.shell.wsHead(a.id + ' · ' + svc.name, esc(b.name) + ' · received ' + O.fmt.date(a.submittedAt), ui.statusChip(a.status), [{ label: 'Work queue', href: '#/M11-02' }, { label: a.id }]) +
        /* Dec 2026: no consent or declaration per form — the officer processes and scrutinises directly */
        (c.state === 'red' && !closed ? ui.alert('bad', 'Time standard breached by ' + (c.used - c.standard) + ' working days', 'A reason is needed before any action. The case has been flagged to your supervisor.') : '') +
        '<div class="case">' +
          '<aside class="col gap-4"><div class="card card-pad"><h4>Application</h4>' + ui.timeClock(a.clock) + '<dl class="kv mt-4"><dt>Organisation</dt><dd>' + esc(O.agency(a.agency).name) + '</dd><dt>Service</dt><dd>' + esc(svc.name) + '</dd>' + (a.cafId ? '<dt>CAF</dt><dd>' + esc(a.cafId) + '</dd>' : '') + (a.planId ? '<dt>Plan</dt><dd>' + esc(a.planId) + '</dd>' : '') + '<dt>Time standard</dt><dd>' + svc.standard + ' days</dd><dt>Assigned</dt><dd>' + esc(who(s, a.assignedTo)) + '</dd><dt>Priority</dt><dd>' + (a.priority === 'high' ? ui.chip('High', 'bad', 'flag') : 'Normal') + '</dd><dt>Payment</dt><dd>' + ui.chip('Fee paid', 'ok', 'circle-check') + '</dd></dl></div>' +
            '<div class="card card-pad"><h4>Business ' + ui.sourceTag('NSWIIF profile') + '</h4><dl class="kv"><dt>Name</dt><dd>' + esc(b.name) + '</dd><dt>Company no.</dt><dd>' + esc(b.companyNo || '—') + '</dd><dt>PAN</dt><dd>' + esc(b.pan || '—') + '</dd><dt>Investment</dt><dd>' + O.fmt.nprShort(b.investment) + '</dd><dt>Foreign share</dt><dd>' + b.foreignShare + '%</dd><dt>Applicant</dt><dd>' + esc(applicant.name || '—') + '</dd></dl></div></aside>' +
          '<section class="card"><div class="tabs">' + [['form', 'Form data'], ['documents', 'Documents (' + docs.length + ')'], ['history', 'History'], ['notes', 'Notes']].map(function (t) { return '<a href="#/M11-03/' + a.id + '?tab=' + t[0] + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + '</a>'; }).join('') + '</div><div class="card-body">' + centre + '</div></section>' +
          '<aside class="col gap-4">' + ai + acts + inspPanel(s, a) + '</aside>' +
        '</div>';
    },
    mount: function (ctx, root) {
      var s = ctx.state, p = ctx.persona;
      O.on(root, 'click', '[data-org-to]', function (e, el) { var org = el.getAttribute('data-org-to'); O.store.update(function (st) { st.session.orgId = org; }); });
      var a = E().app(s, ctx.params.id || ctx.params.rest) || queue(s, p).filter(function (x) { return bucket(x) === 'today'; }).sort(function (x, y) { return x.submittedAt < y.submittedAt ? -1 : 1; })[0];
      if (!a) return;
      var c = O.clock.evaluate(a.clock);
      function needReason(then) {
        if (c.state !== 'red') return then('');
        var m = ui.modal({ title: 'Reason for delay', body: '<p class="text-sm">The time standard has been breached. Record the reason before taking action.</p><select class="select" data-r><option>Waiting for another agency</option><option>Complex technical review</option><option>Workload</option><option>Other</option></select>', foot: '<button class="btn btn-primary" data-ok>Continue</button>' });
        O.$('[data-ok]', m.el).addEventListener('click', function () { var r = O.$('[data-r]', m.el).value; m.close(); then(r); });
      }
      O.on(root, 'click', '[data-min]', function (e, el) {
        var k = el.getAttribute('data-min');
        O.simulate({ system: 'agency', title: k === 'fwd' ? 'Forwarding to the ministry' : 'Recording the ministry decision', subtitle: 'Ministry of Energy, Water Resources and Irrigation (paper)', steps: k === 'fwd' ? ['Preparing the DoED recommendation letter…', 'Dispatching the file to MoEWRI…'] : ['Scanning the ministry letter…', 'Attaching it to the case…'], result: k === 'fwd' ? 'Forwarded' : 'Decision recorded' }).then(function () {
          O.store.update(function (st) {
            var x = E().app(st, a.id), now = O.store.now();
            if (k === 'fwd') { x.ministry = { status: 'forwarded', at: now, ref: 'DOED-MIN-' + Math.floor(Math.random() * 900 + 100) }; x.timeline.push({ at: now, status: x.status, by: p.id, note: 'DoED recommendation forwarded to MoEWRI (letter ' + x.ministry.ref + ')' }); }
            else { x.ministry.status = 'decided'; x.ministry.decidedAt = now; x.ministry.decisionRef = 'MOEWRI-2083-' + Math.floor(Math.random() * 900 + 100); x.timeline.push({ at: now, status: x.status, by: p.id, note: 'Ministry decision ' + x.ministry.decisionRef + ' received and attached' }); }
          }, { action: k === 'fwd' ? 'Forwarded to MoEWRI' : 'Ministry decision recorded', target: a.id });
          O.router.refresh();
        });
      });
      /* manual document scrutiny: each document and checklist item ticked by the officer, then recorded */
      O.on(root, 'change', '[data-mdoc], [data-mchk]', function (e, el) {
        var k = el.getAttribute('data-mdoc'), i = el.getAttribute('data-mchk');
        O.store.update(function (st) { var x = E().app(st, a.id); x.manual = x.manual || { docs: {}, checks: {} }; if (k) x.manual.docs[k] = el.checked; else x.manual.checks[i] = el.checked; });
      });
      O.on(root, 'click', '[data-mrec]', function () {
        var nd = 0, nc = 0, cd = E().caseDocs(O.store.get(), a), chk = (O.data.serviceMeta(a.serviceId).checklist || []);
        O.store.update(function (st) { var x = E().app(st, a.id), m = x.manual = x.manual || { docs: {}, checks: {} }; nd = cd.filter(function (y) { return m.docs[y.type]; }).length; nc = chk.filter(function (c, j) { return m.checks[j]; }).length; m.at = O.store.now(); m.by = p.id;
          x.timeline.push({ at: O.store.now(), status: x.status, by: p.id, note: 'Manual document scrutiny recorded: ' + nd + ' of ' + cd.length + ' documents and ' + nc + ' of ' + chk.length + ' checklist items checked' }); }, { action: 'Manual document scrutiny', target: a.id });
        ui.toast('Manual scrutiny recorded', nd + ' documents and ' + nc + ' checklist items checked.', 'ok'); O.router.refresh();
      });
      O.on(root, 'click', '[data-addnote]', function () { var t = O.$('[data-note]', root).value.trim(); if (t) O.store.update(function (st) { var x = E().app(st, a.id); x.notes = (x.notes || []).concat([{ by: p.id, at: O.store.now(), text: t }]); }); });
      function openQuery(text) {
        var m = ui.modal({ title: 'Raise one consolidated query', size: 'lg', body: ui.alert('info', 'Raise all points together, once', 'A second round of queries is discouraged. The clock pauses when you send.') +
          '<div class="field mt-4"><label>Query to the investor ' + (text ? ui.sourceTag('AI draft — edit as needed') : '') + '</label><textarea class="textarea" data-q rows="11">' + esc(text || '') + '</textarea></div>' +
          '<div class="field"><label>Reply due in</label><select class="select" data-due style="max-width:200px"><option value="7">7 working days</option><option value="5">5 working days</option><option value="10">10 working days</option></select></div>' +
          (a.queries.length ? ui.alert('warn', 'This would be query round ' + (a.queries.length + 1), 'Queries should be raised together, once.') : ''),
          foot: '<button class="btn btn-secondary" data-close>Cancel</button><button class="btn btn-primary" data-send>' + icon('send') + 'Send query and pause clock</button>' });
        O.$('[data-send]', m.el).addEventListener('click', function () {
          var t = O.$('[data-q]', m.el).value.trim(), due = +O.$('[data-due]', m.el).value;
          if (!t) return;
          m.close();
          O.simulate({ system: 'agency', title: 'Sending query', subtitle: 'To the investor through the NSWIIF', steps: ['Saving query to the case…', 'Notifying investor (app, SMS, email)…'], result: 'Query sent — clock paused' }).then(function () {
            O.store.update(function (st) { E().raiseQuery(st, E().app(st, a.id), t, due, p.id); }, { action: 'Query raised', target: a.id });
          });
        });
      }
      wireAi(root, a.id, p);
      O.on(root, 'click', '[data-act]', function (e, el) {
        var act = el.getAttribute('data-act');
        var b = biz(O.store.get(), a.businessId);
        if (act === 'query') return needReason(function () { openQuery(''); });
        if (act === 'refer') return O.raiseConsultation(a.id);
        if (act === 'inspect') return O.raiseInspection(a.id);
        if (act === 'preview') {
          var svc = O.service(a.serviceId);
          return ui.modal({ title: 'Certificate template preview', size: 'lg', body: O.ui.certificate({ title: svc.output.replace(/\s*\(.*\)$/, ''), issuer: O.agency(a.agency).name, number: 'XXXX (assigned on issue)', issued: O.store.today(), expiry: null }, b), foot: '<button class="btn btn-secondary" data-close>Close</button>' });
        }
        if (act === 'recommend') {
          var rep0 = E().app(O.store.get(), a.id).aiReport, flags = rep0 ? new Array(rep0.findings) : [];
          return needReason(function (reason) {
            var m = ui.modal({ title: 'Recommend approval', body: (flags.length ? ui.alert('warn', 'NSWIIF AI reported ' + flags.length + ' finding(s)', 'You can still recommend; your reason is recorded.') : rep0 ? ui.alert('ok', 'NSWIIF AI found no issues', '') : ui.alert('info', 'NSWIIF AI scrutiny not run', 'Optional — your own review is what counts.')) +
              '<div class="field mt-4"><label>Note to the approving authority</label><textarea class="textarea" data-n>Scrutiny complete; documents and checklist verified. Recommended for approval.</textarea></div>',
              foot: '<button class="btn btn-secondary" data-close>Cancel</button><button class="btn btn-primary" data-ok>' + icon('send') + 'Send to approving authority</button>' });
            O.$('[data-ok]', m.el).addEventListener('click', function () {
              var n = O.$('[data-n]', m.el).value; m.close();
              O.store.update(function (st) { E().recommend(st, E().app(st, a.id), n + (reason ? ' (Delay reason: ' + reason + ')' : ''), p.id); }, { action: 'Recommended for approval', target: a.id });
              ui.toast('Sent for decision', 'The approving authority sees it on the iPad.', 'ok');
            });
          });
        }
        if (act === 'approve') return approveFlow(a.id, p, function () { O.router.refresh(); });
        if (act === 'reject') {
          var m = ui.modal({ title: 'Reject application', body: '<div class="field"><label>Reason (from list)</label><select class="select" data-r><option>Does not meet eligibility conditions</option><option>Required documents not provided after query</option><option>Activity not permitted in this location</option><option>Other</option></select></div><div class="field"><label>Explanation to the investor</label><textarea class="textarea" data-t></textarea></div><p class="text-xs text-muted">The investor is shown the appeal route.</p>',
            foot: '<button class="btn btn-secondary" data-close>Cancel</button><button class="btn btn-danger" data-ok>Reject</button>' });
          O.$('[data-ok]', m.el).addEventListener('click', function () { var r = O.$('[data-r]', m.el).value + (O.$('[data-t]', m.el).value ? ' — ' + O.$('[data-t]', m.el).value : ''); m.close(); O.store.update(function (st) { E().reject(st, E().app(st, a.id), p.id, r); }, { action: 'Rejected', target: a.id }); });
        }
      });
    }
  });

  /* Approve with e-signature (shared with the iPad decision screen) */
  /* Manual document scrutiny (Dec 2026): the officer opens each document, ticks it and the service checklist */
  function manualPanel(a, cdocs, closed) {
    var m = a.manual || { docs: {}, checks: {} }, chk = O.data.serviceMeta(a.serviceId).checklist || [];
    var nd = cdocs.filter(function (x) { return m.docs[x.type]; }).length, nc = chk.filter(function (c, j) { return m.checks[j]; }).length;
    return '<div class="card card-pad man-scr mb-3"><div class="row row-between row-wrap gap-2"><h4 class="mb-0">' + icon('clipboard-check') + ' Manual document scrutiny</h4>' + (m.at ? ui.chip('Recorded ' + O.fmt.date(String(m.at).slice(0, 10)) + ' · ' + nd + '/' + cdocs.length + ' documents, ' + nc + '/' + chk.length + ' checks', 'ok', 'circle-check') : ui.chip(nd + '/' + cdocs.length + ' documents · ' + nc + '/' + chk.length + ' checks', 'idle')) + '</div>' +
      '<p class="text-xs text-muted mb-2">Open each document below, compare it with the form data and tick it; then tick the checklist of this service.</p><div class="man-grid"><div><div class="text-xs text-muted mb-1"><b>Documents</b></div>' +
      cdocs.map(function (x) { return '<label class="check text-sm"><input type="checkbox" data-mdoc="' + esc(x.type) + '"' + (m.docs[x.type] ? ' checked' : '') + (closed ? ' disabled' : '') + '><span>' + esc(x.extra ? x.doc.title : x.label) + (x.doc ? '' : x.pending ? ' <span class="text-xs text-muted">(' + (x.pending.kind === 'link' ? 'linked in the filing' : 'later stage') + ')</span>' : ' <span class="text-xs" style="color:var(--bad)">(not attached)</span>') + '</span></label>'; }).join('') + '</div>' +
      '<div><div class="text-xs text-muted mb-1"><b>Checklist</b></div>' + chk.map(function (c, j) { return '<label class="check text-sm"><input type="checkbox" data-mchk="' + j + '"' + (m.checks[j] ? ' checked' : '') + (closed ? ' disabled' : '') + '><span>' + esc(c) + '</span></label>'; }).join('') + '</div></div>' +
      (closed ? '' : '<button class="btn btn-primary btn-sm mt-3" data-mrec>' + icon('clipboard-check', 'ic-sm') + 'Record manual scrutiny</button>') + '</div>';
  }
  function approveFlow(appId, p, after) {
    O.simulate({ system: 'esign', title: 'Digital signature', subtitle: p.name + ', ' + O.agency(p.agency).short, steps: ['Reading signing certificate…', 'Signing the decision and certificate…', 'Issuing certificate to the Entity Locker…'], result: 'Approved — certificate issued' }).then(function () {
      var doc;
      O.store.update(function (st) { doc = E().approve(st, E().app(st, appId), p.id); }, { action: 'Approved and e-signed', target: appId });
      O.ui.toast('Approved', doc.title + ' ' + doc.number + ' issued to the investor\'s locker; profile updated.', 'ok');
      if (after) after(doc);
    });
  }
  O.agencyApproveFlow = approveFlow;

  /* =================== NSWIIF AI scrutiny (spec §12) =================== */
  var justRan = null;
  function canQuery(a) { return O.workflow.isOpen(a.status) && a.status !== 'query'; }
  var RES = { ok: ['Confirmed', 'ok', 'circle-check'], fail: ['Not met', 'bad', 'circle-x'], verify: ['Needs verification', 'warn', 'eye'] };
  function li(list, ic) { return list.length ? '<ul class="ai-list">' + list.map(function (x) { return '<li>' + icon(ic, 'ic-sm') + '<span>' + esc(x) + '</span></li>'; }).join('') + '</ul>' : '<p class="text-sm text-muted mb-0">None.</p>'; }

  /* Report sections (spec §12.7) — compact in the panel, open on the full page */
  function reportSections(r, full) {
    var sec = function (title, body, open) { return full ? '<div class="card card-pad rep-sec"><h4>' + title + '</h4>' + body + '</div>' : '<details class="acc"' + (open ? ' open' : '') + '><summary>' + title + icon('chevron-down') + '</summary><div class="acc-body text-sm">' + body + '</div></details>'; };
    var o = r.overview;
    return (full ? sec('Overview', '<dl class="kv"><dt>Application</dt><dd>' + esc(o.app) + '</dd><dt>Service</dt><dd>' + esc(o.service) + '</dd><dt>Organisation</dt><dd>' + esc(o.org) + ' (' + esc(o.orgType) + ')</dd><dt>Business</dt><dd>' + esc(o.business) + '</dd><dt>Received</dt><dd>' + O.fmt.date(o.submitted) + '</dd><dt>Status</dt><dd>' + esc(o.status) + '</dd><dt>Time standard</dt><dd>' + esc(o.standard) + '</dd><dt>Source</dt><dd>' + esc(o.source) + '</dd></dl>') +
        sec('Project summary', '<dl class="kv">' + r.project.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>') : '') +
      sec('Field completeness — ' + r.fieldCompleteness.filled + ' of ' + r.fieldCompleteness.required + ' mandatory fields', r.fieldCompleteness.missing.length ? li(r.fieldCompleteness.missing.map(function (x) { return x + ' — blank'; }), 'circle-x') : '<p class="mb-0">' + icon('circle-check', 'ic-sm') + ' All mandatory fields of the service metadata are filled.</p>', r.fieldCompleteness.missing.length) +
      sec('Document completeness — ' + r.docCompleteness.attached + ' of ' + r.docCompleteness.required + ' required', (full ? '<table class="table"><thead><tr><th>Document</th><th>Status</th></tr></thead><tbody>' + r.docs.map(function (d) { return '<tr><td>' + esc(d.label) + (d.number ? '<div class="text-xs text-muted">' + esc(d.number) + (d.extra ? ' · additional' : '') + '</div>' : '') + '</td><td>' + (!d.present ? ui.chip('Missing', 'bad') : d.expired ? ui.chip('Expired', 'bad') : d.self ? ui.chip('Self-uploaded', 'warn') : ui.chip('Attached', 'ok')) + '</td></tr>'; }).join('') + '</tbody></table>'
        : r.docCompleteness.missing.length ? li(r.docCompleteness.missing.map(function (x) { return x + ' — not attached'; }), 'circle-x') : '<p class="mb-0">' + icon('circle-check', 'ic-sm') + ' All required documents attached.</p>'), r.docCompleteness.missing.length) +
      sec('Checklist results (' + r.checklist.length + ')', r.checklist.length ? '<ul class="ai-list">' + r.checklist.map(function (c) { var m = RES[c.r]; return '<li>' + ui.chip(m[0], m[1], m[2]) + '<span><b>' + esc(c.item) + '</b><br><span class="text-xs text-muted">' + esc(c.why) + '</span></span></li>'; }).join('') + '</ul>' : '<p class="mb-0 text-muted">No checklist defined for this service.</p>', full || r.checklist.some(function (c) { return c.r === 'fail'; })) +
      sec('Inconsistencies (' + r.inconsistencies.length + ')', r.inconsistencies.length ? '<ul class="ai-list">' + r.inconsistencies.map(function (x) { return '<li>' + icon('git-compare', 'ic-sm') + '<span><b>' + esc(x.title) + '</b><br><span class="text-xs text-muted">' + esc(x.why) + '</span></span></li>'; }).join('') + '</ul>' : '<p class="mb-0">' + icon('circle-check', 'ic-sm') + ' No inconsistencies between the documents and the application.</p>', r.inconsistencies.length) +
      sec('Project report review (DPR / EIA / technical proposal)', r.dpr ? '<p class="mb-2"><b>' + esc(r.dpr.title) + '</b>' + (r.dpr.pages ? ' · ' + r.dpr.pages + ' pages' : '') + '</p>' + li(r.dpr.points, 'chevron-right') + '<p class="text-xs text-muted mb-0 mt-2">Generated from the document text; check the source pages.</p>' : '<p class="mb-0 text-muted">No project report, EIA or technical proposal is required for this service.</p>') +
      sec('For your review', '<div class="rev-cols"><div><h5 style="color:var(--ok)">' + icon('circle-check', 'ic-sm') + ' Confirmed by the system (' + r.confirmed.length + ')</h5>' + li(r.confirmed, 'check') + '</div><div><h5 style="color:var(--warn)">' + icon('eye', 'ic-sm') + ' Needs your verification (' + r.verify.length + ')</h5>' + li(r.verify, 'eye') + '</div></div>', full);
  }

  /* Suggested queries — officer selects, edits or discards, then raises (spec §12.8) */
  function queryEditor(a, r) {
    var lastQ = a.queries[a.queries.length - 1];
    var out = '';
    if (lastQ) {
      out += '<div class="ai-q-thread"><h5>' + icon('message-circle-question', 'ic-sm') + ' Query round ' + lastQ.round + (r.queryRaised && r.queryRaised.round === lastQ.round ? ' · raised from the AI report' : '') + '</h5><div class="msg off"><p class="mb-0" style="white-space:pre-line">' + esc(lastQ.text) + '</p><div class="text-xs text-muted mt-2">Sent ' + O.fmt.dateTime(lastQ.at) + ' · reply due ' + O.fmt.date(lastQ.due) + '</div></div>' +
        (lastQ.reply ? '<div class="msg me"><b>Investor reply</b> · ' + O.fmt.dateTime(lastQ.reply.at) + '<p class="mb-0">' + esc(lastQ.reply.text) + '</p>' + ((lastQ.reply.docs || []).length ? '<div class="text-xs mt-2">' + icon('paperclip', 'ic-sm') + ' ' + lastQ.reply.docs.length + ' document(s) attached — see Documents</div>' : '') + '</div>' : '<p class="text-xs text-muted">Waiting for the investor. The time clock is paused.</p>') + '</div>';
    }
    if (r.queryRaised) return out + (canQuery(a) ? '<p class="text-xs text-muted mt-2">' + icon('refresh-cw', 'ic-sm') + ' Run NSWIIF AI again to check the investor\'s reply and the new documents.</p>' : '');
    if (!canQuery(a) || !r.queries.length) return out;
    return out + '<div class="ai-sq"><h5>' + icon('wand-sparkles', 'ic-sm') + ' Suggested queries (' + r.queries.length + ')</h5><p class="text-xs text-muted">Tick the points to send, edit the wording, or discard. Nothing is sent until you raise the query.</p>' +
      r.queries.map(function (q) { return '<div class="sq" data-sq-row="' + esc(q.id) + '"><div class="row gap-2"><label class="check grow"><input type="checkbox" data-sq="' + esc(q.id) + '" checked><span class="text-xs"><b>' + esc(q.kind) + '</b></span></label><button class="btn-link text-xs" data-sq-del="' + esc(q.id) + '">Discard</button></div><textarea class="textarea" rows="3" data-sq-text="' + esc(q.id) + '">' + esc(q.text) + '</textarea></div>'; }).join('') +
      '<button class="btn btn-primary btn-block" data-ai-raise>' + icon('send') + 'Raise Query</button></div>';
  }

  function aiPanel(s, a, closed) {
    var r = a.aiReport, org = O.agency(a.agency), svc = O.service(a.serviceId);
    var h = '<div class="ai-panel card" data-ai-panel><div class="card-head"><h4>' + icon('sparkles') + ' AI-Assisted Form Scrutiny</h4><span class="tag tag-sim">' + icon('flask-conical', 'ic-sm') + 'Simulated AI</span></div><div class="card-body">';
    if (!r) return h + '<p class="text-sm">Checks this application against the <b>' + esc(org.short) + '</b> checklist and the <b>' + esc(svc.name) + '</b> metadata: mandatory fields, documents, validity dates, consistency and the project report.</p>' +
      '<p class="text-xs text-muted">Nothing runs until you start it. The result is a recommendation — you decide.</p><div data-ai-run></div>' +
      (closed ? '' : '<button class="btn btn-primary btn-block" data-ai-start>' + icon('sparkles') + 'Start AI-Assisted Form Scrutiny</button>') + '</div></div>';
    return h + '<div class="ai-sum ' + (r.findings ? 'bad' : 'ok') + '">' + icon(r.findings ? 'octagon-alert' : 'circle-check', 'ic-sm') + ' ' + (r.findings ? r.findings + ' finding' + (r.findings > 1 ? 's' : '') : 'No findings') + ' · ' + r.verify.length + ' to verify · ' + r.confirmed.length + ' confirmed</div>' +
      '<div class="ai-bubble-plain text-sm" data-ai-summary>' + O.ai.md(r.summary) + '</div>' +
      '<div class="text-xs text-muted mb-2">' + icon('info', 'ic-sm') + ' AI recommendation, not a decision · run ' + r.run + ' · ' + O.fmt.dateTime(r.at) + '</div>' +
      reportSections(r, false) + queryEditor(a, r) +
      '<div class="row gap-2 mt-4"><a class="btn btn-secondary btn-sm grow" href="#/M11-04/' + a.id + '">' + icon('file-text', 'ic-sm') + 'Full report</a>' + (closed ? '' : '<button class="btn btn-secondary btn-sm" data-ai-start>' + icon('refresh-cw', 'ic-sm') + 'Run again</button>') + '</div><div data-ai-run></div></div></div>';
  }

  function runScrutiny(root, appId, p) {
    var host = O.$('[data-ai-run]', root); if (!host) return;
    O.$$('[data-ai-start]', root).forEach(function (b) { b.disabled = true; });
    host.innerHTML = '<div class="ai-run-box"><div class="text-xs text-muted mb-2">' + icon('sparkles', 'ic-sm') + ' NSWIIF AI is working…</div><div data-steps></div></div>';
    host.scrollIntoView({ block: 'nearest' });
    O.ai.agentSteps(O.$('[data-steps]', host), E().AI_STEPS(E().app(O.store.get(), appId))).then(function () {
      if (!host.isConnected) return;
      justRan = appId;
      O.store.update(function (st) { var x = E().app(st, appId); E().saveAiReport(st, x, E().aiScrutiny(st, x), p.id); }, { action: 'AI scrutiny run (recommendation)', target: appId });
    });
  }

  function wireAi(root, appId, p) {
    O.on(root, 'click', '[data-ai-start]', function () { runScrutiny(root, appId, p); });
    var sum = O.$('[data-ai-summary]', root);
    if (sum && justRan === appId) { justRan = null; var t = E().app(O.store.get(), appId).aiReport.summary; O.ai.stream(sum, t); }
    O.on(root, 'click', '[data-sq-del]', function (e, el) { e.preventDefault(); var row = el.closest('[data-sq-row]'); if (row) row.remove(); });
    O.on(root, 'click', '[data-ai-raise]', function () {
      var a = E().app(O.store.get(), appId);
      var items = O.$$('[data-sq]', root).filter(function (c) { return c.checked; }).map(function (c) { var ta = O.$('[data-sq-text="' + c.getAttribute('data-sq') + '"]', root); return ta ? ta.value.trim() : ''; }).filter(Boolean);
      if (!items.length) { ui.toast('Nothing selected', 'Tick at least one suggested query, or write your own with "Raise a query".', 'warn'); return; }
      var text = E().aiQueryText(a, items, p.name + ', ' + (p.role === 'manager' ? 'NSWIIF Manager' : 'desk officer'));
      var m = ui.modal({ title: 'Raise query to the investor', size: 'lg', body: ui.alert('info', items.length + ' point' + (items.length > 1 ? 's' : '') + ' in one consolidated query', 'The investor sees it in the Investor Workspace as "Action required", with an app, SMS and email alert. The time clock pauses.') +
        '<div class="field mt-4"><label>Final wording ' + ui.sourceTag('AI draft — edited by you') + '</label><textarea class="textarea" data-q rows="12">' + esc(text) + '</textarea></div>' +
        '<div class="field"><label>Reply due in</label><select class="select" data-due style="max-width:200px"><option value="7">7 working days</option><option value="5">5 working days</option><option value="10">10 working days</option></select></div>',
        foot: '<button class="btn btn-secondary" data-close>Cancel</button><button class="btn btn-primary" data-send>' + icon('send') + 'Confirm and raise query</button>' });
      O.$('[data-send]', m.el).addEventListener('click', function () {
        var t = O.$('[data-q]', m.el).value.trim(), due = +O.$('[data-due]', m.el).value; if (!t) return;
        m.close();
        O.simulate({ system: 'agency', title: 'Raising query', subtitle: 'To the investor through the NSWIIF', steps: ['Saving the query to the case…', 'Notifying the investor (app, SMS, email)…'], result: 'Query raised — clock paused' }).then(function () {
          O.store.update(function (st) { var x = E().app(st, appId); E().raiseQuery(st, x, t, due, p.id); if (x.aiReport) x.aiReport.queryRaised = { at: O.store.now(), round: x.queries.length, points: items.length }; }, { action: 'Query raised from AI report', target: appId });
          ui.toast('Query raised', 'The investor now sees "Action required" for ' + appId + '.', 'ok');
        });
      });
    });
  }
  O.agencyAi = { panel: aiPanel, sections: reportSections, wire: wireAi, run: runScrutiny };

  /* ---------------- M11-04 AI scrutiny — overview (organisation) and full report ---------------- */
  O.screen({
    id: 'M11-04', route: '/M11-04', aliases: ['/M11-04/:id'], area: 'agency', roles: OFF, title: 'Process application',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, id = ctx.params.id;
      if (id) {
        var a = E().app(s, id);
        if (!a) return ui.empty({ icon: 'search-x', title: 'Application not found', action: '<a class="btn btn-primary" href="#/M11-04">Process application</a>' });
        var r = a.aiReport, closed = !O.workflow.isOpen(a.status);
        return O.shell.wsHead('AI-Assisted Form Scrutiny report · ' + a.id, esc(O.service(a.serviceId).name) + ' · ' + esc(biz(s, a.businessId).name), '<a class="btn btn-secondary" href="#/M11-03/' + a.id + '">' + icon('folder-open') + 'Open case</a>', [{ label: 'Process application', href: '#/M11-04' }, { label: a.id }]) +
          ui.alert('info', 'AI recommendation — not a decision', 'NSWIIF AI is simulated in this demonstration (rule-based, offline). The officer reviews every finding and decides.') +
          (r ? '<div class="rep-grid mt-4"><div class="rep-main">' + reportSections(r, true) + '</div><aside class="col gap-4"><div class="ai-panel card"><div class="card-head"><h4>' + icon('sparkles') + ' Summary</h4></div><div class="card-body"><div class="ai-sum ' + (r.findings ? 'bad' : 'ok') + '">' + (r.findings ? r.findings + ' findings' : 'No findings') + '</div><p class="text-sm">' + O.ai.md(r.summary) + '</p><p class="text-xs text-muted">Run ' + r.run + ' · ' + O.fmt.dateTime(r.at) + ' · ' + esc(who(s, r.by)) + '</p>' + queryEditor(a, r) + (closed ? '' : '<button class="btn btn-secondary btn-block mt-2" data-ai-start>' + icon('refresh-cw') + 'Run again</button>') + '<div data-ai-run></div></div></div></aside></div>'
            : '<div class="card card-pad mt-4" style="max-width:640px">' + aiPanel(s, a, closed) + '</div>');
      }
      var q = queue(s, p), run = q.filter(function (a) { return a.aiReport; });
      var f = ctx.query, ql = q.filter(function (a) { return !f.sec || E().sectorOf(s, a).id === f.sec; });
      return O.shell.wsHead('Process application', esc(O.agency(p.agency).name) + ' · ' + q.length + ' open cases. Open a case to check the form and documents, start AI scrutiny, raise a query or decide.', null, [{ label: 'Agency dashboard', href: '#/M11-01' }, { label: 'Process application' }]) +
        '<div class="kpi-row">' + ui.kpi({ icon: 'sparkles', label: 'Checked by NSWIIF AI', value: String(run.length) }) + ui.kpi({ icon: 'octagon-alert', label: 'With findings', value: String(run.filter(function (a) { return a.aiReport.findings; }).length) }) +
          ui.kpi({ icon: 'send', label: 'Queries raised from reports', value: String(run.filter(function (a) { return a.aiReport.queryRaised; }).length) }) + ui.kpi({ icon: 'circle-dashed', label: 'Not yet checked', value: String(q.length - run.length) }) + '</div>' +
        '<div class="row row-wrap gap-2 mt-4">' + sectorFilter(f, q, s) + '</div>' +
        '<div class="card mt-2">' + ui.table([
          { key: 'id', label: 'Case', render: function (a) { return O.ui.rippleFor(a.id) + '<b>' + a.id + '</b>'; } }, { key: 'svc', label: 'Service / business', render: function (a) { return esc(O.service(a.serviceId).name) + '<div class="text-xs text-muted">' + esc(biz(s, a.businessId).name) + '</div>'; } },
          { key: 'sec', label: 'Sector', render: sectorCell(s) },
          { key: 'st', label: 'Status', render: function (a) { return ui.statusChip(a.status); } },
          { key: 'cl', label: 'Time clock', sort: false, render: function (a) { return ui.timeClock(a.clock, { compact: true }); } },
          { key: 'go', label: '', sort: false, render: function (a) { return '<a class="btn btn-primary btn-sm" href="#/M11-03/' + a.id + '">' + icon('folder-open', 'ic-sm') + 'Open to start</a>' + (a.aiReport ? ' <a class="btn btn-ghost btn-sm" href="#/M11-04/' + a.id + '">AI report</a>' : ''); } }], ql, { rowLink: function (a) { return '#/M11-03/' + a.id; }, emptyTitle: 'No open cases' }) + '</div>';
    },
    mount: function (ctx, root) {
      if (ctx.params.id && E().app(ctx.state, ctx.params.id)) { wireAi(root, ctx.params.id, ctx.persona); return; }
      var f = O.$('[data-f="sec"]', root); if (f) f.addEventListener('change', function () { O.go('/M11-04' + (f.value ? '?sec=' + f.value : '')); });
    }
  });

  function docView(d, b) {
    if (d.kind === 'issued') return O.ui.certificate(d, b);
    var exp = d.expiry && O.parseDate(d.expiry) < O.parseDate(O.store.today());
    return '<div class="doc-page"><div class="dp-head">' + icon('file-text') + ' ' + esc(d.title) + ' <span class="text-xs text-muted">· ' + esc(d.number) + '</span></div>' +
      (d.type === 'lease-deed' ? '<p class="text-sm"><b>Lease deed</b> between the landowner and ' + esc(b.name) + ' for the plant site, Ward ' + b.location.ward + ', ' + esc(b.location.municipality) + '.</p><p class="text-sm">Lease period: ' + O.fmt.date(d.issued) + ' to <mark class="' + (exp ? 'hl-bad' : 'hl-ok') + '">' + O.fmt.date(d.expiry) + '</mark></p>' : '') +
      (d.fields && d.fields.capital ? '<p class="text-sm">… the company shall have a capital of <mark class="hl-warn">' + O.fmt.npr(d.fields.capital) + '</mark> … <span class="text-xs text-muted">(page ' + d.fields.capitalPage + ')</span></p>' : '') +
      [1, 2, 3, 4, 5].map(function (i) { return '<div class="skeleton" style="animation:none;width:' + (55 + (i * 17) % 40) + '%;margin:9px 0"></div>'; }).join('') +
      '<div class="dp-tools"><button class="btn-icon" title="Zoom in">' + icon('zoom-in') + '</button><button class="btn-icon" title="Zoom out">' + icon('zoom-out') + '</button><span class="text-xs text-muted">Page 1 of ' + (d.pages || 1) + '</span></div></div>';
  }
  function compareView(list) {
    return '<div class="grid grid-2">' + list.map(function (d) {
      return '<div class="doc-page"><div class="dp-head">' + icon('file-text') + ' ' + esc(d.title) + '</div><p class="text-sm">Capital stated: <mark class="hl-warn">' + O.fmt.npr(d.fields.capital) + '</mark></p><p class="text-xs text-muted">Page ' + d.fields.capitalPage + ' of ' + (d.pages || 1) + '</p>' + [1, 2, 3].map(function () { return '<div class="skeleton" style="animation:none;margin:9px 0"></div>'; }).join('') + '</div>';
    }).join('') + '</div>';
  }
})(window.OSSC);
