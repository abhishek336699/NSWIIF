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
    return 'NSWIIF-' + O.parseDate(s.meta.today).getFullYear() + '-' + String(s.meta.seq).padStart(6, '0');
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

  /* ---------- Sector (brief §4.1): one master list; each application is linked to a sector ---------- */
  O.sectors = function (all) { return (O.data.SECTORS || []).filter(function (x) { return all || x.active !== false; }); };

  /* ---------- Master data edited by the administrator (M18-09, brief §6.2) ----------
     s.meta.master = { sectors: [...], provinces: {prov: [districts]}, units: [[unit, use]], fees: {serviceId: amount} }
     Applied in place to O.data / the catalogue, so every picker and lookup uses the saved values.
     Deactivated sectors stay in the list (old records keep their label) but pickers leave them out. */
  var BASE = null;
  function applyMaster(s) {
    if (!O.data || !O.data.SECTORS) return;
    if (!BASE) BASE = { sectors: O.clone(O.data.SECTORS), provinces: O.clone(O.data.PROVINCES || {}), units: O.clone(O.data.UNITS || []), fees: {} };
    var m = (s && s.meta && s.meta.master) || {};
    var sec = m.sectors || BASE.sectors;
    O.data.SECTORS.length = 0; sec.forEach(function (x) { O.data.SECTORS.push(O.clone(x)); });
    var pv = m.provinces || BASE.provinces;
    if (O.data.PROVINCES) { Object.keys(O.data.PROVINCES).forEach(function (k) { if (!pv[k]) delete O.data.PROVINCES[k]; }); Object.keys(pv).forEach(function (k) { O.data.PROVINCES[k] = pv[k].slice(); }); }
    O.data.UNITS = O.clone(m.units || BASE.units);
    var fees = m.fees || {};
    (O.data.services || []).forEach(function (svc) {
      if (!(svc.id in BASE.fees)) BASE.fees[svc.id] = svc.fee;
      svc.fee = svc.id in fees ? fees[svc.id] : BASE.fees[svc.id];
    });
  }
  E.applyMaster = applyMaster;

  /* ---------- Required Document Master (brief 2 §22): reusable supporting-document definitions ----------
     s.meta.master.documents = [{ id, code, name, category, description, formats, maxMb, validity, status }]
     The code is the stable reference used by service forms and applications (never deleted, only deactivated). */
  function docCat(t) {
    return /passport|citizen|kyc|photo|identity/.test(t) ? 'Identity' : /incorporation|moa|aoa|pan|vat|board|share|registration|-reg|licen|certificate|jv-|power-of|recommendation|permit/.test(t) ? 'Business'
      : /financ|bank|audit|tax|fee|loan|remit|budget|invest|fund|valuation/.test(t) ? 'Financial' : /report|design|technical|eia|iee|emp|study|plan|map|survey|equipment|tor|scheme|grid|spectrum|frequency|packing|drawing/.test(t) ? 'Technical' : 'Other';
  }
  var DOC_BASE = null;
  function baseDocs() {
    if (!DOC_BASE) DOC_BASE = O.clone((O.data && O.data.CAF_DOCS) || {});
    return Object.keys(DOC_BASE).map(function (code, i) {
      var name = DOC_BASE[code];
      return { id: 'DOC-' + String(i + 1).padStart(3, '0'), code: code, name: name, category: docCat(code), description: 'A clear, complete scan of the ' + name.charAt(0).toLowerCase() + name.slice(1) + '.', formats: 'PDF, JPG, PNG', maxMb: 10,
        validity: /passport|lease|permit|licen|clearance|insurance|visa/.test(code) ? 'Must be valid on the date of submission' : '', status: 'Active' };
    });
  }
  O.docMaster = function (all) {
    var st = O.store.peek(), m = st && st.meta && st.meta.master && st.meta.master.documents, l = m || baseDocs();
    return all ? l : l.filter(function (d) { return d.status !== 'Inactive'; });
  };
  O.docByCode = function (code) { return O.docMaster(true).find(function (d) { return d.code === code; }) || null; };
  E.docMasterBase = baseDocs;
  /* Names in the master are the names shown everywhere (O.data.CAF_DOCS) */
  O.store.subscribe(function (s) { var m = s && s.meta && s.meta.master && s.meta.master.documents; if (!m || !O.data.CAF_DOCS) return; baseDocs(); m.forEach(function (d) { O.data.CAF_DOCS[d.code] = d.name; }); });
  E.masterBase = function () { applyMaster(O.store.peek()); return BASE; };
  O.store.subscribe(function (s) { applyMaster(s); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { applyMaster(O.store.get()); });
  else setTimeout(function () { applyMaster(O.store.get()); }, 0);
  O.sector = function (id) { return O.sectors(true).find(function (x) { return x.id === id; }) || { id: id || '', label: id ? id : 'Not set' }; };
  E.sectorOf = function (s, a) {
    var b = (s.businesses || []).find(function (x) { return x.id === a.businessId; });
    return O.sector(a.sector || (b && b.sector));
  };

  /* ---------- KYA ---------- */
  E.kya = function (a) {
    var items = [];
    var cur = O.store.peek(); /* peek: E.kya also runs while the seed is being built */
    var off = ((cur && cur.admin) || {}).ruleOff || []; /* rules switched off in M18-05 */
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

  /* ---------- Approval plans (spec §3.3, §7.2, §7.4, §13) ----------
     A plan belongs to one project (and its business). Several plans per investor.
     A plan is LOCKED once any application has been started against it. */
  E.ROADMAP = [
    { key: 'prereg', label: 'Pre-registration', sub: 'Initial registrations and business set-up', stages: ['setup'] },
    { key: 'preest', label: 'Pre-establishment', sub: 'Approvals before construction or establishment', stages: ['preconstruction', 'construction'] },
    { key: 'postest', label: 'Post-establishment', sub: 'Approvals after construction or establishment', stages: ['operation', 'aftercare'] }
  ];
  E.roadmapStage = function (stage) { return (E.ROADMAP.find(function (r) { return r.stages.indexOf(stage) > -1; }) || E.ROADMAP[1]).key; };
  /* Hydropower projects (Dec 2026): six stages of the energy clearances register instead of the three above —
     Intent, Establishment, Ground, Commissioning, Operate, Exit (O.data.HYDRO_ROADMAP, js/data/hydro-tobe.js) */
  E.isHydro = function (a) { return !!(a && O.data.kyaHydro && O.data.kyaHydro(a)); };
  E.roadmapFor = function (a) { return E.isHydro(a) && O.data.HYDRO_ROADMAP ? O.data.HYDRO_ROADMAP : E.ROADMAP; };
  E.roadOf = function (svc, stage, a) { return E.isHydro(a) && O.hydroStageOf ? O.hydroStageOf(svc, stage) : E.roadmapStage(stage); };
  /* Indicative duration: stages run in sequence, approvals within a stage in parallel */
  E.roadmapDays = function (items, a) { return E.roadmapFor(a).reduce(function (n, rm) { return n + items.filter(function (i) { return E.roadOf(i.svc, i.stage, a) === rm.key; }).reduce(function (m, i) { return Math.max(m, i.days); }, 0); }, 0); };
  E.planItems = function (plan) {
    var items = E.kya(plan.answers || {}).items;
    if (plan.approvals && plan.approvals.length) items = items.filter(function (i) { return plan.approvals.indexOf(i.svc) > -1; });
    return items.map(function (i) { return { svc: i.svc, stage: i.stage, road: E.roadOf(i.svc, i.stage, plan.answers), mandatory: i.mandatory, why: i.why, depends: i.depends, days: i.days }; });
  };
  E.withItems = function (plan) { return plan ? Object.assign({}, plan, { items: E.planItems(plan) }) : null; };
  E.plansFor = function (s, user) { return user ? (s.plans || []).filter(function (p) { return p.userId === user.id; }).map(E.withItems) : []; };
  /* The plan for the investor's current business (or the latest one) */
  E.planFor = function (s, user) {
    var all = E.plansFor(s, user); if (!all.length) return null;
    return all.filter(function (p) { return p.businessId === s.session.businessId; }).pop() || all[all.length - 1];
  };
  E.plan = function (s, id) { return E.withItems((s.plans || []).find(function (p) { return p.id === id; })); };
  E.planApps = function (s, plan) { return s.applications.filter(function (a) { return a.planId === plan.id || (a.businessId === plan.businessId && (plan.approvals || []).indexOf(a.serviceId) > -1); }); };
  E.planLocked = function (s, plan) { return !!plan && (plan.locked || E.planApps(s, plan).length > 0); };
  /* Create a project (and a proposed company) for a new plan */
  E.newProject = function (s, user, a) {
    var id = O.uid('b'), name = a.unitName || 'Proposed company — ' + (a.activity || 'new project');
    s.businesses.push({ id: id, name: name, type: a.investorType || 'domestic', status: 'new', sector: a.sector, activity: a.activity || '', location: { province: a.province || '', district: a.district || '', municipality: a.municipality || '', ward: '' },
      investment: a.investment || 0, foreignShare: a.investorType === 'foreign' ? 100 : a.investorType === 'jv' ? 51 : 0, uid: 'NSWIIF-B-' + String(Date.now()).slice(-6), companyNo: null, pan: null, completeness: 20,
      profile: { legalForm: 'Private limited company (proposed)', shareholders: [], directors: [{ name: user.name, nationality: user.nationality || '', role: 'Promoter' }], products: a.activity || '', capacity: a.capacity ? a.capacity + ' ' + (a.capacityUnit || '') : '', employees: { nepali: (a.staff || 0) - (a.foreignStaff || 0), foreign: a.foreignStaff || 0 } } });
    var u = s.users.find(function (x) { return x.id === user.id; }); u.businesses = (u.businesses || []).concat([id]);
    /* Every new project is an investment case; the NSWIIF Manager assigns a Case Manager */
    s.cases = s.cases || [];
    s.cases.push({ id: 'CASE-2026-' + String(100 + s.cases.length).padStart(3, '0'), businessId: id, investorId: user.id, caseManagerId: null, assignedAt: null, openedAt: O.store.now() });
    var prj = { id: 'PRJ-' + id.slice(2).toUpperCase(), businessId: id, name: (a.activity || 'Project') + ' — ' + (a.municipality || a.district || a.province || 'Nepal'), stage: 'pre-registration', established: false };
    (s.projects = s.projects || []).push(prj);
    s.session.businessId = id;
    return prj;
  };
  /* Save the KYA result as a NEW plan (never overwrites a plan linked to applications) */
  E.savePlan = function (s, user, answers, opts) {
    opts = opts || {};
    var r = E.kya(answers), bizId = opts.businessId, prj, unit = s.session && s.session.pendingUnit;
    if (unit) { delete s.session.pendingUnit; answers = Object.assign({}, answers, { unitName: unit }); }
    if (!bizId) {
      /* reuse the investor's own proposed company if it has no plan yet; otherwise start a new project */
      var free = (s.businesses || []).find(function (b) { return (user.businesses || []).indexOf(b.id) > -1 && b.status === 'new' && !(s.plans || []).some(function (p) { return p.businessId === b.id; }); });
      if (free) { bizId = free.id; prj = (s.projects || []).find(function (x) { return x.businessId === free.id; }); if (unit) free.name = unit; }
    }
    if (!bizId) { prj = E.newProject(s, user, answers); bizId = prj.businessId; }
    if (!prj) { prj = { id: 'PRJ-' + bizId.slice(2).toUpperCase(), businessId: bizId, name: (answers.activity || 'Project'), stage: 'pre-registration', established: false }; (s.projects = s.projects || []).push(prj); }
    var plan = { id: 'PLAN-' + String(Date.now()).slice(-6), projectId: prj.id, businessId: bizId, userId: user.id, answers: O.clone(answers), createdAt: O.store.now(), source: opts.source || 'guided',
      title: (answers.activity || 'Project') + ' — ' + (answers.municipality || answers.district || answers.province || 'Nepal'),
      approvals: r.items.map(function (i) { return i.svc; }), conversation: O.clone(opts.conversation || []), locked: false };
    (s.plans = s.plans || []).push(plan);
    s.session.businessId = bizId;
    return E.withItems(plan);
  };
  /* Remove or restart a plan — only while no application uses it (spec §7.2) */
  E.removePlan = function (s, id) {
    var p = (s.plans || []).find(function (x) { return x.id === id; });
    if (!p || E.planLocked(s, p)) return false;
    s.plans = s.plans.filter(function (x) { return x.id !== id; });
    return true;
  };
  /* Register an investor from KYA Save / Apply / sign-up — no duplicates (spec §6) */
  E.normMobile = function (m) { return String(m || '').replace(/\D/g, '').slice(-10); };
  E.findInvestorByMobile = function (s, mobile) { var n = E.normMobile(mobile); return n.length >= 7 ? s.users.find(function (u) { return u.role === 'investor' && E.normMobile(u.mobile) === n; }) : null; };
  E.registerInvestor = function (s, d) {
    var ex = E.findInvestorByMobile(s, d.mobile);
    if (ex) return { user: ex, existing: true };
    var u = { id: 'u-' + String(Date.now()).slice(-7), name: d.name || 'New investor', role: 'investor', demo: false, title: 'Investor', businesses: [], device: 'web', kyc: 'none', nationality: d.nationality || '', email: d.email || '', mobile: d.mobile, color: '#2f6cc4', createdAt: O.store.now() };
    s.users.push(u);
    return { user: u, existing: false };
  };
  /* Attach an anonymous KYA conversation to the investor after sign-up or log-in (spec §3.4) */
  E.attachDraft = function (s, user) {
    var d = s.session.kyaDraft;
    if (!d || !d.answers || !d.answers.sector || d.planId) return null;
    var u = s.users.find(function (x) { return x.id === user.id; });
    var plan = E.savePlan(s, u, d.answers, { source: d.freeText ? 'free text' : 'guided', conversation: d.messages || [] });
    d.planId = plan.id; d.mode = 'saved';
    return plan;
  };
  E.login = function (s, user) { s.session.personaId = user.id; s.session.loggedIn = true; if (user.businesses && user.businesses.length && user.businesses.indexOf(s.session.businessId) === -1) s.session.businessId = user.businesses[0]; };
  /* Status of a plan item, looked up from the applications */
  E.planItemStatus = function (s, plan, item) {
    var app = s.applications.filter(function (a) { return (a.planId === plan.id || a.businessId === plan.businessId) && a.serviceId === item.svc; }).pop();
    if (app) return { state: app.status === 'approved' ? 'done' : 'active', app: app };
    var blocked = (item.depends || []).some(function (d) {
      var dep = s.applications.find(function (a) { return (a.planId === plan.id || a.businessId === plan.businessId) && a.serviceId === d && a.status === 'approved'; });
      return !dep;
    });
    return { state: blocked ? 'locked' : 'ready' };
  };

  /* ---------- Fees ---------- */
  E.fees = function (serviceIds) {
    var lines = serviceIds.map(function (id) { var svc = O.service(id); return { svc: svc, agency: O.agency(svc.agency), amount: E.feeNpr(svc), todo: svc.feeTodo }; });
    var sub = lines.reduce(function (n, l) { return n + l.amount; }, 0);
    var charge = 0; // no NSWIIF e-service charge (none in the SoP; decision D3, 29 Nov 2026)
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
    /* metadata split: each agency receives only its own fields and documents (spec §9.5) */
    var parts = O.caf ? O.caf.split(O.caf.build(draft.services), draft, O.caf.prefill(s, draft)) : {};
    var dup = function (svcId) { return s.applications.some(function (a) { return a.businessId === draft.businessId && a.serviceId === svcId && ['rejected', 'withdrawn'].indexOf(a.status) === -1; }); };
    var created = draft.services.filter(function (svcId) { return !dup(svcId); }).map(function (svcId) {
      var svc = O.service(svcId);
      var a = { id: E.nextAppId(s), businessId: draft.businessId, sector: ((s.businesses || []).find(function (b) { return b.id === draft.businessId; }) || {}).sector, serviceId: svcId, agency: svc.agency, status: 'draft',
        submittedAt: s.meta.today, clock: { start: null, standard: svc.standard, noStd: !!svc.noStd, pauses: [], stoppedAt: null },
        assignedTo: null, priority: 'normal', timeline: [], queries: [], flags: [], docs: (draft.docs[svcId] || []).slice(),
        form: O.clone(draft.data), bundle: draft.id, paymentId: pay.id,
        planId: draft.planId || null, cafId: draft.id, orgId: svc.agency, formData: (parts[svcId] || {}).fields || {}, docTypes: (parts[svcId] || {}).docTypes || [], docMap: (parts[svcId] || {}).docMap || {} };
      if (parts[svcId] && parts[svcId].docs.length) a.docs = parts[svcId].docs.slice();
      s.applications.unshift(a);
      O.workflow.transition(s, a, 'submitted', { by: user && user.id, note: 'Submitted through the NSWIIF; ' + (pay.amount ? 'fee paid (' + pay.ref + ')' : 'no fee payable') });
      O.notify.add(s, { to: 'role:agency', org: a.agency, type: 'submitted', title: 'New application', body: a.id + ' — ' + svc.name, link: '#/M11-03/' + a.id, channels: ['app'] });
      return a;
    });
    draft.status = 'submitted'; draft.paymentId = pay.id; draft.appIds = created.map(function (a) { return a.id; });
    var acting = E.actingFor && E.actingFor(s, draft.businessId);
    if (acting) {
      created.forEach(function (a) { a.submittedBy = acting; a.assisted = true; if (draft.authorization) a.authorization = O.clone(draft.authorization); var last = a.timeline[a.timeline.length - 1]; if (last) last.note += ' — submitted by ' + acting.byName + ' (Case Manager) on behalf of ' + acting.onBehalfName; });
      if (draft.authorization && O.authz) O.authz.record(s, draft.authorization, created.map(function (a) { return a.id; }), acting.caseId);
      E.logCase(s, acting.caseId, 'Submitted on behalf of ' + acting.onBehalfName + ': ' + created.map(function (a) { return a.id + ' (' + O.service(a.serviceId).name + ')'; }).join(', ') + (draft.authorization ? ' · authorisation: ' + draft.authorization.label : ''), { kind: 'submit' });
      var own = E.ownerOf(s, draft.businessId); if (own) O.notify.add(s, { to: own.id, type: 'submitted', title: 'Submitted for you by your case manager', body: created.length + ' application(s): ' + created.map(function (a) { return a.id; }).join(', '), link: '#/M9-02' });
    }
    var plan = draft.planId && (s.plans || []).find(function (p) { return p.id === draft.planId; });
    if (plan) plan.locked = true; /* linked to applications: can no longer be removed or restarted (spec §7.2) */
    if (user && draft.source !== 'assisted' && user.role === 'investor') { /* assisted mode and the Case Manager notify the investor themselves */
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
    var actingQ = E.actingFor && E.actingFor(s, app.businessId);
    if (actingQ) { q.reply.onBehalf = actingQ; E.logCase(s, actingQ.caseId, 'Answered the query on ' + app.id + ' on behalf of ' + actingQ.onBehalfName, { kind: 'query' }); }
    /* attached documents replace older documents of the same type in the case */
    (docIds || []).forEach(function (id) {
      var d = E.doc(s, id);
      if (!d) return;
      app.docs = app.docs.filter(function (x) { var o = E.doc(s, x); return !(o && o.type && o.type === d.type); });
      app.docs.push(id);
      d.usedIn = (d.usedIn || []).concat([app.id]);
    });
    O.workflow.transition(s, app, 'replied', { by: by, note: 'Investor replied' + ((docIds || []).length ? ' with ' + docIds.length + ' document(s)' : '') });
    O.notify.add(s, { to: 'role:agency', org: app.agency, type: 'reply', body: app.id + ' — reply received; clock restarted.', link: '#/M11-03/' + app.id, channels: ['app'] });
  };

  E.recommend = function (s, app, note, by) {
    if (app.status === 'replied' || app.status === 'submitted') O.workflow.transition(s, app, 'scrutiny', { by: by, note: 'Scrutiny completed' });
    app.recommendation = { decision: 'approve', note: note, by: by, at: O.store.now() };
    app.timeline.push({ at: O.store.now(), status: app.status, by: by, note: 'Recommended for approval — sent to the approving authority' });
    O.notify.add(s, { to: 'role:agency', org: app.agency, type: 'info', title: 'Decision needed', body: app.id + ' — ' + O.service(app.serviceId).name + ' recommended for approval.', link: 'tablet.html#/decide/' + app.id, channels: ['app'] });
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
      number: num, issued: s.meta.today, expiry: svc.validityYears ? O.isoDate(new Date(O.parseDate(s.meta.today).setFullYear(O.parseDate(s.meta.today).getFullYear() + svc.validityYears))) : /renew|licence|permit|visa/i.test(svc.output) ? O.isoDate(new Date(O.parseDate(s.meta.today).setFullYear(O.parseDate(s.meta.today).getFullYear() + 1))) : null,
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
      if (biz.investment > 6e9) passes.push('Investment ' + O.fmt.nprShort(biz.investment) + ' — within Invest Nepal NSWIIF jurisdiction (> NPR 6 bn)');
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
      '\n\nThe time clock is paused until we receive your reply.\n\nDesk Officer, Department of Industry (through the NSWIIF)';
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
        if (a.status === 'replied') { E.approve(s, a, 'u-desk'); done.push(a.id + ' approved'); }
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
