/* =====================================================================
   HY-01 #/hydro — Hydropower clearances register (Dec 2026)
   The 19 approvals, NOCs and compliances of a hydropower project in
   journey order (user's study, p. 21), with tier, authority, law, channel,
   time, fee, documents and validity. Red: no published time standard or a
   paper / in-person channel. With a hydro business in session it also shows
   where that project stands on each row. O.hydroRegister.html() is reused
   by the Know Your Approvals results.
   ===================================================================== */
(function (O) {
  'use strict';
  var esc = O.esc, icon = O.icon, ui = O.ui, E = function () { return O.engine; };

  function chan(r) {
    return r.mode === 'offline' ? '<span class="chan-off">' + icon('truck', 'ic-sm') + ' ' + esc(r.channel) + '</span><div class="text-xs text-muted">Case Manager</div>'
      : r.mode === 'mixed' ? '<span>' + icon('shuffle', 'ic-sm') + ' ' + esc(r.channel) + '</span><div class="text-xs text-muted">Agency profile + Case Manager</div>'
      : '<span class="chan-on">' + icon('globe', 'ic-sm') + ' ' + esc(r.channel) + '</span><div class="text-xs text-muted">Agency profile</div>';
  }
  function rowStatus(s, bizId, r) {
    if (!bizId) return '';
    var apps = s.applications.filter(function (a) { return a.businessId === bizId && r.services.indexOf(a.serviceId) > -1 && a.status !== 'draft'; });
    if (!apps.length) return ui.chip('Not started', 'idle');
    var done = apps.filter(function (a) { return a.status === 'approved'; }).length;
    return done === r.services.length || (done && done === apps.length && r.services.length === 1) ? ui.chip('Done', 'ok', 'circle-check') : ui.chip(done + ' of ' + r.services.length + ' done', 'info', 'loader');
  }
  function html(opts) {
    opts = opts || {}; var s = O.store.get(), inPlan = opts.inPlan, biz = opts.bizId;
    var body = O.data.HYDRO_STAGES.filter(function (st) { return st.key !== 'explore'; }).map(function (st) {
      var rows = O.data.HYDRO_CLEARANCES.filter(function (r) { return r.stage === st.key; });
      return rows.map(function (r, i) {
        var plan = inPlan ? (r.services.some(function (x) { return inPlan.indexOf(x) > -1; }) ? ui.chip('In your plan', 'ok', 'check') : ui.chip('Not triggered', 'idle')) : '';
        return '<tr class="hy-stage">' + (i === 0 ? '<td class="hy-st" rowspan="' + rows.length + '">' + st.n + '<br>' + esc(st.label) + '</td>' : '') +
          '<td><b>' + esc(r.name) + '</b><div class="text-xs text-muted">' + r.services.map(function (x) { var sv = O.service(x); return sv ? esc(sv.name) : x; }).join(' · ') + '</div></td>' +
          '<td>' + O.tierTag(r.tier) + '</td><td>' + esc(r.authority) + '</td><td class="text-xs">' + esc(r.law) + '</td><td>' + chan(r) + '</td>' +
          '<td' + (r.red.time ? ' class="t-red"' : '') + '>' + esc(r.time) + '</td><td class="text-xs">' + esc(r.fee) + '</td><td class="text-xs">' + esc(r.docs) + '</td><td class="text-xs">' + esc(r.validity) + '</td>' +
          (inPlan ? '<td>' + plan + '</td>' : '') + (biz ? '<td>' + rowStatus(s, biz, r) + '</td>' : '') + '</tr>';
      }).join('');
    }).join('');
    var red = O.data.HYDRO_CLEARANCES.filter(function (r) { return r.red.time || r.red.channel; }).length;
    return '<section class="card"><div class="card-head"><h3>' + icon('zap') + ' Hydropower clearances register</h3><span class="row gap-2 text-xs">' + Object.keys(O.data.HYDRO_TIERS).map(function (k) { return O.tierTag(k) + ' ' + esc(O.data.HYDRO_TIERS[k].label); }).join(' &nbsp; ') + '</span></div>' +
      '<div class="card-body text-sm text-2">' + O.data.HYDRO_CLEARANCES.length + ' approvals, NOCs and compliances in journey order. <span class="t-red">Red</span>: no published time or a paper / in-person office (' + red + ' of ' + O.data.HYDRO_CLEARANCES.length + '). Every one is applied for online at the NSWIIF; for paper offices your Case Manager carries the file and brings the decision back.</div>' +
      '<div class="table-wrap"><table class="table hy-reg"><thead><tr><th>Stage</th><th>Clearance, NOC or compliance</th><th>Tier</th><th>Authority</th><th>Law</th><th>Channel</th><th>Time</th><th>Fee</th><th>Key documents</th><th>Validity / renewal</th>' + (inPlan ? '<th>Your plan</th>' : '') + (biz ? '<th>Status</th>' : '') + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="card-body text-xs text-muted">' + icon('info', 'ic-sm') + ' Tier: N national (federal ministry, department, regulator or its district office), P provincial, L local; two tags mean the office depends on size, ownership or class. ' + esc(O.data.HYDRO_SOURCE) + '</div></section>';
  }
  O.hydroRegister = { html: html };

  O.screen({
    id: 'HY-01', route: '/hydro', area: 'public', title: 'Hydropower clearances register',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, biz = ctx.query.biz || (p && p.role === 'investor' ? (s.businesses.find(function (b) { return b.id === s.session.businessId && b.sector === 'energy'; }) || {}).id : null);
      var b = biz && s.businesses.find(function (x) { return x.id === biz; });
      return O.shell.pageHead('Hydropower clearances register', b ? esc(b.name) + ' — where the project stands on each clearance' : 'Every clearance a hydropower project needs, tagged by tier and time', [{ label: 'Home', href: '#/home' }, { label: 'Hydropower clearances' }]) +
        '<div class="container col gap-4">' + html({ bizId: biz }) +
        '<div class="row gap-2 row-wrap"><a class="btn btn-primary" href="#/M2-01">' + icon('sparkles') + 'Find the approvals for my project</a><a class="btn btn-secondary" href="#/M3-01?sector=energy">' + icon('library') + 'Energy services in the catalogue</a></div></div>';
    }
  });
})(window.OSSC);
