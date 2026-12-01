/* =====================================================================
   Component sheet (brief §10 deliverable): every shared component in
   one page — colours, buttons, status chips, time clocks, KPI tiles,
   document cards, forms, stepper, tables, states, overlays, simulated
   integrations and sample analytical charts.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, ui = O.ui;

  function sec(title, body) { return '<section class="gallery-sec"><h3>' + title + '</h3>' + body + '</section>'; }

  O.screen({
    id: 'GALLERY', route: '/gallery', area: 'public', title: 'Component sheet',
    render: function () {
      var today = O.store.today();
      var clocks = [
        { start: wdBack(today, 3), standard: 10, pauses: [] },
        { start: wdBack(today, 8), standard: 10, pauses: [] },
        { start: wdBack(today, 13), standard: 10, pauses: [] },
        { start: wdBack(today, 6), standard: 15, pauses: [{ from: wdBack(today, 2), to: null, reason: 'Query raised: lease deed' }] },
        { start: wdBack(today, 9), standard: 10, pauses: [], stoppedAt: wdBack(today, 1) },
        { start: null, standard: 10, pauses: [] }
      ];
      var sw = [['--blue-800', 'Deep blue'], ['--blue-700', 'Primary'], ['--blue-650', 'Headings'], ['--blue-600', 'Masthead'], ['--blue-100', 'Tint'], ['--accent', 'Accent'], ['--bg', 'Page'], ['--ok', 'Green'], ['--warn', 'Amber'], ['--bad', 'Red']];
      var sampleApps = O.store.get().applications.slice(0, 5);

      return O.shell.pageHead('Component sheet', 'Shared components used on every screen of the single window. Colours follow doind.gov.np; status colours always come with text and an icon.',
          [{ label: 'Home', href: '#/home' }, { label: 'Component sheet' }]) +
        '<div class="container">' +
        sec('Colours and type', '<div class="grid" style="grid-template-columns:repeat(10,minmax(0,1fr))">' + sw.map(function (s) {
          return '<div class="swatch"><i style="background:var(' + s[0] + ')"></i><b>' + s[1] + '</b><span class="text-muted">' + s[0] + '</span></div>';
        }).join('') + '</div><p class="mt-4"><span style="font-size:2rem;font-weight:700;color:var(--blue-800)">Mukta 700 — उद्योग तथा लगानी सहजीकरणका लागि राष्ट्रिय एकल विन्डो</span><br>Body text in Mukta 400. नेपाली पाठ पनि यही फन्टमा देखिन्छ।</p>') +

        sec('Buttons', '<div class="row row-wrap"><button class="btn btn-primary">' + icon('send') + 'Primary</button><button class="btn btn-secondary">Secondary</button><button class="btn btn-accent">Accent</button><button class="btn btn-ghost">Ghost</button><button class="btn btn-danger">Reject</button><button class="btn btn-success">' + icon('badge-check') + 'Approve</button><button class="btn btn-primary btn-sm">Small</button><button class="btn btn-primary btn-lg">Large</button><button class="btn btn-primary" disabled>Disabled</button></div>') +

        sec('Status chips — one list for all agencies (brief §9.1)', '<div class="row row-wrap">' + Object.keys(O.workflow.STATUSES).map(ui.statusChip).join('') + '</div>') +

        sec('Time clocks (brief §9.2): green &lt; 75%, amber ≥ 75%, red breached, paused, decided, not started', '<div class="row row-wrap gap-5">' + clocks.map(function (c) { return ui.timeClock(c); }).join('') + '</div>') +

        sec('KPI tiles', '<div class="grid grid-4">' +
          ui.kpi({ icon: 'inbox', label: 'Applications received', value: '1,284', delta: '+12% vs last quarter', spark: [40, 52, 48, 61, 70, 66, 74, 81, 79, 92, 98, 104] }) +
          ui.kpi({ icon: 'timer', label: 'Within time standard', value: '91%', delta: '+3 pts', spark: [82, 84, 83, 86, 88, 87, 89, 90, 91], color: '#1e8e3e' }) +
          ui.kpi({ icon: 'hourglass', label: 'Median days to decision', value: '9.5', delta: '-1.2 days', spark: [14, 13, 13, 12, 11, 11, 10, 10, 9.5], color: '#ffa726' }) +
          ui.kpi({ icon: 'landmark', label: 'Investment committed', value: 'NPR 412 bn', sub: 'Approved projects this fiscal year' }) + '</div>') +

        sec('Document cards (Entity Locker)', '<div class="grid grid-2">' + O.store.get().documents.slice(0, 4).map(function (d) { return ui.docCard(d); }).join('') + '</div>') +

        sec('Form fields, prefilled tags and help', '<div class="grid grid-3"><div>' +
          '<div class="field"><label>Company name (English) <span class="req">*</span> ' + ui.sourceTag('company register') + '</label><input class="input locked" readonly value="Nilgiri Cement Industries Pvt. Ltd."><span class="help">' + icon('lock', 'ic-sm') + ' Locked — <a href="#">how to change</a></span></div>' +
          '<div class="field"><label>Company name (Nepali)</label><input class="input" value="नीलगिरि सिमेन्ट इन्डस्ट्रिज प्रा. लि."></div></div><div>' +
          '<div class="field"><label>Installed capacity <span class="req">*</span></label><div class="input-group"><input class="input" value="3000"><span class="addon">tonnes / day</span></div><span class="help">As in the project report</span></div>' +
          '<div class="field"><label>Total investment <span class="req">*</span></label><input class="input invalid" value="9,80,00,00"><span class="err">' + icon('circle-alert', 'ic-sm') + ' Enter a valid amount in NPR</span></div></div><div>' +
          '<div class="field"><label>Province</label><select class="select"><option>Lumbini</option><option>Gandaki</option></select></div>' +
          '<label class="check"><input type="checkbox" checked><span>I confirm the information is correct</span></label></div></div>' +
          '<div class="option-grid mt-4"><button class="option selected">' + icon('globe') + '<span><span class="o-title">Foreign investor</span><span class="o-sub">100% foreign-owned</span></span></button><button class="option">' + icon('handshake') + '<span><span class="o-title">Joint venture</span><span class="o-sub">Foreign + Nepali partners</span></span></button><button class="option">' + icon('flag') + '<span><span class="o-title">Domestic</span><span class="o-sub">Nepali-owned</span></span></button></div>') +

        sec('Steppers and tabs', '<div class="grid" style="grid-template-columns:260px 1fr"><div>' + ui.stepper([{ label: 'Applicant', state: 'done' }, { label: 'Business', state: 'done' }, { label: 'Project', state: 'current' }, { label: 'Location and land' }, { label: 'Documents', state: 'error' }, { label: 'Declaration' }]) + '</div><div>' +
          ui.hstepper([{ label: 'Submitted', state: 'done' }, { label: 'Scrutiny', state: 'done' }, { label: 'Query', state: 'current' }, { label: 'Decision' }]) + '<div class="mt-5">' + ui.tabs([{ key: 'a', label: 'Form data' }, { key: 'b', label: 'Documents', count: 7 }, { key: 'c', label: 'History' }], 'b') + '</div></div></div>') +

        sec('Work queue table (sortable)', '<div class="card">' + ui.table([
          { key: 'id', label: 'Application', render: function (a) { return '<b>' + a.id + '</b>'; } },
          { key: 'svc', label: 'Service', render: function (a) { return O.esc((O.service(a.serviceId) || {}).name); } },
          { key: 'biz', label: 'Business', render: function (a) { return O.esc((O.business(a.businessId) || {}).name); } },
          { key: 'status', label: 'Status', render: function (a) { return ui.statusChip(a.status); } },
          { key: 'clock', label: 'Time clock', render: function (a) { return ui.timeClock(a.clock, { compact: true }); }, sort: false }
        ], sampleApps) + '</div>') +

        sec('Alerts and states', '<div class="grid grid-2"><div class="col">' + ui.alert('info', 'Clock paused', 'Waiting for your reply to the query raised on ' + O.fmt.date(today) + '.') + ui.alert('ok', 'Approved', 'Certificate added to your Entity Locker.') + ui.alert('warn', 'Draft expires in 3 days', 'Submit or save again to keep it.') + ui.alert('bad', 'Payment failed', 'No money was taken. Try again or use another method.') + '</div>' +
          '<div class="card">' + ui.empty({ icon: 'route', title: 'No applications yet', text: 'Start with Know Your Approvals to see what you need.', action: '<a class="btn btn-primary" href="#/M2-01">Start Know Your Approvals</a>' }) + '</div></div>' +
          '<div class="grid grid-2 mt-4"><div class="card card-pad">' + ui.loading(4) + '</div><div class="card">' + ui.empty({ error: true, icon: 'wifi-off', title: 'You are offline', text: 'Your answers are saved on this device and will be sent when you reconnect.' }) + '</div></div>') +

        sec('Timeline and progress', '<div class="grid grid-2"><div class="card card-pad"><ul class="timeline"><li class="done"><span class="tl-dot"></span><div class="tl-title">Submitted</div><div class="tl-meta">20 Nov 2026 · NSWIIF intake</div></li><li class="done"><span class="tl-dot"></span><div class="tl-title">Under scrutiny</div><div class="tl-meta">21 Nov 2026 · Desk officer, DoI</div></li><li class="current"><span class="tl-dot"></span><div class="tl-title">Query raised</div><div class="tl-meta">27 Nov 2026 · reply due 6 Dec 2026</div></li><li><span class="tl-dot"></span><div class="tl-title">Decision</div><div class="tl-meta">Expected by 10 Dec 2026</div></li></ul></div>' +
          '<div class="card card-pad row gap-5"><span class="ring" style="--p:58" data-label="7/12"></span><div class="grow"><b>KYA plan progress</b><p class="text-sm text-2">7 of 12 approvals done</p><div class="progress"><span style="width:58%"></span></div></div></div></div>') +

        sec('Overlays and simulated integrations (each ≤ 3 seconds)', '<div class="row row-wrap">' +
          '<button class="btn btn-secondary" data-demo-sim="nagarik">' + icon('fingerprint') + 'Verify with Nagarik App</button>' +
          '<button class="btn btn-secondary" data-demo-sim="camis">' + icon('building-2') + 'Fetch company from CAMIS</button>' +
          '<button class="btn btn-secondary" data-demo-sim="connectips">' + icon('credit-card') + 'Pay with connectIPS</button>' +
          '<button class="btn btn-secondary" data-demo-sim="esign">' + icon('signature') + 'E-sign</button>' +
          '<button class="btn btn-ghost" data-demo-modal>' + icon('panel-top-open') + 'Open a modal</button>' +
          '<button class="btn btn-ghost" data-demo-toast>' + icon('bell-ring') + 'Show a toast</button></div>') +

        sec('Analytical charts (ECharts, offline)', '<div class="grid grid-2">' +
          '<div class="card"><div class="card-head"><h4>Share decided within time standard</h4></div><div class="chart" id="g-gauge"></div></div>' +
          '<div class="card"><div class="card-head"><h4>Committed investment by province</h4></div><div class="chart" id="g-map"></div></div>' +
          '<div class="card"><div class="card-head"><h4>Where applications flow</h4></div><div class="chart" id="g-sankey"></div></div>' +
          '<div class="card"><div class="card-head"><h4>Bottlenecks: days pending by agency and stage</h4></div><div class="chart" id="g-heat"></div></div></div>') +
        '</div>';
    },
    mount: function (ctx, root) {
      ui.mountSparks(root);
      O.on(root, 'click', '[data-demo-sim]', function (e, el) {
        var k = el.getAttribute('data-demo-sim');
        var cfg = {
          nagarik: { system: 'nagarik', qr: true, steps: ['Connecting to Nagarik App…', 'Waiting for your consent in the app…', 'Fetching National ID details…'], result: 'Identity verified via Nagarik App' },
          camis: { system: 'camis', steps: ['Connecting to CAMIS…', 'Fetching company record 201876/080/081…'], result: 'Company details fetched' },
          connectips: { system: 'connectips', steps: ['Generating payment voucher…', 'Redirecting to connectIPS…', 'Validating transaction with NCHL…'], result: 'Payment successful — Ref. CIPS-88412' },
          esign: { system: 'esign', steps: ['Reading signing certificate…', 'Applying digital signature…'], result: 'Document signed' }
        }[k];
        O.simulate(cfg).then(function () { ui.toast('Done', cfg.result, 'ok'); });
      });
      O.on(root, 'click', '[data-demo-modal]', function () {
        ui.modal({ title: 'Raise a query', body: '<div class="field"><label>Query to the investor</label><textarea class="textarea">Please upload a valid land lease deed (the one provided expired on 14 Nov 2026).</textarea></div><div class="field"><label>Reply due</label><input class="input" value="7 working days"></div>', foot: '<button class="btn btn-secondary" data-close>Cancel</button><button class="btn btn-primary" data-close>Send query</button>' });
      });
      O.on(root, 'click', '[data-demo-toast]', function () { ui.toast('Application submitted', 'NSWIIF-2026-004990 sent to the Department of Industry', 'ok'); });

      O.charts.make('#g-gauge', { series: [{ type: 'gauge', startAngle: 200, endAngle: -20, min: 0, max: 100, progress: { show: true, width: 18, itemStyle: { color: '#1e8e3e' } }, axisLine: { lineStyle: { width: 18, color: [[0.75, '#fdecea'], [0.9, '#fff3e0'], [1, '#e6f4ea']] } }, axisTick: { show: false }, splitLine: { length: 10, lineStyle: { color: '#fff', width: 2 } }, axisLabel: { distance: 22, color: '#8a919e' }, pointer: { show: false }, anchor: { show: false }, title: { offsetCenter: [0, '30%'], color: '#646464', fontSize: 13 }, detail: { valueAnimation: true, offsetCenter: [0, '-5%'], fontSize: 34, fontWeight: 700, color: '#004289', formatter: '{value}%' }, data: [{ value: 91, name: 'Target ≥ 90%' }] }] });

      O.charts.make('#g-map', { tooltip: { trigger: 'item', formatter: function (p) { return p.name + '<br>NPR ' + (p.value || 0) + ' bn'; } },
        visualMap: { min: 0, max: 140, left: 10, bottom: 10, text: ['High', 'Low'], calculable: true, inRange: { color: ['#e6eefa', '#7fb2f0', '#264f8b', '#0b2d5c'] }, textStyle: { color: '#646464' } },
        series: [{ type: 'map', map: 'nepal', roam: false, label: { show: true, fontSize: 10, color: '#1d2433' }, itemStyle: { borderColor: '#fff', borderWidth: 1 }, emphasis: { itemStyle: { areaColor: '#ffa726' } },
          data: [{ name: 'Koshi', value: 38 }, { name: 'Madhesh', value: 21 }, { name: 'Bagmati', value: 132 }, { name: 'Gandaki', value: 96 }, { name: 'Lumbini', value: 74 }, { name: 'Karnali', value: 18 }, { name: 'Sudurpashchim', value: 33 }] }] });

      O.charts.make('#g-sankey', { tooltip: { trigger: 'item' }, series: [{ type: 'sankey', left: 10, right: 90, nodeGap: 10, lineStyle: { color: 'gradient', opacity: .35 }, label: { color: '#1d2433', fontSize: 11 },
        data: ['NSWIIF intake', 'OCR', 'DoI', 'IRD', 'NRB', 'DoLOS', 'Approved', 'Query raised', 'Rejected', 'Pending'].map(function (n) { return { name: n }; }),
        links: [{ source: 'NSWIIF intake', target: 'OCR', value: 320 }, { source: 'NSWIIF intake', target: 'DoI', value: 280 }, { source: 'NSWIIF intake', target: 'IRD', value: 300 }, { source: 'NSWIIF intake', target: 'NRB', value: 140 }, { source: 'NSWIIF intake', target: 'DoLOS', value: 210 },
          { source: 'OCR', target: 'Approved', value: 290 }, { source: 'OCR', target: 'Query raised', value: 30 }, { source: 'DoI', target: 'Approved', value: 190 }, { source: 'DoI', target: 'Query raised', value: 60 }, { source: 'DoI', target: 'Pending', value: 30 },
          { source: 'IRD', target: 'Approved', value: 285 }, { source: 'IRD', target: 'Pending', value: 15 }, { source: 'NRB', target: 'Approved', value: 92 }, { source: 'NRB', target: 'Pending', value: 38 }, { source: 'NRB', target: 'Rejected', value: 10 },
          { source: 'DoLOS', target: 'Approved', value: 160 }, { source: 'DoLOS', target: 'Query raised', value: 40 }, { source: 'DoLOS', target: 'Rejected', value: 10 }] }] });

      var ag = ['OCR', 'DoI', 'IRD', 'NRB', 'DoLOS', 'DoImm', 'MoFE', 'DoED'], stg = ['Intake', 'Scrutiny', 'Query', 'Referral', 'Decision'];
      var heat = []; ag.forEach(function (a, i) { stg.forEach(function (s, j) { heat.push([j, i, Math.round(([1, 3, 1, 4, 2, 1, 9, 8][i]) * ([0.4, 1.3, 1.8, 2.2, 0.8][j]) * 1.6)]); }); });
      O.charts.make('#g-heat', { tooltip: { formatter: function (p) { return ag[p.value[1]] + ' · ' + stg[p.value[0]] + '<br>' + p.value[2] + ' days pending (median)'; } }, grid: { left: 60, right: 20, top: 10, bottom: 60 },
        xAxis: { type: 'category', data: stg }, yAxis: { type: 'category', data: ag },
        visualMap: { min: 0, max: 30, orient: 'horizontal', left: 'center', bottom: 0, itemHeight: 140, inRange: { color: O.charts.SEQ } },
        series: [{ type: 'heatmap', data: heat, label: { show: true, fontSize: 10 }, itemStyle: { borderColor: '#fff', borderWidth: 2 } }] });
    }
  });

  function wdBack(from, n) { var d = O.parseDate(from), k = 0; while (k < n) { d.setDate(d.getDate() - 1); if (O.clock.isWorkingDay(d)) k++; } return O.isoDate(d); }
})(window.OSSC);
