/* =====================================================================
   M18 Administration console — run and change the platform without code
   M18-01 Users and roles · M18-02 Organisation · M18-03 Service catalogue
   manager (maker-checker) · M18-04 Workflow designer · M18-05 Rule
   management (edits the LIVE Know Your Approvals rules, with a test panel)
   M18-06 Form builder · M18-07 Templates · M18-08 Content management
   M18-09 Master data (holidays drive the time clock) · M18-10 Integration
   monitor · M18-11 Audit logs (tamper-evident chain)
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var R = ['admin'];
  function A(s) { s.admin = s.admin || { pending: [], versions: [], ruleOff: [], workflow: null, formReq: {}, content: null, svcEdits: {} }; return s.admin; }
  function adm() { return A(O.store.get()); }
  function head(title, lead, actions) { return O.shell.wsHead(title, lead, actions, [{ label: 'Administration', href: '#/M18-01' }, { label: title }]); }
  function makerBanner(kind) {
    var p = adm().pending.filter(function (x) { return !kind || x.kind === kind; });
    return p.length ? '<div class="maker">' + icon('user-check') + '<div class="grow"><b>' + p.length + ' change(s) awaiting approval (maker-checker)</b><div class="text-sm">' + p.map(function (x) { return esc(x.title) + ' — by ' + esc(x.by); }).join(' · ') + '</div></div><button class="btn btn-primary btn-sm" data-approve-all="' + (kind || '') + '">' + icon('check-check', 'ic-sm') + 'Approve as checker</button></div>' : '';
  }
  /* Approved service edits are applied to the catalogue everywhere */
  function applyEdits() { var e = adm().svcEdits; Object.keys(e).forEach(function (id) { var s = O.service(id); if (s) Object.assign(s, e[id]); }); }
  O.store.subscribe(function () { applyEdits(); });
  setTimeout(applyEdits, 0);
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-approve-all]'); if (!b) return;
    var kind = b.getAttribute('data-approve-all');
    O.store.update(function (s) {
      var a = A(s), now = O.store.now();
      a.pending.filter(function (x) { return !kind || x.kind === kind; }).forEach(function (x) {
        if (x.kind === 'service') { a.svcEdits[x.target] = Object.assign(a.svcEdits[x.target] || {}, x.change); }
        if (x.kind === 'workflow') { a.workflow = x.change; }
        a.versions.unshift({ kind: x.kind, title: x.title, at: now, maker: x.by, checker: O.persona().name });
      });
      a.pending = a.pending.filter(function (x) { return kind && x.kind !== kind; });
    }, { action: 'Maker-checker: changes approved and published' });
    ui.toast('Published', 'The change is live; the previous version is kept in history.', 'ok');
  });

  /* ---------------- M18-01 Users and roles ---------------- */
  var PERMS = ['View cases', 'Process cases', 'Raise queries', 'Approve / e-sign', 'Manage grievances', 'View MIS', 'Edit services and rules', 'Manage users'];
  var ROLEPERM = { investor: [], ossc: [1, 1, 1, 0, 1, 1, 0, 0], agency: [1, 1, 1, 0, 0, 1, 0, 0], approver: [1, 0, 0, 1, 0, 1, 0, 0], inspector: [1, 0, 0, 0, 0, 0, 0, 0], grievance: [1, 0, 0, 0, 1, 1, 0, 0], oversight: [1, 0, 0, 0, 1, 1, 0, 0], admin: [1, 0, 0, 0, 0, 1, 1, 1] };
  O.screen({
    id: 'M18-01', route: '/M18-01', aliases: ['/admin'], area: 'admin', roles: R, title: 'Users and roles',
    render: function (ctx) {
      var s = ctx.state, tab = ctx.query.tab || 'users';
      var users = s.users.filter(function (u) { return u.role !== 'investor'; });
      var body = tab === 'users' ? ui.table([
        { key: 'n', label: 'Name', render: function (u) { return '<div class="row gap-2">' + ui.avatar(u.name, u.color) + '<span><b>' + esc(u.name) + '</b><br><span class="text-xs text-muted">' + esc(u.title) + '</span></span></div>'; } },
        { key: 'r', label: 'Role', render: function (u) { return '<span class="tag">' + esc(O.data.ROLE_LABELS[u.role]) + '</span>'; } },
        { key: 'a', label: 'Agency / desk', render: function (u) { return esc(u.agency === 'OIBN' ? 'OIBN — OSSC' : O.agency(u.agency).short); } },
        { key: 'm', label: 'MFA', render: function () { return ui.chip('On', 'ok', 'shield-check'); } },
        { key: 'd', label: 'Delegation', render: function (u) { return u.delegate ? ui.chip('To ' + u.delegate, 'info') : '<span class="text-muted">—</span>'; } },
        { key: 's', label: 'Status', render: function (u) { return u.inactive ? ui.chip('Deactivated', 'idle') : ui.chip('Active', 'ok'); } },
        { key: 'x', label: '', sort: false, render: function (u) { return '<button class="btn btn-ghost btn-sm" data-deleg="' + u.id + '">Delegate</button><button class="btn btn-ghost btn-sm" data-toggle-u="' + u.id + '">' + (u.inactive ? 'Activate' : 'Deactivate') + '</button>'; } }], users)
        : '<div class="table-wrap"><table class="table matrix"><thead><tr><th>Role</th>' + PERMS.map(function (p) { return '<th class="text-center">' + p + '</th>'; }).join('') + '</tr></thead><tbody>' +
          Object.keys(ROLEPERM).filter(function (r) { return r !== 'investor'; }).map(function (r) { return '<tr><td><b>' + esc(O.data.ROLE_LABELS[r]) + '</b></td>' + ROLEPERM[r].map(function (v) { return '<td class="text-center">' + (v ? '<span style="color:var(--ok)">' + icon('circle-check') + '</span>' : '<span class="text-muted">' + icon('minus') + '</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      return head('Users and roles', 'Create officials, assign roles by agency and desk, delegate during leave. Investors register themselves.', '<button class="btn btn-primary" data-new-user>' + icon('user-plus') + 'Create user</button>') +
        '<div class="card">' + ui.tabs([{ key: 'users', label: 'Officials', count: users.length }, { key: 'matrix', label: 'Role matrix' }], tab).replace(/data-tab="([a-z]+)"/g, 'data-href="#/M18-01?tab=$1"') + '<div class="card-body">' + body + '</div></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-toggle-u]', function (e, el) { var id = el.getAttribute('data-toggle-u'); O.store.update(function (s) { var u = s.users.find(function (x) { return x.id === id; }); u.inactive = !u.inactive; }, { action: 'User status changed', target: id }); });
      O.on(root, 'click', '[data-deleg]', function (e, el) { var id = el.getAttribute('data-deleg'); O.store.update(function (s) { var u = s.users.find(function (x) { return x.id === id; }); u.delegate = u.delegate ? null : 'Desk deputy (1–5 Dec)'; }, { action: 'Delegation set', target: id }); });
      O.on(root, 'click', '[data-new-user]', function () {
        var m = ui.modal({ title: 'Create an official', body: '<div class="grid grid-2"><div class="field"><label>Name</label><input class="input" value="Sita Pandey"></div><div class="field"><label>Email</label><input class="input" value="sita.pandey@demo.gov.np"></div><div class="field"><label>Agency</label><select class="select">' + O.data.agencies.map(function (a) { return '<option>' + esc(a.name) + '</option>'; }).join('') + '</select></div><div class="field"><label>Role</label><select class="select">' + Object.keys(O.data.ROLE_LABELS).filter(function (r) { return r !== 'investor'; }).map(function (r) { return '<option>' + O.data.ROLE_LABELS[r] + '</option>'; }).join('') + '</select></div></div><p class="text-xs text-muted">The official receives an activation link and must set up multi-factor login.</p>',
          foot: '<button class="btn btn-secondary" data-close>Cancel</button><button class="btn btn-primary" data-close>' + icon('send') + 'Create and send activation</button>' });
        O.$('.btn-primary', m.el).addEventListener('click', function () { ui.toast('User created', 'Activation link sent (demo).', 'ok'); });
      });
    }
  });

  /* ---------------- M18-02 Organisation ---------------- */
  O.screen({
    id: 'M18-02', route: '/M18-02', area: 'admin', roles: R, title: 'Organisation set-up',
    render: function () {
      return head('Organisation set-up', 'Agencies, offices, desks and the areas they cover.', '<button class="btn btn-primary" data-add>' + icon('plus') + 'Add office</button>')
        + '<div class="grid grid-2">' + O.data.agencies.map(function (a) {
          var t = O.data.TIERS[a.tier];
          return '<details class="card org-card"><summary><span class="t-icon">' + icon('landmark') + '</span><span class="grow"><b>' + esc(a.name) + '</b> <span class="tag">' + a.short + '</span><br><span class="text-xs text-muted">' + esc(t.model) + '</span></span>' + ui.chip(t.label, t.chip) + icon('chevron-down') + '</summary><div class="card-body text-sm">' +
            '<div class="tree"><div>' + icon('building') + ' Head office, Kathmandu</div><div class="tl1">' + icon('door-open') + ' OSSC desk (embedded focal officer)</div><div class="tl1">' + icon('users') + ' Section: approvals and licensing</div>' + (a.tier === 'paper' ? '<div class="tl1">' + icon('map-pinned') + ' 7 provincial / district offices</div>' : '') + '</div>' +
            '<dl class="kv mt-2"><dt>System</dt><dd>' + esc(a.system) + '</dd><dt>Covers</dt><dd>All of Nepal</dd><dt>Services</dt><dd>' + O.data.services.filter(function (x) { return x.agency === a.id; }).length + '</dd></dl></div></details>';
        }).join('') + '</div>';
    },
    mount: function (ctx, root) { O.on(root, 'click', '[data-add]', function () { ui.toast('Add office', 'A form to add offices and desks with their coverage areas (demo).', 'info'); }); }
  });

  /* ---------------- M18-03 Service catalogue manager ---------------- */
  O.screen({
    id: 'M18-03', route: '/M18-03', area: 'admin', roles: R, title: 'Service catalogue manager', keep: true,
    render: function (ctx) {
      var id = ctx.query.svc || 'DOI-RENEW', s = O.service(id), a = adm();
      return head('Service catalogue', 'Create and edit services. Changes go live only after a second person approves them (maker-checker); every version is kept.') + makerBanner('service') +
        '<div class="grid" style="grid-template-columns:320px minmax(0,1fr);align-items:start"><div class="card svc-list">' + O.data.services.map(function (x) { return '<a href="#/M18-03?svc=' + x.id + '" class="hd-item' + (x.id === id ? ' active' : '') + '"><span class="grow"><b>' + esc(x.name) + '</b><br><span class="text-xs text-muted">' + O.agency(x.agency).short + ' · ' + x.slaText + '</span></span>' + (a.svcEdits[x.id] ? '<span class="tag">v2</span>' : '') + '</a>'; }).join('') + '</div>' +
        '<div class="card"><div class="card-head"><h3>' + esc(s.name) + '</h3>' + ui.chip('Published', 'ok') + '</div><div class="card-body"><div class="grid grid-2">' +
          '<div class="field"><label>Name (English)</label><input class="input" data-e="name" value="' + esc(s.name) + '"></div><div class="field"><label>Name (Nepali)</label><input class="input" placeholder="नेपाली नाम" value=""></div>' +
          '<div class="field"><label>Agency</label><select class="select">' + O.data.agencies.map(function (x) { return '<option' + (x.id === s.agency ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>Time standard (working days)</label><input class="input" type="number" data-e="standard" value="' + s.standard + '"></div>' +
          '<div class="field"><label>Fee (NPR)</label><input class="input" type="number" data-e="fee" value="' + (s.fee == null ? '' : s.fee) + '"></div>' +
          '<div class="field"><label>How to apply</label><select class="select" data-e="mode"><option value="online"' + (s.mode === 'online' ? ' selected' : '') + '>Fully online</option><option value="assisted"' + (s.mode === 'assisted' ? ' selected' : '') + '>Online with OSSC desk support</option></select></div>' +
          '<div class="field"><label>Output</label><input class="input" value="' + esc(s.output) + '"></div><div class="field"><label>Legal basis</label><input class="input" value="' + esc(s.legal || '') + '"></div></div>' +
          '<div class="field"><label>Required documents</label><textarea class="textarea" rows="4">' + esc((s.docs || []).join('\n')) + '</textarea></div>' +
          '<button class="btn btn-primary" data-submit>' + icon('send') + 'Submit for approval</button></div></div></div>' +
        (a.versions.length ? '<div class="card mt-4"><div class="card-head"><h4>Version history</h4></div>' + ui.table([{ key: 't', label: 'Change', render: function (v) { return esc(v.title); } }, { key: 'm', label: 'Maker', render: function (v) { return esc(v.maker); } }, { key: 'c', label: 'Checker', render: function (v) { return esc(v.checker); } }, { key: 'a', label: 'Published', render: function (v) { return O.fmt.dateTime(v.at); } }], a.versions) + '</div>' : '');
    },
    mount: function (ctx, root) {
      var id = ctx.query.svc || 'DOI-RENEW';
      O.on(root, 'click', '[data-submit]', function () {
        var ch = {}; O.$$('[data-e]', root).forEach(function (el) { var k = el.getAttribute('data-e'), v = el.value; ch[k] = k === 'standard' || k === 'fee' ? (v === '' ? null : +v) : v; });
        if (ch.standard) ch.slaText = ch.standard + ' working days';
        if (ch.fee != null) ch.feeTodo = false;
        O.store.update(function (s) { A(s).pending.push({ kind: 'service', target: id, change: ch, title: 'Edit "' + O.service(id).name + '"', by: O.persona().name, at: O.store.now() }); }, { action: 'Service change submitted (maker)', target: id });
        ui.toast('Submitted for approval', 'A second administrator must approve before it goes live.', 'info'); O.router.refresh();
      });
    }
  });

  /* ---------------- M18-04 Workflow designer ---------------- */
  var DEFAULT_WF = [{ t: 'OSSC intake and completeness', role: 'OSSC case manager', d: 1 }, { t: 'Desk scrutiny', role: 'Agency desk officer', d: 4 }, { t: 'Parallel review: NRB + MoICS', role: 'Other agencies', d: 3, par: true }, { t: 'Site inspection (if required)', role: 'Inspector', d: 3, opt: true }, { t: 'Decision and e-signature', role: 'Approving authority', d: 2 }, { t: 'Issue certificate to Entity Locker', role: 'System', d: 0 }];
  O.screen({
    id: 'M18-04', route: '/M18-04', area: 'admin', roles: R, title: 'Workflow designer', keep: true,
    render: function () {
      var wf = adm().draftWf || adm().workflow || DEFAULT_WF, total = wf.reduce(function (n, x) { return n + x.d; }, 0);
      return head('Workflow designer', 'Industry registration (DoI) · drag steps to reorder, add parallel steps, set time standards and escalation. Preview, then publish.', '<button class="btn btn-secondary" data-preview>' + icon('play') + 'Preview</button><button class="btn btn-primary" data-publish>' + icon('send') + 'Submit for approval</button>') + makerBanner('workflow') +
        '<div class="grid" style="grid-template-columns:220px minmax(0,1fr);align-items:start"><div class="card card-pad"><h4>Add a step</h4>' + [['Scrutiny', 'search-check'], ['Parallel review', 'split'], ['Inspection', 'clipboard-check'], ['Decision', 'gavel'], ['Notify investor', 'bell']].map(function (x) { return '<button class="palette-item" data-add-step="' + x[0] + '">' + icon(x[1]) + x[0] + '</button>'; }).join('') +
        '<hr><div class="text-sm"><b>Total time standard</b><div style="font-size:1.6rem;font-weight:700;color:var(--shade-1)">' + total + ' days</div><span class="text-xs text-muted">Escalate to supervisor at 75%, to OSSC head when breached</span></div></div>' +
        '<div class="card card-pad wf-canvas" data-canvas>' + wf.map(function (x, i) {
          return '<div class="wf-step' + (x.par ? ' par' : '') + (x.opt ? ' opt' : '') + '" draggable="true" data-i="' + i + '"><span class="wf-grip">' + icon('grip-vertical') + '</span><span class="wf-num">' + (i + 1) + '</span><span class="grow"><b>' + esc(x.t) + '</b><br><span class="text-xs text-muted">' + esc(x.role) + (x.par ? ' · runs in parallel' : '') + (x.opt ? ' · conditional' : '') + '</span></span>' +
            '<label class="text-xs">Days <input class="input wf-days" type="number" min="0" value="' + x.d + '" data-days="' + i + '"></label><button class="btn-icon" data-del="' + i + '" title="Remove">' + icon('trash-2') + '</button></div>' + (i < wf.length - 1 ? '<div class="wf-arrow">' + icon('arrow-down') + '</div>' : '');
        }).join('') + '</div></div>';
    },
    mount: function (ctx, root) {
      function wf() { return O.clone(adm().draftWf || adm().workflow || DEFAULT_WF); }
      function save(list) { O.store.update(function (s) { A(s).draftWf = list; }); O.router.refresh(); }
      var from = null;
      O.$$('.wf-step', root).forEach(function (el) {
        el.addEventListener('dragstart', function () { from = +el.getAttribute('data-i'); el.classList.add('dragging'); });
        el.addEventListener('dragend', function () { el.classList.remove('dragging'); });
        el.addEventListener('dragover', function (e) { e.preventDefault(); el.classList.add('over'); });
        el.addEventListener('dragleave', function () { el.classList.remove('over'); });
        el.addEventListener('drop', function (e) { e.preventDefault(); var to = +el.getAttribute('data-i'); if (from == null || from === to) return; var l = wf(); var it = l.splice(from, 1)[0]; l.splice(to, 0, it); save(l); });
      });
      O.$$('[data-days]', root).forEach(function (el) { el.addEventListener('change', function () { var l = wf(); l[+el.getAttribute('data-days')].d = +el.value; save(l); }); });
      O.on(root, 'click', '[data-del]', function (e, el) { var l = wf(); l.splice(+el.getAttribute('data-del'), 1); save(l); });
      O.on(root, 'click', '[data-add-step]', function (e, el) { var t = el.getAttribute('data-add-step'), l = wf(); l.splice(l.length - 1, 0, { t: t, role: t === 'Inspection' ? 'Inspector' : t === 'Decision' ? 'Approving authority' : 'Agency desk officer', d: 2, par: t === 'Parallel review' }); save(l); });
      O.on(root, 'click', '[data-preview]', function () { var l = wf(); ui.modal({ title: 'Preview: how a case moves', body: ui.hstepper(l.map(function (x, i) { return { label: x.t.split(' ')[0], state: i === 0 ? 'done' : i === 1 ? 'current' : '' }; })) + '<p class="text-sm mt-4">' + l.map(function (x, i) { return (i + 1) + '. ' + esc(x.t) + ' (' + x.d + ' d)'; }).join('<br>') + '</p>', foot: '<button class="btn btn-secondary" data-close>Close</button>' }); });
      O.on(root, 'click', '[data-publish]', function () { O.store.update(function (s) { A(s).pending.push({ kind: 'workflow', change: wf(), title: 'Workflow: industry registration', by: O.persona().name, at: O.store.now() }); }, { action: 'Workflow submitted (maker)' }); ui.toast('Submitted for approval', '', 'info'); O.router.refresh(); });
    }
  });

  /* ---------------- M18-05 Rule management ---------------- */
  var RULE_TEXT = { 'OCR-REG': 'always', 'IRD-PAN': 'always', 'DOI-FDI': 'investor type is foreign or joint venture', 'NRB-FDI': 'investor type is foreign or joint venture', 'DOI-IND': 'sector is not ICT', 'LAND-LEASE': 'land is leased (private or government)', 'MOFE-IEE': 'tourism with ≥ 50 rooms, OR investment ≥ NPR 6 bn, OR near a river', 'MOFE-FOREST': 'site involves forest land', 'DOED-SURVEY': 'energy sector and hydropower', 'DOED-GEN': 'energy sector', 'DOC-EXEMPT': 'imports machinery', 'NEA-PERM': 'sector is not ICT', 'DOLOS-WP': 'foreign staff > 0', 'IMM-BIZ': 'investor type is foreign or joint venture', 'NRB-LOAN': 'needs a foreign loan', 'DOT-HOTEL': 'tourism and activity is a hotel or resort', 'NTA-LIC': 'ICT and telecom services' };
  O.screen({
    id: 'M18-05', route: '/M18-05', area: 'admin', roles: R, title: 'Rule management', keep: true,
    render: function (ctx) {
      var off = adm().ruleOff, q = ctx.query;
      var test = { investorType: q.it || 'jv', sector: q.sec || 'tourism', activity: q.sec === 'energy' ? 'Hydropower (run-of-river)' : 'Hotel or resort', capacity: +(q.cap || 60), investment: +(q.inv || 7.2) * 1e9, land: q.land || 'lease_private', env: ['none'], foreignStaff: +(q.fs || 4), trade: q.imp === 'no' ? ['none'] : ['import'], fx: ['none'], province: 'Gandaki' };
      var r = E().kya(test);
      return head('Rule management', 'Know Your Approvals rules — "if this answer, then this approval". Changes apply to the live KYA immediately in this demo (in production: after maker-checker approval).') +
        '<div class="grid" style="grid-template-columns:minmax(0,1.5fr) minmax(320px,1fr);align-items:start"><div class="card"><div class="card-head"><h4>' + icon('scale') + ' KYA rules (' + O.data.KYA_RULES.length + ')</h4><span class="text-xs text-muted">The AI never adds an approval these rules do not produce</span></div>' +
          '<table class="table"><thead><tr><th>On</th><th>Then require</th><th>If</th><th>Type</th></tr></thead><tbody>' + O.data.KYA_RULES.map(function (rl) {
            var on = off.indexOf(rl.svc) === -1;
            return '<tr class="' + (on ? '' : 'rule-off') + '"><td><label class="switch"><input type="checkbox" data-rule="' + rl.svc + '"' + (on ? ' checked' : '') + '><span></span></label></td><td><b>' + esc(O.service(rl.svc).name) + '</b><br><span class="text-xs text-muted">' + O.agency(O.service(rl.svc).agency).short + '</span></td><td class="text-sm"><code>' + esc(RULE_TEXT[rl.svc] || '—') + '</code></td><td>' + (rl.mandatory ? '<span class="tag">Mandatory</span>' : '<span class="tag tag-sim">Conditional</span>') + '</td></tr>';
          }).join('') + '</tbody></table>' +
          '<div class="card-foot text-sm"><b>Other rule sets:</b> form show/hide rules (14) · document rules (38) · fee formulas (9) · limits and thresholds (NPR 6 bn OIBN threshold; NPR 250 m DoI automatic route) ' + ui.todoTag('kya-rules') + '</div></div>' +
        '<div class="card card-pad rule-test"><h4>' + icon('flask-conical') + ' Test a rule with sample inputs</h4>' +
          '<div class="grid grid-2"><div class="field"><label>Investor type</label><select class="select" data-t="it">' + [['jv', 'Joint venture'], ['foreign', 'Foreign'], ['domestic', 'Nepali']].map(function (o) { return '<option value="' + o[0] + '"' + (test.investorType === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>Sector</label><select class="select" data-t="sec">' + [['tourism', 'Tourism'], ['energy', 'Energy'], ['manufacturing', 'Manufacturing'], ['ict', 'ICT']].map(function (o) { return '<option value="' + o[0] + '"' + (test.sector === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>Rooms / capacity</label><input class="input" type="number" data-t="cap" value="' + test.capacity + '"></div><div class="field"><label>Investment (NPR bn)</label><input class="input" type="number" step="0.1" data-t="inv" value="' + test.investment / 1e9 + '"></div>' +
          '<div class="field"><label>Land</label><select class="select" data-t="land">' + [['lease_private', 'Lease private'], ['lease_govt', 'Lease government'], ['own', 'Own']].map(function (o) { return '<option value="' + o[0] + '"' + (test.land === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div><div class="field"><label>Foreign staff</label><input class="input" type="number" data-t="fs" value="' + test.foreignStaff + '"></div></div>' +
          '<div class="test-out"><b>' + r.count + ' approvals</b> · ' + r.totalDays + ' working days · routed to ' + (r.route === 'OIBN' ? 'OIBN OSSC' : 'DoI OSS') + '<ol class="text-sm mt-2 mb-0">' + r.items.map(function (i) { return '<li>' + esc(i.service.name) + ' <span class="text-muted">(' + i.agency.short + ')</span></li>'; }).join('') + '</ol></div></div></div>';
    },
    mount: function (ctx, root) {
      O.$$('[data-rule]', root).forEach(function (el) { el.addEventListener('change', function () { var id = el.getAttribute('data-rule'); O.store.update(function (s) { var a = A(s); a.ruleOff = el.checked ? a.ruleOff.filter(function (x) { return x !== id; }) : a.ruleOff.concat([id]); }, { action: 'KYA rule ' + (el.checked ? 'enabled' : 'disabled'), target: id }); O.router.refresh(); }); });
      O.$$('[data-t]', root).forEach(function (el) { el.addEventListener('change', function () { var q = {}; O.$$('[data-t]', root).forEach(function (x) { q[x.getAttribute('data-t')] = x.value; }); O.go('/M18-05?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&')); }); });
    }
  });

  /* ---------------- M18-06 Form builder ---------------- */
  var SECTIONS = { Applicant: [['Full name', 'Text', 'e-KYC'], ['ID type', 'Choice', 'e-KYC'], ['ID number', 'Text', 'e-KYC'], ['Email', 'Email', 'Account'], ['Mobile', 'Phone', 'Account']], Business: [['Name (English)', 'Text', 'Profile'], ['Name (Nepali)', 'Text (Devanagari)', 'Profile'], ['Legal form', 'Choice', 'Profile'], ['Company number', 'Text', 'CAMIS'], ['PAN', 'Number', 'IRD']], Project: [['Sector', 'Choice', 'KYA'], ['Activity', 'Choice', 'KYA'], ['Capacity', 'Number + unit', 'KYA'], ['Total investment', 'Money (NPR)', 'KYA'], ['Start date', 'Date', '—']], 'Location and land': [['Province', 'Choice', 'KYA'], ['District', 'Choice', 'KYA'], ['Ward', 'Number', 'Profile'], ['Parcel numbers', 'Text', '—'], ['Area', 'Number (ropani)', '—']], 'FDI annex': [['Foreign investor', 'Text', 'Profile'], ['Amount', 'Money (USD)', 'KYA'], ['Mode of investment', 'Choice', '—']] };
  O.screen({
    id: 'M18-06', route: '/M18-06', area: 'admin', roles: R, title: 'Form builder', keep: true,
    render: function (ctx) {
      var sec = ctx.query.sec || 'Project', req = adm().formReq;
      return head('Form builder', 'Common Application Form sections and service annexes: labels, checks, show/hide and links to profile fields — without changing the overall flow.') +
        '<div class="grid" style="grid-template-columns:240px minmax(0,1fr) 300px;align-items:start"><div class="card">' + Object.keys(SECTIONS).map(function (k) { return '<a class="hd-item' + (k === sec ? ' active' : '') + '" href="#/M18-06?sec=' + encodeURIComponent(k) + '">' + icon(k === 'FDI annex' ? 'file-plus-2' : 'layout-list') + '<span class="grow"><b>' + esc(k) + '</b><br><span class="text-xs text-muted">' + SECTIONS[k].length + ' fields</span></span></a>'; }).join('') + '</div>' +
        '<div class="card"><div class="card-head"><h4>' + esc(sec) + '</h4>' + (sec === 'FDI annex' ? '<span class="tag tag-sim">Shown only when FDI approval is chosen</span>' : '') + '</div><table class="table"><thead><tr><th>Label</th><th>Type</th><th>Prefilled from</th><th>Required</th></tr></thead><tbody>' +
          SECTIONS[sec].map(function (f, i) { var k = sec + ':' + i, on = req[k] == null ? i < 4 : req[k]; return '<tr><td><input class="input" value="' + esc(f[0]) + '"></td><td>' + esc(f[1]) + '</td><td>' + (f[2] !== '—' ? ui.sourceTag(f[2]) : '<span class="text-muted">—</span>') + '</td><td><label class="switch"><input type="checkbox" data-req="' + k + '"' + (on ? ' checked' : '') + '><span></span></label></td></tr>'; }).join('') + '</tbody></table>' +
          '<div class="card-foot"><button class="btn btn-secondary btn-sm" data-addf>' + icon('plus', 'ic-sm') + 'Add field</button></div></div>' +
        '<div class="card card-pad"><h4>' + icon('eye') + ' Preview</h4>' + SECTIONS[sec].slice(0, 4).map(function (f, i) { var k = sec + ':' + i, on = req[k] == null ? i < 4 : req[k]; return '<div class="field"><label>' + esc(f[0]) + (on ? ' <span class="req">*</span>' : '') + (f[2] !== '—' ? ' ' + ui.sourceTag(f[2]) : '') + '</label><input class="input" disabled></div>'; }).join('') + '</div></div>';
    },
    mount: function (ctx, root) {
      O.$$('[data-req]', root).forEach(function (el) { el.addEventListener('change', function () { O.store.update(function (s) { A(s).formReq[el.getAttribute('data-req')] = el.checked; }, { action: 'Form field rule changed' }); O.router.refresh(); }); });
      O.on(root, 'click', '[data-addf]', function () { ui.toast('Add field', 'Choose type, label, checks and profile link (demo).', 'info'); });
    }
  });

  /* ---------------- M18-07 Templates ---------------- */
  var TPL = [
    ['cert', 'Certificate — industry registration', 'certificate', null],
    ['sms-query', 'SMS — query raised', 'sms', ['OSSC: {agency} needs more information on {app}. Reply by {due} at ossc.ibn.gov.np. The clock is paused until you reply.', 'OSSC: {agency}ले {app} मा थप जानकारी मागेको छ। {due} सम्म जवाफ दिनुहोस्। जवाफ नआउन्जेल समय रोकिन्छ।']],
    ['email-approved', 'Email — application approved', 'email', ['Dear {name},\n\nYour application {app} for {service} has been approved. The certificate {number} is now in your Entity Locker.\n\nOne Stop Service Centre, OIBN', 'आदरणीय {name},\n\nतपाईंको निवेदन {app} ({service}) स्वीकृत भएको छ। प्रमाणपत्र {number} तपाईंको इन्टिटी लकरमा राखिएको छ।\n\nएकल बिन्दु सेवा केन्द्र, लगानी बोर्डको कार्यालय']],
    ['wa-expiry', 'WhatsApp — licence expiring', 'whatsapp', ['Reminder: your {doc} expires on {date}. Renew in one click: ossc.ibn.gov.np/renew', 'सम्झना: तपाईंको {doc} {date} मा समाप्त हुन्छ। एक क्लिकमा नवीकरण: ossc.ibn.gov.np/renew']],
    ['letter-query', 'Letter — consolidated query', 'letter', ['Ref: {app}\n\nWhile examining your application we found the following. Please address all points together in one reply:\n{points}\n\nDesk Officer, {agency}', 'चलानी: {app}\n\nतपाईंको निवेदन जाँच गर्दा निम्न कुरा देखिए। सबै बुँदाको एकै पटक जवाफ दिनुहोस्:\n{points}\n\nडेस्क अधिकृत, {agency}']]];
  O.screen({
    id: 'M18-07', route: '/M18-07', area: 'admin', roles: R, title: 'Templates', keep: true,
    render: function (ctx) {
      var id = ctx.query.t || 'sms-query', lang = ctx.query.l || 'en', t = TPL.find(function (x) { return x[0] === id; });
      var vars = { agency: 'Department of Industry', app: 'OSSC-2026-004812', due: '9 Dec 2026', name: 'Sabina Shrestha', service: 'Industry registration', number: 'IND-2083-2028', doc: 'industry registration certificate', date: '27 Jan 2027', points: '1. Upload a valid lease deed.\n2. Confirm the capital figure.' };
      var txt = t[3] ? t[3][lang === 'ne' ? 1 : 0] : '';
      var prev = t[2] === 'certificate' ? O.ui.certificate({ title: 'Industry Registration Certificate', issuer: 'Department of Industry', number: '{number}', issued: O.store.today(), expiry: null }, { name: '{business name}', nameNe: '{व्यवसायको नाम}' })
        : '<div class="tpl-prev ' + t[2] + '">' + esc(txt.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] || m; })) + '</div>';
      return head('Templates', 'Certificates with QR, letters, SMS, email and WhatsApp messages — in English and Nepali.') +
        '<div class="grid" style="grid-template-columns:280px minmax(0,1fr) minmax(0,1fr);align-items:start"><div class="card">' + TPL.map(function (x) { return '<a class="hd-item' + (x[0] === id ? ' active' : '') + '" href="#/M18-07?t=' + x[0] + '&l=' + lang + '"><span class="hd-ch">' + icon({ certificate: 'file-badge', sms: 'message-square', email: 'mail', whatsapp: 'message-circle', letter: 'file-text' }[x[2]]) + '</span><span class="grow"><b>' + esc(x[1]) + '</b></span></a>'; }).join('') + '</div>' +
        '<div class="card card-pad"><div class="row row-between mb-2"><h4 class="mb-0">Edit</h4><span class="lang-switch"><a class="' + (lang === 'en' ? 'active' : '') + '" href="#/M18-07?t=' + id + '&l=en">EN</a><a class="' + (lang === 'ne' ? 'active' : '') + '" href="#/M18-07?t=' + id + '&l=ne">ने</a></span></div>' +
          (t[3] ? '<textarea class="textarea" rows="9">' + esc(txt) + '</textarea>' : '<p class="text-sm text-2">The certificate layout uses fields from the case: business name (both scripts), number, dates, issuer, QR verification link and digital signature.</p>') +
          '<p class="text-xs text-muted mt-2">Variables: {app} {agency} {due} {name} {service} {number} {doc} {date}</p><button class="btn btn-primary btn-sm" data-save>Save (needs approval)</button></div>' +
        '<div class="card card-pad"><h4>Preview</h4>' + prev + '</div></div>';
    },
    mount: function (ctx, root) { O.on(root, 'click', '[data-save]', function () { ui.toast('Submitted for approval', 'Template change awaits a checker.', 'info'); }); }
  });

  /* ---------------- M18-08 Content management ---------------- */
  O.screen({
    id: 'M18-08', route: '/M18-08', area: 'admin', roles: R, title: 'Content management',
    render: function (ctx) {
      var tab = ctx.query.tab || 'pages';
      var rows = { pages: [['Home — hero text', 'Published', 'EN + NE', '24 Nov 2026'], ['About the OSSC', 'Published', 'EN only', '18 Nov 2026'], ['Tourism sector page', 'Draft', 'EN only', '28 Nov 2026'], ['Citizen charter', 'Pending approval', 'EN + NE', '29 Nov 2026']],
        faqs: [['Who can use the OIBN OSSC?', 'Published', 'EN + NE', '10 Nov 2026'], ['Do I have to visit an office?', 'Published', 'EN only', '10 Nov 2026'], ['What if an agency is late?', 'Pending approval', 'EN + NE', '27 Nov 2026']],
        notices: [['OSSC pilot opens for company registration', 'Published', 'EN + NE', '24 Nov 2026'], ['Revised time standards for work permits', 'Scheduled 2 Dec', 'EN + NE', '30 Nov 2026']],
        chatbot: [['Hotel approvals', 'Approved', 'EN + NE', '20 Nov 2026'], ['Company registration fee', 'Approved', 'EN + NE', '20 Nov 2026'], ['Work permit time', 'Approved', 'EN + NE', '21 Nov 2026'], ['Repatriation of dividends', 'Awaiting approval', 'EN only', '29 Nov 2026']] }[tab];
      var kind = function (st) { return /Published|Approved/.test(st) ? 'ok' : /Pending|Awaiting|Scheduled/.test(st) ? 'warn' : 'idle'; };
      return head('Content management', 'Pages, FAQs, notices and the assistant\'s knowledge base. Chatbot answers must be approved before the assistant can use them.', '<button class="btn btn-primary" data-new>' + icon('plus') + 'New item</button>') +
        '<div class="card">' + ui.tabs([{ key: 'pages', label: 'Pages' }, { key: 'faqs', label: 'FAQs' }, { key: 'notices', label: 'Notices' }, { key: 'chatbot', label: 'Chatbot knowledge' }], tab).replace(/data-tab="([a-z]+)"/g, 'data-href="#/M18-08?tab=$1"') +
        ui.table([{ key: 0, label: 'Title', render: function (r) { return '<b>' + esc(r[0]) + '</b>'; } }, { key: 1, label: 'Status', render: function (r) { return ui.chip(r[1], kind(r[1])); } }, { key: 2, label: 'Languages', render: function (r) { return r[2] === 'EN only' ? ui.chip('Nepali missing', 'warn', 'languages') : ui.chip('EN + NE', 'ok', 'languages'); } }, { key: 3, label: 'Last updated', render: function (r) { return r[3]; } }, { key: 4, label: '', sort: false, render: function () { return '<button class="btn btn-ghost btn-sm" data-edit>Edit</button>'; } }], rows) + '</div>';
    },
    mount: function (ctx, root) { O.on(root, 'click', '[data-new], [data-edit]', function () { ui.toast('Editor', 'Rich-text editor with English and Nepali side by side; publishing needs approval (demo).', 'info'); }); }
  });

  /* ---------------- M18-09 Master data ---------------- */
  O.screen({
    id: 'M18-09', route: '/M18-09', area: 'admin', roles: R, title: 'Master data', keep: true,
    render: function (ctx) {
      var tab = ctx.query.tab || 'holidays', s = ctx.state, body;
      if (tab === 'holidays') body = '<p class="text-sm text-2">The time clock counts working days only. Holidays added here are excluded from every clock immediately.</p>' + ui.table([{ key: 'd', label: 'Date', render: function (h) { return O.fmt.date(h) + ' <span class="text-xs text-muted">(' + esc(O.fmt.bs(h)) + ')</span>'; } }, { key: 'x', label: '', sort: false, render: function (h) { return '<button class="btn btn-ghost btn-sm" data-delh="' + h + '">Remove</button>'; } }], s.meta.holidays.slice().sort()) +
        '<div class="row gap-2 mt-4"><input class="input" type="date" data-newh style="max-width:200px" value="2026-12-03"><button class="btn btn-primary" data-addh>' + icon('plus') + 'Add holiday</button></div>';
      if (tab === 'sectors') body = ui.table([{ key: 'id', label: 'Code' }, { key: 'label', label: 'Sector' }, { key: 'a', label: 'Activities', render: function (x) { return esc(x.activities.join(', ')); } }], O.data.SECTORS);
      if (tab === 'locations') body = ui.table([{ key: 0, label: 'Province', render: function (r) { return '<b>' + r[0] + '</b>'; } }, { key: 1, label: 'Districts (sample)', render: function (r) { return esc(r[1].join(', ')); } }], Object.keys(O.data.PROVINCES).map(function (p) { return [p, O.data.PROVINCES[p]]; }));
      if (tab === 'units') body = ui.table([{ key: 0, label: 'Unit' }, { key: 1, label: 'Used for' }], [['MW', 'Power capacity'], ['rooms', 'Hotels'], ['beds', 'Hotels, hospitals'], ['tonnes per day', 'Factories'], ['ropani', 'Land area (hill)'], ['bigha', 'Land area (Terai)']].map(function (r) { return { 0: r[0], 1: r[1] }; }));
      if (tab === 'fees') body = ui.table([{ key: 'n', label: 'Fee head', render: function (x) { return esc(x.name); } }, { key: 'a', label: 'Credited to', render: function (x) { return esc(O.agency(x.agency).short); } }, { key: 'f', label: 'Amount', render: function (x) { return x.fee == null ? ui.chip('To be set', 'warn') : (x.feeCurrency || 'NPR') + ' ' + O.fmt.num(x.fee); } }], O.data.services.slice(0, 14));
      return head('Master data', 'Code lists used everywhere: sectors, locations, units, fee heads and the holiday calendar.') +
        '<div class="card">' + ui.tabs([{ key: 'holidays', label: 'Holidays' }, { key: 'sectors', label: 'Sectors' }, { key: 'locations', label: 'Locations' }, { key: 'units', label: 'Units' }, { key: 'fees', label: 'Fee heads' }], tab).replace(/data-tab="([a-z]+)"/g, 'data-href="#/M18-09?tab=$1"') + '<div class="card-body">' + body + '</div></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-addh]', function () { var d = O.$('[data-newh]', root).value; if (!d) return; O.store.update(function (s) { if (s.meta.holidays.indexOf(d) === -1) s.meta.holidays.push(d); }, { action: 'Holiday added', detail: d }); ui.toast('Holiday added', 'All time clocks now skip ' + O.fmt.date(d) + '.', 'ok'); O.router.refresh(); });
      O.on(root, 'click', '[data-delh]', function (e, el) { var d = el.getAttribute('data-delh'); O.store.update(function (s) { s.meta.holidays = s.meta.holidays.filter(function (x) { return x !== d; }); }, { action: 'Holiday removed', detail: d }); O.router.refresh(); });
    }
  });

  /* ---------------- M18-10 Integration monitor ---------------- */
  O.screen({
    id: 'M18-10', route: '/M18-10', area: 'admin', roles: R, title: 'Integration monitor',
    render: function (ctx) {
      var st = function (a, i) { if (a.id === 'DOC') return ['Degraded', 'warn', 'High latency on NNSW (2.8 s), 3 retries in the last hour']; if (a.tier === 'paper') return ['Workspace', 'idle', 'Processed inside the OSSC agency workspace (no system link)']; if (a.id === 'IRD' && ctx.query.down) return ['Down', 'bad', 'Taxpayer portal not responding since 09:42']; return ['Connected', 'ok', a.tier === 'digital' ? 'API · real-time' : 'Hybrid · file exchange every 15 min']; };
      var ags = O.data.agencies.filter(function (a) { return !a.extra; });
      var down = ags.filter(function (a, i) { return st(a, i)[1] === 'bad'; });
      return head('Integration monitor', 'Status of each connected system, message volumes, errors and retries.', '<a class="btn btn-secondary" href="#/M18-10' + (ctx.query.down ? '' : '?down=1') + '">' + icon('zap-off') + (ctx.query.down ? 'Restore IRD (demo)' : 'Simulate IRD outage') + '</a>') +
        (down.length ? ui.alert('bad', 'Connected system down: ' + down.map(function (a) { return a.name; }).join(', '), 'Applications are queued and will be sent automatically when the link recovers. Agency IT and the OSSC head have been alerted.') : '') +
        '<div class="grid grid-3 mt-4">' + ags.map(function (a, i) {
          var x = st(a, i), msgs = a.tier === 'paper' ? 0 : 40 + (i * 37) % 180;
          return '<div class="card card-pad int-card ' + x[1] + '"><div class="row row-between"><b>' + esc(a.short) + '</b>' + ui.chip(x[0], x[1], { ok: 'plug-zap', warn: 'triangle-alert', bad: 'circle-x', idle: 'monitor' }[x[1]]) + '</div><div class="text-xs text-muted">' + esc(a.name) + ' · ' + esc(a.system) + '</div><p class="text-sm mt-2 mb-2">' + esc(x[2]) + '</p>' +
            '<div class="row row-between text-xs"><span>' + msgs + ' messages today</span><span>' + (x[1] === 'warn' ? '3 errors' : x[1] === 'bad' ? '12 errors' : '0 errors') + '</span></div>' + (a.tier !== 'paper' ? '<div class="k-spark" data-spark="' + esc(JSON.stringify([3, 5, 4, 7, 6, 9, 8, x[1] === 'bad' ? 0 : 10, x[1] === 'bad' ? 0 : 9].map(function (v) { return v + (i % 3); }))) + '" data-color="' + (x[1] === 'bad' ? '#c62828' : '#2f6cc4') + '"></div>' : '') +
            (x[1] === 'warn' || x[1] === 'bad' ? '<button class="btn btn-secondary btn-sm mt-2" data-retry="' + a.short + '">' + icon('refresh-cw', 'ic-sm') + 'Retry queued messages</button>' : '') + '</div>';
        }).join('') + '</div>' +
        '<div class="card mt-4"><div class="card-head"><div><h4>' + icon('plug-zap') + ' API connections</h4><span class="text-xs text-muted">Digital and semi-digital agencies connect through the OSSC integration layer · ' + ui.simTag() + '</span></div></div>' +
        ui.table([{ key: 's', label: 'Agency system', render: function (a) { return '<b>' + esc(a.system || a.short) + '</b><div class="text-xs text-muted">' + esc(a.name) + '</div>'; } },
          { key: 'e', label: 'Endpoint', render: function (a) { return '<code>api-gw.ossc.demo/' + esc(a.short.toLowerCase()) + '/v1</code>'; } },
          { key: 'u', label: 'Security', render: function () { return '<span class="text-xs">mTLS + OAuth 2.0 client credentials</span>'; } },
          { key: 'h', label: 'Last handshake', render: function (a, i) { return '<span class="text-xs">' + O.fmt.date(ctx.state.meta.today) + ' ' + String(8 + i % 3).padStart(2, '0') + ':' + String((i * 13) % 60).padStart(2, '0') + '</span>'; } },
          { key: 't', label: '', sort: false, render: function (a) { return '<button class="btn btn-secondary btn-sm" data-ping="' + a.id + '">' + icon('activity', 'ic-sm') + 'Test connection</button>'; } }],
          ags.filter(function (a) { return a.tier !== 'paper'; })) + '<pre class="api-log" data-apilog>// Request / response log — press "Test connection"</pre></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-ping]', function (e, el) {
        var a = O.agency(el.getAttribute('data-ping')), sys = a.system || a.short, ms = 120 + Math.floor(Math.random() * 380);
        O.simulate({ system: 'agency', title: 'Testing ' + sys, subtitle: 'api-gw.ossc.demo/' + a.short.toLowerCase() + '/v1', steps: ['Opening TLS connection to ' + sys + '…', 'Authenticating (OAuth 2.0 client credentials)…', 'GET /health → 200 OK (' + ms + ' ms)'], result: 'Connected' }).then(function () {
          var log = O.$('[data-apilog]', root), now = new Date().toISOString().slice(11, 19);
          log.textContent = '[' + now + '] → GET https://api-gw.ossc.demo/' + a.short.toLowerCase() + '/v1/health\n    Authorization: Bearer ••••••\n[' + now + '] ← 200 OK  ' + ms + ' ms\n    { "system": "' + sys + '", "status": "up", "version": "1.4.2", "queue": 0 }\n\n' + log.textContent.replace(/^\/\/.*\n?/, '');
        });
      });
      ui.mountSparks(root); O.on(root, 'click', '[data-retry]', function (e, el) { O.simulate({ system: 'agency', title: 'Retrying', subtitle: el.getAttribute('data-retry'), steps: ['Re-sending queued messages…', 'Waiting for acknowledgements…'], result: 'Queue cleared' }); }); }
  });

  /* ---------------- M18-11 Audit logs ---------------- */
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
  O.screen({
    id: 'M18-11', route: '/M18-11', area: 'admin', roles: R, title: 'Audit logs',
    render: function (ctx) {
      var s = ctx.state, q = (ctx.query.q || '').toLowerCase();
      var base = [{ at: s.meta.today + 'T08:02', by: 'u-desk', action: 'Login (MFA)', target: '', detail: 'Kathmandu, Chrome' }, { at: s.meta.today + 'T08:05', by: 'u-case', action: 'Login (MFA)', target: '', detail: 'iPad' }, { at: s.meta.today + 'T07:58', by: 'u-admin', action: 'Login (MFA)', target: '', detail: 'Kathmandu, Edge' }];
      var rows = s.audit.concat(base).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      var prev = 'genesis'; rows.slice().reverse().forEach(function (r) { r.hash = hash(prev + r.at + r.by + r.action + (r.target || '')); r.prev = prev; prev = r.hash; });
      var list = rows.filter(function (r) { return !q || (r.action + ' ' + (r.target || '') + ' ' + (r.detail || '') + ' ' + ((s.users.find(function (u) { return u.id === r.by; }) || {}).name || '')).toLowerCase().indexOf(q) > -1; });
      return head('Audit logs', 'Every action in the platform, searchable and exportable. Each entry is chained to the previous one, so any change to history is detectable.', '<button class="btn btn-secondary" data-csv>' + icon('download') + 'Export CSV</button>') +
        '<div class="card card-pad row row-wrap gap-2 mb-4"><input class="input" style="max-width:360px" placeholder="Search user, action or case…" data-q value="' + esc(ctx.query.q || '') + '"><span class="grow"></span>' + ui.chip('Chain verified · ' + rows.length + ' entries', 'ok', 'shield-check') + '</div>' +
        '<div class="card">' + ui.table([{ key: 'at', label: 'Time', render: function (r) { return O.fmt.dateTime(r.at); } }, { key: 'by', label: 'User', render: function (r) { var u = s.users.find(function (x) { return x.id === r.by; }); return esc(u ? u.name : r.by || 'system'); } },
          { key: 'a', label: 'Action', render: function (r) { return '<b>' + esc(r.action) + '</b>'; } }, { key: 't', label: 'Target', render: function (r) { return esc(r.target || r.detail || ''); } }, { key: 'h', label: 'Hash', sort: false, render: function (r) { return '<code class="text-xs">' + r.hash + '</code>'; } }], list, { empty: 'No entries match.' }) + '</div>';
    },
    mount: function (ctx, root) {
      var i = O.$('[data-q]', root); i.addEventListener('change', function () { O.go('/M18-11?q=' + encodeURIComponent(i.value)); });
      O.on(root, 'click', '[data-csv]', function () { var s = O.store.get(); var csv = 'time,user,action,target\n' + s.audit.map(function (r) { return [r.at, r.by, '"' + r.action + '"', r.target || ''].join(','); }).join('\n'); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'ossc-audit-log.csv'; document.body.appendChild(a); a.click(); a.remove(); ui.toast('Audit log exported', '', 'ok'); });
    }
  });
})(window.OSSC);
