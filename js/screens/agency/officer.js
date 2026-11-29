/* =====================================================================
   M11 Agency workspace with AI auto-scrutiny — journey B
   M11-01 Officer home · M11-02 Work queue · M11-03 Case view (core)
   M11-04 AI scrutiny panel · M11-05 Suggested (consolidated) query
   M11-06 Actions (query, recommend, approve/e-sign, reject, template preview)
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var OFF = ['agency', 'ossc', 'approver'];

  function queue(s, p) {
    return s.applications.filter(function (a) { return (p.agency === 'OIBN' || a.agency === p.agency) && O.workflow.isOpen(a.status); });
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

  /* ---------------- M11-01 Officer home ---------------- */
  O.screen({
    id: 'M11-01', route: '/M11-01', aliases: ['/officer'], area: 'agency', roles: OFF, title: 'Officer home',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, q = queue(s, p);
      var b = { new: [], today: [], risk: [], breached: [], returned: [], other: [] };
      q.forEach(function (a) { b[bucket(a)].push(a); });
      var mine = q.filter(function (a) { return a.assignedTo === p.id; }).sort(function (x, y) { return O.clock.evaluate(x.clock).remaining - O.clock.evaluate(y.clock).remaining; });
      var tiles = [['new', 'New', 'inbox', 'info'], ['today', 'Due today', 'alarm-clock', 'warn'], ['risk', 'At risk', 'clock-alert', 'warn'], ['breached', 'Breached', 'siren', 'bad'], ['returned', 'Replies received', 'message-circle-reply', 'info']];
      var today = b.today.slice().sort(function (x, y) { return x.submittedAt < y.submittedAt ? -1 : 1; });
      return O.shell.wsHead('Good morning, ' + p.name.split(' ')[0], esc(p.title) + ' · ' + O.fmt.date(s.meta.today), '<a class="btn btn-primary" href="#/M11-02">' + icon('list-checks') + 'Open work queue</a>') +
        (today.length ? '<div class="due-banner">' + icon('alarm-clock') + '<div class="grow"><b>' + today.length + ' case' + (today.length > 1 ? 's' : '') + ' due today</b> — the oldest is ' + today[0].id + ' (' + esc(O.service(today[0].serviceId).name) + ', ' + esc(biz(s, today[0].businessId).name) + ').</div><a class="btn btn-accent" href="#/M11-03/' + today[0].id + '">Open the oldest</a></div>' : '') +
        '<div class="grid off-tiles">' + tiles.map(function (t) {
          return '<a class="card card-link kpi" href="#/M11-02?bucket=' + t[0] + '"><span class="k-label">' + icon(t[2], 'ic-sm') + t[1] + '</span><span class="k-value" style="color:var(--' + (t[3] === 'bad' ? 'bad' : t[3] === 'warn' ? 'warn' : 'blue-800') + ')">' + b[t[0]].length + '</span></a>';
        }).join('') + '</div>' +
        '<div class="grid mt-4" style="grid-template-columns:minmax(0,1.6fr) minmax(320px,1fr);align-items:start">' +
          '<div class="card"><div class="card-head"><h3>My queue</h3><span class="text-sm text-muted">' + mine.length + ' cases assigned to me</span></div>' + ui.table([
            { key: 'id', label: 'Case', render: function (a) { return '<b>' + a.id + '</b>' + (a.priority === 'high' ? ' ' + icon('flag', 'ic-sm') : ''); } },
            { key: 'svc', label: 'Service / business', render: function (a) { return esc(O.service(a.serviceId).name) + '<div class="text-xs text-muted">' + esc(biz(s, a.businessId).name) + '</div>'; } },
            { key: 'st', label: 'Status', render: function (a) { return ui.statusChip(a.status); } },
            { key: 'cl', label: 'Time clock', sort: false, render: function (a) { return ui.timeClock(a.clock, { compact: true }); } }], mine, { rowLink: function (a) { return '#/M11-03/' + a.id; } }) + '</div>' +
          '<div class="col gap-4"><div class="card"><div class="card-head"><h4>My performance — last 8 weeks</h4></div><div id="perf" class="chart-sm"></div></div>' +
          '<div class="card"><div class="card-head"><h4>My open cases by time clock</h4></div><div id="clockmix" style="height:170px"></div></div></div></div>';
    },
    mount: function (ctx) {
      var q = queue(ctx.state, ctx.persona);
      O.charts.make('#perf', { tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, grid: { left: 36, right: 40, top: 16, bottom: 44 },
        xAxis: { type: 'category', data: ['W40', 'W41', 'W42', 'W43', 'W44', 'W45', 'W46', 'W47'] },
        /* One axis (cases): decided within vs beyond the time standard, stacked */
        yAxis: { type: 'value', name: 'cases decided', nameTextStyle: { color: O.charts.MUTED } },
        series: [{ name: 'Within time standard', type: 'bar', stack: 'd', data: [7, 9, 6, 10, 9, 12, 10, 11], itemStyle: { color: O.charts.PALETTE[0], borderRadius: 0, borderColor: '#fff', borderWidth: 1 } },
          { name: 'Beyond standard', type: 'bar', stack: 'd', data: [2, 2, 2, 2, 1, 1, 1, 1], itemStyle: { color: O.charts.STATUS.critical, borderColor: '#fff', borderWidth: 1 } }] });
      var cnt = { green: 0, amber: 0, red: 0, paused: 0 };
      q.forEach(function (a) { var st = O.clock.evaluate(a.clock).state; if (cnt[st] != null) cnt[st]++; });
      O.charts.make('#clockmix', { tooltip: {}, grid: { left: 70, right: 20, top: 10, bottom: 20 }, xAxis: { type: 'value', minInterval: 1 }, yAxis: { type: 'category', data: ['Paused', 'Breached', 'At risk (≥75%)', 'On track'] },
        series: [{ type: 'bar', barWidth: 16, data: [{ value: cnt.paused, itemStyle: { color: '#9aa3af' } }, { value: cnt.red, itemStyle: { color: '#c62828' } }, { value: cnt.amber, itemStyle: { color: '#f29900' } }, { value: cnt.green, itemStyle: { color: '#1e8e3e' } }], label: { show: true, position: 'right' } }] });
    }
  });

  /* ---------------- M11-02 Work queue ---------------- */
  O.screen({
    id: 'M11-02', route: '/M11-02', aliases: ['/queue'], area: 'agency', roles: OFF, title: 'Work queue',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, f = ctx.query;
      var list = queue(s, p).filter(function (a) { return (!f.bucket || bucket(a) === f.bucket) && (!f.status || a.status === f.status) && (!f.svc || a.serviceId === f.svc); })
        .sort(function (x, y) { return O.clock.evaluate(x.clock).remaining - O.clock.evaluate(y.clock).remaining; });
      var all = queue(s, p);
      var uniq = function (arr) { return arr.filter(function (v, i) { return arr.indexOf(v) === i; }); };
      var sel = function (k, label, opts) { return '<select class="select" data-f="' + k + '" style="max-width:220px"><option value="">' + label + ': all</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (f[k] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
      return O.shell.wsHead('Work queue', esc(O.agency(p.agency).name) + ' · ' + all.length + ' open cases. Sorted by time left.', null, [{ label: 'Officer home', href: '#/M11-01' }, { label: 'Work queue' }]) +
        '<div class="row row-wrap gap-2 mb-4">' + sel('bucket', 'Time', [['new', 'New'], ['today', 'Due today'], ['risk', 'At risk'], ['breached', 'Breached'], ['returned', 'Replies received']]) +
          sel('status', 'Status', uniq(all.map(function (a) { return a.status; })).map(function (k) { return [k, O.workflow.status(k).label]; })) +
          sel('svc', 'Service', uniq(all.map(function (a) { return a.serviceId; })).map(function (k) { return [k, O.service(k).name]; })) + '</div>' +
        '<div class="card">' + ui.table([
          { key: 'pr', label: '', sort: false, render: function (a) { return a.priority === 'high' ? '<span title="High priority" style="color:var(--bad)">' + icon('flag') + '</span>' : ''; } },
          { key: 'id', label: 'Case', render: function (a) { return '<b>' + a.id + '</b>'; } },
          { key: 'biz', label: 'Business', render: function (a) { return esc(biz(s, a.businessId).name); } },
          { key: 'svc', label: 'Service', render: function (a) { return esc(O.service(a.serviceId).name); } },
          { key: 'rec', label: 'Received', render: function (a) { return O.fmt.date(a.submittedAt); } },
          { key: 'st', label: 'Status', render: function (a) { return ui.statusChip(a.status); } },
          { key: 'cl', label: 'Time clock', sort: false, render: function (a) { return ui.timeClock(a.clock, { compact: true }); } },
          { key: 'as', label: 'Assigned to', render: function (a) { return a.assignedTo ? esc(who(s, a.assignedTo)) : '<button class="btn btn-secondary btn-sm" data-assign="' + a.id + '">Assign to me</button>'; } }],
          list, { rowLink: function (a) { return '#/M11-03/' + a.id; }, emptyTitle: 'No cases match', empty: 'Clear the filters to see the whole queue.' }) + '</div>';
    },
    mount: function (ctx, root) {
      O.$$('[data-f]', root).forEach(function (el) { el.addEventListener('change', function () { var parts = O.$$('[data-f]', root).filter(function (x) { return x.value; }).map(function (x) { return x.getAttribute('data-f') + '=' + x.value; }); O.go('/M11-02' + (parts.length ? '?' + parts.join('&') : '')); }); });
      O.on(root, 'click', '[data-assign]', function (e, el) { var id = el.getAttribute('data-assign'); O.store.update(function (s) { var a = E().app(s, id); a.assignedTo = ctx.persona.id; O.workflow.transition(s, a, 'scrutiny', { by: ctx.persona.id, note: 'Picked up by ' + ctx.persona.name }); }, { action: 'Case assigned', target: id }); });
    }
  });

  /* ---------------- M11-03 Case view ---------------- */
  O.screen({
    id: 'M11-03', route: '/M11-03/:id', area: 'agency', roles: OFF.concat(['grievance']), title: 'Case view',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, a = E().app(s, ctx.params.id || ctx.params.rest);
      if (!a) a = queue(s, p).filter(function (x) { return bucket(x) === 'today'; }).sort(function (x, y) { return x.submittedAt < y.submittedAt ? -1 : 1; })[0] || queue(s, p)[0];
      if (!a) return ui.empty({ icon: 'inbox', title: 'No case selected', action: '<a class="btn btn-primary" href="#/M11-02">Work queue</a>' });
      var b = biz(s, a.businessId), svc = O.service(a.serviceId), c = O.clock.evaluate(a.clock), tab = ctx.query.tab || 'documents';
      var sc = E().scrutiny(s, a), docs = sc.docs;
      var applicant = s.users.find(function (u) { return (u.businesses || []).indexOf(a.businessId) > -1; }) || {};
      var lastQ = a.queries[a.queries.length - 1];
      var coi = (a.coi || []).indexOf(p.id) > -1;
      var closed = !O.workflow.isOpen(a.status);

      /* centre tabs */
      var centre = '';
      if (tab === 'form') {
        var f = Object.assign({}, a.form);
        centre = '<dl class="kv">' + [['Business', b.name], ['Activity', b.activity], ['Capacity', f.capacity || (b.profile || {}).capacity], ['Total investment', O.fmt.npr(f.investment || b.investment)], ['Products', f.products || (b.profile || {}).products],
          ['Employment', (f.employmentNepali || ((b.profile || {}).employees || {}).nepali || '—') + ' Nepali, ' + (f.employmentForeign || ((b.profile || {}).employees || {}).foreign || 0) + ' foreign'], ['Land', f.landArea || '—'], ['Location', [b.location.municipality, b.location.district, b.location.province].join(', ')], ['Planned start', f.startDate ? O.fmt.date(f.startDate) : '—']]
          .map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>';
      }
      if (tab === 'documents') {
        var view = E().doc(s, ctx.query.doc) || docs[0];
        var cmp = ctx.query.compare ? (ctx.query.compare.split(',').map(function (id) { return E().doc(s, id); }).filter(Boolean)) : null;
        centre = '<div class="doc-split"><div class="doc-list">' + docs.map(function (d) {
          var exp = d.expiry && O.parseDate(d.expiry) < O.parseDate(s.meta.today);
          return '<a href="#/M11-03/' + a.id + '?tab=documents&doc=' + d.id + '" class="doc-li' + (view && d.id === view.id && !cmp ? ' active' : '') + '">' + icon(exp ? 'file-x' : 'file-text', 'ic-sm') + '<span>' + esc(d.title) + '<br><span class="text-xs text-muted">' + esc(d.number) + '</span>' + (exp ? '<br>' + ui.chip('Expired', 'bad') : '') + '</span></a>';
        }).join('') + '</div><div class="doc-viewer">' + (cmp ? compareView(cmp) : view ? docView(view, b) : ui.empty({ icon: 'file', title: 'No documents' })) + '</div></div>';
      }
      if (tab === 'history') centre = '<ul class="timeline">' + a.timeline.slice().reverse().map(function (t) { return '<li class="done"><span class="tl-dot"></span><div class="tl-title">' + esc(O.workflow.status(t.status).label) + (t.note ? ' — ' + esc(t.note) : '') + '</div><div class="tl-meta">' + O.fmt.dateTime(t.at) + ' · ' + esc(who(s, t.by)) + '</div></li>'; }).join('') + '</ul>' +
        (a.queries.length ? '<h4 class="mt-4">Queries</h4>' + a.queries.map(function (q) { return '<div class="msg off"><b>Round ' + q.round + '</b> · ' + O.fmt.dateTime(q.at) + '<p style="white-space:pre-line" class="mb-0">' + esc(q.text) + '</p></div>' + (q.reply ? '<div class="msg me"><b>Investor reply</b> · ' + O.fmt.dateTime(q.reply.at) + '<p class="mb-0">' + esc(q.reply.text) + '</p></div>' : ''); }).join('') : '');
      if (tab === 'notes') centre = '<div class="field"><label>Internal note (visible to officers only)</label><textarea class="textarea" data-note rows="3"></textarea></div><button class="btn btn-secondary btn-sm" data-addnote>Add note</button>' +
        '<div class="mt-4">' + (a.notes || []).map(function (n) { return '<div class="msg off"><b>' + esc(who(s, n.by)) + '</b> · ' + O.fmt.dateTime(n.at) + '<p class="mb-0">' + esc(n.text) + '</p></div>'; }).join('') + '</div>';

      /* AI scrutiny panel (M11-04) */
      var ai = '<div class="ai-panel card"><div class="card-head"><h4>' + icon('sparkles') + ' AI scrutiny</h4><span class="tag tag-sim">Assists — you decide</span></div><div class="card-body">' +
        (sc.flags.length ? '<div class="ai-sum bad">' + icon('octagon-alert', 'ic-sm') + ' ' + sc.flags.length + ' issue' + (sc.flags.length > 1 ? 's' : '') + ' to check</div>' : '<div class="ai-sum ok">' + icon('circle-check', 'ic-sm') + ' No issues found</div>') +
        sc.flags.map(function (fl) {
          var link = fl.docIds ? '#/M11-03/' + a.id + '?tab=documents&compare=' + fl.docIds.join(',') : fl.docId ? '#/M11-03/' + a.id + '?tab=documents&doc=' + fl.docId : '';
          return '<div class="flag ' + fl.sev + '"><div class="row gap-2">' + icon(fl.kind === 'expired' ? 'calendar-x' : fl.kind === 'mismatch' ? 'git-compare' : 'file-question', 'ic-sm') + '<b>' + esc(fl.title) + '</b></div><div class="text-xs mt-2"><b>Why flagged:</b> ' + esc(fl.why) + '</div>' + (link ? '<a class="text-xs" href="' + link + '">' + (fl.docIds ? 'Compare side by side' : 'Open document') + ' ' + icon('arrow-right', 'ic-sm') + '</a>' : '') + '</div>';
        }).join('') +
        '<details class="acc mt-2"' + (sc.flags.length ? '' : ' open') + '><summary>' + sc.passes.length + ' checks passed' + icon('chevron-down') + '</summary><div class="acc-body">' + sc.passes.map(function (x) { return '<div class="text-sm">' + icon('check', 'ic-sm') + ' ' + esc(x) + '</div>'; }).join('') + '</div></details>' +
        '<details class="acc"><summary>AI summary of the project report' + icon('chevron-down') + '</summary><div class="acc-body text-sm">' + summary(a, b, docs) + '</div></details>' +
        (sc.flags.length && !closed && a.status !== 'query' ? '<button class="btn btn-primary btn-block mt-4" data-suggest>' + icon('wand-sparkles') + 'Draft one consolidated query</button>' : '') + '</div></div>';

      /* Actions (M11-06) */
      var isApprover = p.role === 'approver' || (a.serviceId === 'DOI-RENEW' && p.role === 'agency'); /* renewals: delegated to the desk */
      var acts = closed ? '<div class="card card-pad">' + ui.alert(a.status === 'approved' ? 'ok' : 'info', 'Case ' + O.workflow.status(a.status).label.toLowerCase(), a.outputDocId ? 'Certificate ' + esc((E().doc(s, a.outputDocId) || {}).number) + ' issued to the investor\'s Entity Locker.' : '') + '</div>' :
        '<div class="card card-pad"><h4>' + icon('gavel') + ' Actions</h4>' +
        (a.recommendation && !isApprover ? ui.alert('info', 'Recommended for approval', 'Sent to the approving authority (' + esc(who(s, 'u-approver')) + ') on ' + O.fmt.dateTime(a.recommendation.at) + '.') : '') +
        (a.status === 'query' ? ui.alert('warn', 'Waiting for the investor', 'Query sent ' + O.fmt.date(lastQ.at.slice(0, 10)) + ', due ' + O.fmt.date(lastQ.due) + '. The clock is paused.') : '') +
        '<div class="col gap-2 mt-2">' +
          '<button class="btn btn-secondary" data-act="query"' + (a.status === 'query' ? ' disabled' : '') + '>' + icon('message-circle-question') + 'Raise a query</button>' +
          '<button class="btn btn-secondary" data-act="refer">' + icon('share-2') + 'Refer to another agency</button>' +
          '<button class="btn btn-secondary" data-act="inspect">' + icon('calendar-clock') + 'Schedule an inspection</button>' +
          '<button class="btn btn-secondary" data-act="preview">' + icon('file-badge') + 'Preview certificate</button>' +
          (isApprover ? '<button class="btn btn-success" data-act="approve"' + (a.status === 'query' ? ' disabled' : '') + '>' + icon('signature') + 'Approve and e-sign' + (p.role === 'agency' ? ' (delegated)' : '') + '</button>'
            : '<button class="btn btn-primary" data-act="recommend"' + (a.status === 'query' || a.recommendation ? ' disabled' : '') + '>' + icon('send') + 'Recommend approval</button>') +
          '<button class="btn btn-danger" data-act="reject"' + (a.status === 'query' ? ' disabled' : '') + '>' + icon('circle-x') + 'Reject</button></div>' +
        (sc.flags.length && !isApprover ? '<p class="text-xs mt-2" style="color:var(--warn)">' + icon('triangle-alert', 'ic-sm') + ' Open AI flags — resolve them before recommending.</p>' : '') + '</div>';

      return O.shell.wsHead(a.id + ' · ' + svc.name, esc(b.name) + ' · received ' + O.fmt.date(a.submittedAt), ui.statusChip(a.status), [{ label: 'Work queue', href: '#/M11-02' }, { label: a.id }]) +
        (!coi && !closed ? '<div class="coi">' + icon('shield-check') + '<span class="grow">Before working on this case, confirm you have no conflict of interest with ' + esc(b.name) + ' or its promoters.</span><button class="btn btn-secondary btn-sm" data-coi>I declare no conflict of interest</button></div>' : '') +
        (c.state === 'red' && !closed ? ui.alert('bad', 'Time standard breached by ' + (c.used - c.standard) + ' working days', 'A reason is needed before any action. The case has been flagged to your supervisor.') : '') +
        '<div class="case">' +
          '<aside class="col gap-4"><div class="card card-pad"><h4>Application</h4>' + ui.timeClock(a.clock) + '<dl class="kv mt-4"><dt>Service</dt><dd>' + esc(svc.name) + '</dd><dt>Time standard</dt><dd>' + svc.standard + ' days</dd><dt>Assigned</dt><dd>' + esc(who(s, a.assignedTo)) + '</dd><dt>Priority</dt><dd>' + (a.priority === 'high' ? ui.chip('High', 'bad', 'flag') : 'Normal') + '</dd><dt>Payment</dt><dd>' + ui.chip('Fee paid', 'ok', 'circle-check') + '</dd></dl></div>' +
            '<div class="card card-pad"><h4>Business ' + ui.sourceTag('OSSC profile') + '</h4><dl class="kv"><dt>Name</dt><dd>' + esc(b.name) + '</dd><dt>Company no.</dt><dd>' + esc(b.companyNo || '—') + '</dd><dt>PAN</dt><dd>' + esc(b.pan || '—') + '</dd><dt>Investment</dt><dd>' + O.fmt.nprShort(b.investment) + '</dd><dt>Foreign share</dt><dd>' + b.foreignShare + '%</dd><dt>Applicant</dt><dd>' + esc(applicant.name || '—') + '</dd></dl></div></aside>' +
          '<section class="card"><div class="tabs">' + [['form', 'Form data'], ['documents', 'Documents (' + docs.length + ')'], ['history', 'History'], ['notes', 'Notes']].map(function (t) { return '<a href="#/M11-03/' + a.id + '?tab=' + t[0] + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + '</a>'; }).join('') + '</div><div class="card-body">' + centre + '</div></section>' +
          '<aside class="col gap-4">' + ai + acts + '</aside>' +
        '</div>';
    },
    mount: function (ctx, root) {
      var s = ctx.state, p = ctx.persona;
      var a = E().app(s, ctx.params.id || ctx.params.rest) || queue(s, p).filter(function (x) { return bucket(x) === 'today'; }).sort(function (x, y) { return x.submittedAt < y.submittedAt ? -1 : 1; })[0];
      if (!a) return;
      var c = O.clock.evaluate(a.clock);
      function needReason(then) {
        if (c.state !== 'red') return then('');
        var m = ui.modal({ title: 'Reason for delay', body: '<p class="text-sm">The time standard has been breached. Record the reason before taking action.</p><select class="select" data-r><option>Waiting for another agency</option><option>Complex technical review</option><option>Workload</option><option>Other</option></select>', foot: '<button class="btn btn-primary" data-ok>Continue</button>' });
        O.$('[data-ok]', m.el).addEventListener('click', function () { var r = O.$('[data-r]', m.el).value; m.close(); then(r); });
      }
      O.on(root, 'click', '[data-coi]', function () { O.store.update(function (st) { var x = E().app(st, a.id); x.coi = (x.coi || []).concat([p.id]); }, { action: 'Conflict-of-interest declaration', target: a.id }); });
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
          O.simulate({ system: 'agency', title: 'Sending query', subtitle: 'To the investor through the OSSC', steps: ['Saving query to the case…', 'Notifying investor (app, SMS, email)…'], result: 'Query sent — clock paused' }).then(function () {
            O.store.update(function (st) { E().raiseQuery(st, E().app(st, a.id), t, due, p.id); }, { action: 'Query raised', target: a.id });
          });
        });
      }
      O.on(root, 'click', '[data-suggest]', function () {
        O.simulate({ system: 'agency', title: 'AI drafting assistant', subtitle: 'From the flagged items', steps: ['Collecting flagged items…', 'Drafting one consolidated query…'], result: 'Draft ready — please review' })
          .then(function () { openQuery(E().suggestQuery(E().scrutiny(O.store.get(), E().app(O.store.get(), a.id)).flags)); });
      });
      O.on(root, 'click', '[data-act]', function (e, el) {
        var act = el.getAttribute('data-act');
        var b = biz(O.store.get(), a.businessId);
        if (act === 'query') return needReason(function () { openQuery(''); });
        if (act === 'refer') return O.go('/M11-07?app=' + a.id);
        if (act === 'inspect') return ui.toast('Joint inspection', 'Scheduling inspections is part of journey C (round 2).', 'info');
        if (act === 'preview') {
          var svc = O.service(a.serviceId);
          return ui.modal({ title: 'Certificate template preview', size: 'lg', body: O.ui.certificate({ title: svc.output.replace(/\s*\(.*\)$/, ''), issuer: O.agency(a.agency).name, number: 'XXXX (assigned on issue)', issued: O.store.today(), expiry: null }, b), foot: '<button class="btn btn-secondary" data-close>Close</button>' });
        }
        if (act === 'recommend') {
          var flags = E().scrutiny(O.store.get(), E().app(O.store.get(), a.id)).flags;
          return needReason(function (reason) {
            var m = ui.modal({ title: 'Recommend approval', body: (flags.length ? ui.alert('warn', flags.length + ' AI flag(s) still open', 'You can still recommend; your reason is recorded.') : ui.alert('ok', 'All checks passed', '')) +
              '<div class="field mt-4"><label>Note to the approving authority</label><textarea class="textarea" data-n>Scrutiny complete. Lease deed renewed and capital confirmed at NPR 9.8 billion. Recommended for approval.</textarea></div>',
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
  function approveFlow(appId, p, after) {
    O.simulate({ system: 'esign', title: 'Digital signature', subtitle: p.name + ', ' + O.agency(p.agency).short, steps: ['Reading signing certificate…', 'Signing the decision and certificate…', 'Issuing certificate to the Entity Locker…'], result: 'Approved — certificate issued' }).then(function () {
      var doc;
      O.store.update(function (st) { doc = E().approve(st, E().app(st, appId), p.id); }, { action: 'Approved and e-signed', target: appId });
      O.ui.toast('Approved', doc.title + ' ' + doc.number + ' issued to the investor\'s locker; profile updated.', 'ok');
      if (after) after(doc);
    });
  }
  O.agencyApproveFlow = approveFlow;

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
  function summary(a, b, docs) {
    var rep = docs.find(function (d) { return d.type === 'project-report'; });
    if (!rep) return 'No long report attached.';
    return '<p>' + esc(b.name) + ' proposes a ' + esc(b.activity.toLowerCase()) + ' in ' + esc(b.location.district) + ' (' + esc(b.location.province) + '). Key points from the ' + (rep.pages || 0) + '-page report:</p><ul style="padding-left:18px;margin:0">' +
      '<li>Total investment ' + O.fmt.nprShort(b.investment) + ', ' + b.foreignShare + '% foreign (p. 12)</li><li>Capital stated in the report: ' + O.fmt.nprShort(rep.fields.capital) + ' (p. ' + rep.fields.capitalPage + ')</li><li>Limestone from a captive mine 4 km from the plant (p. 34)</li><li>Employment: ' + ((b.profile || {}).employees || {}).nepali + ' Nepali, ' + ((b.profile || {}).employees || {}).foreign + ' foreign (p. 71)</li><li>Commercial operation planned in 30 months (p. 98)</li></ul><p class="text-xs text-muted mb-0 mt-2">Generated from the document text; check the source pages.</p>';
  }
})(window.OSSC);
