/* =====================================================================
   OSSC Manager workspace (spec §1, §19.6) — combined visibility across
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
      if (tab === 'delays') body = '<div class="card"><div class="card-head"><h4>' + icon('siren') + ' Delayed and at-risk applications (' + late.length + ')</h4><span class="text-xs text-muted">All organisations · most overdue first</span></div>' + ui.table([
          { key: 'id', label: 'Case', render: function (a) { return '<b>' + a.id + '</b>'; } }, { key: 'o', label: 'Organisation', render: function (a) { return esc(O.agency(a.agency).short); } },
          { key: 's', label: 'Service / business', render: function (a) { return esc(O.service(a.serviceId).name) + '<div class="text-xs text-muted">' + esc(biz(s, a.businessId).name) + '</div>'; } },
          { key: 'sec', label: 'Sector', render: function (a) { return '<span class="sector-tag">' + esc(O.engine.sectorOf(s, a).label) + '</span>'; } },
          { key: 'st', label: 'Status', render: function (a) { return ui.statusChip(a.status); } }, { key: 'c', label: 'Time clock', sort: false, render: function (a) { return ui.timeClock(a.clock, { compact: true }); } },
          { key: 'x', label: '', sort: false, render: function (a) { return a.status === 'escalated' ? ui.chip('Escalated', 'bad') : '<button class="btn btn-secondary btn-sm" data-esc="' + a.id + '">Escalate</button>'; } }], late, { rowLink: function (a) { return '#/M11-03/' + a.id; }, emptyTitle: 'No delays', empty: 'Every open application is within its time standard.' }) + '</div>';
      if (tab === 'consult') body = '<div class="card"><div class="card-head"><h4>' + icon('messages-square') + ' Inter-agency consultations (' + cons.length + ')</h4></div>' + ui.table([
          { key: 'c', label: 'Case', render: function (c) { return '<a href="#/M11-03/' + c.appId + '"><b>' + esc(c.appId) + '</b></a>'; } },
          { key: 'f', label: 'From → to', render: function (c) { return esc(O.agency(c.from).short) + ' → ' + esc(O.agency(c.to).short); } },
          { key: 'q', label: 'Question', render: function (c) { return esc(c.question) + (c.reply ? '<div class="text-xs text-muted mt-2"><b>Reply:</b> ' + esc(c.reply) + '</div>' : ''); } },
          { key: 'd', label: 'Due', render: function (c) { return O.fmt.date(c.due); } },
          { key: 's', label: 'Status', render: function (c) { return c.reply ? ui.chip('Replied', 'ok') : O.parseDate(c.due) < O.parseDate(s.meta.today) ? ui.chip('Overdue', 'bad') : ui.chip('Waiting', 'warn'); } }], cons, { emptyTitle: 'No consultations' }) + '</div>';
      return O.shell.wsHead('Single window overview', 'OSSC Manager · all ' + rows.length + ' participating organisations · ' + O.fmt.date(s.meta.today), '<a class="btn btn-secondary" href="#/M13-04">' + icon('headset') + 'Helpdesk and grievances</a><a class="btn btn-primary" href="#/M11-02">' + icon('files') + 'All applications</a>') +
        '<div class="kpi-row">' + ui.kpi({ icon: 'files', label: 'Open applications', value: String(open.length), sub: sum('fresh') + ' new, not yet picked up' }) +
          ui.kpi({ icon: 'siren', label: 'Breached time standard', value: String(sum('red')), sub: sum('amber') + ' more at risk' }) +
          ui.kpi({ icon: 'hourglass', label: 'Waiting for investors', value: String(sum('query')), sub: 'Clock paused' }) +
          ui.kpi({ icon: 'messages-square', label: 'Consultations waiting', value: String(sum('cons')) }) +
          ui.kpi({ icon: 'sparkles', label: 'Checked by OSSC AI', value: sum('ai') + ' / ' + open.length }) +
          ui.kpi({ icon: 'headset', label: 'Open grievances', value: String(griev.length) }) + '</div>' +
        '<div class="tabs mt-4 mb-4">' + [['orgs', 'Organisations'], ['delays', 'Delays (' + late.length + ')'], ['consult', 'Consultations (' + cons.length + ')']].map(function (t) { return '<a href="#/manager?tab=' + t[0] + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>' + body;
    },
    mount: function (ctx, root) {
      var rows = orgRows(ctx.state).filter(function (r) { return r.open; }).reverse(), S = O.charts.STATUS;
      if (O.$('#mgr-orgs', root)) {
        var ser = function (name, k, color, last) { return { name: name, type: 'bar', stack: 'o', barWidth: 14, data: rows.map(function (r) { return r[k]; }), itemStyle: { color: color, borderColor: '#fff', borderWidth: 2, borderRadius: last ? [0, 4, 4, 0] : 0 } }; };
        O.charts.make('#mgr-orgs', { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { bottom: 0 }, grid: { left: 70, right: 24, top: 8, bottom: 40 },
          xAxis: { type: 'value', minInterval: 1, name: 'applications' }, yAxis: { type: 'category', data: rows.map(function (r) { return r.org.short; }) },
          series: [ser('On track', 'green', S.good), ser('At risk', 'amber', S.warning), ser('Breached', 'red', S.critical), ser('Paused (query)', 'paused', S.neutral, true)] });
      }
      O.on(root, 'click', '[data-esc]', function (e, el) {
        e.preventDefault(); e.stopPropagation();
        var id = el.getAttribute('data-esc');
        O.store.update(function (s) {
          var a = E().app(s, id);
          O.workflow.transition(s, a, 'escalated', { by: ctx.persona.id, note: 'Escalated by the OSSC Manager to ' + O.agency(a.agency).short + ' management' });
          O.notify.add(s, { to: 'role:agency', org: a.agency, type: 'escalation', title: 'Case escalated', body: a.id + ' — escalated by the OSSC Manager. Please act today.', link: '#/M11-03/' + a.id, channels: ['app'] });
        }, { action: 'Escalated', target: id });
        ui.toast('Escalated', id + ' flagged to ' + O.agency(E().app(O.store.get(), id).agency).short + ' management.', 'ok');
      });
    }
  });
})(window.OSSC);
