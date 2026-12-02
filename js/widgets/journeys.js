/* =====================================================================
   Playable journeys A–N (brief §7; brief 2 §30–35: A, C, G updated, H–N new). Each step drives the real screens
   through the player (js/widgets/player.js): P.as (switch profile via the
   Demo menu), P.go (menu or address), P.click, P.type, P.choose,
   P.fillRequired, P.demo (Demo menu action), P.device (move to the iPhone
   or iPad page). Journeys A–F follow the wireframe brief §8 (README);
   G is the Aftercare journey added in the modification specification.
   ===================================================================== */
(function (O) {
  'use strict';
  if (!O.player) return;
  function S() { return O.store.get(); }
  /* KYA chat: answer a choice question with the real radio buttons / checkboxes */
  async function pick(P, key, vals) {
    var f = '.ai-choice[data-choice="' + key + '"]:not(.done)';
    await P.wait(f, 25000);
    if (!vals) await P.click(f + ' input');
    else for (var i = 0; i < vals.length; i++) await P.click(f + ' input[value="' + vals[i] + '"]');
    await P.click(f + ' [data-choice-go]', { after: 700 });
  }
  async function say(P, text, scope) {
    var sel = (scope || '') + ' [data-ai-input]:not(:disabled)';
    await P.type(sel.trim(), text, { enter: true });
    await P.sleep(900); await P.idle(25000);
  }
  async function coi(P) { var c = P.find('[data-coi]'); if (c) await P.click(c); }
  /* CAF wizard: fill each step until the declaration */
  async function fillCaf(P) {
    for (var n = 0; n < 9; n++) {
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
    await P.idle(); await P.sleep(1200);
  }
  /* the investor's OTP consent, collected by the Case Manager (assisted submission) */
  async function otpConsent(P) {
    var m = P.find('[data-az-method="otp"]'); if (m && !m.checked) await P.click(m, { after: 500 });
    await P.click('[data-az-do="otp"]', { after: 700 });
    await P.type('.modal [data-az-otp]', '482913'); await P.click('.modal [data-az-otp-ok]', { after: 1500 }); await P.idle();
  }
  async function note(P, sel, text, btn) { await P.type(sel, text, { fast: true }); if (btn) await P.click(btn, { after: 900 }); }
  function ticket(subj) { return (O.engine.ac.list(S()) || []).find(function (t) { return t.subject === subj; }) || {}; }
  function consultBy(subj) { return (S().consultations || []).find(function (c) { return c.subject === subj; }) || {}; }
  function inspFor(appId, kind) { return (S().inspections || []).find(function (i) { return i.appId === appId && i.kind === kind && i.status !== 'cancelled'; }) || {}; }
  async function cmPickCase(P, caseId) { await P.go('#/cm/cases', 'My cases'); await P.click('[data-cm-select="' + caseId + '"]', { after: 900 }); }
  function jointTHP() { return (S().inspections || []).find(function (i) { return i.kind === 'joint' && i.businessId === 'b-thp'; }) || {}; }
  function lastGrievance() { return (S().grievances || [])[0] || {}; }

  O.player.define({ id: 'A', title: 'Foreign investor plans and applies for a hotel', start: 'web',
    summary: 'A visitor searches for "hotel", finds the approvals in a chat with NSWIIF AI (joint venture, 60-room hotel in Pokhara, leased land), sees the three-stage roadmap, gives the investor and unit name, logs in with a +977 mobile and an OTP, chooses Manual mode, applies for the pre-registration approvals with one Common Application Form and one payment, and tracks them.',
    outcome: 'one form and one payment created applications for the hotel project; each is in its agency\'s work queue and in My applications.',
    steps: [
      { say: 'A visitor searches the portal for "hotel"', run: async function (P) { await P.as('guest'); await P.go('#/home'); await P.type('[data-hero-search] input', 'hotel', { enter: true }); await P.sleep(900); } },
      { say: 'Opens Know Your Approvals and chooses the guided questions', run: async function (P) {
        var l = P.find({ text: 'Know Your Approvals', sel: '.view a, .view button' }); if (l) await P.click(l, { after: 900 }); else await P.go('#/M2-01');
        if (!/M2-0/.test(location.hash)) await P.go('#/M2-01');
        await P.click('[data-ai-act="guided"]', { timeout: 20000, after: 900 }); } },
      { say: 'Who is investing and which sector: a joint venture in tourism', run: async function (P) { await pick(P, 'investorType', ['jv']); await pick(P, 'sector', ['tourism']); await pick(P, 'activity'); } },
      { say: 'Size: NPR 7.2 billion, 60 rooms and 120 beds — typed in the chat', run: async function (P) { await say(P, '7.2 billion'); await say(P, '60'); await say(P, '120'); } },
      { say: 'Where and land: Pokhara (Gandaki, Kaski), leased private land', run: async function (P) { await pick(P, 'province', ['Gandaki']); await pick(P, 'district', ['Kaski']); await pick(P, 'land', ['lease_private']); } },
      { say: 'Site, staff and trade: 140 staff (4 foreign), imports machinery, will repatriate profits', run: async function (P) { await pick(P, 'env', ['none']); await say(P, '140'); await say(P, '4'); await pick(P, 'trade', ['import']); await pick(P, 'fx', ['repat']); } },
      { say: 'Sees the approval roadmap in three stages, with time and fees', run: async function (P) { await P.click('[data-ai-act="results"]', { timeout: 20000, after: 1200 }); await P.wait('.roadmap'); await P.sleep(1500); } },
      { say: 'Applies for the pre-registration approvals: gives the investor and unit name, then the +977 mobile and the OTP', run: async function (P) {
        await P.click('[data-apply="prereg"]', { after: 600 });
        if (P.find('.modal [data-am]')) {
          await P.type('.modal [data-an]', 'Ingrid Hansen'); await P.type('.modal [data-au]', 'Fewa Lakeside Resorts Pvt. Ltd.');
          await P.type('.modal [data-am]', '9812345670'); await P.click('.modal [data-anext]', { after: 900 });
          await P.type('.modal [data-ao]', '482913'); await P.click('.modal [data-anext]', { after: 1500 });
        }
        await P.wait('.modal [data-sv]', 20000); } },
      { say: 'Ticks the approvals and opens one Common Application Form', run: async function (P) { var all = P.find('.modal [data-all]'); if (all) await P.click(all); else await P.click('.modal [data-sv]:not(:disabled)'); await P.click('.modal [data-go]', { after: 1200 }); } },
      { say: 'Chooses Manual mode: the form step by step, with the profile prefilled', run: async function (P) { await P.click('[data-mode="manual"]', { timeout: 15000, after: 1000 }); await P.wait('.caf-form'); } },
      { say: 'Fills the form step by step — shared details are prefilled and asked only once', run: async function (P) {
        for (var n = 0; n < 9; n++) {
          await P.fillRequired('.caf-form');
          var up = P.find('[data-upload-all]'); if (up) { await P.click(up, { after: 800 }); await P.idle(); }
          if (P.find('[data-agree]')) return;
          await P.click({ text: 'Save and continue', sel: '.caf .card-foot a' }, { after: 900 });
        }
        throw new Error('The declaration step was not reached.'); } },
      { say: 'Signs the declaration with an OTP', run: async function (P) { await P.click('[data-agree]'); await P.click('[data-sign="otp"]', { after: 1200 }); } },
      { say: 'A new investor verifies their identity before submitting: e-KYC with the passport', run: async function (P) {
        if ((O.persona() || {}).kyc !== 'verified') {
          var back = location.hash.slice(1);
          await P.go('#/M4-02?next=' + encodeURIComponent(back)); await P.click('[data-sample]', { after: 1200 }); await P.click('[data-verify-online]', { after: 1500 }); await P.idle();
          if (location.hash.slice(1) !== back) await P.go('#' + back);
        }
        await P.click('[data-topay]:not(:disabled)', { timeout: 15000, after: 1000 }); } },
      { say: 'Pays all the fees in one payment', run: async function (P) { await pay(P); } },
      { say: 'Tracks the new applications — one per agency', run: async function (P) { await P.go('#/M9-02', 'My applications'); await P.sleep(1800); } }
    ] });

  O.player.define({ id: 'B', title: 'Agency officer processes an application', start: 'web',
    summary: 'The Department of Industry officer opens the Nilgiri Cement case, starts AI-Assisted Form Scrutiny (expired lease deed, capital mismatch), raises one query; the investor replies from the Entity Locker; NSWIIF AI finds nothing more and the officer approves with an e-signature.',
    outcome: 'case NSWIIF-2026-004812 was queried, answered and approved; the certificate is in the investor\'s Entity Locker.',
    steps: [
      { say: 'The agency officer opens the Department of Industry dashboard', run: async function (P) { await P.as('u-desk', { org: 'DOI' }); await P.go('#/M11-01', 'Agency dashboard'); await P.sleep(1200); } },
      { say: 'Opens the work queue and the Nilgiri Cement case', run: async function (P) { await P.go('#/M11-02', 'Application work queue'); await P.click({ text: 'NSWIIF-2026-004812', sel: '.view tbody tr' }, { after: 900 }); await coi(P); } },
      { say: 'Starts AI-Assisted Form Scrutiny — NSWIIF AI checks the form, documents and checklist', run: async function (P) { await P.click('[data-ai-start]', { after: 1500 }); await P.wait('[data-ai-raise]', 30000); await P.sleep(1500); } },
      { say: 'Reviews the suggested queries and raises one consolidated query; the clock pauses', run: async function (P) { await P.click('[data-ai-raise]', { after: 700 }); await P.click('.modal [data-send]', { after: 1200 }); } },
      { say: 'The investor sees "Action required" and replies with the renewed lease deed', run: async function (P) { await P.as('u-cons', { biz: 'b-nsc' }); await P.go('#/M10-02/NSWIIF-2026-004812'); await P.click('[data-fill]'); await P.click('[data-send]', { after: 1500 }); } },
      { say: 'The officer runs AI-Assisted Form Scrutiny again on the reply: no findings', run: async function (P) { await P.as('u-desk', { org: 'DOI' }); await P.go('#/M11-03/NSWIIF-2026-004812'); await coi(P); await P.click('[data-ai-start]', { after: 1500 }); await P.idle(30000); await P.sleep(1200); } },
      { say: 'Approves with a digital signature; the certificate goes to the Entity Locker', run: async function (P) { await P.click('[data-act="approve"]', { after: 1500 }); await P.idle(); await P.sleep(1500); } }
    ] });

  O.player.define({ id: 'C', title: 'A joint inspection', start: 'web',
    summary: 'DoED asked for a joint inspection of Trishuli Hydro with DoLOS and MoFE (INSP-101). The NSWIIF Manager approves it, both agencies confirm, DoED proposes one slot, the investor confirms; on the iPhone the inspector works offline (checklists, geo-tagged photos, signatures) and syncs; the report reaches the investor.',
    outcome: 'one joint visit replaced three; the report with corrective actions is with the investor and on the linked case.',
    steps: [
      { say: 'The NSWIIF Manager sees the joint request INSP-101 in the inspection register and approves it', run: async function (P) { await P.as('u-case'); await P.go('#/M12-01', 'Inspection register'); await P.click('[data-ia="approve"][data-id="INSP-101"]', { after: 1200 }); } },
      { say: 'DoLOS confirms its participation', run: async function (P) { await P.as('u-desk', { org: 'DOLOS' }); await P.go('#/M12-01', 'Inspection register'); await P.click('[data-ia="ack"][data-id="INSP-101"]', { after: 1000 }); } },
      { say: 'MoFE confirms its participation — all agencies are in', run: async function (P) { await P.as('u-desk', { org: 'MOFE' }); await P.go('#/M12-01', 'Inspection register'); await P.click('[data-ia="ack"][data-id="INSP-101"]', { after: 1000 }); } },
      { say: 'DoED, the requesting agency, proposes one slot to the investor', run: async function (P) { await P.as('u-desk', { org: 'DOED' }); await P.go('#/M12-01', 'Inspection register'); await P.click('[data-ia="schedule"][data-id="INSP-101"]', { after: 700 }); await P.click('.modal [data-ok]', { after: 1200 }); } },
      { say: 'The investor confirms the slot', run: async function (P) { await P.as('u-cons', { biz: 'b-thp' }); await P.go('#/inspection/INSP-101'); await P.click('[data-confirm]', { after: 1200 }); } },
      { say: 'The DoED inspector opens the iPhone app', run: async function (P) { await P.as('u-desk', { org: 'DOED' }); await P.device('mobile.html#/M12-02'); } },
      { say: 'Goes offline at the site and opens the inspection', run: async function (P) { await P.wait('.m-list, .m-card', 15000); var net = P.find('[data-net]'); if (net && !S().session.offline) await P.click(net); await P.click({ text: 'Trishuli', sel: '.m-list a' }, { after: 900 }); } },
      { say: 'Fills the checklists of all three agencies and takes geo-tagged photos', run: async function (P) { await P.go('#/M12-04/INSP-101'); await P.click('[data-fillall]', { after: 700 }); var ph = P.find('[data-photo]'); if (ph) { await P.click(ph); await P.click('[data-photo]'); } } },
      { say: 'Both sign on the phone; the sign-off is saved offline', run: async function (P) { await P.go('#/M12-05/INSP-101'); var sg = Array.prototype.slice.call(document.querySelectorAll('[data-demo-sign]')); for (var i = 0; i < sg.length; i++) await P.click(sg[i]); await P.click('[data-submit]', { after: 1500 }); } },
      { say: 'Back online: the app syncs and the report is generated', run: async function (P) { await P.go('#/M12-02'); if (S().session.offline) await P.click('[data-net]'); var sy = P.find('[data-sync]'); if (sy) await P.click(sy, { after: 1500 }); await P.idle(); await P.sleep(1000); } },
      { say: 'Back on the web', run: async function (P) { await P.device('index.html#/home'); } },
      { say: 'The investor reads the report with corrective actions', run: async function (P) { await P.as('u-cons', { biz: 'b-thp' }); await P.go('#/M12-06/INSP-101'); await P.sleep(2000); } }
    ] });

  O.player.define({ id: 'D', title: 'A grievance goes up the line', start: 'web',
    summary: 'The investor tells NSWIIF AI that an application has been pending for weeks; the assistant detects a grievance and opens a prefilled form; the Grievance Redressal Cell acknowledges; five working days later it moves to L2 automatically; L2 resolves; the investor rates the resolution.',
    outcome: 'the grievance was registered from the chat, escalated automatically to L2, resolved and rated.',
    steps: [
      { say: 'The investor asks NSWIIF AI: "My application has been pending for weeks"', run: async function (P) { await P.as('u-cons', { biz: 'b-avr' }); await P.go('#/M9-01', 'Dashboard'); await P.click('.chat-fab', { after: 900 }); await say(P, 'My application has been pending for weeks', '.chat-window'); } },
      { say: 'NSWIIF AI recognises a grievance → Register grievance → the form is prefilled', run: async function (P) { await P.click({ text: 'Register grievance', within: '.chat-window', sel: '[data-ai-act]' }, { timeout: 20000, after: 1200 }); var x = P.find('.chat-window [data-chat-close]'); if (x) await P.click(x); await P.wait('[data-submit]'); } },
      { say: 'Checks the prefilled details and submits', run: async function (P) { await P.fillRequired('.view'); await P.click('[data-submit]', { after: 1500 }); } },
      { say: 'L1 — the Grievance Redressal Cell acknowledges it', run: async function (P) { await P.as('u-case'); await P.go('#/M13-04?open=' + lastGrievance().id); var a = P.find('[data-g="ack"]'); if (a) await P.click(a, { after: 900 }); } },
      { say: 'Five working days pass without a solution (Demo → Time & data)', run: async function (P) { await P.demo('[data-travel="5"]'); await P.sleep(800); } },
      { say: 'It moved to L2 automatically; L2 clears it with the agency and resolves', run: async function (P) { await P.go('#/M13-04?open=' + lastGrievance().id); await P.type('[data-note]', 'Cleared with the agency: the decision was issued today.'); await P.click('[data-g="resolve"]', { after: 1200 }); } },
      { say: 'The investor rates the resolution', run: async function (P) { await P.as('u-cons', { biz: 'b-avr' }); await P.go('#/M13-05/' + lastGrievance().id); var st = P.find('[data-star="5"]') || P.find('[data-star]'); if (st) await P.click(st); var rb = P.find('[data-rate]'); if (rb) await P.click(rb, { after: 1000 }); } }
    ] });

  O.player.define({ id: 'E', title: 'A renewal from the compliance calendar', start: 'web',
    summary: 'Himal Agro Foods gets an expiry alert, renews the industry registration from the compliance calendar with a prefilled form, signs and pays; the desk officer approves and the new licence replaces the old one.',
    outcome: 'the industry registration was renewed and the new certificate is in the Entity Locker.',
    steps: [
      { say: 'Alert: the industry registration expires soon', run: async function (P) { await P.as('u-cons', { biz: 'b-haf' }); await P.go('#/M10-01', 'Messages and alerts'); await P.sleep(1200); } },
      { say: 'Compliance calendar → Renew', run: async function (P) { await P.go('#/M14-01', 'Compliance calendar'); await P.click({ text: 'Renew', sel: '.view a' }, { after: 1000 }); } },
      { say: 'Form prefilled from the last licence: no changes; sign with OTP and pay', run: async function (P) { await P.click('[data-ch="no"]'); var ok = P.find('[data-ok]'); if (ok && !ok.checked) await P.click(ok); await P.click('[data-go]', { after: 1500 }); await P.idle(); await P.sleep(1000); } },
      { say: 'The desk officer approves the renewal (delegated)', run: async function (P) {
        await P.as('u-desk', { org: 'DOI' });
        var a = S().applications.find(function (x) { return x.serviceId === 'DOI-RENEW' && x.businessId === 'b-haf' && O.workflow.isOpen(x.status); });
        if (!a) throw new Error('The renewal application was not found in the DoI queue.');
        await P.go('#/M11-02', 'Application work queue'); await P.click({ text: a.id, sel: '.view tbody tr' }, { after: 900 }); await coi(P);
        await P.click('[data-act="approve"]', { after: 1500 }); await P.idle(); await P.sleep(1000); } }
    ] });

  O.player.define({ id: 'F', title: 'Chatbot status check and hand-over', start: 'web',
    summary: 'The investor asks NSWIIF AI in Nepali why an application is late; the assistant shows the status and the paused time clock; the investor asks for a person and the chat goes to a helpdesk agent with its history; the agent replies from the helpdesk console.',
    outcome: 'the chat moved to a helpdesk agent with its history, and the agent\'s reply reached the investor.',
    steps: [
      { say: 'The investor opens NSWIIF AI and switches to Nepali', run: async function (P) { await P.as('u-cons', { biz: 'b-thp' }); await P.go('#/M9-01', 'Dashboard'); await P.click('.chat-fab', { after: 900 }); await P.click('.chat-window [data-chat-lang="ne"]', { after: 700 }); } },
      { say: 'Asks: "मेरो निवेदन किन ढिलो भयो?" — status and the paused clock', run: async function (P) { await say(P, 'मेरो निवेदन किन ढिलो भयो?', '.chat-window'); await P.sleep(1500); } },
      { say: 'Asks for a person: the chat goes to a helpdesk agent with its history', run: async function (P) { await say(P, 'मान्छेसँग कुरा गर्न चाहन्छु', '.chat-window'); await P.sleep(1200); } },
      { say: 'The agent replies from the helpdesk console', run: async function (P) {
        var ch = O.chat.get(S()), tid = ch.ticketId;
        await P.as('u-case'); await P.go('#/M13-04?open=' + (tid || ''));
        await P.type('[data-reply]', 'नमस्ते, म NSWIIF हेल्पडेस्कबाट। तपाईंको निवेदनमा विभागले सोधेको प्रश्नको जवाफ बाँकी छ — जवाफ पठाएपछि घडी फेरि चल्छ।');
        await P.click('[data-t="reply"]', { after: 1000 }); } },
      { say: 'The reply appears in the investor\'s chat', run: async function (P) { await P.as('u-cons', { biz: 'b-thp' }); await P.go('#/M9-01'); if (!document.querySelector('.chat-window')) await P.click('.chat-fab', { after: 900 }); await P.sleep(2000); } }
    ] });

  var G_SUBJ = 'VAT refund on exported fruit juice delayed for 4 months';
  O.player.define({ id: 'G', title: 'Aftercare for an established project', start: 'web',
    summary: 'Aftercare is only for established projects: Annapurna is still being set up, so the investor switches to Himal Agro Foods and raises a "Tax or VAT issue" request. The NSWIIF Manager assigns it to Case Manager Sushila Rana, who works on it and resolves it; the investor follows the progress and rates it.',
    outcome: 'the request went received → assigned → in progress → resolved, with the full history; the investor rated it.',
    steps: [
      { say: 'Annapurna is not yet established: Aftercare explains why', run: async function (P) { await P.as('u-cons', { biz: 'b-avr' }); await P.go('#/M14-07', 'Aftercare'); await P.sleep(1500); } },
      { say: 'Opens Aftercare for Himal Agro Foods (established)', run: async function (P) { await P.click({ text: 'Open Aftercare for' }, { after: 1000 }); } },
      { say: 'New request → Start "Tax or VAT issue"', run: async function (P) {
        var b = Array.prototype.slice.call(document.querySelectorAll('[data-start]')).find(function (x) { var row = x.closest('.ac-svc, .card, li, .row, div'); return row && /tax|vat/i.test(row.innerText); }) || document.querySelector('[data-start]');
        await P.click(b, { after: 800 }); } },
      { say: 'Describes the issue and sends it to the NSWIIF', run: async function (P) { await P.type('[data-subj]', G_SUBJ); await P.type('[data-det]', 'Refund claim filed with IRD in July (ref. VAT-RF-2083-0412); no decision yet.'); await P.click('[data-send]', { after: 1200 }); } },
      { say: 'The NSWIIF Manager sees the new request (green dot) and assigns it to Case Manager Sushila Rana', run: async function (P) { await P.as('u-case'); await P.go('#/manager?tab=aftercare', 'Aftercare requests'); var id = ticket(G_SUBJ).id; await P.choose('[data-ac-cm="' + id + '"]', 'u-cm'); await P.click('[data-ac-assign="' + id + '"]', { after: 1200 }); } },
      { say: 'The Case Manager opens the request from her dashboard and starts work', run: async function (P) { await P.as('u-cm'); await P.go('#/cm/aftercare/' + ticket(G_SUBJ).id); await note(P, '[data-ac-note]', 'Called the IRD refund section; the claim is with the refund committee.', '[data-ac="start"]'); } },
      { say: 'She resolves it with a note to the investor', run: async function (P) { await note(P, '[data-ac-note]', 'IRD approved the refund of NPR 3.4 million on 30 Nov; it reaches your account within 7 days.', '[data-ac="resolve"]'); } },
      { say: 'The investor follows the progress and history on My aftercare requests, and rates it', run: async function (P) { await P.as('u-cons', { biz: 'b-haf' }); await P.go('#/M14-07?tab=mine&open=' + ticket(G_SUBJ).id); var c = P.find('[data-csat][data-n="5"]') || P.find('[data-csat]'); if (c) await P.click(c, { after: 900 }); await P.sleep(1200); } }
    ] });

  /* ---------------- H · Case Manager-assisted aftercare (brief 2 §31) ---------------- */
  var H_SUBJ = 'Customs duty exemption for imported cold-storage equipment';
  O.player.define({ id: 'H', title: 'Case Manager-assisted aftercare', start: 'web',
    summary: 'Himal Agro Foods asks for help with a customs duty exemption. The NSWIIF Manager assigns the request to Case Manager Sushila Rana; she selects the case, applies for the exemption on the investor\'s behalf (the investor authorises with an OTP), keeps the investor informed and resolves the request. The NSWIIF Manager sees everything on the case overview.',
    outcome: 'an application was filed on the investor\'s behalf, with the investor\'s OTP consent recorded; the aftercare request was resolved with its history.',
    steps: [
      { say: 'The investor (Himal Agro Foods) opens Aftercare', run: async function (P) { await P.as('u-cons', { biz: 'b-haf' }); await P.go('#/M14-07', 'Aftercare'); await P.sleep(900); } },
      { say: 'Starts a request about customs clearance', run: async function (P) {
        var b = Array.prototype.slice.call(document.querySelectorAll('[data-start]')).find(function (x) { var row = x.closest('.ac-svc, .card, li, .row, div'); return row && /customs/i.test(row.innerText); }) || document.querySelector('[data-start]');
        await P.click(b, { after: 800 }); } },
      { say: 'Describes it and sends it', run: async function (P) { await P.type('[data-subj]', H_SUBJ); await P.type('[data-det]', 'Two blast freezers (bill of lading MSK-2026-55102) arrive at Birgunj next month. We need the exemption letter before clearance.'); await P.click('[data-send]', { after: 1200 }); } },
      { say: 'The NSWIIF Manager has a new aftercare request to assign (green dot on the menu)', run: async function (P) { await P.as('u-case'); await P.go('#/manager?tab=aftercare', 'Aftercare requests'); await P.sleep(900); } },
      { say: 'Assigns it to Case Manager Sushila Rana', run: async function (P) { var id = ticket(H_SUBJ).id; await P.choose('[data-ac-cm="' + id + '"]', 'u-cm'); await P.click('[data-ac-assign="' + id + '"]', { after: 1200 }); } },
      { say: 'The Case Manager logs in: her dashboard shows the new work', run: async function (P) { await P.as('u-cm'); await P.go('#/cm', 'Dashboard'); await P.sleep(1200); } },
      { say: 'Selects the investor case CASE-2026-004 (Himal Agro Foods)', run: async function (P) { await cmPickCase(P, 'CASE-2026-004'); } },
      { say: 'Opens the aftercare request with the full case context', run: async function (P) { await P.go('#/cm/aftercare/' + ticket(H_SUBJ).id); await P.sleep(900); } },
      { say: 'Starts work and tells the investor', run: async function (P) { await note(P, '[data-ac-note]', 'I will apply for the customs duty exemption on your behalf. You will receive an OTP to authorise it.', '[data-ac="start"]'); } },
      { say: 'Applies for a service on the investor\'s behalf', run: async function (P) { await P.click('a[href^="#/M7-01?from="]', { after: 1000 }); } },
      { say: 'Chooses "Customs duty exemption" (Department of Customs)', run: async function (P) { await P.click('[data-pick="DOC-EXEMPT"]'); await P.click('[data-start]', { after: 1200 }); } },
      { say: 'Chooses Manual mode', run: async function (P) { await P.click('[data-mode="manual"]', { timeout: 15000, after: 1000 }); await P.wait('.caf-form'); } },
      { say: 'Fills the form — the investor\'s details are prefilled', run: async function (P) { await fillCaf(P); } },
      { say: 'The investor authorises the submission with an OTP consent', run: async function (P) { await otpConsent(P); } },
      { say: 'Submits and pays on the investor\'s behalf', run: async function (P) { await P.click('[data-topay]:not(:disabled)', { timeout: 15000, after: 1000 }); await pay(P); } },
      { say: 'Updates the aftercare request with the application number', run: async function (P) {
        var a = S().applications.find(function (x) { return x.serviceId === 'DOC-EXEMPT' && x.businessId === 'b-haf' && x.status !== 'draft'; }) || {};
        await P.go('#/cm/aftercare/' + ticket(H_SUBJ).id); await note(P, '[data-ac-note]', 'Applied for the customs duty exemption on your behalf (' + (a.id || 'application') + '). Department of Customs decides within its time standard.', '[data-ac="update"]'); } },
      { say: 'The investor sees the progress and who acted on their behalf', run: async function (P) { await P.as('u-cons', { biz: 'b-haf' }); await P.go('#/M14-07?tab=mine&open=' + ticket(H_SUBJ).id); await P.sleep(1500); } },
      { say: 'The Department of Customs approves the exemption', run: async function (P) {
        var a = S().applications.find(function (x) { return x.serviceId === 'DOC-EXEMPT' && x.businessId === 'b-haf' && O.workflow.isOpen(x.status); });
        if (!a) throw new Error('The exemption application was not found.');
        await P.as('u-desk', { org: 'DOC' }); await P.go('#/M11-03/' + a.id); await coi(P); await P.click('[data-act="approve"]', { after: 1500 }); await P.idle(); await P.sleep(900); } },
      { say: 'The Case Manager resolves the request', run: async function (P) { await P.as('u-cm'); await P.go('#/cm/aftercare/' + ticket(H_SUBJ).id); await note(P, '[data-ac-note]', 'Exemption approved; the letter is in your Entity Locker for the customs clearance.', '[data-ac="resolve"]'); } },
      { say: 'Her activity history records every action, on whose behalf', run: async function (P) { await P.go('#/cm/history', 'Activity history'); await P.sleep(1200); } },
      { say: 'The investor rates the help', run: async function (P) { await P.as('u-cons', { biz: 'b-haf' }); await P.go('#/M14-07?tab=mine&open=' + ticket(H_SUBJ).id); var c = P.find('[data-csat][data-n="5"]') || P.find('[data-csat]'); if (c) await P.click(c, { after: 900 }); } },
      { say: 'The NSWIIF Manager sees it all on the case overview', run: async function (P) { await P.as('u-case'); await P.go('#/case/CASE-2026-004'); await P.sleep(2000); } }
    ] });

  /* ---------------- I · AI-assisted application (brief 2 §6, §32) ---------------- */
  O.player.define({ id: 'I', title: 'AI-assisted application', start: 'web',
    summary: 'The investor applies for approvals in AI-assisted mode: uploads the supporting documents (or uses sample documents), presses Process documents, and watches NSWIIF AI read them and fill one continuous form field by field. The investor completes what is missing, checks every value, validates, signs and pays.',
    outcome: 'the applications were created from a form filled by NSWIIF AI and checked by the investor; this is a simulated extraction from sample documents.',
    steps: [
      { say: 'The investor opens Apply for a service', run: async function (P) { await P.as('u-cons', { biz: 'b-avr' }); await P.go('#/M7-01'); await P.sleep(800); } },
      { say: 'Selects two approvals', run: async function (P) { for (var k = 0; k < 2; k++) { var c = P.find('[data-pick]:not(:disabled):not(:checked)'); if (c) await P.click(c); } } },
      { say: 'Opens the application', run: async function (P) { await P.click('[data-start]', { after: 1200 }); } },
      { say: 'Chooses AI-assisted mode', run: async function (P) { await P.click('[data-mode="ai"]', { timeout: 15000, after: 1200 }); } },
      { say: 'The document list comes from the form configuration; uploads the first one', run: async function (P) { await P.click('[data-ai-up]', { after: 1200 }); await P.idle(); } },
      { say: 'Uses sample documents for the rest', run: async function (P) { var b = P.find('[data-ai-sample]'); if (b) { await P.click(b, { after: 1200 }); await P.idle(); } } },
      { say: 'All mandatory documents are in: Process documents', run: async function (P) { await P.click('[data-ai-process]:not(:disabled)', { after: 900 }); } },
      { say: 'NSWIIF AI reads each document (OCR) and extracts the data', run: async function (P) { await P.wait('[data-ai-key]', 40000); } },
      { say: 'It fills one continuous form, field by field, scrolling down', run: async function (P) { await P.wait('[data-ai-review]', 120000); await P.sleep(800); } },
      { say: 'Fields it could not read are marked "Missing"; the investor completes them', run: async function (P) { await P.fillRequired('.ai-form'); } },
      { say: 'Checks every value and confirms the review', run: async function (P) { await P.click('[data-ai-reviewed]'); } },
      { say: 'Validates and continues to sign and pay', run: async function (P) {
        await P.click('[data-ai-validate]', { after: 1200 });
        if (P.find('[data-ai-jump]')) { await P.fillRequired('.ai-form'); var r = P.find('[data-ai-reviewed]'); if (r && !r.checked) await P.click(r); await P.click('[data-ai-validate]', { after: 1200 }); }
        await P.wait('[data-agree]', 15000); } },
      { say: 'Signs the declaration with an OTP', run: async function (P) { await P.click('[data-agree]'); await P.click('[data-sign="otp"]', { after: 1200 }); await P.click('[data-topay]:not(:disabled)', { timeout: 15000, after: 1000 }); } },
      { say: 'Pays in one payment', run: async function (P) { await pay(P); } },
      { say: 'Tracks the new applications', run: async function (P) { await P.go('#/M9-02', 'My applications'); await P.sleep(1800); } }
    ] });

  /* ---------------- J · Inter-agency consultation (brief 2 §13, §33) ---------------- */
  var J_SUBJ = 'Does the IEE cover the 3,000 tpd clinker capacity?';
  O.player.define({ id: 'J', title: 'Inter-agency consultation', start: 'web',
    summary: 'The Department of Industry, processing the Nilgiri Cement application, consults the Ministry of Forests and Environment. MoFE asks for a clarification, DoI answers, MoFE replies with a supporting note, and DoI reviews and closes the consultation. The application stays with DoI throughout; the NSWIIF Manager monitors.',
    outcome: 'the consultation went raised → clarification → response → closed; the response is part of the case and DoI kept the decision.',
    steps: [
      { say: 'The DoI officer opens the Nilgiri Cement application', run: async function (P) { await P.as('u-desk', { org: 'DOI' }); await P.go('#/M11-02', 'Application work queue'); await P.click({ text: 'NSWIIF-2026-004812', sel: '.view tbody tr' }, { after: 900 }); await coi(P); } },
      { say: 'Raise consultation request: case, service and agency are filled in', run: async function (P) { await P.click('[data-act="refer"]', { after: 900 }); } },
      { say: 'Chooses the Ministry of Forests and Environment and writes the question', run: async function (P) { await P.choose('.modal [data-cto]', 'MOFE'); await P.type('.modal [data-csub]', J_SUBJ); await P.type('.modal [data-cdet]', 'The plant was approved for 2,000 tpd. Please confirm whether the IEE approved in 2025 covers the revised 3,000 tpd, or whether an addendum is needed.', { fast: true }); } },
      { say: 'Shares the application documents and submits', run: async function (P) { await P.click('.modal [data-csub-go]', { after: 1200 }); } },
      { say: 'The consultation is on the case; the application stays with DoI', run: async function (P) { await P.sleep(1500); } },
      { say: 'MoFE sees it in its consultation inbox (green dot)', run: async function (P) { await P.as('u-desk', { org: 'MOFE' }); await P.go('#/M11-07', 'Inter-agency consultation'); await P.sleep(900); } },
      { say: 'Opens it: the application summary and the shared documents', run: async function (P) { await P.go('#/M11-07?open=' + consultBy(J_SUBJ).id); await P.sleep(1200); } },
      { say: 'Asks DoI for a clarification first', run: async function (P) { await note(P, '[data-cq]', 'Please share the revised kiln layout drawing.', '[data-cask]'); } },
      { say: 'DoI sees the clarification request (green dot)', run: async function (P) { await P.as('u-desk', { org: 'DOI' }); await P.go('#/M11-07?tab=sent', 'Inter-agency consultation'); await P.sleep(900); } },
      { say: 'Answers the clarification', run: async function (P) { await P.go('#/M11-07?tab=sent&open=' + consultBy(J_SUBJ).id); await note(P, '[data-ca2]', 'Revised kiln layout attached to the application (drawing K-02, rev. 3).', '[data-cclar]'); } },
      { say: 'MoFE attaches a supporting note', run: async function (P) { await P.as('u-desk', { org: 'MOFE' }); await P.go('#/M11-07?open=' + consultBy(J_SUBJ).id); await P.click('[data-cup]', { after: 1200 }); await P.idle(); } },
      { say: 'And submits its response', run: async function (P) { await note(P, '[data-cr]', 'The 2025 IEE covers up to 2,000 tpd. An IEE addendum is needed for 3,000 tpd; it can be processed in 15 working days.', '[data-csend]'); } },
      { say: 'DoI reviews the response', run: async function (P) { await P.as('u-desk', { org: 'DOI' }); await P.go('#/M11-07?tab=sent&open=' + consultBy(J_SUBJ).id); await P.sleep(1000); } },
      { say: 'Closes the consultation; DoI keeps the decision', run: async function (P) { await note(P, '[data-cnote]', 'Investor to apply for the IEE addendum; registration continues for 2,000 tpd.', '[data-cclose]'); } },
      { say: 'The NSWIIF Manager monitors the consultation', run: async function (P) { await P.as('u-case'); await P.go('#/M11-07?open=' + consultBy(J_SUBJ).id); await P.sleep(1200); } },
      { say: 'And sees it on the consolidated case overview', run: async function (P) { await P.go('#/case/CASE-2026-009'); await P.sleep(1800); } }
    ] });

  /* ---------------- K · Single and joint inspections (brief 2 §14, §34) ---------------- */
  var APP_K = 'NSWIIF-2026-004812';
  O.player.define({ id: 'K', title: 'Single and joint inspections', start: 'web',
    summary: 'The DoI officer raises a single-agency inspection and a joint inspection with DoLOS for the Nilgiri Cement application, each authorised internally. The NSWIIF Manager approves both. DoI schedules and records the single inspection on the web; DoLOS confirms the joint one, DoI proposes the slot and the investor confirms.',
    outcome: 'a single inspection was completed with a report, and a joint inspection was confirmed by every party.',
    steps: [
      { say: 'The DoI officer opens the Nilgiri Cement application', run: async function (P) { await P.as('u-desk', { org: 'DOI' }); await P.go('#/M11-03/' + APP_K); await coi(P); } },
      { say: 'Raise inspection request → Single-agency: no other agency is asked', run: async function (P) { await P.click('[data-act="inspect"]', { after: 900 }); await P.type('.modal [data-ipur]', 'Verify the installed kiln capacity against the registration.'); } },
      { say: 'Confirms the internal authorisation and submits', run: async function (P) { await P.click('.modal [data-iauth]'); await P.click('.modal [data-isend]', { after: 1200 }); } },
      { say: 'Raises a second request: Joint-agency shows the agency list', run: async function (P) { await P.click('[data-act="inspect"]', { after: 900 }); await P.click('.modal [data-itype][value="joint"]'); await P.click('.modal [data-iag][value="DOLOS"]'); } },
      { say: 'Switching back to single clears the agencies; joint again with DoLOS', run: async function (P) { await P.click('.modal [data-itype][value="single"]', { after: 700 }); await P.click('.modal [data-itype][value="joint"]'); await P.click('.modal [data-iag][value="DOLOS"]'); } },
      { say: 'Purpose, internal authorisation, submit', run: async function (P) { await P.type('.modal [data-ipur]', 'Kiln commissioning: plant layout (DoI) and occupational safety (DoLOS).'); await P.click('.modal [data-iauth]'); await P.click('.modal [data-isend]', { after: 1200 }); } },
      { say: 'The NSWIIF Manager approves both requests in the inspection register', run: async function (P) { await P.as('u-case'); await P.go('#/M12-01', 'Inspection register'); await P.click('[data-ia="approve"][data-id="' + inspFor(APP_K, 'single').id + '"]', { after: 1000 }); await P.click('[data-ia="approve"][data-id="' + inspFor(APP_K, 'joint').id + '"]', { after: 1000 }); } },
      { say: 'Single: DoI schedules its own visit', run: async function (P) { await P.as('u-desk', { org: 'DOI' }); await P.go('#/M12-01', 'Inspection register'); await P.click('[data-ia="schedule"][data-id="' + inspFor(APP_K, 'single').id + '"]', { after: 700 }); await P.click('.modal [data-ok]', { after: 1200 }); } },
      { say: 'After the visit DoI records the findings: one corrective action', run: async function (P) { await P.click('[data-ia="record"][data-id="' + inspFor(APP_K, 'single').id + '"]', { after: 700 }); await P.choose('.modal [data-o]', 'noncompliant'); await P.type('.modal [data-n]', 'Clinker cooler installed above the registered capacity; amend the registration.', { fast: true }); await P.click('.modal [data-ok]', { after: 1200 }); } },
      { say: 'Joint: DoLOS confirms its participation', run: async function (P) { await P.as('u-desk', { org: 'DOLOS' }); await P.go('#/M12-01', 'Inspection register'); await P.click('[data-ia="ack"][data-id="' + inspFor(APP_K, 'joint').id + '"]', { after: 1000 }); } },
      { say: 'DoI coordinates and proposes the joint slot', run: async function (P) { await P.as('u-desk', { org: 'DOI' }); await P.go('#/M12-01', 'Inspection register'); await P.click('[data-ia="schedule"][data-id="' + inspFor(APP_K, 'joint').id + '"]', { after: 700 }); await P.click('.modal [data-ok]', { after: 1200 }); } },
      { say: 'The investor confirms the joint slot', run: async function (P) { await P.as('u-cons', { biz: 'b-nsc' }); await P.go('#/inspection/' + inspFor(APP_K, 'joint').id); await P.click('[data-confirm]', { after: 1200 }); } },
      { say: 'And reads the report of the single inspection', run: async function (P) { await P.go('#/M12-06/' + inspFor(APP_K, 'single').id); await P.sleep(1800); } }
    ] });

  /* ---------------- L · NSWIIF Manager monitoring (brief 2 §15–21) ---------------- */
  O.player.define({ id: 'L', title: 'NSWIIF Manager: consolidated monitoring', start: 'web',
    summary: 'The NSWIIF Manager monitors without processing: searches for a case and reads the consolidated overview, searches the applications, sees the agency\'s processing, works the inspection register, the portfolio map, escalations by level, aftercare assignment and payment reconciliation.',
    outcome: 'an issue moved from L2 to L3 and onto the ICC agenda with its history; the manager recommended an application (non-binding) without taking over the agency\'s decision.',
    steps: [
      { say: 'The NSWIIF Manager opens the single-window overview', run: async function (P) { await P.as('u-case'); await P.go('#/manager', 'Single window overview'); await P.sleep(1200); } },
      { say: 'Universal case search: "Trishuli"', run: async function (P) { await P.go('#/case', 'Case search'); await P.type('[data-case-search] input', 'Trishuli', { enter: true }); await P.sleep(900); } },
      { say: 'One page for the whole case: applications, roadmap, pending actions, inspections, payments, timeline', run: async function (P) { await P.wait('.cv-sec, .card'); for (var k = 0; k < 3; k++) { window.scrollBy(0, 500); await P.sleep(700); } window.scrollTo(0, 0); } },
      { say: 'All applications: searches "cement"', run: async function (P) { await P.go('#/M11-02', 'All applications'); await P.type('[data-fq]', 'cement'); await P.sleep(900); } },
      { say: 'Opens one: the agency\'s processing is shown, with no processing buttons', run: async function (P) { await P.click({ text: 'NSWIIF-2026-004812', sel: '.view tbody tr' }, { after: 1200 }); await P.wait('.mgr-proc'); } },
      { say: 'Recommends approval — non-binding, the agency decides', run: async function (P) { await P.click('[data-act="recommend"]:not(:disabled)', { after: 800 }); for (var k = 0; k < 2 && P.find('.modal [data-ok]'); k++) await P.click('.modal [data-ok]', { after: 900 }); } },
      { say: 'Inspection register: one row per inspection, with search and filters', run: async function (P) { await P.go('#/M12-01', 'Inspection register'); await P.sleep(1200); } },
      { say: 'Project portfolio opens on the map', run: async function (P) { await P.go('#/M15-01', 'Project portfolio'); await P.sleep(1800); } },
      { say: 'Issue escalation: L2 · NSWIIF Head', run: async function (P) { await P.go('#/M15-04', 'Issue escalation'); await P.sleep(900); } },
      { say: 'Escalates the Trishuli adit blockage to L3 (ICC chaired by the CEO)', run: async function (P) { await P.click('[data-eesc="IS-2041"]', { after: 700 }); await P.type('.modal [data-en]', 'Local negotiation failed twice; needs the Ministry of Land Management at the ICC.', { fast: true }); await P.click('.modal [data-eok]', { after: 1000 }); } },
      { say: 'L3 tab: adds it to the ICC agenda', run: async function (P) { await P.go('#/M15-04?lvl=3'); await P.click('[data-eag="IS-2041"]', { after: 700 }); await P.type('.modal [data-en]', 'For the December ICC meeting.', { fast: true }); await P.click('.modal [data-eok]', { after: 1000 }); } },
      { say: 'The history stays with the issue across levels', run: async function (P) { await P.click('[data-ehist="IS-2041"]', { after: 1500 }); await P.click('.modal [data-close]', { after: 500 }); } },
      { say: 'Aftercare requests waiting for a Case Manager', run: async function (P) { await P.go('#/manager?tab=aftercare', 'Aftercare requests'); await P.sleep(1200); } },
      { say: 'Payment reconciliation, with the case of each payment', run: async function (P) { await P.go('#/M8-06', 'Payment reconciliation'); await P.click('[data-run]', { after: 1500 }); await P.idle(); await P.sleep(900); } }
    ] });

  /* ---------------- M · Administrator: documents and form configuration (brief 2 §22–26) ---------------- */
  O.player.define({ id: 'M', title: 'Administrator: documents and form configuration', start: 'web',
    summary: 'The administrator adds a document to the Required Document Master, adds it to the customs duty exemption form as optional with instructions, sets the accepted investor authorisation methods, saves, and checks the Integration Monitor.',
    outcome: 'the new document is in the master and in the form; manual, AI-assisted and assisted applications all read the same list.',
    steps: [
      { say: 'The administrator opens Master data → Required documents', run: async function (P) { await P.as('u-admin'); await P.go('#/M18-09?tab=documents', 'Master data'); if (!/tab=documents/.test(location.hash)) await P.go('#/M18-09?tab=documents'); await P.sleep(900); } },
      { say: 'Add document (the button is at the top)', run: async function (P) { await P.click('[data-md-new="documents"]', { after: 800 }); } },
      { say: 'Name, code, category, formats and validity', run: async function (P) { await P.type('.modal [data-m="name"]', 'Equipment specification sheet'); await P.type('.modal [data-m="code"]', 'equip-spec'); await P.fillRequired('.modal'); } },
      { say: 'Saves it to the master', run: async function (P) { await P.click('.modal [data-md-save]', { after: 1000 }); } },
      { say: 'Finds it with the search', run: async function (P) { await P.type('[data-md-q]', 'equipment'); await P.sleep(900); } },
      { say: 'Form builder: Customs duty exemption', run: async function (P) { await P.go('#/M18-06?svc=DOC-EXEMPT'); await P.wait('[data-fb-doc-add]'); await P.sleep(700); } },
      { say: '3. Required documents → Add document → reuse it from the master', run: async function (P) { await P.click('[data-fb-doc-add]', { after: 800 }); await P.type('.modal [data-reg-q]', 'equipment'); await P.click('.modal [data-doc-reuse="equip-spec"]', { after: 900 }); } },
      { say: 'Makes it optional and adds instructions for this service', run: async function (P) { var rq = document.querySelectorAll('[data-fb-doc-req]'), i = rq.length - 1; await P.choose('[data-fb-doc-req="' + i + '"]', '0'); await P.type('[data-fb-doc-note="' + i + '"]', 'Manufacturer\'s data sheet for each machine', { fast: true }); } },
      { say: 'Accepted investor authorisation for assisted submission', run: async function (P) { var c = P.find('[data-fb-auth="paper"]'); if (c && !c.checked) await P.click(c); } },
      { say: 'Saves the form definition', run: async function (P) { await P.click('[data-fb-save]:not(:disabled)', { after: 1200 }); } },
      { say: 'Integration Monitor: a compact table with search', run: async function (P) { await P.go('#/M18-10', 'Integration monitor'); await P.sleep(1500); } }
    ] });

  /* ---------------- N · iPad: decision and senior-official monitoring (brief 2 §35) ---------------- */
  O.player.define({ id: 'N', title: 'iPad: approving authority and senior official', start: 'web',
    summary: 'The NSWIIF Manager recommends the Nilgiri Cement registration (non-binding). On the iPad the DoI approving authority opens it and approves with an e-signature; then the Invest Nepal senior official reviews the portfolio, escalates an issue and opens a case. Back on the web the escalation shows with its history.',
    outcome: 'the decision taken on the iPad and the escalation are on the web at once.',
    steps: [
      { say: 'On the web the NSWIIF Manager recommends the application (non-binding)', run: async function (P) { await P.as('u-case'); await P.go('#/M11-03/NSWIIF-2026-004812'); await P.click('[data-act="recommend"]:not(:disabled)', { after: 800 }); for (var k = 0; k < 2 && P.find('.modal [data-ok]'); k++) await P.click('.modal [data-ok]', { after: 900 }); } },
      { say: 'Moves to the iPad', run: async function (P) { await P.device('tablet.html#/app'); } },
      { say: 'The DoI approving authority sees "Decisions waiting for you"', run: async function (P) { await P.as('u-desk', { org: 'DOI' }); await P.go('#/app'); await P.wait('a[href="#/decide/NSWIIF-2026-004812"]', 15000); await P.sleep(900); } },
      { say: 'Opens the case: summary, documents, scrutiny and recommendation', run: async function (P) { await P.click('a[href="#/decide/NSWIIF-2026-004812"]', { after: 1500 }); } },
      { say: 'Approves and e-signs on the iPad', run: async function (P) { await P.click('[data-approve]', { after: 1500 }); await P.idle(); await P.sleep(1200); } },
      { say: 'The Invest Nepal senior official opens the iPad', run: async function (P) { await P.as('u-case'); await P.go('#/app'); await P.sleep(1500); } },
      { say: 'Issues by level', run: async function (P) { await P.go('#/issues'); await P.sleep(900); } },
      { say: 'Escalates an L2 issue to L3', run: async function (P) { await P.click('[data-esc]', { after: 1000 }); } },
      { say: 'Cases: searches "Trishuli"', run: async function (P) { await P.go('#/cases'); await P.type('[data-tq]', 'Trishuli'); await P.sleep(900); } },
      { say: 'Opens the consolidated case view', run: async function (P) { await P.click('a[href="#/cases/CASE-2026-002"]', { after: 1500 }); for (var k = 0; k < 2; k++) { var b = document.querySelector('.m-body, .view'); if (b) b.scrollBy(0, 500); await P.sleep(700); } } },
      { say: 'Back on the web', run: async function (P) { await P.device('index.html#/home'); } },
      { say: 'The escalation is on the web with its history', run: async function (P) { await P.as('u-case'); await P.go('#/M15-04?lvl=3'); await P.sleep(1800); } }
    ] });
})(window.OSSC);
