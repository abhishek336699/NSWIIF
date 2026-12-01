/* =====================================================================
   Offline coordination (hydropower journey, Dec 2026)
   Many offices still work on paper or in person (Key Findings deck,
   slides 38, 41, 51). The investor applies ONLINE at the NSWIIF for every
   clearance; for a paper or in-person channel the case's Case Manager
   carries the file to the office, records each step and brings the
   decision back into the Entity Locker.
   s.offline = [{ id, kind: 'clearance'|'copies', appId, serviceId, businessId, caseId,
                  legs: [{ office, act, kind, status: pending|delivered|done, method, diaryNo, deliveredAt, outcome, ref, doneAt }],
                  cur, status: prepared|in progress|decision received|closed, createdAt, closedAt, docId, issueId, history: [] }]
   ===================================================================== */
(function (O) {
  'use strict';
  var E = O.engine;
  var STATUS = ['prepared', 'in progress', 'decision received', 'closed'];
  var KIND = { submit: 'Submission', hearing: 'Public hearing', visit: 'Site visit / survey', committee: 'Committee meeting', consent: 'Consent / recommendation', lookup: 'Regulator concurrence', decision: 'Decision', copies: 'Hard copies' };
  function list(s) { return (s.offline = s.offline || []); }
  function get(s, id) { return list(s).find(function (f) { return f.id === id; }) || null; }
  function office(id) { return O.agency(id); }
  function nextId(s) { return 'OFF-2026-' + String(list(s).length + 1).padStart(3, '0'); }
  function log(s, f, text, extra) {
    var p = O.persona() || {};
    (f.history = f.history || []).push(Object.assign({ at: O.store.now(), by: p.id, byRole: p.role, text: text }, extra || {}));
    if (f.caseId) E.logCase(s, f.caseId, f.id + ' (' + O.service(f.serviceId).name + '): ' + text, { ref: f.id });
  }
  function owner(s, f) { return E.ownerOf(s, f.businessId); }
  function cmOf(s, f) { var c = E.caseOf(s, f.businessId); return c && c.caseManagerId; }

  E.offline = {
    STATUS: STATUS, KIND: KIND, list: list, get: get,
    forApp: function (s, appId, kind) { return list(s).filter(function (f) { return f.appId === appId && (!kind || f.kind === kind); }); },
    forBiz: function (s, bizId) { return list(s).filter(function (f) { return f.businessId === bizId; }); },
    leg: function (f) { return f.legs[Math.min(f.cur, f.legs.length - 1)]; },
    /* Create the file when the investor submits a paper-channel clearance (or the 3 hard copies of a portal application) */
    create: function (s, app, kind) {
      var svc = O.service(app.serviceId), c = E.caseOf(s, app.businessId);
      var legs = kind === 'copies' ? [{ office: app.agency === 'DOED' ? 'DOED-PAPER' : app.agency, act: 'Deliver ' + (svc.copies || 3) + ' signed hard copies of ' + app.id, kind: 'copies' }] : (svc.legs || [{ office: app.agency, act: 'Submit the paper file', kind: 'decision' }]);
      var f = { id: nextId(s), kind: kind || 'clearance', appId: app.id, serviceId: app.serviceId, businessId: app.businessId, caseId: c ? c.id : null, cur: 0, status: 'prepared', createdAt: O.store.now(),
        legs: legs.map(function (l) { return Object.assign({ status: 'pending' }, l); }), history: [] };
      list(s).push(f);
      log(s, f, kind === 'copies' ? 'Hard copies to deliver to ' + office(f.legs[0].office).short : 'Paper file opened — ' + f.legs.length + ' office step(s): ' + f.legs.map(function (l) { return office(l.office).short; }).join(' → '));
      var cm = cmOf(s, f);
      if (cm) O.notify.add(s, { to: cm, type: 'info', title: kind === 'copies' ? 'Hard copies to deliver' : 'New offline file to coordinate', body: f.id + ' — ' + svc.name + ' (' + office(f.legs[0].office).short + ')', link: '#/cm/offline/' + f.id, channels: ['app'] });
      return f;
    },
    /* The Case Manager delivers the file (hand delivery or courier) and records the office's diary number */
    deliver: function (s, id, o) {
      var f = get(s, id), l = E.offline.leg(f), a = E.app(s, f.appId); o = o || {};
      l.status = 'delivered'; l.method = o.method || 'Hand delivery'; l.diaryNo = o.diaryNo || ('DN-' + Math.floor(Math.random() * 90000 + 10000)); l.deliveredAt = o.date || s.meta.today;
      f.status = 'in progress';
      log(s, f, 'Delivered to ' + office(l.office).name + ' (' + l.method.toLowerCase() + ', diary no. ' + l.diaryNo + ')');
      if (f.kind === 'clearance' && a && a.status === 'submitted') O.workflow.transition(s, a, 'scrutiny', { by: (O.persona() || {}).id, note: 'Paper file received by ' + office(l.office).short + ', diary no. ' + l.diaryNo });
      else if (f.kind === 'clearance' && a) a.timeline.push({ at: O.store.now(), status: a.status, by: (O.persona() || {}).id, note: 'Paper file delivered to ' + office(l.office).short + ', diary no. ' + l.diaryNo });
      var own = owner(s, f); if (own && f.kind === 'clearance') O.notify.add(s, { to: own.id, type: 'info', title: 'Your case manager delivered your file', body: O.service(f.serviceId).name + ': delivered to ' + office(l.office).short + ' (diary no. ' + l.diaryNo + ').', link: '#/M9-03/' + f.appId });
    },
    /* The office acts: hearing held, survey done, committee met, consent given or decision made */
    outcome: function (s, id, o) {
      var f = get(s, id), l = E.offline.leg(f), a = E.app(s, f.appId); o = o || {};
      if (l.status === 'pending') E.offline.deliver(s, id, {});
      l.status = 'done'; l.outcome = o.text || (KIND[l.kind] + ' completed'); l.ref = o.ref || ''; l.doneAt = o.date || s.meta.today;
      log(s, f, office(l.office).short + ': ' + l.act + ' — ' + l.outcome + (l.ref ? ' (ref. ' + l.ref + ')' : ''));
      if (f.kind === 'clearance' && a) a.timeline.push({ at: O.store.now(), status: a.status, by: (O.persona() || {}).id, note: office(l.office).short + ' — ' + l.act + ': ' + l.outcome });
      if (f.cur < f.legs.length - 1) f.cur++;
      else f.status = f.kind === 'copies' ? 'closed' : 'decision received';
      if (f.status === 'closed') f.closedAt = O.store.now();
    },
    /* The decision is scanned into the investor's Entity Locker; the application closes as approved */
    close: function (s, id) {
      var f = get(s, id), a = E.app(s, f.appId), p = O.persona() || {};
      if (f.kind === 'clearance' && a && O.workflow.isOpen(a.status)) {
        var doc = E.approve(s, a, p.id, 'Decision of ' + office(E.offline.leg(f).office).name + ' recorded by the Case Manager (ref. ' + (E.offline.leg(f).ref || '—') + ')');
        doc.kind = 'office'; doc.issuer = office(E.offline.leg(f).office).name; doc.number = E.offline.leg(f).ref || doc.number; doc.offlineFile = f.id; f.docId = doc.id;
      }
      f.status = 'closed'; f.closedAt = O.store.now();
      log(s, f, 'Decision scanned into the Entity Locker; file closed');
    },
    /* A stalled file goes to the escalation ladder (Annex 6: Case Manager 3 days → focal point 5 → NSWIIF Head 7 → ICC/CEO 10) */
    raiseIssue: function (s, id, note) {
      var f = get(s, id), l = E.offline.leg(f), st = O.pm && O.pm.state(s); if (!st) return null;
      var prj = O.pm.list(s).find(function (p) { return p.biz === f.businessId; });
      var iss = { id: 'IS-4' + String(100 + st.issues.length), project: prj ? prj.id : null, biz: f.businessId, title: O.service(f.serviceId).name + ' stalled at ' + office(l.office).short, agency: l.office, level: 1, originLevel: 1, raised: s.meta.today, impact: note || ('No movement on paper file ' + f.id + ' since ' + O.fmt.date(String(l.deliveredAt || f.createdAt).slice(0, 10))), status: 'open', source: 'offline', offlineId: f.id };
      st.issues.push(iss); f.issueId = iss.id;
      log(s, f, 'Raised as issue ' + iss.id + ' (L1 — Case Manager): ' + iss.impact);
      return iss;
    },
    /* Days since the last movement on the file */
    idle: function (s, f) {
      var last = f.history.length ? String(f.history[f.history.length - 1].at).slice(0, 10) : String(f.createdAt).slice(0, 10);
      return O.clock.workingDaysBetween(last, s.meta.today);
    }
  };

  /* Submitting a paper-channel clearance opens the Case Manager's file; a "portal + copies" one adds a copies task */
  var submit = E.submitDraft;
  E.submitDraft = function (s, draft, method) {
    var r = submit.apply(this, arguments);
    (r.apps || []).forEach(function (a) {
      var svc = O.service(a.serviceId); if (!svc) return;
      if (svc.channel === 'offline') { a.offline = true; a.assignedTo = null; E.offline.create(s, a, 'clearance'); }
      else if (svc.copies) E.offline.create(s, a, 'copies');
    });
    return r;
  };

  /* Pending actions: the Case Manager moves every open file; the investor sees nothing to do */
  if (O.tasks) O.tasks.rule('casemanager', function (s, p) {
    var mine = E.casesFor(s, p).map(function (c) { return c.id; });
    return list(s).filter(function (f) { return f.status !== 'closed' && mine.indexOf(f.caseId) > -1; }).map(function (f) {
      var l = E.offline.leg(f);
      return { module: 'offline', ref: f.id, caseId: f.caseId, label: f.status === 'decision received' ? 'Upload the decision on ' + f.id + ' to the Entity Locker' : (l.status === 'pending' ? 'Deliver ' + f.id + ' to ' : 'Record the outcome from ') + office(l.office).short, href: '#/cm/offline/' + f.id };
    });
  });
})(window.OSSC);
