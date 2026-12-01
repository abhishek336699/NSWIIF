/* =====================================================================
   M15 Project monitoring — portfolio of large projects (illustrative)
   Three projects are the demo businesses; the rest are invented examples
   (names, figures and places to be replaced: content register
   "project-portfolio"). Helpers O.pm.* build the shared views used by
   the web (index.html) and the iPad (tablet.html).
   Milestones follow the Annex 8 lifecycle (T0 PDA/PIA … T3 operations).
   ===================================================================== */
(function (O) {
  'use strict';
  /* Milestone template (months from start, planned duration in months) */
  var TPL = [['PDA / PIA signed', 0, 1], ['Financial close', 1, 8], ['Land and permits', 2, 10], ['Construction', 9, 26], ['Testing and commissioning', 34, 4], ['Commercial operation (COD)', 38, 1]];
  var TODAY = '2026-11-30';
  function addM(iso, m) { var d = new Date(iso + 'T00:00:00'); d.setMonth(d.getMonth() + Math.floor(m)); d.setDate(d.getDate() + Math.round((m % 1) * 30)); return O.isoDate(d); }
  /* stage: index of the milestone in progress; slip: months behind plan */
  function schedule(start, stage, slip, scale) {
    scale = scale || 1;
    return TPL.map(function (t, i) {
      var ps = addM(start, t[1] * scale), pe = addM(start, (t[1] + t[2]) * scale);
      var sl = i <= 1 ? Math.min(slip, i * slip) : slip;
      var as = i <= stage ? addM(ps, i === 0 ? 0 : sl * 0.6) : null, ae = i < stage ? addM(pe, sl) : null;
      return { name: t[0], ps: ps, pe: pe, as: as, ae: ae, fe: addM(pe, sl), state: i < stage ? 'done' : i === stage ? 'current' : 'next' };
    });
  }
  var MID = [0.5, 5, 7, 22, 36, 38.5];
  function months(a, b) { return (new Date(b) - new Date(a)) / (864e5 * 30.44); }
  function P(o) {
    /* time scale so that, today, the project sits in its stage and is `slip` months behind the plan */
    if (!o.scale) o.scale = Math.max(0.6, months(o.start, TODAY) / (MID[o.stage] + o.slip));
    o.milestones = schedule(o.start, o.stage, o.slip, o.scale);
    var first = o.milestones[0].ps, last = o.milestones[5].pe, tot = new Date(last) - new Date(first), el = Math.max(0, Math.min(1, (new Date(TODAY) - new Date(first)) / tot));
    o.planned = Math.round(el * 100); o.actual = Math.max(0, Math.round(o.planned - o.slip * 100 / (38 * (o.scale || 1)) * 1.4));
    o.cod = o.milestones[5].fe; o.rag = o.slip >= 5 ? 'red' : o.slip >= 2 ? 'amber' : 'green';
    return o;
  }
  function I(id, title, agency, level, raised, impact, status) { return { id: id, title: title, agency: agency, level: level, raised: raised, impact: impact, status: status || 'open' }; }

  O.data.projects = [
    P({ id: 'P-101', biz: 'b-thp', name: 'Trishuli 25 MW Run-of-River Hydropower', sector: 'energy', district: 'Nuwakot', province: 'Bagmati', xy: [85.16, 27.92], investment: 6.4e9, foreign: 49, origin: 'Singapore', route: 'Joint venture (FITTA)', start: '2024-05-01', stage: 3, slip: 3, acm: 'Bikash Thapa',
      issues: [I('IS-2041', 'Tunnel adit blocked by local protest over road compensation', 'MOLMCPA', 2, '2026-10-21', 'Construction stopped at adit 2 for 18 days'), I('IS-2047', 'PPA amendment for revised COD pending at NEA', 'NEA', 1, '2026-11-12', 'Lenders need the amended PPA before the next drawdown')] }),
    P({ id: 'P-102', biz: 'b-nsc', name: 'Nilgiri Clinker and Cement Plant, 3,000 tpd', sector: 'manufacturing', district: 'Palpa', province: 'Lumbini', xy: [83.55, 27.87], investment: 9.8e9, foreign: 51, origin: 'India', route: 'Joint venture (FITTA)', start: '2025-08-01', stage: 2, slip: 6, acm: 'Bikash Thapa',
      issues: [I('IS-2033', 'Industry registration held: lease deed expired and capital mismatch', 'DOI', 1, '2026-11-18', 'Blocks customs exemption for kiln machinery'), I('IS-2029', 'Limestone mining permit renewal delayed', 'DOMG', 3, '2026-09-02', 'Raw material for trial runs not secured'), I('IS-2036', 'Forest clearance for the conveyor corridor', 'MOFE', 2, '2026-10-08', 'Conveyor route cannot be fixed')] }),
    P({ id: 'P-103', biz: 'b-avr', name: 'Annapurna Valley Resort and Convention Centre', sector: 'tourism', district: 'Kaski', province: 'Gandaki', xy: [83.98, 28.21], investment: 7.2e9, foreign: 60, origin: 'Norway', route: 'Joint venture (FITTA)', start: '2026-11-01', stage: 0, slip: 0, acm: 'Bikash Thapa', scale: 1, issues: [] }),
    P({ id: 'P-104', name: 'Western Terai Solar Park, 120 MW', sector: 'energy', district: 'Kapilvastu', province: 'Lumbini', xy: [83.05, 27.56], investment: 11.5e9, foreign: 100, origin: 'United Arab Emirates', route: 'PPP — solicited', start: '2026-01-01', stage: 2, slip: 1, acm: 'Sunita Bhandari',
      issues: [I('IS-2044', 'Grid connection agreement awaiting NEA board', 'NEA', 1, '2026-11-03', 'Evacuation plan not final')] }),
    P({ id: 'P-105', name: 'Birgunj Dry Port Expansion (PPP)', sector: 'transport', district: 'Parsa', province: 'Madhesh', xy: [84.88, 27.02], investment: 8.6e9, foreign: 40, origin: 'Japan', route: 'PPP — unsolicited', start: '2024-08-01', stage: 3, slip: 1, acm: 'Sunita Bhandari', issues: [] }),
    P({ id: 'P-106', name: 'Kathmandu Valley Tier III Data Centre', sector: 'ict', district: 'Lalitpur', province: 'Bagmati', xy: [85.32, 27.67], investment: 6.9e9, foreign: 70, origin: 'Singapore', route: 'Direct FDI', start: '2025-01-01', stage: 3, slip: 0, acm: 'Bikash Thapa', issues: [] }),
    P({ id: 'P-107', name: 'Hetauda Pharmaceutical Manufacturing Park', sector: 'manufacturing', district: 'Makwanpur', province: 'Bagmati', xy: [85.03, 27.43], investment: 7.4e9, foreign: 35, origin: 'Bangladesh', route: 'Joint venture (FITTA)', start: '2025-10-01', stage: 2, slip: 4, acm: 'Sunita Bhandari',
      issues: [I('IS-2038', 'Drug manufacturing licence needs Department of Drug Administration inspection', 'DOI', 2, '2026-10-15', 'Plant layout approval pending'), I('IS-2042', 'Work permits for 14 foreign technicians', 'DOLOS', 1, '2026-11-06', 'Commissioning team cannot arrive')] }),
    P({ id: 'P-108', name: 'Dhulikhel Medical City', sector: 'health', district: 'Kavrepalanchok', province: 'Bagmati', xy: [85.55, 27.62], investment: 6.2e9, foreign: 30, origin: 'India', route: 'Direct FDI', start: '2023-02-01', stage: 4, slip: 2, acm: 'Bikash Thapa', issues: [I('IS-2045', 'Permanent power connection (11 kV) delayed', 'NEA', 1, '2026-11-10', 'Testing on diesel generators')] }),
    P({ id: 'P-109', name: 'Bhairahawa SEZ Logistics Hub', sector: 'sez', district: 'Rupandehi', province: 'Lumbini', xy: [83.45, 27.52], investment: 6.6e9, foreign: 100, origin: 'China', route: 'Direct FDI', start: '2026-05-01', stage: 1, slip: 0, acm: 'Sunita Bhandari', issues: [] }),
    P({ id: 'P-110', name: 'Koshi Hills Storage Hydropower, 300 MW', sector: 'energy', district: 'Okhaldhunga', province: 'Koshi', xy: [86.5, 27.32], investment: 48e9, foreign: 75, origin: 'Republic of Korea', route: 'PPP — unsolicited', start: '2024-10-01', stage: 2, slip: 9, acm: 'Bikash Thapa',
      issues: [I('IS-2019', 'Resettlement action plan for 312 households not approved', 'MOLMCPA', 3, '2026-07-14', 'Financial close blocked; lenders\' condition precedent'), I('IS-2027', 'EIA addendum for changed dam height', 'MOFE', 2, '2026-08-26', 'Design freeze delayed')] }),
    P({ id: 'P-111', name: 'Mid-Hill Logistics Corridor, Surkhet section (PPP)', sector: 'transport', district: 'Surkhet', province: 'Karnali', xy: [81.62, 28.6], investment: 13.2e9, foreign: 45, origin: 'Turkey', route: 'PPP — solicited', start: '2025-11-01', stage: 2, slip: 3, acm: 'Sunita Bhandari',
      issues: [I('IS-2039', 'Right of way through community forest (9.4 ha)', 'MOFE', 2, '2026-10-02', 'Two bridge sites cannot start')] }),
    P({ id: 'P-112', name: 'Far-West Agro-processing and Cold Chain Park', sector: 'agro', district: 'Kailali', province: 'Sudurpashchim', xy: [80.59, 28.7], investment: 6.1e9, foreign: 25, origin: 'Netherlands', route: 'Joint venture (FITTA)', start: '2024-08-01', stage: 3, slip: 1, acm: 'Sunita Bhandari', issues: [] })
  ];

  var LEVELS = { 1: { label: 'L1 · Case Manager', short: 'Case Manager', days: 10 }, 2: { label: 'L2 · NSWIIF Head (IPF Joint Secretary)', short: 'NSWIIF Head', days: 15 }, 3: { label: 'L3 · ICC chaired by the CEO', short: 'ICC / CEO', days: 30 } };
  var RAG = { green: ['On track', 'ok', 'good'], amber: ['At risk', 'warn', 'warning'], red: ['Off track', 'bad', 'critical'] };

  /* ---- Project page extras (brief §5.2; wireframe brief M15): zone, investment and jobs realised, documents,
     meeting notes, issue owner and due date. Illustrative baseline — live changes come from the store. ---- */
  var ZONE = { 'P-109': 'Bhairahawa Special Economic Zone', 'P-107': 'Hetauda Industrial Area', 'P-105': 'Birgunj dry port customs area' };
  var JOBS_PLANNED = { 'P-101': 450, 'P-102': 520, 'P-103': 380 };
  var JOBS_PER_BN = { energy: 55, manufacturing: 45, tourism: 55, ict: 15, transport: 35, health: 70, sez: 40, agro: 75 };
  var NOTES = {
    'P-101': [
      ['2026-11-18', 'Monthly review with the developer', 'Aftercare Case Manager; developer\'s project director; DoED site engineer', 'Adit 2 blockage reviewed: work stopped 18 days over road compensation. MoLMCPA agreed to meet the local committee. NEA confirmed the PPA amendment for the revised COD is on its next board agenda.', 'ACM to follow up with MoLMCPA by 2 December; developer to send revised construction schedule.'],
      ['2026-10-14', 'Site visit — headworks and adit 2', 'Aftercare Case Manager; DoLOS inspector; contractor\'s safety officer', 'Headworks concreting at about 60%. Safety signage and PPE use satisfactory. Spoil disposal at the approved site.', 'Joint inspection by DoED, DoLOS and MoFE to be combined into one visit.'],
      ['2026-08-20', 'Quarterly review (Q1 FY 2083/84)', 'NSWIIF Head; Aftercare Case Manager; lenders\' engineer', 'Financial close confirmed; first disbursement received. Land acquisition for the access road 92% complete.', 'Track compensation for the remaining 8% of land.']],
    'P-102': [
      ['2026-11-20', 'Monthly review — registration hold', 'Aftercare Case Manager; company secretary; DoI desk officer', 'DoI query on the expired lease deed and the capital mismatch discussed. Company will upload the renewed lease and corrected MoA this week.', 'DoI to decide within 5 working days of the reply; customs exemption follows.'],
      ['2026-09-30', 'Quarterly review (Q1 FY 2083/84)', 'NSWIIF Head; Aftercare Case Manager; promoters', 'Limestone mining permit renewal delayed at DoMG; kiln supplier ready to ship.', 'Escalate the mining permit to the ICC if not cleared by mid-November.']],
    'P-103': [
      ['2026-11-10', 'Monthly review with the promoters', 'Aftercare Case Manager; JV partners (Norway and Nepal)', 'Design approved by the municipality. IEE for 120 beds under review at MoFE. Foreign investment recording at NRB pending the first inflow.', 'ACM to check the IEE public-hearing record with MoFE.'],
      ['2026-09-05', 'Project kick-off at the NSWIIF', 'NSWIIF Head; Aftercare Case Manager; promoters', 'Approval roadmap agreed (12 approvals, 11 agencies). Company and PAN registered.', 'Apply for the pre-establishment approvals through one CAF.']]
  };
  function projectExtras(p) {
    p.zone = ZONE[p.id] || 'Not in a special zone';
    p.jobsPlanned = p.jobsPlanned || JOBS_PLANNED[p.id] || Math.round(p.investment / 1e9 * (JOBS_PER_BN[p.sector] || 40));
    p.jobsRealised = Math.round(p.jobsPlanned * p.actual / 100 * 0.85);
    p.spent = Math.round(p.investment * p.actual / 100);
    var env = p.sector === 'energy' || p.sector === 'transport' || p.investment > 10e9 ? 'EIA approval letter' : 'IEE approval letter';
    p.docs = [
      { title: 'Project Development Agreement / PIA (signed)', kind: 'Agreement', date: p.milestones[0].as || p.start },
      { title: 'Detailed project report', kind: 'Report', date: addM(p.start, 1) },
      { title: env, kind: 'Approval', date: p.milestones[2].as || addM(p.start, 5) },
      { title: 'Progress report — October 2026', kind: 'Progress report', date: '2026-10-31' }];
    var top = p.issues.filter(function (i) { return i.status === 'open'; })[0];
    p.notes = (NOTES[p.id] || [
      ['2026-11-12', 'Monthly review with the Aftercare Case Manager', 'Aftercare Case Manager; developer\'s project manager', 'Physical progress ' + p.actual + '% against ' + p.planned + '% planned. ' + (top ? 'Main blocker: ' + top.title + '.' : 'No blocking issues.'), top ? 'Case manager to follow up with ' + (O.agency ? O.agency(top.agency).short : top.agency) + '.' : 'Next review in December.'],
      ['2026-08-20', 'Quarterly review (Q1 FY 2083/84)', 'NSWIIF Head; Aftercare Case Manager; developer', 'Milestone plan reviewed; stage: ' + p.milestones[p.stage].name + '.', 'Developer to submit monthly progress updates through the NSWIIF.']
    ]).map(function (n, i) { return { id: p.id + '-N' + (i + 1), date: n[0], title: n[1], attendees: n[2], text: n[3], actions: n[4], seeded: true }; });
  }

  function pmState(s) { s.pm = s.pm || {}; s.pm.updates = s.pm.updates || []; s.pm.issues = s.pm.issues || []; s.pm.esc = s.pm.esc || {}; s.pm.agenda = s.pm.agenda || []; s.pm.notes = s.pm.notes || []; s.pm.docs = s.pm.docs || []; return s.pm; }
  /* Approvals of the project pulled live from its application cases (not a static list) */
  function approvals(s, p) { return p.biz ? s.applications.filter(function (a) { return a.businessId === p.biz && a.status !== 'draft'; }) : []; }
  /* Projects with live changes from the store (investor updates, new issues, escalations) */
  function list(s) {
    var st = pmState(s);
    return O.data.projects.map(function (p) {
      var q = O.clone(p);
      projectExtras(q);
      var ups = st.updates.filter(function (u) { return u.project === p.id; });
      if (ups.length) {
        q.actual = ups[0].physical; q.lastUpdate = ups[0];
        if (ups[0].spent) q.spent = ups[0].spent;
        if (ups[0].jobs != null) q.jobsRealised = ups[0].jobs;
      }
      q.updates = ups;
      q.notes = st.notes.filter(function (n) { return n.project === p.id; }).concat(q.notes).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      q.docs = st.docs.filter(function (d) { return d.project === p.id; }).concat(q.docs).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      q.issues = q.issues.concat(st.issues.filter(function (i) { return i.project === p.id; })).map(function (i) {
        var e = st.esc[i.id], x = e ? Object.assign({}, i, e) : Object.assign({}, i), L = LEVELS[x.level] || LEVELS[1];
        x.owner = x.owner || ('Focal officer, ' + (O.agency ? O.agency(x.agency).short : x.agency));
        x.due = x.due || O.clock.addWorkingDays(x.raised, L.days);
        return x;
      });
      q.openIssues = q.issues.filter(function (i) { return i.status === 'open'; });
      return q;
    });
  }
  function get(s, id) { return list(s).find(function (p) { return p.id === id; }) || list(s)[0]; }
  function sectorLabel(id) { var x = (O.data.SECTORS || []).find(function (s) { return s.id === id; }); return x ? x.label : id; }
  function ragChip(r) { var x = RAG[r]; return O.ui.chip(x[0], x[1], r === 'green' ? 'circle-check' : r === 'amber' ? 'triangle-alert' : 'octagon-alert'); }
  function age(iso, today) { return O.clock.workingDaysBetween(iso, today); }

  /* Gantt: planned (light) vs actual / forecast (solid / faded) */
  function ganttOption(p, today) {
    var C = O.charts, ts = function (d) { return +new Date(d + 'T00:00:00'); };
    var names = p.milestones.map(function (m) { return m.name; });
    function bar(off, color) {
      return function (params, api) {
        var y = api.value(0), a = api.coord([api.value(1), y]), b = api.coord([api.value(2), y]), h = api.size([0, 1])[1] * 0.3;
        return { type: 'rect', shape: { x: a[0], y: a[1] + (off < 0 ? -h - 1 : 1), width: Math.max(3, b[0] - a[0]), height: h, r: 3 }, style: api.style({ fill: api.value(3) === 'forecast' ? color + '66' : color, stroke: api.value(3) === 'forecast' ? color : null, lineDash: [4, 3] }) };
      };
    }
    var planned = p.milestones.map(function (m, i) { return [i, ts(m.ps), ts(m.pe), 'plan', m.name]; });
    var actual = p.milestones.map(function (m, i) { return m.as ? [i, ts(m.as), ts(m.ae || (m.state === 'current' ? m.fe : m.fe)), m.ae ? 'actual' : 'forecast', m.name] : [i, ts(addM(m.ps, p.slip)), ts(m.fe), 'forecast', m.name]; });
    return {
      tooltip: { formatter: function (x) { var v = x.value; return '<b>' + O.esc(v[4]) + '</b><br>' + (v[3] === 'plan' ? 'Planned' : v[3] === 'actual' ? 'Actual' : 'Forecast') + ': ' + O.fmt.date(O.isoDate(new Date(v[1]))) + ' → ' + O.fmt.date(O.isoDate(new Date(v[2]))); } },
      legend: { top: 0, data: ['Planned', 'Actual / forecast'] },
      grid: { left: 170, right: 24, top: 44, bottom: 30 },
      xAxis: { type: 'time', minInterval: 365 * 864e5, axisLabel: { formatter: '{yyyy}' } },
      yAxis: { type: 'category', data: names, inverse: true, axisTick: { show: false } },
      series: [
        { name: 'Planned', type: 'custom', renderItem: bar(-1, '#9fbbe0'), encode: { x: [1, 2], y: 0 }, data: planned, itemStyle: { color: '#9fbbe0' },
          markLine: { silent: true, symbol: 'none', lineStyle: { color: C.INK, type: 'dashed' }, label: { formatter: 'Today', color: C.INK, position: 'start' }, data: [{ xAxis: ts(today) }] } },
        { name: 'Actual / forecast', type: 'custom', renderItem: bar(1, C.PALETTE[0]), encode: { x: [1, 2], y: 0 }, data: actual, itemStyle: { color: C.PALETTE[0] } }
      ]
    };
  }

  /* Map of projects, sized by investment, coloured by RAG state */
  function mapOption(projects, opts) {
    var C = O.charts; opts = opts || {};
    var max = Math.max.apply(null, projects.map(function (p) { return p.investment; }));
    var series = ['green', 'amber', 'red'].map(function (r) {
      return { name: RAG[r][0], type: 'scatter', coordinateSystem: 'geo', data: projects.filter(function (p) { return p.rag === r; }).map(function (p) { return { name: p.name, value: p.xy.concat([p.investment]), id: p.id, sector: (O.sector ? O.sector(p.sector).label : p.sector) }; }),
        symbolSize: function (v) { return 10 + Math.sqrt(v[2] / max) * 30; }, itemStyle: { color: C.STATUS[RAG[r][2]], borderColor: '#fff', borderWidth: 2, opacity: .9 }, emphasis: { scale: 1.2 } };
    });
    return { tooltip: { trigger: 'item', formatter: function (x) { return '<b>' + O.esc(x.name) + '</b><br>' + O.esc((x.data && x.data.sector) || '') + '<br>' + O.fmt.nprShort(x.value[2]) + ' · ' + x.seriesName; } }, legend: { bottom: 0 },
      geo: { map: 'nepal', roam: !!opts.roam, layoutCenter: ['50%', '45%'], layoutSize: opts.size || '100%', itemStyle: { areaColor: '#e4ebf5', borderColor: '#fff', borderWidth: 1.5 }, emphasis: { disabled: true }, label: { show: true, color: C.MUTED, fontSize: 10 } }, series: series };
  }

  var RESP = { 2: 'NSWIIF Head (IPF Joint Secretary)', 3: 'ICC chaired by the CEO' };
  /* Every escalation issue with its case, sector and responsible stakeholder (brief 2 §21) */
  function allIssues(s) {
    var st = pmState(s), out = [];
    var add = function (i, prj) {
      var bizId = (prj && prj.biz) || i.biz, c = bizId && O.engine.caseOf ? O.engine.caseOf(s, bizId) : null, b = bizId ? (s.businesses.find(function (x) { return x.id === bizId; }) || {}) : {};
      var e = st.esc[i.id] || {}, x = Object.assign({}, i, e), cm = c && O.engine.caseManager(s, c);
      x.caseId = c ? c.id : null; x.project = prj ? prj.id : i.project || null; x.business = b.name || (prj ? prj.name : '');
      x.sector = b.sector || (prj ? prj.sector : ''); x.agencyShort = O.agency ? O.agency(x.agency).short : x.agency;
      x.responsible = x.level === 1 ? (cm ? cm.name + ' (Case Manager)' : (prj && prj.acm ? prj.acm + ' (Aftercare Case Manager)' : 'Case Manager')) : RESP[x.level];
      x.onAgenda = st.agenda.indexOf(x.id) > -1;
      x.history = [{ at: i.raised, text: 'Raised at L' + (i.originLevel || i.level) + ' — ' + (i.impact || i.title) }].concat(e.history || []);
      out.push(x);
    };
    list(s).forEach(function (p) { p.issues.forEach(function (i) { add(i, p); }); });
    st.issues.filter(function (i) { return !i.project; }).forEach(function (i) { add(i, null); });
    return out;
  }
  /* escalate one level, resolve, or put on the ICC agenda — keeping the history */
  function moveIssue(s, id, kind, note) {
    var st = pmState(s), cur = allIssues(s).find(function (x) { return x.id === id; }); if (!cur) return;
    var e = st.esc[id] = Object.assign({ originLevel: cur.originLevel || cur.level }, st.esc[id]), p = O.persona() || {};
    e.history = (e.history || []);
    if (kind === 'esc') { e.level = cur.level + 1; e.escalatedOn = s.meta.today; e.history.push({ at: O.store.now(), by: p.id, text: 'Escalated from L' + cur.level + ' to L' + e.level + ' — ' + note }); O.notify.add(s, { to: 'role:manager', type: 'info', title: 'Issue escalated to L' + e.level, body: cur.title, link: '#/M15-04?lvl=' + e.level }); }
    if (kind === 'res') { e.status = 'resolved'; e.history.push({ at: O.store.now(), by: p.id, text: 'Resolved at L' + cur.level + ' — ' + note }); }
    if (kind === 'ag') { if (st.agenda.indexOf(id) === -1) st.agenda.push(id); e.history.push({ at: O.store.now(), by: p.id, text: 'Added to the ICC agenda — ' + note }); }
    if (cur.caseId && O.engine.logCase) O.engine.logCase(s, cur.caseId, 'Issue ' + id + ': ' + e.history[e.history.length - 1].text);
  }
  /* an aftercare request escalated by the Case Manager becomes an L2 issue */
  function escalateAftercare(s, t, note) {
    var st = pmState(s), prj = list(s).find(function (p) { return p.biz === t.biz; });
    st.issues.push({ id: 'IS-3' + String(100 + st.issues.length), project: prj ? prj.id : null, biz: t.biz, title: t.subject, agency: 'OIBN', level: 2, originLevel: 1, raised: s.meta.today, impact: 'Escalated from aftercare request ' + t.id + ': ' + note, status: 'open', source: 'aftercare', ref: t.id });
  }
  if (O.tasks) {
    O.tasks.rule('manager', function (s) { return allIssues(s).filter(function (r) { return r.status === 'open' && r.level >= 2 && !r.onAgenda; }).map(function (r) { return { module: 'escalation', level: r.level, ref: r.id, caseId: r.caseId, label: 'Issue ' + r.id + ' at L' + r.level + ': ' + r.title, href: '#/M15-04?lvl=' + r.level }; }); });
    O.tasks.rule('casemanager', function (s, p) { var mine = O.engine.casesFor(s, p).map(function (c) { return c.id; }); return allIssues(s).filter(function (r) { return r.status === 'open' && r.level === 1 && r.caseId && mine.indexOf(r.caseId) > -1; }).map(function (r) { return { module: 'escalation', level: 1, ref: r.id, caseId: r.caseId, label: 'L1 issue ' + r.id + ': ' + r.title, href: '#/M15-04?lvl=1' }; }); });
  }
  O.pm = { LEVELS: LEVELS, RAG: RAG, state: pmState, list: list, get: get, approvals: approvals, allIssues: allIssues, moveIssue: moveIssue, escalateAftercare: escalateAftercare, sectorLabel: sectorLabel, ragChip: ragChip, age: age, ganttOption: ganttOption, mapOption: mapOption, TODAY: TODAY };
})(window.OSSC);
