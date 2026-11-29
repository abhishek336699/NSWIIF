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

  var LEVELS = { 1: { label: 'L1 · Aftercare Case Manager', short: 'ACM', days: 10 }, 2: { label: 'L2 · OSSC Head (IPF Joint Secretary)', short: 'OSSC Head', days: 15 }, 3: { label: 'L3 · ICC chaired by the CEO', short: 'ICC / CEO', days: 30 } };
  var RAG = { green: ['On track', 'ok', 'good'], amber: ['At risk', 'warn', 'warning'], red: ['Off track', 'bad', 'critical'] };

  function pmState(s) { s.pm = s.pm || {}; s.pm.updates = s.pm.updates || []; s.pm.issues = s.pm.issues || []; s.pm.esc = s.pm.esc || {}; s.pm.agenda = s.pm.agenda || []; return s.pm; }
  /* Projects with live changes from the store (investor updates, new issues, escalations) */
  function list(s) {
    var st = pmState(s);
    return O.data.projects.map(function (p) {
      var q = O.clone(p);
      var ups = st.updates.filter(function (u) { return u.project === p.id; });
      if (ups.length) { q.actual = ups[0].physical; q.lastUpdate = ups[0]; }
      q.updates = ups;
      q.issues = q.issues.concat(st.issues.filter(function (i) { return i.project === p.id; })).map(function (i) { var e = st.esc[i.id]; return e ? Object.assign({}, i, e) : i; });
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
      return { name: RAG[r][0], type: 'scatter', coordinateSystem: 'geo', data: projects.filter(function (p) { return p.rag === r; }).map(function (p) { return { name: p.name, value: p.xy.concat([p.investment]), id: p.id }; }),
        symbolSize: function (v) { return 10 + Math.sqrt(v[2] / max) * 30; }, itemStyle: { color: C.STATUS[RAG[r][2]], borderColor: '#fff', borderWidth: 2, opacity: .9 }, emphasis: { scale: 1.2 } };
    });
    return { tooltip: { trigger: 'item', formatter: function (x) { return '<b>' + O.esc(x.name) + '</b><br>' + O.fmt.nprShort(x.value[2]) + ' · ' + x.seriesName; } }, legend: { bottom: 0 },
      geo: { map: 'nepal', roam: !!opts.roam, layoutCenter: ['50%', '45%'], layoutSize: opts.size || '100%', itemStyle: { areaColor: '#e4ebf5', borderColor: '#fff', borderWidth: 1.5 }, emphasis: { disabled: true }, label: { show: true, color: C.MUTED, fontSize: 10 } }, series: series };
  }

  O.pm = { LEVELS: LEVELS, RAG: RAG, state: pmState, list: list, get: get, sectorLabel: sectorLabel, ragChip: ragChip, age: age, ganttOption: ganttOption, mapOption: mapOption, TODAY: TODAY };
})(window.OSSC);
