/* =====================================================================
   Illustrative statistics for the public dashboard (M16) and the MIS
   (M17). Generated from a fixed seed so every demo shows the same
   numbers. ALL FIGURES ARE INVENTED and labelled "illustrative" on
   screen (content register: dashboard-figures).
   ===================================================================== */
(function (O) {
  'use strict';
  var seed = 20261130;
  function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
  function between(a, b) { return a + (b - a) * rnd(); }
  function int(a, b) { return Math.round(between(a, b)); }

  var MONTHS = ['Dec 25', 'Jan 26', 'Feb 26', 'Mar 26', 'Apr 26', 'May 26', 'Jun 26', 'Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26'];
  var received = MONTHS.map(function (m, i) { return Math.round(70 + i * 5.2 + between(-10, 12) + (i === 9 ? -18 : 0)); }); // Sep: Dashain dip
  var decided = received.map(function (r, i) { return Math.round(r * between(0.86, 1.02) + (i > 6 ? 6 : 0)); });
  var within = MONTHS.map(function (m, i) { return +(78 + i * 1.15 + between(-2, 2)).toFixed(1); });
  var median = MONTHS.map(function (m, i) { return +(14.2 - i * 0.42 + between(-0.6, 0.6)).toFixed(1); });

  /* Agency performance (14 agencies). tier from agencies.js */
  var agency = O.data.agencies.filter(function (a) { return !a.extra; }).map(function (a) {
    var base = { digital: [2.5, 6, 93, 98], semi: [6, 11, 82, 92], paper: [18, 70, 58, 80] }[a.tier];
    var med = +between(base[0], base[1]).toFixed(1), std = Math.max(3, Math.round(med * between(1.05, 1.5)));
    var vol = int(a.tier === 'digital' ? 120 : a.tier === 'semi' ? 80 : 18, a.tier === 'digital' ? 320 : a.tier === 'semi' ? 210 : 70);
    var pct = +between(base[2], base[3]).toFixed(1);
    return { id: a.id, short: a.short, name: a.name, tier: a.tier, received: vol, decided: Math.round(vol * between(0.85, 0.97)), median: med, standard: std, within: pct, pendingBeyond: Math.round(vol * (100 - pct) / 100 * between(0.12, 0.3)), csat: +between(3.4, 4.7).toFixed(1) };
  });

  /* Services: median days vs time standard */
  var service = O.data.services.filter(function (s) { return s.agency !== 'DOT'; }).slice(0, 24).map(function (s) {
    var std = s.standard, med = +(std * between(0.45, 1.25)).toFixed(1);
    return { id: s.id, name: s.name, agency: O.agency(s.agency).short, standard: std, median: med, volume: int(8, 160), within: +between(med > std ? 55 : 82, med > std ? 78 : 99).toFixed(1) };
  });

  /* Investment committed (NPR bn) by province and sector */
  var province = [['Koshi', 38], ['Madhesh', 21], ['Bagmati', 132], ['Gandaki', 96], ['Lumbini', 74], ['Karnali', 18], ['Sudurpashchim', 33]].map(function (p) { return { name: p[0], value: p[1] }; });
  var sector = [['Energy', 168], ['Tourism', 71], ['Manufacturing', 64], ['Transport', 42], ['Agro and food', 21], ['ICT', 18], ['Health and education', 15], ['Mining', 13]].map(function (p) { return { name: p[0], value: p[1] }; });

  /* Stage times (median days pending) agency × stage — bottleneck heat map */
  var STAGES = ['Intake', 'Scrutiny', 'Query (investor)', 'Referral', 'Inspection', 'Decision'];
  var heat = [];
  agency.forEach(function (a, i) {
    var f = { digital: 0.5, semi: 1, paper: 2.4 }[a.tier];
    STAGES.forEach(function (st, j) { heat.push([j, i, Math.round([0.6, 3, 4.5, 6, 5, 1.8][j] * f * between(0.7, 1.4) * 10) / 10]); });
  });

  /* Processing-time distributions for box plots (days) */
  var boxServices = ['OCR-REG', 'IRD-PAN', 'DOI-FDI', 'DOI-IND', 'NRB-FDI', 'DOLOS-WP', 'IMM-BIZ', 'DOC-EXEMPT'];
  var box = boxServices.map(function (id) {
    var s = O.service(id), arr = [];
    for (var k = 0; k < 40; k++) arr.push(+(s.standard * between(0.25, 1.15) + (rnd() > 0.93 ? s.standard * 0.6 : 0)).toFixed(1));
    arr.sort(function (a, b) { return a - b; });
    function q(p) { return arr[Math.floor(p * (arr.length - 1))]; }
    return { id: id, name: s.name, standard: s.standard, stats: [arr[0], q(0.25), q(0.5), q(0.75), arr[arr.length - 1]] };
  });

  /* Funnel and flows */
  var total = received.reduce(function (a, b) { return a + b; }, 0);
  var funnel = [['Submitted', total], ['Passed NSWIIF completeness check', Math.round(total * 0.96)], ['Agency scrutiny', Math.round(total * 0.93)], ['Decided', Math.round(total * 0.86)], ['Approved', Math.round(total * 0.8)]];

  /* Quality */
  var queryReasons = [['Missing documents', 214], ['Inconsistent data across documents', 131], ['Expired document', 88], ['Unclear project details', 61], ['Fee mismatch', 33], ['Signature or seal missing', 27], ['Other', 22]];
  var rejectReasons = [['Not eligible under the law', 21], ['Documents not provided after query', 17], ['Activity not permitted in location', 9], ['Duplicate application', 6], ['Other', 4]];
  var grievance = { cats: ['Delay', 'System problem', 'Conduct', 'Policy'], L1: [46, 22, 8, 5], L2: [14, 3, 3, 4], L3: [3, 0, 1, 2] };
  var csat = MONTHS.map(function (m, i) { return +(3.7 + i * 0.07 + between(-0.12, 0.12)).toFixed(2); });

  /* Workload per officer */
  var officers = ['Anjana K.C. (DoI)', 'Ramesh Poudel (DoI)', 'Sunita Karki (OCR)', 'Bimal Rai (IRD)', 'Kiran Joshi (NRB)', 'Asha Tamang (DoLOS)', 'Prem Bista (DoImm)', 'Nabin Shah (DoC)', 'Laxmi Ghimire (MoFE)', 'Gopal Yadav (DoED)'];
  var workload = officers.map(function (n) { var open = int(6, 34); return { name: n, open: open, b05: Math.round(open * between(0.35, 0.6)), b610: 0, b1120: 0, b20: 0 }; });
  workload.forEach(function (w) { var rest = w.open - w.b05; w.b610 = Math.round(rest * between(0.4, 0.6)); w.b1120 = Math.round((rest - w.b610) * between(0.5, 0.8)); w.b20 = rest - w.b610 - w.b1120; });

  /* Daily submissions for a calendar heat map (last 365 days) */
  var daily = [], d = new Date(2025, 11, 1);
  for (var k = 0; k < 365; k++) {
    var iso = O.isoDate(d), wk = d.getDay() === 0 || d.getDay() === 6;
    daily.push([iso, wk ? int(0, 2) : int(1, 9) + (d.getMonth() >= 6 ? 2 : 0)]);
    d.setDate(d.getDate() + 1);
  }

  O.data.stats = { MONTHS: MONTHS, received: received, decided: decided, within: within, median: median, agency: agency, service: service, province: province, sector: sector,
    STAGES: STAGES, heat: heat, box: box, funnel: funnel, total: total, queryReasons: queryReasons, rejectReasons: rejectReasons, grievance: grievance, csat: csat, workload: workload, daily: daily,
    investment: province.reduce(function (a, p) { return a + p.value; }, 0) };
})(window.OSSC);
