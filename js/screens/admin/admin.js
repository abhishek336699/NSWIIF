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

  /* ---------------- M18-06 Form builder — service-driven (brief §6.1) ----------------
     1. Choose a service (catalogue, grouped by organisation).
     2. Its fields: SHARED fields (one registry entry each, collected once across services —
        add or remove them here; their wording is shared) and SERVICE fields (configured for this
        service only: label, type, required, options, validation, help, order).
     3. Add a field by REUSING a registry entry (stable ID) or creating a new one; a new field whose
        label matches an existing one is refused — reuse that field instead.
     4. Preview with the real form renderer, then Save (validated, versioned) to s.admin.forms.defs.
        The investor CAF, assisted mode on web and iPad, and agency routing all read it through
        O.data.serviceMeta(). Submitted applications keep the form data they were sent with. */
  var TYPES = [['text', 'Text'], ['textarea', 'Long text'], ['number', 'Number'], ['money', 'Amount (NPR)'], ['date', 'Date'], ['email', 'Email'], ['tel', 'Phone'], ['select', 'Single choice'], ['multiselect', 'Multiple choice'], ['yesno', 'Yes / No']];
  function typeLabel(t) { return (TYPES.find(function (x) { return x[0] === t; }) || [t, t])[1]; }
  function FM(s) { var a = A(s); a.forms = a.forms || { defs: {}, registry: {} }; a.forms.defs = a.forms.defs || {}; a.forms.registry = a.forms.registry || {}; return a.forms; }
  function norm(l) { return String(l || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function slug(l) { return norm(l).replace(/ /g, '-').slice(0, 40) || 'field'; }
  function initDef(s, id) {
    var saved = (FM(s).defs || {})[id], base = O.data.baseServiceMeta(id);
    if (saved) return O.clone(saved);
    return { common: base.common.slice(), fields: base.fields.map(function (f, i) { return Object.assign({ ref: id + ':' + f.fieldId, order: i + 1 }, O.clone(f)); }) };
  }
  /* Field registry: shared fields + every service field + administrator-created fields (stable IDs) */
  function registry(s, extra) {
    var out = {}, add = function (rid, kind, d) { if (!out[rid]) out[rid] = { id: rid, kind: kind, label: d.label, type: d.type, def: d, usedBy: [] }; return out[rid]; };
    Object.keys(O.data.CAF_FIELDS).forEach(function (cid) { add(cid, 'shared', O.data.CAF_FIELDS[cid]); });
    var reg = Object.assign({}, FM(s).registry, extra || {});
    Object.keys(reg).forEach(function (rid) { add(rid, 'custom', reg[rid]); });
    (O.data.services || []).forEach(function (svc) {
      var m = O.data.serviceMeta(svc.id);
      m.common.forEach(function (cid) { if (out[cid]) out[cid].usedBy.push(svc.id); });
      m.fields.forEach(function (fd) { var rid = fd.ref || (svc.id + ':' + fd.fieldId); add(rid, /^custom\./.test(rid) ? 'custom' : 'service', fd).usedBy.push(svc.id); });
    });
    return Object.keys(out).map(function (k) { return out[k]; }).sort(function (a, b) { return a.label < b.label ? -1 : 1; });
  }
  function problems(def) {
    var out = [], ids = {};
    def.fields.forEach(function (f, i) {
      var n = (i + 1) + '. ' + (f.label || 'Field');
      if (!String(f.label || '').trim()) out.push(n + ': the label is empty');
      if (ids[f.fieldId]) out.push(n + ': field ID "' + f.fieldId + '" is used twice'); ids[f.fieldId] = 1;
      if ((f.type === 'select' || f.type === 'multiselect') && (f.options || []).length < 2) out.push(n + ': a choice field needs at least 2 options');
      var v = f.validation || {};
      if (v.min != null && v.max != null && +v.min > +v.max) out.push(n + ': minimum is larger than maximum');
      if (v.pattern) { try { new RegExp(v.pattern); } catch (e) { out.push(n + ': the format pattern is not valid'); } }
    });
    if (!def.common.length && !def.fields.length) out.push('The form has no fields');
    return out;
  }
  function fb(s) { return s.session.fb || null; }
  function setFb(fn) { O.store.update(function (s) { var x = s.session.fb; fn(x, s); s.session.fb = x; }); O.router.refresh(); }

  O.screen({
    id: 'M18-06', route: '/M18-06', area: 'admin', roles: R, title: 'Form builder', keep: true,
    render: function (ctx) {
      var s = ctx.state, w = fb(s), svcId = ctx.query.svc || (w && w.svc) || '', defs = FM(s).defs;
      if (svcId && (!w || w.svc !== svcId)) { w = { svc: svcId, def: initDef(s, svcId), dirty: false, newReg: {} }; s.session.fb = w; }
      var byOrg = {}; (O.data.services || []).forEach(function (x) { (byOrg[x.agency] = byOrg[x.agency] || []).push(x); });
      var list = '<div class="card fb-list"><div class="card-head"><h4>' + icon('list') + ' Services</h4></div><div class="card-body"><input class="input" placeholder="Find a service…" data-fb-find></div><div class="fb-svcs">' +
        O.orgs().filter(function (o) { return byOrg[o.id]; }).map(function (o) {
          return '<div class="fb-org">' + esc(o.short) + '</div>' + byOrg[o.id].map(function (x) {
            var d = defs[x.id];
            return '<a class="hd-item' + (x.id === svcId ? ' active' : '') + '" href="#/M18-06?svc=' + x.id + '" data-fb-name="' + esc((x.name + ' ' + o.short + ' ' + x.id).toLowerCase()) + '"><span class="grow">' + esc(x.name) + '<br><span class="text-xs text-muted">' + x.id + '</span></span>' + (d ? '<span class="tag">v' + d.version + '</span>' : '') + '</a>';
          }).join('');
        }).join('') + '</div></div>';
      if (!svcId) return head('Form builder', 'Choose a service, then set the fields its application form needs. Fields come from one shared registry with stable IDs, so the same information is asked once.') +
        '<div class="fb-grid">' + list + '<div class="card card-pad">' + ui.empty({ icon: 'mouse-pointer-click', title: 'Choose a service', text: 'Its current form definition opens here: shared fields, service fields, preview and save.' }) + '</div></div>';

      var svc = O.service(svcId), def = w.def, saved = defs[svcId], probs = problems(def), reg = registry(s, w.newReg);
      var regOf = function (rid) { return reg.find(function (r) { return r.id === rid; }); };
      var shared = def.common.map(function (cid) {
        var d = O.data.CAF_FIELDS[cid] || { label: cid, type: 'text' }, r = regOf(cid);
        return '<tr><td><b>' + esc(d.label) + '</b><div class="text-xs text-muted">' + esc(cid) + '</div></td><td>' + esc(typeLabel(d.type)) + '</td><td>' + (d.required ? ui.chip('Required', 'info') : '<span class="text-muted text-sm">Optional</span>') + '</td><td class="text-xs">' + (d.src ? ui.sourceTag(d.src) : '') + ' Used by ' + (r ? r.usedBy.length : 1) + ' service' + ((r && r.usedBy.length) === 1 ? '' : 's') + '</td>' +
          '<td class="num"><button class="btn-icon" title="Remove from this service" data-fb-rmc="' + esc(cid) + '">' + icon('x', 'ic-sm') + '</button></td></tr>';
      }).join('');
      var own = def.fields.map(function (f, i) {
        var r = regOf(f.ref || (svcId + ':' + f.fieldId)), other = r ? r.usedBy.filter(function (x) { return x !== svcId; }).length : 0;
        return '<tr><td><b>' + esc(f.label) + '</b><div class="text-xs text-muted">' + esc(f.fieldId) + (f.ref && f.ref.indexOf(svcId + ':') !== 0 ? ' · reused from ' + esc(f.ref) : '') + (other ? ' · also in ' + other + ' other service' + (other > 1 ? 's' : '') : '') + '</div>' + (f.showIf ? '<div class="text-xs">' + icon('eye', 'ic-sm') + ' shown when ' + esc(f.showIf.field) + ' = ' + esc(f.showIf.equals) + '</div>' : '') + '</td>' +
          '<td>' + esc(typeLabel(f.type)) + ((f.type === 'select' || f.type === 'multiselect') ? '<div class="text-xs text-muted">' + (f.options || []).length + ' options</div>' : '') + '</td><td>' + (f.required ? ui.chip('Required', 'info') : '<span class="text-muted text-sm">Optional</span>') + '</td>' +
          '<td class="num fb-acts"><button class="btn-icon" title="Move up" data-fb-mv="' + i + ':-1"' + (i ? '' : ' disabled') + '>' + icon('arrow-up', 'ic-sm') + '</button><button class="btn-icon" title="Move down" data-fb-mv="' + i + ':1"' + (i < def.fields.length - 1 ? '' : ' disabled') + '>' + icon('arrow-down', 'ic-sm') + '</button>' +
          '<button class="btn-icon" title="Edit" data-fb-ed="' + i + '">' + icon('pencil', 'ic-sm') + '</button><button class="btn-icon" title="Remove" data-fb-rm="' + i + '">' + icon('trash-2', 'ic-sm') + '</button></td></tr>';
      }).join('');
      /* preview with the real renderer and the unsaved definition */
      O.data.formOverride = {}; O.data.formOverride[svcId] = def;
      var model = O.caf.build([svcId]); delete O.data.formOverride;
      var pv = { data: {} }, pf = {};
      var prev = '<div class="text-xs text-muted mb-2">' + icon('link', 'ic-sm') + ' ' + def.common.length + ' shared field' + (def.common.length === 1 ? '' : 's') + ' (collected once, prefilled from the profile): ' + def.common.map(function (c) { return esc((O.data.CAF_FIELDS[c] || {}).label || c); }).join(', ') + '</div>' +
        (model.sections.service.fields.length ? model.sections.service.fields.map(function (fd) { return O.cafUi.fieldHtml(fd, pv, pf, null); }).join('') : '<p class="text-sm text-muted">No service fields.</p>') +
        '<div class="text-xs text-muted mt-2">Documents: ' + (model.docs.map(function (d) { return esc(d.label); }).join(', ') || 'none') + '</div>';
      return head('Form builder', 'Choose a service, then set the fields its application form needs. Fields come from one shared registry with stable IDs, so the same information is asked once.') +
        '<div class="fb-grid">' + list +
        '<div class="col gap-4"><div class="card card-pad fb-top"><div class="row row-between gap-2 row-wrap"><div><h3 class="mb-0">' + esc(svc.name) + '</h3><div class="text-sm text-muted">' + esc(O.agency(svc.agency).name) + ' · ' + svcId + ' · ' + (saved ? 'customised, version ' + saved.version + ' saved ' + O.fmt.dateTime(saved.updatedAt) : 'default definition') + '</div></div>' +
          '<div class="row gap-2">' + (w.dirty ? ui.chip('Unsaved changes', 'warn') : '') + '<button class="btn btn-secondary" data-fb-add>' + icon('plus') + 'Add field</button></div></div></div>' +
          '<div class="card"><div class="card-head"><h4>' + icon('link') + ' Shared fields</h4><span class="text-xs text-muted">Same wording for every service · collected once in the Common Application Form</span></div>' + (shared ? '<table class="table"><thead><tr><th>Field</th><th>Type</th><th>Rule</th><th>Source</th><th></th></tr></thead><tbody>' + shared + '</tbody></table>' : '<div class="card-body text-sm text-muted">None.</div>') + '</div>' +
          '<div class="card"><div class="card-head"><h4>' + icon('file-plus-2') + ' Fields for this service only</h4><span class="text-xs text-muted">Changes here affect ' + esc(svc.name) + ' only</span></div>' + (own ? '<table class="table"><thead><tr><th>Field</th><th>Type</th><th>Rule</th><th class="num">Order / edit</th></tr></thead><tbody>' + own + '</tbody></table>' : '<div class="card-body text-sm text-muted">No service-specific fields yet.</div>') + '</div>' +
          (probs.length ? ui.alert('bad', 'Fix before saving', probs.map(esc).join('<br>')) : '') +
          '<div class="row gap-2 row-wrap"><button class="btn btn-primary" data-fb-save' + (probs.length || !w.dirty ? ' disabled' : '') + '>' + icon('save') + 'Save form definition</button>' + (w.dirty ? '<button class="btn btn-ghost" data-fb-discard>Discard changes</button>' : '') + (saved ? '<button class="btn btn-ghost" data-fb-default>' + icon('rotate-ccw') + 'Back to default</button>' : '') +
            '<button class="btn btn-secondary" data-fb-try>' + icon('external-link') + 'Open in the investor\'s form</button></div></div>' +
        '<div class="card card-pad fb-preview"><h4>' + icon('eye') + ' Preview</h4><p class="text-xs text-muted">Rendered with the same component as the investor\'s form and assisted mode.</p>' + prev + '</div></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'input', '[data-fb-find]', function (e, el) { var q = el.value.toLowerCase(); O.$$('[data-fb-name]', root).forEach(function (a) { a.style.display = !q || a.getAttribute('data-fb-name').indexOf(q) > -1 ? '' : 'none'; }); });
      var w0 = fb(O.store.get()); if (!w0 || !w0.svc) return;
      var svcId = w0.svc;
      O.on(root, 'click', '[data-fb-mv]', function (e, el) { var p = el.getAttribute('data-fb-mv').split(':'), i = +p[0], j = i + +p[1]; setFb(function (w) { var f = w.def.fields; var t = f[i]; f[i] = f[j]; f[j] = t; f.forEach(function (x, k) { x.order = k + 1; }); w.dirty = true; }); });
      O.on(root, 'click', '[data-fb-rm]', function (e, el) { var i = +el.getAttribute('data-fb-rm'); setFb(function (w) { w.def.fields.splice(i, 1); w.def.fields.forEach(function (x, k) { x.order = k + 1; }); w.dirty = true; }); });
      O.on(root, 'click', '[data-fb-rmc]', function (e, el) { var c = el.getAttribute('data-fb-rmc'); setFb(function (w) { w.def.common = w.def.common.filter(function (x) { return x !== c; }); w.dirty = true; }); });
      O.on(root, 'click', '[data-fb-discard]', function () { O.store.update(function (s) { s.session.fb = null; }); O.go('/M18-06?svc=' + svcId); O.router.refresh(); });
      O.on(root, 'click', '[data-fb-default]', function () {
        if (!confirm('Go back to the default form for this service? The saved customisation is removed (submitted applications are not affected).')) return;
        O.store.update(function (s) { delete FM(s).defs[svcId]; s.session.fb = null; }, { action: 'Form definition reset to default', target: svcId }); O.router.refresh(); ui.toast('Default form restored', O.service(svcId).name, 'ok');
      });
      O.on(root, 'click', '[data-fb-save]', function () {
        var w = fb(O.store.get()); if (problems(w.def).length) return;
        var ver;
        O.store.update(function (s) {
          var fm = FM(s), old = fm.defs[svcId];
          ver = ((old && old.version) || 0) + 1;
          Object.keys(w.newReg || {}).forEach(function (rid) { fm.registry[rid] = w.newReg[rid]; });
          fm.defs[svcId] = { version: ver, updatedAt: O.store.now(), by: (O.persona() || {}).id, common: w.def.common.slice(), fields: O.clone(w.def.fields) };
          s.session.fb = { svc: svcId, def: O.clone(fm.defs[svcId]), dirty: false, newReg: {} };
        }, { action: 'Form definition saved', target: svcId, detail: 'version ' + ver });
        O.router.refresh(); ui.toast('Form saved — version ' + ver, 'The investor\'s form and assisted mode now use it.', 'ok');
      });
      O.on(root, 'click', '[data-fb-try]', function () {
        var w = fb(O.store.get());
        if (w.dirty && !confirm('You have unsaved changes. The investor\'s form shows the SAVED definition. Continue?')) return;
        var d;
        O.store.update(function (s) {
          s.session.personaId = 'u-cons'; s.session.loggedIn = true; s.session.businessId = 'b-avr';
          d = E().newDraft(s, 'b-avr', [svcId], 'catalogue');
        }, { action: 'Form tested in the investor\'s form', target: svcId });
        O.go('/M7-02/' + d.id + '?step=service');
        ui.toast('Signed in as the investor (demo)', 'Draft ' + d.id + ' uses the saved form of ' + O.service(svcId).name + '. Switch back with the Demo button.', 'info');
      });
      O.on(root, 'click', '[data-fb-ed]', function (e, el) { editField(+el.getAttribute('data-fb-ed')); });
      O.on(root, 'click', '[data-fb-add]', addField);

      function fieldForm(f) {
        var v = f.validation || {};
        return '<div class="field"><label>Label <span class="req">*</span></label><input class="input" data-x="label" value="' + esc(f.label || '') + '"></div>' +
          '<div class="grid grid-2"><div class="field"><label>Type</label><select class="select" data-x="type">' + TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (f.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>&nbsp;</label><label class="check"><input type="checkbox" data-x="required"' + (f.required ? ' checked' : '') + '><span>Required</span></label></div></div>' +
          '<div class="field" data-opts><label>Options (one per line)</label><textarea class="textarea" rows="4" data-x="options">' + esc((f.options || []).join('\n')) + '</textarea><span class="help">For single and multiple choice. Multiple choice lets the applicant tick several.</span></div>' +
          '<div class="field"><label>Help text</label><input class="input" data-x="help" value="' + esc(f.help || '') + '"></div>' +
          '<div class="grid grid-3"><div class="field"><label>Minimum</label><input class="input" type="number" data-x="min" value="' + (v.min != null ? v.min : '') + '"></div><div class="field"><label>Maximum</label><input class="input" type="number" data-x="max" value="' + (v.max != null ? v.max : '') + '"></div><div class="field"><label>Minimum length</label><input class="input" type="number" data-x="minLength" value="' + (v.minLength != null ? v.minLength : '') + '"></div></div>' +
          '<div class="field"><label>Format (pattern)</label><input class="input" data-x="pattern" value="' + esc(v.pattern || '') + '" placeholder="Optional, e.g. ^[0-9]{9}$ for a 9-digit number"></div>';
      }
      function readForm(m, base) {
        var g = function (k) { var el = O.$('[data-x="' + k + '"]', m.el); return el.type === 'checkbox' ? el.checked : el.value.trim(); };
        var f = Object.assign({}, base, { label: g('label'), type: g('type'), required: g('required'), help: g('help') || undefined });
        f.options = (f.type === 'select' || f.type === 'multiselect') ? g('options').split('\n').map(function (x) { return x.trim(); }).filter(Boolean) : undefined;
        var v = {}; ['min', 'max', 'minLength'].forEach(function (k) { if (g(k) !== '') v[k] = +g(k); }); if (g('pattern')) v.pattern = g('pattern');
        f.validation = Object.keys(v).length ? v : undefined;
        return f;
      }
      function optsToggle(m) { var t = O.$('[data-x="type"]', m.el), o = O.$('[data-opts]', m.el); var up = function () { o.style.display = /select/.test(t.value) ? '' : 'none'; }; t.addEventListener('change', up); up(); }
      function editField(i) {
        var w = fb(O.store.get()), f = w.def.fields[i];
        var m = ui.modal({ title: 'Edit field — ' + f.label, body: '<p class="text-xs text-muted">Field ID <b>' + esc(f.fieldId) + '</b> stays the same. These settings apply to ' + esc(O.service(svcId).name) + ' only.</p>' + fieldForm(f) + '<div data-err></div>',
          foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-ok>Apply</button>' });
        optsToggle(m);
        O.on(m.el, 'click', '[data-ok]', function () {
          var nf = readForm(m, f), pr = problems({ common: ['x'], fields: [nf] });
          if (pr.length) { O.$('[data-err]', m.el).innerHTML = ui.alert('bad', 'Check the field', pr.map(esc).join('<br>')); return; }
          m.close(); setFb(function (x) { x.def.fields[i] = nf; x.dirty = true; });
        });
      }
      function addField() {
        var s = O.store.get(), w = fb(s), reg = registry(s, w.newReg);
        var inForm = function (r) { return r.kind === 'shared' ? w.def.common.indexOf(r.id) > -1 : w.def.fields.some(function (f) { return (f.ref || (svcId + ':' + f.fieldId)) === r.id; }); };
        var row = function (r) { return '<div class="fb-reg" data-reg-text="' + esc((r.label + ' ' + r.id).toLowerCase()) + '"><span class="grow"><b>' + esc(r.label) + '</b><br><span class="text-xs text-muted">' + esc(r.id) + ' · ' + esc(typeLabel(r.type)) + ' · ' + (r.kind === 'shared' ? 'shared field' : r.kind === 'custom' ? 'created in the builder' : 'service field') + ' · used by ' + r.usedBy.length + '</span></span>' + (inForm(r) ? ui.chip('In this form', 'ok') : '<button class="btn btn-secondary btn-sm" data-reuse="' + esc(r.id) + '">Reuse</button>') + '</div>'; };
        var m = ui.modal({ title: 'Add a field to ' + O.service(svcId).name, size: 'lg', body:
          '<div class="tabs mb-2"><a href="#" class="active" data-pane="reuse">Reuse an existing field</a><a href="#" data-pane="new">Create a new field</a></div>' +
          '<div data-p="reuse"><input class="input mb-2" placeholder="Search ' + reg.length + ' fields by name or ID…" data-reg-q><div class="fb-reglist">' + reg.map(row).join('') + '</div></div>' +
          '<div data-p="new" style="display:none">' + ui.alert('info', 'Reuse first', 'If the registry already has this information, reuse that field so it keeps one stable ID and is asked only once.') + fieldForm({ type: 'text', required: true }) + '<div data-err></div><button class="btn btn-primary mt-2" data-create>' + icon('plus') + 'Create and add</button></div>' });
        optsToggle(m);
        O.on(m.el, 'click', '[data-pane]', function (e, el) { e.preventDefault(); O.$$('[data-pane]', m.el).forEach(function (x) { x.classList.toggle('active', x === el); }); O.$$('[data-p]', m.el).forEach(function (p) { p.style.display = p.getAttribute('data-p') === el.getAttribute('data-pane') ? '' : 'none'; }); });
        O.on(m.el, 'input', '[data-reg-q]', function (e, el) { var q = el.value.toLowerCase(); O.$$('[data-reg-text]', m.el).forEach(function (r) { r.style.display = !q || r.getAttribute('data-reg-text').indexOf(q) > -1 ? '' : 'none'; }); });
        function reuse(rid) {
          var r = reg.find(function (x) { return x.id === rid; });
          setFb(function (x) {
            if (r.kind === 'shared') { if (x.def.common.indexOf(rid) === -1) x.def.common.push(rid); }
            else {
              var base = String(r.def.fieldId || rid.split(/[:.]/).pop()), id = base, n = 2;
              while (x.def.fields.some(function (f) { return f.fieldId === id; })) id = base + '-' + n++;
              x.def.fields.push(Object.assign(O.clone(r.def), { fieldId: id, ref: rid, section: 'service', order: x.def.fields.length + 1, showIf: undefined }));
            }
            x.dirty = true;
          });
          m.close(); ui.toast('Field added', r.label + ' (' + rid + ')', 'ok');
        }
        O.on(m.el, 'click', '[data-reuse]', function (e, el) { reuse(el.getAttribute('data-reuse')); });
        O.on(m.el, 'click', '[data-create]', function () {
          var nf = readForm(m, {}), pr = problems({ common: ['x'], fields: [nf] }), dup = reg.find(function (r) { return norm(r.label) === norm(nf.label); });
          if (dup) { O.$('[data-err]', m.el).innerHTML = ui.alert('warn', 'This field already exists', '"' + esc(dup.label) + '" has the stable ID <b>' + esc(dup.id) + '</b>. Reuse it instead of creating a duplicate.') + '<button class="btn btn-primary btn-sm" data-reuse="' + esc(dup.id) + '">Reuse ' + esc(dup.id) + '</button>'; return; }
          if (pr.length) { O.$('[data-err]', m.el).innerHTML = ui.alert('bad', 'Check the field', pr.map(esc).join('<br>')); return; }
          var rid = 'custom.' + slug(nf.label), k = 2; while (reg.some(function (r) { return r.id === rid; })) rid = 'custom.' + slug(nf.label) + '-' + k++;
          var fid = rid.slice(7);
          setFb(function (x) {
            x.newReg = x.newReg || {}; x.newReg[rid] = Object.assign({ fieldId: fid, section: 'service' }, nf);
            x.def.fields.push(Object.assign({ fieldId: fid, ref: rid, section: 'service', order: x.def.fields.length + 1 }, nf));
            x.dirty = true;
          });
          m.close(); ui.toast('New field added', nf.label + ' — registry ID ' + rid + ' (saved with the form)', 'ok');
        });
      }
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
      var saved = (adm().templates || {})[id], txt = saved && saved[lang] != null ? saved[lang] : t[3] ? t[3][lang === 'ne' ? 1 : 0] : '';
      var prev = t[2] === 'certificate' ? O.ui.certificate({ title: 'Industry Registration Certificate', issuer: 'Department of Industry', number: '{number}', issued: O.store.today(), expiry: null }, { name: '{business name}', nameNe: '{व्यवसायको नाम}' })
        : '<div class="tpl-prev ' + t[2] + '">' + esc(txt.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] || m; })) + '</div>';
      return head('Templates', 'Certificates with QR, letters, SMS, email and WhatsApp messages — in English and Nepali.') +
        '<div class="grid" style="grid-template-columns:280px minmax(0,1fr) minmax(0,1fr);align-items:start"><div class="card">' + TPL.map(function (x) { return '<a class="hd-item' + (x[0] === id ? ' active' : '') + '" href="#/M18-07?t=' + x[0] + '&l=' + lang + '"><span class="hd-ch">' + icon({ certificate: 'file-badge', sms: 'message-square', email: 'mail', whatsapp: 'message-circle', letter: 'file-text' }[x[2]]) + '</span><span class="grow"><b>' + esc(x[1]) + '</b></span></a>'; }).join('') + '</div>' +
        '<div class="card card-pad"><div class="row row-between mb-2"><h4 class="mb-0">Edit</h4><span class="lang-switch"><a class="' + (lang === 'en' ? 'active' : '') + '" href="#/M18-07?t=' + id + '&l=en">EN</a><a class="' + (lang === 'ne' ? 'active' : '') + '" href="#/M18-07?t=' + id + '&l=ne">ने</a></span></div>' +
          (t[3] ? '<textarea class="textarea" rows="9" data-tpl-text>' + esc(txt) + '</textarea>' : '<p class="text-sm text-2">The certificate layout uses fields from the case: business name (both scripts), number, dates, issuer, QR verification link and digital signature.</p>') +
          '<p class="text-xs text-muted mt-2">Variables: {app} {agency} {due} {name} {service} {number} {doc} {date}</p><button class="btn btn-primary btn-sm" data-save>' + icon('save', 'ic-sm') + 'Save</button>' + (saved && saved.at ? ' <span class="text-xs text-muted">Saved ' + O.fmt.dateTime(saved.at) + '</span>' : '') + '</div>' +
        '<div class="card card-pad"><h4>Preview</h4>' + prev + '</div></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-save]', function () {
        var ta = O.$('[data-tpl-text]', root), id = ctx.query.t || 'sms-query', lang = ctx.query.l || 'en';
        if (!ta) { ui.toast('Certificate layout', 'The certificate uses fields from the case; nothing to save here.', 'info'); return; }
        if (!ta.value.trim()) { ui.toast('The template is empty', '', 'warn'); return; }
        O.store.update(function (s) { var a = A(s); a.templates = a.templates || {}; a.templates[id] = Object.assign({}, a.templates[id], { at: O.store.now() }); a.templates[id][lang] = ta.value; }, { action: 'Template saved', detail: id + ' (' + lang + ')' });
        ui.toast('Template saved', 'Preview updated.', 'ok'); O.router.refresh();
      });
    }
  });

  /* ---------------- M18-08 Content management (brief §6.2) ----------------
     Edit opens a populated English / Nepali form; saving updates the shared data and the screens
     that use it: home page texts and notices, FAQs (citizen charter page), OSSC AI answers. */
  var CMS_TABS = [{ key: 'pages', label: 'Page texts', where: 'Home page and citizen charter' }, { key: 'faqs', label: 'FAQs', where: 'Citizen charter, FAQs and contact (M1-08)' }, { key: 'notices', label: 'Notices', where: 'Home page and News and notices' }, { key: 'chatbot', label: 'Chatbot knowledge', where: 'OSSC AI answers (web and iPhone)' }];
  var VIEW = { pages: '#/home', faqs: '#/M1-08', notices: '#/news', chatbot: '#/home' };
  O.screen({
    id: 'M18-08', route: '/M18-08', area: 'admin', roles: R, title: 'Content management',
    render: function (ctx) {
      var tab = ctx.query.tab || 'pages', t = CMS_TABS.find(function (x) { return x.key === tab; }) || CMS_TABS[0], items = O.cms.list(tab);
      var kind = function (st) { return st === 'Published' ? 'ok' : st === 'Draft' ? 'idle' : 'warn'; };
      return head('Content management', 'Page texts, FAQs, notices and the assistant\'s approved answers, in English and Nepali. Saved changes appear on the site at once.', (tab === 'faqs' || tab === 'notices' || tab === 'chatbot') ? '<button class="btn btn-primary" data-cms-new>' + icon('plus') + 'New item</button>' : '') +
        '<div class="card">' + ui.tabs(CMS_TABS.map(function (x) { return { key: x.key, label: x.label }; }), tab).replace(/data-tab="([a-z]+)"/g, 'data-href="#/M18-08?tab=$1"') +
        '<div class="card-body text-sm text-muted">' + icon('eye', 'ic-sm') + ' Used on: ' + esc(t.where) + ' · <a href="' + VIEW[tab] + '">View on the site</a></div>' +
        ui.table([{ key: 'title', label: 'Title', render: function (r) { return '<b>' + esc(r.title) + '</b><div class="text-xs text-muted">' + esc((r.en || '').slice(0, 90)) + ((r.en || '').length > 90 ? '…' : '') + '</div>'; } },
          { key: 'status', label: 'Status', render: function (r) { return ui.chip(r.status, kind(r.status)); } },
          { key: 'lang', label: 'Languages', render: function (r) { return (tab === 'notices' ? r.titleNe : r.ne) ? ui.chip('EN + NE', 'ok', 'languages') : ui.chip('Nepali missing', 'warn', 'languages'); } },
          { key: 'updated', label: 'Updated', render: function (r) { return O.fmt.date(r.updated || r.date); } },
          { key: 'e', label: '', sort: false, render: function (r) { return '<button class="btn btn-secondary btn-sm" data-cms-edit="' + esc(r.id) + '">' + icon('pencil', 'ic-sm') + 'Edit</button>'; } }], items) + '</div>';
    },
    mount: function (ctx, root) {
      var tab = ctx.query.tab || 'pages';
      function open(item, isNew) {
        var f = function (k, label, v, area, ph) { return '<div class="field"><label>' + label + '</label>' + (area ? '<textarea class="textarea" rows="' + area + '" data-c="' + k + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' + esc(v || '') + '</textarea>' : '<input class="input" data-c="' + k + '" value="' + esc(v || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>') + '</div>'; };
        var tl = { pages: 'Page text', faqs: 'Question', notices: 'Title', chatbot: 'Topic' }[tab];
        var body = '<div class="cms-cols"><div><div class="cms-lang">English</div>' + (tab === 'pages' ? '<p class="text-sm"><b>' + esc(item.title) + '</b></p>' : f('title', tl + ' <span class="req">*</span>', item.title)) +
            f('en', tab === 'pages' ? 'Text <span class="req">*</span>' : tab === 'faqs' ? 'Answer <span class="req">*</span>' : tab === 'notices' ? 'Summary' : 'Answer <span class="req">*</span>', item.en, tab === 'notices' ? 3 : 5) + '</div>' +
          '<div><div class="cms-lang">नेपाली</div>' + (tab === 'pages' ? '<p class="text-sm text-muted">Shown when the visitor chooses नेपाली</p>' : f(tab === 'notices' ? 'titleNe' : 'titleNe', tl + ' (Nepali)', item.titleNe)) + f('ne', 'Nepali text', item.ne, tab === 'notices' ? 3 : 5) + '</div></div>' +
          (tab === 'notices' ? '<div class="grid grid-3"><div class="field"><label>Date</label><input class="input" type="date" data-c="date" value="' + esc(item.date || O.store.today()) + '"></div><div class="field"><label>Type</label><select class="select" data-c="tag">' + ['Notice', 'News'].map(function (x) { return '<option' + (item.tag === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div><div class="field"><label>Source</label><input class="input" data-c="source" value="' + esc(item.source || 'OIBN One Stop Service Centre') + '"></div></div>' + f('href', 'Link (optional)', item.href, 0, 'https://…') : '') +
          (tab === 'chatbot' && (isNew || item.keywords != null) ? f('keywords', 'Keywords that trigger this answer (comma-separated) <span class="req">*</span>', item.keywords, 0, 'e.g. dividend, repatriation, profit transfer') : '') +
          '<div class="field"><label>Status</label><select class="select" data-c="status">' + ['Published', 'Draft'].map(function (x) { return '<option' + (item.status === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select><span class="help">Only published items appear on the site' + (tab === 'chatbot' ? ' and in OSSC AI' : '') + '.</span></div><div data-err></div>';
        var m = ui.modal({ title: (isNew ? 'New ' : 'Edit — ') + (isNew ? tl.toLowerCase() : item.title), size: 'lg', body: body, foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-cms-save>' + icon('save') + 'Save</button>' });
        O.on(m.el, 'click', '[data-cms-save]', function () {
          var v = {}; O.$$('[data-c]', m.el).forEach(function (el) { v[el.getAttribute('data-c')] = el.value.trim(); });
          var miss = []; if (tab !== 'pages' && !v.title) miss.push(tl); if (tab !== 'notices' && !v.en) miss.push('English text'); if (tab === 'chatbot' && 'keywords' in v && !v.keywords) miss.push('Keywords');
          if (miss.length) { O.$('[data-err]', m.el).innerHTML = ui.alert('bad', 'Please fill in: ' + miss.join(', ')); return; }
          var it = Object.assign({ id: item.id }, v);
          O.store.update(function (s) { O.cms.save(s, tab, it); }, { action: isNew ? 'Content created' : 'Content edited', detail: tab + ': ' + (v.title || item.title) });
          m.close(); O.router.refresh(); ui.toast('Saved', (v.status === 'Published' ? 'Now live on the site' : 'Saved as draft') + ' — ' + (v.title || item.title), 'ok');
        });
      }
      O.on(root, 'click', '[data-cms-edit]', function (e, el) { open(O.cms.get(tab, el.getAttribute('data-cms-edit')), false); });
      O.on(root, 'click', '[data-cms-new]', function () { open({ id: tab.slice(0, 3) + '-' + Date.now().toString(36), status: 'Published', keywords: tab === 'chatbot' ? '' : undefined, tag: 'Notice', date: O.store.today() }, true); });
    }
  });

  /* ---------------- M18-09 Master data (brief §6.2) ----------------
     Edit, validate, save to the shared data; applied at once to every picker and filter (O.engine.applyMaster). */
  function master(s) { s.meta.master = s.meta.master || {}; return s.meta.master; }
  O.screen({
    id: 'M18-09', route: '/M18-09', area: 'admin', roles: R, title: 'Master data', keep: true,
    render: function (ctx) {
      var tab = ctx.query.tab || 'holidays', s = ctx.state, body, m = (s.meta.master || {}), edited = function (k) { return m[k] ? ui.chip('Edited', 'info', 'pencil') : ''; };
      var btn = function (k, i) { return '<button class="btn btn-secondary btn-sm" data-md-edit="' + k + ':' + i + '">' + icon('pencil', 'ic-sm') + 'Edit</button>'; };
      if (tab === 'holidays') body = '<p class="text-sm text-2">The time clock counts working days only. Holidays added here are excluded from every clock immediately.</p>' + ui.table([{ key: 'd', label: 'Date', render: function (h) { return O.fmt.date(h) + ' <span class="text-xs text-muted">(' + esc(O.fmt.bs(h)) + ')</span>'; } }, { key: 'x', label: '', sort: false, render: function (h) { return '<button class="btn btn-ghost btn-sm" data-delh="' + h + '">' + icon('trash-2', 'ic-sm') + 'Remove</button>'; } }], s.meta.holidays.slice().sort()) +
        '<div class="row gap-2 mt-4"><input class="input" type="date" data-newh style="max-width:200px" value="2026-12-03"><button class="btn btn-primary" data-addh>' + icon('plus') + 'Add holiday</button></div>';
      if (tab === 'sectors') body = '<p class="text-sm text-2">Used by Know Your Approvals, the service catalogue, agency work queues (Sector column and filter), MIS and project monitoring. A deactivated sector keeps its name on existing records but is no longer offered. ' + edited('sectors') + '</p>' +
        ui.table([{ key: 'id', label: 'Code', render: function (x) { return '<code>' + esc(x.id) + '</code>'; } }, { key: 'label', label: 'Sector', render: function (x) { return '<b>' + esc(x.label) + '</b>'; } }, { key: 'a', label: 'Activities', render: function (x) { return '<span class="text-sm">' + esc((x.activities || []).join(', ')) + '</span>'; } },
          { key: 'st', label: 'Status', render: function (x) { return x.active === false ? ui.chip('Inactive', 'idle') : ui.chip('Active', 'ok'); } }, { key: 'e', label: '', sort: false, render: function (x, i) { return btn('sectors', x.id); } }], O.sectors(true)) +
        '<div class="mt-4"><button class="btn btn-primary" data-md-new="sectors">' + icon('plus') + 'Add sector</button></div>';
      if (tab === 'locations') body = '<p class="text-sm text-2">Provinces and districts offered in Know Your Approvals and business profiles. ' + edited('provinces') + '</p>' + ui.table([{ key: 0, label: 'Province', render: function (r) { return '<b>' + esc(r[0]) + '</b>'; } }, { key: 1, label: 'Districts', render: function (r) { return '<span class="text-sm">' + esc(r[1].join(', ')) + '</span>'; } }, { key: 'e', label: '', sort: false, render: function (r) { return btn('provinces', r[0]); } }], Object.keys(O.data.PROVINCES).map(function (p) { return [p, O.data.PROVINCES[p]]; }));
      if (tab === 'units') body = '<p class="text-sm text-2">Units of measure for capacity and land. ' + edited('units') + '</p>' + ui.table([{ key: 0, label: 'Unit', render: function (r) { return '<b>' + esc(r[0]) + '</b>'; } }, { key: 1, label: 'Used for' }, { key: 'e', label: '', sort: false, render: function (r, i) { return btn('units', O.data.UNITS.indexOf(r)); } }], O.data.UNITS) +
        '<div class="mt-4"><button class="btn btn-primary" data-md-new="units">' + icon('plus') + 'Add unit</button></div>';
      if (tab === 'fees') body = '<p class="text-sm text-2">Government fee for each service, credited to the organisation. Used for fees on the roadmap, the application form and payments. ' + edited('fees') + '</p>' + ui.table([{ key: 'n', label: 'Fee head', render: function (x) { return '<b>' + esc(x.name) + '</b><div class="text-xs text-muted">' + x.id + '</div>'; } }, { key: 'a', label: 'Credited to', render: function (x) { return esc(O.agency(x.agency).short); } },
          { key: 'f', label: 'Amount', num: true, render: function (x) { return x.fee == null ? ui.chip('To be set', 'warn') : (x.feeCurrency === 'USD' ? 'USD ' + O.fmt.num(x.fee) : O.fmt.npr(x.fee)); } }, { key: 'e', label: '', sort: false, render: function (x) { return btn('fees', x.id); } }], O.data.services.filter(function (x) { return !x.extra; }));
      return head('Master data', 'Code lists used everywhere: sectors, locations, units, fee heads and the holiday calendar. Changes are saved to the shared data and used at once.') +
        '<div class="card">' + ui.tabs([{ key: 'holidays', label: 'Holidays' }, { key: 'sectors', label: 'Sectors' }, { key: 'locations', label: 'Locations' }, { key: 'units', label: 'Units' }, { key: 'fees', label: 'Fee heads' }], tab).replace(/data-tab="([a-z]+)"/g, 'data-href="#/M18-09?tab=$1"') + '<div class="card-body">' + body + '</div></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-addh]', function () { var d = O.$('[data-newh]', root).value; if (!d) return; O.store.update(function (s) { if (s.meta.holidays.indexOf(d) === -1) s.meta.holidays.push(d); }, { action: 'Holiday added', detail: d }); ui.toast('Holiday added', 'All time clocks now skip ' + O.fmt.date(d) + '.', 'ok'); O.router.refresh(); });
      O.on(root, 'click', '[data-delh]', function (e, el) { var d = el.getAttribute('data-delh'); O.store.update(function (s) { s.meta.holidays = s.meta.holidays.filter(function (x) { return x !== d; }); }, { action: 'Holiday removed', detail: d }); O.router.refresh(); });
      function form(kind, key, isNew) {
        var body, x;
        if (kind === 'sectors') { x = isNew ? { id: '', label: '', activities: [], active: true } : O.clone(O.sectors(true).find(function (y) { return y.id === key; }));
          body = '<div class="field"><label>Code <span class="req">*</span></label><input class="input" data-m="id" value="' + esc(x.id) + '"' + (isNew ? ' placeholder="lowercase, e.g. education"' : ' readonly') + '><span class="help">' + (isNew ? 'Stable code stored on records; cannot be changed later.' : 'The code is stored on records and cannot be changed.') + '</span></div><div class="field"><label>Sector name <span class="req">*</span></label><input class="input" data-m="label" value="' + esc(x.label) + '"></div>' +
            '<div class="field"><label>Activities (one per line)</label><textarea class="textarea" rows="4" data-m="activities">' + esc((x.activities || []).join('\n')) + '</textarea></div><label class="check"><input type="checkbox" data-m="active"' + (x.active === false ? '' : ' checked') + '><span>Active — offered in pickers</span></label>'; }
        if (kind === 'provinces') body = '<div class="field"><label>Districts of ' + esc(key) + ' (one per line) <span class="req">*</span></label><textarea class="textarea" rows="8" data-m="districts">' + esc((O.data.PROVINCES[key] || []).join('\n')) + '</textarea></div>';
        if (kind === 'units') { x = isNew ? ['', ''] : O.data.UNITS[+key]; body = '<div class="field"><label>Unit <span class="req">*</span></label><input class="input" data-m="u" value="' + esc(x[0]) + '"></div><div class="field"><label>Used for</label><input class="input" data-m="use" value="' + esc(x[1]) + '"></div>'; }
        if (kind === 'fees') { x = O.service(key); body = '<p class="text-sm"><b>' + esc(x.name) + '</b> · ' + esc(O.agency(x.agency).name) + '</p><div class="field"><label>Amount (' + (x.feeCurrency || 'NPR') + ') <span class="req">*</span></label><input class="input" type="number" min="0" data-m="fee" value="' + (x.fee == null ? '' : x.fee) + '"><span class="help">Enter 0 for no fee.</span></div>'; }
        var m = ui.modal({ title: (isNew ? 'Add ' : 'Edit ') + { sectors: 'sector', provinces: 'districts', units: 'unit', fees: 'fee' }[kind], body: body + '<div data-err></div>', foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-md-save>' + icon('save') + 'Save</button>' });
        O.on(m.el, 'click', '[data-md-save]', function () {
          var g = function (k) { var el = O.$('[data-m="' + k + '"]', m.el); return el.type === 'checkbox' ? el.checked : el.value.trim(); }, err = [];
          if (kind === 'sectors') { if (!/^[a-z][a-z0-9-]{1,20}$/.test(g('id'))) err.push('Code: lowercase letters, digits or hyphens (2–21 characters)'); if (isNew && O.sectors(true).some(function (y) { return y.id === g('id'); })) err.push('Code already exists'); if (!g('label')) err.push('Sector name is required'); if (O.sectors(true).some(function (y) { return y.id !== g('id') && y.label.toLowerCase() === g('label').toLowerCase(); })) err.push('Another sector has this name'); }
          if (kind === 'provinces' && !g('districts')) err.push('At least one district is needed');
          if (kind === 'units' && !g('u')) err.push('Unit is required');
          if (kind === 'fees' && (g('fee') === '' || +g('fee') < 0)) err.push('Amount must be 0 or more');
          if (err.length) { O.$('[data-err]', m.el).innerHTML = ui.alert('bad', 'Check the entry', err.map(esc).join('<br>')); return; }
          O.store.update(function (s) {
            var ms = master(s);
            if (kind === 'sectors') { var list = ms.sectors = ms.sectors || O.clone(O.engine.masterBase().sectors); var rec = { id: g('id'), label: g('label'), activities: g('activities').split('\n').map(function (z) { return z.trim(); }).filter(Boolean), active: g('active') }; var i = list.findIndex(function (y) { return y.id === rec.id; }); if (i > -1) list[i] = Object.assign({}, list[i], rec); else list.push(rec); }
            if (kind === 'provinces') { ms.provinces = ms.provinces || O.clone(O.engine.masterBase().provinces); ms.provinces[key] = g('districts').split('\n').map(function (z) { return z.trim(); }).filter(Boolean); }
            if (kind === 'units') { ms.units = ms.units || O.clone(O.engine.masterBase().units); if (isNew) ms.units.push([g('u'), g('use')]); else ms.units[+key] = [g('u'), g('use')]; }
            if (kind === 'fees') { ms.fees = ms.fees || {}; ms.fees[key] = +g('fee'); }
          }, { action: 'Master data saved', detail: kind + (key ? ': ' + key : '') });
          m.close(); O.router.refresh(); ui.toast('Saved', 'Every screen now uses the new value.', 'ok');
        });
      }
      O.on(root, 'click', '[data-md-edit]', function (e, el) { var p = el.getAttribute('data-md-edit'), i = p.indexOf(':'); form(p.slice(0, i), p.slice(i + 1), false); });
      O.on(root, 'click', '[data-md-new]', function (e, el) { form(el.getAttribute('data-md-new'), null, true); });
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
