/* =====================================================================
   Hydropower project journey — TO-BE (Dec 2026): Lali Khola Hydropower
   Ltd., 216 MW (fictional). "A green channel and parallel licensing cut
   39 touch points to 9" (user's energy slide p.21).
   Five chapters O–S, one per gateway: Start, Site, Connect, Operate,
   Transfer. The investor deals with one front door, one case number and
   one shared clock (js/core/gateway.js); agencies keep their decisions:
   - online agencies act in their own profile;
   - paper offices are worked by the Case Manager (js/core/offline.js),
     in parallel lanes, with no paper copies.
   Every application form is completed in AI-assisted mode with the
   project's own documents (O.dossier, js/data/hydro-tobe.js).
   Each chapter builds its starting data with O.hydro.stateAt(s, n), so it
   plays alone or as part of "Play all chapters".
   ===================================================================== */
(function (O) {
  'use strict';
  var E = O.engine, HP = O.data.HYDRO_PROJECT;
  if (!E || !HP) return;
  function S() { return O.store.get(); }
  function LK(s) { return ((s || S()).businesses || []).find(function (b) { return b.name === HP.unit; }) || {}; }
  function caseOf(s) { return E.caseOf(s || S(), LK(s).id) || {}; }
  /* the investor of the project: the person who registered in journey O */
  function invUser(s) { s = s || S(); var b = LK(s); return (b.id && E.ownerOf && E.ownerOf(s, b.id)) || s.users.find(function (u) { return u.mobile === O.npMobile.format(HP.investor.mobile); }) || null; }
  async function asInv(P) {
    var u = invUser();
    if (!u || u.demo) return P.as((u && u.id) || 'u-cons', { biz: LK().id });
    if ((O.persona() || {}).id === u.id && S().session.loggedIn) { O.store.update(function (s) { s.session.businessId = LK(s).id; }); return; }
    if (O.demobar) O.demobar.close();
    O.store.update(function (s) { var x = s.users.find(function (y) { return y.id === u.id; }); E.login(s, x); s.session.businessId = LK(s).id; }, { action: 'Signed in as the investor' });
    O.ui.toast('Signed in as ' + u.name, 'Investor — ' + HP.unit, 'info'); await P.sleep(500);
  }
  function appOf(svc, s) { s = s || S(); var b = LK(s); return s.applications.filter(function (a) { return a.businessId === b.id && a.serviceId === svc && a.status !== 'draft'; }).pop() || {}; }
  function fileOf(svc, kind, s) { s = s || S(); var b = LK(s); return (s.offline || []).filter(function (f) { return f.businessId === b.id && f.serviceId === svc && f.kind === (kind || 'clearance'); }).pop() || {}; }
  function gwOf(key, s) { s = s || S(); return E.gateway ? E.gateway.of(s, LK(s).id, key) : null; }
  var GW = function (k) { return O.data.HYDRO_GATEWAYS.find(function (g) { return g.key === k; }).services; };
  /* working-day offsets of each chapter's start from the demo's first day */
  var START = [0, 0, 220, 330, 1600, 1660];

  /* ---------- the project profile: green channel, dossier, the facts on the forms ---------- */
  function profile(s, biz) {
    var F = (O.dossier.facts({ dossier: 'lali' }) || {});
    biz.type = 'jv'; biz.foreignShare = HP.foreignShare; biz.nameNe = HP.unitNe; biz.investment = HP.investment;
    biz.greenChannel = true; biz.dossier = 'lali';
    biz.profile = Object.assign(biz.profile || {}, { capacity: HP.mw + ' MW', legalForm: 'Public limited company', products: 'Electricity: 216 MW run-of-river plant, about 1,236 GWh a year sold to NEA',
      shareholders: [{ name: HP.partnerName || HP.partner, nationality: 'Singapore', share: HP.foreignShare, pct: HP.foreignShare }, { name: HP.partnerNp, nationality: 'Nepal', share: 100 - HP.foreignShare, pct: 100 - HP.foreignShare }],
      employees: { nepali: 408, foreign: 12 }, river: F.river });
    biz.location = Object.assign(biz.location || {}, { province: 'Koshi', district: 'Sankhuwasabha', municipality: 'Makalu Rural Municipality', ward: '4' });
    biz.site = 'Headworks at Num and powerhouse at ward 4, Makalu Rural Municipality, Sankhuwasabha';
  }

  /* ---------- Builder: the project as it stands after chapter n (n = 0…4) ---------- */
  /* A filing made through the same path as the AI-assisted form (journeys O–S keep data and documents continuous):
     information from earlier filings is retrieved, new values come from the project's documents; documents
     already in the Entity Locker are reused, the rest are uploaded once and stay in the locker. */
  function fillDraft(s, d) {
    var m = O.caf.build(d.services), pf = O.caf.prefill(s, d), kn = O.caf.known(s, d);
    d.ai = d.ai || { stage: 'review', filled: {}, missing: {}, edited: {}, reused: {}, fromLocker: {}, prepared: true, reviewed: true };
    Object.keys(m.sections).forEach(function (k) { m.sections[k].fields.forEach(function (fd) {
      if (kn[fd.key]) { d.data[fd.key] = kn[fd.key].v; d.ai.reused[fd.key] = kn[fd.key].from; return; }
      var v = O.dossier.value(s, d.businessId, fd.key); if (v == null && pf[fd.key]) v = pf[fd.key][0];
      if (v != null && v !== '') { d.data[fd.key] = String(v); d.ai.filled[fd.key] = 1; }
    }); });
    var ldocs = E.docsFor(s, d.businessId);
    m.docs.forEach(function (x) {
      if (d.docs['type:' + x.type]) return;
      var pl = O.docPlan ? O.docPlan(s, d, x.type) : null; if (pl) { d.docs['type:' + x.type] = pl.kind + ':' + pl.svc; return; }
      var ok = (O.data.CAF_DOC_LOCKER[x.type] || []).concat([x.type]), c = ldocs.filter(function (z) { return ok.indexOf(z.type) > -1; })[0];
      if (c) { d.docs['type:' + x.type] = c.id; d.ai.fromLocker[x.type] = 1; return; }
      var dd = O.dossier.doc(s, d.businessId, x.type), id = O.uid('d');
      s.documents.unshift({ id: id, businessId: d.businessId, type: x.type, title: dd ? dd.title : (O.data.CAF_DOCS[x.type] || x.type), issuer: dd ? dd.issuer : HP.unit, number: x.type.toUpperCase().replace(/-/g, '').slice(0, 4) + '-' + Math.floor(Math.random() * 9000 + 1000), issued: s.meta.today, status: 'uploaded', fields: dd && dd.fields ? O.clone(dd.fields) : undefined });
      d.docs['type:' + x.type] = id;
    });
  }
  function fileQuick(s, biz, plan, svcs) { var d = E.newDraft(s, biz.id, svcs, 'kya'); d.planId = plan ? plan.id : null; d.mode = 'ai'; fillDraft(s, d); d.signed = O.store.now(); return E.submitDraft(s, d, 'connectips').apps; }
  var quickApply = fileQuick;
  function finishFile(s, f) {
    var guard = 0;
    while (f.status !== 'closed' && guard++ < 20) {
      if (f.status === 'decision received') { E.offline.close(s, f.id); break; }
      var l = E.offline.leg(f);
      if (l.status === 'pending') E.offline.deliver(s, f.id, {});
      E.offline.outcome(s, f.id, { ref: (O.agency(l.office).short || 'REF').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6) + '-2083-' + (100 + guard) });
    }
  }
  function settle(s, apps) {
    apps.forEach(function (a) {
      if (a.offline) E.offline.forApp(s, a.id, 'clearance').forEach(function (f) { finishFile(s, f); });
      else {
        if (O.service(a.serviceId).ministryAbove) a.ministry = { status: 'decided', at: O.store.now(), ref: 'DOED-MIN-214', decidedAt: O.store.now(), decisionRef: 'MOEWRI-2083-077' };
        if (O.workflow.isOpen(a.status)) E.approve(s, a, 'u-desk');
      }
    });
  }
  function base(s) { return s.meta.hydroBase || (s.meta.hydroBase = s.meta.today); }
  function at(s, n, extra) { s.meta.today = O.clock.addWorkingDays(base(s), START[n] + (extra || 0)); }
  /* the demo clock so that a gateway's shared clock shows day d (paused days do not count) */
  function gwDay(s, key, d) { var g = E.gateway.of(s, LK(s).id, key); if (!g) return; s.meta.today = O.clock.addWorkingDays(g.openedAt, d + E.gateway.clock(s, g).paused); }
  var QUERY = 'Please add the downstream release of 10% of the minimum monthly flow (Num gauging station) to the EIA, with its effect on the fish passage.';
  var ANSWER = 'Added to the EIA as Annex 7 (rev. 2): 1.9 m³/s downstream release through the fish pass, from the Num gauging station minimum monthly flow; the effect on the fish passage is assessed in chapter 6.4.';
  function stateAt(s, n) {
    base(s);
    if (!n) return;
    at(s, 1);
    /* the investor registered and verified in journey O */
    var u = E.registerInvestor(s, { name: HP.investor.name, mobile: O.npMobile.format(HP.investor.mobile), email: HP.investor.email }).user;
    u.nationality = HP.investor.nationality; u.idNumber = HP.investor.idNumber; u.kyc = 'verified';
    s.session.pendingUnit = HP.unit;
    var ans = O.clone(O.data.KYA_SAMPLE_HYDRO); ans.river = 'Lali Khola'; ans.site = O.data.siteCheck(ans, 'Lali Khola');
    var plan = E.savePlan(s, u, ans, { source: 'guided' }), biz = LK(s);
    profile(s, biz);
    var c = E.caseOf(s, biz.id); if (c) { c.caseManagerId = 'u-cm'; c.assignedAt = O.store.now(); }
    /* Company Registration first, then the rest of Gateway 1 */
    at(s, 1, 1); var co = quickApply(s, biz, plan, ['OCR-REG']); at(s, 1, 3); settle(s, co);
    at(s, 1, 4); var est = quickApply(s, biz, plan, GW('start').filter(function (x) { return x !== 'OCR-REG'; }));
    at(s, 1, 22); settle(s, est);
    if (n >= 2) {
      at(s, 2); var gr = quickApply(s, biz, plan, GW('site')), g2 = gwOf('site', s);
      gwDay(s, 'site', 21); E.gateway.mark(s, g2, 'field', 'Day 21: joint field check recorded (EIA, forest, land, park)');
      gwDay(s, 'site', 30); E.gateway.query(s, g2, { from: 'MOFE', text: QUERY });
      s.meta.today = O.clock.addWorkingDays(s.meta.today, 6); E.gateway.answer(s, g2, ANSWER);
      gwDay(s, 'site', 45); settle(s, gr.filter(function (a) { return ['MOFE-EIA', 'DFO-FELL', 'LAND-ACQ', 'LOCAL-CONSENT', 'DOED-CUSREC', 'DOC-EXEMPT'].indexOf(a.serviceId) > -1; }));
      E.gateway.mark(s, g2, 'mofe', 'Day 45: MoFE recommends — EIA approved');
      gwDay(s, 'site', 60); E.gateway.escalate(s, g2);
      gwDay(s, 'site', 62); settle(s, gr);
    }
    if (n >= 3) {
      at(s, 3); var cm = quickApply(s, biz, plan, ['DOED-GEN', 'NEA-GRID', 'NEA-PPA']); at(s, 3, 96); settle(s, cm);
      at(s, 3, 130); var fc = quickApply(s, biz, plan, ['DOED-FINCLOSE', 'SEBON-IPO', 'NEA-COD']); at(s, 3, 170); settle(s, fc.filter(function (a) { return a.serviceId !== 'NEA-COD'; }));
      at(s, 3, 1170); settle(s, fc);
    }
    if (n >= 4) {
      at(s, 4); var op = quickApply(s, biz, plan, ['DOED-ROYALTY', 'DOLOS-AUDIT', 'MOFE-MONREP']); at(s, 4, 12); settle(s, op);
      var rp = quickApply(s, biz, plan, ['DOI-REPAT', 'NRB-REPAT']); at(s, 4, 25); settle(s, rp);
      /* Exit chapter: the demo brings the end of the generation licence close to today */
      var gl = (s.documents || []).find(function (d) { return d.businessId === biz.id && d.type === 'cert-DOED-GEN'; });
      at(s, 5); if (gl) gl.expiry = O.clock.addWorkingDays(s.meta.today, 40);
    } else at(s, n + 1);
    s.session.businessId = biz.id;
    (s.notifications || []).forEach(function (x) { x.read = true; });
  }
  /* Chained play ("Play all chapters"): keep the real data and move the demo clock to the next chapter's start */
  function jump(n) { return function (s) { var t = O.clock.addWorkingDays(base(s), START[n]); if (t > s.meta.today) s.meta.today = t; if (n === 5) { var gl = (s.documents || []).find(function (d) { return d.businessId === LK(s).id && d.type === 'cert-DOED-GEN'; }); if (gl) gl.expiry = O.clock.addWorkingDays(s.meta.today, 40); } }; }
  O.hydro = { stateAt: stateAt, biz: LK, app: appOf, file: fileOf, gateway: gwOf, START: START };

  if (!O.player) return;
  /* ---------- Step helpers ---------- */
  async function pick(P, key, vals) {
    var f = '.ai-choice[data-choice="' + key + '"]:not(.done)';
    await P.wait(f, 25000);
    if (!vals) await P.click(f + ' input');
    else for (var i = 0; i < vals.length; i++) await P.click(f + ' input[value="' + vals[i] + '"]');
    await P.click(f + ' [data-choice-go]', { after: 700 });
  }
  async function say(P, text) { await P.type('[data-ai-input]:not(:disabled)', text, { enter: true }); await P.sleep(900); await P.idle(25000); }
  async function coi(P) { var c = P.find('[data-coi]'); if (c) await P.click(c); }
  async function note(P, sel, text, btn) { await P.type(sel, text, { fast: true }); await P.click(btn, { after: 1100 }); }
  async function pay(P) {
    if (/M8-01/.test(location.hash)) await P.click({ text: 'Choose payment method' }, { after: 900 });
    if (/M8-02/.test(location.hash)) await P.click('[data-pay]', { after: 1500 });
    await P.idle(); await P.sleep(1000);
  }
  /* the investor ticks the gateway's approvals on M7-01 (one filing) */
  async function pickServices(P, svcs) {
    await asInv(P); await P.go('#/M7-01', 'Apply for a service');
    for (var i = 0; i < svcs.length; i++) await P.click('[data-pick="' + svcs[i] + '"]', { after: 350 });
    await P.sleep(900);
  }
  /* the form opens in AI-assisted mode (always, in this demo); documents are gathered */
  async function startAi(P) { await P.click('[data-start]:not(:disabled)', { after: 1200 }); await P.aiDocs(); }
  async function signPay(P) { await P.click('[data-agree]'); await P.click('[data-sign="otp"]', { after: 1200 }); await P.click('[data-topay]:not(:disabled)', { timeout: 15000, after: 1000 }); await pay(P); }
  /* an online agency decides in its own profile */
  async function approve(P, org, svc) {
    var a = appOf(svc); if (!a.id) throw new Error('No application for ' + svc + ' was found.');
    await P.as('u-desk', { org: org }); await P.go('#/M11-03/' + a.id); await coi(P);
    await P.click('[data-act="approve"]:not(:disabled)', { after: 1500 }); await P.idle(); await P.sleep(800);
  }
  /* the Case Manager moves a paper lane: one action per call */
  async function offAct(P) {
    if (P.find('[data-off-close]')) { await P.click('[data-off-close]', { after: 900 }); await P.idle(); await P.sleep(700); return 'close'; }
    if (P.find('[data-off-deliver]')) { await P.click('[data-off-deliver]', { after: 900 }); return 'deliver'; }
    if (P.find('[data-off-lookup]')) { await P.click('[data-off-lookup]', { after: 500 }); await P.idle(); }
    if (P.find('[data-off-outcome]')) { await P.click('[data-off-outcome]', { after: 900 }); return 'outcome'; }
    return null;
  }
  async function offOpen(P, svc) {
    var f = fileOf(svc); if (!f.id) throw new Error('No offline file for ' + svc + ' was found.');
    if ((O.persona() || {}).id !== 'u-cm') await P.as('u-cm');
    if (location.hash !== '#/cm/offline/' + f.id) await P.go('#/cm/offline/' + f.id);
    return f;
  }
  async function offSteps(P, svc, n) { await offOpen(P, svc); for (var i = 0; i < n; i++) { var r = await offAct(P); if (!r || r === 'close') break; } }
  async function offAll(P, svc) { await offOpen(P, svc); for (var i = 0; i < 20; i++) { var r = await offAct(P); if (!r || r === 'close') break; } }
  /* other lanes of the same gateway, closed the same way (the tracker shows them afterwards) */
  function closeLanes(svcs, what) {
    O.store.update(function (s) { svcs.forEach(function (svc) { var a = appOf(svc, s); if (!a.id) return; if (a.offline) E.offline.forApp(s, a.id, 'clearance').forEach(function (f) { finishFile(s, f); }); else if (O.workflow.isOpen(a.status)) E.approve(s, a, 'u-desk'); }); }, { action: what || 'Parallel lanes closed' });
  }
  function advance(P, days, text) {
    O.store.update(function (s) { s.meta.today = O.clock.addWorkingDays(s.meta.today, days); }, { action: 'Demo clock +' + days + ' working days' });
    O.ui.toast('Demo clock: +' + days + ' working days', text || '', 'info');
  }
  function toDay(key, d, text) {
    O.store.update(function (s) { gwDay(s, key, d); }, { action: 'Demo clock: gateway day ' + d });
    O.ui.toast('Demo clock: day ' + d + ' of the gateway', text || '', 'info');
  }
  function mark(key, mk, text) { O.store.update(function (s) { var g = gwOf(key, s); if (g && !g.marks[mk]) E.gateway.mark(s, g, mk, text); }, { action: text }); }
  /* the green-channel tracker: the investor's, the Case Manager's or the Manager's view */
  async function tracker(P, who) {
    if (who === 'cm') {
      /* the Case Manager works on the active case: picks Lali Khola's case once */
      if ((O.persona() || {}).id !== 'u-cm') await P.as('u-cm');
      if (S().session.activeCase !== caseOf().id) { await P.go('#/cm/cases', 'My cases'); await P.click('[data-cm-select="' + caseOf().id + '"]', { after: 900 }); }
    } else if (who === 'case') await P.as('u-case'); else await asInv(P);
    await P.go('#/gateways?biz=' + LK().id); await P.sleep(900);
    var c = document.querySelector('.gw-cur'); if (c) await P.scrollTo(c, 'start'); await P.sleep(1200);
  }
  function consultOf() { return (S().consultations || []).find(function (x) { return x.appId === appOf('INVN-FDI').id; }) || {}; }
  var CH = 'Hydropower to-be, gateway ';
  /* a filing made in one step (Q, R, S): the form demonstration is in O and P, so the investor files with the
     information retrieved from earlier filings and the documents in the Entity Locker; the engine path is the same */
  function fileNow(svcs, note) {
    O.store.update(function (s) { var b = LK(s), plan = (s.plans || []).filter(function (p) { return p.businessId === b.id; }).pop(); s.session.businessId = b.id; fileQuick(s, b, plan, svcs); }, { action: note || 'Filed in one step' });
    O.ui.toast('Filed in one step', 'Information retrieved from earlier filings; documents from the Entity Locker.', 'ok');
  }
  function lastCaf() { var s = S(), b = LK(s); return ((s.drafts || []).filter(function (d) { return d.businessId === b.id && d.status === 'submitted'; }).pop() || {}); }

  /* ================= O · Gateway 1 Start (SLA 30 days) ================= */
  O.player.define({ id: 'O', title: 'Hydropower 1/5 · Start (to-be)', start: 'web', next: 'P', group: 'hydro', prepare: function (s) { base(s); },
    summary: CH + '1 of 5. A visitor plans with Know Your Approvals and the AI site wizard and sees the six-stage roadmap. Saving the plan registers the investor (name, mobile number, OTP) and verifies the identity (e-KYC with the Nagarik App) before anything is applied for. Company Registration is the first application and OCR the first agency; then the rest of Gateway 1 is filed once and the agencies follow in order — IRD (PAN/VAT), Invest Nepal (AI-Assisted Form Scrutiny, DoED consultation, approval), NRB (inward remittance), DoI (industry). Everything given here is kept for the later stages.',
    outcome: 'Gateway 1 is done within its 30-day clock; the registered, verified investor\'s information and documents are kept for the next stages.',
    steps: [
      { say: 'One front door: a visitor opens Know Your Approvals and chooses the guided questions', run: async function (P) { await P.as('guest'); await P.go('#/M2-01'); await P.click('[data-ai-act="guided"]', { timeout: 20000, after: 900 }); } },
      { say: 'A joint venture in energy: hydropower (run-of-river)', run: async function (P) { await pick(P, 'investorType', ['jv']); await pick(P, 'sector', ['energy']); await pick(P, 'activity', ['Hydropower (run-of-river)']); } },
      { say: 'NPR 42 billion, 216 MW in Sankhuwasabha, Koshi — above 200 MW, so Invest Nepal is the single approver', run: async function (P) { await say(P, '42 billion'); await say(P, '216'); await pick(P, 'province', ['Koshi']); await pick(P, 'district', ['Sankhuwasabha']); } },
      { say: 'AI site wizard: the river, MW and location give the forest, park, land and grid checks', run: async function (P) { await P.type('[data-site-river]', 'Lali Khola'); await P.click('[data-site-go]', { after: 900 }); await P.idle(25000); await P.sleep(1500); } },
      { say: 'Project choices: sells to NEA, community forest, 10% local shares, quarry; 420 staff (12 foreign); imports; foreign loan and dividends', run: async function (P) { await pick(P, 'hydro', ['ppa', 'cfug', 'ipo', 'quarry']); await say(P, '420'); await say(P, '12'); await pick(P, 'trade', ['import']); await pick(P, 'fx', ['loan', 'repat']); } },
      { say: 'The roadmap: six stages — Intent, Establish, Ground, Commission, Operate, Exit', run: async function (P) { await P.click('[data-ai-act="results"]', { timeout: 20000, after: 1200 }); await P.wait('.roadmap'); await P.scrollTo('.roadmap', 'start'); await P.sleep(2500); } },
      { say: 'Save Plan starts the registration: the investor gives the name, the company and the mobile number', run: async function (P) {
        await P.scrollTo('[data-save]'); await P.click('[data-save]', { after: 900 });
        await P.type('.modal [data-an]', HP.investor.name); await P.type('.modal [data-au]', HP.unit); await P.type('.modal [data-am]', HP.investor.mobile);
        await P.click('.modal [data-anext]', { after: 1200 }); } },
      { say: 'A one-time password verifies the mobile number; the investor profile is created and the plan saved', run: async function (P) {
        await P.type('.modal [data-ao]', '482913'); await P.click('.modal [data-anext]', { after: 1200 }); await P.idle(15000); await P.sleep(800);
        O.store.update(function (s) { var u = s.users.find(function (x) { return x.mobile === O.npMobile.format(HP.investor.mobile); }); if (u) { u.nationality = HP.investor.nationality; u.email = u.email || HP.investor.email; u.idNumber = HP.investor.idNumber; } var b = LK(s); if (b.id) profile(s, b); }, { action: 'Investor details' }); } },
      { say: 'KYC before anything else: the identity is verified through the Nagarik App (e-KYC)', run: async function (P) { await P.go('#/M4-02'); await P.click('[data-nagarik]', { after: 900 }); await P.idle(20000); await P.sleep(800); } },
      { say: 'Verified — the investor lands in the profile, ready to apply', run: async function (P) { await P.go('#/M9-01'); await P.sleep(2000); } },
      { say: 'The NSWIIF Manager assigns Case Manager Sushila Rana to the one case', run: async function (P) { await P.as('u-case'); await P.go('#/case/' + caseOf().id); await P.choose('[data-cm-pick]', 'u-cm'); await P.click('[data-cm-assign]', { after: 1200 }); } },
      { say: 'The first application: Company Registration', run: async function (P) { await pickServices(P, ['OCR-REG']); } },
      { say: 'AI-assisted mode: the company documents are uploaded once — MoA, AoA, identity documents — and kept in the Entity Locker', run: async function (P) { await startAi(P); } },
      { say: 'NSWIIF AI reads the documents and fills the form, section by section', run: async function (P) { await P.aiFill(); } },
      { say: 'The investor completes what the AI marked Missing, reviews and validates', run: async function (P) { await P.aiReview(); } },
      { say: 'Signs and pays — interaction 1 of 9; the 30-day gateway clock starts', run: async function (P) { await signPay(P); await tracker(P); } },
      { say: 'OCR, the first agency: the officer scrutinises the documents manually and registers the company', run: async function (P) {
        advance(P, 2); var a = appOf('OCR-REG');
        await P.as('u-desk', { org: 'OCR' }); await P.go('#/M11-03/' + a.id + '?tab=documents'); await P.sleep(900);
        var cd = E.caseDocs(S(), E.app(S(), a.id));
        for (var i = 0; i < cd.length; i++) {
          if (cd[i].doc && !cd[i].doc.virtual) { var l = P.find('a.doc-li[href*="doc=' + cd[i].doc.id + '"]'); if (l) await P.click(l, { after: 1000 }); }
          await P.click('[data-mdoc="' + cd[i].type + '"]', { after: 450 });
        }
        var n = (O.data.serviceMeta('OCR-REG').checklist || []).length;
        for (var j = 0; j < n; j++) await P.click('[data-mchk="' + j + '"]', { after: 400 });
        await P.click('[data-mrec]', { after: 1200 });
        await P.click('[data-act="approve"]:not(:disabled)', { after: 1500 }); await P.idle(); await P.sleep(800); } },
      { say: 'With the company registered, the rest of Gateway 1 is filed once — information retrieved, documents from the Entity Locker (interaction 2)', run: async function (P) { fileNow(GW('start').filter(function (x) { return x !== 'OCR-REG'; }), 'Rest of Gateway 1 filed'); await tracker(P); } },
      { say: 'IRD registers PAN/VAT for the new company', run: async function (P) { advance(P, 1); await approve(P, 'IRD', 'IRD-PAN'); } },
      { say: 'Invest Nepal desk runs AI-Assisted Form Scrutiny: fields, documents and its checklist', run: async function (P) {
        var a = appOf('INVN-FDI'); advance(P, 1, 'NSWIIF intake done');
        await P.as('u-desk', { org: 'INVN' }); await P.go('#/M11-03/' + a.id);
        await P.click('[data-ai-start]', { after: 900 }); await P.wait('[data-ai-summary]', 60000); await P.idle(30000);
        await P.scrollTo('[data-ai-panel]', 'start'); await P.sleep(2500); } },
      { say: 'It consults DoED in the system — the old unwritten concurrence, now a written 5-day step', run: async function (P) {
        var a = appOf('INVN-FDI');
        if (location.hash.indexOf(a.id) === -1) { await P.as('u-desk', { org: 'INVN' }); await P.go('#/M11-03/' + a.id); }
        await P.click('[data-act="refer"]', { after: 900 }); await P.choose('.modal [data-cto]', 'DOED');
        await P.type('.modal [data-csub]', 'Concurrence: Lali Khola 216 MW');
        await P.type('.modal [data-cdet]', 'Please confirm within 5 working days that the Lali Khola reach is free of other licences and fits the basin plan, before Invest Nepal approves the investment.', { fast: true });
        await P.click('.modal [data-csub-go]', { after: 1200 }); } },
      { say: 'DoED answers in 2 days; Invest Nepal closes the consultation and approves — the single approver', run: async function (P) {
        advance(P, 2);
        await P.as('u-desk', { org: 'DOED' }); await P.go('#/M11-07?open=' + consultOf().id);
        await note(P, '[data-cr]', 'DoED concurs: no overlapping licence on the Lali Khola reach; the 216 MW layout fits the Arun basin plan.', '[data-csend]');
        await P.as('u-desk', { org: 'INVN' }); await P.go('#/M11-07?tab=sent&open=' + consultOf().id);
        await note(P, '[data-cnote]', 'DoED concurrence received; approving the investment.', '[data-cclose]');
        await P.go('#/M11-03/' + appOf('INVN-FDI').id); await P.click('[data-act="approve"]:not(:disabled)', { after: 1500 }); await P.idle(); } },
      { say: 'The equity arrives through the bank: NRB records the foreign investment in its own profile', run: async function (P) {
        var a = appOf('NRB-FDI'); await P.as('u-desk', { org: 'NRB' }); await P.go('#/M11-03/' + a.id);
        await O.simulate({ system: 'bank', title: 'Inward remittance', subtitle: 'USD 38 million equity from ' + (HP.partnerName || HP.partner), steps: ['SWIFT MT103 received by Koshi Commercial Bank…', 'Prior notice to Nepal Rastra Bank…'], result: 'NRB notified' });
        await P.click('[data-act="approve"]:not(:disabled)', { after: 1500 }); await P.idle(); await P.sleep(800); } },
      { say: 'DoI registers the industry; the survey licence and the ward letter follow in parallel', run: async function (P) { advance(P, 3); await approve(P, 'DOI', 'DOI-IND'); closeLanes(['WARD-REC', 'DOED-SURVEY'], 'Survey licence and ward letter recorded'); } },
      { say: 'Gateway 1 done inside its 30-day clock: 2 front-door interactions instead of 12 touch points', run: async function (P) { await tracker(P); } }
    ] });

  /* ================= P · Gateway 2 Site — offline / paper processing — 10 steps ================= */
  O.player.define({ id: 'P', jump: jump(2), title: 'Hydropower 2/5 · Site — paper offices (to-be)', start: 'web', next: 'Q', group: 'hydro', prepare: function (s) { stateAt(s, 1); },
    summary: CH + '2 of 5, about 10 months later: how paper and in-person offices are handled. The investor files the site clearances once — the information from Gateway 1 is retrieved and the documents come from the Entity Locker; only the new site documents are uploaded and NSWIIF AI fills only the new fields. The Case Manager then carries each paper file: delivery with a diary number, the public hearing, the office\'s one query (the shared clock pauses), the decisions scanned into the Entity Locker.',
    outcome: 'Gateway 2 is done: the EIA, forest, felling, buffer-zone, land and local decisions and the customs concession are in the Entity Locker.',
    steps: [
      { say: 'Gateway 2: the investor ticks the site clearances — one filing for all of them', run: async function (P) { await pickServices(P, GW('site')); } },
      { say: 'Information from Gateway 1 is retrieved and documents come from the Entity Locker — only the new site documents are uploaded', run: async function (P) { await startAi(P); await P.scrollTo('.alert', 'start'); await P.sleep(2000); } },
      { say: 'NSWIIF AI reads only the new documents and fills only the new fields', run: async function (P) { await P.aiFill(); } },
      { say: 'Reviews, signs and submits once — interaction 3 of 9; day 0 of the fixed clock', run: async function (P) { await P.aiReview(); await signPay(P); } },
      { say: 'Case Manager: Offline coordination — one paper file for each office, all from this one filing', run: async function (P) { await P.as('u-cm'); await P.go('#/cm/offline', 'Offline coordination'); await P.sleep(1800); } },
      { say: 'Delivers the EIA file and records the office\'s diary number; the other files go out the same day', run: async function (P) {
        await offSteps(P, 'MOFE-EIA', 1);
        O.store.update(function (s) { ['MOFE-FOREST', 'DFO-FELL', 'DNPWC-BZ', 'LAND-ACQ', 'LOCAL-CONSENT'].forEach(function (svc) { var f = fileOf(svc, null, s); if (f.id && E.offline.leg(f).status === 'pending') E.offline.deliver(s, f.id, { method: 'Hand delivery' }); }); }, { action: 'Paper files delivered' });
        await P.sleep(1200); } },
      { say: 'ToR and public hearing recorded; MoFE sends its one query — the Case Manager records it and the clock pauses', run: async function (P) {
        toDay('site', 21, 'Public hearing');
        await offSteps(P, 'MOFE-EIA', 3);
        mark('site', 'field', 'Day 21: joint field check recorded (EIA, forest, land, park)'); toDay('site', 30, 'MoFE query');
        await tracker(P, 'cm'); await P.click('[data-gw-q]', { after: 800 }); await P.choose('.modal [data-gq-from]', 'MOFE-PAPER');
        await P.type('.modal [data-gq-text]', QUERY, { fast: true }); await P.click('.modal [data-gq-ok]', { after: 1200 }); await P.sleep(1200); } },
      { say: 'The investor\'s answer arrives (interaction 4) and the clock runs again; on day 45 MoFE decides — the approval is scanned into the Entity Locker', run: async function (P) {
        advance(P, 6, 'The investor answers once');
        O.store.update(function (s) { var g = gwOf('site', s); if (g && g.query && !g.query.answer) E.gateway.answer(s, g, ANSWER); }, { action: 'Query answered' });
        toDay('site', 45, 'MoFE decision'); await offAll(P, 'MOFE-EIA'); mark('site', 'mofe', 'Day 45: MoFE recommends — EIA approved'); } },
      { say: 'Forest land: the Council of Ministers decides and the decision is scanned; the other paper files close the same way', run: async function (P) {
        closeLanes(['DFO-FELL', 'LAND-ACQ', 'LOCAL-CONSENT', 'DOED-CUSREC', 'DOC-EXEMPT'], 'Paper files closed');
        toDay('site', 60, 'Fixed clock: day 60'); O.store.update(function (s) { var g = gwOf('site', s); E.gateway.escalate(s, g); }, { action: 'Green channel escalation' });
        toDay('site', 62, 'Cabinet decision'); await offAll(P, 'MOFE-FOREST'); closeLanes(['DNPWC-BZ'], 'Buffer-zone consent recorded'); } },
      { say: 'Gateway 2 done: every decision is in the Entity Locker — 2 front-door interactions instead of 8 touch points', run: async function (P) { await tracker(P); } }
    ] });

  /* ================= Q · Gateway 3 Connect — 8 steps ================= */
  O.player.define({ id: 'Q', jump: jump(3), title: 'Hydropower 3/5 · Connect (to-be)', start: 'web', next: 'R', group: 'hydro', prepare: function (s) { stateAt(s, 2); },
    summary: CH + '3 of 5. Licence, grid and PPA filed in one step — the information and documents are already in the system — and processed together in parallel lanes. New here: the ministry decision above 100 MW, the e-signature on the iPad and the ERC concurrence lookup. Financial closure, the local IPO and commercial operation follow on the same tracker.',
    outcome: 'Gateway 3 is done: generation licence, grid connection, PPA, financial closure, IPO and COD are in the Entity Locker.',
    steps: [
      { say: 'Gateway 3 in one step: licence, grid and PPA — information retrieved, documents from the Entity Locker (interaction 5)', run: async function (P) { fileNow(['DOED-GEN', 'NEA-GRID', 'NEA-PPA'], 'Gateway 3 filed'); await tracker(P); } },
      { say: 'DoED: above 100 MW the ministry decides — forwards its recommendation to MoEWRI', run: async function (P) { advance(P, 20); var a = appOf('DOED-GEN'); await P.as('u-desk', { org: 'DOED' }); await P.go('#/M11-03/' + a.id); await P.click('[data-min="fwd"]', { after: 900 }); await P.idle(); } },
      { say: 'Records the ministry decision and recommends the licence to the approving authority', run: async function (P) { advance(P, 25); await P.click('[data-min="dec"]', { after: 900 }); await P.idle(); await P.click('[data-act="recommend"]:not(:disabled)', { after: 800 }); for (var k = 0; k < 2 && P.find('.modal [data-ok]'); k++) await P.click('.modal [data-ok]', { after: 900 }); await P.idle(); } },
      { say: 'Moves to the iPad', run: async function (P) { await P.device('tablet.html#/app'); } },
      { say: 'The DoED approving authority opens the decision and e-signs the generation licence on the iPad', run: async function (P) { var a = appOf('DOED-GEN'); await P.as('u-desk', { org: 'DOED' }); await P.go('#/app'); await P.click('a[href="#/decide/' + a.id + '"]', { timeout: 15000, after: 1500 }); await P.click('[data-approve]', { after: 1500 }); await P.idle(); await P.sleep(1000); } },
      { say: 'Back on the web', run: async function (P) { await P.device('index.html#/home'); } },
      { say: 'PPA lane: the Case Manager checks the ERC concurrence on the ERC status page; grid and PPA signed', run: async function (P) {
        advance(P, 30); closeLanes(['NEA-GRID'], 'Grid connection agreement recorded');
        O.store.update(function (s) { var f = fileOf('NEA-PPA', null, s); if (f.id && f.cur === 0) { E.offline.deliver(s, f.id, {}); E.offline.outcome(s, f.id, { text: 'Draft PPA agreed', ref: 'NEA-PPA-2083-216' }); } }, { action: 'Draft PPA agreed' });
        await offAll(P, 'NEA-PPA'); } },
      { say: 'Financial closure, the local IPO and the COD request filed in one step (interaction 6); four years later the plant runs — Gateway 3 done', run: async function (P) {
        advance(P, 34, 'The lenders sign'); fileNow(['DOED-FINCLOSE', 'SEBON-IPO', 'NEA-COD'], 'Financial closure, IPO and COD filed');
        advance(P, 15); closeLanes(['DOED-FINCLOSE', 'SEBON-IPO'], 'Financial closure and IPO recorded');
        advance(P, 1000, 'Construction complete'); closeLanes(['NEA-COD'], 'Commercial operation declared'); await tracker(P); } }
    ] });

  /* ================= R · Aftercare Operate — 6 steps ================= */
  O.player.define({ id: 'R', jump: jump(4), title: 'Hydropower 4/5 · Operate (to-be)', start: 'web', next: 'S', group: 'hydro', prepare: function (s) { stateAt(s, 3); },
    summary: CH + '4 of 5, a year after COD. New here: one yearly filing fans out to five agencies at once, and dividends go home in one case — DoI recommends and the bank remits through NRB. The compliance calendar shows what comes next.',
    outcome: 'the yearly filing and the dividend repatriation are done with 2 front-door interactions.',
    steps: [
      { say: 'One yearly filing in one step: royalty, progress, monitoring, labour, SSF and tax go out to five agencies (interaction 7)', run: async function (P) { fileNow(['DOED-ROYALTY', 'DOLOS-AUDIT', 'MOFE-MONREP'], 'Yearly filing'); await tracker(P); } },
      { say: 'They act in parallel: DoED and DoLOS online, MoFE, ERC and SSF through the Case Manager', run: async function (P) { advance(P, 5); closeLanes(['DOED-ROYALTY', 'DOLOS-AUDIT', 'MOFE-MONREP'], 'Yearly filing accepted'); await tracker(P); } },
      { say: 'Dividends home in one case (interaction 8): DoI recommends', run: async function (P) { fileNow(['DOI-REPAT', 'NRB-REPAT'], 'Repatriation filed'); advance(P, 8); await approve(P, 'DOI', 'DOI-REPAT'); } },
      { say: 'The bank remits the dividend; NRB records it in its own profile', run: async function (P) {
        var a = appOf('NRB-REPAT'); await P.as('u-desk', { org: 'NRB' }); await P.go('#/M11-03/' + a.id);
        await O.simulate({ system: 'bank', title: 'Outward remittance', subtitle: 'Dividend to ' + (HP.partnerName || HP.partner), steps: ['Checking the DoI recommendation and tax clearance…', 'Reporting to Nepal Rastra Bank…'], result: 'Remitted' });
        await P.click('[data-act="approve"]:not(:disabled)', { after: 1500 }); await P.idle(); await P.sleep(800); } },
      { say: 'The compliance calendar shows next year\'s filing', run: async function (P) { await asInv(P); await P.go('#/M14-01'); await P.sleep(1500); } },
      { say: 'Operate: 2 front-door interactions instead of 7 touch points', run: async function (P) { await tracker(P); } }
    ] });

  /* ================= S · Exit Transfer — 4 steps ================= */
  O.player.define({ id: 'S', jump: jump(5), title: 'Hydropower 5/5 · Transfer (to-be)', start: 'web', group: 'hydro', prepare: function (s) { stateAt(s, 4); },
    summary: CH + '5 of 5. The generation licence nears its end (the demo brings the date close). One filing for the share sale, transfer and handover; DoED, ERC and DoI review in parallel. The before → after page shows 9 front-door interactions used instead of 39 touch points.',
    outcome: 'the whole hydropower life cycle used 9 front-door interactions instead of 39 touch points.',
    steps: [
      { say: 'The licence is near its end: one filing for the share sale, transfer and handover (interaction 9)', run: async function (P) { fileNow(['DOED-TRANSFER', 'DOI-SHARESALE'], 'Transfer filed'); await tracker(P); } },
      { say: 'DoED, ERC and DoI review in parallel; the handover deed goes into the Entity Locker', run: async function (P) { advance(P, 20); closeLanes(['DOI-SHARESALE', 'DOED-TRANSFER'], 'Transfer and handover recorded'); await tracker(P); } },
      { say: 'Before → after: 9 front-door interactions instead of 39 touch points', run: async function (P) { await asInv(P); await P.go('#/hydro?biz=' + LK().id); await P.sleep(2500); var p = document.querySelector('.gw-panel'); if (p) await P.scrollTo(p, 'start'); await P.sleep(1500); } },
      { say: 'The NSWIIF Manager sees the whole case on one page', run: async function (P) { await P.as('u-case'); await P.go('#/case/' + caseOf().id); await P.sleep(2000); } }
    ] });
})(window.OSSC);
