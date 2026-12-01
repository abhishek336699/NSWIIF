/* =====================================================================
   Case Manager workspace (brief 2 §10–11)
   CM-01 #/cm               dashboard of assigned cases and pending work
   CM-02 #/cm/cases         case selection (search, sort, filters, ripples)
   CM-03 #/cm/case          consolidated overview of the ACTIVE case
   CM-04 #/cm/aftercare     assigned aftercare requests; /:id detail
   CM-05 #/cm/history       activity history (assisted actions)
   The Case Manager keeps their own identity: actions are recorded as
   assisted, on behalf of the investor, never as the investor. They see
   only the cases assigned to them and have no approval powers.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var R = ['casemanager'];
  function head(title, lead, crumbs) { return O.shell.wsHead(title, lead, null, [{ label: 'Case Manager', href: '#/cm' }].concat(crumbs || [{ label: title }])); }
  function myCases(s, p) { return E().casesFor(s, p); }
  function caseStats(s, p, c) {
    var b = E().caseBusiness(s, c), apps = s.applications.filter(function (a) { return a.businessId === c.businessId && a.status !== 'draft'; });
    var open = apps.filter(function (a) { return O.workflow.isOpen(a.status); }), ac = E().ac.list(s).filter(function (t) { return t.biz === c.businessId; });
    var tasks = O.tasks.find(s, p, c.id);
    return { b: b, inv: E().caseInvestor(s, c), apps: apps, open: open, q: apps.filter(function (a) { return a.status === 'query'; }), ac: ac, acOpen: ac.filter(function (t) { return ['resolved'].indexOf(t.status) === -1; }), tasks: tasks };
  }
  function selectCase(id) {
    O.store.update(function (s) { var c = (s.cases || []).find(function (x) { return x.id === id; }); s.session.activeCase = id; if (c) s.session.businessId = c.businessId; }, { action: 'Case Manager selected the active case', target: id });
  }
  /* Changing case with unsaved changes asks first (brief 2 §10.4) */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-change-case]'); if (!b) return;
    var v = O.$('.view'); if (v && v.__dirty && !confirm('You have unsaved changes on this screen. Leave them and change case?')) e.preventDefault();
  }, true);

  /* ---------------- CM-01 Dashboard ---------------- */
  O.screen({
    id: 'CM-01', route: '/cm', area: 'casemanager', roles: R, title: 'Case Manager dashboard',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, cs = myCases(s, p), st = cs.map(function (c) { return { c: c, x: caseStats(s, p, c) }; });
      var ids = cs.map(function (c) { return c.businessId; }), drafts = (s.drafts || []).filter(function (d) { return ids.indexOf(d.businessId) > -1 && d.status === 'draft'; });
      var tasks = O.tasks.list(s, p), acPend = E().ac.list(s).filter(function (t) { return t.assignedTo === p.id && ['assigned', 'in progress', 'waiting for investor'].indexOf(t.status) > -1; });
      var exp = (s.documents || []).filter(function (d) { return ids.indexOf(d.businessId) > -1 && d.expiry && O.clock.workingDaysBetween(s.meta.today, d.expiry) <= 90 && d.expiry >= s.meta.today; });
      var griev = (s.grievances || []).filter(function (g) { return ids.indexOf(g.businessId) > -1 && ['resolved', 'closed'].indexOf(g.status) === -1; });
      var completed = st.filter(function (x) { return x.x.apps.length && !x.x.open.length && !x.x.acOpen.length; }).length;
      var work = [['CAF completion', drafts.length, 'square-pen', 'Application forms started but not submitted'], ['Document submissions', st.reduce(function (n, x) { return n + x.x.q.length; }, 0), 'file-up', 'Agency queries that need documents or answers'],
        ['Investor consent pending', drafts.filter(function (d) { return d.assistedBy && !d.authorization; }).length, 'stamp', 'Assisted forms waiting for the investor\'s authorisation'], ['Payment assistance', drafts.filter(function (d) { return d.signed && E().fees(d.services).total; }).length, 'wallet', 'Signed forms with fees still to pay']];
      var feed = (s.caseLog || []).filter(function (l) { return cs.some(function (c) { return c.id === l.caseId; }); }).slice(0, 8);
      return head('Case Manager dashboard', esc(p.name) + ' · ' + cs.length + ' assigned investor cases. Assisted services on behalf of investors — no approval powers.') +
        '<div class="kpi-row">' + [['Assigned cases', cs.length, 'briefcase-business'], ['Cases requiring action', st.filter(function (x) { return x.x.tasks.length; }).length, 'bell-ring'], ['Pending aftercare requests', acPend.length, 'handshake'], ['Pending compliances', exp.length, 'calendar-days'], ['Open grievances', griev.length, 'megaphone'], ['Completed cases', completed, 'circle-check']].map(function (k) { return ui.kpi({ label: k[0], value: String(k[1]), icon: k[2] }); }).join('') + '</div>' +
        '<div class="grid mt-4" style="grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr);align-items:start"><div class="col gap-4">' +
          '<div class="card"><div class="card-head"><h4>' + icon('bell-ring') + ' Cases requiring action</h4><a class="text-sm" href="#/cm/cases">All my cases</a></div>' + ui.table([
            { key: 'id', label: 'Case', render: function (x) { return O.ui.ripple(x.x.tasks[0].label) + '<b>' + esc(x.c.id) + '</b>'; } }, { key: 'b', label: 'Business', render: function (x) { return esc(x.x.b.name) + '<div class="text-xs text-muted">' + esc(x.x.inv.name) + '</div>'; } },
            { key: 'w', label: 'Pending', render: function (x) { return x.x.tasks.map(function (t) { return '<div class="text-sm">' + esc(t.label) + '</div>'; }).join(''); } }, { key: 'g', label: '', sort: false, render: function (x) { return '<button class="btn btn-primary btn-sm" data-cm-work="' + x.c.id + '">Work on case</button>'; } }], st.filter(function (x) { return x.x.tasks.length; }), { emptyTitle: 'Nothing needs action', empty: 'All assigned cases are up to date.' }) + '</div>' +
          '<div class="card"><div class="card-head"><h4>' + icon('history') + ' Recent activity</h4><a class="text-sm" href="#/cm/history">Activity history</a></div><div class="card-body">' + (feed.length ? '<ul class="timeline">' + feed.map(function (l) { return '<li class="done"><span class="tl-dot"></span><div class="tl-title">' + esc(l.caseId) + ' — ' + esc(l.text) + '</div><div class="tl-meta">' + O.fmt.dateTime(l.at) + '</div></li>'; }).join('') + '</ul>' : '<p class="text-sm text-muted mb-0">No assisted actions recorded yet.</p>') + '</div></div></div>' +
          '<div class="col gap-4"><div class="card"><div class="card-head"><h4>' + icon('list-todo') + ' Work requiring attention</h4></div><div class="card-body col gap-2">' + work.map(function (w) { return '<div class="cm-work"><span class="mc-ic">' + icon(w[2]) + '</span><span class="grow"><b>' + w[0] + '</b><span class="text-xs text-muted">' + w[3] + '</span></span><b class="cm-n">' + w[1] + '</b></div>'; }).join('') + '</div></div>' +
          '<div class="card card-pad"><h4>' + icon('shield-check') + ' How assisted work is recorded</h4><p class="text-sm mb-0">You stay signed in as yourself. Each submission names the investor as applicant, you as the Case Manager who submitted it, and the investor\'s authorisation (digital signature, signed form or OTP consent).</p></div></div></div>';
    },
    mount: function (ctx, root) { O.on(root, 'click', '[data-cm-work]', function (e, el) { selectCase(el.getAttribute('data-cm-work')); O.go('/cm/case'); }); }
  });

  /* ---------------- CM-02 My cases (case selection) ---------------- */
  O.screen({
    id: 'CM-02', route: '/cm/cases', area: 'casemanager', roles: R, title: 'My cases',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, q = ctx.query, rows = myCases(s, p).map(function (c) { return { c: c, x: caseStats(s, p, c) }; });
      var list = rows.filter(function (r) { var t = (q.q || '').toLowerCase(); return (!t || (r.c.id + ' ' + r.x.b.name + ' ' + r.x.inv.name).toLowerCase().indexOf(t) > -1) && (!q.sec || r.x.b.sector === q.sec) && (!q.act || r.x.tasks.length); });
      var secs = rows.map(function (r) { return r.x.b.sector; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      return head('My cases', 'Choose the case you want to work on. It stays active across every module until you change it.') +
        '<div class="card card-pad md-bar"><input class="input" data-cm-q placeholder="Search case ID, business or investor…" value="' + esc(q.q || '') + '"><select class="select" data-cm-sec style="width:auto"><option value="">All sectors</option>' + secs.map(function (x) { return '<option value="' + x + '"' + (q.sec === x ? ' selected' : '') + '>' + esc(O.sector(x).label) + '</option>'; }).join('') + '</select>' +
          '<label class="check"><input type="checkbox" data-cm-act' + (q.act ? ' checked' : '') + '><span>Needs action only</span></label></div>' +
        '<div class="card mt-4">' + ui.table([
          { key: 'id', label: 'Case ID', render: function (r) { return (r.x.tasks.length ? O.ui.ripple(r.x.tasks.length + ' pending action(s)') : '') + '<b>' + esc(r.c.id) + '</b>' + (p.activeCase === r.c.id ? ' ' + ui.chip('Active', 'ok') : ''); } },
          { key: 'inv', label: 'Investor', render: function (r) { return esc(r.x.inv.name); } }, { key: 'b', label: 'Business / unit', render: function (r) { return esc(r.x.b.name); } },
          { key: 'sec', label: 'Sector', render: function (r) { return '<span class="sector-tag">' + esc(O.sector(r.x.b.sector).label) + '</span>'; } }, { key: 'as', label: 'Assigned', render: function (r) { return r.c.assignedAt ? O.fmt.date(r.c.assignedAt) : '—'; } },
          { key: 'ap', label: 'Applications', render: function (r) { return '<span class="text-sm">' + r.x.open.length + ' in process' + (r.x.q.length ? ' · <b>' + r.x.q.length + ' query</b>' : '') + ' · ' + r.x.apps.filter(function (a) { return a.status === 'approved'; }).length + ' approved</span>'; } },
          { key: 'ac', label: 'Aftercare', render: function (r) { return r.x.ac.length ? '<span class="text-sm">' + r.x.acOpen.length + ' open of ' + r.x.ac.length + '</span>' : '<span class="text-xs text-muted">—</span>'; } },
          { key: 'pa', label: 'Pending actions', render: function (r) { return r.x.tasks.length ? r.x.tasks.map(function (t) { return '<div class="text-xs">' + esc(t.label) + '</div>'; }).join('') : '<span class="text-xs text-muted">None</span>'; } },
          { key: 'g', label: '', sort: false, render: function (r) { return '<button class="btn ' + (p.activeCase === r.c.id ? 'btn-secondary' : 'btn-primary') + ' btn-sm" data-cm-select="' + r.c.id + '">' + (p.activeCase === r.c.id ? 'Open' : 'Work on this case') + '</button>'; } }], list, { emptyTitle: 'No cases match', empty: 'Clear the search or filters.' }) + '</div>';
    },
    mount: function (ctx, root) {
      var nav = function () { var parts = []; var q = O.$('[data-cm-q]', root).value.trim(), sc = O.$('[data-cm-sec]', root).value, ac = O.$('[data-cm-act]', root).checked; if (q) parts.push('q=' + encodeURIComponent(q)); if (sc) parts.push('sec=' + sc); if (ac) parts.push('act=1'); O.go('/cm/cases' + (parts.length ? '?' + parts.join('&') : '')); };
      O.$('[data-cm-q]', root).addEventListener('change', nav); O.on(root, 'change', '[data-cm-sec], [data-cm-act]', nav);
      O.on(root, 'click', '[data-cm-select]', function (e, el) {
        var id = el.getAttribute('data-cm-select'), cur = ctx.persona.activeCase;
        selectCase(id); if (cur !== id) ui.toast('Now working on ' + id, 'This case stays active in every module until you change it.', 'ok'); O.go('/cm/case');
      });
    }
  });

  /* ---------------- CM-03 Active case overview ---------------- */
  O.screen({
    id: 'CM-03', route: '/cm/case', area: 'casemanager', roles: R, title: 'Case overview',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona;
      if (!p.activeCase) return head('Case overview', '') + '<div class="card card-pad">' + ui.empty({ icon: 'briefcase-business', title: 'Select a case first', action: '<a class="btn btn-primary" href="#/cm/cases">My cases</a>' }) + '</div>';
      var c = (s.cases || []).find(function (x) { return x.id === p.activeCase; }), q = (s.applications || []).filter(function (a) { return a.businessId === c.businessId && a.status === 'query'; });
      var quick = '<div class="card card-pad cm-quick"><b>Assisted services</b><a class="btn btn-secondary btn-sm" href="#/M7-01">' + icon('square-pen', 'ic-sm') + 'Apply for a service</a><a class="btn btn-secondary btn-sm" href="#/M6-03">' + icon('upload', 'ic-sm') + 'Upload a document</a>' +
        (q.length ? '<a class="btn btn-secondary btn-sm" href="#/M10-02/' + q[0].id + '">' + O.ui.ripple('Query waiting') + 'Answer query on ' + q[0].id + '</a>' : '') + '<a class="btn btn-secondary btn-sm" href="#/M14-01">' + icon('calendar-days', 'ic-sm') + 'Compliance</a><a class="btn btn-secondary btn-sm" href="#/M13-01">' + icon('megaphone', 'ic-sm') + 'Raise a grievance</a><a class="btn btn-ghost btn-sm" href="#/cm/aftercare">' + icon('handshake', 'ic-sm') + 'Aftercare requests</a></div>';
      return head('Case overview — ' + c.id, 'Everything about this investor case on one page. Links open the detailed records.', [{ label: 'My cases', href: '#/cm/cases' }, { label: c.id }]) + quick + '<div class="mt-4">' + O.caseView.html(s, c.id, { viewer: 'cm' }) + '</div>';
    },
    mount: function (ctx) { if (ctx.query.sec) setTimeout(function () { var el = document.getElementById('cv-' + ctx.query.sec); if (el) el.scrollIntoView({ block: 'start' }); }, 80); }
  });

  /* ---------------- CM-04 Aftercare requests ---------------- */
  var ST_KIND = { received: 'warn', assigned: 'warn', 'in progress': 'info', 'waiting for investor': 'idle', resolved: 'ok', escalated: 'bad' };
  O.screen({
    id: 'CM-04', route: '/cm/aftercare', aliases: ['/cm/aftercare/:id'], area: 'casemanager', roles: R, title: 'Aftercare requests', keep: true,
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, id = ctx.params.id, mine = E().ac.list(s).filter(function (t) { return t.assignedTo === p.id; });
      if (!id) return head('Aftercare requests', 'Requests the NSWIIF Manager assigned to you. Open one to see the full case context and act on the investor\'s behalf.') +
        '<div class="card">' + ui.table([{ key: 'id', label: 'Request', render: function (t) { return O.ui.rippleFor(t.id) + '<b>' + t.id + '</b><div class="text-xs text-muted">' + esc(t.subject) + '</div>'; } },
          { key: 'c', label: 'Case / business', render: function (t) { var c = E().caseOf(s, t.biz); return esc((c ? c.id + ' · ' : '') + (E().caseBusiness(s, c).name || '')); } }, { key: 'sec', label: 'Sector', render: function (t) { return '<span class="sector-tag">' + esc(O.sector(E().caseBusiness(s, E().caseOf(s, t.biz)).sector).label) + '</span>'; } },
          { key: 'cls', label: 'Class', render: function (t) { return esc(t.cls + ' · ' + t.cat); } }, { key: 'as', label: 'Assigned', render: function (t) { return t.assignedAt ? O.fmt.date(String(t.assignedAt).slice(0, 10)) : '—'; } },
          { key: 'st', label: 'Status', render: function (t) { return ui.chip(t.status, ST_KIND[t.status] || 'idle'); } }], mine, { rowLink: function (t) { return '#/cm/aftercare/' + t.id; }, emptyTitle: 'No aftercare requests assigned to you' }) + '</div>';
      var t = E().ac.get(s, id);
      if (!t || t.assignedTo !== p.id) return head('Aftercare request', '') + '<div class="card card-pad">' + ui.empty({ icon: 'lock', title: 'Not assigned to you', text: 'Case Managers see only the aftercare requests assigned to them.', action: '<a class="btn btn-primary" href="#/cm/aftercare">My aftercare requests</a>' }) + '</div>';
      var c = E().caseOf(s, t.biz), b = E().caseBusiness(s, c), inv = E().caseInvestor(s, c), active = p.activeCase === (c && c.id), x = caseStats(s, p, c);
      var docs = (s.documents || []).filter(function (d) { return d.businessId === t.biz; });
      return head('Aftercare request ' + t.id, esc(t.subject), [{ label: 'Aftercare requests', href: '#/cm/aftercare' }, { label: t.id }]) +
        (!active ? '<div class="case-bar none">' + icon('info', 'ic-sm') + '<span class="grow">This request belongs to <b>' + esc(c.id) + '</b> (' + esc(b.name) + '). Make it your active case to act on the investor\'s behalf.</span><button class="btn btn-primary btn-sm" data-cm-select="' + c.id + '">Work on ' + esc(c.id) + '</button></div>' : '') +
        '<div class="grid" style="grid-template-columns:minmax(0,1.5fr) minmax(280px,1fr);align-items:start"><div class="col gap-4">' +
          '<div class="card card-pad"><div class="row row-between"><h4 class="mb-0">' + esc(t.subject) + '</h4>' + ui.chip(t.status, ST_KIND[t.status] || 'idle') + '</div><dl class="kv mt-2"><dt>Category</dt><dd>' + esc(t.cat) + ' (Class ' + t.cls + ')</dd><dt>Raised</dt><dd>' + O.fmt.date(t.at) + ' by ' + esc(inv.name) + '</dd><dt>Resolve by</dt><dd>' + O.fmt.date(O.clock.addWorkingDays(t.at, ({ A: 30, B: 15, C: 10 })[t.cls] || 15)) + '</dd>' + (t.detail ? '<dt>Investor\'s details</dt><dd>' + esc(t.detail) + '</dd>' : '') + '</dl></div>' +
          '<div class="card"><div class="card-head"><h4>' + icon('history') + ' Assignment and activity</h4></div><div class="card-body"><ul class="timeline">' + (t.history || []).slice().reverse().map(function (h) { var u = s.users.find(function (x) { return x.id === h.by; }); return '<li class="done"><span class="tl-dot"></span><div class="tl-title">' + esc(h.text) + '</div><div class="tl-meta">' + O.fmt.dateTime(h.at) + ' · ' + esc(u ? u.name : 'System') + ' · ' + esc(h.status) + '</div></li>'; }).join('') + '</ul></div></div>' +
          (t.status !== 'resolved' ? '<div class="card card-pad"><h4>' + icon('message-square-plus') + ' Update the request</h4><div class="field"><label>Note to the investor and the NSWIIF</label><textarea class="textarea" rows="3" data-ac-note placeholder="What you did, what happens next"></textarea></div>' +
            '<div class="row gap-2 row-wrap">' + (t.status === 'assigned' ? '<button class="btn btn-primary" data-ac="start">' + icon('play', 'ic-sm') + 'Start work</button>' : '') + '<button class="btn btn-secondary" data-ac="update">' + icon('send', 'ic-sm') + 'Add update</button><button class="btn btn-secondary" data-ac="wait">' + icon('user-round', 'ic-sm') + 'Ask the investor for information</button>' +
            '<button class="btn btn-success" data-ac="resolve">' + icon('circle-check', 'ic-sm') + 'Resolve</button><button class="btn btn-ghost" data-ac="escalate">' + icon('circle-arrow-up', 'ic-sm') + 'Escalate to the NSWIIF Head (L2)</button></div></div>' : '') + '</div>' +
          '<aside class="col gap-4"><div class="card card-pad"><h4>' + icon('briefcase-business') + ' Case context</h4><dl class="kv"><dt>Case</dt><dd>' + esc(c.id) + '</dd><dt>Investor</dt><dd>' + esc(inv.name) + '</dd><dt>Business</dt><dd>' + esc(b.name) + '</dd><dt>Sector</dt><dd>' + esc(O.sector(b.sector).label) + '</dd><dt>Applications</dt><dd>' + x.open.length + ' in process, ' + x.apps.filter(function (a) { return a.status === 'approved'; }).length + ' approved</dd><dt>Documents</dt><dd>' + docs.length + ' in the Entity Locker</dd></dl>' +
            (active ? '<a class="btn btn-secondary btn-block mt-2" href="#/cm/case">' + icon('panel-top-open', 'ic-sm') + 'Full case overview</a>' : '') + '</div>' +
            (active ? '<div class="card card-pad"><h4>' + icon('hand-helping') + ' Assisted services for this request</h4><div class="col gap-2"><a class="btn btn-secondary btn-sm" href="#/M7-01?from=' + t.id + '">' + icon('square-pen', 'ic-sm') + 'Apply for a service on the investor\'s behalf</a><a class="btn btn-secondary btn-sm" href="#/M6-03?from=' + t.id + '">' + icon('upload', 'ic-sm') + 'Upload a supporting document</a><a class="btn btn-secondary btn-sm" href="#/M14-01">' + icon('calendar-days', 'ic-sm') + 'Compliance calendar</a><a class="btn btn-secondary btn-sm" href="#/M13-01">' + icon('megaphone', 'ic-sm') + 'Raise a grievance for the investor</a></div></div>' : '') + '</aside></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-cm-select]', function (e, el) { selectCase(el.getAttribute('data-cm-select')); O.router.refresh(); ui.toast('Case selected', 'You can now act on the investor\'s behalf.', 'ok'); });
      O.on(root, 'click', '[data-ac]', function (e, el) {
        var act = el.getAttribute('data-ac'), note = (O.$('[data-ac-note]', root) || {}).value || '', id = ctx.params.id;
        if ((act === 'resolve' || act === 'wait' || act === 'escalate') && note.trim().length < 5) { ui.toast('Add a note', act === 'resolve' ? 'Say how the request was resolved.' : act === 'wait' ? 'Say what information you need.' : 'Say why it needs the NSWIIF Head.', 'warn'); return; }
        O.store.update(function (s) {
          var t = E().ac.get(s, id), own = E().ownerOf(s, t.biz);
          if (act === 'start') E().ac.add(s, t, note.trim() || 'Started work on the request', 'in progress');
          if (act === 'update') E().ac.add(s, t, note.trim() || 'Update', t.status === 'assigned' ? 'in progress' : t.status, { kind: 'update' });
          if (act === 'wait') E().ac.add(s, t, 'Information requested from the investor: ' + note.trim(), 'waiting for investor', { kind: 'update' });
          if (act === 'resolve') { E().ac.add(s, t, 'Resolved: ' + note.trim(), 'resolved', { kind: 'update' }); t.resolvedAt = O.store.now(); }
          if (act === 'escalate') { E().ac.add(s, t, 'Escalated to the NSWIIF Head (L2): ' + note.trim(), 'escalated', { kind: 'update' }); O.notify.add(s, { to: 'role:manager', type: 'info', title: 'Aftercare escalated to L2', body: t.id + ' — ' + t.subject, link: '#/M15-04', channels: ['app'] }); if (O.pm && O.pm.escalateAftercare) O.pm.escalateAftercare(s, t, note.trim()); }
          if (own && act !== 'start') O.notify.add(s, { to: own.id, type: 'info', title: 'Update on aftercare request ' + t.id, body: note.trim() || t.status, link: '#/M14-07?tab=mine&open=' + t.id });
        }, { action: 'Aftercare request ' + act, target: id });
        ui.toast('Saved', 'The investor and the NSWIIF Manager see the update.', 'ok'); O.router.refresh();
      });
    }
  });

  /* ---------------- CM-05 Activity history ---------------- */
  O.screen({
    id: 'CM-05', route: '/cm/history', area: 'casemanager', roles: R, title: 'Activity history',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, cs = myCases(s, p).map(function (c) { return c.id; }), only = ctx.query.all ? null : p.activeCase;
      var rows = (s.caseLog || []).filter(function (l) { return cs.indexOf(l.caseId) > -1 && (!only || l.caseId === only); });
      var auth = (s.authorizations || []).filter(function (a) { return cs.indexOf(a.caseId) > -1 && (!only || a.caseId === only); });
      return head('Activity history', (only ? 'Case ' + esc(only) : 'All my cases') + ' · assisted actions are recorded with your identity and the investor as beneficiary.') +
        '<div class="row gap-2 mb-2">' + (only ? '<a class="btn btn-ghost btn-sm" href="#/cm/history?all=1">Show all my cases</a>' : (p.activeCase ? '<a class="btn btn-ghost btn-sm" href="#/cm/history">Active case only</a>' : '')) + '</div>' +
        '<div class="card">' + ui.table([{ key: 'at', label: 'When', render: function (l) { return O.fmt.dateTime(l.at); } }, { key: 'c', label: 'Case', render: function (l) { return esc(l.caseId); } }, { key: 'by', label: 'By', render: function (l) { var u = s.users.find(function (x) { return x.id === l.by; }); return esc(u ? u.name : l.by || '') + (l.byRole === 'casemanager' ? ' <span class="tag">Case Manager — on behalf</span>' : ''); } }, { key: 't', label: 'Action', render: function (l) { return esc(l.text); } }], rows, { emptyTitle: 'No activity yet' }) + '</div>' +
        '<div class="card mt-4"><div class="card-head"><h4>' + icon('stamp') + ' Investor authorisations</h4></div>' + ui.table([{ key: 'at', label: 'When', render: function (a) { return O.fmt.dateTime(a.at); } }, { key: 'm', label: 'Method', render: function (a) { return esc(a.label); } }, { key: 'i', label: 'Investor', render: function (a) { return esc(a.investorName); } }, { key: 'o', label: 'Acting officer', render: function (a) { return esc(a.officerName + ' (' + a.officerRole + ')'); } }, { key: 'ap', label: 'Applications', render: function (a) { return esc((a.appIds || []).join(', ')); } }, { key: 'r', label: 'Reference', render: function (a) { return '<span class="text-xs">' + esc(a.ref) + '</span>'; } }], auth, { emptyTitle: 'No authorisations recorded' }) + '</div>';
    }
  });
  /* ---------------- CM-06 / CM-07 Offline coordination (hydropower journey, Dec 2026) ----------------
     Paper and in-person clearances: the investor applied online; the Case Manager carries the file
     to the office, records each step and brings the decision back (js/core/offline.js). */
  var OFF_KIND = { prepared: 'warn', 'in progress': 'info', 'decision received': 'purple', closed: 'ok' };
  var LEG_KIND = { pending: 'idle', delivered: 'info', done: 'ok' };
  function offRef(id) { var o = O.agency(id); return String(o.short || id).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6) + '-2083-' + Math.floor(Math.random() * 900 + 100); }
  function offOutcome(l) {
    return { submit: 'Received and registered for review', hearing: 'Public hearing held in the project area; minutes recorded', visit: 'Joint site visit done; report signed', committee: 'Committee met; compensation rates fixed', consent: 'Consent letter issued', lookup: 'Concurrence given (checked on the regulator\'s status lookup)', decision: 'Approved', copies: 'Hard copies received at the registry' }[l.kind] || 'Done';
  }
  O.screen({
    id: 'CM-06', route: '/cm/offline', area: 'casemanager', roles: R, title: 'Offline coordination',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, q = ctx.query, mine = myCases(s, p).map(function (c) { return c.id; });
      var all = E().offline.list(s).filter(function (f) { return mine.indexOf(f.caseId) > -1; });
      var rows = all.filter(function (f) { var t = (q.q || '').toLowerCase(), b = (s.businesses.find(function (x) { return x.id === f.businessId; }) || {}).name || ''; return (!q.st || f.status === q.st) && (!t || (f.id + ' ' + f.appId + ' ' + b + ' ' + O.service(f.serviceId).name + ' ' + O.agency(E().offline.leg(f).office).name).toLowerCase().indexOf(t) > -1); });
      return head('Offline coordination', 'Clearances whose office still works on paper or in person. The investor applied online; you carry the file to the office, record each step and bring the decision back to the Entity Locker.') +
        '<div class="kpi-row">' + [['Open files', all.filter(function (f) { return f.status !== 'closed'; }).length, 'folder-open'], ['Waiting for delivery', all.filter(function (f) { return f.status !== 'closed' && E().offline.leg(f).status === 'pending'; }).length, 'truck'], ['At an office', all.filter(function (f) { return f.status !== 'closed' && E().offline.leg(f).status === 'delivered'; }).length, 'landmark'], ['Decisions to upload', all.filter(function (f) { return f.status === 'decision received'; }).length, 'file-up'], ['Closed', all.filter(function (f) { return f.status === 'closed'; }).length, 'circle-check']].map(function (k) { return ui.kpi({ icon: k[2], label: k[0], value: String(k[1]) }); }).join('') + '</div>' +
        '<div class="card card-pad md-bar mt-4"><input class="input" data-off-q placeholder="Search file, application, business, clearance or office…" value="' + esc(q.q || '') + '"><select class="select" data-off-st style="width:auto"><option value="">All statuses</option>' + E().offline.STATUS.map(function (x) { return '<option' + (q.st === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
        '<div class="card mt-4">' + ui.table([
          { key: 'id', label: 'File', render: function (f) { return (f.status !== 'closed' ? O.ui.ripple('Action required') : '') + '<b>' + f.id + '</b><div class="text-xs text-muted">' + (f.kind === 'copies' ? 'Hard copies' : 'Paper clearance') + '</div>'; } },
          { key: 'c', label: 'Case / business', render: function (f) { return esc((f.caseId || '') + ' · ' + ((s.businesses.find(function (x) { return x.id === f.businessId; }) || {}).name || '')); } },
          { key: 'svc', label: 'Clearance', render: function (f) { var sv = O.service(f.serviceId); return esc(sv.name) + ' ' + (O.tierTag ? O.tierTag(sv.tier) : '') + '<div class="text-xs text-muted">' + f.appId + '</div>'; } },
          { key: 'of', label: 'Current office', render: function (f) { var l = E().offline.leg(f); return esc(O.agency(l.office).name) + '<div class="text-xs text-muted">' + esc(l.act) + '</div>'; } },
          { key: 'stp', label: 'Step', render: function (f) { return (Math.min(f.cur + 1, f.legs.length)) + ' of ' + f.legs.length; } },
          { key: 'idle', label: 'No movement', num: true, render: function (f) { var d = E().offline.idle(s, f); return f.status === 'closed' ? '—' : (d >= 3 ? '<b style="color:var(--bad)">' + d + ' days</b>' : d + ' days'); } },
          { key: 'st', label: 'Status', render: function (f) { return ui.chip(f.status, OFF_KIND[f.status] || 'idle'); } }],
          rows, { rowLink: function (f) { return '#/cm/offline/' + f.id; }, emptyTitle: 'No offline files', emptyText: 'Files appear when an investor in your cases applies for a clearance whose office works on paper.' }) + '</div>';
    },
    mount: function (ctx, root) {
      var nav = function () { var parts = [], qv = O.$('[data-off-q]', root).value.trim(), st = O.$('[data-off-st]', root).value; if (qv) parts.push('q=' + encodeURIComponent(qv)); if (st) parts.push('st=' + encodeURIComponent(st)); O.go('/cm/offline' + (parts.length ? '?' + parts.join('&') : '')); };
      O.$('[data-off-q]', root).addEventListener('change', nav); O.$('[data-off-st]', root).addEventListener('change', nav);
    }
  });

  O.screen({
    id: 'CM-07', route: '/cm/offline/:id', area: 'casemanager', roles: R, title: 'Offline file', keep: true,
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, f = E().offline.get(s, ctx.params.id);
      if (!f || !myCases(s, p).some(function (c) { return c.id === f.caseId; })) return head('Offline file', '') + '<div class="card card-pad">' + ui.empty({ icon: 'lock', title: 'Not one of your files', text: 'Case Managers see only the offline files of their own cases.', action: '<a class="btn btn-primary" href="#/cm/offline">Offline coordination</a>' }) + '</div>';
      var svc = O.service(f.serviceId), a = E().app(s, f.appId) || {}, l = E().offline.leg(f), off = O.agency(l.office), om = O.office(l.office) || {}, b = s.businesses.find(function (x) { return x.id === f.businessId; }) || {};
      var legs = '<ol class="off-legs">' + f.legs.map(function (x, i) {
        var o = O.agency(x.office), cur = i === f.cur && f.status !== 'closed' && f.status !== 'decision received';
        return '<li class="off-leg ' + x.status + (cur ? ' cur' : '') + '"><span class="ol-n">' + (x.status === 'done' ? icon('check', 'ic-sm') : i + 1) + '</span><div class="grow"><b>' + esc(o.name) + '</b> ' + (O.tierTag ? O.tierTag((O.office(x.office) || {}).tier || svc.tier) : '') + ' ' + ui.chip(E().offline.KIND[x.kind] || x.kind, 'idle') +
          '<div class="text-sm">' + esc(x.act) + '</div>' +
          (x.deliveredAt ? '<div class="text-xs text-muted">' + icon('truck', 'ic-sm') + ' ' + esc(x.method) + ' on ' + O.fmt.date(x.deliveredAt) + ' · diary no. <b>' + esc(x.diaryNo) + '</b></div>' : '') +
          (x.doneAt ? '<div class="text-xs" style="color:var(--ok)">' + icon('circle-check', 'ic-sm') + ' ' + esc(x.outcome) + (x.ref ? ' · ref. <b>' + esc(x.ref) + '</b>' : '') + ' · ' + O.fmt.date(x.doneAt) + '</div>' : '') + '</div>' + ui.chip(x.status, LEG_KIND[x.status] || 'idle') + '</li>';
      }).join('') + '</ol>';
      var act = '';
      if (f.status === 'decision received') act = '<div class="card card-pad off-act">' + O.ui.ripple('Upload the decision') + '<h4>' + icon('file-up') + ' Bring the decision back</h4><p class="text-sm">Scan the signed decision of ' + esc(off.name) + ' (ref. <b>' + esc(l.ref || '—') + '</b>). It goes into the investor\'s Entity Locker and closes ' + esc(f.appId) + ' as approved.</p><button class="btn btn-success" data-off-close>' + icon('scan-line', 'ic-sm') + 'Scan decision into the Entity Locker</button></div>';
      else if (f.status !== 'closed' && l.status === 'pending') act = '<div class="card card-pad off-act">' + O.ui.ripple('Deliver the file') + '<h4>' + icon('truck') + ' Step ' + (f.cur + 1) + ': deliver the file to ' + esc(off.short) + '</h4>' +
        '<p class="text-sm">' + esc(l.act) + '. ' + (om.submit ? 'How this office receives files: ' + esc(om.submit) + '.' : '') + '</p>' +
        '<div class="field"><label>How it was delivered</label><select class="select" data-off-method><option>Hand delivery by the Case Manager</option><option>Courier with acknowledgement</option><option>Through the agency desk officer at the NSWIIF</option></select></div>' +
        '<div class="field"><label>Diary (receipt) number given by the office <span class="req">*</span></label><input class="input" data-off-diary value="DN-' + Math.floor(Math.random() * 90000 + 10000) + '"></div>' +
        '<button class="btn btn-primary" data-off-deliver>' + icon('send', 'ic-sm') + 'Record delivery</button></div>';
      else if (f.status !== 'closed') act = '<div class="card card-pad off-act">' + O.ui.ripple('Record the outcome') + '<h4>' + icon('clipboard-check') + ' Step ' + (f.cur + 1) + ': ' + esc(E().offline.KIND[l.kind] || 'Outcome') + ' at ' + esc(off.short) + '</h4>' +
        '<p class="text-sm">' + esc(l.act) + '. Record what the office did, with its reference.</p>' +
        (l.kind === 'lookup' ? '<button class="btn btn-secondary mb-2" data-off-lookup>' + icon('search', 'ic-sm') + 'Check status on the ' + esc(off.short) + ' website</button>' : '') +
        '<div class="field"><label>Outcome <span class="req">*</span></label><input class="input" data-off-text value="' + esc(offOutcome(l)) + '"></div>' +
        '<div class="field"><label>Office reference</label><input class="input" data-off-ref value="' + esc(offRef(l.office)) + '"></div>' +
        '<div class="row gap-2 row-wrap"><button class="btn btn-primary" data-off-outcome>' + icon('circle-check', 'ic-sm') + (l.kind === 'decision' || f.cur === f.legs.length - 1 ? 'Record the decision' : 'Record outcome and go to the next step') + '</button>' +
        (!f.issueId ? '<button class="btn btn-ghost" data-off-stall>' + icon('circle-arrow-up', 'ic-sm') + 'No movement — raise an issue (L1)</button>' : ui.chip('Issue ' + f.issueId + ' raised', 'bad', 'siren')) + '</div></div>';
      else act = '<div class="card card-pad">' + ui.alert('ok', 'File closed', f.kind === 'copies' ? 'The hard copies were received by the office.' : 'The decision is in the investor\'s Entity Locker and ' + esc(f.appId) + ' is approved.') + (f.docId ? '<a class="btn btn-secondary btn-sm mt-2" href="#/M6-02/' + f.docId + '">' + icon('file-badge', 'ic-sm') + 'Open the document</a>' : '') + '</div>';
      var pack = '<div class="card card-pad"><h4>' + icon('package') + ' Paper pack</h4><ul class="checklist text-sm">' + ['Printed application form ' + f.appId + ' (from the NSWIIF, with QR code)', (om.copies || 1) + ' signed cop' + ((om.copies || 1) > 1 ? 'ies' : 'y') + ', stamped by the company', 'Investor\'s authorisation for the Case Manager to carry the file', 'Supporting documents: ' + (svc.docs || []).join(', ')].map(function (x) { return '<li>' + icon('check', 'ic-sm') + esc(x) + '</li>'; }).join('') + '</ul></div>';
      return head('Offline file ' + f.id, esc(svc.name) + ' · ' + esc(b.name || ''), [{ label: 'Offline coordination', href: '#/cm/offline' }, { label: f.id }]) +
        '<div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr);align-items:start"><div class="col gap-4">' +
          '<div class="card card-pad"><div class="row row-between"><h4 class="mb-0">' + icon('route') + ' Office steps</h4>' + ui.chip(f.status, OFF_KIND[f.status] || 'idle') + '</div><p class="text-xs text-muted">Channel on the clearances register: <b>' + esc(svc.channelText || 'Paper') + '</b>. Each step is recorded with the office\'s diary number and reference.</p>' + legs + '</div>' + act +
          '<div class="card"><div class="card-head"><h4>' + icon('history') + ' File history</h4></div><div class="card-body"><ul class="timeline">' + (f.history || []).slice().reverse().map(function (h) { var u = s.users.find(function (x) { return x.id === h.by; }); return '<li class="done"><span class="tl-dot"></span><div><b>' + esc(h.text) + '</b><div class="text-xs text-muted">' + O.fmt.dateTime(h.at) + (u ? ' · ' + esc(u.name) : '') + '</div></div></li>'; }).join('') + '</ul></div></div></div>' +
        '<aside class="col gap-4"><div class="card card-pad"><h4>' + icon('file-text') + ' Application</h4><dl class="kv"><dt>Application</dt><dd><a href="#/M9-03/' + f.appId + '">' + f.appId + '</a></dd><dt>Status</dt><dd>' + (a.status ? ui.chip(O.workflow.status(a.status).label, O.workflow.status(a.status).chip) : '—') + '</dd><dt>Case</dt><dd>' + esc(f.caseId || '—') + '</dd><dt>Tier</dt><dd>' + (O.tierTag ? O.tierTag(svc.tier) : '') + '</dd><dt>Time</dt><dd>' + esc(svc.slaText) + '</dd><dt>Fee</dt><dd>' + esc(svc.feeText || '—') + '</dd><dt>Validity</dt><dd>' + esc(svc.validity || '—') + '</dd><dt>Law</dt><dd>' + esc(svc.legal || '—') + '</dd></dl></div>' +
          '<div class="card card-pad"><h4>' + icon('landmark') + ' ' + esc(off.short) + '</h4><dl class="kv"><dt>Office</dt><dd>' + esc(off.name) + '</dd>' + (om.desk ? '<dt>Desk</dt><dd>' + esc(om.desk) + '</dd>' : '') + (om.submit ? '<dt>How to submit</dt><dd>' + esc(om.submit) + '</dd>' : '') + (om.copies ? '<dt>Copies</dt><dd>' + om.copies + '</dd>' : '') + (om.turnaround ? '<dt>Turnaround</dt><dd>' + esc(om.turnaround) + '</dd>' : '') + '</dl></div>' + pack + '</aside></div>';
    },
    mount: function (ctx, root) {
      var id = ctx.params.id, done = function (t, m) { ui.toast(t, m, 'ok'); O.router.refresh(); };
      O.on(root, 'click', '[data-off-deliver]', function () {
        var dn = O.$('[data-off-diary]', root).value.trim(); if (dn.length < 3) { ui.toast('Diary number needed', 'Write the receipt number the office gave.', 'warn'); return; }
        O.store.update(function (s) { E().offline.deliver(s, id, { method: O.$('[data-off-method]', root).value, diaryNo: dn }); }, { action: 'Offline file delivered', target: id });
        done('Delivery recorded', 'The investor sees it in the application tracker.');
      });
      O.on(root, 'click', '[data-off-lookup]', function () {
        var f = E().offline.get(O.store.get(), id), off = O.agency(E().offline.leg(f).office);
        O.simulate({ system: 'lookup', title: off.short + ' status lookup', subtitle: 'Public status page (simulated)', steps: ['Searching for the PPA file…', 'Concurrence found'], result: 'Concurred' }).then(function () { var t = O.$('[data-off-text]', root); if (t) t.value = 'Concurrence given — confirmed on the ' + off.short + ' status lookup'; });
      });
      O.on(root, 'click', '[data-off-outcome]', function () {
        var t = O.$('[data-off-text]', root).value.trim(); if (t.length < 3) { ui.toast('Outcome needed', 'Say what the office did.', 'warn'); return; }
        O.store.update(function (s) { E().offline.outcome(s, id, { text: t, ref: O.$('[data-off-ref]', root).value.trim() }); }, { action: 'Offline step recorded', target: id });
        done('Step recorded', 'The file moved to the next step.');
      });
      O.on(root, 'click', '[data-off-close]', function () {
        O.simulate({ system: 'scan', title: 'Scanning the decision', steps: ['Scanning the signed decision…', 'Adding it to the Entity Locker…'], result: 'Uploaded' }).then(function () {
          O.store.update(function (s) { E().offline.close(s, id); }, { action: 'Offline decision uploaded', target: id });
          done('Decision uploaded', 'It is in the investor\'s Entity Locker; the application is approved.');
        });
      });
      O.on(root, 'click', '[data-off-stall]', function () {
        O.store.update(function (s) { E().offline.raiseIssue(s, id); }, { action: 'Offline file raised as an issue', target: id });
        done('Issue raised (L1)', 'The NSWIIF Manager sees it in Issue escalation and can move it to L2.');
      });
    }
  });
})(window.OSSC);
