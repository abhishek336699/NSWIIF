/* =====================================================================
   Investment cases, pending actions and the action-required indicator
   (brief 2, §3, §10, §36).
   - An investment CASE groups everything about one business/project:
     s.cases = [{ id, businessId, investorId?, investorName?, caseManagerId, assignedAt }]
     E.caseOf / E.caseById / E.caseInvestor / E.casesFor
   - O.tasks: what the signed-in stakeholder must DO now, computed only from
     workflow state (never from "opened" or "read"). A task disappears when the
     action is done, reassigned or resolved, and the next responsible
     stakeholder gets one.  task = { module, ref, caseId, label, href }
   - O.ui.ripple(): the green blinking "Action required" dot.
   ===================================================================== */
(function (O) {
  'use strict';
  var E = O.engine;
  var esc = O.esc;

  /* ---------- Cases ---------- */
  E.caseOf = function (s, bizId) { return (s.cases || []).find(function (c) { return c.businessId === bizId; }) || null; };
  E.caseById = function (s, q) {
    if (!q) return null;
    var k = String(q).trim().toLowerCase(), cs = s.cases || [];
    var c = cs.find(function (x) { return x.id.toLowerCase() === k; });
    if (c) return c;
    var a = (s.applications || []).find(function (x) { return x.id.toLowerCase() === k; });
    if (a) return E.caseOf(s, a.businessId);
    var b = (s.businesses || []).find(function (x) { return x.id === k || x.name.toLowerCase().indexOf(k) > -1; });
    return b ? E.caseOf(s, b.id) : null;
  };
  E.caseBusiness = function (s, c) { return c ? (s.businesses || []).find(function (b) { return b.id === c.businessId; }) || {} : {}; };
  /* The investor behind a case: a registered investor user, or the business's representative */
  E.caseInvestor = function (s, c) {
    if (!c) return { name: '' };
    var u = c.investorId && s.users.find(function (x) { return x.id === c.investorId; });
    if (u) return u;
    var b = E.caseBusiness(s, c), d = ((b.profile || {}).directors || [])[0];
    return { id: null, name: c.investorName || (d && d.name) || 'Authorised representative', mobile: c.investorMobile || '' };
  };
  E.caseManager = function (s, c) { return c && s.users.find(function (u) { return u.id === c.caseManagerId; }) || null; };
  /* Cases a stakeholder may work on: a Case Manager only the cases assigned to them */
  E.casesFor = function (s, p) {
    if (!p) return [];
    if (p.role === 'casemanager') return (s.cases || []).filter(function (c) { return c.caseManagerId === p.id; });
    if (p.role === 'investor') return (s.cases || []).filter(function (c) { return (p.businesses || []).indexOf(c.businessId) > -1; });
    return (s.cases || []).slice();
  };
  E.canAccessCase = function (s, p, c) { return !!c && E.casesFor(s, p).some(function (x) { return x.id === c.id; }); };
  /* Business → investor user (owner) */
  E.ownerOf = function (s, bizId) { return s.users.find(function (u) { return u.role === 'investor' && (u.businesses || []).indexOf(bizId) > -1; }) || null; };

  /* ---------- Case activity log (assisted actions are recorded with both identities) ---------- */
  E.logCase = function (s, caseId, text, extra) {
    if (!caseId) return;
    var p = O.persona() || {};
    (s.caseLog = s.caseLog || []).unshift(Object.assign({ id: O.uid('cl'), caseId: caseId, at: O.store.now(), by: p.id, byRole: p.role, text: text }, extra || {}));
    if (s.caseLog.length > 400) s.caseLog.length = 400;
  };
  /* Who is acting, and for whom (brief 2 §10.6): never impersonation */
  E.actingFor = function (s, bizId) {
    var p = O.persona(); if (!p || p.role !== 'casemanager') return null;
    var o = E.ownerOf(s, bizId), c = E.caseOf(s, bizId);
    return { by: p.id, byName: p.name, role: 'Case Manager', onBehalfOf: o ? o.id : null, onBehalfName: (o || E.caseInvestor(s, c)).name, caseId: c ? c.id : null, mode: 'Assisted — Case Manager on behalf of the investor' };
  };

  /* ---------- Aftercare requests (brief 2 §11): investor → NSWIIF Manager assigns → Case Manager resolves ---------- */
  var AC_ST = ['received', 'assigned', 'in progress', 'waiting for investor', 'resolved', 'escalated'];
  function acList(s) { s.later = s.later || {}; return (s.later.tickets = s.later.tickets || []); }
  E.ac = {
    STATUSES: AC_ST,
    list: function (s) { return acList(s); },
    get: function (s, id) { return acList(s).find(function (t) { return t.id === id; }) || null; },
    caseOf: function (s, t) { return E.caseOf(s, t.biz); },
    add: function (s, t, text, status, extra) {
      var p = O.persona() || {};
      if (status) t.status = status;
      (t.history = t.history || []).push(Object.assign({ at: O.store.now(), by: p.id, byRole: p.role, status: t.status, text: text }, extra || {}));
      var c = E.caseOf(s, t.biz); if (c) E.logCase(s, c.id, 'Aftercare ' + t.id + ': ' + text, { ref: t.id });
    },
    assign: function (s, id, cmId) {
      var t = E.ac.get(s, id), cm = s.users.find(function (u) { return u.id === cmId; }); if (!t || !cm) return;
      t.assignedTo = cmId; t.assignedAt = O.store.now();
      E.ac.add(s, t, 'Assigned to ' + cm.name + ' (Case Manager) by the NSWIIF Manager', 'assigned');
      O.notify.add(s, { to: cmId, type: 'info', title: 'Aftercare request assigned to you', body: t.id + ' — ' + t.subject, link: '#/cm/aftercare/' + t.id, channels: ['app', 'email'] });
      var o = E.ownerOf(s, t.biz); if (o) O.notify.add(s, { to: o.id, type: 'info', title: 'Your aftercare request has a case manager', body: t.id + ': ' + cm.name + ' is working on it.', link: '#/M14-07?tab=mine&open=' + t.id });
    }
  };

  /* ---------- Pending actions (O.tasks) ---------- */
  var RULES = [];
  /* Phases add rules with O.tasks.rule(role, fn(s, p) → [task]) */
  function rule(role, fn) { RULES.push({ role: role, fn: fn }); }
  function list(s, p) {
    if (!s || !p) return [];
    var out = [];
    RULES.forEach(function (r) { if (r.role === p.role || r.role === '*') { try { out = out.concat(r.fn(s, p) || []); } catch (e) { console.warn('[NSWIIF] task rule', e); } } });
    return out;
  }
  O.tasks = {
    rule: rule,
    list: list,
    count: function (s, p, module) { return list(s, p).filter(function (t) { return !module || module === '*' || t.module === module || (module.indexOf && module.indexOf('|') > -1 && module.split('|').indexOf(t.module) > -1); }).length; },
    has: function (s, p, ref) { return list(s, p).some(function (t) { return t.ref === ref || t.caseId === ref; }); },
    find: function (s, p, ref) { return list(s, p).filter(function (t) { return t.ref === ref || t.caseId === ref; }); }
  };
  var caseIdOf = function (s, bizId) { var c = E.caseOf(s, bizId); return c ? c.id : null; };
  var open = function (a) { return O.workflow.isOpen(a.status); };

  /* Investor: answer queries, confirm inspection slots, rate resolved grievances */
  rule('investor', function (s, p) {
    var mine = function (bizId) { return (p.businesses || []).indexOf(bizId) > -1; }, out = [];
    s.applications.forEach(function (a) { if (mine(a.businessId) && a.status === 'query') out.push({ module: 'apps', ref: a.id, caseId: caseIdOf(s, a.businessId), label: 'Answer the query on ' + a.id, href: '#/M10-02/' + a.id }); });
    (s.inspections || []).forEach(function (j) { if (mine(j.businessId) && j.kind === 'joint' && j.status === 'proposed') out.push({ module: 'apps', ref: j.id, caseId: caseIdOf(s, j.businessId), label: 'Confirm the inspection slot ' + j.id, href: '#/inspection/' + j.id }); });
    (s.grievances || []).forEach(function (g) { if (mine(g.businessId || g.biz) && g.status === 'resolved' && !g.rating) out.push({ module: 'grievances', ref: g.id, caseId: caseIdOf(s, g.businessId || g.biz), label: 'Confirm and rate the resolution of ' + g.id, href: '#/M13-05/' + g.id }); });
    return out;
  });
  /* Agency (selected organisation): new cases, investor replies, consultations to answer */
  rule('agency', function (s, p) {
    var org = p.agency, out = [];
    s.applications.forEach(function (a) {
      if (a.agency !== org || !open(a) || a.offline) return;
      if (a.status === 'submitted') out.push({ module: 'queue', ref: a.id, caseId: caseIdOf(s, a.businessId), label: 'Start scrutiny of ' + a.id, href: '#/M11-03/' + a.id });
      if (a.status === 'replied') out.push({ module: 'queue', ref: a.id, caseId: caseIdOf(s, a.businessId), label: 'Review the investor\'s reply on ' + a.id, href: '#/M11-03/' + a.id });
    });
    (s.consultations || []).forEach(function (c) {
      if (c.to === org && !c.reply && ['closed', 'clarification requested'].indexOf(c.status) === -1) out.push({ module: 'consult', ref: c.id, caseId: null, label: 'Answer consultation from ' + O.agency(c.from).short, href: '#/M11-07?open=' + c.id });
    });
    return out;
  });
  /* NSWIIF Manager: inspection requests to approve/combine, grievances and helpdesk chats to act on */
  rule('manager', function (s) {
    var out = [];
    (s.inspections || []).forEach(function (j) { if (j.status === 'requested' || j.status === 'pending_approval') out.push({ module: 'inspections', ref: j.id, caseId: caseIdOf(s, j.businessId), label: 'Inspection request ' + j.id + ' needs your decision', href: '#/M12-01' }); });
    (s.grievances || []).forEach(function (g) { if (['resolved', 'closed'].indexOf(g.status) === -1) out.push({ module: 'grievances', ref: g.id, caseId: caseIdOf(s, g.businessId || g.biz), label: 'Grievance ' + g.id + ' needs a response', href: '#/M13-04?open=' + g.id }); });
    (s.tickets || []).forEach(function (t) { if (t.status !== 'closed') out.push({ module: 'grievances', ref: t.id, caseId: null, label: 'Helpdesk chat ' + t.id + ' waits for an agent', href: '#/M13-04?open=' + t.id }); });
    return out;
  });

  /* ---------- Acting on behalf of the investor (Case Manager, brief 2 §10.6) ---------- */
  O.casework = {
    /* banner shown on investor-facing screens when a Case Manager works on them */
    banner: function (s, bizId) {
      var p = O.persona(); if (!p || p.role !== 'casemanager') return '';
      var c = E.caseOf(s, bizId || (s.session || {}).businessId), b = E.caseBusiness(s, c), inv = E.caseInvestor(s, c);
      return '<div class="onbehalf">' + O.icon('user-round-check', 'ic-sm') + '<span>Acting <b>on behalf of ' + esc(inv.name) + '</b> — ' + esc(b.name || '') + (c ? ' · ' + esc(c.id) : '') + '. You remain signed in as ' + esc(p.name) + ' (Case Manager); every action is recorded as assisted.</span></div>';
    }
  };

  /* Aftercare and Case Manager rules */
  rule('manager', function (s) {
    return acList(s).filter(function (t) { return t.status === 'received'; }).map(function (t) { return { module: 'aftercare', ref: t.id, caseId: caseIdOf(s, t.biz), label: 'Assign aftercare request ' + t.id + ' to a case manager', href: '#/manager?tab=aftercare' }; });
  });
  rule('investor', function (s, p) {
    return acList(s).filter(function (t) { return t.status === 'waiting for investor' && (p.businesses || []).indexOf(t.biz) > -1; }).map(function (t) { return { module: 'aftercare', ref: t.id, caseId: caseIdOf(s, t.biz), label: 'Your case manager needs information for ' + t.id, href: '#/M14-07?tab=mine&open=' + t.id }; });
  });
  rule('casemanager', function (s, p) {
    var mine = (s.cases || []).filter(function (c) { return c.caseManagerId === p.id; }), ids = mine.map(function (c) { return c.businessId; }), out = [];
    acList(s).forEach(function (t) { if (t.assignedTo === p.id && (t.status === 'assigned' || t.status === 'in progress')) out.push({ module: 'aftercare', ref: t.id, caseId: caseIdOf(s, t.biz), label: (t.status === 'assigned' ? 'New aftercare request ' : 'Aftercare request in progress ') + t.id, href: '#/cm/aftercare/' + t.id }); });
    s.applications.forEach(function (a) { if (ids.indexOf(a.businessId) > -1 && a.status === 'query') out.push({ module: 'apps', ref: a.id, caseId: caseIdOf(s, a.businessId), label: 'Help the investor answer the query on ' + a.id, href: '#/M10-02/' + a.id }); });
    (s.drafts || []).forEach(function (d) { if (ids.indexOf(d.businessId) > -1 && d.status === 'draft' && d.assistedBy === p.id) out.push({ module: 'apps', ref: d.id, caseId: caseIdOf(s, d.businessId), label: 'Finish the application form ' + d.id, href: '#/M7-02/' + d.id }); });
    return out;
  });

  /* ---------- Nepal mobile number field (brief 2 §6): fixed, read-only +977 and a 10-digit number ---------- */
  O.npMobile = {
    digits: function (v) { return String(v || '').replace(/\D/g, '').replace(/^977(?=\d{10}$)/, '').slice(-10); },
    valid: function (v) { return /^9[78]\d{8}$/.test(O.npMobile.digits(v)); },
    format: function (v) { var d = O.npMobile.digits(v); return '+977 ' + d.slice(0, 5) + ' ' + d.slice(5); },
    error: 'Enter a 10-digit Nepal mobile number starting with 97 or 98.'
  };
  /* attr: the data attribute of the input, e.g. 'data-am' */
  O.ui.mobileField = function (attr, value, opts) {
    opts = opts || {};
    return '<div class="np-mob"><span class="np-cc" title="Country calling code (Nepal) — fixed">+977</span><input class="input" ' + attr + ' inputmode="numeric" autocomplete="tel-national" maxlength="10" placeholder="98XXXXXXXX" value="' + esc(O.npMobile.digits(value)) + '"' + (opts.readonly ? ' readonly' : '') + '></div>' +
      (opts.help === false ? '' : '<span class="help">' + esc(opts.help || 'Enter your Nepal mobile number.') + '</span>');
  };
  document.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('.np-mob') && e.target.tagName === 'INPUT') { var v = e.target.value.replace(/\D/g, '').slice(0, 10); if (v !== e.target.value) e.target.value = v; } });

  /* ---------- The green "Action required" indicator ---------- */
  O.ui.ripple = function (label, cls) {
    return '<span class="act-ripple' + (cls ? ' ' + cls : '') + '" title="' + esc(label || 'Action required') + '" role="img" aria-label="' + esc(label || 'Action required') + '"></span>';
  };
  /* Ripple for a record (case, application, request…) if the signed-in user must act on it */
  O.ui.rippleFor = function (ref) {
    var s = O.store.get(), p = O.persona(); if (!p) return '';
    var t = O.tasks.find(s, p, ref); return t.length ? O.ui.ripple(t[0].label) : '';
  };
})(window.OSSC);
