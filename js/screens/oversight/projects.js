/* =====================================================================
   M15 Project monitoring (web) — large projects after approval
   M15-01 Portfolio (cards · table · map) · M15-02 Project page (Gantt,
   issues, updates) · M15-03 Investor progress update · M15-04 Issue
   escalation (ACM → NSWIIF Head → ICC/CEO) · M15-05 Review meeting pack
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, C = function () { return O.charts; }, PM = function () { return O.pm; };
  var OV = ['manager', 'admin'];
  function pct(n) { return Math.max(0, Math.min(100, n)); }
  function progress(p) { return '<div class="pm-prog"><div class="pm-bar"><span class="plan" style="width:' + pct(p.planned) + '%"></span><span class="act" style="width:' + pct(p.actual) + '%"></span></div><span class="text-xs text-muted">' + p.actual + '% done · plan ' + p.planned + '%</span></div>'; }
  function slip(p) { return p.slip ? '<span class="' + (p.slip >= 5 ? 'text-bad' : 'text-warn') + '">' + p.slip + ' months behind</span>' : '<span class="text-ok">On schedule</span>'; }
  var approvalsCard = function () { return O.pmView.approvalsCard.apply(null, arguments); }, jobsCard = function (p) { return O.pmView.jobsCard(p); }, docsCard = function (p) { return O.pmView.docsCard(p); }, notesCard = function (p, c) { return O.pmView.notesCard(p, c); }, addNote = function (id) { O.pmView.addNote(id); };

  function issuesAll(s) { var out = []; PM().list(s).forEach(function (p) { p.issues.forEach(function (i) { out.push(Object.assign({ project: p.id, projectName: p.name, rag: p.rag }, i)); }); }); return out; }

  /* ---------------- M15-01 Portfolio ---------------- */
  O.screen({
    id: 'M15-01', route: '/M15-01', area: 'manager', roles: OV, title: 'Project portfolio',
    render: function (ctx) {
      var s = ctx.state, q = ctx.query, view = q.view || 'map', all = PM().list(s);
      var list = all.filter(function (p) { return (!q.rag || p.rag === q.rag) && (!q.sector || p.sector === q.sector) && (!q.zone || p.zone === q.zone); });
      var tot = all.reduce(function (n, p) { return n + p.investment; }, 0), open = issuesAll(s).filter(function (i) { return i.status === 'open'; });
      var cnt = function (r) { return all.filter(function (p) { return p.rag === r; }).length; };
      var href = function (k, v) { var o = Object.assign({}, q); if (v) o[k] = v; else delete o[k]; var qs = Object.keys(o).map(function (x) { return x + '=' + o[x]; }).join('&'); return '#/M15-01' + (qs ? '?' + qs : ''); };
      var body;
      if (view === 'table') body = '<div class="card">' + ui.table([{ key: 'name', label: 'Project', render: function (p) { return '<b>' + esc(p.name) + '</b><div class="text-xs text-muted">' + p.id + ' · ' + esc(p.district) + ', ' + esc(p.province) + '</div>'; } },
        { key: 'sector', label: 'Sector', render: function (p) { return esc(PM().sectorLabel(p.sector)); } }, { key: 'zone', label: 'Zone', render: function (p) { return esc(p.zone); } }, { key: 'investment', label: 'Investment', num: true, render: function (p) { return O.fmt.nprShort(p.investment); } },
        { key: 'stage', label: 'Stage', render: function (p) { return esc(p.milestones[p.stage].name); } }, { key: 'actual', label: 'Progress', render: progress }, { key: 'slip', label: 'Schedule', num: true, render: slip },
        { key: 'issues', label: 'Open issues', num: true, render: function (p) { return String(p.openIssues.length); } }, { key: 'rag', label: 'Status', render: function (p) { return PM().ragChip(p.rag); } }], list, { rowLink: function (p) { return '#/M15-02/' + p.id; } }) + '</div>';
      else if (view === 'map') body = '<div class="dash-grid-2">' + C().card('pm-map', 'Where the projects are', 'Circle size = investment · colour = status · click a project', null, { h: 460 }) +
        '<div class="card"><div class="card-head"><h4>Projects shown</h4></div><div class="card-body col gap-2" style="max-height:460px;overflow:auto">' + list.map(function (p) { return '<a class="note-row" href="#/M15-02/' + p.id + '"><span class="grow"><b>' + esc(p.name) + '</b><br><span class="text-xs text-muted">' + esc(p.district) + ' · ' + O.fmt.nprShort(p.investment) + '</span></span>' + PM().ragChip(p.rag) + '</a>'; }).join('') + '</div></div></div>';
      else body = '<div class="pm-cards">' + list.map(function (p) {
        return '<a class="card pm-card rag-' + p.rag + '" href="#/M15-02/' + p.id + '"><div class="row row-between"><span class="text-xs text-muted">' + p.id + ' · ' + esc(PM().sectorLabel(p.sector)) + '</span>' + PM().ragChip(p.rag) + '</div><h4>' + esc(p.name) + '</h4><div class="text-sm text-muted">' + icon('map-pin', 'ic-sm') + ' ' + esc(p.district) + ', ' + esc(p.province) + ' · ' + O.fmt.nprShort(p.investment) + ' · ' + p.foreign + '% foreign</div>' +
          progress(p) + '<div class="row row-between text-xs mt-2"><span>' + esc(p.milestones[p.stage].name) + ' · ' + slip(p) + '</span><span>' + icon('flag', 'ic-sm') + ' ' + p.openIssues.length + ' open issue' + (p.openIssues.length === 1 ? '' : 's') + '</span></div></a>';
      }).join('') + '</div>';
      return O.shell.wsHead('Project portfolio', 'Large approved projects tracked from PDA/PIA to commercial operation. Figures are illustrative.', '<a class="btn btn-secondary" href="#/M15-05">' + icon('presentation') + 'Review meeting pack</a><a class="btn btn-primary" href="#/M15-04">' + icon('siren') + 'Issue escalation</a>', [{ label: 'Oversight', href: '#/M17-01' }, { label: 'Project portfolio' }]) +
        '<div class="kpi-row">' + ui.kpi({ label: 'Projects', value: String(all.length), icon: 'briefcase-business', sub: 'above NPR 6 bn each' }) + ui.kpi({ label: 'Committed investment', value: O.fmt.nprShort(tot), icon: 'banknote' }) +
          ui.kpi({ label: 'On track', value: String(cnt('green')), icon: 'circle-check' }) + ui.kpi({ label: 'At risk / off track', value: cnt('amber') + ' / ' + cnt('red'), icon: 'triangle-alert' }) + ui.kpi({ label: 'Open issues', value: String(open.length), sub: open.filter(function (i) { return i.level === 3; }).length + ' at ICC level', icon: 'siren' }) + '</div>' +
        '<div class="card card-pad row row-wrap gap-2 mt-4 pm-filters"><div class="row gap-2">' + ui.tabs([{ key: 'cards', label: 'Cards', icon: 'layout-grid' }, { key: 'table', label: 'Table', icon: 'table' }, { key: 'map', label: 'Map', icon: 'map' }], view).replace(/data-tab="([a-z]+)"/g, function (m, v) { return 'data-href="' + href('view', v) + '"'; }) + '</div><span class="grow"></span>' +
          [['', 'All'], ['green', 'On track'], ['amber', 'At risk'], ['red', 'Off track']].map(function (r) { return '<a class="chip ' + ((q.rag || '') === r[0] ? 'chip-info' : 'chip-outline') + '" href="' + href('rag', r[0]) + '">' + r[1] + '</a>'; }).join('') +
          '<select class="select" style="width:auto" data-sector><option value="">All sectors</option>' + all.map(function (p) { return p.sector; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (v) { return '<option value="' + v + '"' + (q.sector === v ? ' selected' : '') + '>' + esc(PM().sectorLabel(v)) + '</option>'; }).join('') + '</select>' +
          '<select class="select" style="width:auto" data-zone><option value="">All zones</option>' + all.map(function (p) { return p.zone; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (v) { return '<option' + (q.zone === v ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select></div>' +
        '<div class="mt-4">' + (list.length ? body : ui.empty({ icon: 'search-x', title: 'No projects match' })) + '</div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'change', '[data-zone]', function (e, el) { var o = Object.assign({}, ctx.query); if (el.value) o.zone = encodeURIComponent(el.value); else delete o.zone; O.go('/M15-01?' + Object.keys(o).map(function (k) { return k + '=' + o[k]; }).join('&')); });
      O.on(root, 'change', '[data-sector]', function (e, el) { var o = Object.assign({}, ctx.query); if (el.value) o.sector = el.value; else delete o.sector; O.go('/M15-01?' + Object.keys(o).map(function (k) { return k + '=' + o[k]; }).join('&')); });
      if ((ctx.query.view || 'map') === 'map') {
        var q = ctx.query, list = PM().list(O.store.get()).filter(function (p) { return (!q.rag || p.rag === q.rag) && (!q.sector || p.sector === q.sector) && (!q.zone || p.zone === q.zone); });
        var ch = C().make('#pm-map', PM().mapOption(list));
        if (ch) ch.on('click', function (x) { if (x.data && x.data.id) O.go('/M15-02/' + x.data.id); });
      }
    }
  });

  /* ---------------- M15-02 Project page ---------------- */
  O.screen({
    id: 'M15-02', route: '/M15-02/:id', aliases: ['/M15-02'], area: 'manager', roles: OV.concat(['investor']), title: 'Project page',
    render: function (ctx) {
      var s = ctx.state, p = PM().get(s, ctx.params.id || ctx.params.rest), inv = ctx.persona && ctx.persona.role === 'investor', L = PM().LEVELS;
      var up = p.lastUpdate;
      var issueRow = function (i) { return '<div class="ticket"><div class="row row-between"><span><b>' + esc(i.title) + '</b><br><span class="text-xs text-muted">' + i.id + ' · ' + esc(O.agency(i.agency).short) + ' · raised ' + O.fmt.date(i.raised) + ' · ' + PM().age(i.raised, s.meta.today) + ' working days old</span><br><span class="text-xs">' + icon('user-round', 'ic-sm') + ' Owner: ' + esc(i.owner) + ' · ' + icon('calendar', 'ic-sm') + ' due ' + O.fmt.date(i.due) + (i.status === 'open' && i.due < s.meta.today ? ' <b class="text-bad">overdue</b>' : '') + '</span></span>' + (i.status === 'open' ? ui.chip(L[i.level].short, i.level === 3 ? 'bad' : i.level === 2 ? 'warn' : 'info', 'circle-arrow-up') : ui.chip('Resolved', 'ok', 'check')) + '</div><p class="text-sm mt-1 mb-0">' + icon('zap', 'ic-sm') + ' ' + esc(i.impact) + '</p></div>'; };
      return O.shell.wsHead(p.name, p.id + ' · ' + esc(PM().sectorLabel(p.sector)) + ' · ' + esc(p.district) + ', ' + esc(p.province), inv ? '<a class="btn btn-primary" href="#/M15-03">' + icon('file-up') + 'Submit progress update</a>' : '<a class="btn btn-secondary" href="#/M15-05?p=' + p.id + '">' + icon('presentation') + 'One-pager</a><a class="btn btn-primary" href="#/M15-04?p=' + p.id + '">' + icon('siren') + 'Issues and escalation</a>', inv ? [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'My project' }] : [{ label: 'Project portfolio', href: '#/M15-01' }, { label: p.id }]) +
        '<div class="kpi-row">' + ui.kpi({ label: 'Status', value: PM().RAG[p.rag][0], icon: 'activity' }) + ui.kpi({ label: 'Physical progress', value: p.actual + '%', sub: 'planned ' + p.planned + '%', icon: 'hard-hat' }) + ui.kpi({ label: 'Investment', value: O.fmt.nprShort(p.investment), sub: p.foreign + '% foreign · ' + esc(p.origin), icon: 'banknote' }) +
          ui.kpi({ label: 'Expected COD', value: O.fmt.date(p.cod), sub: p.slip ? p.slip + ' months later than planned' : 'as planned', icon: 'flag' }) + ui.kpi({ label: 'Open issues', value: String(p.openIssues.length), icon: 'siren' }) + '</div>' +
        '<div class="grid mt-4" style="grid-template-columns:minmax(0,1.8fr) minmax(280px,1fr);align-items:start"><div class="col gap-4">' +
          C().card('pm-gantt', 'Milestones: planned and actual', 'Faded bars are forecasts · dashed line is today', C().simpleTable(['Milestone', 'Planned', 'Actual / forecast'], p.milestones.map(function (m) { return [m.name, O.fmt.date(m.ps) + ' – ' + O.fmt.date(m.pe), (m.as ? O.fmt.date(m.as) : '—') + ' – ' + O.fmt.date(m.ae || m.fe) + (m.ae ? '' : ' (forecast)')]; })), { h: 300 }) +
          approvalsCard(s, p, inv) +
          '<div class="card"><div class="card-head"><h4>' + icon('siren') + ' Issues log</h4>' + ui.chip(p.openIssues.length + ' open', p.openIssues.length ? 'warn' : 'ok') + '</div><div class="card-body col gap-2">' + (p.issues.length ? p.issues.map(issueRow).join('') : '<p class="text-muted mb-0">No issues logged.</p>') + '</div></div>' +
          notesCard(p, !inv) + '</div>' +
        '<div class="col gap-4"><div class="card card-pad"><h4>Project facts</h4><dl class="kv"><dt>Location</dt><dd>' + esc(p.district) + ', ' + esc(p.province) + '</dd><dt>Zone</dt><dd>' + esc(p.zone) + '</dd><dt>Route</dt><dd>' + esc(p.route) + '</dd><dt>Investor origin</dt><dd>' + esc(p.origin) + '</dd><dt>Stage</dt><dd>' + esc(p.milestones[p.stage].name) + '</dd><dt>Case manager</dt><dd>' + esc(p.acm) + '</dd>' + (p.biz ? '<dt>Company</dt><dd>' + esc((s.businesses.find(function (b) { return b.id === p.biz; }) || {}).name || '') + '</dd>' : '') + '</dl></div>' + jobsCard(p) +
          '<div class="card"><div class="card-head"><h4>' + icon('file-up') + ' Progress updates from the investor</h4></div><div class="card-body">' + (p.updates.length ? '<ul class="timeline">' + p.updates.map(function (u) { return '<li class="done"><span class="tl-dot"></span><div class="tl-title">' + esc(u.month) + ' — ' + u.physical + '% physical, ' + O.fmt.nprShort(u.spent) + ' spent' + (u.jobs != null ? ', ' + O.fmt.num(u.jobs) + ' jobs' : '') + '</div><div class="tl-meta">' + esc(u.note || '') + (u.pending ? '<br>Pending: ' + esc(u.pending) : '') + (u.issue ? '<br>Issue raised: ' + esc(u.issue) : '') + (u.photos ? ' · ' + u.photos + ' site photos' : '') + '</div></li>'; }).join('') + '</ul>' :
            '<p class="text-sm text-muted mb-0">Monthly updates appear here. Last update: ' + O.fmt.date('2026-10-31') + ' (seeded).</p>') + '</div></div>' + docsCard(p) + '</div></div>';
    },
    mount: function (ctx, root) {
      var p = PM().get(O.store.get(), ctx.params.id || ctx.params.rest); C().make('#pm-gantt', PM().ganttOption(p, O.store.today()));
      O.on(root, 'click', '[data-add-note]', function () { addNote(p.id); });
    }
  });

  /* ---------------- M15-03 Investor progress update ---------------- */
  O.screen({
    id: 'M15-03', route: '/M15-03', area: 'investor', roles: ['investor'], title: 'Progress update', keep: true,
    render: function (ctx) {
      var s = ctx.state, b = O.business(), p = PM().list(s).find(function (x) { return x.biz === b.id; });
      if (!p) return O.shell.wsHead('Progress update', esc(b.name)) + ui.empty({ icon: 'briefcase-business', title: 'No monitored project', text: 'Monthly progress reports are needed for projects approved through the Invest Nepal NSWIIF (above NPR 6 billion).' });
      var cur = p.milestones[p.stage];
      return O.shell.wsHead('Monthly progress update', esc(p.name) + ' — takes about 5 minutes. Your case manager and the Invest Nepal monitoring team see it at once.', '<a class="btn btn-secondary" href="#/M15-02/' + p.id + '">' + icon('eye') + 'View my project page</a>', [{ label: 'Aftercare', href: '#/M14-07' }, { label: 'Progress update' }]) +
        '<div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr);align-items:start"><div class="card card-pad"><div class="grid grid-3"><div class="field"><label>Reporting month</label><select class="select" data-mo><option>November 2026</option><option>October 2026</option></select></div>' +
          '<div class="field"><label>Physical progress (%)</label><input class="input" type="number" min="0" max="100" data-ph value="' + Math.min(100, p.actual + 2) + '"><span class="help">Last reported: ' + p.actual + '%</span></div><div class="field"><label>Money spent to date (NPR)</label><input class="input" type="number" data-sp value="' + p.spent + '"></div></div>' +
          '<div class="grid grid-3"><div class="field"><label>Jobs created to date</label><input class="input" type="number" min="0" data-jobs value="' + p.jobsRealised + '"><span class="help">Planned: ' + O.fmt.num(p.jobsPlanned) + '</span></div></div>' +
          '<h5>Milestones</h5>' + p.milestones.map(function (m, i) { return '<div class="row row-between note-row"><span>' + (m.state === 'done' ? icon('circle-check', 'ic-sm') : m.state === 'current' ? icon('loader', 'ic-sm') : icon('circle', 'ic-sm')) + ' ' + esc(m.name) + '</span>' + (m.state === 'current' ? '<select class="select" style="width:auto" data-ms><option>On track</option><option>Delayed</option><option>Completed this month</option></select>' : '<span class="text-xs text-muted">' + (m.state === 'done' ? 'Completed ' + O.fmt.date(m.ae) : 'Planned ' + O.fmt.date(m.ps)) + '</span>') + '</div>'; }).join('') +
          '<div class="field mt-4"><label>What happened this month?</label><textarea class="textarea" rows="3" data-note>' + esc(cur.name) + ' continued. ' + (p.openIssues[0] ? 'Still waiting on: ' + p.openIssues[0].title + '.' : 'No blocking issues.') + '</textarea></div>' +
          '<div class="field"><label>Pending jobs and items</label><textarea class="textarea" rows="2" data-pend placeholder="Work or deliverables still pending, e.g. turbine delivery, grid connection test">' + esc(p.lastUpdate && p.lastUpdate.pending || '') + '</textarea></div>' +
          '<div class="field"><label>Issues — anything blocking you that needs government help?</label><input class="input" data-blk placeholder="Optional — creates an issue for your case manager"></div>' +
          '<div class="field"><label>Progress report</label><label class="check"><input type="checkbox" data-rep checked><span>Attach the monthly progress report (PDF) — added to the project documents</span></label></div>' +
          '<div class="field"><label>Site photos</label><button class="btn btn-secondary btn-sm" data-ph-up>' + icon('camera', 'ic-sm') + 'Add photos</button> <span class="text-sm text-muted" data-phn>No photos yet</span></div>' +
          '<button class="btn btn-primary" data-submit>' + icon('send') + 'Submit update</button></div>' +
        '<div class="col gap-4"><div class="card card-pad"><h5>Your schedule</h5>' + progress(p) + '<dl class="kv mt-2"><dt>Status</dt><dd>' + PM().ragChip(p.rag) + '</dd><dt>Expected COD</dt><dd>' + O.fmt.date(p.cod) + '</dd><dt>Case manager</dt><dd>' + esc(p.acm) + '</dd></dl></div>' + ui.alert('info', 'Why we ask', 'Progress updates are a condition of the PDA/PIA and let the NSWIIF remove blockages early, before they delay your schedule.') + '</div></div>';
    },
    mount: function (ctx, root) {
      var photos = 0;
      O.on(root, 'click', '[data-ph-up]', function () { photos += 3; O.$('[data-phn]', root).textContent = photos + ' photos added (geotagged)'; });
      O.on(root, 'click', '[data-submit]', function () {
        var s0 = O.store.get(), b = O.business(), p = PM().list(s0).find(function (x) { return x.biz === b.id; }), blk = O.$('[data-blk]', root).value.trim();
        O.simulate({ system: 'agency', title: 'Submitting progress update', subtitle: 'NSWIIF project monitoring', steps: ['Saving update and photos…', 'Notifying your case manager and Invest Nepal…'], result: 'Update received' }).then(function () {
          O.store.update(function (s) {
            var st = PM().state(s);
            var month = O.$('[data-mo]', root).value;
            st.updates.unshift({ project: p.id, month: month, physical: +O.$('[data-ph]', root).value, spent: +O.$('[data-sp]', root).value, jobs: +O.$('[data-jobs]', root).value, pending: O.$('[data-pend]', root).value.trim(), issue: blk, note: O.$('[data-note]', root).value, photos: photos, at: O.store.now() });
            if (O.$('[data-rep]', root).checked) st.docs.unshift({ project: p.id, title: 'Progress report — ' + month, kind: 'Progress report', date: s.meta.today, fromUpdate: true });
            if (blk) st.issues.push({ id: 'IS-2' + (100 + st.issues.length), project: p.id, title: blk, agency: 'OIBN', level: 1, raised: s.meta.today, impact: 'Reported by the investor in the monthly update', status: 'open' });
            O.notify.add(s, { to: 'u-case', type: 'info', title: 'Progress update: ' + p.name, body: O.$('[data-mo]', root).value + ' — ' + O.$('[data-ph]', root).value + '% physical progress' + (blk ? '; new issue raised' : ''), link: '#/M15-02/' + p.id });
          }, { action: 'Project progress update submitted', target: p.id });
          O.go('/M15-02/' + p.id);
        });
      });
    }
  });

  /* ---------------- M15-04 Issue escalation (brief 2 §21) ----------------
     Three tabs for the SoP Annex 8 ladder — L1 Case Manager · L2 NSWIIF Head (IPF Joint Secretary) ·
     L3 ICC chaired by the CEO — each a row-wise register with search, filters and sorting. The history is
     kept when an issue moves up. Ripples show the issues the signed-in stakeholder must act on. */
  var LVL = { 1: 'L1 · Case Manager', 2: 'L2 · NSWIIF Head (IPF Joint Secretary)', 3: 'L3 · ICC chaired by the CEO' };
  function escRows(s, p) {
    var rows = O.pm.allIssues(s);
    if (p.role === 'casemanager') { var mine = O.engine.casesFor(s, p).map(function (c) { return c.id; }); rows = rows.filter(function (r) { return r.caseId && mine.indexOf(r.caseId) > -1; }); }
    return rows;
  }
  O.screen({
    id: 'M15-04', route: '/M15-04', area: 'manager', roles: OV.concat(['casemanager']), title: 'Issue escalation',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, q = ctx.query, cm = p.role === 'casemanager', lvl = +(q.lvl || (cm ? 1 : 2)), all = escRows(s, p), L = PM().LEVELS;
      var term = (q.q || '').toLowerCase(), stf = q.st || 'open';
      var rows = all.filter(function (r) { return r.level === lvl && (stf === 'all' || (stf === 'open' ? r.status === 'open' : r.status !== 'open')) && (!q.sec || r.sector === q.sec) && (!term || (r.id + ' ' + (r.caseId || '') + ' ' + r.business + ' ' + r.title + ' ' + r.agencyShort).toLowerCase().indexOf(term) > -1); });
      var openAt = function (n) { return all.filter(function (r) { return r.level === n && r.status === 'open'; }).length; };
      var secs = all.map(function (r) { return r.sector; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
      var canAct = function (r) { return r.status === 'open' && (cm ? r.level === 1 : r.level >= 1); };
      return O.shell.wsHead('Issue escalation', 'Blockages on investor cases and projects by escalation level (SoP Annex 8). ' + (cm ? 'You handle L1 for your cases and escalate to the NSWIIF Head when needed.' : 'The NSWIIF Head handles L2; L3 goes to the ICC chaired by the CEO.'), null, [{ label: cm ? 'Case Manager' : 'Project portfolio', href: cm ? '#/cm' : '#/M15-01' }, { label: 'Issue escalation' }]) +
        '<div class="tabs mb-2">' + [1, 2, 3].map(function (n) { return '<a href="#/M15-04?lvl=' + n + '" class="' + (lvl === n ? 'active' : '') + '">' + LVL[n] + ' <span class="cv-n">' + openAt(n) + ' open</span>' + (O.tasks.list(s, p).some(function (t) { return t.module === 'escalation' && t.level === n; }) ? O.ui.ripple() : '') + '</a>'; }).join('') + '</div>' +
        '<div class="card card-pad md-bar"><input class="input" data-eq placeholder="Search reference, case, business, issue or agency…" value="' + esc(q.q || '') + '"><select class="select" data-ef="st" style="width:auto"><option value="open"' + (stf === 'open' ? ' selected' : '') + '>Open</option><option value="closed"' + (stf === 'closed' ? ' selected' : '') + '>Resolved</option><option value="all"' + (stf === 'all' ? ' selected' : '') + '>All</option></select>' +
          '<select class="select" data-ef="sec" style="width:auto"><option value="">All sectors</option>' + secs.map(function (x) { return '<option value="' + x + '"' + (q.sec === x ? ' selected' : '') + '>' + esc(O.sector(x).label) + '</option>'; }).join('') + '</select><span class="grow"></span><span class="text-xs text-muted">Target at this level: resolve within ' + L[lvl].days + ' working days</span></div>' +
        '<div class="card mt-2">' + ui.table([
          { key: 'id', label: 'Reference', render: function (r) { return O.ui.rippleFor(r.id) + '<b>' + esc(r.id) + '</b>' + (r.source === 'aftercare' ? '<div class="text-xs text-muted">from ' + esc(r.ref) + '</div>' : ''); } },
          { key: 'caseId', label: 'Case', render: function (r) { return r.caseId ? (cm ? esc(r.caseId) : '<a href="#/case/' + r.caseId + '">' + esc(r.caseId) + '</a>') : (r.project ? '<a href="#/M15-02/' + r.project + '">' + esc(r.project) + '</a>' : '—'); } },
          { key: 'business', label: 'Business / project', render: function (r) { return esc(r.business); } }, { key: 'sector', label: 'Sector', render: function (r) { return r.sector ? '<span class="sector-tag">' + esc(O.sector(r.sector).label) + '</span>' : '—'; } },
          { key: 'title', label: 'Issue', render: function (r) { return '<b>' + esc(r.title) + '</b><div class="text-xs text-muted">' + esc(r.agencyShort) + ' · ' + esc(r.impact || '') + '</div>'; } },
          { key: 'resp', label: 'Responsible', render: function (r) { return esc(r.responsible); } }, { key: 'raised', label: 'Escalated on', render: function (r) { return O.fmt.date(r.escalatedOn || r.raised); } },
          { key: 'age', label: 'Pending', num: true, render: function (r) { var d = PM().age(r.escalatedOn || r.raised, s.meta.today); return r.status === 'open' ? '<span class="' + (d > L[lvl].days ? 'text-bad' : '') + '">' + d + ' wd</span>' : '—'; } },
          { key: 'status', label: 'Status', render: function (r) { return r.status === 'open' ? ui.chip(r.onAgenda ? 'On ICC agenda' : 'Open', r.onAgenda ? 'purple' : 'warn') : ui.chip('Resolved', 'ok'); } },
          { key: 'a', label: '', sort: false, render: function (r) { if (!canAct(r)) return '<button class="btn btn-ghost btn-sm" data-ehist="' + r.id + '">History</button>'; return '<div class="row gap-1 row-wrap">' + (r.level < 3 && !(cm && r.level !== 1) ? '<button class="btn btn-secondary btn-sm" data-eesc="' + r.id + '">' + icon('circle-arrow-up', 'ic-sm') + 'Escalate to L' + (r.level + 1) + '</button>' : '') + (r.level === 3 && !r.onAgenda && !cm ? '<button class="btn btn-secondary btn-sm" data-eag="' + r.id + '">' + icon('calendar-plus', 'ic-sm') + 'Add to ICC agenda</button>' : '') + '<button class="btn btn-ghost btn-sm" data-eres="' + r.id + '">' + icon('check', 'ic-sm') + 'Resolve</button><button class="btn btn-ghost btn-sm" data-ehist="' + r.id + '">History</button></div>'; } }],
          rows, { emptyTitle: 'No ' + (stf === 'open' ? 'open ' : '') + 'issues at ' + LVL[lvl], empty: 'Change the tab, status or search.' }) + '</div>';
    },
    mount: function (ctx, root) {
      var go = function () { var parts = ['lvl=' + (ctx.query.lvl || (ctx.persona.role === 'casemanager' ? 1 : 2))]; var t = O.$('[data-eq]', root).value.trim(); if (t) parts.push('q=' + encodeURIComponent(t)); O.$$('[data-ef]', root).forEach(function (el) { if (el.value) parts.push(el.getAttribute('data-ef') + '=' + el.value); }); O.go('/M15-04?' + parts.join('&')); };
      O.$('[data-eq]', root).addEventListener('change', go); O.on(root, 'change', '[data-ef]', go);
      function act(id, kind) {
        var r = O.pm.allIssues(O.store.get()).find(function (x) { return x.id === id; });
        var m = ui.modal({ title: { esc: 'Escalate ' + id + ' to L' + (r.level + 1), res: 'Resolve ' + id, ag: 'Add ' + id + ' to the ICC agenda' }[kind], body: '<p class="text-sm"><b>' + esc(r.title) + '</b> · ' + esc(r.business) + '</p><div class="field"><label>Note <span class="req">*</span></label><textarea class="textarea" rows="3" data-en></textarea></div>', foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-eok>Confirm</button>' });
        O.on(m.el, 'click', '[data-eok]', function () {
          var n = O.$('[data-en]', m.el).value.trim(); if (n.length < 3) { ui.toast('Add a note', '', 'warn'); return; }
          O.store.update(function (s) { O.pm.moveIssue(s, id, kind, n); }, { action: { esc: 'Issue escalated', res: 'Issue resolved', ag: 'Added to ICC agenda' }[kind], target: id });
          m.close(); ui.toast('Saved', 'History kept on the issue.', 'ok'); O.router.refresh();
        });
      }
      O.on(root, 'click', '[data-eesc]', function (e, el) { act(el.getAttribute('data-eesc'), 'esc'); });
      O.on(root, 'click', '[data-eres]', function (e, el) { act(el.getAttribute('data-eres'), 'res'); });
      O.on(root, 'click', '[data-eag]', function (e, el) { act(el.getAttribute('data-eag'), 'ag'); });
      O.on(root, 'click', '[data-ehist]', function (e, el) {
        var r = O.pm.allIssues(O.store.get()).find(function (x) { return x.id === el.getAttribute('data-ehist'); });
        ui.modal({ title: 'History — ' + r.id, body: '<p class="text-sm"><b>' + esc(r.title) + '</b></p><ul class="timeline">' + r.history.map(function (h) { return '<li class="done"><span class="tl-dot"></span><div class="tl-title">' + esc(h.text) + '</div><div class="tl-meta">' + O.fmt.date(String(h.at).slice(0, 10)) + (h.by ? ' · ' + esc(((O.store.get().users.find(function (u) { return u.id === h.by; })) || {}).name || h.by) : '') + '</div></li>'; }).join('') + '</ul>', foot: '<button class="btn btn-primary" data-close>Close</button>' });
      });
    }
  });

  /* ---------------- M15-05 Review meeting pack ---------------- */
  O.screen({
    id: 'M15-05', route: '/M15-05', area: 'manager', roles: OV, title: 'Review meeting pack',
    render: function (ctx) {
      var s = ctx.state, all = PM().list(s), focus = ctx.query.p, st = PM().state(s);
      var watch = all.filter(function (p) { return focus ? p.id === focus : p.rag !== 'green'; }).sort(function (a, b) { return b.slip - a.slip; });
      var dec = issuesAll(s).filter(function (i) { return i.status === 'open' && (i.level === 3 || st.agenda.indexOf(i.id) > -1); });
      var meet = O.clock.addWorkingDays(s.meta.today, 8), tot = all.reduce(function (n, p) { return n + p.investment; }, 0);
      return O.shell.wsHead(focus ? 'Project one-pager' : 'Quarterly project review — ICC', focus ? 'Printable summary for the review meeting.' : 'Prepared automatically for the Inter-agency Coordination Committee (ICC, chaired by the CEO) on ' + O.fmt.date(meet) + '. Items beyond Invest Nepal go to the Monitoring and Facilitation Committee (MFC, chaired by the Minister of Finance).', '<button class="btn btn-primary" onclick="window.print()">' + icon('download') + 'Download PDF</button>', [{ label: 'Project portfolio', href: '#/M15-01' }, { label: focus ? 'One-pager' : 'Meeting pack' }]) +
        '<div class="pack">' + (focus ? '' : '<section class="card card-pad pack-cover"><img src="assets/emblem.png" alt=""><div><div class="text-sm text-muted">Invest Nepal · National Single Window for Industry and Investment Facilitation</div><h2 class="mb-0">Quarterly project review — ICC meeting</h2><div class="text-sm">' + O.fmt.date(meet) + ' · Chair: Chief Executive Officer · Prepared ' + O.fmt.date(s.meta.today) + '</div></div></section>' +
          '<section class="card card-pad"><h4>1. Portfolio at a glance</h4><div class="pack-kpis"><span><b>' + all.length + '</b> projects</span><span><b>' + O.fmt.nprShort(tot) + '</b> committed</span><span><b>' + all.filter(function (p) { return p.rag === 'green'; }).length + '</b> on track</span><span><b>' + all.filter(function (p) { return p.rag === 'amber'; }).length + '</b> at risk</span><span><b>' + all.filter(function (p) { return p.rag === 'red'; }).length + '</b> off track</span></div>' +
            '<div class="dash-grid-2 mt-2"><div><div class="chart" id="pk-rag" style="height:220px"></div></div><div class="table-wrap"><table class="table"><thead><tr><th>Project</th><th class="num">Progress</th><th class="num">Behind</th><th>Status</th></tr></thead><tbody>' + all.slice().sort(function (a, b) { return b.slip - a.slip; }).map(function (p) { return '<tr><td>' + esc(p.name) + '</td><td class="num">' + p.actual + '%</td><td class="num">' + p.slip + ' mo</td><td>' + PM().ragChip(p.rag) + '</td></tr>'; }).join('') + '</tbody></table></div></div></section>' +
          '<section class="card card-pad"><h4>2. Decisions needed from the ICC</h4>' + (dec.length ? '<ol class="pack-dec">' + dec.map(function (i) { return '<li><b>' + esc(i.title) + '</b> — ' + esc(i.projectName) + ' (' + esc(O.agency(i.agency).name) + ')<br><span class="text-sm">Impact: ' + esc(i.impact) + '. Open ' + PM().age(i.raised, s.meta.today) + ' working days.</span><br><span class="text-sm text-muted">Proposed decision: direct ' + esc(O.agency(i.agency).short) + ' to decide within 10 working days; NSWIIF Head to report back.</span></li>'; }).join('') + '</ol>' : '<p class="text-muted">No issues at ICC level.</p>') + '</section>') +
          (focus ? '' : '<section class="card card-pad"><h4>3. Items to escalate to the MFC</h4>' + (function () { var m = issuesAll(s).filter(function (i) { return i.status === 'open' && i.level === 3 && PM().age(i.raised, s.meta.today) > 30; }); return m.length ? '<ul>' + m.map(function (i) { return '<li><b>' + esc(i.title) + '</b> — ' + esc(i.projectName) + '. Open ' + PM().age(i.raised, s.meta.today) + ' working days at ICC level; needs decisions from ' + esc(O.agency(i.agency).name) + ' or the ministry.</li>'; }).join('') + '</ul>' : '<p class="text-muted mb-0">None — all ICC items are within 30 working days.</p>'; })() + '</section>' +
          '<section class="card card-pad"><h4>4. Quarterly performance reports (QPR)</h4><div class="table-wrap"><table class="table"><thead><tr><th>Project</th><th>Last QPR</th><th>Status</th></tr></thead><tbody>' + all.map(function (p, i) { var up = p.updates[0], late = !up && i % 4 === 1; return '<tr><td>' + esc(p.name) + '</td><td>' + (up ? esc(up.month) : 'October 2026') + '</td><td>' + (late ? ui.chip('Overdue', 'bad') : ui.chip('Received', 'ok')) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="text-xs text-muted mb-0">Projects submit QPRs quarterly and an annual project compliance report (IBN Master Manual §10.3).</p></section>') +
        '<section class="card card-pad"><h4>' + (focus ? '' : '5. ') + 'Project one-pagers</h4>' + watch.map(function (p) {
            return '<div class="pack-proj"><div class="row row-between"><b>' + esc(p.name) + '</b>' + PM().ragChip(p.rag) + '</div><div class="text-sm text-muted">' + p.id + ' · ' + esc(p.district) + ' · ' + O.fmt.nprShort(p.investment) + ' · ' + esc(p.route) + ' · ACM ' + esc(p.acm) + '</div>' + progress(p) +
              '<div class="grid grid-2 mt-2"><div><h6>Milestones</h6>' + p.milestones.map(function (m) { return '<div class="text-sm">' + (m.state === 'done' ? '✓' : m.state === 'current' ? '▸' : '○') + ' ' + esc(m.name) + ' — ' + O.fmt.date(m.ae || m.fe) + (m.ae ? '' : ' (forecast)') + '</div>'; }).join('') + '</div><div><h6>Open issues</h6>' + (p.openIssues.length ? p.openIssues.map(function (i) { return '<div class="text-sm">• ' + esc(i.title) + ' <span class="text-muted">(' + PM().LEVELS[i.level].short + ')</span></div>'; }).join('') : '<div class="text-sm text-muted">None</div>') + '</div></div></div>';
          }).join('') + '</section>' + (focus ? '' : '<section class="card card-pad"><h4>Sign-off</h4><div class="pack-sign"><div><b>Prepared by</b><br>IPF and PDM Directorates</div><div><b>Reviewed by</b><br>Joint Secretary, IPF Directorate</div><div><b>Approved by</b><br>Chief Executive Officer</div></div><p class="text-xs text-muted mt-2 mb-0">Sign-off chain assumed for the demonstration.</p></section>') + '</div>';
    },
    mount: function (ctx, root) {
      if (!O.$('#pk-rag', root)) return;
      var all = PM().list(O.store.get()), S = C().STATUS, R = PM().RAG;
      C().make('#pk-rag', { tooltip: { trigger: 'item', formatter: '{b}: {c} projects ({d}%)' }, legend: { bottom: 0 }, series: [{ type: 'pie', radius: ['48%', '74%'], center: ['50%', '45%'], label: { formatter: '{c}', color: C().INK }, itemStyle: { borderColor: '#fff', borderWidth: 2 },
        data: ['green', 'amber', 'red'].map(function (r) { return { name: R[r][0], value: all.filter(function (p) { return p.rag === r; }).length, itemStyle: { color: S[R[r][2]] } }; }) }] });
    }
  });
})(window.OSSC);
