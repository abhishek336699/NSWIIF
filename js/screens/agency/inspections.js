/* =====================================================================
   Journey C — joint inspections (web)
   M12-01 Inspection calendar: combine requests from several agencies
          into one joint slot (risk-based selection flag)
   /inspection/:id  Investor confirms or asks to reschedule
   M12-06 Inspection report (investor and officials), within 48 hours
   The inspector's app (M12-02 … M12-05) is on the iPhone page.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var OFF = ['manager', 'agency'];
  var ST = { requested: ['Requested', 'info'], combined: ['Combined', 'idle'], proposed: ['Proposed — awaiting investor', 'warn'], confirmed: ['Confirmed', 'ok'], pending_sync: ['Done — waiting to sync', 'purple'], done: ['Done', 'ok'], reported: ['Report issued', 'ok'] };
  function chip(st) { var x = ST[st] || [st, 'idle']; return ui.chip(x[0], x[1]); }
  function biz(s, id) { return s.businesses.find(function (b) { return b.id === id; }) || {}; }

  /* ---------------- M12-01 Inspection register (brief 2 §14, §18) ----------------
     One row per inspection across all cases: single and joint, requesting and participating agencies,
     proposed and confirmed dates, status and who must act next. The NSWIIF Manager approves requests and
     monitors; agencies acknowledge, schedule and record findings. No calendar as the primary view. */
  function chip2(j) { return ui.chip(E().insp2.label(j), E().insp2.kind(j)); }
  function caseOf(s, j) { var c = E().caseOf(s, j.businessId); return c ? c.id : '—'; }
  function rowActions(s, p, j) {
    var out = [], org = p.agency, mgr = p.role === 'manager';
    if (mgr && j.status === 'pending_approval') out.push('<button class="btn btn-primary btn-sm" data-ia="approve" data-id="' + j.id + '">' + icon('check', 'ic-sm') + 'Approve</button><button class="btn btn-ghost btn-sm" data-ia="cancel" data-id="' + j.id + '">Not approve</button>');
    if (!mgr && j.status === 'awaiting_confirmation' && j.agencies.indexOf(org) > -1 && !(j.acks || {})[org]) out.push('<button class="btn btn-primary btn-sm" data-ia="ack" data-id="' + j.id + '">' + icon('check', 'ic-sm') + 'Confirm participation</button>');
    if (!mgr && j.requestedBy === org && ['approved', 'accepted', 'rescheduled'].indexOf(j.status) > -1) out.push('<button class="btn btn-primary btn-sm" data-ia="schedule" data-id="' + j.id + '">' + icon('calendar-plus', 'ic-sm') + 'Schedule</button>');
    if (!mgr && j.requestedBy === org && ['proposed', 'confirmed'].indexOf(j.status) > -1) out.push('<button class="btn btn-ghost btn-sm" data-ia="schedule" data-id="' + j.id + '">Reschedule</button>');
    if (!mgr && j.kind === 'single' && j.requestedBy === org && j.status === 'confirmed') out.push('<button class="btn btn-secondary btn-sm" data-ia="record" data-id="' + j.id + '">' + icon('clipboard-check', 'ic-sm') + 'Record findings</button><a class="btn btn-ghost btn-sm" href="mobile.html#/M12-03/' + j.id + '">' + icon('smartphone', 'ic-sm') + 'iPhone</a>');
    if (!mgr && j.kind === 'joint' && j.agencies.indexOf(org) > -1 && ['confirmed', 'in_progress', 'pending_sync'].indexOf(j.status) > -1) out.push('<a class="btn btn-secondary btn-sm" href="mobile.html#/M12-03/' + j.id + '">' + icon('smartphone', 'ic-sm') + 'Open on iPhone</a>');
    return out.join(' ');
  }
  O.screen({
    id: 'M12-01', route: '/M12-01', area: 'agency', roles: OFF, title: 'Inspection register', keep: true,
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, q = ctx.query, mgr = p.role === 'manager', org = p.agency;
      var all = (s.inspections || []).filter(function (j) { return j.kind === 'single' || j.kind === 'joint'; }).filter(function (j) { return mgr || j.agencies.indexOf(org) > -1 || j.requestedBy === org; });
      var term = (q.q || '').toLowerCase();
      var list = all.filter(function (j) {
        var b = biz(s, j.businessId), text = (j.id + ' ' + caseOf(s, j) + ' ' + b.name + ' ' + j.agencies.map(function (a) { return O.agency(a).short + ' ' + O.agency(a).name; }).join(' ')).toLowerCase();
        return (!term || text.indexOf(term) > -1) && (!q.type || j.kind === q.type) && (!q.ag || j.agencies.indexOf(q.ag) > -1) && (!q.sec || b.sector === q.sec) && (!q.st || E().insp2.label(j) === q.st) &&
          (!q.from || (j.date || j.by || '') >= q.from) && (!q.to || (j.date || j.by || '') <= q.to);
      });
      var sel = function (k, label, opts) { return '<select class="select" data-if="' + k + '" style="width:auto"><option value="">' + label + '</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (q[k] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
      var uniq = function (arr) { return arr.filter(function (v, i, a) { return v && a.indexOf(v) === i; }); };
      var cnt = function (f) { return all.filter(f).length; };
      var open = q.open && all.find(function (j) { return j.id === q.open; });
      return O.shell.wsHead(mgr ? 'Inspection register' : 'Inspections', mgr ? 'Every site inspection requested by the participating agencies, single and joint. You approve requests and monitor progress; the agencies schedule, inspect and record findings.' : esc(O.agency(org).name) + ' · inspections you requested or take part in. Raise a request from the case view.', null, [{ label: mgr ? 'Single window overview' : 'Agency dashboard', href: mgr ? '#/manager' : '#/M11-01' }, { label: mgr ? 'Inspection register' : 'Inspections' }]) +
        '<div class="kpi-row">' + ui.kpi({ icon: 'hourglass', label: 'Pending approval', value: String(cnt(function (j) { return j.status === 'pending_approval'; })) }) + ui.kpi({ icon: 'users', label: 'Awaiting agency confirmation', value: String(cnt(function (j) { return j.status === 'awaiting_confirmation'; })) }) +
          ui.kpi({ icon: 'calendar-plus', label: 'To schedule', value: String(cnt(function (j) { return ['approved', 'accepted', 'rescheduled'].indexOf(j.status) > -1; })) }) + ui.kpi({ icon: 'calendar-check', label: 'Scheduled', value: String(cnt(function (j) { return ['proposed', 'confirmed', 'in_progress', 'pending_sync'].indexOf(j.status) > -1; })) }) + ui.kpi({ icon: 'circle-check', label: 'Completed', value: String(cnt(function (j) { return j.status === 'reported' || j.status === 'done'; })) }) + '</div>' +
        '<div class="card card-pad md-bar mt-4"><input class="input" data-iq placeholder="Search inspection ID, case, business or agency…" value="' + esc(q.q || '') + '">' + sel('type', 'Single and joint', [['single', 'Single agency'], ['joint', 'Joint']]) +
          sel('ag', 'All agencies', O.orgs().map(function (o) { return [o.id, o.short]; })) + sel('sec', 'All sectors', uniq(all.map(function (j) { return biz(s, j.businessId).sector; })).map(function (x) { return [x, O.sector(x).label]; })) +
          sel('st', 'All statuses', uniq(all.map(function (j) { return E().insp2.label(j); })).map(function (x) { return [x, x]; })) + '<input class="input" type="date" data-if="from" value="' + esc(q.from || '') + '" title="From" style="width:auto"><input class="input" type="date" data-if="to" value="' + esc(q.to || '') + '" title="To" style="width:auto"></div>' +
        '<div class="card mt-2">' + ui.table([
          { key: 'id', label: 'Inspection', render: function (j) { return O.ui.rippleFor(j.id) + '<a href="#/M12-06/' + j.id + '"><b>' + j.id + '</b></a>'; } },
          { key: 'case', label: 'Case', render: function (j) { var c = caseOf(s, j); return mgr && c !== '—' ? '<a href="#/case/' + c + '">' + c + '</a>' : esc(c); } },
          { key: 'b', label: 'Business / unit', render: function (j) { return esc(biz(s, j.businessId).name); } },
          { key: 'sec', label: 'Sector', render: function (j) { return '<span class="sector-tag">' + esc(O.sector(biz(s, j.businessId).sector).label) + '</span>'; } },
          { key: 'kind', label: 'Type', render: function (j) { return j.kind === 'joint' ? ui.chip('Joint', 'purple', 'users') : ui.chip('Single agency', 'idle', 'user-round'); } },
          { key: 'req', label: 'Requesting agency', render: function (j) { return esc(O.agency(j.requestedBy).short); } },
          { key: 'part', label: 'Participating agencies', render: function (j) { return j.agencies.map(function (a) { return '<span class="text-xs">' + esc(O.agency(a).short) + (j.status === 'awaiting_confirmation' ? ((j.acks || {})[a] ? ' ✓' : ' …') : '') + '</span>'; }).join(', '); } },
          { key: 'by', label: 'Proposed date', render: function (j) { return j.by ? O.fmt.date(j.by) : '—'; } }, { key: 'date', label: 'Confirmed date', render: function (j) { return j.date && ['proposed', 'pending_approval', 'approved', 'accepted', 'awaiting_confirmation', 'cancelled'].indexOf(j.status) === -1 ? O.fmt.date(j.date) + ' ' + esc(j.time || '') : '—'; } },
          { key: 'st', label: 'Status', render: function (j) { return chip2(j); } }, { key: 'next', label: 'Pending action', render: function (j) { return '<span class="text-xs">' + esc(E().insp2.next(s, j)) + '</span>'; } },
          { key: 'a', label: '', sort: false, render: function (j) { return '<div class="row gap-1 row-wrap">' + rowActions(s, p, j) + '<a class="btn btn-ghost btn-sm" href="#/M12-06/' + j.id + '">View details</a></div>'; } }], list, { emptyTitle: 'No inspections match', empty: 'Clear the search or filters.' }) + '</div>';
    },
    mount: function (ctx, root) {
      var go = function () { var parts = []; var t = O.$('[data-iq]', root).value.trim(); if (t) parts.push('q=' + encodeURIComponent(t)); O.$$('[data-if]', root).forEach(function (el) { if (el.value) parts.push(el.getAttribute('data-if') + '=' + encodeURIComponent(el.value)); }); O.go('/M12-01' + (parts.length ? '?' + parts.join('&') : '')); };
      O.$('[data-iq]', root).addEventListener('change', go); O.on(root, 'change', '[data-if]', go);
      if (ctx.query.open) setTimeout(function () { var r = O.$$('tbody tr', root).find(function (tr) { return tr.textContent.indexOf(ctx.query.open) > -1; }); if (r) { r.classList.add('row-flash'); r.scrollIntoView({ block: 'center' }); } }, 80);
    }
  });

  document.addEventListener('click', function (e) { var el = e.target.closest('[data-ia]'); if (!el) return; e.preventDefault(); e.stopPropagation(); O.inspActions.run(el.getAttribute('data-ia'), el.getAttribute('data-id')); });
  /* Inspection actions shared by the register, the case view and the details page */
  O.inspActions = {
    run: function (act, id) {
      var s = O.store.get(), j = E().insp(s, id), p = O.persona();
      var done = function (msg) { ui.toast(msg, id, 'ok'); O.router.refresh(); };
      if (act === 'approve') { O.store.update(function (st) { E().insp2.approve(st, E().insp(st, id)); }, { action: 'Inspection approved', target: id }); return done(j.kind === 'joint' ? 'Approved — agencies asked to confirm' : 'Approved — the agency schedules it'); }
      if (act === 'ack') { O.store.update(function (st) { E().insp2.ack(st, E().insp(st, id), p.agency); }, { action: 'Inspection participation confirmed', target: id }); return done('Participation confirmed'); }
      if (act === 'cancel') {
        var mc = ui.modal({ title: 'Do not approve ' + id, body: '<div class="field"><label>Reason <span class="req">*</span></label><textarea class="textarea" rows="3" data-why></textarea></div>', foot: '<button class="btn btn-ghost" data-close>Back</button><button class="btn btn-danger" data-ok>Do not approve</button>' });
        O.on(mc.el, 'click', '[data-ok]', function () { var why = O.$('[data-why]', mc.el).value.trim(); if (!why) return; O.store.update(function (st) { E().insp2.cancel(st, E().insp(st, id), why); }, { action: 'Inspection not approved', target: id }); mc.close(); done('Request not approved'); });
        return;
      }
      if (act === 'schedule') {
        var ms = ui.modal({ title: 'Schedule inspection ' + id, body: '<p class="text-sm">' + (j.kind === 'joint' ? 'You coordinate the joint visit for ' + j.agencies.map(function (a) { return O.agency(a).short; }).join(', ') + '. The investor confirms the slot.' : 'Your agency conducts this inspection. The investor is notified.') + '</p>' +
          '<div class="grid grid-2"><div class="field"><label>Date <span class="req">*</span></label><input class="input" type="date" data-d value="' + (j.by || O.clock.addWorkingDays(O.store.today(), 3)) + '"></div><div class="field"><label>Time</label><select class="select" data-t><option>10:00</option><option>10:30</option><option>11:00</option><option>14:00</option></select></div></div>',
          foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-ok>' + icon('calendar-check') + (j.kind === 'joint' ? 'Propose to the investor' : 'Schedule') + '</button>' });
        O.on(ms.el, 'click', '[data-ok]', function () { var d = O.$('[data-d]', ms.el).value, t = O.$('[data-t]', ms.el).value; if (!d) return; O.store.update(function (st) { E().insp2.schedule(st, E().insp(st, id), d, t); }, { action: 'Inspection scheduled', target: id, detail: d + ' ' + t }); ms.close(); done(j.kind === 'joint' ? 'Slot proposed to the investor' : 'Inspection scheduled'); });
        return;
      }
      if (act === 'record') {
        var mr = ui.modal({ title: 'Record findings — ' + id, size: 'lg', body: '<p class="text-sm">' + esc(j.purpose || '') + '</p><div class="field"><label>Outcome <span class="req">*</span></label><select class="select" data-o><option value="compliant">Compliant — no corrective action</option><option value="noncompliant">Not fully compliant — corrective action needed</option></select></div><div class="field"><label>Findings</label><textarea class="textarea" rows="3" data-n placeholder="What was found on site"></textarea></div>',
          foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-ok>' + icon('clipboard-check') + 'Record and complete</button>' });
        O.on(mr.el, 'click', '[data-ok]', function () { var o = O.$('[data-o]', mr.el).value, n = O.$('[data-n]', mr.el).value.trim(); O.store.update(function (st) { E().insp2.record(st, E().insp(st, id), o, n); }, { action: 'Inspection findings recorded', target: id }); mr.close(); done('Inspection completed — report shared'); });
      }
    }
  };

  /* Raise an inspection request from a case (brief 2 §14.2): single or joint, internal authorisation, then NSWIIF Manager approval */
  O.raiseInspection = function (appId) {
    var s = O.store.get(), a = E().app(s, appId), p = O.persona(), org = a.agency;
    var others = O.orgs().filter(function (o) { return o.id !== org; });
    var m = ui.modal({ title: 'Raise site inspection request', size: 'lg', body:
      '<p class="text-sm text-2">' + esc(a.id) + ' · ' + esc(O.service(a.serviceId).name) + ' · ' + esc(biz(s, a.businessId).name) + '</p>' +
      '<div class="field"><label>Inspection type <span class="req">*</span></label><div class="az-methods"><label class="ap-card"><input type="radio" name="itype" value="single" data-itype checked><span class="ap-main"><b>Single-agency inspection</b><span class="ap-why">Conducted by ' + esc(O.agency(org).short) + ' only. No other agency is involved.</span></span></label>' +
        '<label class="ap-card"><input type="radio" name="itype" value="joint" data-itype><span class="ap-main"><b>Joint-agency inspection</b><span class="ap-why">Needs other participating agencies at the same visit.</span></span></label></div></div>' +
      '<div class="field hidden" data-iagencies><label>Participating agencies <span class="req">*</span></label><div class="ins-ag">' + others.map(function (o) { return '<label class="check"><input type="checkbox" value="' + o.id + '" data-iag><span>' + esc(o.short + ' — ' + o.name) + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="field"><label>Purpose of the inspection <span class="req">*</span></label><textarea class="textarea" rows="3" data-ipur placeholder="What the visit must check"></textarea></div>' +
      '<div class="field"><label>Inspect by</label><input class="input" type="date" data-iby value="' + O.clock.addWorkingDays(s.meta.today, 10) + '"></div>' +
      '<label class="check"><input type="checkbox" data-iauth><span>Internally authorised by the approving authority of ' + esc(O.agency(org).short) + '</span></label>' +
      ui.alert('info', 'What happens next', 'The NSWIIF Manager approves the request. ' + 'For a joint inspection the other agencies confirm their participation, then ' + esc(O.agency(org).short) + ' schedules and coordinates the visit.') + '<div data-ierr></div>',
      foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-isend>' + icon('send') + 'Submit request</button>' });
    O.on(m.el, 'change', '[data-itype]', function () {
      var joint = O.$('[data-itype]:checked', m.el).value === 'joint';
      O.$('[data-iagencies]', m.el).classList.toggle('hidden', !joint);
      if (!joint) O.$$('[data-iag]', m.el).forEach(function (c) { c.checked = false; }); /* stale selections cleared */
    });
    O.on(m.el, 'click', '[data-isend]', function () {
      var kind = O.$('[data-itype]:checked', m.el).value, ags = O.$$('[data-iag]:checked', m.el).map(function (c) { return c.value; }), pur = O.$('[data-ipur]', m.el).value.trim(), err = [];
      if (kind === 'joint' && !ags.length) err.push('Select at least one other agency for a joint inspection.');
      if (pur.length < 5) err.push('Describe the purpose of the inspection.');
      if (!O.$('[data-iauth]', m.el).checked) err.push('Confirm the internal authorisation.');
      if (err.length) { O.$('[data-ierr]', m.el).innerHTML = ui.alert('bad', err.join(' ')); return; }
      var j;
      O.store.update(function (st) { j = E().insp2.raise(st, E().app(st, appId), { kind: kind, agencies: ags, purpose: pur, by: O.$('[data-iby]', m.el).value }); }, { action: 'Inspection requested', target: appId });
      m.close(); ui.toast('Inspection request ' + j.id + ' sent', 'The NSWIIF Manager approves it next.', 'ok'); O.router.refresh();
    });
  };

  /* ---------------- Investor: confirm the slot ---------------- */
  O.screen({
    id: 'INSP-CONFIRM', route: '/inspection/:id', area: 'investor', roles: ['investor'], title: 'Confirm inspection',
    render: function (ctx) {
      var s = ctx.state, j = E().insp(s, ctx.params.id);
      if (!j) return ui.empty({ icon: 'calendar-x', title: 'Inspection not found' });
      var b = biz(s, j.businessId);
      return O.shell.wsHead(j.kind === 'joint' ? 'Joint inspection' : 'Site inspection', esc(b.name) + ' · ' + esc(j.site), ui.chip(E().insp2.label(j), E().insp2.kind(j)), [{ label: 'Dashboard', href: '#/M9-01' }, { label: j.id }]) +
        '<div class="grid grid-2" style="align-items:start"><div class="card card-pad"><h3>' + icon('calendar-clock') + ' ' + O.fmt.date(j.date) + ' at ' + j.time + '</h3>' +
          '<p class="text-2">' + (j.agencies.length > 1 ? 'Instead of ' + j.agencies.length + ' separate visits, these agencies will inspect together, once:' : 'This agency will inspect the site:') + '</p><ul>' + j.agencies.map(function (a) { return '<li><b>' + esc(O.agency(a).name) + '</b> — ' + (E().CHECKLISTS[a] || []).length + ' checklist items</li>'; }).join('') + '</ul>' +
          '<p class="text-sm text-muted">' + icon('info', 'ic-sm') + ' Please have the site in-charge and the documents listed in the checklist ready. The report will be shared with you within 48 hours.</p>' +
          (j.status === 'proposed' ? '<div class="row gap-2"><button class="btn btn-primary" data-confirm>' + icon('circle-check') + 'Confirm this slot</button><button class="btn btn-secondary" data-resched>' + icon('calendar-sync') + 'Ask to reschedule</button></div>' :
            j.report ? '<a class="btn btn-primary" href="#/M12-06/' + j.id + '">' + icon('file-text') + 'Open the report</a>' : ui.alert('ok', 'Confirmed', 'The inspectors will visit on ' + O.fmt.date(j.date) + '.')) + '</div>' +
        '<div class="card card-pad"><h4>What will be checked</h4>' + j.agencies.map(function (a) { return '<details class="acc"><summary>' + esc(O.agency(a).short) + ' checklist' + icon('chevron-down') + '</summary><div class="acc-body"><ol class="text-sm" style="padding-left:18px;margin:0">' + (E().CHECKLISTS[a] || []).map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol></div></details>'; }).join('') + '</div></div>';
    },
    mount: function (ctx, root) {
      function act(resched) { O.store.update(function (s) { E().confirmInspection(s, E().insp(s, ctx.params.id), ctx.persona.id, resched); }, { action: resched ? 'Inspection rescheduled' : 'Inspection confirmed', target: ctx.params.id }); ui.toast(resched ? 'New slot confirmed' : 'Inspection confirmed', resched ? 'The NSWIIF moved the visit by two working days.' : 'The inspectors have been notified.', 'ok'); }
      O.on(root, 'click', '[data-confirm]', function () { act(false); });
      O.on(root, 'click', '[data-resched]', function () { act(true); });
    }
  });

  /* ---------------- M12-06 Inspection report ---------------- */
  O.inspRowActions = rowActions;
  O.screen({
    id: 'M12-06', route: '/M12-06/:id', area: 'agency', roles: ['investor'].concat(OFF), title: 'Inspection report',
    render: function (ctx) {
      var s = ctx.state, j = E().insp(s, ctx.params.id || ctx.params.rest) || s.inspections.find(function (x) { return x.kind === 'joint'; });
      if (!j) return ui.empty({ icon: 'file-x', title: 'No inspection selected', action: '<a class="btn btn-primary" href="#/M12-01">Calendar</a>' });
      var b = biz(s, j.businessId), r = j.report;
      var insp = s.users.find(function (u) { return u.id === j.inspectorId; }) || {};
      var hours = r ? Math.max(1, Math.round(O.clock.workingDaysBetween(j.date, r.at.slice(0, 10)) * 24)) : null;
      var body = r ? (
        '<div class="grid grid-4">' + ui.kpi({ icon: 'building-2', label: 'Agencies', value: String(j.agencies.length) }) + ui.kpi({ icon: 'list-checks', label: 'Items checked', value: String(Object.keys(j.checklist).reduce(function (n, a) { return n + j.checklist[a].filter(function (x) { return x.ans; }).length; }, 0)) }) +
          ui.kpi({ icon: 'triangle-alert', label: 'Corrective actions', value: String(r.nonCompliance.length) }) + ui.kpi({ icon: 'timer', label: 'Report shared', value: (hours <= 48 ? 'Within 48 h' : hours + ' h'), sub: O.fmt.dateTime(r.at) }) + '</div>' +
        (r.nonCompliance.length ? '<div class="card mt-4"><div class="card-head"><h3>' + icon('triangle-alert') + ' Corrective actions</h3></div>' + ui.table([
          { key: 'a', label: 'Agency', render: function (x) { return esc(O.agency(x.agency).short); } }, { key: 'i', label: 'Finding', render: function (x) { return '<b>' + esc(x.item) + '</b>' + (x.comment ? '<div class="text-xs text-muted">' + esc(x.comment) + '</div>' : ''); } },
          { key: 'ac', label: 'Corrective action', render: function (x) { return esc(x.action); } }, { key: 'd', label: 'Due', render: function (x) { return O.fmt.date(x.due); } }], r.nonCompliance) + '</div>' : ui.alert('ok', 'No non-compliance found', 'All checklist items were met.')) +
        '<div class="grid grid-2 mt-4" style="align-items:start">' + j.agencies.map(function (a) {
          return '<div class="card"><div class="card-head"><h4>' + esc(O.agency(a).name) + '</h4></div><div class="card-body">' + j.checklist[a].map(function (it) {
            var c = { yes: ['ok', 'Yes', 'circle-check'], no: ['bad', 'No', 'circle-x'], na: ['idle', 'N/A', 'circle-minus'] }[it.ans] || ['idle', 'Not checked', 'circle-dashed'];
            return '<div class="chk-row"><span class="grow text-sm">' + esc(it.q) + (it.comment ? '<br><span class="text-xs text-muted">' + esc(it.comment) + '</span>' : '') + '</span>' + ui.chip(c[1], c[0], c[2]) + '</div>';
          }).join('') + '</div></div>';
        }).join('') + '</div>' +
        '<div class="card card-pad mt-4"><h4>Geo-tagged photos</h4><div class="photo-grid">' + (j.photos.length ? j.photos.map(function (p) { return '<figure class="photo" style="--h:' + p.hue + '"><span>' + icon('image') + '</span><figcaption><b>' + esc(p.caption) + '</b><br>' + p.lat + '° N, ' + p.lng + '° E · ' + O.fmt.dateTime(p.at) + '</figcaption></figure>'; }).join('') : '<p class="text-muted">No photos.</p>') + '</div></div>' +
        '<div class="card card-pad mt-4 row gap-5 row-wrap"><div><b>Inspector</b><div class="sig">' + (j.signatures.inspector ? '<img src="' + j.signatures.inspector + '" alt="">' : '') + '</div>' + esc(insp.name || '') + '</div><div><b>Unit representative</b><div class="sig">' + (j.signatures.rep ? '<img src="' + j.signatures.rep + '" alt="">' : '') + '</div>Site in-charge, ' + esc(b.name) + '</div></div>')
        : ui.alert('info', 'Report not yet available', 'Status: ' + E().insp2.label(j) + '. The report is generated when the findings are recorded (web) or the inspector signs off and the app syncs (iPhone).');
      var p = ctx.persona || {}, details = '<div class="card card-pad mb-4"><div class="row row-between row-wrap gap-2"><h4 class="mb-0">' + icon('clipboard-list') + ' Inspection details</h4><div class="row gap-1 row-wrap">' + (p.role === 'investor' ? '' : (O.inspRowActions ? O.inspRowActions(s, p, j) : '')) + '</div></div>' +
        '<dl class="kv mt-2"><dt>Type</dt><dd>' + (j.kind === 'joint' ? 'Joint-agency inspection' : 'Single-agency inspection') + '</dd><dt>Requesting agency</dt><dd>' + esc(O.agency(j.requestedBy || j.agencies[0]).name) + '</dd><dt>Participating agencies</dt><dd>' + j.agencies.map(function (a) { return esc(O.agency(a).short) + (j.kind === 'joint' && (j.acks || {})[a] ? ' (confirmed)' : ''); }).join(', ') + '</dd>' +
        (j.appId ? '<dt>Application</dt><dd>' + esc(j.appId) + '</dd>' : '') + '<dt>Purpose</dt><dd>' + esc(j.purpose || '—') + '</dd>' + (j.internalAuth ? '<dt>Internal authorisation</dt><dd>' + esc(j.internalAuth.by) + ', ' + O.fmt.dateTime(j.internalAuth.at) + '</dd>' : '') +
        '<dt>Proposed date</dt><dd>' + (j.by ? O.fmt.date(j.by) : '—') + '</dd><dt>Confirmed date</dt><dd>' + (j.date && ['confirmed', 'in_progress', 'pending_sync', 'done', 'reported'].indexOf(j.status) > -1 ? O.fmt.date(j.date) + ' ' + esc(j.time || '') : '—') + '</dd><dt>Status</dt><dd>' + ui.chip(E().insp2.label(j), E().insp2.kind(j)) + '</dd><dt>Pending action</dt><dd>' + esc(E().insp2.next(s, j)) + '</dd></dl></div>';
      body = details + body;
      return O.shell.wsHead((j.kind === 'joint' ? 'Joint inspection ' : 'Inspection ') + j.id, esc(b.name) + (j.date ? ' · ' + O.fmt.date(j.date) : '') + ' · ' + j.agencies.map(function (a) { return O.agency(a).short; }).join(', '), ui.chip(E().insp2.label(j), E().insp2.kind(j)) + (r ? ' <button class="btn btn-secondary" onclick="window.print()">' + icon('download') + 'Download</button>' : ''), [{ label: ctx.persona && ctx.persona.role === 'investor' ? 'Dashboard' : 'Inspections', href: ctx.persona && ctx.persona.role === 'investor' ? '#/M9-01' : '#/M12-01' }, { label: j.id }]) + body +
        '<div class="card card-pad mt-4"><h4>History</h4><ul class="timeline">' + j.history.slice().reverse().map(function (h) { return '<li class="done"><span class="tl-dot"></span><div class="tl-title">' + esc(h.text) + '</div><div class="tl-meta">' + O.fmt.dateTime(h.at) + '</div></li>'; }).join('') + '</ul></div>';
    }
  });
})(window.OSSC);
