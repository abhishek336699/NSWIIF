/* =====================================================================
   Domain engine, round 2: joint inspections (C), grievances with
   automatic escalation (D), renewals (E). Extends O.engine.
   All mutating functions run inside O.store.update(fn).
   ===================================================================== */
(function (O) {
  'use strict';
  var E = O.engine;

  function owners(s, bizId) { return s.users.filter(function (u) { return (u.businesses || []).indexOf(bizId) > -1; }); }
  function bizName(s, id) { return (s.businesses.find(function (b) { return b.id === id; }) || {}).name || ''; }

  /* ================= Joint inspections (M12) ================= */
  /* Inspection checklists — ASSUMED for the demonstration (no official checklists published; Labour Act 2074 ch.5, EPR 2077, IEA 2076) */
  E.CHECKLISTS = {
    DOLOS: ['Safety plan prepared and displayed', 'Workers use PPE (helmets, harnesses, boots)', 'Machines and moving parts guarded', 'Hazardous substances stored and labelled', 'First-aid station and trained first-aider on site', 'Accident register maintained', 'Working hours and minimum wage complied with', 'Workers registered with the Social Security Fund', 'Foreign workers hold valid work permits'],
    DOED:  ['Construction progress matches the licence schedule', 'Headworks and tunnel works follow safety rules', 'Environmental mitigation measures in place', 'Local people employed as committed', 'Compensation paid to affected households'],
    MOFE:  ['Conditions of the EIA/IEE approval complied with', 'Tree felling only as approved; compensatory plantation started', 'Spoil disposed of only at approved sites', 'Water quality monitored'],
    DOI:   ['Installed capacity matches the registered capacity', 'Installed machinery matches the approved list', 'Production records kept', 'Effluent treated before discharge (DoI wastewater notice)']
  };
  E.insp = function (s, id) { return s.inspections.find(function (i) { return i.id === id; }); };
  /* Inspections linked to an application (brief §4.2): requests made from the case and the joint visit they were combined into */
  E.inspectionsForApp = function (s, appId) {
    return (s.inspections || []).filter(function (i) { return i.fromApp === appId || (i.apps || []).indexOf(appId) > -1; });
  };
  /* Officer asks for a site inspection from the case view; the NSWIIF coordinator combines requests into one joint visit (M12-01) */
  E.requestInspection = function (s, app, purpose, byDate, by) {
    var b = s.businesses.find(function (x) { return x.id === app.businessId; }) || {}, loc = b.location || {};
    var r = { id: 'REQ-' + String(100 + s.inspections.length + Math.floor(Math.random() * 9)).padStart(4, '0'), kind: 'request', businessId: app.businessId, agency: app.agency,
      site: (b.site || (loc.municipality ? 'Ward ' + (loc.ward || '') + ', ' + loc.municipality + ', ' + loc.district : 'Project site')), purpose: purpose, by: byDate, status: 'requested', fromApp: app.id, requestedBy: by, at: O.store.now() };
    s.inspections.unshift(r);
    app.timeline.push({ at: O.store.now(), status: app.status, by: by, note: 'Site inspection requested (' + r.id + ') — ' + purpose });
    O.notify.add(s, { to: 'role:manager', type: 'inspection', title: 'Inspection requested', body: O.agency(app.agency).short + ' asks to inspect ' + (b.name || '') + ' by ' + O.fmt.date(byDate) + ' — combine with other requests', link: '#/M12-01', channels: ['app'] });
    return r;
  };

  /* Combine requests from several agencies into one joint slot */
  E.proposeJoint = function (s, reqIds, date, time, by) {
    var reqs = s.inspections.filter(function (i) { return reqIds.indexOf(i.id) > -1; });
    var j = { id: 'INSP-' + String(s.inspections.length + 101), kind: 'joint', businessId: reqs[0].businessId, site: reqs[0].site,
      agencies: reqs.map(function (r) { return r.agency; }), fromRequests: reqIds, apps: reqs.map(function (r) { return r.fromApp; }).filter(function (v, i, x) { return v && x.indexOf(v) === i; }), date: date, time: time, status: 'proposed', risk: 'Medium',
      inspectorId: 'u-desk', checklist: {}, photos: [], signatures: {}, createdAt: O.store.now(), history: [{ at: O.store.now(), by: by, text: 'Joint slot proposed combining ' + reqs.length + ' requests' }] };
    j.agencies.forEach(function (a) { j.checklist[a] = (E.CHECKLISTS[a] || []).map(function (q) { return { q: q, ans: null, comment: '' }; }); });
    reqs.forEach(function (r) { r.status = 'combined'; r.jointId = j.id; });
    s.inspections.unshift(j);
    owners(s, j.businessId).forEach(function (u) {
      O.notify.add(s, { to: u.id, type: 'inspection', title: 'Joint inspection proposed', body: j.agencies.map(function (a) { return O.agency(a).short; }).join(', ') + ' will inspect ' + bizName(s, j.businessId) + ' together on ' + O.fmt.date(date) + ' at ' + time + '. Please confirm.', link: '#/inspection/' + j.id });
    });
    return j;
  };
  E.confirmInspection = function (s, j, by, reschedule) {
    if (reschedule) { j.date = O.clock.addWorkingDays(j.date, 2); j.history.push({ at: O.store.now(), by: by, text: 'Investor asked to reschedule — new slot ' + O.fmt.date(j.date) }); }
    j.status = 'confirmed';
    j.history.push({ at: O.store.now(), by: by, text: 'Slot confirmed by the investor' });
    O.notify.add(s, { to: 'u-desk', type: 'inspection', title: 'Inspection confirmed', body: bizName(s, j.businessId) + ' — ' + O.fmt.date(j.date) + ' ' + j.time, link: 'mobile.html#/M12-03/' + j.id, channels: ['app'] });
    O.notify.add(s, { to: 'role:manager', type: 'inspection', title: 'Inspection confirmed', body: j.id + ' confirmed by the investor', link: '#/M12-01', channels: ['app'] });
  };
  E.addPhoto = function (s, j, caption) {
    var n = j.photos.length;
    j.photos.push({ id: O.uid('ph'), caption: caption, at: O.store.now(), lat: (27.9184 + n * 0.0007).toFixed(4), lng: (85.1527 + n * 0.0005).toFixed(4), hue: [205, 150, 30, 260][n % 4] });
  };
  /* Sign-off and (when online) sync → report within 48 h */
  E.submitInspection = function (s, j, offline) {
    j.status = offline ? 'pending_sync' : 'done';
    j.submittedAt = O.store.now();
    j.history.push({ at: O.store.now(), by: j.inspectorId, text: offline ? 'Signed off on site — saved on the device (offline)' : 'Signed off on site and synced' });
    if (!offline) E.generateReport(s, j);
  };
  E.syncInspection = function (s, j) { if (j.status === 'pending_sync') { j.status = 'done'; j.history.push({ at: O.store.now(), by: 'system', text: 'Synced from the inspection app' }); E.generateReport(s, j); } };
  E.generateReport = function (s, j) {
    var nc = [];
    Object.keys(j.checklist).forEach(function (a) {
      j.checklist[a].forEach(function (it) {
        if (it.ans === 'no') nc.push({ agency: a, item: it.q, comment: it.comment, action: 'Correct and send evidence (photo or document) through the NSWIIF', due: O.clock.addWorkingDays(s.meta.today, 15) });
      });
    });
    j.report = { at: O.store.now(), nonCompliance: nc, id: 'RPT-' + j.id.slice(5) };
    j.status = 'reported';
    /* The outcome goes back to every linked case (web case view, history) and its organisation */
    (j.apps || []).forEach(function (id) {
      var app = s.applications.find(function (x) { return x.id === id; }); if (!app) return;
      app.timeline.push({ at: O.store.now(), status: app.status, by: 'system', note: 'Joint inspection ' + j.id + ' reported (' + j.report.id + '): ' + (nc.length ? nc.length + ' corrective action' + (nc.length === 1 ? '' : 's') : 'no non-compliance found') });
      O.notify.add(s, { to: 'role:agency', org: app.agency, type: 'inspection', title: 'Inspection report received', body: app.id + ' — ' + j.report.id + (nc.length ? ': ' + nc.length + ' corrective action(s)' : ': compliant'), link: '#/M11-03/' + app.id, channels: ['app'] });
    });
    j.history.push({ at: O.store.now(), by: 'system', text: 'Report generated and shared with the investor (' + nc.length + ' corrective action' + (nc.length === 1 ? '' : 's') + ')' });
    owners(s, j.businessId).forEach(function (u) {
      O.notify.add(s, { to: u.id, type: 'inspection', title: 'Inspection report available', body: 'Joint inspection of ' + O.fmt.date(j.date) + ': ' + (nc.length ? nc.length + ' corrective action(s) due by ' + O.fmt.date(nc[0].due) : 'no non-compliance found') + '.', link: '#/M12-06/' + j.id });
    });
  };

  /* ================= Grievances (M13) — SoP Ch. 8 tiers ================= */
  E.GRIEVANCE_LEVELS = [
    null,
    { level: 1, body: 'Grievance Redressal Cell (NSWIIF)', role: 'manager', days: 5, kind: 'Routine' },
    { level: 2, body: 'NSWIIF Management Committee (IPF Joint Secretary)', role: 'manager', days: 15, kind: 'Complex' },
    { level: 3, body: 'Inter-Agency Coordination Committee (chaired by the IBN CEO)', role: 'manager', days: 30, kind: 'Critical' }
  ];
  E.raiseGrievance = function (s, user, g) {
    var L = E.GRIEVANCE_LEVELS[1];
    var actG = E.actingFor && E.actingFor(s, s.session.businessId), ownG = actG && E.ownerOf(s, s.session.businessId);
    var gr = Object.assign({ id: 'GRV-2026-' + String(310 + s.grievances.length), userId: (ownG || user).id, filedBy: actG || null, businessId: s.session.businessId, level: 1, status: 'received',
      filedAt: O.store.now(), deadline: O.clock.addWorkingDays(s.meta.today, L.days), ack: null, history: [], resolution: null, rating: null }, g);
    gr.history.push({ at: O.store.now(), level: 1, by: user.id, text: 'Grievance filed through the portal' });
    s.grievances.unshift(gr);
    O.notify.add(s, { to: user.id, type: 'grievance', title: 'Grievance received', body: gr.id + ' — acknowledged within 24 hours. Level 1: ' + L.body + ', resolve by ' + O.fmt.date(gr.deadline) + '.', link: '#/M13-03/' + gr.id });
    O.notify.add(s, { to: 'role:manager', type: 'grievance', title: 'New grievance', body: gr.id + ' — ' + gr.category, link: '#/M13-04?open=' + gr.id, channels: ['app'] });
    return gr;
  };
  E.grievanceAct = function (s, gr, act, by, note) {
    if (act === 'ack') { gr.status = 'in_review'; gr.ack = O.store.now(); gr.history.push({ at: O.store.now(), level: gr.level, by: by, text: 'Acknowledged and categorised' + (note ? ': ' + note : '') }); }
    if (act === 'note') gr.history.push({ at: O.store.now(), level: gr.level, by: by, text: note });
    if (act === 'escalate') E.escalateGrievance(s, gr, by, note || 'Escalated manually');
    if (act === 'resolve') {
      /* At level 2+ the NSWIIF Management Committee gets the stuck case cleared */
      var app = gr.appId && E.app(s, gr.appId);
      if (app && O.workflow.isOpen(app.status) && gr.level >= 2) E.approve(s, app, 'u-desk', 'Cleared after grievance ' + gr.id + ' was escalated');
      gr.status = 'resolved'; gr.resolution = { at: O.store.now(), by: by, note: note };
      gr.history.push({ at: O.store.now(), level: gr.level, by: by, text: 'Resolved: ' + note });
      O.notify.add(s, { to: gr.userId, type: 'grievance', title: 'Grievance resolved', body: gr.id + ': ' + note + ' Please rate the resolution.', link: '#/M13-05/' + gr.id });
    }
  };
  E.escalateGrievance = function (s, gr, by, why) {
    if (gr.level >= 3) return;
    gr.level += 1; gr.status = 'escalated';
    var L = E.GRIEVANCE_LEVELS[gr.level];
    gr.deadline = O.clock.addWorkingDays(s.meta.today, L.days);
    gr.history.push({ at: s.meta.today + 'T09:00', level: gr.level, by: by || 'system', text: (why || 'Not resolved within the deadline') + ' — moved to level ' + gr.level + ': ' + L.body });
    O.notify.add(s, { to: gr.userId, type: 'grievance', title: 'Grievance escalated to level ' + gr.level, body: gr.id + ' is now with the ' + L.body + '. New deadline ' + O.fmt.date(gr.deadline) + '.', link: '#/M13-03/' + gr.id });
    O.notify.add(s, { to: 'role:' + L.role, type: 'grievance', title: 'Escalated grievance (L' + gr.level + ')', body: gr.id + ' — ' + gr.category, link: '#/M13-04?open=' + gr.id, channels: ['app', 'email'] });
    O.notify.add(s, { to: 'role:manager', type: 'grievance', title: 'Escalated grievance (L' + gr.level + ')', body: gr.id + ' moved to level ' + gr.level, link: '#/M13-04?open=' + gr.id, channels: ['app'] });
  };
  /* Automatic escalation when demo time passes a deadline */
  O.onTimeTravel = O.onTimeTravel || [];
  O.onTimeTravel.push(function (s, before, after) {
    s.grievances.forEach(function (gr) {
      var guard = 0;
      while (['received', 'in_review', 'escalated', 'reopened'].indexOf(gr.status) > -1 && gr.level < 3 && O.parseDate(gr.deadline) <= O.parseDate(after) && guard++ < 3) {
        E.escalateGrievance(s, gr, 'system', 'Deadline ' + O.fmt.date(gr.deadline) + ' passed without resolution');
      }
    });
    /* Inspection reports: offline inspections sync when time moves on */
    s.inspections.forEach(function (j) { if (j.status === 'pending_sync') E.syncInspection(s, j); });
  });

  /* ================= Renewals (M14) ================= */
  E.startRenewal = function (s, doc, changes) {
    var d = E.newDraft(s, doc.businessId, ['DOI-RENEW'], 'renewal');
    d.renewalOf = doc.id; d.changes = changes || ''; d.signed = O.store.now(); d.signMethod = 'OTP';
    /* the previous licence and company documents travel with the renewal */
    d.docs['DOI-RENEW'] = s.documents.filter(function (x) { return x.businessId === doc.businessId && x.status !== 'superseded' && ['industry-reg', 'incorporation', 'pan', 'lease-deed'].indexOf(x.type) > -1; }).map(function (x) { return x.id; });
    return d;
  };
  /* When a renewal is approved, the new licence replaces the old one */
  var baseIssue = E.issueCertificate;
  E.issueCertificate = function (s, app) {
    var draft = app.bundle && E.draft(s, app.bundle);
    if (!draft || !draft.renewalOf) return baseIssue(s, app);
    var old = E.doc(s, draft.renewalOf);
    var doc = baseIssue(s, app);
    if (old) {
      doc.title = old.title; doc.type = old.type; doc.number = old.number + '/R' + (String(old.number).split('/R').length);
      var base = O.parseDate(old.expiry && O.parseDate(old.expiry) > O.parseDate(s.meta.today) ? old.expiry : s.meta.today);
      base.setFullYear(base.getFullYear() + 1); doc.expiry = O.isoDate(base); /* validity 1 year — assumed (no figure in SoP/annexes) */
      old.status = 'superseded'; old.replacedBy = doc.id;
      doc.replaces = old.id;
    }
    return doc;
  };

  /* Compliance calendar items for a business: renewals + periodic returns */
  E.complianceItems = function (s, bizId) {
    var today = O.parseDate(s.meta.today), items = [];
    s.documents.filter(function (d) { return d.businessId === bizId && d.expiry && d.status !== 'superseded'; }).forEach(function (d) {
      var days = Math.round((O.parseDate(d.expiry) - today) / 864e5);
      if (days < 400) items.push({ kind: 'renewal', title: 'Renew ' + d.title.toLowerCase(), date: d.expiry, docId: d.id, agency: d.issuer, days: days });
    });
    /* Periodic returns in the Nepali (BS) calendar — input compliance-items, 29 Nov 2026.
       Tax dates from secondary web sources (confirm with IRD); reporting dates from SoP ch.9 and the IBN Master Manual. */
    var ND = window.NepaliDate, rows = [];
    if (ND) {
      var nd = new ND(today), by = nd.getYear(), bm = nd.getMonth();
      var bs = function (yy, mm, dd) { while (mm > 11) { mm -= 12; yy++; } try { return O.isoDate(new ND(yy, mm, dd).toJsDate()); } catch (e) { return null; } };
      var fyEnd = bm >= 3 ? by + 1 : by; /* fiscal year ends in Ashad (month index 2) */
      rows = [
        ['VAT and TDS return (monthly)', bs(by, bm + 1, 25), 'Inland Revenue Department'], ['VAT and TDS return (monthly)', bs(by, bm + 2, 25), 'Inland Revenue Department'],
        ['Advance tax — 1st instalment (40%)', bs(by, 8, 29), 'Inland Revenue Department'], ['Advance tax — 2nd instalment (70%)', bs(by, 11, 29), 'Inland Revenue Department'], ['Advance tax — final instalment (100%)', bs(fyEnd, 2, 30), 'Inland Revenue Department'],
        ['Annual income tax return (extended deadline)', bs(by, 8, 29), 'Inland Revenue Department'], ['Annual general meeting (within 6 months of year end)', bs(by, 8, 29), 'Office of the Company Registrar'],
        ['Annual return to OCR (within 30 days of the AGM)', bs(by, 9, 29), 'Office of the Company Registrar'],
        ['Quarterly compliance report to the NSWIIF', bs(by, 9, 15), 'Invest Nepal'], ['Quarterly performance report (QPR) to IBN', bs(by, 9, 15), 'Invest Nepal'], ['NRB quarterly reporting', bs(by, 9, 15), 'Nepal Rastra Bank'],
        ['Annual project compliance report to IBN', bs(fyEnd, 5, 29), 'Invest Nepal']
      ];
    }
    rows.forEach(function (r) { var d = r[1]; if (d && O.parseDate(d) >= today) items.push({ kind: 'return', title: r[0], date: d, agency: r[2], days: Math.round((O.parseDate(d) - today) / 864e5) }); });
    s.inspections.filter(function (j) { return j.businessId === bizId && j.kind === 'joint' && j.status !== 'reported'; }).forEach(function (j) { items.push({ kind: 'inspection', title: 'Joint inspection (' + j.agencies.map(function (a) { return O.agency(a).short; }).join(', ') + ')', date: j.date, agency: 'NSWIIF', days: Math.round((O.parseDate(j.date) - today) / 864e5), inspId: j.id }); });
    return items.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  };

  /* Expiry alerts at 90 / 60 / 30 days when time moves on */
  O.onTimeTravel.push(function (s, before, after) {
    s.documents.forEach(function (d) {
      if (!d.expiry || d.status === 'superseded') return;
      [90, 60, 30].forEach(function (n) {
        var mark = O.isoDate(new Date(O.parseDate(d.expiry).getTime() - n * 864e5));
        if (mark > before && mark <= after) owners(s, d.businessId).forEach(function (u) { O.notify.add(s, { to: u.id, type: 'expiry', title: 'Licence expiring in ' + n + ' days', body: d.title + ' (' + d.number + ') expires on ' + O.fmt.date(d.expiry) + '.', link: '#/M14-01', at: after + 'T08:00' }); });
      });
    });
  });
})(window.OSSC);
