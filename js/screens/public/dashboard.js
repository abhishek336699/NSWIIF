/* =====================================================================
   M16 Public dashboards (public, bilingual shell). One page, four tabs:
   Overview (M16-01 headline tiles, M16-04 trends, M16-05 investment map)
   Agencies (M16-02) · Services (M16-03) · Open data (M16-06)
   Aggregated, illustrative figures only (js/data/stats.js).
   Chart rules (dataviz skill): one axis per chart, categorical colours
   in fixed order, sequential blues for magnitude, status colours only
   for state, every chart has a Table view.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, C = function () { return O.charts; }, S = function () { return O.data.stats; };
  var TABS = [['overview', 'Overview', 'M16-01'], ['agencies', 'Agencies', 'M16-02'], ['services', 'Services', 'M16-03'], ['open', 'Open data', 'M16-06']];
  var PERIODS = { '12m': ['Last 12 months', 12], '6m': ['Last 6 months', 6], '3m': ['Last 3 months', 3] };

  function filt(ctx) { return { period: ctx.query.period || '12m', sector: ctx.query.sector || '', agency: ctx.query.agency || '' }; }
  function sliceN(arr, f) { return arr.slice(arr.length - PERIODS[f.period][1]); }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

  function filters(f, tab) {
    function sel(k, label, opts) { return '<div class="field"><label>' + label + '</label><select class="select" data-df="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (f[k] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>'; }
    return '<div class="card dash-filters">' + sel('period', 'Period', Object.keys(PERIODS).map(function (k) { return [k, PERIODS[k][0]]; })) +
      sel('sector', 'Sector (investment)', [['', 'All sectors']].concat(S().sector.map(function (x) { return [x.name, x.name]; }))) +
      sel('agency', 'Highlight agency', [['', 'All agencies']].concat(S().agency.map(function (a) { return [a.id, a.short + ' — ' + a.name]; }))) +
      '<span class="grow"></span><span class="dash-note">' + icon('history', 'ic-sm') + ' Data updated ' + O.fmt.date(O.store.today()) + ' 06:00 · ' + icon('flask-conical', 'ic-sm') + ' Illustrative figures</span></div>';
  }

  function render(ctx, forced) {
    var tab = forced || ctx.query.tab || 'overview', f = filt(ctx), s = S();
    var rec = sliceN(s.received, f), dec = sliceN(s.decided, f), wit = sliceN(s.within, f), med = sliceN(s.median, f);
    var inv = f.sector ? (s.sector.find(function (x) { return x.name === f.sector; }) || {}).value : s.investment;
    var tabs = '<div class="tabs mb-4">' + TABS.map(function (t) { return '<a href="#/' + t[2] + '?tab=' + t[0] + '&period=' + f.period + '&sector=' + encodeURIComponent(f.sector) + '&agency=' + f.agency + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>';
    var body = '';
    if (tab === 'overview') {
      body = '<div class="kpi-row">' +
        ui.kpi({ icon: 'inbox', label: 'Applications received', value: O.fmt.num(sum(rec)), delta: '+' + Math.round((rec[rec.length - 1] / rec[0] - 1) * 100) + '% vs start of period', spark: rec, color: C().PALETTE[0] }) +
        ui.kpi({ icon: 'badge-check', label: 'Decisions made', value: O.fmt.num(sum(dec)), sub: Math.round(sum(dec) / sum(rec) * 100) + '% of received', spark: dec, color: C().PALETTE[0] }) +
        ui.kpi({ icon: 'hourglass', label: 'Median days to decision', value: String(med[med.length - 1]), delta: '-' + (med[0] - med[med.length - 1]).toFixed(1) + ' days', spark: med, color: C().PALETTE[0] }) +
        ui.kpi({ icon: 'timer', label: 'Decided within time standard', value: wit[wit.length - 1] + '%', sub: 'Target ≥ 90%', spark: wit, color: C().PALETTE[0] }) +
        ui.kpi({ icon: 'landmark', label: 'Investment committed' + (f.sector ? ' — ' + f.sector : ''), value: 'NPR ' + inv + ' bn', sub: 'Approved projects' }) + '</div>' +
        '<div class="dash-grid-wide mt-4">' +
          C().card('pd-trend', 'Applications received and decided, by month', 'Count of applications · same scale', C().simpleTable(['Month', 'Received', 'Decided'], sliceN(s.MONTHS, f).map(function (m, i) { return [m, rec[i], dec[i]]; })), { h: 300 }) +
          C().card('pd-within', 'Share decided within the time standard', 'Monthly, % — target 90%', C().simpleTable(['Month', '% within'], sliceN(s.MONTHS, f).map(function (m, i) { return [m, wit[i] + '%']; })), { h: 300 }) + '</div>' +
        '<div class="dash-grid-2 mt-4">' +
          C().card('pd-map', 'Investment committed by province', 'NPR billion · darker = more', C().simpleTable(['Province', 'NPR bn'], s.province.map(function (p) { return [p.name, p.value]; })), { h: 340 }) +
          C().card('pd-sector', 'Investment committed by sector', 'NPR billion · share of total', C().simpleTable(['Sector', 'NPR bn'], s.sector.map(function (p) { return [p.name, p.value]; })), { h: 340 }) + '</div>';
    }
    if (tab === 'agencies') {
      var ag = s.agency.slice().sort(function (a, b) { return b.within - a.within; });
      body = '<div class="dash-grid-wide">' + C().card('pd-agdot', 'Share decided within the time standard, by agency', 'Sorted · dashed line = 90% target · highlighted agency in blue', C().simpleTable(['Agency', '% within', 'Median days', 'Standard'], ag.map(function (a) { return [a.short, a.within + '%', a.median, a.standard]; })), { h: 430 }) +
        '<div class="card card-pad"><h4>How to read this</h4><p class="text-sm text-2">Each agency\'s share of applications decided within its published time standard. Agencies already connected by system link (fully digital) decide faster; paper-based agencies are being brought into the OSSC workspace.</p>' +
        '<div class="col gap-2 text-sm">' + Object.keys(O.data.TIERS).map(function (k) { var list = s.agency.filter(function (a) { return a.tier === k; }); return '<div class="row row-between"><span>' + O.data.TIERS[k].label + ' (' + list.length + ')</span><b>' + (sum(list.map(function (a) { return a.within; })) / list.length).toFixed(1) + '% avg</b></div>'; }).join('') + '</div></div></div>' +
        '<div class="card mt-4"><div class="card-head"><h4>Agency table</h4><span class="text-xs text-muted">Click a column to sort</span></div>' + ui.table([
          { key: 'n', label: 'Agency', render: function (a) { return '<b' + (a.id === f.agency ? ' style="color:var(--shade-2)"' : '') + '>' + esc(a.name) + '</b> <span class="tag">' + a.short + '</span>'; } },
          { key: 'r', label: 'Received', num: true, render: function (a) { return O.fmt.num(a.received); } },
          { key: 'm', label: 'Median days', num: true, render: function (a) { return a.median; } },
          { key: 'b', label: 'Median vs standard', sort: false, render: function (a) { var w = Math.min(100, a.median / (a.standard * 1.6) * 100), mk = Math.min(100, 100 / 1.6); return '<div class="bullet" title="' + a.median + ' of ' + a.standard + ' days"><i style="width:' + w + '%;background:' + (a.median > a.standard ? C().STATUS.critical : C().PALETTE[0]) + '"></i><b style="left:' + mk + '%"></b></div>'; } },
          { key: 'w', label: '% within standard', num: true, render: function (a) { return a.within + '%'; } },
          { key: 'p', label: 'Pending beyond standard', num: true, render: function (a) { return a.pendingBeyond ? ui.chip(String(a.pendingBeyond), a.pendingBeyond > 10 ? 'bad' : 'warn') : '0'; } }], ag) + '</div>';
    }
    if (tab === 'services') {
      body = C().card('pd-dumbbell', 'Median time against the time standard, by service', 'Working days · line from median (dot) to standard (ring); red dot = slower than standard', C().simpleTable(['Service', 'Agency', 'Median', 'Standard', '% within'], s.service.map(function (x) { return [x.name, x.agency, x.median, x.standard, x.within + '%']; })), { h: 620 });
    }
    if (tab === 'open') {
      var sets = [['Applications by month', 'monthly', 'Month, received, decided, % within standard, median days'], ['Agency performance', 'agency', 'Agency, received, decided, median days, standard, % within, pending beyond standard'], ['Service performance', 'service', 'Service, agency, volume, median days, standard, % within'], ['Investment by province', 'province', 'Province, NPR billion'], ['Investment by sector', 'sector', 'Sector, NPR billion']];
      body = '<div class="dash-grid-wide"><div class="card"><div class="card-head"><h4>' + icon('database') + ' Datasets</h4><span class="text-xs text-muted">CSV, UTF-8 · licence: CC BY 4.0 (assumed — <a href="#/disclaimer">see note</a>)</span></div>' +
        sets.map(function (d) { return '<div class="notif"><span class="ni">' + icon('file-spreadsheet') + '</span><span class="grow"><b>' + d[0] + '</b><br><span class="text-xs text-muted">Columns: ' + d[2] + '</span></span><button class="btn btn-secondary btn-sm" data-csv="' + d[1] + '">' + icon('download', 'ic-sm') + 'CSV</button></div>'; }).join('') + '</div>' +
        '<div class="card card-pad"><h4>' + icon('book-open') + ' Methodology</h4><ul class="text-sm text-2" style="padding-left:18px"><li>Counts include applications submitted through the OSSC single window.</li><li>Time is counted in working days from a complete application to the decision; time waiting for the investor (queries, payment) is excluded.</li><li>"Within standard" compares each decision with the time standard published in the citizen charter.</li><li>Only aggregated figures are published — no personal or commercial details.</li><li>Figures match the internal MIS and are refreshed daily at 06:00.</li></ul>' + ui.todoTag('dashboard-figures') + '</div></div>';
    }
    return O.shell.pageHead(O.t('nav.dashboard', 'Performance dashboard'), 'How the single window is performing — published so that investors and the public can see it. Aggregated, illustrative figures.', [{ label: 'Home', href: '#/home' }, { label: 'Performance dashboard' }]) +
      '<div class="container">' + filters(f, tab) + tabs + body + '</div>';
  }

  function mount(ctx, root, forced) {
    var tab = forced || ctx.query.tab || 'overview', f = filt(ctx), s = S(), P = C().PALETTE, INK = C().INK2;
    O.$$('[data-df]', root).forEach(function (el) { el.addEventListener('change', function () {
      var q = { period: f.period, sector: f.sector, agency: f.agency, tab: tab }; q[el.getAttribute('data-df')] = el.value;
      O.go('/M16-01?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&'));
    }); });
    ui.mountSparks(root);
    var months = sliceN(s.MONTHS, f);
    if (tab === 'overview') {
      C().make('#pd-trend', { tooltip: { trigger: 'axis' }, legend: { top: 0, left: 0 }, grid: { left: 40, right: 70, top: 34, bottom: 28 },
        xAxis: { type: 'category', data: months }, yAxis: { type: 'value', name: 'applications', nameTextStyle: { color: C().MUTED } },
        series: [{ name: 'Received', type: 'bar', data: sliceN(s.received, f), itemStyle: { color: P[0] }, barGap: '10%' },
          { name: 'Decided', type: 'line', data: sliceN(s.decided, f), itemStyle: { color: P[1] }, lineStyle: { color: P[1] }, endLabel: { show: true, formatter: 'Decided', color: INK } }] });
      C().make('#pd-within', { tooltip: { trigger: 'axis', valueFormatter: function (v) { return v + '%'; } }, grid: { left: 40, right: 20, top: 16, bottom: 28 },
        xAxis: { type: 'category', data: months, boundaryGap: false }, yAxis: { type: 'value', min: 60, max: 100, axisLabel: { formatter: '{value}%' } },
        series: [{ type: 'line', data: sliceN(s.within, f), itemStyle: { color: P[0] }, areaStyle: { color: P[0] + '22' },
          markLine: { silent: true, symbol: 'none', lineStyle: { color: INK, type: 'dashed' }, label: { formatter: 'Target 90%', color: INK, position: 'insideEndTop' }, data: [{ yAxis: 90 }] } }] });
      C().make('#pd-map', { tooltip: { trigger: 'item', formatter: function (p) { return '<b>' + p.name + '</b><br>NPR ' + (p.value || 0) + ' bn'; } },
        visualMap: { min: 0, max: 140, left: 8, bottom: 8, itemHeight: 90, text: ['More', 'Less'], calculable: false, inRange: { color: C().SEQ }, textStyle: { color: INK } },
        series: [{ type: 'map', map: 'nepal', label: { show: true, fontSize: 10, color: C().INK, textBorderColor: '#fff', textBorderWidth: 2 }, itemStyle: { borderColor: '#fff', borderWidth: 2 }, emphasis: { label: { color: C().INK }, itemStyle: { areaColor: P[1] } }, data: s.province }] });
      var secs = f.sector ? s.sector.filter(function (x) { return x.name === f.sector; }) : s.sector;
      C().make('#pd-sector', { tooltip: { formatter: function (p) { return '<b>' + p.name + '</b><br>NPR ' + p.value + ' bn (' + Math.round(p.value / s.investment * 100) + '%)'; } },
        series: [{ type: 'treemap', roam: false, nodeClick: false, breadcrumb: { show: false }, width: '100%', height: '100%', top: 0, left: 0,
          itemStyle: { borderColor: '#fff', borderWidth: 2, gapWidth: 2 }, label: { formatter: function (p) { return p.name + '\nNPR ' + p.value + ' bn'; }, fontSize: 12, color: '#fff', fontWeight: 600 },
          data: secs.map(function (x, i) { return { name: x.name, value: x.value, itemStyle: { color: C().SEQ[5 - Math.min(4, Math.floor(i / 2))] } }; }) }] });
    }
    if (tab === 'agencies') {
      var ag = s.agency.slice().sort(function (a, b) { return a.within - b.within; });
      C().make('#pd-agdot', { tooltip: { trigger: 'item', formatter: function (p) { var a = ag[p.dataIndex]; return '<b>' + a.name + '</b><br>' + a.within + '% within standard<br>Median ' + a.median + ' of ' + a.standard + ' days'; } },
        grid: { left: 70, right: 50, top: 10, bottom: 30 }, xAxis: { type: 'value', min: 50, max: 100, axisLabel: { formatter: '{value}%' } }, yAxis: { type: 'category', data: ag.map(function (a) { return a.short; }) },
        series: [{ type: 'bar', barWidth: 2, data: ag.map(function (a) { return a.within; }), itemStyle: { color: '#c9d0da', borderRadius: 0 }, tooltip: { show: false }, silent: true },
          { type: 'scatter', symbolSize: 12, data: ag.map(function (a) { return { value: a.within, itemStyle: { color: a.id === f.agency ? P[1] : P[0], borderColor: '#fff', borderWidth: 2 } }; }), label: { show: true, position: 'right', formatter: function (p) { return p.value + '%'; }, color: INK, fontSize: 11 },
            markLine: { silent: true, symbol: 'none', lineStyle: { color: INK, type: 'dashed' }, label: { formatter: 'Target 90%', color: INK }, data: [{ xAxis: 90 }] } }] });
    }
    if (tab === 'services') {
      var sv = s.service.slice().sort(function (a, b) { return (a.median / a.standard) - (b.median / b.standard); });
      var names = sv.map(function (x) { return x.name + ' (' + x.agency + ')'; });
      C().make('#pd-dumbbell', { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: function (ps) { var x = sv[ps[0].dataIndex]; return '<b>' + x.name + '</b><br>Median ' + x.median + ' days · standard ' + x.standard + '<br>' + x.within + '% within standard'; } },
        legend: { top: 0, data: ['Median', 'Time standard'] }, grid: { left: 300, right: 40, top: 30, bottom: 30 }, xAxis: { type: 'log', name: 'working days (log scale)', nameLocation: 'middle', nameGap: 24, min: 1 }, yAxis: { type: 'category', data: names, axisLabel: { width: 280, overflow: 'truncate' } },
        series: [{ type: 'custom', renderItem: function (params, api) { var a = api.coord([api.value(1), api.value(0)]), b = api.coord([api.value(2), api.value(0)]); return { type: 'line', shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, style: { stroke: '#c9d0da', lineWidth: 2 } }; }, encode: { x: [1, 2], y: 0 }, data: sv.map(function (x, i) { return [i, x.median, x.standard]; }), silent: true, tooltip: { show: false } },
          { name: 'Time standard', type: 'scatter', symbolSize: 11, data: sv.map(function (x) { return x.standard; }), itemStyle: { color: '#fff', borderColor: INK, borderWidth: 2 } },
          { name: 'Median', type: 'scatter', symbolSize: 11, data: sv.map(function (x) { return { value: x.median, itemStyle: { color: x.median > x.standard ? C().STATUS.critical : P[0], borderColor: '#fff', borderWidth: 2 } }; }) }] });
    }
    O.on(root, 'click', '[data-csv]', function (e, el) {
      var k = el.getAttribute('data-csv'), rows;
      if (k === 'monthly') rows = [['month', 'received', 'decided', 'pct_within', 'median_days']].concat(s.MONTHS.map(function (m, i) { return [m, s.received[i], s.decided[i], s.within[i], s.median[i]]; }));
      if (k === 'agency') rows = [['agency', 'received', 'decided', 'median_days', 'standard_days', 'pct_within', 'pending_beyond']].concat(s.agency.map(function (a) { return [a.name, a.received, a.decided, a.median, a.standard, a.within, a.pendingBeyond]; }));
      if (k === 'service') rows = [['service', 'agency', 'volume', 'median_days', 'standard_days', 'pct_within']].concat(s.service.map(function (x) { return [x.name, x.agency, x.volume, x.median, x.standard, x.within]; }));
      if (k === 'province' || k === 'sector') rows = [[k, 'npr_billion']].concat(s[k].map(function (x) { return [x.name, x.value]; }));
      var csv = rows.map(function (r) { return r.map(function (c) { return /[",]/.test(String(c)) ? '"' + String(c).replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'ossc-' + k + '.csv'; document.body.appendChild(a); a.click(); a.remove();
      ui.toast('CSV downloaded', 'ossc-' + k + '.csv', 'ok');
    });
  }

  TABS.concat([['overview', 'Investment map', 'M16-04'], ['overview', 'Investment map', 'M16-05']]).forEach(function (t) {
    O.screen({ id: t[2], route: '/' + t[2], area: 'public', title: 'Performance dashboard',
      render: function (ctx) { return render(ctx, ctx.query.tab ? null : t[0]); }, mount: function (ctx, root) { mount(ctx, root, ctx.query.tab ? null : t[0]); } });
  });
})(window.OSSC);
