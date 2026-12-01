/* =====================================================================
   Round 4 — other "Later" screens
   M6-06  Public verification page (QR on certificates and receipts)
   M8-06  Payment reconciliation (NSWIIF finance desk)
   M2-06  Compare two KYA scenarios
   M17-06 Report builder (oversight)
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, C = function () { return O.charts; }, E = function () { return O.engine; };
  function L(s) { s.later = s.later || {}; s.later.reports = s.later.reports || []; s.later.recon = s.later.recon || { ran: null, resolved: {} }; return s.later; }
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  function csv(rows) { return rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n'); }

  /* ---------------- M6-06 Public verification ---------------- */
  function lookup(s, no) {
    no = (no || '').trim().toUpperCase(); if (!no) return null;
    var d = s.documents.find(function (x) { return x.kind === 'issued' && x.number && x.number.toUpperCase() === no; });
    if (d) return { type: 'doc', d: d, b: s.businesses.find(function (x) { return x.id === d.businessId; }) };
    var p = s.payments.find(function (x) { return x.id.toUpperCase() === no.replace(/^RECEIPT:/, ''); });
    if (p) return { type: 'pay', p: p, b: s.businesses.find(function (x) { return x.id === p.businessId; }) };
    return { type: 'none', no: no };
  }
  function mask(name) { return name.replace(/(\S)(\S+)/g, function (m, a, b) { return b.length > 3 ? a + b.slice(0, 2) + '•••' : m; }); }
  function verifyCard(s, r) {
    if (!r) return '';
    if (r.type === 'none') return '<div class="card card-pad verify-res bad">' + icon('octagon-alert', 'ic-lg') + '<div><h4>No record found</h4><p class="mb-0">There is no certificate or receipt numbered <b>' + esc(r.no) + '</b> issued through the NSWIIF. The document may be forged — please report it to <b>nswiif@demo.ibn.gov.np</b>.</p></div></div>';
    var today = s.meta.today;
    if (r.type === 'pay') return '<div class="card card-pad verify-res ok">' + icon('badge-check', 'ic-lg') + '<div><h4>Genuine e-receipt</h4><dl class="kv"><dt>Receipt</dt><dd>' + esc(r.p.id) + '</dd><dt>Paid by</dt><dd>' + esc(r.b ? r.b.name : '—') + '</dd><dt>Amount</dt><dd>' + O.fmt.npr(r.p.amount) + '</dd><dt>Date</dt><dd>' + O.fmt.date(r.p.at) + '</dd><dt>Gateway</dt><dd>' + esc(r.p.method) + ' · ' + esc(r.p.ref) + '</dd></dl></div></div>';
    var d = r.d, state = d.status === 'superseded' ? 'warn' : d.expiry && d.expiry < today ? 'bad' : 'ok';
    var title = state === 'ok' ? 'Valid document' : state === 'warn' ? 'Replaced by a newer document' : 'Expired document';
    return '<div class="card card-pad verify-res ' + state + '">' + icon(state === 'ok' ? 'badge-check' : state === 'warn' ? 'refresh-cw' : 'calendar-x', 'ic-lg') + '<div><h4>' + title + '</h4><dl class="kv"><dt>Document</dt><dd>' + esc(d.title) + '</dd><dt>Number</dt><dd>' + esc(d.number) + '</dd><dt>Holder</dt><dd>' + esc(r.b ? r.b.name : '—') + '</dd><dt>Issued by</dt><dd>' + esc(d.issuer) + '</dd><dt>Issued</dt><dd>' + O.fmt.date(d.issued) + '</dd><dt>Valid until</dt><dd>' + (d.expiry ? O.fmt.date(d.expiry) : 'No expiry') + '</dd><dt>Digital signature</dt><dd>' + ui.chip('Intact', 'ok', 'signature') + '</dd></dl>' +
      (state === 'warn' ? '<p class="text-sm mb-0">' + icon('info', 'ic-sm') + ' This licence was renewed. Ask the holder for the current certificate.</p>' : '') + '<p class="text-xs text-muted mt-2 mb-0">Only the details printed on the document are shown. Signed by ' + esc(mask(d.issuer)) + ' signing key.</p></div></div>';
  }
  O.screen({
    id: 'M6-06', route: '/verify', aliases: ['/M6-06'], area: 'public', title: 'Verify a document', keep: true,
    render: function (ctx) {
      var s = ctx.state, no = ctx.query.no || '';
      var sample = s.documents.find(function (d) { return d.kind === 'issued' && d.status === 'issued' && d.expiry; }) || s.documents[0];
      return O.shell.pageHead(O.t('vf.title', 'Verify a certificate or receipt'), esc(O.t('vf.lead', 'Banks, agencies and partners can check that a document issued through the NSWIIF is genuine and still valid. Scan the QR code on the document or type its number.')), [{ label: 'Home', href: '#/home' }, { label: 'Verify a document' }]) +
        '<div class="container"><div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);align-items:start"><div class="card card-pad"><div class="field"><label>Document or receipt number</label><div class="row gap-2"><input class="input grow" data-no value="' + esc(no) + '" placeholder="e.g. DOI-IR-2074-1182"><button class="btn btn-primary" data-check>' + icon('search') + 'Verify</button></div></div>' +
          '<button class="btn btn-secondary btn-block" data-scan>' + icon('scan-qr-code') + 'Scan the QR code with my camera</button>' +
          '<p class="text-xs text-muted mt-4 mb-2">Demo — try:</p><div class="row gap-2 wrap"><button class="btn btn-ghost btn-sm" data-try="' + esc(sample.number) + '">A valid licence</button><button class="btn btn-ghost btn-sm" data-try="' + esc((s.payments[0] || {}).id || '') + '">An e-receipt</button><button class="btn btn-ghost btn-sm" data-try="DOI-IR-2071-9999">A fake number</button></div></div>' +
        '<div data-res>' + (no ? verifyCard(s, lookup(s, no)) : ui.empty({ icon: 'shield-check', title: 'Result appears here', text: 'No login needed. Personal details are never shown.' })) + '</div></div></div>';
    },
    mount: function (ctx, root) {
      function check(no) { O.$('[data-no]', root).value = no; O.$('[data-res]', root).innerHTML = verifyCard(O.store.get(), lookup(O.store.get(), no)); }
      O.on(root, 'click', '[data-check]', function () { check(O.$('[data-no]', root).value); });
      O.on(root, 'keydown', '[data-no]', function (e) { if (e.key === 'Enter') check(e.target.value); });
      O.on(root, 'click', '[data-try]', function (e, el) { check(el.getAttribute('data-try')); });
      O.on(root, 'click', '[data-scan]', function () {
        var s = O.store.get(), d = s.documents.find(function (x) { return x.kind === 'issued' && x.status === 'issued' && x.expiry; });
        O.simulate({ system: 'esign', title: 'Reading QR code', subtitle: 'Camera', steps: ['Opening camera…', 'QR code found — checking signature…'], result: 'Read' }).then(function () { check(d.number); });
      });
    }
  });

  /* ---------------- M8-06 Payment reconciliation ---------------- */
  function txns(s) {
    var y = O.clock.addWorkingDays(s.meta.today, -1), names = s.businesses.map(function (b) { return b.name; }), ids = s.businesses.map(function (b) { return b.id; });
    var base = [['DOI', 25500], ['OCR', 9500], ['IRD', 1500], ['NRB', 5500], ['DOI', 52000], ['DOLOS', 11500], ['DOIMM', 8200], ['OCR', 24500], ['DOC', 3500], ['MOFE', 15500], ['DOI', 2260], ['NEA', 40500]];
    var list = base.map(function (x, i) {
      var amt = x[1], credited = amt, issue = null;
      if (i === 3) { credited = 0; issue = 'Not credited to the agency revenue account'; }
      if (i === 7) { credited = amt - 500; issue = 'Agency credit is NPR 500 less than collected'; }
      if (i === 10) { issue = 'Duplicate payment by the investor (same voucher paid twice)'; }
      return { id: 'PAY-7712' + String(1000 + i * 37), at: y + 'T' + String(9 + Math.floor(i / 2)).padStart(2, '0') + ':' + String((i * 17) % 60).padStart(2, '0'), biz: names[i % names.length], bizId: ids[i % ids.length], agency: x[0], gateway: amt, settled: amt, credited: credited, issue: issue };
    });
    s.payments.slice(0, 3).forEach(function (p) { list.unshift({ id: p.id, at: p.at, biz: (s.businesses.find(function (b) { return b.id === p.businessId; }) || {}).name, bizId: p.businessId, agency: (p.lines[0] || {}).agency || 'DOI', gateway: p.amount, settled: p.amount, credited: p.amount, issue: null }); });
    return list;
  }
  O.screen({
    id: 'M8-06', route: '/M8-06', area: 'agency', roles: ['manager', 'agency'], title: 'Payment reconciliation', keep: true,
    render: function (ctx) {
      var s = ctx.state, R = L(s).recon, list = txns(s), ran = !!R.ran;
      var res = function (t) { return R.resolved[t.id]; };
      var exc = list.filter(function (t) { return t.issue && !res(t); });
      var sum = function (k) { return list.reduce(function (n, t) { return n + t[k]; }, 0); };
      var status = function (t) { if (!ran) return ui.chip('Not checked', 'idle'); if (res(t)) return ui.chip(res(t), 'info', 'check'); return t.issue ? ui.chip('Exception', 'bad', 'triangle-alert') : ui.chip('Matched', 'ok', 'circle-check'); };
      return O.shell.wsHead('Payment reconciliation', 'Match what investors paid through connectIPS with the bank settlement and each agency\'s revenue account.', '<button class="btn btn-secondary" data-csv>' + icon('download') + 'Export CSV</button><button class="btn btn-primary" data-run>' + icon('refresh-cw') + (ran ? 'Run again' : 'Run reconciliation') + '</button>', [{ label: 'Officer home', href: '#/M11-01' }, { label: 'Reconciliation' }]) +
        '<div class="kpi-row">' + ui.kpi({ label: 'Collected (gateway)', value: O.fmt.npr(sum('gateway')), sub: list.length + ' payments · ' + O.fmt.date(O.clock.addWorkingDays(s.meta.today, -1)), icon: 'wallet' }) + ui.kpi({ label: 'Settled by bank', value: O.fmt.npr(sum('settled')), icon: 'landmark' }) + ui.kpi({ label: 'Credited to agencies', value: O.fmt.npr(sum('credited')), icon: 'building-2' }) +
          ui.kpi({ label: 'Matched', value: ran ? O.fmt.pct((list.length - exc.length) / list.length * 100) : '—', icon: 'circle-check' }) + ui.kpi({ label: 'Unmatched items', value: ran ? String(exc.length) : '—', icon: 'triangle-alert' }) + '</div>' +
        (ran ? '' : '<div class="mt-4">' + ui.alert('info', 'Not run yet today', 'Press <b>Run reconciliation</b> to fetch the connectIPS settlement file and the agency revenue credits.') + '</div>') +
        '<div class="dash-grid-2 mt-4">' + C().card('rc-ag', 'Collected and credited, by agency', 'NPR · yesterday', C().simpleTable(['Agency', 'Collected', 'Credited'], agg(list).map(function (a) { return [a.agency, O.fmt.num(a.gateway), O.fmt.num(a.credited)]; })), { h: 280 }) +
        '<div class="card"><div class="card-head"><h4>' + icon('files') + ' Common reconciliation files</h4></div><div class="card-body col gap-2">' + [['connectIPS settlement file', 'From NCHL — every payment collected through the gateway', 'CSV'], ['Bank statement', 'Collection account of the NSWIIF at the settlement bank', 'CSV'], ['Agency revenue credit report', 'Credits to each agency\'s revenue account', 'CSV'], ['Reconciliation report', 'Matched and unmatched items, prepared by the NSWIIF finance desk', 'PDF / CSV']].map(function (f, i) {
            return '<div class="ticket row row-between"><span><b>' + f[0] + '</b><br><span class="text-xs text-muted">' + f[1] + ' · ' + f[2] + '</span></span>' + (ran ? '<span class="row gap-2">' + ui.chip(i === 3 ? (exc.length ? exc.length + ' unmatched' : 'All matched') : 'Received', i === 3 && exc.length ? 'warn' : 'ok') + '<button class="btn btn-ghost btn-sm" data-csv>' + icon('download', 'ic-sm') + '</button></span>' : ui.chip('Not fetched', 'idle')) + '</div>'; }).join('') +
          '<p class="text-xs text-muted mb-0">Unmatched items are followed up by the NSWIIF finance desk with the bank and the agency.</p></div></div></div>' +
        '<div class="card mt-4">' + ui.table([{ key: 'id', label: 'Receipt', render: function (t) { return '<b>' + t.id + '</b>'; } }, { key: 'at', label: 'Paid', render: function (t) { return O.fmt.dateTime(t.at); } }, { key: 'cs', label: 'Case', render: function (t) { var c = O.engine.caseOf(s, t.bizId); return c ? (ctx.persona.role === 'manager' ? '<a href="#/case/' + c.id + '">' + esc(c.id) + '</a>' : esc(c.id)) : '—'; } }, { key: 'biz', label: 'Paid by', render: function (t) { return esc(t.biz); } }, { key: 'agency', label: 'Agency', render: function (t) { return esc(O.agency(t.agency).short); } },
          { key: 'gateway', label: 'Gateway', num: true, render: function (t) { return O.fmt.num(t.gateway); } }, { key: 'settled', label: 'Bank', num: true, render: function (t) { return O.fmt.num(t.settled); } }, { key: 'credited', label: 'Agency credit', num: true, render: function (t) { return O.fmt.num(t.credited); } }, { key: 'st', label: 'Status', sort: false, render: status }], list) + '</div>';
    },
    mount: function (ctx, root) {
      var list = txns(O.store.get()), a = agg(list), P = C().PALETTE;
      C().make('#rc-ag', { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { top: 0 }, grid: { left: 60, right: 16, top: 34, bottom: 28 }, xAxis: { type: 'category', data: a.map(function (x) { return x.agency; }) }, yAxis: { type: 'value', name: 'NPR' },
        series: [{ name: 'Collected', type: 'bar', data: a.map(function (x) { return x.gateway; }), itemStyle: { color: P[0], borderRadius: [4, 4, 0, 0] }, barGap: '10%' }, { name: 'Credited', type: 'bar', data: a.map(function (x) { return x.credited; }), itemStyle: { color: P[1], borderRadius: [4, 4, 0, 0] } }] });
      O.on(root, 'click', '[data-run]', function () {
        O.simulate({ system: 'connectips', title: 'Reconciling payments', subtitle: 'connectIPS · bank · agency accounts', steps: ['Fetching connectIPS settlement file…', 'Fetching agency revenue credits…', 'Matching ' + list.length + ' payments…'], result: 'Files fetched and matched' }).then(function () {
          O.store.update(function (s) { L(s).recon.ran = s.meta.today; }, { action: 'Payment reconciliation run' }); O.router.refresh();
        });
      });
      O.on(root, 'click', '[data-fix]', function (e, el) { var id = el.getAttribute('data-fix'), act = el.getAttribute('data-act'); O.store.update(function (s) { L(s).recon.resolved[id] = act; }, { action: 'Reconciliation exception: ' + act, target: id }); ui.toast(act, id, 'ok'); O.router.refresh(); });
      O.on(root, 'click', '[data-csv]', function () { var s = O.store.get(), R = L(s).recon; download('NSWIIF-reconciliation-' + s.meta.today + '.csv', csv([['Receipt', 'Paid', 'Paid by', 'Agency', 'Gateway', 'Bank', 'Agency credit', 'Status']].concat(list.map(function (t) { return [t.id, t.at, t.biz, t.agency, t.gateway, t.settled, t.credited, R.resolved[t.id] || (t.issue ? 'Exception: ' + t.issue : 'Matched')]; })))); });
    }
  });
  function agg(list) { var m = {}; list.forEach(function (t) { var a = m[t.agency] = m[t.agency] || { agency: O.agency(t.agency).short, gateway: 0, credited: 0 }; a.gateway += t.gateway; a.credited += t.credited; }); return Object.keys(m).map(function (k) { return m[k]; }); }

  /* ---------------- M2-06 Compare scenarios ---------------- */
  var KNOBS = [
    ['investorType', 'Who invests', [['jv', 'Joint venture'], ['foreign', 'Foreign'], ['domestic', 'Nepali']]],
    ['land', 'Land', [['lease_private', 'Lease private land'], ['own', 'Buy / own'], ['lease_govt', 'Lease government land'], ['acquire', 'Government acquisition']]],
    ['env', 'Site', [['none', 'None of these'], ['forest', 'Forest land'], ['river', 'Near a river'], ['protected', 'Protected area']]],
    ['foreignStaff', 'Foreign staff', [['4', '4 people'], ['0', 'None'], ['12', '12 people']]],
    ['trade', 'Import machinery', [['import', 'Yes'], ['none', 'No']]]
  ];
  function answers(sel) { var a = O.clone(O.data.KYA_SAMPLE); a.investorType = sel.investorType; a.land = sel.land; a.env = [sel.env]; a.foreignStaff = +sel.foreignStaff; a.trade = [sel.trade]; if (sel.investorType === 'domestic') { a.fx = ['none']; a.foreignStaff = 0; } return a; }
  O.screen({
    id: 'M2-06', route: '/M2-06', aliases: ['/kya/compare'], area: 'public', title: 'Compare scenarios', keep: true,
    render: function () {
      var panel = function (k, title, def) { return '<div class="card card-pad" data-sc="' + k + '"><h4>' + icon(k === 'A' ? 'circle-dot' : 'circle-dashed') + ' ' + title + '</h4>' + KNOBS.map(function (n) { return '<div class="field"><label>' + n[1] + '</label><select class="select" data-k="' + n[0] + '">' + n[2].map(function (o) { return '<option value="' + o[0] + '"' + (def[n[0]] === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>'; }).join('') + '</div>'; };
      return O.shell.pageHead(O.t('cmp.title', 'Compare two ways of doing your project'), esc(O.t('cmp.lead', 'Change one choice — the land, the site or the staff — and see how the approvals, time and fees change. Both start from the sample 60-room resort in Pokhara (NPR 7.2 bn).')), [{ label: 'Home', href: '#/home' }, { label: 'Know Your Approvals', href: '#/M2-01' }, { label: 'Compare scenarios' }]) + '<div class="container">' +
        '<div class="grid cmp-grid" style="grid-template-columns:240px 240px minmax(0,1fr);align-items:start">' + panel('A', 'Scenario A', { investorType: 'jv', land: 'lease_private', env: 'none', foreignStaff: '4', trade: 'import' }) + panel('B', 'Scenario B', { investorType: 'jv', land: 'lease_govt', env: 'forest', foreignStaff: '4', trade: 'import' }) + '<div class="col gap-4" data-out></div></div></div>';
    },
    mount: function (ctx, root) {
      var chart;
      function read(k) { var o = {}; O.$$('[data-sc="' + k + '"] [data-k]', root).forEach(function (el) { o[el.getAttribute('data-k')] = el.value; }); return o; }
      function draw() {
        var A = E().kya(answers(read('A'))), B = E().kya(answers(read('B')));
        var ia = A.items.map(function (i) { return i.svc; }), ib = B.items.map(function (i) { return i.svc; });
        var onlyA = A.items.filter(function (i) { return ib.indexOf(i.svc) === -1; }), onlyB = B.items.filter(function (i) { return ia.indexOf(i.svc) === -1; }), both = A.items.filter(function (i) { return ib.indexOf(i.svc) > -1; });
        var d = function (x, y, unit, lowGood) { var n = y - x; return n === 0 ? '<span class="text-muted">same</span>' : '<span class="' + ((n < 0) === lowGood ? 'text-ok' : 'text-bad') + '">' + (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString('en-IN') + unit + '</span>'; };
        var li = function (l, kind) { return l.length ? l.map(function (i) { return '<div class="cmp-item ' + kind + '"><b>' + esc(i.service.name) + '</b><span class="text-xs text-muted">' + esc(i.agency.short) + ' · ' + O.fmt.days(i.days) + ' · ' + esc(i.why) + '</span></div>'; }).join('') : '<p class="text-sm text-muted mb-0">None</p>'; };
        O.$('[data-out]', root).innerHTML =
          '<div class="card"><table class="table"><thead><tr><th></th><th class="num">Scenario A</th><th class="num">Scenario B</th><th class="num">B compared with A</th></tr></thead><tbody>' +
            '<tr><td>Approvals</td><td class="num"><b>' + A.count + '</b></td><td class="num"><b>' + B.count + '</b></td><td class="num">' + d(A.count, B.count, '', true) + '</td></tr>' +
            '<tr><td>Total time (stages in sequence)</td><td class="num">' + O.fmt.days(A.totalDays) + '</td><td class="num">' + O.fmt.days(B.totalDays) + '</td><td class="num">' + d(A.totalDays, B.totalDays, ' days', true) + '</td></tr>' +
            '<tr><td>Government fees</td><td class="num">' + O.fmt.npr(A.totalFee) + '</td><td class="num">' + O.fmt.npr(B.totalFee) + '</td><td class="num">' + d(A.totalFee, B.totalFee, '', true) + '</td></tr></tbody></table></div>' +
          C().card('cmp-ch', 'Time per stage', 'Working days · longest approval in each stage', null, { h: 240 }) +
          '<div class="grid grid-3"><div class="card card-pad"><h5>Only in A</h5>' + li(onlyA, 'a') + '</div><div class="card card-pad"><h5>Only in B</h5>' + li(onlyB, 'b') + '</div><div class="card card-pad"><h5>In both (' + both.length + ')</h5>' + both.map(function (i) { return '<span class="chip chip-outline mb-1">' + esc(i.agency.short) + ' · ' + esc(i.service.name) + '</span> '; }).join('') + '</div></div>' +
          '<div class="row gap-2"><a class="btn btn-primary" href="#/M2-02">' + icon('route') + 'Start my own plan</a><span class="text-xs text-muted">Results come from the published KYA rules. Fees are illustrative.</span></div>';
        if (chart) chart.dispose();
        var keys = ['setup', 'preconstruction', 'construction', 'operation'], P = C().PALETTE;
        var val = function (r, k) { var st = r.stages.find(function (x) { return x.key === k; }); return st ? st.days : 0; };
        chart = C().make('#cmp-ch', { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { top: 0 }, grid: { left: 150, right: 30, top: 30, bottom: 24 }, yAxis: { type: 'category', inverse: true, data: keys.map(function (k) { return O.data.STAGES[k].label; }) }, xAxis: { type: 'value', name: 'days' },
          series: [{ name: 'Scenario A', type: 'bar', data: keys.map(function (k) { return val(A, k); }), itemStyle: { color: P[0], borderRadius: [0, 4, 4, 0] }, barGap: '15%' }, { name: 'Scenario B', type: 'bar', data: keys.map(function (k) { return val(B, k); }), itemStyle: { color: P[1], borderRadius: [0, 4, 4, 0] } }] });
      }
      O.on(root, 'change', '[data-k]', draw);
      draw();
    }
  });

  /* ---------------- M17-06 Report builder ---------------- */
  function DS() {
    var st = O.data.stats;
    return {
      agency: { label: 'Agency performance', dim: 'Agency', rows: st.agency.map(function (a) { return { name: a.short, tier: a.tier, received: a.received, decided: a.decided, median: a.median, standard: a.standard, within: a.within, pendingBeyond: a.pendingBeyond, csat: a.csat }; }),
        measures: [['received', 'Applications received', 'count'], ['decided', 'Decided', 'count'], ['pendingBeyond', 'Pending beyond standard', 'count'], ['median', 'Median days', 'days'], ['standard', 'Time standard (days)', 'days'], ['within', 'Decided within standard (%)', '%'], ['csat', 'Satisfaction (1–5)', 'score']], filter: 'tier' },
      service: { label: 'Service time', dim: 'Service', rows: st.service.map(function (x) { return { name: x.name, agency: x.agency, volume: x.volume, median: x.median, standard: x.standard, within: x.within }; }),
        measures: [['volume', 'Applications', 'count'], ['median', 'Median days', 'days'], ['standard', 'Time standard (days)', 'days'], ['within', 'Within standard (%)', '%']], filter: 'agency' },
      month: { label: 'Monthly trend', dim: 'Month', rows: st.MONTHS.map(function (m, i) { return { name: m, received: st.received[i], decided: st.decided[i], within: st.within[i], median: st.median[i] }; }),
        measures: [['received', 'Received', 'count'], ['decided', 'Decided', 'count'], ['within', 'Within standard (%)', '%'], ['median', 'Median days', 'days']], filter: null }
    };
  }
  O.screen({
    id: 'M17-06', route: '/M17-06', area: 'manager', roles: ['manager', 'admin'], title: 'Report builder', keep: true,
    render: function (ctx) {
      var ds = DS(), saved = L(ctx.state).reports;
      /* Standard reports — SoP ch.9 and agency SOPs (recipients by designation; assumed schedules) */
      var STD = [['Monthly service delivery report', 'agency', 'IBN Senior Management Team', '1st of every month'], ['Inter-agency coordination pack', 'service', 'Agency focal officers', 'Monthly, before the meeting'],
        ['Quarterly performance review', 'month', 'CEO office · IPF Directorate', 'Quarterly'], ['Quarterly investor satisfaction summary', 'agency', 'IPF Directorate', 'Quarterly'],
        ['Report to the IBN Board', 'agency', 'IBN Board secretariat', 'Quarterly'], ['Public service performance report', 'month', 'Published on the portal', 'Twice a year']];
      return O.shell.wsHead('Report builder', 'Pick the data, the columns and a chart. Save the report or have it emailed on a schedule.', null, [{ label: 'MIS dashboard', href: '#/M17-01' }, { label: 'Report builder' }]) +
        '<div class="grid" style="grid-template-columns:300px minmax(0,1fr);align-items:start"><div class="col gap-4"><div class="card card-pad"><h5>1. Data</h5><select class="select" data-ds>' + Object.keys(ds).map(function (k) { return '<option value="' + k + '">' + ds[k].label + '</option>'; }).join('') + '</select>' +
          '<h5 class="mt-4">2. Columns</h5><div data-meas></div><h5 class="mt-4">3. Filter</h5><div data-filt></div>' +
          '<h5 class="mt-4">4. Chart</h5><div class="field"><label>Measure to chart</label><select class="select" data-cm></select></div><div class="seg-mini" data-ct><button class="on" data-t="bar">Bar</button><button data-t="line">Line</button><button data-t="table">Table only</button></div>' +
          '<div class="field mt-4"><label>Sort</label><select class="select" data-sort><option value="desc">Highest first</option><option value="asc">Lowest first</option><option value="none">As listed</option></select></div></div>' +
          '<div class="card card-pad"><h5>' + icon('save', 'ic-sm') + ' Save and schedule</h5><div class="field"><label>Report name</label><input class="input" data-rn value="Agencies — pending beyond standard"></div><div class="field"><label>Email it</label><select class="select" data-sch><option value="">Do not schedule</option><option>Every Monday 08:00</option><option>1st of every month</option></select></div><div class="field"><label>To</label><input class="input" data-to value="ceo-office@demo.ibn.gov.np, ipf@demo.ibn.gov.np"></div><button class="btn btn-primary btn-block" data-save>' + icon('save') + 'Save report</button></div>' +
          '<div class="card"><div class="card-head"><h5 class="mb-0">Standard reports</h5></div><div class="card-body">' + STD.map(function (r) { return '<div class="note-row row row-between"><span><b>' + esc(r[0]) + '</b><br><span class="text-xs text-muted">' + esc(r[3]) + ' → ' + esc(r[2]) + '</span></span><button class="btn btn-ghost btn-sm" data-std="' + r[1] + '">Open</button></div>'; }).join('') + '</div></div>' + '<div class="card"><div class="card-head"><h5 class="mb-0">Saved reports</h5></div><div class="card-body">' + (saved.length ? saved.map(function (r, i) { return '<div class="note-row row row-between"><span><b>' + esc(r.name) + '</b><br><span class="text-xs text-muted">' + esc(ds[r.ds].label) + (r.sch ? ' · ' + esc(r.sch) : '') + '</span></span><button class="btn btn-ghost btn-sm" data-load="' + i + '">Open</button></div>'; }).join('') : '<p class="text-sm text-muted mb-0">None yet.</p>') + '</div></div></div>' +
        '<div class="col gap-4"><div class="card"><div class="card-head"><div><h4 data-title>Preview</h4><span class="text-xs text-muted">Illustrative data · ' + esc(O.fmt.date(ctx.state.meta.today)) + '</span></div><div class="row gap-2"><button class="btn btn-secondary btn-sm" data-csv>' + icon('download', 'ic-sm') + 'CSV</button><button class="btn btn-secondary btn-sm" onclick="window.print()">' + icon('printer', 'ic-sm') + 'PDF</button></div></div><div class="chart-body"><div class="chart" id="rb-ch" style="height:320px"></div></div></div><div class="card" data-tbl></div></div></div>';
    },
    mount: function (ctx, root) {
      var ds = DS(), chart, type = 'bar', cur;
      function opts(k, keep) {
        var d = ds[k];
        O.$('[data-meas]', root).innerHTML = d.measures.map(function (m, i) { return '<label class="check mb-1"><input type="checkbox" data-m="' + m[0] + '"' + ((keep ? keep.indexOf(m[0]) > -1 : i < 3) ? ' checked' : '') + '><span>' + m[1] + '</span></label>'; }).join('');
        var fv = d.filter === 'tier' ? [['', 'All tiers'], ['digital', 'Fully digital'], ['semi', 'Semi-digital'], ['paper', 'Paper-based']] : d.filter === 'agency' ? [['', 'All agencies']].concat(d.rows.map(function (r) { return r.agency; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (v) { return [v, v]; })) : null;
        O.$('[data-filt]', root).innerHTML = fv ? '<select class="select" data-f>' + fv.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select>' : '<p class="text-sm text-muted mb-0">Last 12 months</p>';
        O.$('[data-cm]', root).innerHTML = d.measures.map(function (m) { return '<option value="' + m[0] + '">' + m[1] + '</option>'; }).join('');
        if (k === 'month') { type = 'line'; O.$('[data-sort]', root).value = 'none'; } else { type = 'bar'; O.$('[data-sort]', root).value = 'desc'; }
        O.$$('[data-ct] button', root).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === type); });
        if (k === 'agency') O.$('[data-cm]', root).value = 'pendingBeyond';
      }
      function draw() {
        var k = O.$('[data-ds]', root).value, d = ds[k], f = (O.$('[data-f]', root) || {}).value || '';
        var ms = O.$$('[data-m]', root).filter(function (x) { return x.checked; }).map(function (x) { return d.measures.find(function (m) { return m[0] === x.getAttribute('data-m'); }); });
        var cm = d.measures.find(function (m) { return m[0] === O.$('[data-cm]', root).value; }), sort = O.$('[data-sort]', root).value;
        var rows = d.rows.filter(function (r) { return !f || r.tier === f || r.agency === f; }).slice();
        if (sort !== 'none') rows.sort(function (a, b) { return sort === 'desc' ? b[cm[0]] - a[cm[0]] : a[cm[0]] - b[cm[0]]; });
        cur = { d: d, ms: ms, rows: rows, k: k };
        O.$('[data-title]', root).textContent = d.label + ' — ' + cm[1];
        O.$('[data-tbl]', root).innerHTML = C().simpleTable([d.dim].concat(ms.map(function (m) { return m[1]; })), rows.map(function (r) { return [r.name].concat(ms.map(function (m) { return O.fmt.num(r[m[0]], m[2] === 'count' ? 0 : 1); })); }));
        var el = O.$('#rb-ch', root); el.parentNode.parentNode.classList.toggle('hidden', type === 'table');
        if (chart) chart.dispose(); chart = null;
        if (type === 'table') return;
        var horiz = type === 'bar' && rows.length > 8, cat = { type: 'category', data: rows.map(function (r) { return r.name; }), axisLabel: horiz ? { width: 180, overflow: 'truncate' } : { interval: 0, rotate: rows.length > 10 ? 30 : 0 } }, val = { type: 'value', name: cm[2] === 'count' ? '' : cm[2] };
        if (horiz) cat.inverse = true;
        chart = C().make(el, { tooltip: { trigger: 'axis', axisPointer: { type: type === 'bar' ? 'shadow' : 'line' } }, grid: { left: horiz ? 200 : 50, right: 24, top: 20, bottom: horiz ? 24 : 50 }, xAxis: horiz ? val : cat, yAxis: horiz ? cat : val,
          series: [{ name: cm[1], type: type, data: rows.map(function (r) { return r[cm[0]]; }), smooth: false, symbolSize: 8, lineStyle: { width: 2 }, itemStyle: { color: C().PALETTE[0], borderRadius: type === 'bar' ? (horiz ? [0, 4, 4, 0] : [4, 4, 0, 0]) : 0 } }] });
      }
      opts('agency'); draw();
      O.on(root, 'change', '[data-ds]', function (e, el) { opts(el.value); draw(); });
      O.on(root, 'change', '[data-m],[data-f],[data-cm],[data-sort]', draw);
      O.on(root, 'click', '[data-ct] button', function (e, el) { type = el.getAttribute('data-t'); O.$$('[data-ct] button', root).forEach(function (b) { b.classList.toggle('on', b === el); }); draw(); });
      O.on(root, 'click', '[data-csv]', function () { download('NSWIIF-report.csv', csv([[cur.d.dim].concat(cur.ms.map(function (m) { return m[1]; }))].concat(cur.rows.map(function (r) { return [r.name].concat(cur.ms.map(function (m) { return r[m[0]]; })); })))); });
      O.on(root, 'click', '[data-save]', function () {
        var name = O.$('[data-rn]', root).value || 'Report', sch = O.$('[data-sch]', root).value;
        O.store.update(function (s) { L(s).reports.unshift({ name: name, ds: cur.k, ms: cur.ms.map(function (m) { return m[0]; }), cm: O.$('[data-cm]', root).value, sch: sch, to: O.$('[data-to]', root).value }); }, { action: 'Report saved', target: name });
        ui.toast('Report saved', sch ? 'It will be emailed ' + sch.toLowerCase() + '.' : 'Find it under Saved reports.', 'ok'); O.router.refresh();
      });
      O.on(root, 'click', '[data-std]', function (e, el) { var k = el.getAttribute('data-std'); O.$('[data-ds]', root).value = k; opts(k); O.$('[data-rn]', root).value = el.closest('.note-row').querySelector('b').textContent; draw(); });
      O.on(root, 'click', '[data-load]', function (e, el) {
        var r = L(O.store.get()).reports[+el.getAttribute('data-load')];
        O.$('[data-ds]', root).value = r.ds; opts(r.ds, r.ms); O.$('[data-cm]', root).value = r.cm; O.$('[data-rn]', root).value = r.name; draw();
      });
    }
  });
})(window.OSSC);
