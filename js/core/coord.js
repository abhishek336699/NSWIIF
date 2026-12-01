/* =====================================================================
   Agency coordination workflows (brief 2 §13–14)
   1) Inter-agency consultation — the processing agency asks another
      participating agency for an opinion; the application never changes
      owner. Statuses: awaiting response → under review → (clarification
      requested ⇄ awaiting response) → response submitted → closed.
   2) Site inspections — single-agency or joint-agency.
      Responsibility: the processing agency raises the request (after its
      internal authorisation); the NSWIIF Manager APPROVES it; for a joint
      inspection the participating agencies acknowledge; the requesting
      agency schedules and coordinates; the agencies inspect and record
      findings; the NSWIIF Manager monitors.
      Statuses: pending_approval → approved → (joint: awaiting_confirmation
      → accepted) → proposed (investor to confirm, joint) / confirmed
      (= scheduled) → in_progress / pending_sync → reported (= completed);
      rescheduled and cancelled where applicable.
   ===================================================================== */
(function (O) {
  'use strict';
  var E = O.engine;
  function app(s, id) { return s.applications.find(function (a) { return a.id === id; }); }
  function biz(s, id) { return s.businesses.find(function (b) { return b.id === id; }) || {}; }
  function who() { return O.persona() || {}; }
  function caseId(s, bizId) { var c = E.caseOf && E.caseOf(s, bizId); return c ? c.id : null; }

  /* ================= Consultation ================= */
  var C_ST = { 'awaiting response': ['Awaiting response', 'warn'], 'under review': ['Under review', 'info'], 'clarification requested': ['Clarification requested', 'purple'], 'response submitted': ['Response submitted', 'ok'], closed: ['Closed', 'idle'] };
  function cstatus(c) { return c.status || (c.reply ? 'response submitted' : 'awaiting response'); }
  function chist(c, text, status) { c.status = status || c.status; (c.history = c.history || []).push({ at: O.store.now(), by: who().id, org: who().agency, status: c.status, text: text }); }
  E.consult = {
    ST: C_ST, status: cstatus,
    get: function (s, id) { return (s.consultations || []).find(function (c) { return c.id === id; }) || null; },
    raise: function (s, appId, d) {
      var a = app(s, appId), p = who();
      var c = { id: 'IC-' + String(2026) + '-' + String(100 + (s.consultations || []).length + 1).padStart(3, '0'), appId: appId, from: a.agency, to: d.to, subject: d.subject, question: d.details, docs: d.docs || [], priority: d.priority || 'Normal',
        due: d.due || O.clock.addWorkingDays(s.meta.today, 5), at: O.store.now(), by: p.id, reply: null, status: 'awaiting response', history: [] };
      chist(c, 'Raised by ' + O.agency(a.agency).short + ' (' + (p.name || '') + '): ' + d.subject, 'awaiting response');
      (s.consultations = s.consultations || []).unshift(c);
      if (a.status === 'scrutiny') O.workflow.transition(s, a, 'referred', { by: p.id, note: 'Consultation ' + c.id + ' sent to ' + O.agency(d.to).short + ' — ' + O.agency(a.agency).short + ' keeps the application and the decision' });
      else a.timeline.push({ at: O.store.now(), status: a.status, by: p.id, note: 'Consultation ' + c.id + ' sent to ' + O.agency(d.to).short });
      O.notify.add(s, { to: 'role:agency', org: d.to, type: 'info', title: 'Consultation request from ' + O.agency(a.agency).short, body: c.id + ' — ' + d.subject + ' (reply by ' + O.fmt.date(c.due) + ')', link: '#/M11-07?open=' + c.id, channels: ['app', 'email'] });
      if (E.logCase) E.logCase(s, caseId(s, a.businessId), O.agency(a.agency).short + ' consulted ' + O.agency(d.to).short + ' on ' + a.id + ' (' + c.id + ')');
      return c;
    },
    open: function (s, c) { if (cstatus(c) === 'awaiting response' && who().agency === c.to) chist(c, 'Opened by ' + O.agency(c.to).short, 'under review'); },
    reply: function (s, c, text, docs) {
      c.reply = text; c.replyDocs = docs || []; c.repliedAt = O.store.now(); c.repliedBy = who().id;
      chist(c, 'Response submitted by ' + O.agency(c.to).short, 'response submitted');
      var a = app(s, c.appId); if (a) a.timeline.push({ at: O.store.now(), status: a.status, by: who().id, note: 'Consultation response from ' + O.agency(c.to).short + ' (' + c.id + ')' });
      O.notify.add(s, { to: 'role:agency', org: c.from, type: 'info', title: 'Consultation response from ' + O.agency(c.to).short, body: c.id + ' — review it and continue processing ' + c.appId, link: '#/M11-07?open=' + c.id, channels: ['app'] });
    },
    askClarification: function (s, c, q) {
      (c.clarifications = c.clarifications || []).push({ q: q, at: O.store.now(), by: who().id });
      chist(c, O.agency(c.to).short + ' asked for clarification: ' + q, 'clarification requested');
      O.notify.add(s, { to: 'role:agency', org: c.from, type: 'info', title: 'Clarification requested on ' + c.id, body: q, link: '#/M11-07?open=' + c.id, channels: ['app'] });
    },
    clarify: function (s, c, ans) {
      var last = (c.clarifications || []).slice(-1)[0]; if (last) { last.a = ans; last.aAt = O.store.now(); }
      chist(c, O.agency(c.from).short + ' answered the clarification', 'awaiting response');
      O.notify.add(s, { to: 'role:agency', org: c.to, type: 'info', title: 'Clarification answered on ' + c.id, body: ans, link: '#/M11-07?open=' + c.id, channels: ['app'] });
    },
    close: function (s, c, note) {
      chist(c, 'Response reviewed and consultation closed by ' + O.agency(c.from).short + (note ? ': ' + note : ''), 'closed');
      var a = app(s, c.appId); if (a && a.status === 'referred') O.workflow.transition(s, a, 'scrutiny', { by: who().id, note: 'Consultation ' + c.id + ' closed — processing continues' });
    }
  };

  /* ================= Inspections ================= */
  var I_ST = { pending_approval: ['Pending approval', 'warn'], approved: ['Approved — to schedule', 'info'], awaiting_confirmation: ['Awaiting agency confirmation', 'warn'], accepted: ['Accepted — to schedule', 'info'], proposed: ['Proposed — investor to confirm', 'warn'],
    confirmed: ['Scheduled', 'ok'], rescheduled: ['Rescheduled', 'info'], in_progress: ['In progress', 'info'], pending_sync: ['In progress — awaiting sync', 'purple'], done: ['Completed', 'ok'], reported: ['Completed', 'ok'], cancelled: ['Cancelled', 'idle'],
    requested: ['Requested', 'idle'], combined: ['Combined', 'idle'] };
  function ihist(j, text, status) { if (status) j.status = status; (j.history = j.history || []).push({ at: O.store.now(), by: who().id, text: text }); }
  function checklist(agencies) { var c = {}; agencies.forEach(function (a) { c[a] = (E.CHECKLISTS[a] || ['Site matches the application', 'Required permits displayed', 'Safety measures in place']).map(function (q) { return { q: q, ans: null, comment: '' }; }); }); return c; }
  E.insp2 = {
    ST: I_ST,
    label: function (j) { return (I_ST[j.status] || [j.status, 'idle'])[0]; },
    kind: function (j) { return (I_ST[j.status] || [j.status, 'idle'])[1]; },
    /* Who must act next (shown in registers and the case overview) */
    next: function (s, j) {
      var st = j.status, req = O.agency(j.requestedBy || (j.agencies || [])[0]).short;
      if (st === 'pending_approval') return 'NSWIIF Manager — approve';
      if (st === 'awaiting_confirmation') return (j.agencies || []).filter(function (a) { return !(j.acks || {})[a]; }).map(function (a) { return O.agency(a).short; }).join(', ') + ' — acknowledge';
      if (st === 'approved' || st === 'accepted' || st === 'rescheduled') return req + ' — schedule';
      if (st === 'proposed') return 'Investor — confirm the slot';
      if (st === 'confirmed' || st === 'in_progress') return (j.agencies || []).map(function (a) { return O.agency(a).short; }).join(' + ') + ' — inspect';
      if (st === 'pending_sync') return 'Inspector — sync the app';
      return '—';
    },
    raise: function (s, a, d) {
      var p = who(), org = a.agency, b = biz(s, a.businessId), loc = b.location || {}, agencies = d.kind === 'joint' ? [org].concat((d.agencies || []).filter(function (x) { return x !== org; })) : [org];
      var j = { id: 'INSP-' + String(100 + (s.inspections || []).length + 1), kind: d.kind, appId: a.id, apps: [a.id], businessId: a.businessId, requestedBy: org, agencies: agencies, purpose: d.purpose, by: d.by,
        site: b.site || ((loc.municipality ? 'Ward ' + (loc.ward || '') + ', ' + loc.municipality + ', ' : '') + (loc.district || 'project site')), internalAuth: { by: d.internalBy || ('Approving authority, ' + O.agency(org).short), at: O.store.now() },
        status: 'pending_approval', acks: {}, inspectorId: 'u-desk', checklist: checklist(agencies), photos: [], signatures: {}, createdAt: O.store.now(), history: [] };
      ihist(j, (d.kind === 'joint' ? 'Joint-agency' : 'Single-agency') + ' inspection requested by ' + O.agency(org).short + ' (internally authorised by ' + j.internalAuth.by + ')' + (d.kind === 'joint' ? ' with ' + agencies.slice(1).map(function (x) { return O.agency(x).short; }).join(', ') : ''), 'pending_approval');
      (s.inspections = s.inspections || []).unshift(j);
      a.timeline.push({ at: O.store.now(), status: a.status, by: p.id, note: 'Site inspection requested (' + j.id + ', ' + (d.kind === 'joint' ? 'joint' : 'single agency') + ') — awaiting NSWIIF Manager approval' });
      O.notify.add(s, { to: 'role:manager', type: 'inspection', title: 'Inspection request to approve', body: j.id + ' — ' + O.agency(org).short + ', ' + (d.kind === 'joint' ? 'joint with ' + agencies.slice(1).map(function (x) { return O.agency(x).short; }).join(', ') : 'single agency') + ' — ' + b.name, link: '#/M12-01?open=' + j.id, channels: ['app'] });
      if (E.logCase) E.logCase(s, caseId(s, a.businessId), O.agency(org).short + ' requested a ' + d.kind + ' inspection (' + j.id + ')');
      return j;
    },
    approve: function (s, j) {
      if (j.kind === 'joint') {
        j.acks = {}; j.acks[j.requestedBy] = O.store.now();
        ihist(j, 'Approved by the NSWIIF Manager — participating agencies asked to acknowledge', 'awaiting_confirmation');
        j.agencies.forEach(function (a) { if (a !== j.requestedBy) O.notify.add(s, { to: 'role:agency', org: a, type: 'inspection', title: 'Joint inspection: confirm your participation', body: j.id + ' — requested by ' + O.agency(j.requestedBy).short + ' for ' + biz(s, j.businessId).name, link: '#/M12-01?open=' + j.id, channels: ['app'] }); });
      } else ihist(j, 'Approved by the NSWIIF Manager — ' + O.agency(j.requestedBy).short + ' to schedule it', 'approved');
      O.notify.add(s, { to: 'role:agency', org: j.requestedBy, type: 'inspection', title: 'Inspection request approved', body: j.id + (j.kind === 'joint' ? ' — waiting for the other agencies to confirm' : ' — schedule the visit'), link: '#/M12-01?open=' + j.id, channels: ['app'] });
    },
    cancel: function (s, j, why) { ihist(j, 'Cancelled by the NSWIIF Manager' + (why ? ': ' + why : ''), 'cancelled'); O.notify.add(s, { to: 'role:agency', org: j.requestedBy, type: 'inspection', title: 'Inspection request not approved', body: j.id + (why ? ' — ' + why : ''), link: '#/M12-01?open=' + j.id }); },
    ack: function (s, j, org) {
      j.acks = j.acks || {}; j.acks[org] = O.store.now();
      var all = j.agencies.every(function (a) { return j.acks[a]; });
      ihist(j, O.agency(org).short + ' acknowledged participation' + (all ? ' — all agencies confirmed' : ''), all ? 'accepted' : 'awaiting_confirmation');
      if (all) O.notify.add(s, { to: 'role:agency', org: j.requestedBy, type: 'inspection', title: 'All agencies confirmed ' + j.id, body: 'Schedule the joint visit.', link: '#/M12-01?open=' + j.id });
    },
    schedule: function (s, j, date, time) {
      j.date = date; j.time = time; var resched = !!j.scheduledOnce; j.scheduledOnce = true;
      if (j.kind === 'joint') {
        ihist(j, (resched ? 'Rescheduled' : 'Slot proposed') + ' by ' + O.agency(j.requestedBy).short + ': ' + O.fmt.date(date) + ' ' + time + ' — investor to confirm', 'proposed');
        var own = E.ownerOf && E.ownerOf(s, j.businessId); if (own) O.notify.add(s, { to: own.id, type: 'inspection', title: 'Joint inspection proposed', body: j.agencies.map(function (a) { return O.agency(a).short; }).join(', ') + ' will inspect together on ' + O.fmt.date(date) + ' at ' + time + '. Please confirm.', link: '#/inspection/' + j.id, channels: ['app', 'sms'] });
      } else {
        ihist(j, (resched ? 'Rescheduled' : 'Scheduled') + ' by ' + O.agency(j.requestedBy).short + ': ' + O.fmt.date(date) + ' ' + time, 'confirmed');
        var o2 = E.ownerOf && E.ownerOf(s, j.businessId); if (o2) O.notify.add(s, { to: o2.id, type: 'inspection', title: 'Site inspection scheduled', body: O.agency(j.requestedBy).short + ' will inspect on ' + O.fmt.date(date) + ' at ' + time + '.', link: '#/inspection/' + j.id, channels: ['app', 'sms'] });
      }
    },
    /* findings recorded on the web (single-agency) — same report as the iPhone app */
    record: function (s, j, outcome, notes) {
      Object.keys(j.checklist).forEach(function (a) { j.checklist[a].forEach(function (it, i) { it.ans = outcome === 'compliant' ? 'yes' : (i === 0 ? 'no' : 'yes'); if (i === 0 && outcome !== 'compliant') it.comment = notes || 'Not met at the time of the visit'; }); });
      j.submittedAt = O.store.now();
      ihist(j, 'Findings recorded by ' + (who().name || 'the inspector') + ' (' + O.agency(j.requestedBy).short + ')', 'done');
      E.generateReport(s, j);
    }
  };

  /* Pending actions: consultations and inspections (brief 2 §3) */
  if (O.tasks) {
    O.tasks.rule('agency', function (s, p) {
      var org = p.agency, out = [];
      (s.consultations || []).forEach(function (c) {
        var st = cstatus(c);
        if (c.from === org && st === 'clarification requested') out.push({ module: 'consult', ref: c.id, caseId: null, label: 'Clarify consultation ' + c.id + ' for ' + O.agency(c.to).short, href: '#/M11-07?open=' + c.id });
        if (c.from === org && st === 'response submitted') out.push({ module: 'consult', ref: c.id, caseId: null, label: 'Review the response to ' + c.id + ' and continue', href: '#/M11-07?open=' + c.id });
      });
      (s.inspections || []).forEach(function (j) {
        if (j.status === 'awaiting_confirmation' && j.agencies.indexOf(org) > -1 && !(j.acks || {})[org]) out.push({ module: 'inspections', ref: j.id, caseId: caseId(s, j.businessId), label: 'Confirm participation in joint inspection ' + j.id, href: '#/M12-01?open=' + j.id });
        if (j.requestedBy === org && ['approved', 'accepted', 'rescheduled'].indexOf(j.status) > -1) out.push({ module: 'inspections', ref: j.id, caseId: caseId(s, j.businessId), label: 'Schedule inspection ' + j.id, href: '#/M12-01?open=' + j.id });
        if (j.kind === 'single' && j.requestedBy === org && j.status === 'confirmed') out.push({ module: 'inspections', ref: j.id, caseId: caseId(s, j.businessId), label: 'Conduct inspection ' + j.id + ' and record the findings', href: '#/M12-01?open=' + j.id });
      });
      return out;
    });
  }
})(window.OSSC);
