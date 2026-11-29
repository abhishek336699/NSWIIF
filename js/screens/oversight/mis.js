/* =====================================================================
   M17 MIS, reports and analytics (internal)
   M17-01 Management dashboard · M17-02 Time analysis (bottlenecks)
   M17-03 Workload · M17-04 Quality · M17-05 Drill-down (cases behind a number)
   Charts follow the dataviz rules: one axis per chart, categorical colours
   in fixed order, sequential blues for magnitude/ordinal, status colours
   for state, Chart/Table toggle on every chart, click → drill-down.
   Live cases from the demo store are blended with illustrative totals.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, C = function () { return O.charts; }, S = function () { return O.data.stats; };
  var ROLES = ['oversight', 'admin', 'agency', 'ossc', 'approver', 'grievance'];
  var areaFor = function (p) { return p && (p.role === 'oversight' || p.role === 'admin') ? 'oversight' : 'agency'; };
  var NAV = [['M17-01', 'Management'], ['M17-02', 'Time and bottlenecks'], ['M17-03', 'Workload'], ['M17-04', 'Quality'], ['M17-05', 'Drill-down']];

  function F(ctx) { var q = ctx.query; return { period: q.period || '12m', agency: q.agency || '', sector: q.sector || '', province: q.province || '', service: q.service || '' }; }
  function factor(f) { var a = f.agency ? (S().agency.find(function (x) { return x.id === f.agency; }) || { received: 100 }).received / S().agency.reduce(function (n, x) { return n + x.received; }, 0) : 1; return a * (f.sector ? 0.28 : 1) * (f.province ? 0.22 : 1) * ({ '12m': 1, '6m': 0.55, '3m': 0.29 }[f.period]); }
  function qs(f, extra) { var o = Object.assign({}, f, extra || {}); return Object.keys(o).filter(function (k) { return o[k]; }).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&'); }

  function header(id, title, lead, f, ctx) {
    var p = ctx.persona;
    function sel(k, label, opts) { return '<div class="field"><label>' + label + '</label><select class="select" data-mf="' + k + '">' + '<option value="">All</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (f[k] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>'; }
    return O.shell.wsHead(title, lead + (p && p.role === 'agency' ? ' · showing ' + O.agency(p.agency).short : ''), '<button class="btn btn-secondary" data-export>' + icon('download') + 'Export</button><button class="btn btn-secondary" data-pack>' + icon('presentation') + 'Review pack (PDF)</button>', [{ label: 'MIS', href: '#/M17-01' }, { label: title }]) +
      '<div class="tabs mb-4">' + NAV.map(function (n) { return '<a href="#/' + n[0] + '?' + qs(f) + '" class="' + (n[0] === id ? 'active' : '') + '">' + n[1] + '</a>'; }).join('') + '</div>' +
      '<div class="card dash-filters"><div class="field"><label>Period</label><select class="select" data-mf="period">' + [['12m', 'Last 12 months'], ['6m', 'Last 6 months'], ['3m', 'Last 3 months']].map(function (o) { return '<option value="' + o[0] + '"' + (f.period === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
        sel('agency', 'Agency', S().agency.map(function (a) { return [a.id, a.short]; })) + sel('service', 'Service', S().service.map(function (x) { return [x.id, x.name]; })) +
        sel('sector', 'Sector', O.data.SECTORS.map(function (x) { return [x.id, x.label]; })) + sel('province', 'Province', Object.keys(O.data.PROVINCES).map(function (x) { return [x, x]; })) +
        '<span class="grow"></span><span class="dash-note">' + icon('refresh-cw', 'ic-sm') + ' Live cases + illustrative history · ' + O.fmt.date(O.store.today()) + '</span></div>';
  }
  function wire(id, ctx, root) {
    var f = F(ctx);
    if (ctx.persona && ctx.persona.role === 'agency' && !ctx.query.agency) { /* agency users default to their agency */ }
    O.$$('[data-mf]', root).forEach(function (el) { el.addEventListener('change', function () { var o = {}; o[el.getAttribute('data-mf')] = el.value; O.go('/' + id + '?' + qs(f, o)); }); });
    O.on(root, 'click', '[data-export]', function () { ui.toast('Export ready', 'Excel and CSV exports of every chart\'s table (demo).', 'ok'); });
    O.on(root, 'click', '[data-pack]', function () { window.print(); });
    ui.mountSparks(root);
  }
  function drill(f, label, extra) { O.go('/M17-05?' + qs(f, Object.assign({ label: label }, extra || {}))); }
  function liveOpen() { return O.store.get().applications.filter(function (a) { return O.workflow.isOpen(a.status); }); }

  /* ---------------- M17-01 Management dashboard ---------------- */
  O.screen({
    id: 'M17-01', route: '/M17-01', area: 'oversight', areaFor: areaFor, roles: ROLES, title: 'MIS — management dashboard',
    render: function (ctx) {
      var f = F(ctx), s = S(), k = factor(f), live = liveOpen();
      var rec = Math.round(s.total * k), dec = Math.round(rec * 0.89), back = Math.round(rec * 0.11) + live.length;
      var risk = live.filter(function (a) { var c = O.clock.evaluate(a.clock).state; return c === 'amber' || c === 'red'; });
      return header('M17-01', 'Management dashboard', 'Volumes, flow and pendency across all agencies', f, ctx) +
        '<div class="kpi-row">' + ui.kpi({ icon: 'inbox', label: 'Received', value: O.fmt.num(rec), spark: s.received, color: C().PALETTE[0] }) + ui.kpi({ icon: 'badge-check', label: 'Decided', value: O.fmt.num(dec), spark: s.decided, color: C().PALETTE[0] }) +
          ui.kpi({ icon: 'layers', label: 'Open backlog', value: O.fmt.num(back), sub: live.length + ' live demo cases included' }) + ui.kpi({ icon: 'timer', label: 'Within time standard', value: s.within[11] + '%', sub: 'Target ≥ 90%', spark: s.within, color: C().PALETTE[0] }) +
          ui.kpi({ icon: 'siren', label: 'At risk or breached now', value: String(risk.length), sub: 'Live cases · click for list' }).replace('class="card kpi"', 'class="card kpi card-link" data-drill="risk" style="cursor:pointer"') + '</div>' +
        '<div class="dash-grid-2 mt-4">' + C().card('m-funnel', 'Where applications are in the process', 'Count of applications · click a stage for the list', C().simpleTable(['Stage', 'Applications'], s.funnel.map(function (x) { return [x[0], Math.round(x[1] * k)]; })), { h: 300 }) +
          C().card('m-sankey', 'Flow: OSSC intake → agency group → outcome', 'Width = number of applications', C().simpleTable(['From', 'To', 'Applications'], sankeyData(k).links.map(function (l) { return [l.source, l.target, l.value]; })), { h: 300 }) + '</div>' +
        '<div class="dash-grid-wide mt-4">' + C().card('m-trend', 'Received, decided and backlog by month', 'Applications · one scale', C().simpleTable(['Month', 'Received', 'Decided', 'Backlog'], s.MONTHS.map(function (m, i) { return [m, Math.round(s.received[i] * k), Math.round(s.decided[i] * k), backlog(k)[i]]; })), { h: 300 }) +
          C().card('m-pend', 'Days pending by agency and stage', 'Median working days · stacked by stage', C().simpleTable(['Agency'].concat(s.STAGES), s.agency.map(function (a, i) { return [a.short].concat(s.STAGES.map(function (st, j) { return s.heat[i * s.STAGES.length + j][2]; })); })), { h: 300 }) + '</div>' +
        '<div class="card mt-4"><div class="card-head"><h4>' + icon('siren') + ' Live cases needing attention</h4><a class="text-sm" href="#/M17-05?' + qs(f, { label: 'At risk or breached', bucket: 'risk' }) + '">All</a></div>' + ui.table([
          { key: 'id', label: 'Case', render: function (a) { return '<b>' + a.id + '</b>'; } }, { key: 'a', label: 'Agency', render: function (a) { return esc(O.agency(a.agency).short); } },
          { key: 's', label: 'Service', render: function (a) { return esc(O.service(a.serviceId).name); } }, { key: 'st', label: 'Status', render: function (a) { return ui.statusChip(a.status); } },
          { key: 'c', label: 'Time clock', sort: false, render: function (a) { return ui.timeClock(a.clock, { compact: true }); } }], risk, { rowLink: function (a) { return '#/M11-03/' + a.id; }, empty: 'No live case is at risk.' }) + '</div>';
    },
    mount: function (ctx, root) {
      var f = F(ctx), s = S(), k = factor(f), P = C().PALETTE;
      wire('M17-01', ctx, root);
      O.on(root, 'click', '[data-drill]', function () { drill(f, 'At risk or breached', { bucket: 'risk' }); });
      var fc = C().make('#m-funnel', { tooltip: { trigger: 'item', formatter: '{b}: {c}' }, series: [{ type: 'funnel', left: '8%', width: '84%', top: 10, bottom: 10, minSize: '30%', sort: 'none', gap: 2, label: { position: 'inside', formatter: '{b}\n{c}', color: '#fff', fontSize: 11 },
        itemStyle: { borderColor: '#fff', borderWidth: 2 }, data: s.funnel.map(function (x, i) { return { name: x[0], value: Math.round(x[1] * k), itemStyle: { color: C().SEQ[5 - i] }, label: { color: i < 3 ? '#fff' : C().INK } }; }) }] });
      if (fc) fc.on('click', function (p) { drill(f, p.name, { stage: p.name }); });
      var sd = sankeyData(k);
      var sc = C().make('#m-sankey', { tooltip: { trigger: 'item' }, series: [{ type: 'sankey', left: 8, right: 110, top: 10, bottom: 10, nodeGap: 12, draggable: false, lineStyle: { color: 'source', opacity: .28 }, label: { color: C().INK, fontSize: 11 },
        data: sd.nodes, links: sd.links }] });
      if (sc) sc.on('click', function (p) { if (p.dataType === 'node') drill(f, p.name, { node: p.name }); });
      C().make('#m-trend', { tooltip: { trigger: 'axis' }, legend: { top: 0, left: 0 }, grid: { left: 40, right: 80, top: 34, bottom: 28 }, xAxis: { type: 'category', data: s.MONTHS },
        yAxis: { type: 'value' }, series: [['Received', s.received.map(function (v) { return Math.round(v * k); }), P[0]], ['Decided', s.decided.map(function (v) { return Math.round(v * k); }), P[1]], ['Backlog', backlog(k), P[3]]].map(function (x) {
          return { name: x[0], type: 'line', data: x[1], itemStyle: { color: x[2] }, lineStyle: { color: x[2] }, endLabel: { show: true, formatter: x[0], color: C().INK2 } }; }) });
      var pc = C().make('#m-pend', { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { top: 0, type: 'scroll' }, grid: { left: 64, right: 16, top: 34, bottom: 24 },
        xAxis: { type: 'value', name: 'days' }, yAxis: { type: 'category', data: s.agency.map(function (a) { return a.short; }), inverse: true },
        series: s.STAGES.map(function (st, j) { return { name: st, type: 'bar', stack: 'p', barWidth: 12, itemStyle: { color: P[j], borderColor: '#fff', borderWidth: 1, borderRadius: 0 }, data: s.agency.map(function (a, i) { return s.heat[i * s.STAGES.length + j][2]; }) }; }) });
      if (pc) pc.on('click', function (p) { drill(f, p.name + ' · ' + p.seriesName, { agencyShort: p.name, stage: p.seriesName }); });
    }
  });
  function backlog(k) { var b = 40, out = []; S().received.forEach(function (r, i) { b = Math.max(10, b + Math.round((r - S().decided[i]) * k)); out.push(b); }); return out; }
  function sankeyData(k) {
    var s = S(), groups = { digital: 'Fully digital agencies', semi: 'Semi-digital agencies', paper: 'Paper-based agencies (OSSC workspace)' };
    var nodes = [{ name: 'OSSC intake' }].concat(Object.keys(groups).map(function (g) { return { name: groups[g] }; })).concat(['Approved', 'Rejected', 'In process'].map(function (n) { return { name: n }; }));
    nodes.forEach(function (n, i) { n.itemStyle = { color: i === 0 ? C().SEQ[5] : i < 4 ? C().PALETTE[i - 1] : n.name === 'Approved' ? C().STATUS.good : n.name === 'Rejected' ? C().STATUS.critical : C().STATUS.neutral }; });
    var links = [];
    Object.keys(groups).forEach(function (g) {
      var v = Math.round(s.agency.filter(function (a) { return a.tier === g; }).reduce(function (n, a) { return n + a.received; }, 0) * k * 1.1);
      var ap = { digital: 0.9, semi: 0.8, paper: 0.55 }[g], rj = { digital: 0.03, semi: 0.05, paper: 0.08 }[g];
      links.push({ source: 'OSSC intake', target: groups[g], value: v }, { source: groups[g], target: 'Approved', value: Math.round(v * ap) }, { source: groups[g], target: 'Rejected', value: Math.round(v * rj) }, { source: groups[g], target: 'In process', value: Math.round(v * (1 - ap - rj)) });
    });
    return { nodes: nodes, links: links };
  }

  /* ---------------- M17-02 Time analysis ---------------- */
  O.screen({
    id: 'M17-02', route: '/M17-02', area: 'oversight', areaFor: areaFor, roles: ROLES, title: 'MIS — time and bottlenecks',
    render: function (ctx) {
      var f = F(ctx), s = S(), live = liveOpen().filter(function (a) { return O.clock.evaluate(a.clock).state === 'red'; });
      return header('M17-02', 'Time and bottlenecks', 'Where time is spent and which cases breach their standard', f, ctx) +
        C().card('t-heat', 'Bottlenecks: median days pending by agency and stage', 'Darker = longer · click a cell for the cases', C().simpleTable(['Agency'].concat(s.STAGES), s.agency.map(function (a, i) { return [a.short].concat(s.STAGES.map(function (st, j) { return s.heat[i * s.STAGES.length + j][2]; })); })), { h: 420 }) +
        '<div class="dash-grid-2 mt-4">' + C().card('t-box', 'Processing time distribution by service', 'Working days · box = middle half, line = median, ring = time standard', C().simpleTable(['Service', 'Min', 'Q1', 'Median', 'Q3', 'Max', 'Standard'], s.box.map(function (b) { return [b.name].concat(b.stats).concat([b.standard]); })), { h: 360 }) +
          C().card('t-age', 'Age of open cases by agency', 'Cases · stacked by age band (darker = older)', C().simpleTable(['Agency', '0–5 d', '6–10 d', '11–20 d', '> 20 d'], s.agency.map(function (a) { var t = ageBands(a); return [a.short].concat(t); })), { h: 360 }) + '</div>' +
        '<div class="card mt-4"><div class="card-head"><h4>' + icon('siren') + ' Live cases past their time standard</h4><span class="text-xs text-muted">Escalated automatically to supervisors</span></div>' + ui.table([
          { key: 'id', label: 'Case', render: function (a) { return '<b>' + a.id + '</b>'; } }, { key: 'a', label: 'Agency', render: function (a) { return esc(O.agency(a.agency).short); } }, { key: 's', label: 'Service', render: function (a) { return esc(O.service(a.serviceId).name); } },
          { key: 'o', label: 'Over by', num: true, render: function (a) { var c = O.clock.evaluate(a.clock); return (c.used - c.standard) + ' d'; } }, { key: 'c', label: 'Clock', sort: false, render: function (a) { return ui.timeClock(a.clock, { compact: true }); } }], live, { rowLink: function (a) { return '#/M11-03/' + a.id; }, empty: 'No live case has breached its standard.' }) + '</div>';
    },
    mount: function (ctx, root) {
      var f = F(ctx), s = S();
      wire('M17-02', ctx, root);
      var hc = C().make('#t-heat', { tooltip: { formatter: function (p) { return '<b>' + s.agency[p.value[1]].name + '</b><br>' + s.STAGES[p.value[0]] + ': ' + p.value[2] + ' days (median)'; } }, grid: { left: 70, right: 20, top: 10, bottom: 70 },
        xAxis: { type: 'category', data: s.STAGES, splitArea: { show: false } }, yAxis: { type: 'category', data: s.agency.map(function (a) { return a.short; }), inverse: true },
        visualMap: { min: 0, max: 16, orient: 'horizontal', left: 'center', bottom: 6, itemHeight: 160, text: ['16+ days', '0'], textStyle: { color: C().INK2 }, inRange: { color: C().SEQ } },
        series: [{ type: 'heatmap', data: s.heat.map(function (d) { return { value: d, label: { color: d[2] > 8 ? '#fff' : C().INK } }; }), label: { show: true, fontSize: 10, formatter: function (p) { return p.value[2]; } }, itemStyle: { borderColor: '#fff', borderWidth: 2 } }] });
      if (hc) hc.on('click', function (p) { drill(f, s.agency[p.value[1]].short + ' · ' + s.STAGES[p.value[0]], { agencyShort: s.agency[p.value[1]].short, stage: s.STAGES[p.value[0]] }); });
      C().make('#t-box', { tooltip: { trigger: 'item' }, grid: { left: 190, right: 20, top: 10, bottom: 30 }, xAxis: { type: 'value', name: 'days' }, yAxis: { type: 'category', data: s.box.map(function (b) { return b.name; }), axisLabel: { width: 170, overflow: 'truncate' } },
        series: [{ type: 'boxplot', data: s.box.map(function (b) { return b.stats; }), itemStyle: { color: C().SEQ[1], borderColor: C().PALETTE[0], borderWidth: 1.5 }, boxWidth: [8, 16] },
          { type: 'scatter', name: 'Time standard', symbolSize: 10, data: s.box.map(function (b, i) { return [b.standard, i]; }), itemStyle: { color: '#fff', borderColor: C().INK, borderWidth: 2 } }] });
      C().make('#t-age', { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { top: 0 }, grid: { left: 64, right: 16, top: 34, bottom: 24 }, xAxis: { type: 'value', name: 'cases' }, yAxis: { type: 'category', data: s.agency.map(function (a) { return a.short; }), inverse: true },
        series: ['0–5 d', '6–10 d', '11–20 d', '> 20 d'].map(function (n, j) { return { name: n, type: 'bar', stack: 'a', barWidth: 12, itemStyle: { color: C().SEQ[2 + j], borderColor: '#fff', borderWidth: 1, borderRadius: 0 }, data: s.agency.map(function (a) { return ageBands(a)[j]; }) }; }) });
    }
  });
  function ageBands(a) { var open = Math.max(4, Math.round(a.received * 0.12)), f = { digital: [0.7, 0.2, 0.08], semi: [0.45, 0.3, 0.15], paper: [0.25, 0.25, 0.25] }[a.tier]; var b = [Math.round(open * f[0]), Math.round(open * f[1]), Math.round(open * f[2])]; b.push(open - b[0] - b[1] - b[2]); return b; }

  /* ---------------- M17-03 Workload ---------------- */
  O.screen({
    id: 'M17-03', route: '/M17-03', area: 'oversight', areaFor: areaFor, roles: ROLES, title: 'MIS — workload',
    render: function (ctx) {
      var f = F(ctx), s = S(), w = s.workload.slice().sort(function (a, b) { return b.open - a.open; });
      return header('M17-03', 'Workload', 'Open cases per officer and desk, and their age', f, ctx) +
        '<div class="dash-grid-wide">' + C().card('w-off', 'Open cases per officer, by age', 'Cases · dashed line = suggested capacity (25)', C().simpleTable(['Officer', 'Open', '0–5 d', '6–10 d', '11–20 d', '> 20 d'], w.map(function (o) { return [o.name, o.open, o.b05, o.b610, o.b1120, o.b20]; })), { h: 380 }) +
          '<div class="card card-pad"><h4>' + icon('lightbulb') + ' Suggested reassignment</h4><p class="text-sm text-2">' + esc(w[0].name) + ' has ' + w[0].open + ' open cases (' + w[0].b20 + ' older than 20 days). ' + esc(w[w.length - 1].name) + ' has ' + w[w.length - 1].open + '.</p>' +
          '<button class="btn btn-secondary btn-sm" data-reassign>' + icon('arrow-right-left', 'ic-sm') + 'Move 5 oldest cases</button><hr><h4>Delegations during leave</h4><p class="text-sm text-2 mb-0">' + icon('calendar-off', 'ic-sm') + ' Kiran Joshi (NRB) on leave 1–5 Dec → cases delegated to the NRB desk.</p></div></div>' +
        '<div class="mt-4">' + C().card('w-cal', 'Applications submitted per day — last 12 months', 'Darker = more submissions · weekends and holidays are light', C().simpleTable(['Month', 'Submissions'], s.MONTHS.map(function (m, i) { return [m, s.received[i]]; })), { h: 230 }) + '</div>';
    },
    mount: function (ctx, root) {
      var s = S(), w = s.workload.slice().sort(function (a, b) { return a.open - b.open; });
      wire('M17-03', ctx, root);
      O.on(root, 'click', '[data-reassign]', function () { ui.toast('Cases reassigned', '5 cases moved; both officers notified (demo).', 'ok'); });
      C().make('#w-off', { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { top: 0 }, grid: { left: 150, right: 30, top: 34, bottom: 24 }, xAxis: { type: 'value' }, yAxis: { type: 'category', data: w.map(function (o) { return o.name; }) },
        series: [['0–5 d', 'b05'], ['6–10 d', 'b610'], ['11–20 d', 'b1120'], ['> 20 d', 'b20']].map(function (n, j) { return { name: n[0], type: 'bar', stack: 'w', barWidth: 14, itemStyle: { color: C().SEQ[2 + j], borderColor: '#fff', borderWidth: 1, borderRadius: 0 }, data: w.map(function (o) { return o[n[1]]; }),
          markLine: j === 0 ? { silent: true, symbol: 'none', lineStyle: { color: C().INK, type: 'dashed' }, label: { formatter: 'Capacity 25', color: C().INK }, data: [{ xAxis: 25 }] } : undefined }; }) });
      C().make('#w-cal', { tooltip: { formatter: function (p) { return O.fmt.date(p.value[0]) + ': ' + p.value[1] + ' submissions'; } },
        visualMap: { min: 0, max: 12, show: false, inRange: { color: C().SEQ } },
        calendar: { top: 30, left: 40, right: 20, cellSize: ['auto', 15], range: [s.daily[0][0], s.daily[s.daily.length - 1][0]], itemStyle: { borderWidth: 2, borderColor: '#fff' }, splitLine: { show: false }, yearLabel: { show: false }, dayLabel: { color: C().INK2, fontSize: 10 }, monthLabel: { color: C().INK2 } },
        series: [{ type: 'heatmap', coordinateSystem: 'calendar', data: s.daily }] });
    }
  });

  /* ---------------- M17-04 Quality ---------------- */
  O.screen({
    id: 'M17-04', route: '/M17-04', area: 'oversight', areaFor: areaFor, roles: ROLES, title: 'MIS — quality',
    render: function (ctx) {
      var f = F(ctx), s = S(), tq = s.queryReasons.reduce(function (n, x) { return n + x[1]; }, 0);
      return header('M17-04', 'Quality', 'Why applications are queried or rejected, grievances and investor satisfaction', f, ctx) +
        '<div class="dash-grid-2">' + C().card('q-pareto', 'Why queries are raised', '% of all queries · bars = share, line = cumulative share (one % scale)', C().simpleTable(['Reason', 'Queries', 'Share'], s.queryReasons.map(function (x) { return [x[0], x[1], Math.round(x[1] / tq * 100) + '%']; })), { h: 320 }) +
          C().card('q-reject', 'Why applications are rejected', 'Number of rejections', C().simpleTable(['Reason', 'Rejections'], s.rejectReasons), { h: 320 }) + '</div>' +
        '<div class="dash-grid-2 mt-4">' + C().card('q-griev', 'Grievances by category and level reached', 'Grievances · darker = higher level', C().simpleTable(['Category', 'L1', 'L2', 'L3'], s.grievance.cats.map(function (c, i) { return [c, s.grievance.L1[i], s.grievance.L2[i], s.grievance.L3[i]]; })), { h: 300 }) +
          C().card('q-csat', 'Investor satisfaction (1–5)', 'Monthly average · target 4.5', C().simpleTable(['Month', 'CSAT'], s.MONTHS.map(function (m, i) { return [m, s.csat[i]]; })), { h: 300 }) + '</div>' +
        '<div class="mt-4">' + C().card('q-radar', 'Agency performance profile', 'Scores 0–100 on five measures · three agencies compared', C().simpleTable(['Agency', 'Speed', 'Within standard', 'First-time right', 'Satisfaction', 'Digital readiness'], radarRows().map(function (r) { return [r.name].concat(r.value); })), { h: 360 }) + '</div>';
    },
    mount: function (ctx, root) {
      var s = S(), P = C().PALETTE, tq = s.queryReasons.reduce(function (n, x) { return n + x[1]; }, 0), cum = 0;
      wire('M17-04', ctx, root);
      var share = s.queryReasons.map(function (x) { return Math.round(x[1] / tq * 1000) / 10; }), cumul = share.map(function (v) { cum += v; return Math.round(cum * 10) / 10; });
      C().make('#q-pareto', { tooltip: { trigger: 'axis', valueFormatter: function (v) { return v + '%'; } }, legend: { top: 0 }, grid: { left: 44, right: 20, top: 34, bottom: 70 },
        xAxis: { type: 'category', data: s.queryReasons.map(function (x) { return x[0]; }), axisLabel: { interval: 0, rotate: 25, fontSize: 10 } }, yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } },
        series: [{ name: 'Share of queries', type: 'bar', data: share, itemStyle: { color: P[0] }, label: { show: true, position: 'top', formatter: '{c}%', color: C().INK2, fontSize: 10 } },
          { name: 'Cumulative share', type: 'line', data: cumul, itemStyle: { color: P[1] }, lineStyle: { color: P[1] }, markLine: { silent: true, symbol: 'none', lineStyle: { color: C().INK, type: 'dashed' }, label: { formatter: '80%', color: C().INK }, data: [{ yAxis: 80 }] } }] });
      C().make('#q-reject', { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, grid: { left: 220, right: 40, top: 10, bottom: 24 }, xAxis: { type: 'value' }, yAxis: { type: 'category', data: s.rejectReasons.map(function (x) { return x[0]; }).reverse() },
        series: [{ type: 'bar', barWidth: 14, data: s.rejectReasons.map(function (x) { return x[1]; }).reverse(), itemStyle: { color: P[0], borderRadius: [0, 4, 4, 0] }, label: { show: true, position: 'right', color: C().INK2 } }] });
      C().make('#q-griev', { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { top: 0 }, grid: { left: 40, right: 16, top: 34, bottom: 24 }, xAxis: { type: 'category', data: s.grievance.cats }, yAxis: { type: 'value' },
        series: [['Resolved at L1', 'L1', 2], ['Reached L2', 'L2', 4], ['Reached L3', 'L3', 5]].map(function (n) { return { name: n[0], type: 'bar', stack: 'g', barWidth: 30, itemStyle: { color: C().SEQ[n[2]], borderColor: '#fff', borderWidth: 1, borderRadius: 0 }, data: s.grievance[n[1]] }; }) });
      C().make('#q-csat', { tooltip: { trigger: 'axis' }, grid: { left: 40, right: 20, top: 16, bottom: 28 }, xAxis: { type: 'category', data: s.MONTHS, boundaryGap: false }, yAxis: { type: 'value', min: 3, max: 5 },
        series: [{ type: 'line', data: s.csat, itemStyle: { color: P[0] }, areaStyle: { color: P[0] + '1f' }, markLine: { silent: true, symbol: 'none', lineStyle: { color: C().INK, type: 'dashed' }, label: { formatter: 'Target 4.5', color: C().INK }, data: [{ yAxis: 4.5 }] } }] });
      var rr = radarRows();
      C().make('#q-radar', { tooltip: {}, legend: { bottom: 0, data: rr.map(function (r) { return r.name; }) },
        radar: { indicator: ['Speed', 'Within standard', 'First-time right', 'Satisfaction', 'Digital readiness'].map(function (n) { return { name: n, max: 100 }; }), radius: '62%', axisName: { color: C().INK2 }, splitArea: { areaStyle: { color: ['#fff', '#f6f8fa'] } } },
        series: [{ type: 'radar', symbolSize: 8, data: rr.map(function (r, i) { return { name: r.name, value: r.value, itemStyle: { color: P[i] }, lineStyle: { color: P[i], width: 2 }, areaStyle: { color: P[i] + '22' } }; }) }] });
    }
  });
  function radarRows() { return [{ name: 'OCR (fully digital)', value: [94, 97, 88, 86, 95] }, { name: 'DoI (semi-digital)', value: [72, 85, 70, 78, 60] }, { name: 'MoFE (paper-based)', value: [35, 61, 52, 64, 20] }]; }

  /* ---------------- M17-05 Drill-down ---------------- */
  O.screen({
    id: 'M17-05', route: '/M17-05', area: 'oversight', areaFor: areaFor, roles: ROLES, title: 'MIS — drill-down',
    render: function (ctx) {
      var f = F(ctx), q = ctx.query, st = O.store.get();
      var rows = st.applications.map(function (a) { return { id: a.id, live: true, agency: O.agency(a.agency).short, service: O.service(a.serviceId).name, business: (st.businesses.find(function (b) { return b.id === a.businessId; }) || {}).name, status: a.status, clock: a.clock }; });
      if (q.bucket === 'risk') rows = rows.filter(function (r) { var c = O.clock.evaluate(r.clock).state; return O.workflow.isOpen(r.status) && (c === 'amber' || c === 'red'); });
      if (q.agencyShort) rows = rows.filter(function (r) { return r.agency === q.agencyShort; });
      var hist = synthetic(q.label || 'All', q.agencyShort);
      var all = rows.concat(q.bucket === 'risk' ? [] : hist);
      return header('M17-05', 'Drill-down', 'The cases behind a number', f, ctx) +
        '<div class="card card-pad row row-between row-wrap mb-4"><div><span class="text-sm text-muted">Showing cases for</span><h3 class="mb-0">' + esc(q.label || 'All applications') + '</h3></div><span class="text-sm">' + rows.length + ' live demo cases + ' + (all.length - rows.length) + ' illustrative historical cases</span></div>' +
        '<div class="card">' + ui.table([
          { key: 'id', label: 'Case', render: function (r) { return '<b>' + r.id + '</b>' + (r.live ? ' <span class="tag tag-src">live</span>' : ''); } }, { key: 'b', label: 'Business', render: function (r) { return esc(r.business); } },
          { key: 'a', label: 'Agency', render: function (r) { return esc(r.agency); } }, { key: 's', label: 'Service', render: function (r) { return esc(r.service); } },
          { key: 'st', label: 'Status', render: function (r) { return ui.statusChip(r.status); } }, { key: 'c', label: 'Time clock', sort: false, render: function (r) { return r.clock ? ui.timeClock(r.clock, { compact: true }) : '<span class="text-muted">—</span>'; } }],
          all, { rowLink: function (r) { return r.live ? '#/M11-03/' + r.id : ''; } }) + '</div>';
    },
    mount: function (ctx, root) { wire('M17-05', ctx, root); }
  });
  function synthetic(label, agencyShort) {
    var bizs = ['Himalayan Cement Ltd.', 'Everest Cable Car Pvt. Ltd.', 'Koshi Solar Park Ltd.', 'Lumbini Heritage Hotels', 'Makalu Pharma Pvt. Ltd.', 'Gandaki Agro Ltd.', 'Sagarmatha Data Centre', 'Bheri Hydro Ltd.'];
    var svcs = O.data.services.filter(function (s) { return !agencyShort || O.agency(s.agency).short === agencyShort; });
    if (!svcs.length) svcs = O.data.services;
    var out = [], st = ['approved', 'approved', 'approved', 'scrutiny', 'query', 'approved', 'rejected', 'approved'];
    for (var i = 0; i < 18; i++) { var s = svcs[(i * 7 + label.length) % svcs.length]; out.push({ id: 'OSSC-2026-00' + (3100 + i * 37 + label.length), live: false, agency: O.agency(s.agency).short, service: s.name, business: bizs[(i + label.length) % bizs.length], status: st[i % st.length], clock: null }); }
    return out;
  }
})(window.OSSC);
