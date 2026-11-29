/* =====================================================================
   M9 Investor dashboard and tracker · M10 Notifications and queries
   M9-01 Dashboard home · M9-02 Application list · M9-03 Detail and timeline
   M9-04 Project plan view (KYA roadmap) · M10-01 Notification centre
   M10-02 Query thread (reply from the Entity Locker; clock resumes)
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var INV = ['investor'];

  function myApps(s, u) { return E().appsFor(s, u).sort(function (a, b) { return (b.updatedAt || b.submittedAt || '') > (a.updatedAt || a.submittedAt || '') ? 1 : -1; }); }
  function svcName(a) { return O.service(a.serviceId).name; }
  function bizName(s, id) { return (s.businesses.find(function (b) { return b.id === id; }) || {}).name || ''; }
  function nextAction(a) {
    if (a.status === 'query') return '<a href="#/M10-02/' + a.id + '" class="fw-6">' + icon('reply', 'ic-sm') + ' Reply to query</a>';
    if (a.status === 'approved') return '<a href="#/M6-02/' + a.outputDocId + '">' + icon('download', 'ic-sm') + ' Certificate</a>';
    if (a.status === 'draft') return 'Submit';
    return '<span class="text-muted">' + esc(O.workflow.status(a.status).actor) + ' acts next</span>';
  }

  /* ---------------- M9-01 Dashboard ---------------- */
  O.screen({
    id: 'M9-01', route: '/M9-01', aliases: ['/dashboard'], area: 'investor', roles: INV, title: 'Dashboard',
    render: function (ctx) {
      var s = ctx.state, u = ctx.persona, apps = myApps(s, u), plan = E().planFor(s, u), biz = O.business();
      var queries = apps.filter(function (a) { return a.status === 'query'; });
      var drafts = (s.drafts || []).filter(function (d) { return d.status === 'draft' && (u.businesses || []).indexOf(d.businessId) > -1; });
      var expiring = s.documents.filter(function (d) { return (u.businesses || []).indexOf(d.businessId) > -1 && d.expiry && O.clock.workingDaysBetween(s.meta.today, d.expiry) <= 66; });
      var notes = O.notify.forUser(s, u).slice(0, 4);
      var actions = queries.map(function (a) { return '<a class="act" href="#/M10-02/' + a.id + '">' + icon('message-circle-question') + '<span><b>Answer a query</b><br><span class="text-sm text-2">' + esc(svcName(a)) + ' · due ' + O.fmt.date(a.queries[a.queries.length - 1].due) + '</span></span></a>'; })
        .concat(drafts.map(function (d) { return '<a class="act" href="#/M7-02/' + d.id + '">' + icon('file-pen-line') + '<span><b>Finish your application</b><br><span class="text-sm text-2">' + d.services.length + ' services · saved ' + O.fmt.date(d.savedAt) + '</span></span></a>'; }))
        .concat(expiring.map(function (d) { return '<a class="act" href="#/M14-01">' + icon('calendar-x') + '<span><b>Renew ' + esc(d.title.toLowerCase()) + '</b><br><span class="text-sm text-2">Expires ' + O.fmt.date(d.expiry) + '</span></span></a>'; }))
        .concat((s.inspections || []).filter(function (j) { return j.kind === 'joint' && (u.businesses || []).indexOf(j.businessId) > -1 && (j.status === 'proposed' || j.status === 'reported'); }).map(function (j) {
          return j.status === 'proposed' ? '<a class="act" href="#/inspection/' + j.id + '">' + icon('calendar-clock') + '<span><b>Confirm a joint inspection</b><br><span class="text-sm text-2">' + j.agencies.length + ' agencies · ' + O.fmt.date(j.date) + ' ' + j.time + '</span></span></a>'
            : '<a class="act" href="#/M12-06/' + j.id + '">' + icon('clipboard-check') + '<span><b>Read the inspection report</b><br><span class="text-sm text-2">' + (j.report.nonCompliance.length) + ' corrective action(s)</span></span></a>';
        }))
        .concat(s.grievances.filter(function (g) { return g.userId === u.id && g.status === 'resolved'; }).map(function (g) { return '<a class="act" href="#/M13-05/' + g.id + '">' + icon('star') + '<span><b>Rate how your grievance was resolved</b><br><span class="text-sm text-2">' + g.id + '</span></span></a>'; }))
        .concat(u.kyc !== 'verified' ? ['<a class="act" href="#/M4-02">' + icon('shield-alert') + '<span><b>Verify your identity</b><br><span class="text-sm text-2">Needed before you can submit</span></span></a>'] : []);
      var planDone = plan ? plan.items.filter(function (i) { return E().planItemStatus(s, plan, i).state === 'done'; }).length : 0;
      var cnt = function (f) { return apps.filter(f).length; };
      var tiles = [['Applied', apps.length, 'files'], ['Approved', cnt(function (a) { return a.status === 'approved'; }), 'badge-check'], ['In process', cnt(function (a) { return O.workflow.isOpen(a.status) && a.status !== 'query'; }), 'loader'], ['Action required', queries.length, 'triangle-alert']];
      if (!apps.length && !plan) {
        return O.shell.wsHead('Namaste, ' + u.name.split(' ')[0], esc(biz ? biz.name : '')) + '<div class="card">' + ui.empty({ icon: 'route', title: 'Let\'s start with your plan', text: 'Know Your Approvals tells you which approvals your project needs, in what order. Then apply for several at once.', action: '<a class="btn btn-primary btn-lg" href="#/M2-01">Start Know Your Approvals</a>' }) + '</div>';
      }
      return O.shell.wsHead('Namaste, ' + u.name.split(' ')[0], esc(biz ? biz.name : '') + (u.consultant ? ' · ' + (u.businesses.length) + ' clients' : ''), '<a class="btn btn-primary" href="#/M7-01">' + icon('square-pen') + 'Apply</a>') +
        '<div class="grid grid-4">' + tiles.map(function (t) { return '<div class="card kpi"><span class="k-label">' + icon(t[2], 'ic-sm') + t[0] + '</span><span class="k-value">' + t[1] + '</span></div>'; }).join('') + '</div>' +
        '<div class="grid mt-4" style="grid-template-columns:minmax(0,1.6fr) minmax(300px,1fr);align-items:start"><div class="col gap-4">' +
          '<div class="card"><div class="card-head"><h3>' + icon('triangle-alert') + ' Action needed</h3><span class="badge-count">' + actions.length + '</span></div><div class="card-body acts">' + (actions.length ? actions.join('') : '<p class="text-muted mb-0">' + icon('circle-check', 'ic-sm') + ' Nothing waiting for you. Agencies are working on your applications.</p>') + '</div></div>' +
          '<div class="card"><div class="card-head"><h3>My applications</h3><a class="text-sm" href="#/M9-02">View all</a></div>' + ui.table([
            { key: 'svc', label: 'Service', render: function (a) { return '<b>' + esc(svcName(a)) + '</b><div class="text-xs text-muted">' + a.id + (u.consultant ? ' · ' + esc(bizName(s, a.businessId)) : '') + '</div>'; } },
            { key: 'ag', label: 'Agency', render: function (a) { return esc(O.agency(a.agency).short); } },
            { key: 'st', label: 'Status', render: function (a) { return ui.statusChip(a.status); } },
            { key: 'cl', label: 'Time clock', sort: false, render: function (a) { return ui.timeClock(a.clock, { compact: true }); } }], apps.slice(0, 6), { rowLink: function (a) { return '#/M9-03/' + a.id; }, empty: 'No applications yet.' }) + '</div></div>' +
        '<div class="col gap-4">' +
          (plan ? '<a class="card card-link card-pad row gap-4" href="#/M9-04"><span class="ring" style="--p:' + Math.round(planDone / plan.items.length * 100) + ';--size:76px" data-label="' + planDone + '/' + plan.items.length + '"></span><div><b>My plan</b><div class="text-sm text-2">' + esc(plan.title) + '</div><div class="text-sm">' + planDone + ' of ' + plan.items.length + ' approvals done</div></div></a>' : '<a class="card card-link card-pad" href="#/M2-01"><b>' + icon('sparkles', 'ic-sm') + ' Make a plan</b><p class="text-sm text-2 mb-0">Know Your Approvals</p></a>') +
          '<div class="card"><div class="card-head"><h4>Status of my applications</h4></div><div id="dash-donut" class="chart-sm"></div></div>' +
          '<div class="card"><div class="card-head"><h4>Latest notifications</h4><a class="text-sm" href="#/M10-01">All</a></div><div class="card-body col gap-2">' + (notes.length ? notes.map(function (n) { return '<a href="' + (n.link || '#/M10-01') + '" class="note-row' + (n.read ? '' : ' unread') + '">' + icon(n.icon, 'ic-sm') + '<span><b>' + esc(n.title) + '</b><br><span class="text-xs text-muted">' + O.fmt.dateTime(n.at) + '</span></span></a>'; }).join('') : '<p class="text-muted mb-0">No notifications.</p>') + '</div></div>' +
          '<div class="card card-pad"><h4>Quick links</h4><div class="col gap-2 text-sm"><a href="#/M6-01">' + icon('folder-lock', 'ic-sm') + ' Entity Locker</a><a href="#/M5-01">' + icon('building-2', 'ic-sm') + ' Business profile</a><a href="#/M8-05">' + icon('wallet', 'ic-sm') + ' Payments</a><a href="#/M13-01">' + icon('megaphone', 'ic-sm') + ' Raise a grievance</a></div></div>' +
        '</div></div>';
    },
    mount: function (ctx, root) {
      var apps = myApps(ctx.state, ctx.persona);
      if (!apps.length || !O.$('#dash-donut', root)) return;
      var groups = {}; apps.forEach(function (a) { var l = O.workflow.status(a.status).label; groups[l] = (groups[l] || 0) + 1; });
      var colors = { 'Approved': '#1e8e3e', 'Query raised': '#ffa726', 'Submitted': '#7fb2f0', 'Under scrutiny': '#3b78d8', 'Reply received': '#264f8b', 'Escalated': '#c62828', 'Referred': '#8e5bd0' };
      O.charts.make('#dash-donut', { tooltip: { trigger: 'item' }, legend: { bottom: 0, type: 'scroll' },
        series: [{ type: 'pie', radius: ['48%', '72%'], center: ['50%', '42%'], label: { show: true, position: 'center', formatter: function () { return '{a|' + apps.length + '}\n{b|applications}'; }, rich: { a: { fontSize: 26, fontWeight: 700, color: '#004289' }, b: { fontSize: 11, color: '#8a919e' } } },
          data: Object.keys(groups).map(function (k) { return { name: k, value: groups[k], itemStyle: { color: colors[k] || '#9aa3af' } }; }) }] });
    }
  });

  /* ---------------- M9-02 Application list ---------------- */
  O.screen({
    id: 'M9-02', route: '/M9-02', aliases: ['/applications'], area: 'investor', roles: INV, title: 'My applications',
    render: function (ctx) {
      var s = ctx.state, u = ctx.persona, q = ctx.query, all = myApps(s, u);
      var list = all.filter(function (a) { return (!q.status || a.status === q.status) && (!q.agency || a.agency === q.agency) && (!q.biz || a.businessId === q.biz); });
      var sel = function (k, label, opts) { return '<select class="select" data-f="' + k + '" style="max-width:220px"><option value="">' + label + ': all</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (q[k] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
      var uniq = function (arr) { return arr.filter(function (v, i) { return arr.indexOf(v) === i; }); };
      return O.shell.wsHead('My applications', 'Every application across all agencies, in one list.', null, [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Applications' }]) +
        '<div class="row row-wrap gap-2 mb-4">' + sel('status', 'Status', uniq(all.map(function (a) { return a.status; })).map(function (k) { return [k, O.workflow.status(k).label]; })) +
          sel('agency', 'Agency', uniq(all.map(function (a) { return a.agency; })).map(function (k) { return [k, O.agency(k).short]; })) +
          (u.businesses.length > 1 ? sel('biz', 'Business', u.businesses.map(function (b) { return [b, bizName(s, b)]; })) : '') + '</div>' +
        '<div class="card">' + ui.table([
          { key: 'id', label: 'Application no.', render: function (a) { return '<b>' + a.id + '</b>'; } },
          { key: 'svc', label: 'Service', render: function (a) { return esc(svcName(a)) + (u.businesses.length > 1 ? '<div class="text-xs text-muted">' + esc(bizName(s, a.businessId)) + '</div>' : ''); } },
          { key: 'ag', label: 'Agency', render: function (a) { return esc(O.agency(a.agency).short); } },
          { key: 'sub', label: 'Submitted', render: function (a) { return O.fmt.date(a.submittedAt); } },
          { key: 'st', label: 'Status', render: function (a) { return ui.statusChip(a.status); } },
          { key: 'cl', label: 'Time clock', sort: false, render: function (a) { return ui.timeClock(a.clock, { compact: true }); } },
          { key: 'nx', label: 'Next action', sort: false, render: nextAction }], list, { rowLink: function (a) { return '#/M9-03/' + a.id; }, emptyTitle: 'No applications match', empty: 'Clear the filters to see all.' }) + '</div>';
    },
    mount: function (ctx, root) {
      O.$$('[data-f]', root).forEach(function (el) { el.addEventListener('change', function () {
        var parts = O.$$('[data-f]', root).filter(function (x) { return x.value; }).map(function (x) { return x.getAttribute('data-f') + '=' + x.value; });
        O.go('/M9-02' + (parts.length ? '?' + parts.join('&') : ''));
      }); });
    }
  });

  /* ---------------- M9-03 Detail and timeline ---------------- */
  function stageOf(st) { return { draft: 0, submitted: 0, scrutiny: 1, referred: 1, escalated: 1, query: 2, replied: 2, insp_sched: 3, insp_done: 3, approved: 4, rejected: 4, withdrawn: 4 }[st]; }
  O.screen({
    id: 'M9-03', route: '/M9-03/:id', area: 'investor', roles: INV, title: 'Application detail',
    render: function (ctx) {
      var s = ctx.state, a = E().app(s, ctx.params.id || ctx.params.rest) || myApps(s, ctx.persona)[0];
      if (!a) return ui.empty({ icon: 'files', title: 'Application not found', action: '<a class="btn btn-primary" href="#/M9-02">My applications</a>' });
      var svc = O.service(a.serviceId), ag = O.agency(a.agency), si = stageOf(a.status), c = O.clock.evaluate(a.clock);
      var stages = ['Submitted', 'Scrutiny', 'Query', 'Inspection', a.status === 'rejected' ? 'Rejected' : 'Decision'].map(function (l, i) { return { label: l, state: i < si || a.status === 'approved' && i <= si ? 'done' : i === si ? 'current' : '' }; });
      var docs = (a.docs || []).map(function (id) { return E().doc(s, id); }).filter(Boolean);
      var people = function (id) { var u = s.users.find(function (x) { return x.id === id; }); return u ? u.name : id === 'system' ? 'System' : (id || '—'); };
      var out = a.outputDocId && E().doc(s, a.outputDocId);
      return O.shell.wsHead(svc.name, a.id + ' · ' + esc(ag.name) + ' · ' + esc(bizName(s, a.businessId)), ui.statusChip(a.status), [{ label: 'My applications', href: '#/M9-02' }, { label: a.id }]) +
        (a.status === 'query' ? ui.alert('warn', 'The agency needs more information — the clock is paused', esc(a.queries[a.queries.length - 1].text) + ' <a href="#/M10-02/' + a.id + '"><b>Reply now</b></a>', 'circle-pause') : '') +
        (out ? ui.alert('ok', 'Approved — ' + out.title + ' issued', 'Certificate No. ' + esc(out.number) + ' is in your Entity Locker. <a href="#/M6-02/' + out.id + '"><b>View certificate</b></a>', 'badge-check') : '') +
        '<div class="card card-pad mt-4">' + ui.hstepper(stages) + '</div>' +
        '<div class="grid mt-4" style="grid-template-columns:minmax(0,1.5fr) minmax(300px,1fr);align-items:start"><div class="col gap-4">' +
          '<div class="card"><div class="card-head"><h3>Timeline</h3></div><div class="card-body"><ul class="timeline">' + a.timeline.slice().reverse().map(function (t, i) {
            return '<li class="' + (i === 0 ? 'current' : 'done') + '"><span class="tl-dot"></span><div class="tl-title">' + esc(O.workflow.status(t.status).label) + (t.note ? ' — ' + esc(t.note) : '') + '</div><div class="tl-meta">' + O.fmt.dateTime(t.at) + ' · ' + esc(people(t.by)) + '</div></li>';
          }).join('') + '</ul></div></div>' +
          '<div class="card"><div class="card-head"><h3>Messages</h3>' + (a.status === 'query' ? '<a class="btn btn-primary btn-sm" href="#/M10-02/' + a.id + '">Reply</a>' : '') + '</div><div class="card-body">' + (a.queries.length ? a.queries.map(function (q) {
            return '<div class="msg off"><b>' + esc(people(q.by)) + ' · ' + esc(ag.short) + '</b><span class="text-xs text-muted"> ' + O.fmt.dateTime(q.at) + '</span><p class="mb-0" style="white-space:pre-line">' + esc(q.text) + '</p></div>' +
              (q.reply ? '<div class="msg me"><b>You</b><span class="text-xs text-muted"> ' + O.fmt.dateTime(q.reply.at) + '</span><p class="mb-0">' + esc(q.reply.text) + '</p>' + (q.reply.docs.length ? '<div class="text-xs mt-2">' + icon('paperclip', 'ic-sm') + q.reply.docs.map(function (id) { return esc((E().doc(s, id) || {}).title); }).join(', ') + '</div>' : '') + '</div>' : '');
          }).join('') : '<p class="text-muted mb-0">No messages. If the agency needs anything, you will get one consolidated query here.</p>') + '</div></div></div>' +
        '<div class="col gap-4"><div class="card card-pad"><h4>Time clock</h4>' + ui.timeClock(a.clock) + '<dl class="kv mt-4"><dt>Time standard</dt><dd>' + a.clock.standard + ' working days</dd><dt>Days used</dt><dd>' + c.used + '</dd>' + (c.due ? '<dt>Expected by</dt><dd>' + O.fmt.date(c.due) + '</dd>' : '') + '<dt>Who acts next</dt><dd>' + esc(O.workflow.status(a.status).actor) + '</dd><dt>Desk</dt><dd>' + esc(a.assignedTo ? people(a.assignedTo) + ', ' + ag.short : ag.short + ' desk') + '</dd></dl></div>' +
          '<div class="card card-pad"><h4>Documents submitted</h4>' + (docs.length ? docs.map(function (d) { return '<a href="#/M6-02/' + d.id + '" class="note-row">' + icon('file-text', 'ic-sm') + '<span>' + esc(d.title) + '<br><span class="text-xs text-muted">' + esc(d.number) + '</span></span></a>'; }).join('') : '<p class="text-sm text-muted mb-0">Documents were attached from your locker.</p>') + '</div>' +
          (out ? '<div class="card card-pad"><a class="btn btn-primary btn-block" href="#/M6-02/' + out.id + '">' + icon('download') + 'Download certificate</a></div>' : '') +
        '</div></div>';
    }
  });

  /* ---------------- M9-04 Project plan view ---------------- */
  O.screen({
    id: 'M9-04', route: '/M9-04', aliases: ['/plan'], area: 'investor', roles: INV, title: 'My plan',
    render: function (ctx) {
      var s = ctx.state, u = ctx.persona, plan = E().planFor(s, u);
      if (!plan) return O.shell.wsHead('My plan') + '<div class="card">' + ui.empty({ icon: 'route', title: 'No plan yet', text: 'Know Your Approvals builds your plan in about five minutes.', action: '<a class="btn btn-primary" href="#/M2-01">Start Know Your Approvals</a>' }) + '</div>';
      var order = ['setup', 'preconstruction', 'construction', 'operation'];
      var stIcon = { done: ['badge-check', 'ok', 'Approved'], active: ['loader', 'info', 'In progress'], ready: ['circle-play', 'idle', 'Ready to apply'], locked: ['lock', 'idle', 'Opens later'] };
      var ready = [];
      var cols = order.map(function (st) {
        var items = plan.items.filter(function (i) { return i.stage === st; });
        if (!items.length) return '';
        return '<div class="road-col"><div class="road-head">' + icon(O.data.STAGES[st].icon) + ' ' + esc(O.data.STAGES[st].label) + '</div>' + items.map(function (i) {
          var r = E().planItemStatus(s, plan, i), svc = O.service(i.svc), m = stIcon[r.state];
          if (r.state === 'ready') ready.push(i.svc);
          return '<div class="road-card ' + r.state + '"><div class="row row-between"><b>' + esc(svc.name) + '</b>' + icon(m[0], 'ic-sm') + '</div><div class="text-xs text-muted">' + esc(O.agency(svc.agency).short) + ' · ' + i.days + ' days</div>' +
            '<div class="mt-2">' + (r.app ? ui.statusChip(r.app.status) : ui.chip(m[2], m[1])) + '</div>' +
            (r.state === 'locked' ? '<div class="text-xs text-muted mt-2">After: ' + i.depends.map(function (d) { return O.service(d).name; }).join(', ') + '</div>' : '') +
            (r.app ? '<a class="text-xs" href="#/M9-03/' + r.app.id + '">Open ' + r.app.id + '</a>' : '') + '</div>';
        }).join('') + '</div>';
      }).join('');
      var done = plan.items.filter(function (i) { return E().planItemStatus(s, plan, i).state === 'done'; }).length;
      return O.shell.wsHead('My plan', esc(plan.title) + ' · from Know Your Approvals on ' + O.fmt.date(plan.createdAt), (ready.length ? '<a class="btn btn-primary" href="#/M7-01?plan=1&services=' + ready.slice(0, 4).join(',') + '">' + icon('square-pen') + 'Apply for the next ' + Math.min(4, ready.length) + '</a>' : '') + '<a class="btn btn-secondary" href="#/M2-04">' + icon('list-checks') + 'Full results</a>', [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'My plan' }]) +
        '<div class="card card-pad row gap-5 mb-4"><span class="ring" style="--p:' + Math.round(done / plan.items.length * 100) + ';--size:72px" data-label="' + done + '/' + plan.items.length + '"></span><div class="grow"><b>' + done + ' of ' + plan.items.length + ' approvals done</b><div class="progress mt-2"><span style="width:' + Math.round(done / plan.items.length * 100) + '%"></span></div></div>' +
        '<div class="row gap-4 text-xs">' + Object.keys(stIcon).map(function (k) { return '<span>' + icon(stIcon[k][0], 'ic-sm') + ' ' + stIcon[k][2] + '</span>'; }).join('') + '</div></div>' +
        '<div class="roadmap">' + cols + '</div>';
    }
  });

  /* ---------------- M10-01 Notification centre ---------------- */
  O.screen({
    id: 'M10-01', route: '/M10-01', aliases: ['/notifications'], area: 'investor', roles: ['investor', 'agency', 'ossc', 'approver', 'grievance', 'oversight', 'admin', 'inspector'], title: 'Notifications',
    areaFor: function (p) { return p ? (O.shell.AREA_FOR_ROLE[p.role] || 'investor') : 'investor'; },
    render: function (ctx) {
      var s = ctx.state, u = ctx.persona, f = ctx.query.f || 'all';
      var list = O.notify.forUser(s, u).filter(function (n) { return f === 'all' || (f === 'unread' && !n.read) || n.type === f; });
      return O.shell.wsHead('Messages and alerts', 'Every update about your applications. Copies go by SMS and email as you set in your preferences.', '<button class="btn btn-secondary" data-readall>' + icon('check-check') + 'Mark all as read</button>', [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Notifications' }]) +
        '<div class="row gap-2 mb-4">' + [['all', 'All'], ['unread', 'Unread'], ['query', 'Queries'], ['approved', 'Approvals'], ['payment', 'Payments'], ['expiry', 'Expiry']].map(function (x) { return '<a class="chip ' + (f === x[0] ? 'chip-info' : 'chip-outline') + '" href="#/M10-01?f=' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</div>' +
        '<div class="card">' + (list.length ? list.map(function (n) {
          return '<a class="notif' + (n.read ? '' : ' unread') + '" href="' + (n.link || '#/M10-01') + '" data-nid="' + n.id + '"><span class="ni">' + icon(n.icon) + '</span><span class="grow"><b>' + esc(n.title) + '</b><br><span class="text-sm text-2">' + esc(n.body) + '</span><br><span class="text-xs text-muted">' + O.fmt.dateTime(n.at) + ' · ' + n.channels.map(function (c) { return { app: 'In app', sms: 'SMS', email: 'Email', whatsapp: 'WhatsApp' }[c]; }).join(', ') + '</span></span>' + (n.read ? '' : '<span class="dot-unread"></span>') + '</a>';
        }).join('') : ui.empty({ icon: 'bell-off', title: 'No notifications' })) + '</div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-readall]', function () { O.store.update(function (s) { O.notify.forUser(s, ctx.persona).forEach(function (n) { n.read = true; }); }); });
      O.on(root, 'click', '[data-nid]', function (e, el) { var id = el.getAttribute('data-nid'); O.store.update(function (s) { var n = s.notifications.find(function (x) { return x.id === id; }); if (n) n.read = true; }); });
    }
  });

  /* ---------------- M10-02 Query thread ---------------- */
  O.screen({
    id: 'M10-02', route: '/M10-02/:id', area: 'investor', roles: INV, title: 'Query', keep: true,
    render: function (ctx) {
      var s = ctx.state, a = E().app(s, ctx.params.id || ctx.params.rest) || myApps(s, ctx.persona).find(function (x) { return x.status === 'query'; });
      if (!a) return ui.empty({ icon: 'message-circle', title: 'No open query', text: 'Agencies have not asked for anything.', action: '<a class="btn btn-primary" href="#/M9-02">My applications</a>' });
      var q = a.queries[a.queries.length - 1], c = O.clock.evaluate(a.clock), open = a.status === 'query';
      var docs = E().docsFor(s, a.businessId);
      var officer = s.users.find(function (u) { return u.id === q.by; }) || { name: 'Desk officer' };
      var overdue = open && O.parseDate(q.due) < O.parseDate(s.meta.today);
      return O.shell.wsHead('Query on ' + a.id, esc(O.service(a.serviceId).name) + ' · ' + esc(O.agency(a.agency).name), ui.statusChip(a.status), [{ label: 'My applications', href: '#/M9-02' }, { label: a.id, href: '#/M9-03/' + a.id }, { label: 'Query' }]) +
        (open ? '<div class="paused-banner">' + icon('circle-pause') + '<div><b>The time clock is paused</b> since ' + O.fmt.date(c.pausedSince) + '. It restarts as soon as you reply. ' + (overdue ? '<b style="color:var(--bad)">Your reply is overdue.</b>' : 'Please reply by <b>' + O.fmt.date(q.due) + '</b>.') + '</div><span class="chip ' + (overdue ? 'chip-bad' : 'chip-warn') + '">' + icon('alarm-clock', 'ic-sm') + 'Due ' + O.fmt.date(q.due) + '</span></div>' :
          ui.alert('ok', 'You replied — the clock is running again', 'The agency is reviewing your reply.')) +
        '<div class="grid mt-4" style="grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr);align-items:start"><div class="card"><div class="card-body">' +
          a.queries.map(function (x) {
            return '<div class="msg off"><div class="row gap-2">' + ui.avatar(officer.name, '#3b78d8') + '<div><b>' + esc(officer.name) + '</b><div class="text-xs text-muted">' + esc(O.agency(a.agency).short) + ' · ' + O.fmt.dateTime(x.at) + ' · round ' + x.round + '</div></div></div><p class="mt-2 mb-0" style="white-space:pre-line">' + esc(x.text) + '</p></div>' +
              (x.reply ? '<div class="msg me"><b>Your reply</b> <span class="text-xs text-muted">' + O.fmt.dateTime(x.reply.at) + '</span><p class="mb-0 mt-2">' + esc(x.reply.text) + '</p>' + (x.reply.docs.length ? '<div class="text-sm mt-2">' + icon('paperclip', 'ic-sm') + ' ' + x.reply.docs.map(function (id) { return esc((E().doc(s, id) || {}).title); }).join(', ') + '</div>' : '') + '</div>' : '');
          }).join('') +
          (open ? '<div class="reply-box"><div class="field"><label>Your reply</label><textarea class="textarea" data-text rows="4" placeholder="Explain what you are sending…"></textarea></div>' +
            '<div class="field"><label>' + icon('folder-lock', 'ic-sm') + ' Attach from your Entity Locker</label><div class="col gap-2 attach-list">' + docs.map(function (d) {
              var expired = d.expiry && O.parseDate(d.expiry) < O.parseDate(s.meta.today);
              return '<label class="check"><input type="checkbox" data-att="' + d.id + '"' + (expired ? ' disabled' : '') + '><span><b>' + esc(d.title) + '</b> <span class="text-xs text-muted">' + esc(d.number) + ' · ' + O.fmt.date(d.issued) + '</span> ' + (expired ? ui.chip('Expired', 'bad') : '') + '</span></label>';
            }).join('') + '</div><a class="text-sm mt-2" href="#/M6-03?back=' + encodeURIComponent('/M10-02/' + a.id) + '">' + icon('upload', 'ic-sm') + ' Upload a new document</a></div>' +
            '<button class="btn btn-primary" data-send>' + icon('send') + 'Send reply</button> <button class="link-btn text-sm" data-fill>' + icon('wand-sparkles', 'ic-sm') + 'Fill demo reply</button></div>' : '') +
        '</div></div>' +
        '<div class="col gap-4"><div class="card card-pad"><h4>Time clock</h4>' + ui.timeClock(a.clock) + '</div><div class="help-panel"><h5>' + icon('lightbulb') + ' Tips</h5><p class="text-sm mb-0">Answer all points in one reply. Attach documents from your locker — the officer sees the same verified copy. If you disagree with the query, say why; you can also <a href="#/M13-01">raise a grievance</a>.</p></div></div></div>';
    },
    mount: function (ctx, root) {
      var s = ctx.state, a = E().app(s, ctx.params.id || ctx.params.rest) || myApps(s, ctx.persona).find(function (x) { return x.status === 'query'; });
      if (!a) return;
      O.on(root, 'click', '[data-fill]', function () {
        var q = a.queries[a.queries.length - 1].text.toLowerCase();
        var t = /lease deed/.test(q) ? 'Please find attached the renewed land lease deed registered at the Land Revenue Office, Palpa (valid until 2036), and the revised detailed project report. The authorised capital is NPR 9.8 billion as in the Memorandum of Association; page 12 of the earlier report had a typing error.' : 'Please find the requested document attached.';
        O.$('[data-text]', root).value = t;
        O.$$('[data-att]', root).forEach(function (el) { var d = E().doc(O.store.get(), el.getAttribute('data-att')); if (d && (/renewed|revised/i.test(d.title) || (/joint venture/i.test(q) && d.type === 'jv-agreement'))) el.checked = true; });
      });
      O.on(root, 'click', '[data-send]', function () {
        var text = O.$('[data-text]', root).value.trim();
        var ids = O.$$('[data-att]:checked', root).map(function (el) { return el.getAttribute('data-att'); });
        if (!text) { O.ui.toast('Write a reply first', '', 'warn'); return; }
        O.simulate({ system: 'agency', title: 'Sending your reply', subtitle: O.agency(a.agency).name, steps: ['Attaching documents from your locker…', 'Delivering to the desk officer…'], result: 'Reply delivered — clock restarted' }).then(function () {
          O.store.update(function (st) { E().replyQuery(st, E().app(st, a.id), text, ids, O.persona().id); }, { action: 'Query answered', target: a.id });
          O.router.refresh();
        });
      });
    }
  });
})(window.OSSC);
