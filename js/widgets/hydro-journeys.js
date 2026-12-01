/* =====================================================================
   Hydropower project journey — Lali Khola Hydropower Ltd., 216 MW (fictional)
   Five chapters O–S, one per stage of the energy clearances register
   (js/data/hydro.js): Establish, Ground, Commission, Operate, Exit.
   - Online channels: the authority processes in its own profile.
   - Paper / in-person channels: the investor applies online; the Case
     Manager carries the file (js/core/offline.js, CM-06/CM-07).
   Each chapter builds its own starting data with O.hydro.stateAt(s, n)
   (the results of the earlier chapters, made through the same engine
   functions), so it plays alone or as part of "Play all chapters".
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
  /* working-day offsets of each chapter's start from the demo's "today" */
  var START = [0, 0, 180, 420, 700, 760];

  /* ---------- Builder: the project as it stands after chapter n (n = 0…4) ---------- */
  function quickApply(s, biz, plan, svcs) { var d = E.newDraft(s, biz.id, svcs, 'kya'); d.planId = plan ? plan.id : null; d.signed = O.store.now(); return E.submitDraft(s, d, 'connectips').apps; }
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
      E.offline.forApp(s, a.id, 'copies').forEach(function (f) { finishFile(s, f); });
    });
  }
  function at(s, n, extra) { var base = s.meta.hydroBase || (s.meta.hydroBase = s.meta.today); s.meta.today = O.clock.addWorkingDays(base, START[n] + (extra || 0)); }
  function profile(s, biz) {
    biz.type = 'jv'; biz.foreignShare = HP.foreignShare; biz.nameNe = HP.unitNe; biz.investment = HP.investment;
    biz.profile = Object.assign(biz.profile || {}, { capacity: HP.mw + ' MW', products: 'Electricity (run-of-river hydropower, ' + HP.mw + ' MW)',
      shareholders: [{ name: HP.partner, nationality: 'Singapore', pct: HP.foreignShare }, { name: HP.partnerNp, nationality: 'Nepal', pct: 100 - HP.foreignShare }] });
    biz.location = Object.assign(biz.location || {}, { province: 'Koshi', district: 'Sankhuwasabha', municipality: 'Project-area rural municipality' });
  }
  function stateAt(s, n) {
    if (!n) return;
    at(s, 1);
    var u = s.users.find(function (x) { return x.id === 'u-cons'; });
    s.session.pendingUnit = HP.unit;
    var plan = E.savePlan(s, u, O.clone(O.data.KYA_SAMPLE_HYDRO), { source: 'guided' }), biz = LK(s);
    profile(s, biz);
    var c = E.caseOf(s, biz.id); if (c) { c.caseManagerId = 'u-cm'; c.assignedAt = O.store.now(); }
    at(s, 1, 2); var est = quickApply(s, biz, plan, ['INVN-FDI', 'OCR-REG', 'IRD-PAN', 'DOI-IND', 'NRB-FDI']);
    at(s, 1, 20); settle(s, est);
    at(s, 1, 30); var sv = quickApply(s, biz, plan, ['DOED-SURVEY']); at(s, 1, 55); settle(s, sv);
    if (n >= 2) {
      at(s, 2); var gr = quickApply(s, biz, plan, ['MOFE-EIA', 'MOFE-FOREST', 'DFO-FELL', 'DNPWC-BZ', 'LAND-ACQ', 'LOCAL-CONSENT', 'DOED-CUSREC']);
      at(s, 2, 150); settle(s, gr);
      var cu = quickApply(s, biz, plan, ['DOC-EXEMPT']); at(s, 2, 165); settle(s, cu);
    }
    if (n >= 3) {
      at(s, 3); var cm = quickApply(s, biz, plan, ['DOED-GEN', 'NEA-GRID', 'NEA-PPA']); at(s, 3, 120); settle(s, cm);
      var fc = quickApply(s, biz, plan, ['DOED-FINCLOSE', 'SEBON-IPO']); at(s, 3, 200); settle(s, fc);
    }
    if (n >= 4) {
      at(s, 4); var op = quickApply(s, biz, plan, ['NEA-COD', 'DOLOS-AUDIT', 'MOFE-MONREP']); at(s, 4, 30); settle(s, op);
      /* Exit chapter: the demo brings the end of the generation licence close to today */
      var gl = (s.documents || []).find(function (d) { return d.businessId === biz.id && d.type === 'cert-DOED-GEN'; });
      at(s, 5); if (gl) gl.expiry = O.clock.addWorkingDays(s.meta.today, 40);
    } else at(s, n + 1);
    s.session.businessId = biz.id;
    O.notify && (s.notifications || []).forEach(function (x) { x.read = true; });
  }
  /* Chained play ("Play all chapters"): keep the real data and move the demo clock to the next chapter */
  function jump(n) { return function (s) { s.meta.today = O.clock.addWorkingDays(s.meta.today, START[n] - START[n - 1]); if (n === 5) { var gl = (s.documents || []).find(function (d) { return d.businessId === LK(s).id && d.type === 'cert-DOED-GEN'; }); if (gl) gl.expiry = O.clock.addWorkingDays(s.meta.today, 40); } }; }
  O.hydro = { stateAt: stateAt, biz: LK, app: appOf, file: fileOf };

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
  async function fillCaf(P) {
    for (var n = 0; n < 10; n++) {
      await P.fillRequired('.caf-form');
      var up = P.find('[data-upload-all]'); if (up) { await P.click(up, { after: 800 }); await P.idle(); }
      if (P.find('[data-agree]') || P.find('[data-az-do]') || P.find('[data-az-method]')) return;
      await P.click({ text: 'Save and continue', sel: '.caf .card-foot a' }, { after: 900 });
    }
    throw new Error('The declaration step was not reached.');
  }
  async function pay(P) {
    if (/M8-01/.test(location.hash)) await P.click({ text: 'Choose payment method' }, { after: 900 });
    if (/M8-02/.test(location.hash)) await P.click('[data-pay]', { after: 1500 });
    await P.idle(); await P.sleep(1000);
  }
  /* The investor applies on M7-01: ticks the services, one Common Application Form, signs, pays */
  async function pickServices(P, svcs) {
    await P.as('u-cons', { biz: LK().id }); await P.go('#/M7-01', 'Apply for a service');
    for (var i = 0; i < svcs.length; i++) await P.click('[data-pick="' + svcs[i] + '"]', { after: 350 });
    await P.sleep(900);
  }
  async function openForm(P) { await P.click('[data-start]:not(:disabled)', { after: 1200 }); await P.click('[data-mode="manual"]', { timeout: 15000, after: 1000 }); await P.wait('.caf-form'); }
  async function signPay(P) { await P.click('[data-agree]'); await P.click('[data-sign="otp"]', { after: 1200 }); await P.click('[data-topay]:not(:disabled)', { timeout: 15000, after: 1000 }); await pay(P); }
  /* An agency approves in its own profile */
  async function approve(P, org, svc) {
    var a = appOf(svc); if (!a.id) throw new Error('No application for ' + svc + ' was found.');
    await P.as('u-desk', { org: org }); await P.go('#/M11-03/' + a.id); await coi(P);
    await P.click('[data-act="approve"]:not(:disabled)', { after: 1500 }); await P.idle(); await P.sleep(800);
  }
  /* The Case Manager moves a paper file: one action per call (deliver, outcome, lookup + outcome, scan to locker) */
  async function offAct(P) {
    if (P.find('[data-off-close]')) { await P.click('[data-off-close]', { after: 900 }); await P.idle(); await P.sleep(700); return 'close'; }
    if (P.find('[data-off-deliver]')) { await P.click('[data-off-deliver]', { after: 900 }); return 'deliver'; }
    if (P.find('[data-off-lookup]')) { await P.click('[data-off-lookup]', { after: 500 }); await P.idle(); }
    if (P.find('[data-off-outcome]')) { await P.click('[data-off-outcome]', { after: 900 }); return 'outcome'; }
    return null;
  }
  async function offOpen(P, svc, kind) {
    var f = fileOf(svc, kind); if (!f.id) throw new Error('No offline file for ' + svc + ' was found.');
    if ((O.persona() || {}).id !== 'u-cm') await P.as('u-cm');
    if (location.hash !== '#/cm/offline/' + f.id) await P.go('#/cm/offline/' + f.id);
    return f;
  }
  async function offSteps(P, svc, n, kind) { await offOpen(P, svc, kind); for (var i = 0; i < n; i++) { var r = await offAct(P); if (!r || r === 'close') break; } }
  async function offAll(P, svc, kind) { await offOpen(P, svc, kind); for (var i = 0; i < 20; i++) { var r = await offAct(P); if (!r || r === 'close') break; } }
  async function register(P) { await P.as('u-cons', { biz: LK().id }); await P.go('#/hydro?biz=' + LK().id); await P.sleep(800); var t = document.querySelector('.hy-reg'); if (t) t.scrollIntoView({ block: 'start' }); await P.sleep(1500); }
  var CH = 'Hydropower project (216 MW) — chapter ';

  /* ================= Chapter 1 · Establish (clearances 1–4) ================= */
  O.player.define({ id: 'O', title: 'Hydropower 1/5 · Establish', start: 'web', next: 'P', group: 'hydro',
    summary: CH + '1. The investor finds the 19 clearances with Know Your Approvals (joint venture, 216 MW run-of-river in Sankhuwasabha) and saves the plan as Lali Khola Hydropower Ltd. The NSWIIF Manager assigns Case Manager Sushila Rana. One application form covers the investment approval, company, PAN, industry and FDI recording: Invest Nepal, OCR, IRD, DoI and NRB each approve in their own profile. DoED issues the survey licence on its portal and the Case Manager delivers the 3 hard copies.',
    outcome: 'the company is registered, the investment and FDI approval, PAN, industry registration, inflow record and survey licence are in the Entity Locker.',
    steps: [
      { say: 'The investor opens Know Your Approvals and chooses the guided questions', run: async function (P) { await P.as('u-cons'); await P.go('#/M2-01'); await P.click('[data-ai-act="guided"]', { timeout: 20000, after: 900 }); } },
      { say: 'A joint venture in energy: hydropower (run-of-river)', run: async function (P) { await pick(P, 'investorType', ['jv']); await pick(P, 'sector', ['energy']); await pick(P, 'activity', ['Hydropower (run-of-river)']); } },
      { say: 'NPR 42 billion and 216 MW — above 200 MW, so Invest Nepal handles it', run: async function (P) { await say(P, '42 billion'); await say(P, '216'); } },
      { say: 'Koshi Province, Sankhuwasabha; private land to be acquired', run: async function (P) { await pick(P, 'province', ['Koshi']); await pick(P, 'district', ['Sankhuwasabha']); await pick(P, 'land', ['acquire']); } },
      { say: 'Forest, river and a buffer zone; sells to NEA, community forest, 10% local shares, quarry', run: async function (P) { await pick(P, 'env', ['forest', 'river', 'protected']); await pick(P, 'hydro', ['ppa', 'cfug', 'ipo', 'quarry']); } },
      { say: '420 staff (12 foreign), imports turbines, foreign loan and repatriation', run: async function (P) { await say(P, '420'); await say(P, '12'); await pick(P, 'trade', ['import']); await pick(P, 'fx', ['loan', 'repat']); } },
      { say: 'The roadmap shows the hydropower clearances register: 19 rows, tier, channel and time', run: async function (P) { await P.click('[data-ai-act="results"]', { timeout: 20000, after: 1200 }); await P.wait('.hy-reg'); var t = document.querySelector('.hy-reg'); if (t) t.scrollIntoView({ block: 'center' }); await P.sleep(2500); } },
      { say: 'Saves the plan for the new company, Lali Khola Hydropower Ltd.', run: async function (P) {
        O.store.update(function (s) { s.session.pendingUnit = HP.unit; });
        await P.click('[data-save]', { after: 1200 }); await P.idle();
        O.store.update(function (s) { var b = LK(s); if (b.id) profile(s, b); }); } },
      { say: 'The NSWIIF Manager opens the new case and assigns Case Manager Sushila Rana', run: async function (P) { await P.as('u-case'); await P.go('#/case/' + caseOf().id); await P.choose('[data-cm-pick]', 'u-cm'); await P.click('[data-cm-assign]', { after: 1200 }); } },
      { say: 'The investor ticks the five establishment approvals', run: async function (P) { await pickServices(P, ['INVN-FDI', 'OCR-REG', 'IRD-PAN', 'DOI-IND', 'NRB-FDI']); } },
      { say: 'One Common Application Form: shared details asked once', run: async function (P) { await openForm(P); await fillCaf(P); } },
      { say: 'Signs with an OTP and pays once', run: async function (P) { await signPay(P); } },
      { say: 'Invest Nepal desk: the investment and FDI approval (above 200 MW)', run: async function (P) { await approve(P, 'INVN', 'INVN-FDI'); } },
      { say: 'Office of the Company Registrar registers the company (CAMIS)', run: async function (P) { await approve(P, 'OCR', 'OCR-REG'); } },
      { say: 'Inland Revenue Department issues the PAN', run: async function (P) { await approve(P, 'IRD', 'IRD-PAN'); } },
      { say: 'Department of Industry registers the industry (IMIS)', run: async function (P) { await approve(P, 'DOI', 'DOI-IND'); } },
      { say: 'The first equity tranche arrives through the bank; NRB records it', run: async function (P) {
        await O.simulate({ system: 'bank', title: 'Inward remittance', subtitle: 'USD equity from ' + HP.partner, steps: ['SWIFT message received…', 'Reporting the inflow to Nepal Rastra Bank…'], result: 'Reported to NRB' });
        await approve(P, 'NRB', 'NRB-FDI'); } },
      { say: 'The investor applies for the survey licence (DoED portal)', run: async function (P) { await pickServices(P, ['DOED-SURVEY']); await openForm(P); await fillCaf(P); await signPay(P); } },
      { say: 'DoED issues the survey licence (valid 5 years)', run: async function (P) { await approve(P, 'DOED', 'DOED-SURVEY'); } },
      { say: '"Portal + 3 copies": the Case Manager delivers the hard copies to DoED', run: async function (P) { await offAll(P, 'DOED-SURVEY', 'copies'); await P.sleep(900); } },
      { say: 'The register shows stage 2 done for Lali Khola', run: async function (P) { await register(P); } }
    ] });

  /* ================= Chapter 2 · Ground (clearances 5–11) ================= */
  O.player.define({ id: 'P', jump: jump(2), title: 'Hydropower 2/5 · Ground', start: 'web', next: 'Q', group: 'hydro', prepare: function (s) { stateAt(s, 1); },
    summary: CH + '2, about 9 months later. The investor applies online, in one form, for the EIA, forest land, tree felling, buffer zone, land acquisition and local consents — all paper or in-person offices — and for the DoED customs letter. The Case Manager carries each file: DoED ToR, public hearing, MoFE, DFO site survey, Council of Ministers, DNPWC and Cabinet, CDO committee and LRO, municipality and CFUGs. The land file stalls and the NSWIIF Manager escalates it to L2. DoED and the Department of Customs give the duty concession online.',
    outcome: 'the EIA, forest, felling, buffer-zone, land and local decisions are in the Entity Locker, and the customs concession is approved.',
    steps: [
      { say: 'The investor ticks the six paper clearances and the DoED customs letter', run: async function (P) { await pickServices(P, ['MOFE-EIA', 'MOFE-FOREST', 'DFO-FELL', 'DNPWC-BZ', 'LAND-ACQ', 'LOCAL-CONSENT', 'DOED-CUSREC']); } },
      { say: 'Fills one form; the review says which offices work on paper', run: async function (P) { await openForm(P); await fillCaf(P); var r = P.find({ text: 'Review', sel: '.caf-steps a' }); if (r) { await P.click(r, { after: 900 }); await P.sleep(1500); await P.click({ text: 'Save and continue', sel: '.caf .card-foot a' }, { after: 900 }); } } },
      { say: 'Signs and submits once — the Case Manager gets six offline files', run: async function (P) { await signPay(P); } },
      { say: 'Case Manager: Offline coordination shows the files and where each one is', run: async function (P) { await P.as('u-cm'); await P.go('#/cm/offline', 'Offline coordination'); await P.sleep(1500); } },
      { say: 'EIA: delivers the scoping document to DoED; ToR recommended', run: async function (P) { await offSteps(P, 'MOFE-EIA', 2); } },
      { say: 'EIA: public hearing in the project area; minutes recorded', run: async function (P) { await offSteps(P, 'MOFE-EIA', 2); } },
      { say: 'EIA: MoFE approves; the Case Manager scans the approval into the Entity Locker', run: async function (P) { await offAll(P, 'MOFE-EIA'); } },
      { say: 'Forest land: MoFE, DFO field visit, Council of Ministers decision', run: async function (P) { await offAll(P, 'MOFE-FOREST'); } },
      { say: 'Tree felling: Division Forest Office site survey and permit (provincial)', run: async function (P) { await offAll(P, 'DFO-FELL'); } },
      { say: 'Buffer zone: DNPWC review, Cabinet decision', run: async function (P) { await offAll(P, 'DNPWC-BZ'); } },
      { say: 'Land acquisition: CDO notice delivered and published; file goes to the compensation committee', run: async function (P) { await offSteps(P, 'LAND-ACQ', 3); } },
      { say: 'No movement for weeks: the Case Manager raises it as an issue (L1)', run: async function (P) { await offOpen(P, 'LAND-ACQ'); await P.click('[data-off-stall]', { after: 1000 }); } },
      { say: 'The NSWIIF Manager escalates it to L2 (NSWIIF Head)', run: async function (P) {
        var iss = fileOf('LAND-ACQ').issueId; await P.as('u-case'); await P.go('#/M15-04?lvl=1'); await P.click('[data-eesc="' + iss + '"]', { after: 700 });
        await P.type('.modal [data-en]', 'Compensation committee has not met for 6 weeks; NSWIIF Head to write to the CDO.', { fast: true }); await P.click('.modal [data-eok]', { after: 1200 }); } },
      { say: 'The committee meets; LRO transfers the parcels; decision in the locker', run: async function (P) { await offAll(P, 'LAND-ACQ'); } },
      { say: 'Local consents: rural municipality, CFUGs, CDO quarry permit', run: async function (P) { await offAll(P, 'LOCAL-CONSENT'); } },
      { say: 'DoED issues the customs recommendation letter online', run: async function (P) { await approve(P, 'DOED', 'DOED-CUSREC'); } },
      { say: 'The investor applies for the customs concession; it goes through NNSW', run: async function (P) { await pickServices(P, ['DOC-EXEMPT']); await openForm(P); await fillCaf(P); await signPay(P); await O.simulate({ system: 'nnsw', title: 'Sent through NNSW', steps: ['Attaching the DoED letter…', 'Lodged with the Department of Customs'], result: 'Lodged' }); } },
      { say: 'The Department of Customs approves the concession', run: async function (P) { await approve(P, 'DOC', 'DOC-EXEMPT'); } },
      { say: 'The register: stages 2 and 3 done', run: async function (P) { await register(P); } }
    ] });

  /* ================= Chapter 3 · Commission (clearances 12–16) ================= */
  O.player.define({ id: 'Q', jump: jump(3), title: 'Hydropower 3/5 · Commission', start: 'web', next: 'R', group: 'hydro', prepare: function (s) { stateAt(s, 2); },
    summary: CH + '3. The investor applies for the generation licence, grid connection and PPA. DoED forwards its recommendation to the ministry (above 100 MW), records the decision and recommends; the approving authority signs the licence on the iPad. The Case Manager carries the NEA grid and PPA files, checking the ERC concurrence on the regulator\'s status lookup. DoED acknowledges the financial closure report; the local-share IPO goes through the issue manager and SEBON.',
    outcome: 'the generation licence, grid connection agreement, PPA, financial closure acknowledgement and IPO approval are in the Entity Locker.',
    steps: [
      { say: 'The investor applies for the generation licence, grid connection and PPA', run: async function (P) { await pickServices(P, ['DOED-GEN', 'NEA-GRID', 'NEA-PPA']); await openForm(P); await fillCaf(P); await signPay(P); } },
      { say: 'DoED: above 100 MW the ministry decides — forwards the recommendation to MoEWRI', run: async function (P) { var a = appOf('DOED-GEN'); await P.as('u-desk', { org: 'DOED' }); await P.go('#/M11-03/' + a.id); await coi(P); await P.click('[data-min="fwd"]', { after: 900 }); await P.idle(); } },
      { say: 'Records the ministry decision when the letter arrives', run: async function (P) { await P.click('[data-min="dec"]', { after: 900 }); await P.idle(); } },
      { say: 'Recommends the licence to the approving authority', run: async function (P) { await P.click('[data-act="recommend"]:not(:disabled)', { after: 800 }); for (var k = 0; k < 2 && P.find('.modal [data-ok]'); k++) await P.click('.modal [data-ok]', { after: 900 }); await P.idle(); } },
      { say: 'Moves to the iPad', run: async function (P) { await P.device('tablet.html#/app'); } },
      { say: 'The DoED approving authority opens the decision', run: async function (P) { var a = appOf('DOED-GEN'); await P.as('u-desk', { org: 'DOED' }); await P.go('#/app'); await P.click('a[href="#/decide/' + a.id + '"]', { timeout: 15000, after: 1500 }); } },
      { say: 'Approves and e-signs the generation licence on the iPad', run: async function (P) { await P.click('[data-approve]', { after: 1500 }); await P.idle(); await P.sleep(1000); } },
      { say: 'Back on the web', run: async function (P) { await P.device('index.html#/home'); } },
      { say: 'The Case Manager delivers the 3 hard copies of the licence application', run: async function (P) { await offAll(P, 'DOED-GEN', 'copies'); } },
      { say: 'Grid connection: NEA reviews the grid impact study; agreement signed', run: async function (P) { await offAll(P, 'NEA-GRID'); } },
      { say: 'PPA: NEA technical review and draft PPA', run: async function (P) { await offSteps(P, 'NEA-PPA', 2); } },
      { say: 'ERC concurrence: checked on the ERC status lookup', run: async function (P) { await offSteps(P, 'NEA-PPA', 2); } },
      { say: 'NEA signs the PPA; scanned into the Entity Locker', run: async function (P) { await offAll(P, 'NEA-PPA'); } },
      { say: 'The investor reports financial closure to DoED and applies for the local-share IPO', run: async function (P) { await pickServices(P, ['DOED-FINCLOSE', 'SEBON-IPO']); await openForm(P); await fillCaf(P); await signPay(P); } },
      { say: 'DoED acknowledges the financial closure (licence condition)', run: async function (P) { await approve(P, 'DOED', 'DOED-FINCLOSE'); } },
      { say: 'IPO: issue manager prepares the prospectus; SEBON approves', run: async function (P) { await offAll(P, 'SEBON-IPO'); } },
      { say: 'The register: stage 4 done', run: async function (P) { await register(P); } }
    ] });

  /* ================= Chapter 4 · Operate (clearances 17–18) ================= */
  O.player.define({ id: 'R', jump: jump(4), title: 'Hydropower 4/5 · Operate', start: 'web', next: 'S', group: 'hydro', prepare: function (s) { stateAt(s, 3); },
    summary: CH + '4. Construction is complete. The investor applies for commercial operation; DoED and NEA test the plant together and the DoED inspector records it on the iPhone. The Case Manager brings back the COD certificate and registers the royalty. Yearly compliance: the labour audit goes to DoLOS online; the environmental monitoring report goes to MoFE, ERC and SSF on paper.',
    outcome: 'the plant is in commercial operation; the yearly compliance filings are recorded.',
    steps: [
      { say: 'The investor applies for commercial operation (COD) and royalty registration', run: async function (P) { await pickServices(P, ['NEA-COD']); await openForm(P); await fillCaf(P); await signPay(P); } },
      { say: 'The NSWIIF arranges the joint COD test (NEA + DoED); the investor confirms the slot', run: async function (P) {
        O.store.update(function (s) {
          var a = E.app(s, appOf('NEA-COD', s).id), j = E.insp2.raise(s, a, { kind: 'joint', agencies: ['DOED'], purpose: 'Joint commercial operation (COD) test of the 216 MW plant', by: s.meta.today, internalBy: 'Chief, Power Trade Department, NEA' });
          E.insp2.approve(s, j); E.insp2.ack(s, j, 'DOED'); E.insp2.schedule(s, j, s.meta.today, '10:00');
          j.status = 'confirmed'; (j.history = j.history || []).push({ at: O.store.now(), text: 'Slot confirmed by the investor', status: 'confirmed' }); s.session.hydroInsp = j.id;
        }, { action: 'Joint COD test arranged' });
        await P.as('u-cons', { biz: LK().id }); await P.go('#/M12-01'); await P.sleep(800); } },
      { say: 'The DoED inspector opens the iPhone app', run: async function (P) { await P.as('u-desk', { org: 'DOED' }); await P.device('mobile.html#/M12-02'); } },
      { say: 'Fills the COD test checklist and takes geo-tagged photos', run: async function (P) { var id = S().session.hydroInsp; await P.go('#/M12-04/' + id); await P.click('[data-fillall]', { after: 700 }); var ph = P.find('[data-photo]'); if (ph) await P.click(ph, { after: 500 }); } },
      { say: 'Signs off and syncs the report', run: async function (P) { var id = S().session.hydroInsp; await P.go('#/M12-05/' + id); var sg = Array.prototype.slice.call(document.querySelectorAll('[data-demo-sign]')); for (var i = 0; i < sg.length; i++) await P.click(sg[i]); await P.click('[data-submit]', { after: 1500 }); await P.go('#/M12-02'); if (S().session.offline) await P.click('[data-net]'); var sy = P.find('[data-sync]'); if (sy) await P.click(sy, { after: 1500 }); await P.idle(); } },
      { say: 'Back on the web', run: async function (P) { await P.device('index.html#/home'); } },
      { say: 'Case Manager: COD file — test certificates delivered, joint test recorded', run: async function (P) { await offSteps(P, 'NEA-COD', 2); } },
      { say: 'NEA declares COD; royalty registered with DoED (shared with the province and local level)', run: async function (P) { await offAll(P, 'NEA-COD'); } },
      { say: 'Yearly compliance: the investor files the labour audit and the monitoring report', run: async function (P) { await pickServices(P, ['DOLOS-AUDIT', 'MOFE-MONREP']); await openForm(P); await fillCaf(P); await signPay(P); } },
      { say: 'DoLOS receives the labour audit online', run: async function (P) { await approve(P, 'DOLOS', 'DOLOS-AUDIT'); } },
      { say: 'The Case Manager files the monitoring report with MoFE, ERC and SSF', run: async function (P) { await offAll(P, 'MOFE-MONREP'); } },
      { say: 'The compliance calendar shows what comes next each year', run: async function (P) { await P.as('u-cons', { biz: LK().id }); await P.go('#/M14-01'); await P.sleep(1500); } },
      { say: 'The register: stage 5 done', run: async function (P) { await register(P); } }
    ] });

  /* ================= Chapter 5 · Exit (clearance 19) ================= */
  O.player.define({ id: 'S', jump: jump(5), title: 'Hydropower 5/5 · Exit', start: 'web', group: 'hydro', prepare: function (s) { stateAt(s, 4); },
    summary: CH + '5. The generation licence nears its end (the demo brings the date close). The investor applies for the transfer and handover; the Case Manager coordinates the DoED valuation, the ERC close-out and the handover deed. The register shows all 19 clearances done; the NSWIIF Manager sees the whole case on one page.',
    outcome: 'all 19 clearances of the hydropower register are done for Lali Khola Hydropower Ltd.',
    steps: [
      { say: 'The licence is near its end: the investor applies for transfer and handover', run: async function (P) { await pickServices(P, ['DOED-TRANSFER']); await openForm(P); await fillCaf(P); await signPay(P); } },
      { say: 'Case Manager: DoED valuation and handover inspection', run: async function (P) { await offSteps(P, 'DOED-TRANSFER', 2); } },
      { say: 'ERC close-out of the tariff and PPA', run: async function (P) { await offSteps(P, 'DOED-TRANSFER', 2); } },
      { say: 'Handover deed signed; scanned into the Entity Locker', run: async function (P) { await offAll(P, 'DOED-TRANSFER'); } },
      { say: 'The register: all 19 clearances done', run: async function (P) { await register(P); } },
      { say: 'The NSWIIF Manager sees the whole case — applications, offline files, timeline', run: async function (P) { await P.as('u-case'); await P.go('#/case/' + caseOf().id); await P.sleep(1200); var el = document.getElementById('cv-offline'); if (el) el.scrollIntoView({ block: 'start' }); await P.sleep(1800); } }
    ] });
})(window.OSSC);
