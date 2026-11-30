/* =====================================================================
   Remaining MVP screens
   Investor: M4-04 Authorised representative · M4-06 Security settings
             M5-03 Edit and change request · M5-04 Consent and sharing log
             M5-05 Business switcher · M10-03 Notification preferences
   Agency:   M11-07 Inter-agency consultation · M11-08 Assisted mode (OSSC desk)
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var INV = ['investor'];
  function head(t, lead, crumbs, actions) { return O.shell.wsHead(t, lead, actions, crumbs); }
  function acc(s) { s.account = s.account || { reps: [], prefs: null, consentOff: [], sessionsOut: [], changes: [] }; return s.account; }

  /* ---------------- M4-04 Authorised representative ---------------- */
  O.screen({
    id: 'M4-04', route: '/M4-04', area: 'investor', roles: INV, title: 'Authorised representatives', keep: true,
    render: function (ctx) {
      var s = ctx.state, reps = acc(s).reps, b = O.business();
      var seedRep = { name: 'Sabina Shrestha (Everest Investment Advisory)', scope: 'All services', biz: b.name, until: '2027-11-30', status: 'Approved', doc: 'Authority letter AL-2026-114' };
      var list = [seedRep].concat(reps);
      return head('Authorised representatives', 'People who can apply and reply on behalf of ' + esc(b.name) + '. The business owner approves each authority.', [{ label: 'Account', href: '#/M4-06' }, { label: 'Representatives' }]) +
        '<div class="card">' + ui.table([{ key: 'n', label: 'Representative', render: function (r) { return '<b>' + esc(r.name) + '</b><div class="text-xs text-muted">' + esc(r.doc) + '</div>'; } }, { key: 's', label: 'Scope', render: function (r) { return esc(r.scope); } },
          { key: 'u', label: 'Valid until', render: function (r) { return O.fmt.date(r.until); } }, { key: 'st', label: 'Status', render: function (r) { return r.status === 'Approved' ? ui.chip('Approved by owner', 'ok', 'badge-check') : ui.chip('Waiting for owner', 'warn', 'clock'); } },
          { key: 'x', label: '', sort: false, render: function (r, i) { return r.status !== 'Approved' ? '<button class="btn btn-primary btn-sm" data-approve-rep>' + icon('check', 'ic-sm') + 'Approve as owner (demo)</button>' : '<button class="btn btn-ghost btn-sm" data-revoke>Revoke</button>'; } }], list) + '</div>' +
        '<div class="card card-pad mt-4"><h4>' + icon('user-plus') + ' Add a representative</h4><div class="grid grid-3"><div class="field"><label>Name or OSSC user ID</label><input class="input" data-rn value="Bishal Karki (Himal Legal Associates)"></div>' +
        '<div class="field"><label>Scope</label><select class="select" data-rs><option>All services</option><option>Only: FDI approval and NRB recording</option><option>Only: visas and work permits</option></select></div><div class="field"><label>Valid until</label><input class="input" type="date" data-ru value="2027-06-30"></div></div>' +
        '<div class="field"><label>Power of attorney or authority letter</label><button class="btn btn-secondary btn-sm" data-up>' + icon('upload', 'ic-sm') + 'Upload</button> <span class="text-sm text-muted" data-upn></span></div>' +
        '<button class="btn btn-primary" data-add>' + icon('send') + 'Send for owner approval</button></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-up]', function () { O.$('[data-upn]', root).textContent = 'authority-letter.pdf (read: valid until 30 Jun 2027)'; });
      O.on(root, 'click', '[data-add]', function () { O.store.update(function (s) { acc(s).reps.push({ name: O.$('[data-rn]', root).value, scope: O.$('[data-rs]', root).value, until: O.$('[data-ru]', root).value, status: 'Pending', doc: 'Authority letter (uploaded)' }); }, { action: 'Representative added' }); O.router.refresh(); });
      O.on(root, 'click', '[data-approve-rep]', function () { O.store.update(function (s) { acc(s).reps.forEach(function (r) { r.status = 'Approved'; }); }, { action: 'Representative approved by owner' }); ui.toast('Authority approved', 'The representative can now act within the scope.', 'ok'); O.router.refresh(); });
      O.on(root, 'click', '[data-revoke]', function () { ui.toast('Revoke', 'The representative loses access immediately (demo).', 'info'); });
    }
  });

  /* ---------------- M4-06 Security settings ---------------- */
  O.screen({
    id: 'M4-06', route: '/M4-06', area: 'investor', roles: INV, title: 'Account and security', keep: true,
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, out = acc(s).sessionsOut;
      var sessions = [['This browser — Chrome on Windows', 'Kathmandu · now', 's1'], ['iPhone app', 'Pokhara · 2 hours ago', 's2'], ['Edge on Windows', 'Kathmandu · 3 days ago', 's3']].filter(function (x) { return out.indexOf(x[2]) === -1; });
      return head('Account and security', esc(p.name) + ' · ' + esc(p.email || ''), [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Account and security' }]) +
        '<div class="grid grid-2" style="align-items:start"><div class="col gap-4"><div class="card card-pad"><h4>' + icon('id-card') + ' Identity</h4><dl class="kv"><dt>e-KYC</dt><dd>' + (p.kyc === 'verified' ? ui.chip('Verified', 'ok', 'shield-check') : ui.chip('Pending', 'warn')) + '</dd><dt>Nationality</dt><dd>' + esc(p.nationality || '—') + '</dd><dt>Mobile</dt><dd>' + esc(p.mobile || '—') + '</dd><dt>Email</dt><dd>' + esc(p.email || '—') + '</dd></dl></div>' +
          '<div class="card card-pad"><h4>' + icon('key-round') + ' How you receive one-time passwords</h4><label class="check mb-2"><input type="checkbox" checked><span>SMS to ' + esc(p.mobile || '') + '</span></label><label class="check mb-2"><input type="checkbox" checked><span>Email</span></label><label class="check"><input type="checkbox"><span>Authenticator app</span></label></div>' +
          '<div class="card card-pad"><h4>' + icon('users') + ' Representatives and businesses</h4><a class="note-row" href="#/M4-04">' + icon('user-check', 'ic-sm') + ' Authorised representatives</a><a class="note-row" href="#/M5-05">' + icon('building-2', 'ic-sm') + ' My businesses</a><a class="note-row" href="#/M5-04">' + icon('shield', 'ic-sm') + ' Consent and sharing log</a><a class="note-row" href="#/M10-03">' + icon('bell-ring', 'ic-sm') + ' Notification preferences</a></div></div>' +
        '<div class="col gap-4"><div class="card"><div class="card-head"><h4>' + icon('monitor-smartphone') + ' Active sessions</h4></div><div class="card-body">' + sessions.map(function (x) { return '<div class="row row-between note-row"><span><b>' + x[0] + '</b><br><span class="text-xs text-muted">' + x[1] + '</span></span>' + (x[2] === 's1' ? ui.chip('Current', 'ok') : '<button class="btn btn-ghost btn-sm" data-out="' + x[2] + '">Sign out</button>') + '</div>'; }).join('') + '</div></div>' +
          '<div class="card"><div class="card-head"><h4>' + icon('history') + ' Login history</h4></div>' + ui.table([{ key: 0, label: 'When' }, { key: 1, label: 'Method' }, { key: 2, label: 'Result', render: function (r) { return r[2] === 'Success' ? ui.chip('Success', 'ok') : ui.chip('Failed', 'bad'); } }],
            [[O.fmt.date(s.meta.today) + ' 08:40', 'Password + OTP', 'Success'], ['27 Nov 2026 17:12', 'Nagarik App', 'Success'], ['27 Nov 2026 17:10', 'Password', 'Failed'], ['24 Nov 2026 09:05', 'Password + OTP', 'Success']].map(function (r) { return { 0: r[0], 1: r[1], 2: r[2] }; })) + '</div></div></div>';
    },
    mount: function (ctx, root) { O.on(root, 'click', '[data-out]', function (e, el) { var id = el.getAttribute('data-out'); O.store.update(function (s) { acc(s).sessionsOut.push(id); }, { action: 'Session signed out' }); O.router.refresh(); }); }
  });

  /* ---------------- M5-03 Edit and change request ---------------- */
  O.screen({
    id: 'M5-03', route: '/M5-03', area: 'investor', roles: INV, title: 'Change request', keep: true,
    render: function (ctx) {
      var b = O.business(), ch = acc(ctx.state).changes.filter(function (c) { return c.biz === b.id; });
      var locked = [['Directors', 'Office of the Company Registrar', 'OCR-AMEND'], ['Share capital and shareholders', 'Office of the Company Registrar', 'OCR-SHARE'], ['Industry capacity or ownership', 'Department of Industry', 'DOI-AMEND'], ['PAN / VAT details', 'Inland Revenue Department', 'IRD-PAN']];
      return head('Edit profile and request changes', esc(b.name) + ' — fields from agency systems are changed through that agency; self-declared fields you can edit directly.', [{ label: 'Business profile', href: '#/M5-01' }, { label: 'Changes' }]) +
        '<div class="grid grid-2" style="align-items:start"><div class="card card-pad"><h4>' + icon('lock') + ' Fields owned by an agency</h4>' + locked.map(function (l) { return '<div class="row row-between note-row"><span><b>' + l[0] + '</b><br><span class="text-xs text-muted">Owned by ' + l[1] + '</span></span><a class="btn btn-secondary btn-sm" href="#/M7-01?add=' + l[2] + '">' + icon('file-pen-line', 'ic-sm') + 'Start change request</a></div>'; }).join('') + '</div>' +
        '<div class="card card-pad"><h4>' + icon('pencil') + ' Self-declared fields</h4><div class="field"><label>Products and services ' + ui.sourceTag('self-declared') + '</label><input class="input" data-pv value="' + esc((b.profile || {}).products || '') + '"></div><div class="field"><label>Planned Nepali employees</label><input class="input" data-ev type="number" value="' + (((b.profile || {}).employees || {}).nepali || 0) + '"></div>' +
          '<button class="btn btn-primary" data-save>' + icon('save') + 'Save</button><h5 class="mt-5">History</h5>' + (ch.length ? ch.map(function (c) { return '<div class="text-sm note-row">' + icon('history', 'ic-sm') + ' ' + esc(c.text) + ' · ' + O.fmt.dateTime(c.at) + '</div>'; }).join('') : '<p class="text-sm text-muted">No edits yet.</p>') + '</div></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-save]', function () {
        var pv = O.$('[data-pv]', root).value, ev = +O.$('[data-ev]', root).value;
        O.store.update(function (s) { var b = s.businesses.find(function (x) { return x.id === s.session.businessId; }); b.profile = b.profile || {}; b.profile.products = pv; b.profile.employees = Object.assign({}, b.profile.employees, { nepali: ev }); acc(s).changes.unshift({ biz: b.id, text: 'Products / employees updated', at: O.store.now() }); }, { action: 'Profile self-declared fields edited' });
        ui.toast('Saved', 'Change recorded in the profile history.', 'ok'); O.router.refresh();
      });
    }
  });

  /* ---------------- M5-04 Consent and sharing log ---------------- */
  O.screen({
    id: 'M5-04', route: '/M5-04', area: 'investor', roles: INV, title: 'Consent and sharing log', keep: true,
    render: function (ctx) {
      var s = ctx.state, b = O.business(), off = acc(s).consentOff;
      var uses = s.applications.filter(function (a) { return a.businessId === b.id; }).map(function (a) { return { at: a.submittedAt, agency: O.agency(a.agency).name, fields: 'Business identity, ownership, project details', docs: (a.docs || []).length, purpose: O.service(a.serviceId).name + ' (' + a.id + ')' }; })
        .concat((s.shares || []).filter(function (x) { return x.businessId === b.id; }).map(function (x) { return { at: x.at, agency: O.agency(x.to).name, fields: '—', docs: x.docs.length, purpose: x.purpose }; }));
      var optional = [['analytics', 'Use my anonymised data in public statistics'], ['partners', 'Share my contact with investment-promotion partners'], ['survey', 'Invite me to investor satisfaction surveys']];
      return head('Consent and sharing log', 'Which agency used which of your data, when and why. Data needed to process an application is shared under the law; optional sharing you can withdraw.', [{ label: 'Business profile', href: '#/M5-01' }, { label: 'Consent log' }]) +
        '<div class="card">' + ui.table([{ key: 'at', label: 'Date', render: function (u) { return O.fmt.date(u.at); } }, { key: 'a', label: 'Agency', render: function (u) { return esc(u.agency); } }, { key: 'f', label: 'Data used', render: function (u) { return esc(u.fields); } }, { key: 'd', label: 'Documents', num: true, render: function (u) { return u.docs; } }, { key: 'p', label: 'Purpose', render: function (u) { return esc(u.purpose); } }], uses, { empty: 'Nothing has been shared yet.' }) + '</div>' +
        '<div class="card card-pad mt-4"><h4>Optional consents</h4>' + optional.map(function (o) { var on = off.indexOf(o[0]) === -1; return '<div class="row row-between note-row"><span>' + o[1] + '</span><label class="switch"><input type="checkbox" data-c="' + o[0] + '"' + (on ? ' checked' : '') + '><span></span></label></div>'; }).join('') + '</div>';
    },
    mount: function (ctx, root) { O.$$('[data-c]', root).forEach(function (el) { el.addEventListener('change', function () { var k = el.getAttribute('data-c'); O.store.update(function (s) { var a = acc(s); a.consentOff = el.checked ? a.consentOff.filter(function (x) { return x !== k; }) : a.consentOff.concat([k]); }, { action: 'Consent ' + (el.checked ? 'given' : 'withdrawn'), detail: k }); ui.toast(el.checked ? 'Consent given' : 'Consent withdrawn', '', 'ok'); }); }); }
  });

  /* ---------------- M5-05 Business switcher ---------------- */
  O.screen({
    id: 'M5-05', route: '/M5-05', area: 'investor', roles: INV, title: 'My businesses',
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona;
      return head('My businesses', p.consultant ? 'You act for ' + p.businesses.length + ' clients. Switch to work on another business.' : 'Businesses linked to your account.', [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Businesses' }], '<a class="btn btn-secondary" href="#/M4-03">' + icon('plus') + 'Link a business</a>') +
        '<div class="grid grid-3">' + p.businesses.map(function (id) {
          var b = s.businesses.find(function (x) { return x.id === id; }), apps = s.applications.filter(function (a) { return a.businessId === id; }), open = apps.filter(function (a) { return O.workflow.isOpen(a.status); }).length, q = apps.filter(function (a) { return a.status === 'query'; }).length, cur = s.session.businessId === id;
          return '<div class="card card-pad col gap-2' + (cur ? ' biz-cur' : '') + '"><div class="row row-between"><b>' + esc(b.name) + '</b>' + (cur ? ui.chip('Current', 'info') : '') + '</div><div class="text-sm text-2">' + esc(b.activity) + '</div><div class="row gap-2 text-sm"><span>' + icon('files', 'ic-sm') + ' ' + open + ' open</span>' + (q ? ui.chip(q + ' query', 'warn') : '') + '</div>' + (cur ? '' : '<button class="btn btn-primary btn-sm" data-sw="' + id + '">Switch to this business</button>') + '</div>';
        }).join('') + '</div>';
    },
    mount: function (ctx, root) { O.on(root, 'click', '[data-sw]', function (e, el) { var id = el.getAttribute('data-sw'); O.store.update(function (s) { s.session.businessId = id; }); ui.toast('Switched', O.business().name, 'ok'); O.go('/M9-01'); }); }
  });

  /* ---------------- M10-03 Notification preferences ---------------- */
  var EVENTS = [['submitted', 'Application submitted, payment received'], ['query', 'Query raised, reply due'], ['inspection', 'Inspection proposed or report available'], ['approved', 'Approved or rejected'], ['expiry', 'Licence expiring (90 / 60 / 30 days)'], ['grievance', 'Grievance updates']];
  var CHN = [['app', 'In app'], ['sms', 'SMS'], ['email', 'Email'], ['whatsapp', 'WhatsApp']];
  O.screen({
    id: 'M10-03', route: '/M10-03', area: 'investor', roles: INV, title: 'Notification preferences', keep: true,
    render: function (ctx) {
      var pr = acc(ctx.state).prefs || {};
      return head('Notification preferences', 'Choose how you hear about each kind of event, and in which language.', [{ label: 'Notifications', href: '#/M10-01' }, { label: 'Preferences' }]) +
        '<div class="card"><table class="table matrix"><thead><tr><th>Event</th>' + CHN.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>' + EVENTS.map(function (ev) {
          return '<tr><td>' + esc(ev[1]) + '</td>' + CHN.map(function (c) { var k = ev[0] + ':' + c[0], on = pr[k] == null ? (c[0] !== 'whatsapp' || ev[0] === 'expiry') : pr[k]; return '<td><label class="switch"><input type="checkbox" data-p="' + k + '"' + (on ? ' checked' : '') + (c[0] === 'app' ? ' disabled' : '') + '><span></span></label></td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table><div class="card-foot row gap-4"><span class="text-sm">Language of messages</span><select class="select" style="max-width:200px" data-lang-pref><option>English</option><option' + (pr.lang === 'ne' ? ' selected' : '') + ' value="ne">नेपाली</option></select><span class="text-xs text-muted">In-app notifications are always on.</span></div></div>';
    },
    mount: function (ctx, root) {
      O.$$('[data-p]', root).forEach(function (el) { el.addEventListener('change', function () { O.store.update(function (s) { var a = acc(s); a.prefs = a.prefs || {}; a.prefs[el.getAttribute('data-p')] = el.checked; }); ui.toast('Preference saved', '', 'ok'); }); });
      O.$('[data-lang-pref]', root).addEventListener('change', function (e) { O.store.update(function (s) { var a = acc(s); a.prefs = a.prefs || {}; a.prefs.lang = e.target.value; }); ui.toast('Language saved', '', 'ok'); });
    }
  });

  /* ---------------- M11-07 Inter-agency consultation ---------------- */
  O.screen({
    id: 'M11-07', route: '/M11-07', area: 'agency', roles: ['agency', 'manager'], title: 'Inter-agency consultation', keep: true,
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, list = s.consultations || [], app = ctx.query.app;
      var mine = s.applications.filter(function (a) { return (p.agency === 'OIBN' || a.agency === p.agency) && O.workflow.isOpen(a.status); });
      return head('Inter-agency consultation', 'Ask another agency for comments with a deadline. Replies appear in the case.', [{ label: 'Officer home', href: '#/M11-01' }, { label: 'Consultation' }]) +
        '<div class="grid" style="grid-template-columns:minmax(0,1.5fr) minmax(320px,1fr);align-items:start"><div class="card"><div class="card-head"><h4>Consultations</h4></div>' + ui.table([
          { key: 'c', label: 'Case', render: function (c) { return '<a href="#/M11-03/' + c.appId + '"><b>' + c.appId + '</b></a>'; } }, { key: 't', label: 'Asked', render: function (c) { return esc(O.agency(c.to).short); } },
          { key: 'q', label: 'Question', render: function (c) { return esc(c.question) + (c.reply ? '<div class="msg me mt-2 mb-0"><b>' + esc(O.agency(c.to).short) + ':</b> ' + esc(c.reply) + '</div>' : ''); } },
          { key: 'd', label: 'Due', render: function (c) { return O.fmt.date(c.due); } }, { key: 's', label: 'Status', render: function (c) { return c.reply ? ui.chip('Replied', 'ok') : ui.chip('Waiting', 'warn'); } },
          { key: 'x', label: '', sort: false, render: function (c) { return c.reply ? '' : '<button class="btn btn-secondary btn-sm" data-sim="' + c.id + '">Simulate reply</button>'; } }], list, { empty: 'No consultations yet.' }) + '</div>' +
        '<div class="card card-pad"><h4>' + icon('messages-square') + ' Ask another agency</h4><div class="field"><label>Case</label><select class="select" data-ca>' + mine.map(function (a) { return '<option value="' + a.id + '"' + (a.id === app ? ' selected' : '') + '>' + a.id + ' — ' + esc(O.service(a.serviceId).name) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>Agency</label><select class="select" data-to>' + O.data.agencies.filter(function (a) { return a.id !== p.agency; }).map(function (a) { return '<option value="' + a.id + '"' + (a.id === 'MOFE' ? ' selected' : '') + '>' + esc(a.name) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>Question</label><textarea class="textarea" data-q rows="3">Please confirm that the IEE approval for the plant site covers the revised capacity of 3,000 tonnes per day.</textarea></div>' +
          '<div class="field"><label>Reply needed within</label><select class="select" data-d><option value="5">5 working days</option><option value="3">3 working days</option></select></div><button class="btn btn-primary" data-ask>' + icon('send') + 'Send request</button></div></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-ask]', function () {
        var appId = O.$('[data-ca]', root).value, to = O.$('[data-to]', root).value;
        O.store.update(function (s) { s.consultations = s.consultations || []; s.consultations.unshift({ id: O.uid('ic'), appId: appId, from: ctx.persona.agency, to: to, question: O.$('[data-q]', root).value, due: O.clock.addWorkingDays(s.meta.today, +O.$('[data-d]', root).value), reply: null }); var a = E().app(s, appId); if (a && a.status === 'scrutiny') O.workflow.transition(s, a, 'referred', { note: 'Referred to ' + O.agency(to).short + ' for comment' }); }, { action: 'Inter-agency consultation sent', target: appId });
        ui.toast('Request sent to ' + O.agency(to).short, 'The case shows "Referred" until the reply arrives.', 'ok'); O.router.refresh();
      });
      O.on(root, 'click', '[data-sim]', function (e, el) {
        var id = el.getAttribute('data-sim');
        O.store.update(function (s) { var c = s.consultations.find(function (x) { return x.id === id; }); c.reply = 'Confirmed. The IEE approval covers up to 3,000 tonnes per day; no further study is needed.'; var a = E().app(s, c.appId); if (a && a.status === 'referred') O.workflow.transition(s, a, 'scrutiny', { note: 'Comment received from ' + O.agency(c.to).short }); (a.notes = a.notes || []).push({ by: 'system', at: O.store.now(), text: O.agency(c.to).short + ': ' + c.reply }); }, { action: 'Consultation reply received' });
        O.router.refresh();
      });
    }
  });

  /* ---------------- M11-08 Assisted mode (OSSC desk) ---------------- */
  O.screen({
    id: 'M11-08', route: '/M11-08', area: 'agency', roles: ['manager', 'agency'], title: 'Assisted mode', keep: true,
    render: function (ctx) {
      return head('Assisted mode — OSSC desk', 'File an application for a walk-in investor: only the services of the selected organisation, the same form as online, scanned documents and recorded consent. The investor gets the same tracking as online.', [{ label: 'Agency dashboard', href: '#/M11-01' }, { label: 'Assisted mode' }]) +
        O.assisted.render(ctx, { base: '/M11-08', device: 'web' });
    },
    mount: function (ctx, root) { O.assisted.mount(ctx, root, { base: '/M11-08', device: 'web' }); }
  });
})(window.OSSC);
