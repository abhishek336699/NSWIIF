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
  var OFF = ['ossc', 'agency', 'approver', 'inspector', 'oversight'];
  var ST = { requested: ['Requested', 'info'], combined: ['Combined', 'idle'], proposed: ['Proposed — awaiting investor', 'warn'], confirmed: ['Confirmed', 'ok'], pending_sync: ['Done — waiting to sync', 'purple'], done: ['Done', 'ok'], reported: ['Report issued', 'ok'] };
  function chip(st) { var x = ST[st] || [st, 'idle']; return ui.chip(x[0], x[1]); }
  function biz(s, id) { return s.businesses.find(function (b) { return b.id === id; }) || {}; }

  /* ---------------- M12-01 Inspection calendar ---------------- */
  O.screen({
    id: 'M12-01', route: '/M12-01', area: 'agency', roles: OFF, title: 'Inspections calendar', keep: true,
    render: function (ctx) {
      var s = ctx.state, today = O.parseDate(s.meta.today);
      var reqs = s.inspections.filter(function (i) { return i.kind === 'request' && i.status === 'requested'; });
      var joints = s.inspections.filter(function (i) { return i.kind === 'joint'; });
      var byBiz = {}; reqs.forEach(function (r) { (byBiz[r.businessId] = byBiz[r.businessId] || []).push(r); });
      /* month grid */
      var first = new Date(today.getFullYear(), today.getMonth(), 1), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
      var cells = '';
      for (var i = 0; i < 42; i++) {
        var d = new Date(start); d.setDate(start.getDate() + i); var iso = O.isoDate(d);
        var ev = joints.filter(function (j) { return j.date === iso; });
        var other = d.getMonth() !== today.getMonth(), wk = !O.clock.isWorkingDay(d);
        cells += '<div class="cal-cell' + (other ? ' other' : '') + (wk ? ' wk' : '') + (iso === s.meta.today ? ' today' : '') + '"><span class="cal-d">' + d.getDate() + '</span>' +
          ev.map(function (j) { return '<a class="cal-ev ' + j.status + '" href="#/M12-06/' + j.id + '">' + icon('clipboard-check', 'ic-sm') + esc(biz(s, j.businessId).name.split(' ')[0]) + ' · ' + j.agencies.length + ' agencies</a>'; }).join('') + '</div>';
      }
      var suggested = s.meta.today; /* same-day slot keeps the demo flowing */
      return O.shell.wsHead('Inspections calendar', 'Combine inspection requests from several agencies into one joint visit. The investor confirms the slot; inspectors use the mobile app on site.', null, [{ label: 'Officer home', href: '#/M11-01' }, { label: 'Inspections' }]) +
        '<div class="grid" style="grid-template-columns:minmax(0,1.7fr) minmax(320px,1fr);align-items:start">' +
        '<div class="card"><div class="card-head"><h3>' + icon('calendar-days') + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][today.getMonth()] + ' ' + today.getFullYear() + '</h3><span class="text-sm text-muted">' + joints.length + ' joint inspection(s)</span></div>' +
          '<div class="cal"><div class="cal-hd">Mon</div><div class="cal-hd">Tue</div><div class="cal-hd">Wed</div><div class="cal-hd">Thu</div><div class="cal-hd">Fri</div><div class="cal-hd">Sat</div><div class="cal-hd">Sun</div>' + cells + '</div></div>' +
        '<div class="col gap-4"><div class="card"><div class="card-head"><h3>Requests to combine</h3><span class="badge-count">' + reqs.length + '</span></div><div class="card-body">' +
          (Object.keys(byBiz).length ? Object.keys(byBiz).map(function (b) {
            var list = byBiz[b];
            return '<div class="combine"><div class="row row-between"><b>' + esc(biz(s, b).name) + '</b>' + (list.length > 1 ? '<span class="tag tag-sim">' + icon('flag', 'ic-sm') + 'Risk: medium · selected</span>' : '') + '</div><div class="text-xs text-muted mb-2">' + esc(list[0].site) + '</div>' +
              list.map(function (r) { return '<label class="check mb-2"><input type="checkbox" checked data-req="' + r.id + '"><span><b>' + esc(O.agency(r.agency).name) + '</b><br><span class="text-xs text-muted">' + esc(r.purpose) + ' · wants a visit by ' + O.fmt.date(r.by) + '</span></span></label>'; }).join('') +
              '<div class="grid grid-2 mt-2"><div class="field mb-0"><label>Joint slot (all agencies free)</label><input class="input" type="date" data-date value="' + suggested + '"></div><div class="field mb-0"><label>Time</label><select class="select" data-time><option>10:00</option><option>11:30</option><option>14:00</option></select></div></div>' +
              '<button class="btn btn-primary btn-block mt-4" data-propose="' + b + '">' + icon('calendar-plus') + 'Propose one joint slot</button></div>';
          }).join('') : ui.empty({ icon: 'calendar-check', title: 'No open requests', text: 'Requests raised from cases appear here.' })) + '</div></div>' +
          '<div class="card"><div class="card-head"><h3>Joint inspections</h3></div>' + ui.table([
            { key: 'id', label: 'ID', render: function (j) { return '<b>' + j.id + '</b>'; } },
            { key: 'b', label: 'Business', render: function (j) { return esc(biz(s, j.businessId).name); } },
            { key: 'd', label: 'Date', render: function (j) { return O.fmt.date(j.date) + ' ' + j.time; } },
            { key: 'st', label: 'Status', render: function (j) { return chip(j.status); } }], joints, { rowLink: function (j) { return '#/M12-06/' + j.id; }, empty: 'None yet.' }) + '</div></div></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-propose]', function (e, el) {
        var box = el.closest('.combine');
        var ids = O.$$('[data-req]:checked', box).map(function (x) { return x.getAttribute('data-req'); });
        if (ids.length < 2) { ui.toast('Choose at least two requests', 'A joint inspection combines two or more agencies.', 'warn'); return; }
        var date = O.$('[data-date]', box).value, time = O.$('[data-time]', box).value;
        O.simulate({ system: 'agency', title: 'Joint inspection', subtitle: 'Checking agency calendars', steps: ['Checking inspectors\' availability…', 'Reserving one slot for all agencies…', 'Notifying the investor…'], result: 'Slot proposed to the investor' }).then(function () {
          O.store.update(function (s) { E().proposeJoint(s, ids, date, time, ctx.persona.id); }, { action: 'Joint inspection proposed', detail: ids.join(', ') });
          O.router.refresh();
        });
      });
    }
  });

  /* ---------------- Investor: confirm the slot ---------------- */
  O.screen({
    id: 'INSP-CONFIRM', route: '/inspection/:id', area: 'investor', roles: ['investor'], title: 'Confirm inspection',
    render: function (ctx) {
      var s = ctx.state, j = E().insp(s, ctx.params.id);
      if (!j) return ui.empty({ icon: 'calendar-x', title: 'Inspection not found' });
      var b = biz(s, j.businessId);
      return O.shell.wsHead('Joint inspection', esc(b.name) + ' · ' + esc(j.site), chip(j.status), [{ label: 'Dashboard', href: '#/M9-01' }, { label: j.id }]) +
        '<div class="grid grid-2" style="align-items:start"><div class="card card-pad"><h3>' + icon('calendar-clock') + ' ' + O.fmt.date(j.date) + ' at ' + j.time + '</h3>' +
          '<p class="text-2">Instead of ' + j.agencies.length + ' separate visits, these agencies will inspect together, once:</p><ul>' + j.agencies.map(function (a) { return '<li><b>' + esc(O.agency(a).name) + '</b> — ' + (E().CHECKLISTS[a] || []).length + ' checklist items</li>'; }).join('') + '</ul>' +
          '<p class="text-sm text-muted">' + icon('info', 'ic-sm') + ' Please have the site in-charge and the documents listed in the checklist ready. The report will be shared with you within 48 hours.</p>' +
          (j.status === 'proposed' ? '<div class="row gap-2"><button class="btn btn-primary" data-confirm>' + icon('circle-check') + 'Confirm this slot</button><button class="btn btn-secondary" data-resched>' + icon('calendar-sync') + 'Ask to reschedule</button></div>' :
            j.report ? '<a class="btn btn-primary" href="#/M12-06/' + j.id + '">' + icon('file-text') + 'Open the report</a>' : ui.alert('ok', 'Confirmed', 'The inspectors will visit on ' + O.fmt.date(j.date) + '.')) + '</div>' +
        '<div class="card card-pad"><h4>What will be checked</h4>' + j.agencies.map(function (a) { return '<details class="acc"><summary>' + esc(O.agency(a).short) + ' checklist' + icon('chevron-down') + '</summary><div class="acc-body"><ol class="text-sm" style="padding-left:18px;margin:0">' + (E().CHECKLISTS[a] || []).map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol></div></details>'; }).join('') + '</div></div>';
    },
    mount: function (ctx, root) {
      function act(resched) { O.store.update(function (s) { E().confirmInspection(s, E().insp(s, ctx.params.id), ctx.persona.id, resched); }, { action: resched ? 'Inspection rescheduled' : 'Inspection confirmed', target: ctx.params.id }); ui.toast(resched ? 'New slot confirmed' : 'Inspection confirmed', resched ? 'The OSSC moved the visit by two working days.' : 'The inspectors have been notified.', 'ok'); }
      O.on(root, 'click', '[data-confirm]', function () { act(false); });
      O.on(root, 'click', '[data-resched]', function () { act(true); });
    }
  });

  /* ---------------- M12-06 Inspection report ---------------- */
  O.screen({
    id: 'M12-06', route: '/M12-06/:id', area: 'agency', roles: ['investor'].concat(OFF), title: 'Inspection report',
    areaFor: function (p) { return p && p.role === 'investor' ? 'investor' : 'agency'; },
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
        : ui.alert('info', 'Report not yet available', 'Status: ' + (ST[j.status] || [j.status])[0] + '. The report is generated automatically when the inspector signs off and the app syncs.');
      return O.shell.wsHead('Joint inspection report', esc(b.name) + ' · ' + O.fmt.date(j.date) + ' · ' + j.agencies.map(function (a) { return O.agency(a).short; }).join(', '), chip(j.status) + (r ? ' <button class="btn btn-secondary" onclick="window.print()">' + icon('download') + 'Download</button>' : ''), [{ label: ctx.persona && ctx.persona.role === 'investor' ? 'Dashboard' : 'Inspections', href: ctx.persona && ctx.persona.role === 'investor' ? '#/M9-01' : '#/M12-01' }, { label: j.id }]) + body +
        '<div class="card card-pad mt-4"><h4>History</h4><ul class="timeline">' + j.history.slice().reverse().map(function (h) { return '<li class="done"><span class="tl-dot"></span><div class="tl-title">' + esc(h.text) + '</div><div class="tl-meta">' + O.fmt.dateTime(h.at) + '</div></li>'; }).join('') + '</ul></div>';
    }
  });
})(window.OSSC);
