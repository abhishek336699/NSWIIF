/* =====================================================================
   NSWIIF Manager workspace (spec §1, §19.6) — combined visibility across
   all participating organisations, computed from the live records.
   MGR-01 Single window overview: organisations, delays, consultations
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };

  function biz(s, id) { return s.businesses.find(function (b) { return b.id === id; }) || {}; }
  function orgRows(s) {
    return O.orgs().map(function (o) {
      var all = s.applications.filter(function (a) { return a.agency === o.id; }), open = all.filter(function (a) { return O.workflow.isOpen(a.status); });
      var st = function (k) { return open.filter(function (a) { return O.clock.evaluate(a.clock).state === k; }).length; };
      return { org: o, all: all.length, open: open.length, fresh: open.filter(function (a) { return a.status === 'submitted' && !a.assignedTo; }).length, query: open.filter(function (a) { return a.status === 'query'; }).length,
        green: st('green'), amber: st('amber'), red: st('red'), paused: st('paused'), approved: all.filter(function (a) { return a.status === 'approved'; }).length,
        ai: open.filter(function (a) { return a.aiReport; }).length, cons: (s.consultations || []).filter(function (c) { return c.to === o.id && !c.reply; }).length };
    });
  }

  O.screen({
    id: 'MGR-01', route: '/manager', aliases: ['/manager/overview'], area: 'manager', roles: ['manager', 'admin'], title: 'Single window overview',
    render: function (ctx) {
      var s = ctx.state, f = ctx.query, tab = f.tab || 'orgs', rows = orgRows(s);
      var open = s.applications.filter(function (a) { return O.workflow.isOpen(a.status); });
      var late = open.filter(function (a) { var c = O.clock.evaluate(a.clock); return c.state === 'red' || c.state === 'amber'; })
        .sort(function (x, y) { var a = O.clock.evaluate(x.clock), b = O.clock.evaluate(y.clock); return (b.used - b.standard) - (a.used - a.standard); });
      var cons = (s.consultations || []).slice().sort(function (x, y) { return (x.reply ? 1 : 0) - (y.reply ? 1 : 0) || (x.due < y.due ? -1 : 1); });
      var griev = (s.grievances || []).filter(function (g) { return ['resolved', 'closed'].indexOf(g.status) === -1; });
      var sum = function (k) { return rows.reduce(function (n, r) { return n + r[k]; }, 0); };
      var body = '';
      if (tab === 'orgs') body = O.charts.card('mgr-orgs', 'Open applications by organisation', 'Count of open applications, by time clock state', O.charts.simpleTable(['Organisation', 'On track', 'At risk', 'Breached', 'Paused (query)'], rows.map(function (r) { return [r.org.short, r.green, r.amber, r.red, r.paused]; })), { h: 380 }) +
        '<div class="card mt-4"><div class="card-head"><h4>' + icon('building-2') + ' Participating organisations (' + rows.length + ')</h4><span class="text-xs text-muted">From the organisation master data · click a row for its applications</span></div>' + ui.table([
          { key: 'o', label: 'Organisation', render: function (r) { return '<b>' + esc(r.org.short) + '</b><div class="text-xs text-muted">' + esc(r.org.name) + '</div>'; } },
          { key: 't', label: 'Type', render: function (r) { return esc(r.org.type) + '<div class="text-xs text-muted">' + ({ digital: 'Fully digitised', semi: 'Semi-digitised', paper: 'Paper-based' }[r.org.tier] || '') + '</div>'; } },
          { key: 'open', label: 'Open', render: function (r) { return String(r.open); } }, { key: 'fresh', label: 'New', render: function (r) { return String(r.fresh); } },
          { key: 'query', label: 'With investor', render: function (r) { return String(r.query); } },
          { key: 'red', label: 'Breached', render: function (r) { return r.red ? '<b style="color:var(--bad)">' + r.red + '</b>' : '0'; } },
          { key: 'approved', label: 'Approved', render: function (r) { return String(r.approved); } },
          { key: 'ai', label: 'AI-checked', render: function (r) { return r.ai + ' / ' + r.open; } },
          { key: 'cons', label: 'Consultations waiting', render: function (r) { return String(r.cons); } }], rows, { rowLink: function (r) { return '#/M11-02?org=' + r.org.id; } }) + '</div>';
      var dq = (ctx.query.q || '').toLowerCase(), lateF = late.filter(function (a) { var c = O.engine.caseOf(s, a.businessId), b = s.businesses.find(function (x) { return x.id === a.businessId; }) || {}; return !dq || ((c ? c.id : '') + ' ' + a.id + ' ' + b.name + ' ' + O.service(a.serviceId).name).toLowerCase().indexOf(dq) > -1; });
      if (tab === 'delays') body = '<div class="card"><div class="card-head"><h4>' + icon('siren') + ' Delayed and at-risk applications (' + late.length + ')</h4><input class="input" data-dq placeholder="Search case, business or service…" value="' + esc(ctx.query.q || '') + '" style="max-width:300px"></div>' + ui.table([
          { key: 'cs', label: 'Case', render: function (a) { var c = O.engine.caseOf(s, a.businessId); return c ? '<a href="#/case/' + c.id + '" data-stop>' + esc(c.id) + '</a>' : '—'; } },
          { key: 'id', label: 'Application', render: function (a) { return '<b>' + a.id + '</b>'; } }, { key: 'o', label: 'Organisation', render: function (a) { return esc(O.agency(a.agency).short); } },
          { key: 's', label: 'Service / business', render: function (a) { return esc(O.service(a.serviceId).name) + '<div class="text-xs text-muted">' + esc(biz(s, a.businessId).name) + '</div>'; } },
          { key: 'sec', label: 'Sector', render: function (a) { return '<span class="sector-tag">' + esc(O.engine.sectorOf(s, a).label) + '</span>'; } },
          { key: 'st', label: 'Status', render: function (a) { return ui.statusChip(a.status); } }, { key: 'c', label: 'Time clock', sort: false, render: function (a) { return ui.timeClock(a.clock, { compact: true }); } },
          { key: 'x', label: '', sort: false, render: function (a) { return a.status === 'escalated' ? ui.chip('Escalated', 'bad') : '<button class="btn btn-secondary btn-sm" data-esc="' + a.id + '">Escalate</button>'; } }], lateF, { rowLink: function (a) { return '#/M11-03/' + a.id; }, emptyTitle: dq ? 'No application matches “' + esc(ctx.query.q) + '”' : 'No delays', empty: dq ? 'Search looks at the case, business and service.' : 'Every open application is within its time standard.' }) + '</div>';
      if (tab === 'consult') body = '<div class="card"><div class="card-head"><h4>' + icon('messages-square') + ' Inter-agency consultations (' + cons.length + ')</h4></div>' + ui.table([
          { key: 'c', label: 'Case', render: function (c) { return '<a href="#/M11-03/' + c.appId + '"><b>' + esc(c.appId) + '</b></a>'; } },
          { key: 'f', label: 'From → to', render: function (c) { return esc(O.agency(c.from).short) + ' → ' + esc(O.agency(c.to).short); } },
          { key: 'q', label: 'Question', render: function (c) { return esc(c.question) + (c.reply ? '<div class="text-xs text-muted mt-2"><b>Reply:</b> ' + esc(c.reply) + '</div>' : ''); } },
          { key: 'd', label: 'Due', render: function (c) { return O.fmt.date(c.due); } },
          { key: 's', label: 'Status', render: function (c) { return c.reply ? ui.chip('Replied', 'ok') : O.parseDate(c.due) < O.parseDate(s.meta.today) ? ui.chip('Overdue', 'bad') : ui.chip('Waiting', 'warn'); } }], cons, { emptyTitle: 'No consultations' }) + '</div>';
      /* Aftercare (brief 2 §11): the NSWIIF Manager receives requests and assigns them to a Case Manager, then monitors */
      var acs = O.engine.ac.list(s).slice().sort(function (x, y) { return (x.status === 'received' ? 0 : 1) - (y.status === 'received' ? 0 : 1) || (x.at < y.at ? 1 : -1); }), cms = s.users.filter(function (u) { return u.role === 'casemanager'; });
      if (tab === 'aftercare') body = '<div class="card"><div class="card-head"><div><h4>' + icon('handshake') + ' Aftercare requests (' + acs.length + ')</h4><span class="text-xs text-muted">Assign new requests to a Case Manager; follow progress to closure</span></div></div>' + ui.table([
          { key: 'id', label: 'Request', render: function (t) { return O.ui.rippleFor(t.id) + '<b>' + t.id + '</b><div class="text-xs text-muted">' + esc(t.subject) + '</div>'; } },
          { key: 'c', label: 'Case / business', render: function (t) { var c = O.engine.caseOf(s, t.biz); return (c ? '<a href="#/case/' + c.id + '">' + esc(c.id) + '</a> · ' : '') + esc(O.engine.caseBusiness(s, c).name || ''); } },
          { key: 'sec', label: 'Sector', render: function (t) { return '<span class="sector-tag">' + esc(O.sector(O.engine.caseBusiness(s, O.engine.caseOf(s, t.biz)).sector).label) + '</span>'; } },
          { key: 'cls', label: 'Class', render: function (t) { return esc(t.cls + ' · ' + t.cat); } }, { key: 'd', label: 'Raised', render: function (t) { return O.fmt.date(t.at); } },
          { key: 'st', label: 'Status', render: function (t) { return ui.chip(t.status, t.status === 'received' ? 'warn' : t.status === 'resolved' ? 'ok' : t.status === 'escalated' ? 'bad' : 'info'); } },
          { key: 'cm', label: 'Case Manager', sort: false, render: function (t) {
            if (t.status !== 'received') return esc(((s.users.find(function (u) { return u.id === t.assignedTo; })) || {}).name || '—');
            var c = O.engine.caseOf(s, t.biz), def = (c && c.caseManagerId) || 'u-cm';
            return '<div class="row gap-2"><select class="select" data-ac-cm="' + t.id + '" style="width:auto">' + cms.map(function (u) { return '<option value="' + u.id + '"' + (u.id === def ? ' selected' : '') + '>' + esc(u.name) + '</option>'; }).join('') + '</select><button class="btn btn-primary btn-sm" data-ac-assign="' + t.id + '">Assign</button></div>'; } }], acs, { emptyTitle: 'No aftercare requests' }) + '</div>';
      return O.shell.wsHead('Single window overview', 'NSWIIF Manager · all ' + rows.length + ' participating organisations · ' + O.fmt.date(s.meta.today), '<a class="btn btn-secondary" href="#/M13-04">' + icon('headset') + 'Helpdesk and grievances</a><a class="btn btn-primary" href="#/M11-02">' + icon('files') + 'All applications</a>') +
        '<div class="kpi-row">' + ui.kpi({ icon: 'files', label: 'Open applications', value: String(open.length), sub: sum('fresh') + ' new, not yet picked up' }) +
          ui.kpi({ icon: 'siren', label: 'Breached time standard', value: String(sum('red')), sub: sum('amber') + ' more at risk' }) +
          ui.kpi({ icon: 'hourglass', label: 'Waiting for investors', value: String(sum('query')), sub: 'Clock paused' }) +
          ui.kpi({ icon: 'messages-square', label: 'Consultations waiting', value: String(sum('cons')) }) +
          ui.kpi({ icon: 'sparkles', label: 'Checked by NSWIIF AI', value: sum('ai') + ' / ' + open.length }) +
          ui.kpi({ icon: 'headset', label: 'Open grievances', value: String(griev.length) }) + '</div>' +
        '<div class="tabs mt-4 mb-4">' + [['orgs', 'Organisations'], ['delays', 'Delays (' + late.length + ')'], ['consult', 'Consultations (' + cons.length + ')'], ['aftercare', 'Aftercare (' + acs.filter(function (t) { return t.status === 'received'; }).length + ' to assign)']].map(function (t) { return '<a href="#/manager?tab=' + t[0] + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>' + body;
    },
    mount: function (ctx, root) {
      var rows = orgRows(ctx.state).filter(function (r) { return r.open; }).reverse(), S = O.charts.STATUS;
      if (O.$('#mgr-orgs', root)) {
        var ser = function (name, k, color, last) { return { name: name, type: 'bar', stack: 'o', barWidth: 14, data: rows.map(function (r) { return r[k]; }), itemStyle: { color: color, borderColor: '#fff', borderWidth: 2, borderRadius: last ? [0, 4, 4, 0] : 0 } }; };
        O.charts.make('#mgr-orgs', { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { bottom: 0 }, grid: { left: 70, right: 24, top: 8, bottom: 40 },
          xAxis: { type: 'value', minInterval: 1, name: 'applications' }, yAxis: { type: 'category', data: rows.map(function (r) { return r.org.short; }) },
          series: [ser('On track', 'green', S.good), ser('At risk', 'amber', S.warning), ser('Breached', 'red', S.critical), ser('Paused (query)', 'paused', S.neutral, true)] });
      }
      var dqi = O.$('[data-dq]', root); if (dqi) dqi.addEventListener('change', function () { O.go('/manager?tab=delays' + (dqi.value.trim() ? '&q=' + encodeURIComponent(dqi.value.trim()) : '')); });
      O.on(root, 'click', '[data-stop]', function (e) { e.stopPropagation(); });
      O.on(root, 'click', '[data-ac-assign]', function (e, el) {
        var id = el.getAttribute('data-ac-assign'), cm = O.$('[data-ac-cm="' + id + '"]', root).value;
        O.store.update(function (s) { O.engine.ac.assign(s, id, cm); }, { action: 'Aftercare request assigned', target: id, detail: cm });
        ui.toast('Assigned', id + ' sent to ' + (O.store.get().users.find(function (u) { return u.id === cm; }) || {}).name + '.', 'ok'); O.router.refresh();
      });
      O.on(root, 'click', '[data-esc]', function (e, el) {
        e.preventDefault(); e.stopPropagation();
        var id = el.getAttribute('data-esc');
        O.store.update(function (s) {
          var a = E().app(s, id);
          O.workflow.transition(s, a, 'escalated', { by: ctx.persona.id, note: 'Escalated by the NSWIIF Manager to ' + O.agency(a.agency).short + ' management' });
          O.notify.add(s, { to: 'role:agency', org: a.agency, type: 'escalation', title: 'Case escalated', body: a.id + ' — escalated by the NSWIIF Manager. Please act today.', link: '#/M11-03/' + a.id, channels: ['app'] });
        }, { action: 'Escalated', target: id });
        ui.toast('Escalated', id + ' flagged to ' + O.agency(E().app(O.store.get(), id).agency).short + ' management.', 'ok');
      });
    }
  });

  /* ---------------- Universal case search and consolidated case overview (brief 2 §16) ---------------- */
  function caseSearchBox(q) { return '<form class="card card-pad cs-search" data-case-search>' + icon('search') + '<input class="input" name="q" placeholder="Case ID (e.g. CASE-2026-004), application ID or business name" value="' + esc(q || '') + '"><button class="btn btn-primary" type="submit">Search</button></form>'; }
  O.screen({
    id: 'MGR-CASE', route: '/case', aliases: ['/case/:id'], area: 'manager', roles: ['manager'], title: 'Case overview',
    render: function (ctx) {
      var s = ctx.state, q = ctx.params.id || ctx.query.q || '', c = q ? O.engine.caseById(s, q) : null;
      var hits = !c && q ? (s.cases || []).filter(function (x) { var b = O.engine.caseBusiness(s, x); return (x.id + ' ' + b.name + ' ' + O.engine.caseInvestor(s, x).name).toLowerCase().indexOf(String(q).toLowerCase()) > -1; }) : [];
      var cms = s.users.filter(function (u) { return u.role === 'casemanager'; });
      var assign = c && !c.caseManagerId ? '<div class="card card-pad mb-4 cm-assign">' + O.ui.ripple('Assign a Case Manager') + '<h4>' + icon('user-plus') + ' Assign a Case Manager</h4><p class="text-sm">New investment case: choose the Case Manager who will guide the investor and carry paper files to offline offices (SoP p.40: "OSSC assigns a Case Manager").</p><div class="row gap-2 row-wrap"><select class="select" data-cm-pick style="width:auto">' + cms.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + '</option>'; }).join('') + '</select><button class="btn btn-primary" data-cm-assign="' + c.id + '">' + icon('user-check', 'ic-sm') + 'Assign</button></div></div>' : '';
      var body = c ? assign + O.caseView.html(s, c.id, { viewer: 'manager' })
        : q ? (hits.length ? '<div class="card">' + ui.table([{ key: 'id', label: 'Case', render: function (x) { return '<a href="#/case/' + x.id + '"><b>' + x.id + '</b></a>'; } }, { key: 'b', label: 'Business', render: function (x) { return esc(O.engine.caseBusiness(s, x).name); } }, { key: 'i', label: 'Investor', render: function (x) { return esc(O.engine.caseInvestor(s, x).name); } }], hits) + '</div>' : '<div class="card card-pad">' + ui.empty({ icon: 'search-x', title: 'No case matches “' + esc(q) + '”', text: 'Search by case ID, application ID or business name.' }) + '</div>')
        : '<div class="card">' + ui.table([{ key: 'id', label: 'Case', render: function (x) { return O.ui.rippleFor(x.id) + '<a href="#/case/' + x.id + '"><b>' + x.id + '</b></a>'; } }, { key: 'b', label: 'Business', render: function (x) { return esc(O.engine.caseBusiness(s, x).name); } }, { key: 'i', label: 'Investor', render: function (x) { return esc(O.engine.caseInvestor(s, x).name); } },
            { key: 'sec', label: 'Sector', render: function (x) { return '<span class="sector-tag">' + esc(O.sector(O.engine.caseBusiness(s, x).sector).label) + '</span>'; } }, { key: 'cm', label: 'Case Manager', render: function (x) { return esc((O.engine.caseManager(s, x) || { name: 'Not assigned' }).name); } }, { key: 'p', label: 'Pending actions', num: true, render: function (x) { return String(O.caseView.pending(s, x).length); } }], s.cases || []) + '</div>';
      return O.shell.wsHead(c ? 'Case ' + c.id : 'Search investment case', c ? esc(O.engine.caseBusiness(s, c).name) + ' — everything about the case on one page. The NSWIIF Manager monitors; agencies decide.' : 'Enter a case ID, application ID or business name to see the whole case on one page.', null, [{ label: 'Single window overview', href: '#/manager' }, { label: c ? c.id : 'Case search' }]) + caseSearchBox(c ? '' : q) + '<div class="mt-4">' + body + '</div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-cm-assign]', function (e, el) {
        var id = el.getAttribute('data-cm-assign'), cm = O.$('[data-cm-pick]', root).value;
        O.store.update(function (s) { var c = (s.cases || []).find(function (x) { return x.id === id; }), u = s.users.find(function (x) { return x.id === cm; }); c.caseManagerId = cm; c.assignedAt = O.store.now(); O.engine.logCase(s, id, 'Case Manager ' + u.name + ' assigned by the NSWIIF Manager'); O.notify.add(s, { to: cm, type: 'info', title: 'New case assigned to you', body: id + ' — ' + O.engine.caseBusiness(s, c).name, link: '#/cm/cases', channels: ['app', 'email'] }); var o = O.engine.caseInvestor(s, c); if (o && o.id) O.notify.add(s, { to: o.id, type: 'info', title: 'Your case manager', body: u.name + ' is your case manager for ' + O.engine.caseBusiness(s, c).name + '.', link: '#/M9-01' }); }, { action: 'Case Manager assigned', target: id });
        O.ui.toast('Case Manager assigned', 'They see the case in My cases.', 'ok'); O.router.refresh();
      });
      O.on(root, 'submit', '[data-case-search]', function (e, f) { e.preventDefault(); var v = O.$('input', f).value.trim(); if (!v) return; var c = O.engine.caseById(O.store.get(), v); O.go(c ? '/case/' + c.id : '/case?q=' + encodeURIComponent(v)); });
    }
  });
})(window.OSSC);
