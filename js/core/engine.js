/* =====================================================================
   Domain engine: the "back office" of the demo.
   - KYA evaluation (rule-driven)
   - CAF drafts, fees, payment and submission (creates applications)
   - Officer actions: query, reply, recommend, approve/reject, certificates
   - AI scrutiny checks (explainable flags)
   - Simulated processing by agencies that have no persona in the demo
   All mutating functions take the state `s` and run inside O.store.update.
   ===================================================================== */
(function (O) {
  'use strict';
  var E = {};
  var USD_NPR = 133; // illustrative conversion for USD-denominated fees

  /* ---------- Helpers ---------- */
  E.nextAppId = function (s) {
    s.meta.seq = (s.meta.seq || 5000) + 1;
    return 'OSSC-' + O.parseDate(s.meta.today).getFullYear() + '-' + String(s.meta.seq).padStart(6, '0');
  };
  E.app = function (s, id) { return s.applications.find(function (a) { return a.id === id; }); };
  E.doc = function (s, id) { return s.documents.find(function (d) { return d.id === id; }); };
  E.appsFor = function (s, user) {
    if (!user) return [];
    return s.applications.filter(function (a) { return (user.businesses || []).indexOf(a.businessId) > -1; });
  };
  E.docsFor = function (s, bizId) { return s.documents.filter(function (d) { return d.businessId === bizId; }); };
  E.feeNpr = function (svc) {
    if (!svc || svc.fee == null) return 0;
    return svc.feeCurrency === 'USD' ? svc.fee * USD_NPR : svc.fee;
  };
  E.serviceDays = function (svc, a) {
    if (svc.id === 'LAND-LEASE' && a && a.land === 'lease_private') return 15;
    return svc.standard;
  };

  /* ---------- KYA ---------- */
  E.kya = function (a) {
    var items = [];
    var off = ((O.store.get().admin || {}).ruleOff) || []; /* rules switched off in M18-05 */
    O.data.KYA_RULES.forEach(function (r) {
      var svc = O.service(r.svc);
      if (!svc || off.indexOf(r.svc) > -1 || !r.when(a)) return;
      items.push({ svc: r.svc, service: svc, agency: O.agency(svc.agency), stage: svc.stage === 'aftercare' ? 'operation' : svc.stage,
        mandatory: r.mandatory, why: r.why(a), trigger: r.trigger, days: E.serviceDays(svc, a), fee: E.feeNpr(svc),
        depends: (O.data.KYA_DEPENDS[r.svc] || []).filter(function (d) { return O.data.KYA_RULES.some(function (x) { return x.svc === d && x.when(a); }); }) });
    });
    var order = ['setup', 'preconstruction', 'construction', 'operation'];
    var stages = order.map(function (st) {
      var list = items.filter(function (i) { return i.stage === st; });
      return { key: st, label: O.data.STAGES[st].label, items: list, days: list.reduce(function (m, i) { return Math.max(m, i.days); }, 0) };
    }).filter(function (st) { return st.items.length; });
    var totalDays = stages.reduce(function (n, st) { return n + st.days; }, 0);
    var totalFee = items.reduce(function (n, i) { return n + i.fee; }, 0);
    return { items: items, stages: stages, totalDays: totalDays, totalFee: totalFee,
      route: (a.investment || 0) > 6e9 || (a.sector === 'energy' && (a.capacityUnit || 'MW') === 'MW' && (a.capacity || 0) > 200) ? 'OIBN' : 'DOI', count: items.length,
      belowMinFdi: (a.investorType === 'foreign' || a.investorType === 'jv') && (a.investment || 0) > 0 && a.investment < 2e7 };
  };

  /* Save a KYA plan for a user (becomes the dashboard checklist) */
  E.savePlan = function (s, user, answers) {
    var r = E.kya(answers);
    var plan = { id: O.uid('plan'), userId: user.id, businessId: s.session.businessId, answers: O.clone(answers), createdAt: O.store.now(),
      title: (answers.activity || 'Project') + ' — ' + (answers.municipality || answers.district || answers.province || 'Nepal'),
      items: r.items.map(function (i) { return { svc: i.svc, stage: i.stage, mandatory: i.mandatory, why: i.why, depends: i.depends, days: i.days }; }) };
    s.kyaPlans = s.kyaPlans.filter(function (p) { return p.userId !== user.id; });
    s.kyaPlans.push(plan);
    return plan;
  };
  E.planFor = function (s, user) { return user && s.kyaPlans.find(function (p) { return p.userId === user.id; }); };
  /* Status of a plan item, looked up from the business's applications */
  E.planItemStatus = function (s, plan, item) {
    var app = s.applications.filter(function (a) { return a.businessId === plan.businessId && a.serviceId === item.svc; }).pop();
    if (app) return { state: app.status === 'approved' ? 'done' : 'active', app: app };
    var blocked = item.depends.some(function (d) {
      var dep = s.applications.find(function (a) { return a.businessId === plan.businessId && a.serviceId === d && a.status === 'approved'; });
      return !dep;
    });
    return { state: blocked ? 'locked' : 'ready' };
  };

  /* ---------- Fees ---------- */
  E.fees = function (serviceIds) {
    var lines = serviceIds.map(function (id) { var svc = O.service(id); return { svc: svc, agency: O.agency(svc.agency), amount: E.feeNpr(svc), todo: svc.feeTodo }; });
    var sub = lines.reduce(function (n, l) { return n + l.amount; }, 0);
    var charge = 0; // no OSSC e-service charge (none in the SoP; decision D3, 29 Nov 2026)
    return { lines: lines, subtotal: sub, charge: charge, tax: Math.round(charge * 0.13), total: sub + charge + Math.round(charge * 0.13) };
  };

  /* ---------- CAF drafts ---------- */
  E.newDraft = function (s, bizId, serviceIds, source) {
    var d = { id: 'CAF-' + String((s.meta.seq || 5000) + 1).padStart(6, '0') + '-' + Math.floor(Math.random() * 90 + 10),
      businessId: bizId, services: serviceIds.slice(), source: source || 'catalogue', data: {}, docs: {}, step: 'applicant',
      createdAt: O.store.now(), savedAt: O.store.now(), status: 'draft' };
    s.drafts = s.drafts || [];
    s.drafts.push(d);
    return d;
  };
  E.draft = function (s, id) { return (s.drafts || []).find(function (d) { return d.id === id; }); };

  /* Pay and submit a draft: one payment, one application per service */
  E.submitDraft = function (s, draft, method) {
    var f = E.fees(draft.services);
    var pay = { id: 'PAY-' + Date.now().toString().slice(-8), draftId: draft.id, businessId: draft.businessId, method: method,
      amount: f.total, lines: f.lines.map(function (l) { return { svc: l.svc.id, agency: l.agency.id, amount: l.amount }; }),
      status: 'success', at: O.store.now(), ref: 'CIPS-' + Math.floor(Math.random() * 900000 + 100000) };
    s.payments.unshift(pay);
    var user = O.persona();
    var created = draft.services.map(function (svcId) {
      var svc = O.service(svcId);
      var a = { id: E.nextAppId(s), businessId: draft.businessId, serviceId: svcId, agency: svc.agency, status: 'draft',
        submittedAt: s.meta.today, clock: { start: null, standard: svc.standard, pauses: [], stoppedAt: null },
        assignedTo: null, priority: 'normal', timeline: [], queries: [], flags: [], docs: (draft.docs[svcId] || []).slice(),
        form: O.clone(draft.data), bundle: draft.id, paymentId: pay.id };
      s.applications.unshift(a);
      O.workflow.transition(s, a, 'submitted', { by: user && user.id, note: 'Submitted through the OSSC single window; ' + (pay.amount ? 'fee paid (' + pay.ref + ')' : 'no fee payable') });
      O.notify.add(s, { to: 'role:agency', type: 'submitted', title: 'New application', body: a.id + ' — ' + svc.name, link: '#/M11-03/' + a.id, channels: ['app'] });
      return a;
    });
    draft.status = 'submitted'; draft.paymentId = pay.id; draft.appIds = created.map(function (a) { return a.id; });
    if (user) {
      if (pay.amount) O.notify.add(s, { to: user.id, type: 'payment', body: 'NPR ' + O.fmt.num(pay.amount) + ' received (' + pay.ref + '). E-receipt is in Payments.', link: '#/M8-04/' + pay.id });
      O.notify.add(s, { to: user.id, type: 'submitted', body: created.length + ' applications sent to ' + created.map(function (a) { return O.agency(a.agency).short; }).join(', ') + '.', link: '#/M9-02' });
    }
    return { payment: pay, apps: created };
  };

  /* ---------- Officer actions ---------- */
  E.raiseQuery = function (s, app, text, dueDays, by) {
    var due = O.clock.addWorkingDays(s.meta.today, dueDays || 7);
    app.queries.push({ id: O.uid('q'), round: app.queries.length + 1, text: text, by: by, at: O.store.now(), due: due, reply: null });
    O.workflow.transition(s, app, 'query', { by: by, reason: 'Query raised — waiting for investor', note: 'Query raised; reply due ' + O.fmt.date(due) });
    var owners = s.users.filter(function (u) { return (u.businesses || []).indexOf(app.businessId) > -1; });
    owners.forEach(function (u) {
      O.notify.add(s, { to: u.id, type: 'query', body: app.id + ' — ' + O.service(app.serviceId).name + '. Reply by ' + O.fmt.date(due) + '. The time clock is paused until you reply.', link: '#/M10-02/' + app.id });
    });
  };

  E.replyQuery = function (s, app, text, docIds, by) {
    var q = app.queries[app.queries.length - 1];
    if (!q) return;
    q.reply = { text: text, docs: docIds || [], by: by, at: O.store.now() };
    /* attached documents replace older documents of the same type in the case */
    (docIds || []).forEach(function (id) {
      var d = E.doc(s, id);
      if (!d) return;
      app.docs = app.docs.filter(function (x) { var o = E.doc(s, x); return !(o && o.type && o.type === d.type); });
      app.docs.push(id);
      d.usedIn = (d.usedIn || []).concat([app.id]);
    });
    O.workflow.transition(s, app, 'replied', { by: by, note: 'Investor replied' + ((docIds || []).length ? ' with ' + docIds.length + ' document(s)' : '') });
    O.notify.add(s, { to: 'role:agency', type: 'reply', body: app.id + ' — reply received; clock restarted.', link: '#/M11-03/' + app.id, channels: ['app'] });
  };

  E.recommend = function (s, app, note, by) {
    if (app.status === 'replied' || app.status === 'submitted') O.workflow.transition(s, app, 'scrutiny', { by: by, note: 'Scrutiny completed' });
    app.recommendation = { decision: 'approve', note: note, by: by, at: O.store.now() };
    app.timeline.push({ at: O.store.now(), status: app.status, by: by, note: 'Recommended for approval — sent to the approving authority' });
    O.notify.add(s, { to: 'role:approver', type: 'info', title: 'Decision needed', body: app.id + ' — ' + O.service(app.serviceId).name + ' recommended for approval.', link: 'tablet.html#/decide/' + app.id, channels: ['app'] });
  };

  E.approve = function (s, app, by, note) {
    if (app.status === 'replied' || app.status === 'submitted' || app.status === 'query') O.workflow.transition(s, app, 'scrutiny', { by: by });
    O.workflow.transition(s, app, 'approved', { by: by, note: note || 'Approved and digitally signed' });
    var doc = E.issueCertificate(s, app);
    var owners = s.users.filter(function (u) { return (u.businesses || []).indexOf(app.businessId) > -1; });
    owners.forEach(function (u) {
      O.notify.add(s, { to: u.id, type: 'approved', body: O.service(app.serviceId).output + ' (' + doc.number + ') is now in your Entity Locker.', link: '#/M6-02/' + doc.id });
    });
    return doc;
  };

  E.reject = function (s, app, by, reason) {
    O.workflow.transition(s, app, 'rejected', { by: by, note: reason });
    app.decision = { result: 'rejected', reason: reason };
    s.users.filter(function (u) { return (u.businesses || []).indexOf(app.businessId) > -1; }).forEach(function (u) {
      O.notify.add(s, { to: u.id, type: 'rejected', body: app.id + ': ' + reason + '. You can appeal within 35 days.', link: '#/M9-03/' + app.id });
    });
  };

  var CERT_PREFIX = { 'OCR-REG': 'REG', 'IRD-PAN': 'PAN', 'DOI-FDI': 'FDI', 'DOI-IND': 'IND', 'NRB-FDI': 'NRB', 'DOT-HOTEL': 'HTL' };
  E.issueCertificate = function (s, app) {
    var svc = O.service(app.serviceId), biz = s.businesses.find(function (b) { return b.id === app.businessId; });
    var num;
    if (app.serviceId === 'OCR-REG') num = (210000 + Math.floor(Math.random() * 9000)) + '/083/084';
    else if (app.serviceId === 'IRD-PAN') num = '61' + Math.floor(Math.random() * 9000000 + 1000000);
    else num = (CERT_PREFIX[app.serviceId] || app.agency) + '-2083-' + Math.floor(Math.random() * 9000 + 1000);
    var doc = { id: O.uid('d'), businessId: app.businessId, type: 'cert-' + app.serviceId, title: svc.output.replace(/\s*\(.*\)$/, ''), issuer: O.agency(app.agency).name,
      number: num, issued: s.meta.today, expiry: /renew|licence|permit|visa/i.test(svc.output) ? O.isoDate(new Date(O.parseDate(s.meta.today).setFullYear(O.parseDate(s.meta.today).getFullYear() + 1))) : null,
      status: 'issued', kind: 'issued', appId: app.id, qr: true, usedIn: [] };
    s.documents.unshift(doc);
    app.outputDocId = doc.id;
    if (biz) {
      if (app.serviceId === 'OCR-REG') { biz.companyNo = num; biz.status = 'registered'; biz.completeness = Math.max(biz.completeness, 60); }
      if (app.serviceId === 'IRD-PAN') { biz.pan = num; biz.completeness = Math.max(biz.completeness, 70); }
      if (app.serviceId === 'DOI-IND') { biz.industryRegNo = num; }
      biz.licences = (biz.licences || []).concat([{ docId: doc.id, title: doc.title, number: num }]);
    }
    return doc;
  };

  /* ---------- AI scrutiny (explainable, rule + document checks) ---------- */
  E.scrutiny = function (s, app) {
    var today = O.parseDate(s.meta.today), flags = [], passes = [];
    var docs = (app.docs || []).map(function (id) { return E.doc(s, id); }).filter(Boolean);
    var svc = O.service(app.serviceId);
    // 1. required documents
    var req = svc.docs || [];
    if (req.length) {
      var missing = Math.max(0, req.length - docs.length);
      if (missing > 0) flags.push({ kind: 'missing', sev: 'warn', title: missing + ' required document(s) not attached', why: 'The checklist for ' + svc.name + ' lists ' + req.length + ' documents; ' + docs.length + ' are attached.', query: 'Please upload the remaining required documents listed in the checklist.' });
      else passes.push('All ' + req.length + ' required documents attached');
    }
    // 2. expired documents
    docs.forEach(function (d) {
      if (d.expiry && O.parseDate(d.expiry) < today) {
        flags.push({ kind: 'expired', sev: 'bad', docId: d.id, title: d.title + ' has expired', why: 'Expiry date ' + O.fmt.date(d.expiry) + ' is before today (' + O.fmt.date(s.meta.today) + '). Source: document metadata, page 1.', query: 'The ' + d.title.toLowerCase() + ' (No. ' + d.number + ') expired on ' + O.fmt.date(d.expiry) + '. Please upload a valid, registered copy.' });
      }
    });
    // 3. cross-document consistency (capital, name)
    var withCap = docs.filter(function (d) { return d.fields && d.fields.capital; });
    if (withCap.length > 1) {
      var vals = withCap.map(function (d) { return d.fields.capital; });
      var differs = vals.some(function (v) { return v !== vals[0]; });
      if (differs) flags.push({ kind: 'mismatch', sev: 'bad', docIds: withCap.map(function (d) { return d.id; }), title: 'Capital differs between documents',
        why: withCap.map(function (d) { return d.title + ': ' + O.fmt.nprShort(d.fields.capital) + (d.fields.capitalPage ? ' (p. ' + d.fields.capitalPage + ')' : ''); }).join(' · '),
        query: 'The capital stated in the ' + withCap.map(function (d) { return d.title; }).join(' and the ') + ' is not the same (' + withCap.map(function (d) { return O.fmt.nprShort(d.fields.capital); }).join(' vs ') + '). Please confirm the correct figure and upload a corrected document.' });
      else passes.push('Capital consistent across ' + withCap.length + ' documents (' + O.fmt.nprShort(vals[0]) + ')');
    }
    var names = docs.filter(function (d) { return d.fields && d.fields.name; }).map(function (d) { return d.fields.name; });
    if (names.length > 1 && names.every(function (n) { return n === names[0]; })) passes.push('Company name matches on ' + names.length + ' documents');
    // 4. rules and limits
    var biz = s.businesses.find(function (b) { return b.id === app.businessId; });
    if (biz) {
      if (biz.investment > 6e9) passes.push('Investment ' + O.fmt.nprShort(biz.investment) + ' — within OIBN OSSC jurisdiction (> NPR 6 bn)');
      if (biz.companyNo) passes.push('Company ' + biz.companyNo + ' verified with CAMIS (OCR)');
      if (biz.pan) passes.push('PAN ' + biz.pan + ' active (IRD)');
    }
    return { flags: flags, passes: passes, docs: docs };
  };

  /* One consolidated query drafted from the flags (M11-05) */
  E.suggestQuery = function (flags) {
    if (!flags.length) return '';
    return 'Dear applicant,\n\nWhile checking your application we found the following. Please address all points together in one reply:\n\n' +
      flags.map(function (f, i) { return (i + 1) + '. ' + f.query; }).join('\n') +
      '\n\nThe time clock is paused until we receive your reply.\n\nDesk Officer, Department of Industry (through the OSSC)';
  };

  /* ---------- Simulated processing by agencies without a demo persona ---------- */
  E.autoProcess = function (s) {
    var done = [];
    s.applications.forEach(function (a) {
      if (!O.workflow.isOpen(a.status) || a.agency === 'DOI' && a.businessId !== 'b-avr') return;
      if (a.businessId === 'b-avr' && a.serviceId === 'DOI-FDI') {
        if (a.status === 'submitted') { O.workflow.transition(s, a, 'scrutiny', { by: 'system', note: 'Picked up by Desk Officer, DoI' }); done.push(a.id + ' under scrutiny'); return; }
        if (a.status === 'scrutiny' && !a.queries.length) {
          E.raiseQuery(s, a, 'Please upload the joint venture (shareholders\') agreement signed by both the foreign and Nepali partners, showing the 60:40 shareholding.', 7, 'u-desk');
          done.push(a.id + ' query raised'); return;
        }
        if (a.status === 'replied') { E.approve(s, a, 'u-approver'); done.push(a.id + ' approved'); }
        return;
      }
      if (a.businessId !== 'b-avr') return; // keep journey B / other seeded cases for the officer
      if (a.status === 'submitted') { O.workflow.transition(s, a, 'scrutiny', { by: 'system', note: 'Picked up by the agency desk' }); done.push(a.id + ' under scrutiny'); }
      else if (a.status === 'scrutiny' || a.status === 'replied') { E.approve(s, a, 'system', 'Approved by ' + O.agency(a.agency).short + ' (system-to-system)'); done.push(a.id + ' approved'); }
    });
    return done;
  };

  O.engine = E;
})(window.OSSC);
