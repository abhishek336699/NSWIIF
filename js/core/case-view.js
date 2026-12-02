/* =====================================================================
   Consolidated case overview — ONE reusable component (brief 2 §16)
   used by the NSWIIF Manager (#/case/:id, case search), the Case Manager
   (#/cm/case) and the iPad. Every section links to its detailed record;
   the links depend on who is looking (manager / cm / tablet).
   O.caseView.html(s, caseId, { viewer }) · O.caseView.pending(s, c)
   ===================================================================== */
(function (O) {
  'use strict';
  var esc = O.esc, icon = O.icon, ui = O.ui, E = function () { return O.engine; };
  var SECTIONS = [['summary', 'Case summary', 'briefcase-business'], ['apps', 'Applications', 'files'], ['roadmap', 'Approval roadmap', 'route'], ['pending', 'Pending actions', 'list-todo'], ['consult', 'Agency consultations', 'messages-square'], ['offline', 'Offline files', 'truck'],
    ['queries', 'Clarifications', 'message-circle-question'], ['inspections', 'Inspections', 'calendar-check'], ['grievances', 'Grievances', 'megaphone'], ['aftercare', 'Aftercare', 'handshake'], ['payments', 'Payments', 'wallet'],
    ['documents', 'Documents', 'folder-lock'], ['sla', 'SLA monitoring', 'timer'], ['timeline', 'Timeline', 'history'], ['activity', 'Activity and audit log', 'scroll-text']];

  function data(s, c) {
    var biz = c.businessId, apps = s.applications.filter(function (a) { return a.businessId === biz && a.status !== 'draft'; }), ids = apps.map(function (a) { return a.id; });
    return {
      b: E().caseBusiness(s, c), inv: E().caseInvestor(s, c), cm: E().caseManager(s, c), apps: apps, ids: ids,
      plans: (s.plans || []).filter(function (p) { return p.businessId === biz; }),
      cons: (s.consultations || []).filter(function (x) { return ids.indexOf(x.appId) > -1; }),
      insp: (s.inspections || []).filter(function (j) { return j.businessId === biz; }),
      griev: (s.grievances || []).filter(function (g) { return (g.businessId || g.biz) === biz; }),
      ac: E().ac ? E().ac.list(s).filter(function (t) { return t.biz === biz; }) : [],
      pays: (s.payments || []).filter(function (p) { return p.businessId === biz; }),
      docs: (s.documents || []).filter(function (d) { return d.businessId === biz; }),
      drafts: (s.drafts || []).filter(function (d) { return d.businessId === biz && d.status === 'draft'; }),
      log: (s.caseLog || []).filter(function (l) { return l.caseId === c.id; })
    };
  }
  function who(s, id) { var u = s.users.find(function (x) { return x.id === id; }); return u ? u.name : id === 'system' ? 'System' : id || '—'; }

  /* Pending actions with the stakeholder responsible and the due date */
  function pending(s, c) {
    var d = data(s, c), out = [], inv = d.inv.name, cmName = d.cm ? d.cm.name + ' (Case Manager)' : 'Case Manager (not assigned)';
    d.apps.forEach(function (a) {
      var org = O.agency(a.agency).short, due = a.clock && a.clock.start ? O.clock.addWorkingDays(String(a.clock.start).slice(0, 10), a.clock.standard || 0) : null;
      if (a.status === 'query') { var q = (a.queries || []).slice(-1)[0] || {}; out.push({ what: 'Answer the agency query on ' + a.id, who: inv + ' (investor)' + (d.cm ? ' — assisted by ' + d.cm.name : ''), due: q.due, ref: a.id, kind: 'app' }); }
      else if (['submitted', 'scrutiny', 'replied', 'referred', 'escalated'].indexOf(a.status) > -1) out.push({ what: (a.status === 'replied' ? 'Review the investor\'s reply and decide on ' : a.status === 'submitted' ? 'Start scrutiny of ' : 'Decide on ') + a.id + ' (' + O.service(a.serviceId).name + ')', who: org + ' (agency)', due: due, ref: a.id, kind: 'app' });
    });
    d.cons.forEach(function (x) { if (x.status !== 'closed') out.push({ what: x.reply ? 'Review the consultation response ' + x.id : 'Answer consultation ' + x.id, who: O.agency(x.reply ? x.from : x.to).short + ' (agency)', due: x.due, ref: x.id, kind: 'consult' }); });
    d.insp.forEach(function (j) {
      if (j.status === 'requested' || j.status === 'pending_approval') out.push({ what: 'Approve inspection request ' + j.id, who: 'NSWIIF Manager', due: j.by, ref: j.id, kind: 'insp' });
      else if (j.status === 'proposed') out.push({ what: 'Confirm the inspection slot ' + j.id, who: inv + ' (investor)', due: j.date, ref: j.id, kind: 'insp' });
      else if (j.status === 'awaiting_confirmation') out.push({ what: 'Acknowledge participation in ' + j.id, who: (j.agencies || []).filter(function (a) { return !(j.acks || {})[a]; }).map(function (a) { return O.agency(a).short; }).join(', ') + ' (agencies)', due: j.date, ref: j.id, kind: 'insp' });
      else if (['approved', 'accepted'].indexOf(j.status) > -1) out.push({ what: 'Schedule inspection ' + j.id, who: O.agency(j.requestedBy || (j.agencies || [])[0]).short + ' (requesting agency)', due: j.by, ref: j.id, kind: 'insp' });
      else if (['confirmed', 'scheduled', 'in_progress', 'pending_sync'].indexOf(j.status) > -1) out.push({ what: 'Conduct and record inspection ' + j.id, who: (j.agencies || [j.agency]).map(function (a) { return O.agency(a).short; }).join(' + ') + ' (inspectors)', due: j.date, ref: j.id, kind: 'insp' });
    });
    d.griev.forEach(function (g) { if (['resolved', 'closed'].indexOf(g.status) === -1) out.push({ what: 'Resolve grievance ' + g.id, who: 'Grievance Redressal Cell (L' + g.level + ')', due: g.deadline, ref: g.id, kind: 'griev' }); else if (g.status === 'resolved' && !g.rating) out.push({ what: 'Confirm the resolution of ' + g.id, who: inv + ' (investor)', due: null, ref: g.id, kind: 'griev' }); });
    d.ac.forEach(function (t) {
      if (t.status === 'received') out.push({ what: 'Assign aftercare request ' + t.id, who: 'NSWIIF Manager', due: t.at, ref: t.id, kind: 'ac' });
      else if (t.status === 'assigned' || t.status === 'in progress') out.push({ what: 'Work on aftercare request ' + t.id, who: cmName, due: O.clock.addWorkingDays(t.at, ({ A: 30, B: 15, C: 10 })[t.cls] || 15), ref: t.id, kind: 'ac' });
      else if (t.status === 'waiting for investor') out.push({ what: 'Send the information asked for ' + t.id, who: inv + ' (investor)', due: null, ref: t.id, kind: 'ac' });
    });
    d.drafts.forEach(function (x) { out.push({ what: 'Complete and submit the application form ' + x.id, who: x.assistedBy ? cmName : inv + ' (investor)', due: null, ref: x.id, kind: 'draft' }); });
    return out;
  }

  function link(viewer, kind, id, extra) {
    var M = { manager: { app: '#/M11-03/' + id, consult: '#/M11-07?open=' + id, insp: '#/M12-06/' + id, griev: '#/M13-04?open=' + id, ac: '#/manager?tab=aftercare&open=' + id, pay: '#/M8-06', draft: null, doc: null },
      cm: { app: '#/M9-03/' + id, consult: null, insp: '#/M12-06/' + id, griev: '#/M13-03/' + id, ac: '#/cm/aftercare/' + id, pay: '#/M8-04/' + id, draft: '#/M7-02/' + id, doc: '#/M6-01' } };
    var m = (M[viewer] || M.manager)[kind]; if (viewer === 'tablet' && m) m = 'index.html' + m;
    return m;
  }
  function a(href, text) { return href ? '<a href="' + href + '">' + text + '</a>' : text; }
  function sec(id, title, ic, body, extra) { return '<section class="card cv-sec" id="cv-' + id + '"><div class="card-head"><h4>' + icon(ic) + ' ' + esc(title) + '</h4>' + (extra || '') + '</div>' + body + '</section>'; }
  function none(t) { return '<div class="card-body text-sm text-muted">' + esc(t) + '</div>'; }

  function html(s, caseId, opts) {
    opts = opts || {};
    var viewer = opts.viewer || 'manager', c = (s.cases || []).find(function (x) { return x.id === caseId; });
    if (!c) return ui.empty({ icon: 'search-x', title: 'Case not found', text: 'Check the case ID, application ID or business name.' });
    var d = data(s, c), b = d.b, loc = b.location || {}, pend = pending(s, c);
    var agencies = d.apps.map(function (x) { return x.agency; }).filter(function (v, i, arr) { return arr.indexOf(v) === i; });
    var nav = '<nav class="cv-nav">' + SECTIONS.map(function (x) { var n = { apps: d.apps.length, pending: pend.length, consult: d.cons.length, inspections: d.insp.length, grievances: d.griev.length, aftercare: d.ac.length, payments: d.pays.length, documents: d.docs.length }[x[0]]; return '<a href="#cv-' + x[0] + '" data-cv-jump="' + x[0] + '">' + esc(x[1]) + (n != null ? ' <span class="cv-n">' + n + '</span>' : '') + '</a>'; }).join('') + '</nav>';
    var out = '';
    out += sec('summary', 'Case summary', 'briefcase-business', '<div class="card-body cv-summary">' +
      '<div><span>Case ID</span><b>' + esc(c.id) + '</b></div><div><span>Business / unit</span><b>' + esc(b.name) + '</b></div><div><span>Investor</span><b>' + esc(d.inv.name) + '</b></div>' +
      '<div><span>Sector</span><b>' + esc(O.sector(b.sector).label) + '</b></div><div><span>Location</span><b>' + esc([loc.municipality, loc.district, loc.province].filter(Boolean).join(', ') || '—') + '</b></div><div><span>Investment</span><b>' + (b.investment ? O.fmt.nprShort(b.investment) : '—') + (b.foreignShare ? ' · ' + b.foreignShare + '% foreign' : '') + '</b></div>' +
      '<div><span>Case Manager</span><b>' + esc(d.cm ? d.cm.name : 'Not assigned') + '</b>' + (c.assignedAt ? '<em>since ' + O.fmt.date(c.assignedAt) + '</em>' : '') + '</div><div><span>Agencies involved</span><b>' + (agencies.map(function (x) { return O.agency(x).short; }).join(', ') || '—') + '</b></div><div><span>Stage</span><b>' + esc({ new: 'Proposed', setup: 'Setting up', construction: 'Under construction', operating: 'Operating' }[b.status] || b.status || '—') + '</b></div></div>');
    if (b.greenChannel && O.gateway && O.gateway.panel) out += '<div id="cv-gateways" class="cv-sec">' + O.gateway.panel(s, b.id, { viewer: viewer }) + '</div>';
    out += sec('apps', 'Applications and approvals', 'files', d.apps.length ? ui.table([{ key: 'id', label: 'Application', render: function (x) { return O.ui.rippleFor(x.id) + a(link(viewer, 'app', x.id), '<b>' + x.id + '</b>'); } }, { key: 's', label: 'Service', render: function (x) { return esc(O.service(x.serviceId).name); } },
      { key: 'o', label: 'Agency', render: function (x) { return esc(O.agency(x.agency).short); } }, { key: 'st', label: 'Status', render: function (x) { return ui.statusChip(x.status); } }, { key: 'd', label: 'Submitted', render: function (x) { return O.fmt.date(x.submittedAt); } },
      { key: 'by', label: 'Submitted by', render: function (x) { return x.submittedBy ? '<span class="text-xs">' + esc(x.submittedBy.byName || who(s, x.submittedBy.id)) + ' — ' + esc(x.submittedBy.mode || 'assisted') + '</span>' : '<span class="text-xs text-muted">Investor (online)</span>'; } }], d.apps) : none('No applications yet.'));
    out += sec('roadmap', 'Approval roadmap', 'route', d.plans.length ? '<div class="card-body">' + d.plans.map(function (p) {
      var items = E().plan ? E().plan(s, p.id).items : [];
      return '<div class="text-sm mb-2"><b>' + esc(p.id) + '</b> · ' + esc(p.title || '') + '</div><div class="cv-chips">' + items.map(function (i) { var st = E().planItemStatus(s, p, i).state; return '<span class="cv-chip ' + st + '">' + esc(O.service(i.svc).name) + ' — ' + ({ done: 'approved', active: 'applied', pending: 'pending' }[st] || st) + '</span>'; }).join('') + '</div>';
    }).join('') + '</div>' : none('No approval plan saved for this case.'));
    out += sec('pending', 'Pending actions', 'list-todo', pend.length ? ui.table([{ key: 'w', label: 'Action required', render: function (x) { return '<b>' + esc(x.what) + '</b>'; } }, { key: 'r', label: 'Responsible stakeholder', render: function (x) { return esc(x.who); } }, { key: 'd', label: 'Due', render: function (x) { return x.due ? O.fmt.date(String(x.due).slice(0, 10)) : '—'; } }], pend) : none('Nothing is pending.'), pend.length ? ui.chip(pend.length + ' pending', 'warn') : ui.chip('Up to date', 'ok'));
    out += sec('consult', 'Agency consultations', 'messages-square', d.cons.length ? ui.table([{ key: 'id', label: 'Consultation', render: function (x) { return a(link(viewer, 'consult', x.id), '<b>' + x.id + '</b>') + '<div class="text-xs text-muted">' + esc(x.subject || x.question || '') + '</div>'; } },
      { key: 'f', label: 'From → to', render: function (x) { return esc(O.agency(x.from).short + ' → ' + O.agency(x.to).short); } }, { key: 'a', label: 'Application', render: function (x) { return esc(x.appId); } }, { key: 'st', label: 'Status', render: function (x) { return ui.chip(x.status || (x.reply ? 'response submitted' : 'awaiting response'), x.reply ? 'ok' : 'warn'); } }, { key: 'd', label: 'Due', render: function (x) { return O.fmt.date(x.due); } }], d.cons) : none('No inter-agency consultations.'));
    var qs = []; d.apps.forEach(function (x) { (x.queries || []).forEach(function (q) { qs.push({ app: x, q: q }); }); });
    out += sec('queries', 'Clarifications', 'message-circle-question', qs.length ? '<div class="card-body col gap-2">' + qs.map(function (x) { return '<div class="cv-q"><div class="text-xs text-muted">' + esc(O.agency(x.app.agency).short) + ' · ' + esc(x.app.id) + ' · ' + O.fmt.dateTime(x.q.at) + '</div><div class="text-sm">' + esc(x.q.text) + '</div>' + (x.q.reply ? '<div class="text-sm cv-reply">' + icon('corner-down-right', 'ic-sm') + ' ' + esc(x.q.reply.text) + '<span class="text-xs text-muted"> — ' + (x.q.reply.onBehalf ? esc(x.q.reply.onBehalf.byName) + ' on behalf of ' + esc(x.q.reply.onBehalf.onBehalfName) : 'investor') + ', ' + O.fmt.dateTime(x.q.reply.at) + '</span></div>' : '<div class="text-xs" style="color:var(--warn)">Waiting for the investor\'s reply</div>') + '</div>'; }).join('') + '</div>' : none('No clarification requests.'));
    out += sec('inspections', 'Inspections', 'calendar-check', d.insp.length ? ui.table([{ key: 'id', label: 'Inspection', render: function (x) { return a(link(viewer, 'insp', x.id), '<b>' + x.id + '</b>'); } }, { key: 't', label: 'Type', render: function (x) { return esc(x.kind === 'joint' ? 'Joint' : x.kind === 'single' ? 'Single agency' : 'Request'); } },
      { key: 'ag', label: 'Agencies', render: function (x) { return esc((x.agencies || [x.agency]).filter(Boolean).map(function (y) { return O.agency(y).short; }).join(', ')); } }, { key: 'dt', label: 'Date', render: function (x) { return x.date ? O.fmt.date(x.date) + ' ' + esc(x.time || '') : x.by ? 'by ' + O.fmt.date(x.by) : '—'; } }, { key: 'st', label: 'Status', render: function (x) { return ui.chip(String(x.status).replace(/_/g, ' '), x.report ? 'ok' : 'info'); } },
      { key: 'o', label: 'Outcome', render: function (x) { return x.report ? esc(x.report.nonCompliance.length + ' corrective action(s)') : '—'; } }], d.insp) : none('No inspections.'));
    out += sec('grievances', 'Grievances', 'megaphone', d.griev.length ? ui.table([{ key: 'id', label: 'Grievance', render: function (x) { return a(link(viewer, 'griev', x.id), '<b>' + x.id + '</b>'); } }, { key: 'c', label: 'Category', render: function (x) { return esc(x.category); } }, { key: 'l', label: 'Level', render: function (x) { return 'L' + x.level; } }, { key: 'st', label: 'Status', render: function (x) { return ui.chip(String(x.status).replace(/_/g, ' '), /resolved|closed/.test(x.status) ? 'ok' : 'warn'); } }, { key: 'f', label: 'Filed', render: function (x) { return O.fmt.date(String(x.filedAt).slice(0, 10)) + (x.filedBy ? ' <span class="text-xs text-muted">by ' + esc(x.filedBy.byName) + '</span>' : ''); } }], d.griev) : none('No grievances.'));
    var offs = E().offline ? E().offline.forBiz(s, c.businessId) : [];
    out += sec('offline', 'Offline files (paper offices)', 'truck', offs.length ? ui.table([{ key: 'id', label: 'File', render: function (x) { return (viewer === 'cm' ? '<a href="#/cm/offline/' + x.id + '"><b>' + x.id + '</b></a>' : '<b>' + x.id + '</b>') + '<div class="text-xs text-muted">' + x.appId + '</div>'; } },
      { key: 's', label: 'Clearance', render: function (x) { return esc(O.service(x.serviceId).name); } }, { key: 'o', label: 'Current office', render: function (x) { var l = E().offline.leg(x); return esc(O.agency(l.office).short) + ' — ' + esc(l.act); } },
      { key: 'p', label: 'Step', render: function (x) { return Math.min(x.cur + 1, x.legs.length) + ' of ' + x.legs.length; } }, { key: 'i', label: 'No movement', render: function (x) { return x.status === 'closed' ? '—' : E().offline.idle(s, x) + ' days'; } },
      { key: 'st', label: 'Status', render: function (x) { return ui.chip(x.status, x.status === 'closed' ? 'ok' : 'info'); } }], offs) : none('No clearance of this case goes through a paper office.'));
    out += sec('aftercare', 'Aftercare', 'handshake', d.ac.length ? ui.table([{ key: 'id', label: 'Request', render: function (x) { return O.ui.rippleFor(x.id) + a(link(viewer, 'ac', x.id), '<b>' + x.id + '</b>') + '<div class="text-xs text-muted">' + esc(x.subject) + '</div>'; } }, { key: 'c', label: 'Class', render: function (x) { return esc(x.cls + ' · ' + x.cat); } },
      { key: 'as', label: 'Case Manager', render: function (x) { return esc(x.assignedTo ? who(s, x.assignedTo) : 'Not assigned'); } }, { key: 'st', label: 'Status', render: function (x) { return ui.chip(x.status, x.status === 'resolved' ? 'ok' : x.status === 'received' ? 'warn' : 'info'); } }, { key: 'd', label: 'Raised', render: function (x) { return O.fmt.date(x.at); } }], d.ac) : none('No aftercare requests.'));
    out += sec('payments', 'Payments', 'wallet', d.pays.length ? ui.table([{ key: 'id', label: 'Payment', render: function (x) { return a(link(viewer, 'pay', x.id), '<b>' + x.id + '</b>'); } }, { key: 'm', label: 'Method', render: function (x) { return esc(x.method); } }, { key: 'a', label: 'Amount', num: true, render: function (x) { return x.amount ? O.fmt.npr(x.amount) : 'No fee'; } }, { key: 'st', label: 'Status', render: function (x) { return ui.chip(x.status === 'success' ? 'Paid' : x.status, x.status === 'success' ? 'ok' : 'warn'); } }, { key: 'r', label: 'Reference', render: function (x) { return '<span class="text-xs">' + esc(x.ref || '') + '</span>'; } }, { key: 'd', label: 'Date', render: function (x) { return O.fmt.date(String(x.at).slice(0, 10)); } }], d.pays) : none('No payments.'));
    out += sec('documents', 'Documents', 'folder-lock', d.docs.length ? ui.table([{ key: 't', label: 'Document', render: function (x) { return '<b>' + esc(x.title) + '</b>'; } }, { key: 'n', label: 'Number', render: function (x) { return '<span class="text-xs">' + esc(x.number || '') + '</span>'; } }, { key: 'i', label: 'Issuer', render: function (x) { return '<span class="text-xs">' + esc(x.issuer || '') + '</span>'; } }, { key: 'd', label: 'Issued', render: function (x) { return x.issued ? O.fmt.date(x.issued) : '—'; } }, { key: 'e', label: 'Expiry', render: function (x) { return x.expiry ? O.fmt.date(x.expiry) : '—'; } }], d.docs.slice(0, 15)) + (d.docs.length > 15 ? '<div class="card-body text-xs text-muted">' + (d.docs.length - 15) + ' more' + (link(viewer, 'doc') ? ' · <a href="' + link(viewer, 'doc') + '">Open the Entity Locker</a>' : '') + '</div>' : '') : none('No documents.'));
    var open = d.apps.filter(function (x) { return O.workflow.isOpen(x.status) && x.clock; });
    out += sec('sla', 'SLA monitoring', 'timer', open.length ? ui.table([{ key: 'id', label: 'Application', render: function (x) { return '<b>' + x.id + '</b><div class="text-xs text-muted">' + esc(O.service(x.serviceId).name) + '</div>'; } }, { key: 'o', label: 'Agency', render: function (x) { return esc(O.agency(x.agency).short); } }, { key: 'c', label: 'Time clock', sort: false, render: function (x) { return ui.timeClock(x.clock, { compact: true }); } }], open) : none('No open applications on the clock.'));
    var ev = [];
    d.apps.forEach(function (x) { (x.timeline || []).forEach(function (t) { ev.push({ at: t.at, text: x.id + ' — ' + (t.note || O.workflow.status(t.status).label), by: t.by }); }); });
    d.griev.forEach(function (g) { (g.history || []).forEach(function (h) { ev.push({ at: h.at, text: g.id + ' — ' + h.text, by: h.by }); }); });
    d.ac.forEach(function (t) { (t.history || []).forEach(function (h) { ev.push({ at: h.at, text: t.id + ' — ' + h.text, by: h.by }); }); });
    d.insp.forEach(function (j) { (j.history || []).forEach(function (h) { ev.push({ at: h.at, text: j.id + ' — ' + h.text, by: h.by }); }); });
    ev.sort(function (x, y) { return x.at < y.at ? 1 : -1; });
    out += sec('timeline', 'Timeline', 'history', ev.length ? '<div class="card-body"><ul class="timeline">' + ev.slice(0, 30).map(function (e) { return '<li class="done"><span class="tl-dot"></span><div class="tl-title">' + esc(e.text) + '</div><div class="tl-meta">' + O.fmt.dateTime(e.at) + (e.by ? ' · ' + esc(who(s, e.by)) : '') + '</div></li>'; }).join('') + '</ul></div>' : none('No events yet.'));
    var aud = (s.audit || []).filter(function (x) { return x.target && (x.target === c.id || d.ids.indexOf(x.target) > -1); }).map(function (x) { return { at: x.at, by: x.by, text: x.action + (x.detail ? ' — ' + x.detail : '') + ' (' + x.target + ')' }; });
    var acts = d.log.map(function (l) { return { at: l.at, by: l.by, text: l.text, assisted: l.byRole === 'casemanager' }; }).concat(aud).sort(function (x, y) { return x.at < y.at ? 1 : -1; });
    out += sec('activity', 'Activity and audit log', 'scroll-text', acts.length ? ui.table([{ key: 'at', label: 'When', render: function (x) { return O.fmt.dateTime(x.at); } }, { key: 'by', label: 'Who', render: function (x) { return esc(who(s, x.by)) + (x.assisted ? ' <span class="tag">on behalf of the investor</span>' : ''); } }, { key: 't', label: 'What', render: function (x) { return esc(x.text); } }], acts.slice(0, 25)) : none('No recorded activity yet.'));
    return '<div class="cv">' + nav + '<div class="cv-body">' + out + '</div></div>';
  }
  /* smooth jump to a section (the hash is used by the router) */
  document.addEventListener('click', function (e) { var j = e.target.closest('[data-cv-jump]'); if (!j) return; e.preventDefault(); var el = document.getElementById('cv-' + j.getAttribute('data-cv-jump')); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); });

  O.caseView = { html: html, pending: pending, data: data, SECTIONS: SECTIONS };
})(window.OSSC);
