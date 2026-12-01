/* =====================================================================
   Remaining MVP screens
   Investor: M4-04 Authorised representative · M4-06 Security settings
             M5-03 Edit and change request · M5-04 Consent and sharing log
             M5-05 Business switcher · M10-03 Notification preferences
   Agency:   M11-07 Inter-agency consultation · M11-08 Assisted mode (NSWIIF desk)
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
        '<div class="card card-pad mt-4"><h4>' + icon('user-plus') + ' Add a representative</h4><div class="grid grid-3"><div class="field"><label>Name or NSWIIF user ID</label><input class="input" data-rn value="Bishal Karki (Himal Legal Associates)"></div>' +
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

  /* ---------------- M11-07 Inter-agency consultation (brief 2 §13) ----------------
     Received (to answer) and Sent lists for the selected organisation; the NSWIIF Manager sees all and
     monitors. A consultation never moves the application or its decision to the consulted agency. */
  function cChip(c) { var st = E().consult.status(c), k = E().consult.ST[st] || [st, 'idle']; return ui.chip(k[0], k[1]); }
  function docTitle(s, id) { var d = (s.documents || []).find(function (x) { return x.id === id; }); return d ? d.title + (d.number ? ' · ' + d.number : '') : id; }
  O.screen({
    id: 'M11-07', route: '/M11-07', area: 'agency', roles: ['agency', 'manager'], title: 'Inter-agency consultation', keep: true,
    render: function (ctx) {
      var s = ctx.state, p = ctx.persona, mgr = p.role === 'manager', org = p.agency, q = ctx.query, all = s.consultations || [];
      var open = q.open && all.find(function (c) { return c.id === q.open; });
      if (open) {
        var c = open, a = E().app(s, c.appId) || {}, b = s.businesses.find(function (x) { return x.id === a.businessId; }) || {}, st = E().consult.status(c);
        var isTo = !mgr && c.to === org, isFrom = !mgr && c.from === org;
        var actions = '';
        if (isTo && (st === 'awaiting response' || st === 'under review')) actions = '<div class="card card-pad"><h4>' + icon('reply') + ' Your response</h4><div class="field"><label>Opinion / response <span class="req">*</span></label><textarea class="textarea" rows="4" data-cr></textarea></div>' +
          '<div class="row gap-2 row-wrap"><button class="btn btn-secondary btn-sm" data-cup>' + icon('paperclip', 'ic-sm') + 'Attach supporting document</button><span class="text-xs text-muted" data-cupn>' + ((ctx.state.session.cAttach || {})[c.id] || []).length + ' attached</span></div>' +
          '<div class="row gap-2 mt-4"><button class="btn btn-primary" data-csend>' + icon('send') + 'Submit response</button></div><hr><div class="field"><label>Need more information first?</label><input class="input" data-cq placeholder="Your question to ' + esc(O.agency(c.from).short) + '"></div><button class="btn btn-ghost btn-sm" data-cask>' + icon('message-circle-question', 'ic-sm') + 'Request clarification</button></div>';
        if (isFrom && st === 'clarification requested') actions = '<div class="card card-pad"><h4>' + icon('message-circle-question') + ' Clarification requested</h4><p class="text-sm">' + esc(((c.clarifications || []).slice(-1)[0] || {}).q || '') + '</p><div class="field"><label>Your answer <span class="req">*</span></label><textarea class="textarea" rows="3" data-ca2></textarea></div><button class="btn btn-primary" data-cclar>' + icon('send') + 'Send answer</button></div>';
        if (isFrom && st === 'response submitted') actions = '<div class="card card-pad"><h4>' + icon('check-check') + ' Review the response</h4><p class="text-sm">The response is part of the case. ' + esc(O.agency(c.from).short) + ' keeps the application and the decision.</p><div class="field"><label>Note (optional)</label><input class="input" data-cnote></div><div class="row gap-2"><button class="btn btn-primary" data-cclose>' + icon('check') + 'Accept response and continue processing</button><a class="btn btn-secondary" href="#/M11-03/' + c.appId + '">Open the case</a></div></div>';
        if (mgr) actions = ui.alert('info', 'Monitoring view', 'The NSWIIF Manager follows the consultation; the agencies exchange opinions and ' + esc(O.agency(c.from).short) + ' keeps the decision.');
        return head('Consultation ' + c.id, esc(c.subject || c.question), [{ label: 'Inter-agency consultation', href: '#/M11-07' }, { label: c.id }]) +
          '<div class="grid" style="grid-template-columns:minmax(0,1.5fr) minmax(300px,1fr);align-items:start"><div class="col gap-4">' +
            '<div class="card card-pad"><div class="row row-between"><h4 class="mb-0">' + esc(c.subject || 'Consultation') + '</h4>' + cChip(c) + '</div><dl class="kv mt-2"><dt>From → to</dt><dd>' + esc(O.agency(c.from).name) + ' → ' + esc(O.agency(c.to).name) + '</dd><dt>Priority</dt><dd>' + esc(c.priority || 'Normal') + '</dd><dt>Response due</dt><dd>' + O.fmt.date(c.due) + '</dd><dt>Raised</dt><dd>' + (c.at ? O.fmt.dateTime(c.at) : '—') + '</dd></dl>' +
              '<div class="msg off mt-2"><b>' + esc(O.agency(c.from).short) + '</b><p class="mb-0">' + esc(c.question) + '</p></div>' +
              (c.clarifications || []).map(function (x) { return '<div class="msg off"><b>' + esc(O.agency(c.to).short) + ' asks:</b> ' + esc(x.q) + (x.a ? '<div class="mt-1"><b>' + esc(O.agency(c.from).short) + ':</b> ' + esc(x.a) + '</div>' : '') + '</div>'; }).join('') +
              (c.reply ? '<div class="msg me"><b>' + esc(O.agency(c.to).short) + ' response</b> <span class="text-xs text-muted">' + (c.repliedAt ? O.fmt.dateTime(c.repliedAt) : '') + '</span><p class="mb-0">' + esc(c.reply) + '</p>' + ((c.replyDocs || []).length ? '<div class="text-xs mt-1">' + icon('paperclip', 'ic-sm') + ' ' + c.replyDocs.map(function (d) { return esc(docTitle(s, d)); }).join(', ') + '</div>' : '') + '</div>' : '') + '</div>' +
            actions + '</div>' +
          '<aside class="col gap-4"><div class="card card-pad"><h4>' + icon('file-text') + ' Application</h4><dl class="kv"><dt>Case</dt><dd>' + (mgr && E().caseOf(s, a.businessId) ? '<a href="#/case/' + E().caseOf(s, a.businessId).id + '">' + esc(E().caseOf(s, a.businessId).id) + '</a>' : esc((E().caseOf(s, a.businessId) || {}).id || '—')) + '</dd><dt>Application</dt><dd>' + esc(a.id || c.appId) + '</dd><dt>Service</dt><dd>' + esc(a.serviceId ? O.service(a.serviceId).name : '') + '</dd><dt>Business</dt><dd>' + esc(b.name || '') + '</dd><dt>Sector</dt><dd>' + esc(O.sector(b.sector).label) + '</dd><dt>Status</dt><dd>' + (a.status ? ui.statusChip(a.status) : '') + '</dd><dt>Owner of the decision</dt><dd>' + esc(O.agency(c.from).short) + '</dd></dl></div>' +
            '<div class="card card-pad"><h4>' + icon('paperclip') + ' Shared documents</h4>' + ((c.docs || []).length ? '<ul class="text-sm" style="padding-left:18px;margin:0">' + c.docs.map(function (d) { return '<li>' + esc(docTitle(s, d)) + '</li>'; }).join('') + '</ul>' : '<p class="text-sm text-muted mb-0">No documents shared.</p>') + '</div>' +
            '<div class="card card-pad"><h4>' + icon('history') + ' History</h4><ul class="timeline">' + (c.history || []).slice().reverse().map(function (h) { return '<li class="done"><span class="tl-dot"></span><div class="tl-title">' + esc(h.text) + '</div><div class="tl-meta">' + O.fmt.dateTime(h.at) + '</div></li>'; }).join('') + '</ul></div></aside></div>';
      }
      var tab = mgr ? 'all' : (q.tab || 'received');
      var list = all.filter(function (c) { return mgr || (tab === 'received' ? c.to === org : c.from === org); });
      var term = (q.q || '').toLowerCase(); list = list.filter(function (c) { return !term || (c.id + ' ' + c.appId + ' ' + (c.subject || '') + ' ' + c.question + ' ' + O.agency(c.from).short + ' ' + O.agency(c.to).short).toLowerCase().indexOf(term) > -1; });
      return head('Inter-agency consultation', mgr ? 'All consultations between participating agencies — monitoring view.' : esc(O.agency(org).name) + ' · raise a consultation from the case view (Raise consultation request). The application stays with the agency that processes it.', [{ label: mgr ? 'Single window overview' : 'Agency dashboard', href: mgr ? '#/manager' : '#/M11-01' }, { label: 'Consultation' }]) +
        (mgr ? '' : '<div class="tabs mb-2">' + [['received', 'Received — to answer'], ['sent', 'Sent by us']].map(function (t) { var n = all.filter(function (c) { return t[0] === 'received' ? c.to === org : c.from === org; }).length; return '<a href="#/M11-07?tab=' + t[0] + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + ' (' + n + ')</a>'; }).join('') + '</div>') +
        '<div class="card card-pad md-bar"><input class="input" data-cq-s placeholder="Search consultation, application, subject or agency…" value="' + esc(q.q || '') + '"></div>' +
        '<div class="card mt-2">' + ui.table([
          { key: 'id', label: 'Consultation', render: function (c) { return O.ui.rippleFor(c.id) + '<a href="#/M11-07?open=' + c.id + '"><b>' + esc(c.id) + '</b></a>'; } },
          { key: 'a', label: 'Application', render: function (c) { return esc(c.appId); } }, { key: 'f', label: 'From → to', render: function (c) { return esc(O.agency(c.from).short + ' → ' + O.agency(c.to).short); } },
          { key: 's', label: 'Subject', render: function (c) { return esc(c.subject || c.question.slice(0, 80)); } }, { key: 'p', label: 'Priority', render: function (c) { return c.priority === 'High' ? ui.chip('High', 'bad') : '<span class="text-xs text-muted">Normal</span>'; } },
          { key: 'd', label: 'Due', render: function (c) { return O.fmt.date(c.due) + (!c.reply && c.due < s.meta.today ? ' ' + ui.chip('Overdue', 'bad') : ''); } }, { key: 'st', label: 'Status', render: cChip }], list, { rowLink: function (c) { return '#/M11-07?open=' + c.id; }, emptyTitle: 'No consultations', empty: tab === 'received' ? 'No other agency has asked you anything.' : 'Raise one from a case with Raise consultation request.' }) + '</div>';
    },
    mount: function (ctx, root) {
      var id = ctx.query.open, search = O.$('[data-cq-s]', root);
      if (search) search.addEventListener('change', function () { O.go('/M11-07?' + (ctx.query.tab ? 'tab=' + ctx.query.tab + '&' : '') + 'q=' + encodeURIComponent(search.value)); });
      if (!id) return;
      var c0 = E().consult.get(O.store.get(), id);
      if (c0 && ctx.persona.role === 'agency' && c0.to === ctx.persona.agency && E().consult.status(c0) === 'awaiting response') O.store.update(function (s) { E().consult.open(s, E().consult.get(s, id)); });
      O.on(root, 'click', '[data-cup]', function () {
        O.simulate({ system: 'agency', title: 'Attach document', steps: ['Uploading…', 'Saved to the case file'], result: 'Attached' }).then(function () {
          O.store.update(function (s) { var a = E().app(s, E().consult.get(s, id).appId), did = O.uid('d'); s.documents.unshift({ id: did, businessId: a.businessId, type: 'agency-opinion', title: O.agency(ctx.persona.agency).short + ' supporting note for ' + id, issuer: O.agency(ctx.persona.agency).name, number: 'NOTE-' + String(Date.now()).slice(-4), issued: s.meta.today, verified: true }); s.session.cAttach = s.session.cAttach || {}; (s.session.cAttach[id] = s.session.cAttach[id] || []).push(did); });
          var n = O.$('[data-cupn]', root); if (n) n.textContent = (O.store.get().session.cAttach[id] || []).length + ' attached';
        });
      });
      O.on(root, 'click', '[data-csend]', function () {
        var t = O.$('[data-cr]', root).value.trim(); if (t.length < 5) { ui.toast('Write the response first', '', 'warn'); return; }
        O.store.update(function (s) { E().consult.reply(s, E().consult.get(s, id), t, (s.session.cAttach || {})[id] || []); if (s.session.cAttach) delete s.session.cAttach[id]; }, { action: 'Consultation response submitted', target: id });
        ui.toast('Response submitted', 'Sent back to ' + O.agency(E().consult.get(O.store.get(), id).from).short + '.', 'ok'); O.router.refresh();
      });
      O.on(root, 'click', '[data-cask]', function () { var q = O.$('[data-cq]', root).value.trim(); if (q.length < 5) { ui.toast('Write your question first', '', 'warn'); return; } O.store.update(function (s) { E().consult.askClarification(s, E().consult.get(s, id), q); }, { action: 'Consultation clarification requested', target: id }); ui.toast('Clarification requested', '', 'ok'); O.router.refresh(); });
      O.on(root, 'click', '[data-cclar]', function () { var a = O.$('[data-ca2]', root).value.trim(); if (a.length < 3) { ui.toast('Write the answer first', '', 'warn'); return; } O.store.update(function (s) { E().consult.clarify(s, E().consult.get(s, id), a); }, { action: 'Consultation clarified', target: id }); ui.toast('Answer sent', '', 'ok'); O.router.refresh(); });
      O.on(root, 'click', '[data-cclose]', function () { var n = (O.$('[data-cnote]', root) || {}).value || ''; O.store.update(function (s) { E().consult.close(s, E().consult.get(s, id), n.trim()); }, { action: 'Consultation closed', target: id }); ui.toast('Consultation closed', 'Processing of the application continues.', 'ok'); O.router.refresh(); });
    }
  });

  /* Raise a consultation from the case view (brief 2 §13.1) */
  O.raiseConsultation = function (appId) {
    var s = O.store.get(), a = E().app(s, appId), org = a.agency;
    var docs = (a.docs || []).map(function (id) { return (s.documents || []).find(function (d) { return d.id === id; }); }).filter(Boolean);
    var m = ui.modal({ title: 'Raise consultation request', size: 'lg', body:
      '<dl class="kv"><dt>Case</dt><dd>' + esc((E().caseOf(s, a.businessId) || {}).id || '—') + '</dd><dt>Application / service</dt><dd>' + esc(a.id + ' · ' + O.service(a.serviceId).name) + '</dd><dt>Requesting agency</dt><dd>' + esc(O.agency(org).name) + '</dd></dl>' +
      '<div class="field"><label>Receiving agency <span class="req">*</span></label><select class="select" data-cto><option value="">Choose a participating agency…</option>' + O.orgs().filter(function (o) { return o.id !== org; }).map(function (o) { return '<option value="' + o.id + '">' + esc(o.short + ' — ' + o.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>Subject <span class="req">*</span></label><input class="input" data-csub placeholder="e.g. Does the IEE cover the revised capacity?"></div>' +
      '<div class="field"><label>Consultation details <span class="req">*</span></label><textarea class="textarea" rows="4" data-cdet placeholder="Your questions and the context the other agency needs"></textarea></div>' +
      '<div class="field"><label>Documents to share</label>' + (docs.length ? '<div class="ins-ag">' + docs.map(function (d) { return '<label class="check"><input type="checkbox" value="' + d.id + '" data-cdoc checked><span>' + esc(d.title) + '</span></label>'; }).join('') + '</div>' : '<p class="text-sm text-muted mb-0">No documents on this application.</p>') + '</div>' +
      '<div class="grid grid-2"><div class="field"><label>Response due</label><select class="select" data-cdue><option value="5">5 working days (standard)</option><option value="3">3 working days</option><option value="10">10 working days</option></select></div><div class="field"><label>Priority</label><select class="select" data-cpri><option>Normal</option><option>High</option></select></div></div><div data-cerr></div>',
      foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-csub-go>' + icon('send') + 'Submit consultation request</button>' });
    O.on(m.el, 'click', '[data-csub-go]', function () {
      var to = O.$('[data-cto]', m.el).value, sub = O.$('[data-csub]', m.el).value.trim(), det = O.$('[data-cdet]', m.el).value.trim(), err = [];
      if (!to) err.push('Choose the receiving agency.'); if (sub.length < 5) err.push('Enter a subject.'); if (det.length < 10) err.push('Enter the consultation details.');
      if (err.length) { O.$('[data-cerr]', m.el).innerHTML = ui.alert('bad', err.join(' ')); return; }
      var c;
      O.store.update(function (st) { c = E().consult.raise(st, appId, { to: to, subject: sub, details: det, docs: O.$$('[data-cdoc]:checked', m.el).map(function (x) { return x.value; }), due: O.clock.addWorkingDays(st.meta.today, +O.$('[data-cdue]', m.el).value), priority: O.$('[data-cpri]', m.el).value }); }, { action: 'Consultation raised', target: appId });
      m.close(); ui.toast('Consultation ' + c.id + ' sent to ' + O.agency(to).short, 'Their response appears in this case.', 'ok'); O.router.refresh();
    });
  };

  /* ---------------- M11-08 Assisted mode (NSWIIF desk) ---------------- */
  O.screen({
    id: 'M11-08', route: '/M11-08', area: 'agency', roles: ['manager', 'agency'], title: 'Assisted mode', keep: true,
    render: function (ctx) {
      return head('Assisted mode — NSWIIF desk', 'File an application for a walk-in investor: only the services of the selected organisation, the same form as online, scanned documents and recorded consent. The investor gets the same tracking as online.', [{ label: 'Agency dashboard', href: '#/M11-01' }, { label: 'Assisted mode' }]) +
        O.assisted.render(ctx, { base: '/M11-08', device: 'web' });
    },
    mount: function (ctx, root) { O.assisted.mount(ctx, root, { base: '/M11-08', device: 'web' }); }
  });
})(window.OSSC);
