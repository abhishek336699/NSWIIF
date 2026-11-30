/* =====================================================================
   Playable journeys A–G (brief §7). Each step drives the real screens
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
  function jointTHP() { return (S().inspections || []).find(function (i) { return i.kind === 'joint' && i.businessId === 'b-thp'; }) || {}; }
  function lastGrievance() { return (S().grievances || [])[0] || {}; }

  O.player.define({ id: 'A', title: 'Foreign investor plans and applies for a hotel', start: 'web',
    summary: 'A visitor searches for "hotel", finds the approvals in a chat with OSSC AI (joint venture, 60-room hotel in Pokhara, leased land), sees the three-stage roadmap, logs in with an OTP, applies for the pre-registration approvals with one Common Application Form and one payment, and tracks them.',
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
      { say: 'Applies for the pre-registration approvals — logs in with an OTP first', run: async function (P) {
        await P.click('[data-apply="prereg"]', { after: 600 });
        if (P.find('.modal [data-am]')) {
          await P.click('.modal [data-anext]', { after: 600 });
          if (P.find('.modal [data-an]')) { await P.type('.modal [data-an]', 'Ingrid Hansen'); await P.type('.modal [data-ae]', 'ingrid@example.com'); }
          await P.type('.modal [data-ao]', '482913'); await P.click('.modal [data-anext]', { after: 1500 });
        }
        await P.wait('.modal [data-sv]', 20000); } },
      { say: 'Ticks the approvals and opens one Common Application Form', run: async function (P) { var all = P.find('.modal [data-all]'); if (all) await P.click(all); else await P.click('.modal [data-sv]:not(:disabled)'); await P.click('.modal [data-go]', { after: 1200 }); await P.wait('.caf-form'); } },
      { say: 'Fills the form step by step — shared details are prefilled and asked only once', run: async function (P) {
        for (var n = 0; n < 9; n++) {
          await P.fillRequired('.caf-form');
          var up = P.find('[data-upload-all]'); if (up) { await P.click(up, { after: 800 }); await P.idle(); }
          if (P.find('[data-agree]')) return;
          await P.click({ text: 'Save and continue', sel: '.caf .card-foot a' }, { after: 900 });
        }
        throw new Error('The declaration step was not reached.'); } },
      { say: 'Signs the declaration with an OTP', run: async function (P) { await P.click('[data-agree]'); await P.click('[data-sign="otp"]', { after: 1200 }); await P.click('[data-topay]:not(:disabled)', { timeout: 15000, after: 1000 }); } },
      { say: 'Pays all the fees in one payment', run: async function (P) {
        if (/M8-01/.test(location.hash)) await P.click({ text: 'Choose payment method' }, { after: 900 });
        if (/M8-02/.test(location.hash)) await P.click('[data-pay]', { after: 1500 });
        await P.idle(); await P.sleep(1200); } },
      { say: 'Tracks the new applications — one per agency', run: async function (P) { await P.go('#/M9-02', 'My applications'); await P.sleep(1800); } }
    ] });

  O.player.define({ id: 'B', title: 'Agency officer processes an application', start: 'web',
    summary: 'The Department of Industry officer opens the Nilgiri Cement case, starts AI scrutiny (expired lease deed, capital mismatch), raises one query; the investor replies from the Entity Locker; OSSC AI finds nothing more and the officer approves with an e-signature.',
    outcome: 'case OSSC-2026-004812 was queried, answered and approved; the certificate is in the investor\'s Entity Locker.',
    steps: [
      { say: 'The agency officer opens the Department of Industry dashboard', run: async function (P) { await P.as('u-desk', { org: 'DOI' }); await P.go('#/M11-01', 'Agency dashboard'); await P.sleep(1200); } },
      { say: 'Opens the work queue and the Nilgiri Cement case', run: async function (P) { await P.go('#/M11-02', 'Application work queue'); await P.click({ text: 'OSSC-2026-004812', sel: '.view tbody tr' }, { after: 900 }); await coi(P); } },
      { say: 'Starts AI Scrutiny — OSSC AI checks the form, documents and checklist', run: async function (P) { await P.click('[data-ai-start]', { after: 1500 }); await P.wait('[data-ai-raise]', 30000); await P.sleep(1500); } },
      { say: 'Reviews the suggested queries and raises one consolidated query; the clock pauses', run: async function (P) { await P.click('[data-ai-raise]', { after: 700 }); await P.click('.modal [data-send]', { after: 1200 }); } },
      { say: 'The investor sees "Action required" and replies with the renewed lease deed', run: async function (P) { await P.as('u-cons', { biz: 'b-nsc' }); await P.go('#/M10-02/OSSC-2026-004812'); await P.click('[data-fill]'); await P.click('[data-send]', { after: 1500 }); } },
      { say: 'The officer runs OSSC AI again on the reply: no findings', run: async function (P) { await P.as('u-desk', { org: 'DOI' }); await P.go('#/M11-03/OSSC-2026-004812'); await coi(P); await P.click('[data-ai-start]', { after: 1500 }); await P.idle(30000); await P.sleep(1200); } },
      { say: 'Approves with a digital signature; the certificate goes to the Entity Locker', run: async function (P) { await P.click('[data-act="approve"]', { after: 1500 }); await P.idle(); await P.sleep(1500); } }
    ] });

  O.player.define({ id: 'C', title: 'A joint inspection', start: 'web',
    summary: 'The OSSC Manager combines three agencies\' inspection requests for Trishuli Hydro into one slot; the investor confirms; on the iPhone the inspector works offline (checklists, geo-tagged photos, signatures) and syncs; the report reaches the investor.',
    outcome: 'one joint visit replaced three; the report with corrective actions is with the investor and on the linked case.',
    steps: [
      { say: 'The OSSC Manager combines the DoLOS, DoED and MoFE requests into one slot', run: async function (P) { await P.as('u-case'); await P.go('#/M12-01', 'Joint inspections'); for (var i = 0, r = ['REQ-0091', 'REQ-0094', 'REQ-0097']; i < r.length; i++) await P.click('[data-req="' + r[i] + '"]'); await P.click('[data-propose]', { after: 1200 }); } },
      { say: 'The investor confirms the slot', run: async function (P) { await P.as('u-cons', { biz: 'b-thp' }); await P.go('#/inspection/' + jointTHP().id); await P.click('[data-confirm]', { after: 1200 }); } },
      { say: 'The agency inspector opens the iPhone app', run: async function (P) { await P.as('u-desk', { org: 'DOED' }); await P.device('mobile.html#/M12-02'); } },
      { say: 'Goes offline at the site and opens the inspection', run: async function (P) { await P.wait('.m-list, .m-card', 15000); var net = P.find('[data-net]'); if (net && !S().session.offline) await P.click(net); await P.click({ text: 'Trishuli', sel: '.m-list a' }, { after: 900 }); } },
      { say: 'Fills the checklists of all three agencies and takes geo-tagged photos', run: async function (P) { await P.go('#/M12-04/' + jointTHP().id); await P.click('[data-fillall]', { after: 700 }); var ph = P.find('[data-photo]'); if (ph) { await P.click(ph); await P.click('[data-photo]'); } } },
      { say: 'Both sign on the phone; the sign-off is saved offline', run: async function (P) { await P.go('#/M12-05/' + jointTHP().id); var sg = Array.prototype.slice.call(document.querySelectorAll('[data-demo-sign]')); for (var i = 0; i < sg.length; i++) await P.click(sg[i]); await P.click('[data-submit]', { after: 1500 }); } },
      { say: 'Back online: the app syncs and the report is generated', run: async function (P) { await P.go('#/M12-02'); if (S().session.offline) await P.click('[data-net]'); var sy = P.find('[data-sync]'); if (sy) await P.click(sy, { after: 1500 }); await P.idle(); await P.sleep(1000); } },
      { say: 'Back on the web', run: async function (P) { await P.device('index.html#/home'); } },
      { say: 'The investor reads the report with corrective actions', run: async function (P) { await P.as('u-cons', { biz: 'b-thp' }); await P.go('#/M12-06/' + jointTHP().id); await P.sleep(2000); } }
    ] });

  O.player.define({ id: 'D', title: 'A grievance goes up the line', start: 'web',
    summary: 'The investor tells OSSC AI that an application has been pending for weeks; the assistant detects a grievance and opens a prefilled form; the Grievance Redressal Cell acknowledges; five working days later it moves to L2 automatically; L2 resolves; the investor rates the resolution.',
    outcome: 'the grievance was registered from the chat, escalated automatically to L2, resolved and rated.',
    steps: [
      { say: 'The investor asks OSSC AI: "My application has been pending for weeks"', run: async function (P) { await P.as('u-cons', { biz: 'b-avr' }); await P.go('#/M9-01', 'Dashboard'); await P.click('.chat-fab', { after: 900 }); await say(P, 'My application has been pending for weeks', '.chat-window'); } },
      { say: 'OSSC AI recognises a grievance → Register grievance → the form is prefilled', run: async function (P) { await P.click({ text: 'Register grievance', within: '.chat-window', sel: '[data-ai-act]' }, { timeout: 20000, after: 1200 }); var x = P.find('.chat-window [data-chat-close]'); if (x) await P.click(x); await P.wait('[data-submit]'); } },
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
    summary: 'The investor asks OSSC AI in Nepali why an application is late; the assistant shows the status and the paused time clock; the investor asks for a person and the chat goes to a helpdesk agent with its history; the agent replies from the helpdesk console.',
    outcome: 'the chat moved to a helpdesk agent with its history, and the agent\'s reply reached the investor.',
    steps: [
      { say: 'The investor opens OSSC AI and switches to Nepali', run: async function (P) { await P.as('u-cons', { biz: 'b-thp' }); await P.go('#/M9-01', 'Dashboard'); await P.click('.chat-fab', { after: 900 }); await P.click('.chat-window [data-chat-lang="ne"]', { after: 700 }); } },
      { say: 'Asks: "मेरो निवेदन किन ढिलो भयो?" — status and the paused clock', run: async function (P) { await say(P, 'मेरो निवेदन किन ढिलो भयो?', '.chat-window'); await P.sleep(1500); } },
      { say: 'Asks for a person: the chat goes to a helpdesk agent with its history', run: async function (P) { await say(P, 'मान्छेसँग कुरा गर्न चाहन्छु', '.chat-window'); await P.sleep(1200); } },
      { say: 'The agent replies from the helpdesk console', run: async function (P) {
        var ch = O.chat.get(S()), tid = ch.ticketId;
        await P.as('u-case'); await P.go('#/M13-04?open=' + (tid || ''));
        await P.type('[data-reply]', 'नमस्ते, म OSSC हेल्पडेस्कबाट। तपाईंको निवेदनमा विभागले सोधेको प्रश्नको जवाफ बाँकी छ — जवाफ पठाएपछि घडी फेरि चल्छ।');
        await P.click('[data-t="reply"]', { after: 1000 }); } },
      { say: 'The reply appears in the investor\'s chat', run: async function (P) { await P.as('u-cons', { biz: 'b-thp' }); await P.go('#/M9-01'); if (!document.querySelector('.chat-window')) await P.click('.chat-fab', { after: 900 }); await P.sleep(2000); } }
    ] });

  O.player.define({ id: 'G', title: 'Aftercare for an established project', start: 'web',
    summary: 'Aftercare is only for established projects: Annapurna is still being set up, so the investor switches to Himal Agro Foods, starts a "Tax or VAT issue" request for the case manager, and reviews progress on My aftercare requests.',
    outcome: 'a new aftercare request reached the case manager; progress and ratings are on My aftercare requests.',
    steps: [
      { say: 'Annapurna is not yet established: Aftercare explains why', run: async function (P) { await P.as('u-cons', { biz: 'b-avr' }); await P.go('#/M14-07', 'Aftercare'); await P.sleep(1500); } },
      { say: 'Opens Aftercare for Himal Agro Foods (established)', run: async function (P) { await P.click({ text: 'Open Aftercare for' }, { after: 1000 }); } },
      { say: 'New request → Start "Tax or VAT issue"', run: async function (P) {
        var b = Array.prototype.slice.call(document.querySelectorAll('[data-start]')).find(function (x) { var row = x.closest('.ac-svc, .card, li, .row, div'); return row && /tax|vat/i.test(row.innerText); }) || document.querySelector('[data-start]');
        await P.click(b, { after: 800 }); } },
      { say: 'Describes the issue and sends it to the case manager', run: async function (P) { await P.type('[data-subj]', 'VAT refund on exported fruit juice delayed for 4 months'); await P.type('[data-det]', 'Refund claim filed with IRD in July (ref. VAT-RF-2083-0412); no decision yet.'); await P.click('[data-send]', { after: 1200 }); } },
      { say: 'My aftercare requests: progress, the case manager\'s notes, and a rating', run: async function (P) { await P.click({ text: 'My aftercare requests' }, { after: 900 }); var c = P.find('[data-csat][data-n="5"]') || P.find('[data-csat]'); if (c) await P.click(c, { after: 900 }); await P.sleep(1200); } }
    ] });
})(window.OSSC);
