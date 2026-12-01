/* =====================================================================
   iPad — Invest Nepal senior official (oversight persona)
   TAB-HOME (oversight variant) · M15-01 Portfolio · M15-02 Project page
   /issues  Issues needing a decision (escalate, ICC agenda)
   Same data as the web (O.pm, O.data.stats).
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, C = function () { return O.charts; }, PM = function () { return O.pm; };
  var TABS = [{ key: 'home', href: '#/app', icon: 'house', label: 'Home' }, { key: 'port', href: '#/M15-01', icon: 'briefcase-business', label: 'Portfolio' }, { key: 'iss', href: '#/issues', icon: 'siren', label: 'Issues' }, { key: 'case', href: '#/cases', icon: 'folder-search', label: 'Cases' }];
  function tabs(k) { var n = PM().list(O.store.get()).reduce(function (m, p) { return m + p.openIssues.filter(function (i) { return i.level >= 2; }).length; }, 0); return O.m.tabbar(TABS.map(function (t) { return t.key === 'iss' ? Object.assign({ badge: n }, t) : t; }), k); }
  function isOv(ctx) { return ctx.state.session.loggedIn && ctx.persona && ctx.persona.role === 'manager'; }
  function guard(ctx, title) { return isOv(ctx) ? null : O.m.nav(title, '#/app') + O.m.body('<div class="m-card">' + ui.empty({ icon: 'log-in', title: 'For Invest Nepal senior officials', text: 'Choose the Invest Nepal senior official persona.', action: '<button class="btn btn-primary" data-open-demobar>Choose persona</button>' }) + '</div>'); }
  function projRow(p) { return '<a href="#/M15-02/' + p.id + '"><span class="tp-dot rag-' + p.rag + '"></span><span class="grow"><b>' + esc(p.name) + '</b><br><span class="text-xs text-muted">' + esc(p.district) + ' · ' + O.fmt.nprShort(p.investment) + ' · ' + esc(p.milestones[p.stage].name) + (p.slip ? ' · ' + p.slip + ' months behind' : '') + '</span></span>' + PM().ragChip(p.rag) + icon('chevron-right') + '</a>'; }

  /* ---------- Home (oversight variant of TAB-HOME) ---------- */
  var home = O.screenDef('TAB-HOME'), baseRender = home.render, baseMount = home.mount;
  home.render = function (ctx) {
    if (!isOv(ctx)) return baseRender(ctx);
    var s = ctx.state, p = ctx.persona, all = PM().list(s), st = O.data.stats;
    var watch = all.filter(function (x) { return x.rag !== 'green'; }).sort(function (a, b) { return b.slip - a.slip; });
    var icc = [].concat.apply([], all.map(function (x) { return x.openIssues.filter(function (i) { return i.level === 3; }); }));
    var tot = all.reduce(function (n, x) { return n + x.investment; }, 0), last = st.within[st.within.length - 1];
    return O.m.header('Good morning, ' + p.name.split(' ')[0], p.title, '<span class="mh-btn">' + icon('bell') + '</span>') + O.m.body(
      '<div class="tp-kpis">' + ui.kpi({ icon: 'briefcase-business', label: 'Large projects', value: String(all.length), sub: O.fmt.nprShort(tot) + ' committed' }) + ui.kpi({ icon: 'triangle-alert', label: 'At risk / off track', value: all.filter(function (x) { return x.rag === 'amber'; }).length + ' / ' + all.filter(function (x) { return x.rag === 'red'; }).length }) +
        ui.kpi({ icon: 'landmark', label: 'Issues at ICC level', value: String(icc.length) }) + ui.kpi({ icon: 'gauge', label: 'NSWIIF decisions on time', value: O.fmt.pct(last, 1), sub: 'this month', spark: st.within.slice(-8) }) + '</div>' +
      '<div class="tp-grid"><div class="m-card"><div class="row row-between"><b>Projects across Nepal</b><a class="text-sm" href="#/M15-01">Portfolio ' + icon('chevron-right', 'ic-sm') + '</a></div><div id="tp-map" style="height:300px"></div></div>' +
        '<div class="m-card"><b>NSWIIF applications decided within the time standard</b><div class="text-xs text-muted">% per month · last 12 months</div><div id="tp-trend" style="height:300px"></div></div></div>' +
      '<div class="m-section-title">Needs your attention</div><div class="m-list">' + watch.slice(0, 5).map(projRow).join('') + '</div>' +
      '<div class="m-section-title">Waiting for an ICC decision</div><div class="m-list">' + (icc.length ? icc.map(function (i) { var pr = all.find(function (x) { return x.issues.indexOf(i) > -1; }); return '<a href="#/issues"><span style="color:var(--bad)">' + icon('landmark') + '</span><span class="grow"><b>' + esc(i.title) + '</b><br><span class="text-xs text-muted">' + esc(pr ? pr.name : '') + ' · ' + esc(O.agency(i.agency).short) + ' · ' + PM().age(i.raised, s.meta.today) + ' working days open</span></span>' + icon('chevron-right') + '</a>'; }).join('') : '<div class="m-item">' + ui.empty({ icon: 'circle-check', title: 'Nothing at ICC level' }) + '</div>') + '</div>') + tabs('home');
  };
  home.mount = function (ctx, root) {
    if (!isOv(ctx)) { if (baseMount) baseMount(ctx, root); return; }
    var st = O.data.stats, ch = C().make(O.$('#tp-map', root), PM().mapOption(PM().list(O.store.get()), { size: '96%' }));
    if (ch) ch.on('click', function (x) { if (x.data && x.data.id) O.go('/M15-02/' + x.data.id); });
    C().make(O.$('#tp-trend', root), { tooltip: { trigger: 'axis', valueFormatter: function (v) { return v + '%'; } }, grid: { left: 40, right: 16, top: 16, bottom: 28 }, xAxis: { type: 'category', data: st.MONTHS, axisLabel: { interval: 1 } }, yAxis: { type: 'value', min: 50, max: 100 },
      series: [{ type: 'line', data: st.within, symbolSize: 8, lineStyle: { width: 2, color: C().PALETTE[0] }, itemStyle: { color: C().PALETTE[0] }, areaStyle: { color: 'rgba(47,108,196,.08)' } }] });
    ui.mountSparks(root);
  };

  /* ---------- M15-01 Portfolio (iPad) ---------- */
  O.screen({
    id: 'M15-01', route: '/M15-01', area: 'tablet', title: 'Portfolio', lightStatus: false,
    render: function (ctx) {
      var g = guard(ctx, 'Portfolio'); if (g) return g;
      var f = ctx.query.rag || '', all = PM().list(ctx.state), list = all.filter(function (p) { return !f || p.rag === f; });
      var seg = '<div class="tp-seg">' + [['', 'All', all.length], ['red', 'Off track'], ['amber', 'At risk'], ['green', 'On track']].map(function (x) { var n = x[0] ? all.filter(function (p) { return p.rag === x[0]; }).length : all.length; return '<a href="#/M15-01' + (x[0] ? '?rag=' + x[0] : '') + '" class="' + (f === x[0] ? 'on' : '') + '">' + x[1] + ' (' + n + ')</a>'; }).join('') + '</div>';
      return O.m.nav('Project portfolio', '#/app') + O.m.body(seg + '<div class="tp-cards">' + list.map(function (p) {
        return '<a class="m-card tp-card rag-' + p.rag + '" href="#/M15-02/' + p.id + '"><div class="row row-between"><span class="text-xs text-muted">' + p.id + ' · ' + esc(PM().sectorLabel(p.sector)) + '</span>' + PM().ragChip(p.rag) + '</div><b class="tp-title">' + esc(p.name) + '</b><span class="text-sm text-2">' + esc(p.district) + ' · ' + O.fmt.nprShort(p.investment) + ' · COD ' + O.fmt.date(p.cod) + '</span>' +
          '<div class="pm-bar mt-2"><span class="plan" style="width:' + p.planned + '%"></span><span class="act" style="width:' + p.actual + '%"></span></div><span class="text-xs text-muted">' + p.actual + '% done · plan ' + p.planned + '% · ' + p.openIssues.length + ' open issues</span></a>';
      }).join('') + '</div>') + tabs('port');
    }
  });

  /* ---------- M15-02 Project page (iPad) ---------- */
  O.screen({
    id: 'M15-02', route: '/M15-02/:id', area: 'tablet', title: 'Project', lightStatus: false,
    render: function (ctx) {
      var g = guard(ctx, 'Project'); if (g) return g;
      var s = ctx.state, p = PM().get(s, ctx.params.id), L = PM().LEVELS, agenda = PM().state(s).agenda;
      return O.m.nav(p.id, '#/M15-01') + O.m.body(
        '<div class="m-card"><div class="row row-between"><span class="text-sm text-muted">' + esc(PM().sectorLabel(p.sector)) + ' · ' + esc(p.district) + ', ' + esc(p.province) + '</span>' + PM().ragChip(p.rag) + '</div><h2 style="margin:4px 0">' + esc(p.name) + '</h2><span class="text-sm text-2">' + O.fmt.nprShort(p.investment) + ' · ' + p.foreign + '% foreign (' + esc(p.origin) + ') · ' + esc(p.route) + ' · Case manager ' + esc(p.acm) + '</span></div>' +
        '<div class="tp-kpis">' + ui.kpi({ label: 'Physical progress', value: p.actual + '%', sub: 'plan ' + p.planned + '%', icon: 'hard-hat' }) + ui.kpi({ label: 'Behind schedule', value: p.slip + ' months', icon: 'timer' }) + ui.kpi({ label: 'Expected COD', value: O.fmt.date(p.cod), icon: 'flag' }) + ui.kpi({ label: 'Open issues', value: String(p.openIssues.length), icon: 'siren' }) + '</div>' +
        '<div class="m-card"><b>Milestones: planned and actual</b><div id="tp-gantt" style="height:290px"></div></div>' +
        '<div class="m-section-title">Open issues</div>' + (p.openIssues.length ? p.openIssues.map(function (i) {
          return '<div class="m-card"><div class="row row-between"><b>' + esc(i.title) + '</b>' + ui.chip(L[i.level].short, i.level === 3 ? 'bad' : i.level === 2 ? 'warn' : 'info') + '</div><div class="text-sm text-2 mt-1">' + esc(O.agency(i.agency).name) + ' · ' + PM().age(i.raised, s.meta.today) + ' working days open · ' + esc(i.impact) + '<br>Owner: ' + esc(i.owner) + ' · due ' + O.fmt.date(i.due) + '</div><div class="row gap-2 mt-2">' +
            (i.level < 3 ? '<button class="btn btn-secondary" data-esc="' + i.id + '">' + icon('circle-arrow-up') + 'Escalate to ' + L[i.level + 1].short + '</button>' : agenda.indexOf(i.id) > -1 ? ui.chip('On ICC agenda', 'purple', 'calendar-check') : '<button class="btn btn-primary" data-agenda="' + i.id + '">' + icon('calendar-plus') + 'Put on ICC agenda</button>') + '<button class="btn btn-ghost" data-call>' + icon('phone') + 'Call agency head</button></div></div>';
        }).join('') : '<div class="m-card">' + ui.empty({ icon: 'circle-check', title: 'No open issues' }) + '</div>') +
        '<div class="m-section-title">Approvals, investment and jobs</div><div class="tp-two">' + O.pmView.approvalsCard(s, p, false) + O.pmView.jobsCard(p) + '</div>' +
        '<div class="m-section-title">Meeting notes and documents</div><div class="tp-two">' + O.pmView.notesCard(p, true) + O.pmView.docsCard(p) + '</div>') + tabs('port');
    },
    mount: function (ctx, root) {
      if (!isOv(ctx)) return;
      C().make(O.$('#tp-gantt', root), PM().ganttOption(PM().get(O.store.get(), ctx.params.id), O.store.today()));
      wireIssues(root);
      O.on(root, 'click', '[data-add-note]', function () { O.pmView.addNote(ctx.params.id); });
    }
  });

  /* ---------- Issues needing a decision (iPad) ---------- */
  O.screen({
    id: 'TAB-ISSUES', route: '/issues', area: 'tablet', title: 'Issues', lightStatus: false,
    render: function (ctx) {
      var g = guard(ctx, 'Issues'); if (g) return g;
      var s = ctx.state, L = PM().LEVELS, agenda = PM().state(s).agenda, rows = [];
      PM().list(s).forEach(function (p) { p.openIssues.forEach(function (i) { rows.push({ i: i, p: p }); }); });
      rows.sort(function (a, b) { return b.i.level - a.i.level || (a.i.raised < b.i.raised ? -1 : 1); });
      return O.m.nav('Issues by level', '#/app') + O.m.body([3, 2, 1].map(function (lv) {
        var l = rows.filter(function (r) { return r.i.level === lv; });
        return '<div class="m-section-title">' + L[lv].label + ' (' + l.length + ')</div><div class="m-list">' + (l.length ? l.map(function (r) {
          var over = PM().age(r.i.raised, s.meta.today) > L[lv].days;
          return '<div class="m-item"><span class="grow"><b>' + esc(r.i.title) + '</b><br><span class="text-xs text-muted">' + esc(r.p.name) + ' · ' + esc(O.agency(r.i.agency).short) + ' · </span><span class="text-xs ' + (over ? 'text-bad' : 'text-muted') + '">' + PM().age(r.i.raised, s.meta.today) + ' working days' + (over ? ' (past target)' : '') + '</span></span>' +
            (lv < 3 ? '<button class="btn btn-secondary btn-sm" data-esc="' + r.i.id + '">' + icon('circle-arrow-up', 'ic-sm') + L[lv + 1].short + '</button>' : agenda.indexOf(r.i.id) > -1 ? ui.chip('On agenda', 'purple') : '<button class="btn btn-primary btn-sm" data-agenda="' + r.i.id + '">' + icon('calendar-plus', 'ic-sm') + 'ICC agenda</button>') + '</div>';
        }).join('') : '<div class="m-item text-muted">None</div>') + '</div>';
      }).join('')) + tabs('iss');
    },
    mount: function (ctx, root) { wireIssues(root); }
  });

  /* ---------- Cases: universal search and the consolidated case view (brief 2 §16, reused on the iPad) ---------- */
  O.screen({
    id: 'TAB-CASES', route: '/cases', aliases: ['/cases/:id'], area: 'tablet', title: 'Cases', lightStatus: false,
    render: function (ctx) {
      var g = guard(ctx, 'Cases'); if (g) return g;
      var s = ctx.state, id = ctx.params.id, q = (ctx.query.q || '').toLowerCase();
      if (id) return O.m.nav('Case ' + id, '#/cases') + O.m.body('<div class="m-card tab-case">' + O.caseView.html(s, id, { viewer: 'tablet' }) + '</div>') + tabs('case');
      var rows = (s.cases || []).map(function (c) { var b = s.businesses.find(function (x) { return x.id === c.businessId; }) || {}; return { c: c, b: b, pend: O.caseView.pending(s, c).length }; })
        .filter(function (r) { return !q || (r.c.id + ' ' + r.b.name + ' ' + s.applications.filter(function (a) { return a.businessId === r.b.id; }).map(function (a) { return a.id; }).join(' ')).toLowerCase().indexOf(q) > -1; });
      return O.m.nav('Investor cases', '#/app') + O.m.body('<div class="m-card"><input class="input" data-tq placeholder="Search case ID, application ID or business name" value="' + esc(ctx.query.q || '') + '"></div>' +
        '<div class="m-list mt-2">' + (rows.length ? rows.map(function (r) { return '<a href="#/cases/' + r.c.id + '">' + icon('folder-open', 'ic-lg') + '<span class="grow"><b>' + esc(r.c.id) + '</b> · ' + esc(r.b.name || '') + '<br><span class="text-xs text-muted">' + esc(O.sector(r.b.sector).label) + ' · ' + r.pend + ' pending action' + (r.pend === 1 ? '' : 's') + '</span></span>' + icon('chevron-right') + '</a>'; }).join('') : '<div class="m-item text-muted">No case matches.</div>') + '</div>') + tabs('case');
    },
    mount: function (ctx, root) { var i = O.$('[data-tq]', root); if (i) i.addEventListener('change', function () { O.go('/cases' + (i.value.trim() ? '?q=' + encodeURIComponent(i.value.trim()) : '')); }); }
  });

  function wireIssues(root) {
    O.on(root, 'click', '[data-esc]', function (e, el) {
      var id = el.getAttribute('data-esc');
      O.store.update(function (s) { PM().moveIssue(s, id, 'esc', 'Escalated from the iPad'); }, { action: 'Issue escalated (iPad)', target: id });
      ui.toast('Escalated', id + ' moved up one level; the agency head is notified.', 'ok');
    });
    O.on(root, 'click', '[data-agenda]', function (e, el) { var id = el.getAttribute('data-agenda'); O.store.update(function (s) { var a = PM().state(s).agenda; if (a.indexOf(id) === -1) a.push(id); }, { action: 'Added to ICC agenda (iPad)', target: id }); ui.toast('Added to the ICC agenda', '', 'ok'); });
    O.on(root, 'click', '[data-call]', function () { ui.toast('Calling…', 'Phone numbers of agency heads are placeholders in this demo.', 'info'); });
  }
})(window.OSSC);
