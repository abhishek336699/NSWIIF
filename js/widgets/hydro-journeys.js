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
  function fillDraft(s, d) {
    var m = O.caf.build(d.services), pf = O.caf.prefill(s, d);
    Object.keys(m.sections).forEach(function (k) { m.sections[k].fields.forEach(function (fd) { var v = O.dossier.value(s, d.businessId, fd.key); if (v == null && pf[fd.key]) v = pf[fd.key][0]; if (v != null && v !== '') d.data[fd.key] = String(v); }); });
  }
  function quickApply(s, biz, plan, svcs) { var d = E.newDraft(s, biz.id, svcs, 'kya'); d.planId = plan ? plan.id : null; d.mode = 'ai'; fillDraft(s, d); d.signed = O.store.now(); return E.submitDraft(s, d, 'connectips').apps; }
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
    var u = s.users.find(function (x) { return x.id === 'u-cons'; });
    s.session.pendingUnit = HP.unit;
    var ans = O.clone(O.data.KYA_SAMPLE_HYDRO); ans.river = 'Lali Khola'; ans.site = O.data.siteCheck(ans, 'Lali Khola');
    var plan = E.savePlan(s, u, ans, { source: 'guided' }), biz = LK(s);
    profile(s, biz);
    var c = E.caseOf(s, biz.id); if (c) { c.caseManagerId = 'u-cm'; c.assignedAt = O.store.now(); }
    at(s, 1, 1); var est = quickApply(s, biz, plan, GW('start'));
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
    await P.as('u-cons', { biz: LK().id }); await P.go('#/M7-01', 'Apply for a service');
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
    } else if (who === 'case') await P.as('u-case'); else await P.as('u-cons', { biz: LK().id });
    await P.go('#/gateways?biz=' + LK().id); await P.sleep(900);
    var c = document.querySelector('.gw-cur'); if (c) await P.scrollTo(c, 'start'); await P.sleep(1200);
  }
  function consultOf() { return (S().consultations || []).find(function (x) { return x.appId === appOf('INVN-FDI').id; }) || {}; }
  var CH = 'Hydropower to-be, gateway ';

  /* ================= O · Gateway 1 Start (SLA 30 days) ================= */
  O.player.define({ id: 'O', title: 'Hydropower 1/5 · Start (to-be)', start: 'web', next: 'P', group: 'hydro', prepare: function (s) { base(s); },
    summary: CH + '1 of 5. The investor plans with the AI site wizard: river, MW and location give the forest, park, land and grid checks. One AI-assisted e-filing covers the investment approval, company, PAN, industry, NRB notice, survey licence and ward letter (as-is: 12 touch points; to-be: 2). Invest Nepal is the single approver and consults DoED in the system — the old unwritten concurrence, now a 5-day step. OCR, IRD, DoI, NRB and DoED act in parallel; the Case Manager gets the ward letter. No paper copies.',
    outcome: 'Gateway 1 is done within its 30-day clock: 2 front-door interactions; the investment approval, company, PAN, industry, inflow record, ward letter and survey licence are in the Entity Locker.',
    steps: [
      { say: 'One front door: the investor opens Know Your Approvals and chooses the guided questions', run: async function (P) { await P.as('u-cons'); await P.go('#/M2-01'); await P.click('[data-ai-act="guided"]', { timeout: 20000, after: 900 }); } },
      { say: 'A joint venture in energy: hydropower (run-of-river)', run: async function (P) { await pick(P, 'investorType', ['jv']); await pick(P, 'sector', ['energy']); await pick(P, 'activity', ['Hydropower (run-of-river)']); } },
      { say: 'NPR 42 billion and 216 MW: above 200 MW, so Invest Nepal is the single approver', run: async function (P) { await say(P, '42 billion'); await say(P, '216'); } },
      { say: 'The site: Koshi Province, Sankhuwasabha', run: async function (P) { await pick(P, 'province', ['Koshi']); await pick(P, 'district', ['Sankhuwasabha']); } },
      { say: 'AI site wizard: the river, MW and location give the forest, park, land and grid checks', run: async function (P) { await P.type('[data-site-river]', 'Lali Khola'); await P.click('[data-site-go]', { after: 900 }); await P.idle(25000); await P.sleep(1500); } },
      { say: 'Sells the power to NEA, community forest, 10% local shares, quarry', run: async function (P) { await pick(P, 'hydro', ['ppa', 'cfug', 'ipo', 'quarry']); } },
      { say: '420 staff (12 foreign), imports the turbines, a foreign loan and dividends home', run: async function (P) { await say(P, '420'); await say(P, '12'); await pick(P, 'trade', ['import']); await pick(P, 'fx', ['loan', 'repat']); } },
      { say: 'The roadmap: every clearance, and the green-channel gateway that carries it', run: async function (P) { await P.click('[data-ai-act="results"]', { timeout: 20000, after: 1200 }); await P.wait('.hy-reg'); await P.scrollTo('.hy-reg', 'start'); await P.sleep(2000); } },
      { say: 'Saves the plan for Lali Khola Hydropower Ltd. — front-door interaction 1 of 9', run: async function (P) {
        O.store.update(function (s) { s.session.pendingUnit = HP.unit; });
        await P.click('[data-save]', { after: 1200 }); await P.idle();
        O.store.update(function (s) { var b = LK(s); if (b.id) profile(s, b); }); } },
      { say: 'The NSWIIF Manager assigns Case Manager Sushila Rana to the one case', run: async function (P) { await P.as('u-case'); await P.go('#/case/' + caseOf().id); await P.choose('[data-cm-pick]', 'u-cm'); await P.click('[data-cm-assign]', { after: 1200 }); } },
      { say: 'Gateway 1, one e-filing: investment approval, company, PAN, industry, NRB notice, survey licence, ward letter', run: async function (P) { await pickServices(P, GW('start')); } },
      { say: 'AI-assisted mode: the project documents from the Entity Locker and the upload — DPR, financing plan, MoA', run: async function (P) { await startAi(P); } },
      { say: 'NSWIIF AI reads the documents and fills the form, field by field', run: async function (P) { await P.aiFill(); } },
      { say: 'The investor completes the fields the AI marked Missing, reviews and validates', run: async function (P) { await P.aiReview(); } },
      { say: 'Signs once and pays once — interaction 2 of 9; the 30-day gateway clock starts', run: async function (P) { await signPay(P); await tracker(P); } },
      { say: 'Invest Nepal desk consults DoED in the system — the old unwritten concurrence, now a written 5-day step', run: async function (P) {
        var a = appOf('INVN-FDI'); advance(P, 1, 'NSWIIF intake done');
        await P.as('u-desk', { org: 'INVN' }); await P.go('#/M11-03/' + a.id); await coi(P);
        await P.click('[data-act="refer"]', { after: 900 }); await P.choose('.modal [data-cto]', 'DOED');
        await P.type('.modal [data-csub]', 'Concurrence: Lali Khola 216 MW');
        await P.type('.modal [data-cdet]', 'Please confirm within 5 working days that the Lali Khola reach is free of other licences and fits the basin plan, before Invest Nepal approves the investment.', { fast: true });
        await P.click('.modal [data-csub-go]', { after: 1200 }); } },
      { say: 'DoED answers in 2 days, in the same case', run: async function (P) {
        advance(P, 2);
        await P.as('u-desk', { org: 'DOED' }); await P.go('#/M11-07?open=' + consultOf().id);
        await note(P, '[data-cr]', 'DoED concurs: no overlapping licence on the Lali Khola reach; the 216 MW layout fits the Arun basin plan.', '[data-csend]'); } },
      { say: 'Invest Nepal closes the consultation and approves — the single approver above NPR 6 bn', run: async function (P) {
        await P.as('u-desk', { org: 'INVN' }); await P.go('#/M11-07?tab=sent&open=' + consultOf().id);
        await note(P, '[data-cnote]', 'DoED concurrence received; approving the investment.', '[data-cclose]');
        await P.go('#/M11-03/' + appOf('INVN-FDI').id); await coi(P); await P.click('[data-act="approve"]:not(:disabled)', { after: 1500 }); await P.idle(); } },
      { say: 'OCR and IRD act in parallel: company registered, PAN issued', run: async function (P) { advance(P, 3); await approve(P, 'OCR', 'OCR-REG'); await approve(P, 'IRD', 'IRD-PAN'); } },
      { say: 'DoI registers the industry; the equity arrives through the bank and NRB records it', run: async function (P) {
        await approve(P, 'DOI', 'DOI-IND');
        await O.simulate({ system: 'bank', title: 'Inward remittance', subtitle: 'USD 38 million equity from ' + (HP.partnerName || HP.partner), steps: ['SWIFT MT103 received by Koshi Commercial Bank…', 'Prior notice to Nepal Rastra Bank…'], result: 'NRB notified' });
        await approve(P, 'NRB', 'NRB-FDI'); } },
      { say: 'The Case Manager brings the ward recommendation from the ward office — no visit by the investor', run: async function (P) { advance(P, 4); await offAll(P, 'WARD-REC'); } },
      { say: 'DoED issues the survey licence — e-filed, no paper copies', run: async function (P) { advance(P, 6); await approve(P, 'DOED', 'DOED-SURVEY'); } },
      { say: 'Gateway 1 done inside its 30-day clock: 2 front-door interactions instead of 12 touch points', run: async function (P) { await tracker(P); } }
    ] });

  /* ================= P · Gateway 2 Site (green channel, SLA 60 days after EIA) ================= */
  O.player.define({ id: 'P', jump: jump(2), title: 'Hydropower 2/5 · Site — green channel (to-be)', start: 'web', next: 'Q', group: 'hydro', prepare: function (s) { stateAt(s, 1); },
    summary: CH + '2 of 5, about 10 months later. With the EIA ready, the investor files once for the green channel: EIA, forest land and felling, buffer zone, land acquisition, local and CFUG consents and the customs concession (as-is: 8 touch points; to-be: 2). The fixed clock runs: day 21 one joint field check on the iPhone; one query from MoFE pauses the clock until the investor answers; day 45 MoFE recommends; day 60 the Cabinet has not decided, so the case escalates automatically to L2. The Case Manager works the paper lanes in parallel; the DoED letter reaches Customs through NNSW with no investor step.',
    outcome: 'Gateway 2 is done: 2 front-door interactions; the EIA, forest, felling, buffer-zone, land and local decisions and the customs concession are in the Entity Locker.',
    steps: [
      { say: 'Gateway 2, the green channel: one filing with the EIA — eight approvals, one form', run: async function (P) { await pickServices(P, GW('site')); } },
      { say: 'AI-assisted mode with the EIA report, forest inventory, cadastral maps and consents', run: async function (P) { await startAi(P); } },
      { say: 'NSWIIF AI fills the form from the project documents', run: async function (P) { await P.aiFill(); } },
      { say: 'The investor completes the free-text fields and validates', run: async function (P) { await P.aiReview(); } },
      { say: 'Signs and pays once — interaction 3 of 9; day 0 of the fixed clock', run: async function (P) { await signPay(P); await tracker(P); } },
      { say: 'The Case Manager sees eight lanes running in parallel', run: async function (P) { await tracker(P, 'cm'); } },
      { say: 'The paper lanes go out on day 0: one diary number each, no paper copies', run: async function (P) {
        await offSteps(P, 'MOFE-EIA', 1);
        O.store.update(function (s) { ['MOFE-FOREST', 'DFO-FELL', 'DNPWC-BZ', 'LAND-ACQ', 'LOCAL-CONSENT'].forEach(function (svc) { var f = fileOf(svc, null, s); if (f.id && E.offline.leg(f).status === 'pending') E.offline.deliver(s, f.id, { method: 'Hand delivery' }); }); }, { action: 'Paper lanes delivered' });
        await P.go('#/cm/offline', 'Offline coordination'); await P.sleep(1800); } },
      { say: 'Day 21: one joint field check — EIA, forest, land and park together', run: async function (P) {
        toDay('site', 21, 'Joint field check');
        O.store.update(function (s) {
          var a = E.app(s, appOf('MOFE-EIA', s).id), j = E.insp2.raise(s, a, { kind: 'joint', agencies: ['DOED'], purpose: 'Joint field check of the green channel: EIA, forest land, buffer zone and land parcels (MoFE, DoED; DFO, DNPWC and CDO join through the Case Manager)', by: s.meta.today, internalBy: 'Joint Secretary, MoFE' });
          E.insp2.approve(s, j); E.insp2.ack(s, j, 'DOED'); E.insp2.schedule(s, j, s.meta.today, '09:30');
          j.status = 'confirmed'; (j.history = j.history || []).push({ at: O.store.now(), text: 'Slot confirmed by the investor', status: 'confirmed' }); s.session.hydroInsp = j.id;
        }, { action: 'Joint field check arranged' });
        await P.as('u-cons', { biz: LK().id }); await P.go('#/M12-01'); await P.sleep(1200); } },
      { say: 'The MoFE inspector opens the iPhone app at the site', run: async function (P) { await P.as('u-desk', { org: 'MOFE' }); await P.device('mobile.html#/M12-02'); } },
      { say: 'Records the joint checklist and geo-tagged photos — one shared map record for all agencies', run: async function (P) { var id = S().session.hydroInsp; await P.go('#/M12-04/' + id); await P.click('[data-fillall]', { after: 700 }); var ph = P.find('[data-photo]'); if (ph) await P.click(ph, { after: 500 }); } },
      { say: 'Signs off and syncs the report', run: async function (P) { var id = S().session.hydroInsp; await P.go('#/M12-05/' + id); var sg = Array.prototype.slice.call(document.querySelectorAll('[data-demo-sign]')); for (var i = 0; i < sg.length; i++) await P.click(sg[i]); await P.click('[data-submit]', { after: 1500 }); await P.go('#/M12-02'); if (S().session.offline) await P.click('[data-net]', { after: 1200 }); } },
      { say: 'Back on the web: the field check is on the shared clock', run: async function (P) { await P.device('index.html#/home'); } },
      { say: 'Day 30: MoFE sends its one query; the Case Manager records it and the clock pauses', run: async function (P) {
        mark('site', 'field', 'Day 21: joint field check recorded (EIA, forest, land, park)'); toDay('site', 30, 'MoFE query');
        await tracker(P, 'cm'); await P.click('[data-gw-q]', { after: 800 }); await P.choose('.modal [data-gq-from]', 'MOFE');
        await P.type('.modal [data-gq-text]', QUERY, { fast: true }); await P.click('.modal [data-gq-ok]', { after: 1200 }); await P.sleep(1200); } },
      { say: 'The investor answers once — interaction 4 of 9; the clock runs again (6 days paused, not restarted)', run: async function (P) {
        advance(P, 6, 'The investor prepares the answer'); await tracker(P);
        await P.type('[data-gw-ans]', ANSWER, { fast: true }); await P.click('[data-gw-answer]', { after: 1200 }); await P.sleep(1200); } },
      { say: 'Day 45: MoFE recommends — the Case Manager scans the EIA approval into the Entity Locker', run: async function (P) { toDay('site', 45, 'MoFE decision'); await offAll(P, 'MOFE-EIA'); mark('site', 'mofe', 'Day 45: MoFE recommends — EIA approved'); } },
      { say: 'In parallel: land acquisition — CDO committee and Land Revenue Office', run: async function (P) { await offAll(P, 'LAND-ACQ'); } },
      { say: 'Tree felling (provincial) and the local, CFUG and quarry consents close the same way', run: async function (P) { closeLanes(['DFO-FELL', 'LOCAL-CONSENT'], 'Felling permit and local consents recorded'); await tracker(P, 'cm'); } },
      { say: 'DoED\'s customs letter goes to Customs through NNSW — no investor step', run: async function (P) {
        await approve(P, 'DOED', 'DOED-CUSREC');
        await O.simulate({ system: 'nnsw', title: 'Sent through NNSW', steps: ['Attaching the DoED recommendation letter…', 'Lodged with the Department of Customs'], result: 'Lodged' });
        await approve(P, 'DOC', 'DOC-EXEMPT'); } },
      { say: 'Day 60: no Cabinet decision on forest land and the buffer zone — escalated automatically to L2', run: async function (P) {
        toDay('site', 60, 'Fixed clock: day 60');
        O.store.update(function (s) { var g = gwOf('site', s); E.gateway.escalate(s, g); }, { action: 'Green channel escalation' });
        await P.as('u-case'); await P.go('#/M15-04?lvl=2'); await P.sleep(2200); } },
      { say: 'The NSWIIF Head follows up; the Cabinet decides on day 62 — forest land and buffer zone approved', run: async function (P) {
        toDay('site', 62, 'Cabinet decision'); await offAll(P, 'MOFE-FOREST'); closeLanes(['DNPWC-BZ'], 'Buffer-zone consent recorded'); } },
      { say: 'Gateway 2 done: 2 front-door interactions instead of 8 touch points', run: async function (P) { await tracker(P); } }
    ] });

  /* ================= Q · Gateway 3 Connect (SLA 120 days) ================= */
  O.player.define({ id: 'Q', jump: jump(3), title: 'Hydropower 3/5 · Connect (to-be)', start: 'web', next: 'R', group: 'hydro', prepare: function (s) { stateAt(s, 2); },
    summary: CH + '3 of 5. One filing for the generation licence, grid connection and PPA — processed together in parallel lanes, with legal time limits for NEA and ERC (as-is: 6 touch points; to-be: 2). DoED forwards to the ministry above 100 MW and the approving authority signs on the iPad. The Case Manager works the NEA grid and PPA lanes and checks the ERC concurrence. A second filing covers financial closure, the local-share IPO and, after construction, the joint COD test.',
    outcome: 'Gateway 3 is done: the generation licence, grid connection agreement, PPA, financial closure, IPO approval and COD certificate are in the Entity Locker.',
    steps: [
      { say: 'Gateway 3: one filing for the generation licence, grid connection and PPA — processed together', run: async function (P) { await pickServices(P, ['DOED-GEN', 'NEA-GRID', 'NEA-PPA']); } },
      { say: 'AI-assisted mode: DPR, EIA approval from the locker, grid impact study, draft PPA', run: async function (P) { await startAi(P); } },
      { say: 'NSWIIF AI fills the form', run: async function (P) { await P.aiFill(); } },
      { say: 'Reviews, signs and pays once — interaction 5 of 9; the 120-day clock starts', run: async function (P) { await P.aiReview(); await signPay(P); } },
      { say: 'Three lanes in parallel: DoED licence, NEA grid, PPA with ERC — each with a published limit', run: async function (P) { await tracker(P, 'cm'); } },
      { say: 'DoED: above 100 MW the ministry decides — forwards its recommendation to MoEWRI', run: async function (P) { advance(P, 20); var a = appOf('DOED-GEN'); await P.as('u-desk', { org: 'DOED' }); await P.go('#/M11-03/' + a.id); await coi(P); await P.click('[data-min="fwd"]', { after: 900 }); await P.idle(); } },
      { say: 'Records the ministry decision when the letter arrives', run: async function (P) { advance(P, 25); await P.click('[data-min="dec"]', { after: 900 }); await P.idle(); } },
      { say: 'Recommends the licence to the approving authority', run: async function (P) { await P.click('[data-act="recommend"]:not(:disabled)', { after: 800 }); for (var k = 0; k < 2 && P.find('.modal [data-ok]'); k++) await P.click('.modal [data-ok]', { after: 900 }); await P.idle(); } },
      { say: 'Moves to the iPad', run: async function (P) { await P.device('tablet.html#/app'); } },
      { say: 'The DoED approving authority opens the decision', run: async function (P) { var a = appOf('DOED-GEN'); await P.as('u-desk', { org: 'DOED' }); await P.go('#/app'); await P.click('a[href="#/decide/' + a.id + '"]', { timeout: 15000, after: 1500 }); } },
      { say: 'Approves and e-signs the generation licence on the iPad', run: async function (P) { await P.click('[data-approve]', { after: 1500 }); await P.idle(); await P.sleep(1000); } },
      { say: 'Back on the web', run: async function (P) { await P.device('index.html#/home'); } },
      { say: 'Grid lane: NEA\'s grid impact study and connection agreement, inside its 45-day limit', run: async function (P) { await offAll(P, 'NEA-GRID'); } },
      { say: 'PPA lane: draft PPA, ERC concurrence on the ERC status page, PPA signed', run: async function (P) { advance(P, 30); await offAll(P, 'NEA-PPA'); } },
      { say: 'Licence, grid and PPA done within the 120-day clock', run: async function (P) { await tracker(P); } },
      { say: 'Financial closure, the local-share IPO and the COD request — one filing, interaction 6 of 9', run: async function (P) { advance(P, 34, 'The lenders sign'); await pickServices(P, ['DOED-FINCLOSE', 'SEBON-IPO', 'NEA-COD']); await startAi(P); await P.aiFill(); } },
      { say: 'Reviews, signs and pays', run: async function (P) { await P.aiReview(); await signPay(P); } },
      { say: 'DoED acknowledges financial closure; the issue manager and SEBON clear the 10% local IPO', run: async function (P) { advance(P, 15); await approve(P, 'DOED', 'DOED-FINCLOSE'); closeLanes(['SEBON-IPO'], 'IPO approved by SEBON'); } },
      { say: 'Four years of construction later: joint COD test; NEA declares COD and registers the royalty', run: async function (P) { advance(P, 1000, 'Construction complete'); await offAll(P, 'NEA-COD'); } },
      { say: 'Gateway 3 done: 2 front-door interactions instead of 6 touch points', run: async function (P) { await tracker(P); } }
    ] });

  /* ================= R · Aftercare Operate (online) ================= */
  O.player.define({ id: 'R', jump: jump(4), title: 'Hydropower 4/5 · Operate (to-be)', start: 'web', next: 'S', group: 'hydro', prepare: function (s) { stateAt(s, 3); },
    summary: CH + '4 of 5, a year after COD. One yearly filing goes out to every agency: royalty and progress to DoED and the labour audit to DoLOS online; monitoring to MoFE, ERC and SSF through the Case Manager. Dividends go home in one case: DoI recommends and the bank remits through NRB (as-is: 7 touch points; to-be: 2).',
    outcome: 'the yearly filing and the dividend repatriation are done with 2 front-door interactions.',
    steps: [
      { say: 'One yearly filing: royalty, progress, monitoring, ERC, labour, SSF and tax', run: async function (P) { await pickServices(P, ['DOED-ROYALTY', 'DOLOS-AUDIT', 'MOFE-MONREP']); await startAi(P); } },
      { say: 'NSWIIF AI fills it from the year\'s reports: royalty statement, meter data, audit', run: async function (P) { await P.aiFill(); } },
      { say: 'Reviews, signs and pays — interaction 7 of 9', run: async function (P) { await P.aiReview(); await signPay(P); } },
      { say: 'It fans out: DoED and DoLOS receive it online', run: async function (P) { advance(P, 5); await approve(P, 'DOED', 'DOED-ROYALTY'); await approve(P, 'DOLOS', 'DOLOS-AUDIT'); } },
      { say: 'MoFE, ERC and SSF get theirs through the Case Manager', run: async function (P) { await offAll(P, 'MOFE-MONREP'); } },
      { say: 'Dividends home: the DoI recommendation and the bank in one case — interaction 8 of 9', run: async function (P) { await pickServices(P, ['DOI-REPAT', 'NRB-REPAT']); await startAi(P); await P.aiFill(); } },
      { say: 'Reviews, signs and submits', run: async function (P) { await P.aiReview(); await signPay(P); } },
      { say: 'DoI recommends; the bank remits through NRB', run: async function (P) {
        advance(P, 8); await approve(P, 'DOI', 'DOI-REPAT');
        await O.simulate({ system: 'bank', title: 'Outward remittance', subtitle: 'Dividend to ' + (HP.partnerName || HP.partner), steps: ['Checking the DoI recommendation and tax clearance…', 'Reporting to Nepal Rastra Bank…'], result: 'Remitted' });
        await approve(P, 'NRB', 'NRB-REPAT'); } },
      { say: 'The compliance calendar shows next year\'s filing', run: async function (P) { await P.as('u-cons', { biz: LK().id }); await P.go('#/M14-01'); await P.sleep(1500); } },
      { say: 'Operate: 2 front-door interactions instead of 7 touch points', run: async function (P) { await tracker(P); } }
    ] });

  /* ================= S · Exit Transfer (SLA 60 days) ================= */
  O.player.define({ id: 'S', jump: jump(5), title: 'Hydropower 5/5 · Transfer (to-be)', start: 'web', group: 'hydro', prepare: function (s) { stateAt(s, 4); },
    summary: CH + '5 of 5. The generation licence nears its end (the demo brings the date close). One filing covers the share sale, transfer and handover; DoED, ERC and DoI review in parallel (as-is: 6 touch points; to-be: 1). The before → after page shows 9 front-door interactions used instead of 39 touch points.',
    outcome: 'the whole hydropower life cycle used 9 front-door interactions instead of 39 touch points.',
    steps: [
      { say: 'The licence is near its end: one filing for the share sale, transfer and handover', run: async function (P) { await pickServices(P, ['DOED-TRANSFER', 'DOI-SHARESALE']); await startAi(P); } },
      { say: 'NSWIIF AI fills it from the valuation, sale agreement and tax clearance', run: async function (P) { await P.aiFill(); } },
      { say: 'Reviews, signs and pays — interaction 9 of 9; the 60-day clock starts', run: async function (P) { await P.aiReview(); await signPay(P); } },
      { say: 'DoED, ERC and DoI review in parallel: DoI approves the share sale', run: async function (P) { advance(P, 10); await approve(P, 'DOI', 'DOI-SHARESALE'); } },
      { say: 'DoED valuation and ERC close-out; the handover deed goes into the Entity Locker', run: async function (P) { advance(P, 20); await offAll(P, 'DOED-TRANSFER'); } },
      { say: 'Before → after: 9 front-door interactions instead of 39 touch points', run: async function (P) { await P.as('u-cons', { biz: LK().id }); await P.go('#/hydro?biz=' + LK().id); await P.sleep(2500); var p = document.querySelector('.gw-panel'); if (p) await P.scrollTo(p, 'start'); await P.sleep(1500); } },
      { say: 'The NSWIIF Manager sees the whole case on one page', run: async function (P) { await P.as('u-case'); await P.go('#/case/' + caseOf().id); await P.sleep(2000); } }
    ] });
})(window.OSSC);
