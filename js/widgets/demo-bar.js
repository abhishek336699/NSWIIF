/* =====================================================================
   Demo bar — presenter controls (not part of the product):
   personas, journey guide (brief §8), time travel, screen index, reset.
   Shared by index.html, mobile.html and tablet.html.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc;
  var open = false, tab = 'personas';

  /* Brief §8 journeys. Each step: [persona, screen id, what to do] */
  var JOURNEYS = [
    { id: 'A', title: 'Foreign investor plans and applies for a hotel', steps: [
      ['guest', 'M1-01', 'Search "hotel", open the tourism sector page, click Know Your Approvals'],
      ['guest', 'M2-02', 'Answer: foreign joint venture, 60-room hotel, Pokhara, leased land'],
      ['guest', 'M2-04', 'See ~12 approvals in 4 stages with time and fees; save the plan'],
      ['guest', 'M2-04', 'Apply: investor name and unit name first, then the +977 mobile and the OTP'],
      ['u-cons', 'M7-02', 'Choose Manual mode; one Common Application Form for all the selected approvals'],
      ['u-cons', 'M7-05', 'Upload documents once (Entity Locker); pay all fees in one payment'],
      ['u-cons', 'M9-01', 'Track each application; answer one query; certificates arrive in the locker'] ] },
    { id: 'B', title: 'Agency officer processes an application', steps: [
      ['u-desk', 'M11-01', 'Agency dashboard for the Department of Industry; open the Nilgiri Cement case'],
      ['u-desk', 'M11-03', 'Start AI Scrutiny: NSWIIF AI finds an expired lease deed and a capital mismatch'],
      ['u-desk', 'M11-05', 'Edit the suggested queries and Raise Query; the clock pauses'],
      ['u-cons', 'M10-02', 'Investor replies with a new lease deed from the Entity Locker; clock restarts'],
      ['u-desk', 'M11-03', 'Run NSWIIF AI again on the reply (no findings); approve with e-signature'] ] },
    { id: 'C', title: 'A joint inspection', steps: [
      ['u-case', 'M12-01', 'NSWIIF Manager approves the DoED joint request INSP-101 (with DoLOS and MoFE) in the inspection register'],
      ['u-desk', 'M12-01', 'DoLOS and MoFE confirm participation; DoED proposes one slot'],
      ['u-cons', 'INSP', 'Investor confirms the slot from the notification'],
      ['u-desk', 'M12-02', 'iPhone: go offline, open the inspection, fill checklists, take geo-tagged photos'],
      ['u-desk', 'M12-05', 'Both sign on the phone; sign-off is saved offline, then synced'],
      ['u-cons', 'M12-06', 'Report with corrective actions is shown to the investor'] ] },
    { id: 'D', title: 'A grievance goes up the line', steps: [
      ['u-cons', 'M9-01', 'Ask NSWIIF AI: "My application has been pending for weeks" → Register grievance → check the prefilled form → Submit'],
      ['u-case', 'M13-04', 'L1 Grievance Redressal Cell acknowledges but does not resolve in time'],
      ['time', 'M13-03', 'Time & data: +5 working days — it moves to L2 automatically; investor and L2 notified'],
      ['u-case', 'M13-04', 'L2 (NSWIIF Management Committee) gets the case cleared and resolves'],
      ['u-cons', 'M13-05', 'Investor rates the resolution'] ] },
    { id: 'E', title: 'A renewal from the compliance calendar', steps: [
      ['u-cons', 'M10-01', 'Alert: industry registration expires in 58 days'],
      ['u-cons', 'M14-01', 'Compliance calendar → Renew'],
      ['u-cons', 'M14-02', 'Form prefilled from the last licence; confirm no changes; sign with OTP and pay'],
      ['u-desk', 'M11-02', 'Desk officer approves the renewal (delegated) — the new licence replaces the old one in the locker'] ] },
    { id: 'F', title: 'Chatbot status check and hand-over', steps: [
      ['u-cons', 'M9-01', 'Open the assistant (bottom right) and ask in Nepali: "मेरो निवेदन किन ढिलो भयो?"'],
      ['u-cons', 'M9-01', 'It shows the status and paused time clock and explains the pending query'],
      ['u-cons', 'M9-01', 'Ask "मान्छेसँग कुरा गर्न चाहन्छु" — the chat goes to a helpdesk agent with its history'],
      ['u-case', 'M13-04', 'Agent replies from the helpdesk console; the reply appears in the investor\'s chat'] ] },
    { id: 'G', title: 'Aftercare for an established project', steps: [
      ['u-cons', 'M14-07', 'Annapurna is not yet established → Open Aftercare for Himal Agro Foods → "Tax or VAT issue"'],
      ['u-case', 'MGR-01', 'NSWIIF Manager → Aftercare requests: assign it to Case Manager Sushila Rana'],
      ['u-cm', 'CM-04', 'Case Manager starts work and resolves it with a note'],
      ['u-cons', 'M14-07', 'My aftercare requests: progress, history and rating'] ] },
    { id: 'H', title: 'Case Manager-assisted aftercare', steps: [
      ['u-cons', 'M14-07', 'Himal Agro Foods asks for help with a customs duty exemption'],
      ['u-case', 'MGR-01', 'NSWIIF Manager assigns the request to Case Manager Sushila Rana'],
      ['u-cm', 'CM-02', 'Case Manager selects case CASE-2026-004 and opens the request'],
      ['u-cm', 'M7-01', 'Applies for the customs duty exemption on the investor\'s behalf; the investor authorises with an OTP'],
      ['u-desk', 'M11-03', 'Department of Customs approves'],
      ['u-cm', 'CM-04', 'Case Manager resolves the request; the investor rates it; the manager sees the case overview'] ] },
    { id: 'I', title: 'AI-assisted application', steps: [
      ['u-cons', 'M7-01', 'Select approvals → AI-assisted mode'],
      ['u-cons', 'M7-AI', 'Upload documents or use sample documents → Process documents'],
      ['u-cons', 'M7-AI', 'NSWIIF AI reads them and fills one continuous form field by field; missing fields marked'],
      ['u-cons', 'M7-02', 'Review, validate, sign and pay'] ] },
    { id: 'J', title: 'Inter-agency consultation', steps: [
      ['u-desk', 'M11-03', 'DoI raises a consultation to MoFE from the Nilgiri Cement application'],
      ['u-desk', 'M11-07', 'MoFE asks for a clarification; DoI answers'],
      ['u-desk', 'M11-07', 'MoFE replies with a supporting note; DoI reviews and closes'],
      ['u-case', 'MGR-CASE', 'NSWIIF Manager monitors the consultation on the case overview'] ] },
    { id: 'K', title: 'Single and joint inspections', steps: [
      ['u-desk', 'M11-03', 'DoI raises a single-agency and a joint (with DoLOS) inspection request, internally authorised'],
      ['u-case', 'M12-01', 'NSWIIF Manager approves both in the inspection register'],
      ['u-desk', 'M12-01', 'Single: DoI schedules and records the findings. Joint: DoLOS confirms, DoI proposes the slot'],
      ['u-cons', 'INSP', 'Investor confirms the joint slot and reads the single inspection report'] ] },
    { id: 'L', title: 'NSWIIF Manager: consolidated monitoring', steps: [
      ['u-case', 'MGR-CASE', 'Universal case search and the consolidated case overview'],
      ['u-case', 'M11-02', 'Search applications; the agency processing panel; a non-binding recommendation'],
      ['u-case', 'M12-01', 'Inspection register and the portfolio map'],
      ['u-case', 'M15-04', 'Escalation L2 → L3 and the ICC agenda, with history; aftercare; reconciliation'] ] },
    { id: 'M', title: 'Administrator: documents and form configuration', steps: [
      ['u-admin', 'M18-09', 'Master data → Required documents → Add document'],
      ['u-admin', 'M18-06', 'Form builder: add it to a service form as optional, with instructions and authorisation methods'],
      ['u-admin', 'M18-10', 'Integration Monitor table'] ] },
    { id: 'N', title: 'iPad: approving authority and senior official', steps: [
      ['u-case', 'M11-03', 'NSWIIF Manager recommends the application (non-binding)'],
      ['u-desk', 'TAB-DECIDE', 'iPad: the DoI approving authority approves and e-signs'],
      ['u-case', 'TAB-ISSUES', 'iPad: the senior official escalates an issue and opens a case'],
      ['u-case', 'M15-04', 'Back on the web: the escalation with its history'] ] },
    /* Hydropower project, to-be (Dec 2026): the green channel — 5 gateways, 9 front-door interactions instead of 39 touch points */
    { id: 'O', group: 'Hydropower to-be — Lali Khola, 216 MW', groupText: 'The to-be: one front door, one case, one shared clock. 5 gateways, 9 front-door interactions instead of 39 touch points. Agencies keep their decisions; paper offices go through the Case Manager. Every form is AI-assisted.', title: 'Gateway 1 · Start: AI site wizard, one e-filing, single approver', steps: [
      ['u-cons', 'M2-01', 'Know Your Approvals with the AI site wizard: river, MW and location → forest, park, land and grid checks'],
      ['u-cons', 'M7-AI', 'One AI-assisted e-filing: investment approval, company, PAN, industry, NRB notice, survey licence, ward letter'],
      ['u-desk', 'M11-07', 'Invest Nepal consults DoED in the system (the unwritten concurrence, codified), then approves'],
      ['u-cons', 'HY-02', 'Gateway 1 done inside its 30-day clock'] ] },
    { id: 'P', group: 'Hydropower to-be — Lali Khola, 216 MW', title: 'Gateway 2 · Site: the green channel with a fixed clock', steps: [
      ['u-cons', 'M7-AI', 'One filing with the EIA: forest, felling, park, land, local consents, customs'],
      ['u-desk', 'M12-04', 'Day 21: one joint field check on the iPhone'],
      ['u-cons', 'HY-02', 'One query pauses the clock; the investor answers once'],
      ['u-case', 'M15-04', 'Day 60 without the Cabinet decision: automatic escalation to L2'] ] },
    { id: 'Q', group: 'Hydropower to-be — Lali Khola, 216 MW', title: 'Gateway 3 · Connect: licence, grid and PPA together', steps: [
      ['u-desk', 'TAB-DECIDE', 'DoED → ministry above 100 MW → licence signed on the iPad'],
      ['u-cm', 'CM-07', 'NEA grid and PPA lanes with ERC concurrence, inside their limits'],
      ['u-cm', 'CM-07', 'Financial closure, local-share IPO and the joint COD test'] ] },
    { id: 'R', group: 'Hydropower to-be — Lali Khola, 216 MW', title: 'Operate: one yearly filing, repatriation in one case', steps: [
      ['u-cons', 'M7-AI', 'One yearly filing to DoED, DoLOS, MoFE, ERC and SSF'],
      ['u-desk', 'M11-03', 'Dividend: DoI recommendation and the bank in one case'] ] },
    { id: 'S', group: 'Hydropower to-be — Lali Khola, 216 MW', title: 'Transfer: one filing, parallel review', steps: [
      ['u-cm', 'CM-07', 'Share sale, valuation, ERC close-out and handover'],
      ['u-cons', 'HY-01', 'Before → after: 9 front-door interactions instead of 39 touch points'] ] }
  ];
  O.data.JOURNEYS = JOURNEYS;

  /* Where a screen opens: web page, iPhone page or iPad page */
  /* screens of brief 2 whose address is not their ID */
  var JUMP = { 'CM-06': 'index.html#/cm/offline', 'CM-07': 'index.html#/cm/offline', 'HY-01': 'index.html#/hydro', 'HY-02': 'index.html#/gateways', 'MGR-01': 'index.html#/manager', 'MGR-CASE': 'index.html#/case', 'CM-02': 'index.html#/cm/cases', 'CM-04': 'index.html#/cm/aftercare', 'M7-AI': 'index.html#/M7-01', 'TAB-DECIDE': 'tablet.html#/app', 'TAB-ISSUES': 'tablet.html#/issues' };
  function hrefFor(id) {
    if (JUMP[id]) return JUMP[id];
    if (id === 'INSP') { var j = (O.store.get().inspections || []).find(function (x) { return x.kind === 'joint'; }); return 'index.html#/' + (j ? 'inspection/' + j.id : 'M9-01'); }
    var s = (O.data.screens || []).find(function (x) { return x.id === id; });
    var dev = s ? s.device : 'web';
    if (dev === 'mobile') return 'mobile.html#/' + id;
    if (dev === 'tablet') return 'tablet.html#/' + id;
    return 'index.html#/' + id;
  }
  O.demobarHref = hrefFor;

  function personaList() {
    var s = O.store.get(), cur = s.session.personaId;
    var devLabel = { web: 'Web', mobile: 'iPhone', tablet: 'iPad' };
    return '<div class="dd-label">Choose who you are</div>' +
      '<button class="persona ' + (!s.session.loggedIn ? 'active' : '') + '" data-persona="guest"><span class="avatar" style="background:#3a4560;color:#fff">' + icon('globe', 'ic-sm') + '</span><span><b>Public visitor</b><span>Not logged in — public portal</span></span><span class="dev">Web</span></button>' +
      /* Spec §1: only the four demonstration profiles */
      s.users.filter(function (u) { return u.demo; }).map(function (u) {
        var what = { investor: 'Investor workspace · 4 companies', agency: 'Agency workspace · switch among 14 organisations', manager: 'Single window, oversight and monitoring', admin: 'Administrator workspace', casemanager: 'Assisted services for 4 assigned investor cases' }[u.role];
        return '<button class="persona ' + (s.session.loggedIn && cur === u.id ? 'active' : '') + '" data-persona="' + u.id + '">' + O.ui.avatar(u.name, u.color) +
          '<span><b>' + esc(O.data.ROLE_LABELS[u.role]) + ' — ' + esc(u.name) + '</b><span>' + esc(what) + '</span></span><span class="dev">' + devLabel[u.device] + '</span></button>';
      }).join('') +
      (cur && (s.users.find(function (u) { return u.id === cur; }) || {}).demo === false ? '<p style="color:#9aa6bd;margin:8px 0 0">Signed in as a new investor registered during this demo.</p>' : '');
  }

  function journeyList() {
    return '<div class="dd-label">Journeys to demonstrate (brief §8)</div><p style="color:#9aa6bd;margin:0 0 10px">' + icon('circle-play', 'ic-sm') + ' <b>Play</b> runs a journey on the real screens with a moving cursor. Or open the steps and click them yourself.</p>' + JOURNEYS.map(function (j) {
      var playable = O.player && O.player.list().some(function (x) { return x.id === j.id; });
      var grp = j.group && (JOURNEYS.indexOf(j) === 0 || JOURNEYS[JOURNEYS.indexOf(j) - 1].group !== j.group) ? '<div class="dd-label" style="margin-top:12px">' + icon('zap', 'ic-sm') + ' ' + esc(j.group) + '</div><p style="color:#9aa6bd;margin:0 0 8px">' + esc(j.groupText || '') + '</p>' + (O.player ? '<button class="dd-btn dd-play" style="margin-bottom:8px" data-play-chain="' + j.id + '">' + icon('list-video', 'ic-sm') + 'Play all chapters</button>' : '') : '';
      return grp + '<div class="dd-jrow">' + (playable ? '<button class="dd-btn dd-play" data-play="' + j.id + '" title="Play journey ' + j.id + '">' + icon('play', 'ic-sm') + 'Play</button>' : '') + '<details class="journey"' + (j.id === 'A' ? ' open' : '') + '><summary>' + icon('route', 'ic-sm') + 'Journey ' + j.id + ': ' + esc(j.title) + '</summary><ol>' +
        j.steps.map(function (st) {
          var who = st[0] === 'guest' ? 'Public visitor' : st[0] === 'time' ? 'Time travel' : (O.store.get().users.find(function (u) { return u.id === st[0]; }) || {}).name;
          var built = O.isBuilt(st[1]) || !!JUMP[st[1]];
          return '<li><a href="#" data-jump="' + st[1] + '" data-as="' + st[0] + '">' + st[1] + '</a> · <i>' + esc(who) + '</i><br>' + esc(st[2]) + (built ? '' : ' <span class="st" style="font-size:10px;opacity:.7">(planned)</span>') + '</li>';
        }).join('') + '</ol></details></div>';
    }).join('');
  }

  /* Shared JSON data file (brief §2) — see js/core/datafile.js */
  function sharedPanel() {
    var D = O.datafile, i = D ? D.info() : { status: 'unsupported' };
    var head = '<div class="dd-label">Shared data (temporary database)</div>';
    if (i.status === 'unsupported') return head + '<p class="df-note">A shared data file needs <b>Chrome or Edge</b> on a computer. In this browser the demo data stays in this browser only.</p>';
    if (i.status === 'off') return head +
      '<p class="df-note">Now: <b>this browser only</b>. To share one set of demo data between browsers (for example Manager in Chrome, Investor in Edge), connect every browser to the same JSON file, e.g. on the Desktop.</p>' +
      (i.message ? '<p class="df-note warn">' + esc(i.message) + '</p>' : '') +
      '<div class="row gap-2 row-wrap"><button class="dd-btn" data-df="create">' + icon('file-plus', 'ic-sm') + 'Create data file</button><button class="dd-btn" data-df="open">' + icon('folder-open', 'ic-sm') + 'Open existing file</button></div>' +
      '<p class="df-note" style="margin-top:8px">First browser: <i>Create</i> (saves nswiif-demo-data.json with the current data). Other browsers: <i>Open existing file</i> and pick the same file.</p>';
    var st = i.status === 'connected'
      ? '<div class="df-status ok">' + icon('database', 'ic-sm') + '<span><b>' + esc(i.name) + '</b> · shared · revision ' + i.rev + '<br><span>Last saved ' + esc(D.ago(i.lastSync)) + (i.lastBy ? ' by ' + esc(i.lastBy) : '') + '</span></span></div>'
      : '<div class="df-status warn">' + icon('triangle-alert', 'ic-sm') + '<span><b>' + esc(i.name || 'Shared data file') + '</b><br><span>' + esc(i.message) + '</span></span></div>';
    var btns = i.status === 'permission' ? '<button class="dd-btn" data-df="reconnect">' + icon('refresh-cw', 'ic-sm') + 'Reconnect</button>'
      : i.status === 'version' ? '<button class="dd-btn warn" data-df="reseed">' + icon('rotate-ccw', 'ic-sm') + 'Re-seed shared file</button>'
      : i.status === 'error' ? '<button class="dd-btn" data-df="open">' + icon('folder-open', 'ic-sm') + 'Connect again</button>'
      : '<button class="dd-btn" data-df="sync">' + icon('refresh-cw', 'ic-sm') + 'Sync now</button>';
    return head + st + '<div class="row gap-2 row-wrap" style="margin-top:8px">' + btns + '<button class="dd-btn" data-df="disconnect">' + icon('unplug', 'ic-sm') + 'Disconnect</button></div>';
  }

  function timePanel() {
    var today = O.store.today();
    var shared = O.datafile && O.datafile.info().status === 'connected';
    return sharedPanel() + '<div class="dd-label" style="margin-top:18px">Demo date</div>' +
      '<div class="today">' + O.fmt.date(today) + ' <span style="font-weight:400;color:#9aa6bd">(' + esc(O.fmt.bs(today)) + ' BS)</span></div>' +
      '<p style="color:#9aa6bd;margin:6px 0 10px">Move time forward to show clocks turning amber/red, overdue replies and grievance escalation.</p>' +
      '<div class="row gap-2 row-wrap"><button class="dd-btn" data-travel="1">' + icon('fast-forward', 'ic-sm') + '+1 working day</button>' +
      '<button class="dd-btn" data-travel="5">' + icon('fast-forward', 'ic-sm') + '+5 working days</button>' +
      '<button class="dd-btn" data-travel="0">' + icon('rotate-ccw', 'ic-sm') + 'Back to start date</button></div>' +
      '<div class="dd-label" style="margin-top:18px">Organisations not being demonstrated</div>' +
      '<p style="color:#9aa6bd;margin:0 0 10px">Let the participating organisations act on the investor\'s applications (click again for the next step: scrutiny → query/approval → approval after reply).</p>' +
      '<button class="dd-btn" data-process>' + icon('cog', 'ic-sm') + 'Agencies process pending work</button>' +
      '<div class="dd-label" style="margin-top:18px">Demo data</div>' +
      '<p style="color:#9aa6bd;margin:0 0 10px">' + (shared ? 'Reset returns the <b>shared file</b> to the starting point: every connected browser follows.' : 'Data is stored only in this browser. Reset returns every persona, application and document to the starting point.') + '</p>' +
      '<button class="dd-btn warn" data-reset>' + icon('trash-2', 'ic-sm') + 'Reset demo data</button>' +
      '<div class="dd-label" style="margin-top:18px">Open device views</div>' +
      '<div class="row gap-2 row-wrap"><a class="dd-btn" href="index.html#/home">' + icon('monitor', 'ic-sm') + 'Web</a><a class="dd-btn" href="mobile.html">' + icon('smartphone', 'ic-sm') + 'iPhone app</a><a class="dd-btn" href="tablet.html">' + icon('tablet', 'ic-sm') + 'iPad app</a><a class="dd-btn" href="index.html#/gallery">' + icon('component', 'ic-sm') + 'Component sheet</a></div>';
  }

  function screenPanel() {
    var list = (O.data.screens || []).filter(function (x) { return (O.data.HIDDEN_SCREENS || []).indexOf(x.id) === -1; });
    var built = list.filter(function (s) { return O.isBuilt(s.id); }).length;
    return '<input class="dd-search" placeholder="Filter screens (e.g. M7, locker)…" data-screen-filter>' +
      '<div class="dd-label">' + built + ' of ' + list.length + ' screens built</div><div data-screen-list>' +
      list.map(function (s) {
        var b = O.isBuilt(s.id);
        return '<div class="scr" data-text="' + esc((s.id + ' ' + s.title + ' ' + (O.data.MODULES[s.module] || '')).toLowerCase()) + '"><a href="' + hrefFor(s.id) + '">' + s.id + '</a><span>' + esc(s.title) + (s.priority === 'Later' ? ' <i style="color:#8390a8">(Later)</i>' : '') + '</span><span class="st ' + (b ? 'built' : '') + '">' + (b ? 'built' : 'R' + s.round) + '</span></div>';
      }).join('') + '</div>';
  }

  function drawerHtml() {
    var body = { personas: personaList, journeys: journeyList, time: timePanel, screens: screenPanel }[tab]();
    /* Devices (brief §4.2): the same profile and the same data on the web, the iPhone app and the iPad app */
    var page = /mobile\.html/.test(location.pathname) ? 'mobile' : /tablet\.html/.test(location.pathname) ? 'tablet' : 'web';
    var devs = '<div class="dd-devices">' + [['web', 'index.html#/home', 'monitor', 'Web'], ['mobile', 'mobile.html#/app', 'smartphone', 'iPhone'], ['tablet', 'tablet.html#/app', 'tablet', 'iPad']].map(function (d) {
      return '<a class="dd-dev' + (page === d[0] ? ' on' : '') + '" href="' + d[1] + '" data-device="' + d[0] + '">' + icon(d[2], 'ic-sm') + d[3] + '</a>'; }).join('') + '</div>';
    return '<header><div><b>Demo controls</b><span>Presenter tools — not part of the product</span></div><button class="dd-btn" data-demo-close>' + icon('x', 'ic-sm') + '</button></header>' + devs +
      '<div class="dd-tabs">' + [['personas', 'Personas'], ['journeys', 'Journeys'], ['time', 'Time & data'], ['screens', 'Screens']].map(function (t) {
        return '<button data-demo-tab="' + t[0] + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + '</button>';
      }).join('') + '</div><div class="dd-body">' + body + '</div>';
  }

  function draw() {
    var d = O.$('.demo-drawer');
    if (!open) { if (d) d.remove(); return; }
    if (!d) { d = document.createElement('div'); d.className = 'demo-drawer'; document.body.appendChild(d); }
    d.innerHTML = drawerHtml();
  }

  /* Persona → where to land (respecting device) */
  function landFor(u) {
    if (!u) return 'index.html#/home';
    /* switching profile on the iPad or iPhone keeps the device when that profile has a view there (brief 2 §28) */
    if (/tablet\.html/.test(location.pathname) && (u.role === 'agency' || u.role === 'manager')) return 'tablet.html#/app';
    if (/mobile\.html/.test(location.pathname) && (u.role === 'agency' || u.role === 'investor')) return 'mobile.html#/app';
    if (u.device === 'mobile') return 'mobile.html';
    if (u.device === 'tablet') return 'tablet.html';
    return 'index.html' + O.shell.homeFor(u);
  }
  function samePage(href) {
    var page = location.pathname.split('/').pop() || 'index.html';
    return href.split('#')[0] === page;
  }
  function navigate(href) {
    if (samePage(href)) { var h = href.split('#')[1]; if (h) O.go(h.replace(/^\//, '/')); else O.router.refresh(); }
    else location.href = href;
  }

  function choosePersona(id) {
    if (id === 'guest') O.store.update(function (s) { s.session.loggedIn = false; s.session.personaId = null; });
    else O.store.update(function (s) {
      s.session.personaId = id; s.session.loggedIn = true;
      var u = s.users.find(function (x) { return x.id === id; });
      if (u && u.businesses && u.businesses.length) s.session.businessId = u.businesses[0];
    });
  }

  /* Time travel. Later rounds register checks in O.onTimeTravel (escalations etc.) */
  O.onTimeTravel = O.onTimeTravel || [];
  function travel(n) {
    O.store.update(function (s) {
      var before = s.meta.today;
      s.meta.today = n === 0 ? O.seed().meta.today : O.clock.addWorkingDays(s.meta.today, n);
      O.onTimeTravel.forEach(function (fn) { try { fn(s, before, s.meta.today); } catch (e) { console.error(e); } });
    }, { action: 'Demo time moved', detail: n === 0 ? 'reset to start date' : '+' + n + ' working days' });
    O.ui.toast('Demo date changed', 'Today is now ' + O.fmt.date(O.store.today()), 'info');
  }

  /* Default time-travel check: notify officers when clocks turn amber/red */
  O.onTimeTravel.push(function (s, before, after) {
    s.applications.forEach(function (a) {
      if (!O.workflow.isOpen(a.status) || !a.clock || !a.clock.start) return;
      var was = O.clock.evaluate(a.clock, before).state, now = O.clock.evaluate(a.clock, after).state;
      if (was !== now && (now === 'amber' || now === 'red')) {
        O.notify.add(s, { to: 'role:agency', org: a.agency, type: now === 'red' ? 'sla_breach' : 'sla_risk', body: a.id + ' — ' + (O.service(a.serviceId) || {}).name, link: '#/M11-03/' + a.id, at: after + 'T09:00' });
      }
    });
  });

  O.demobar = {
    ensure: function () {
      if (!O.$('.demo-fab')) {
        var b = document.createElement('button');
        b.className = 'demo-fab'; b.setAttribute('data-open-demobar', '');
        b.innerHTML = '<span class="dot"></span>Demo';
        document.body.appendChild(b);
      }
      if (open) draw();
    },
    open: function (t) { open = true; if (t) tab = t; draw(); },
    close: function () { open = false; draw(); }
  };

  document.addEventListener('click', function (e) {
    var el;
    if ((el = e.target.closest('[data-open-demobar]'))) { e.preventDefault(); open = !open || !!el.closest('.app-main, .card'); if (el.closest('.app-main, .card')) tab = 'personas'; draw(); return; }
    if (!e.target.closest('.demo-drawer')) return;
    if (e.target.closest('[data-demo-close]')) { O.demobar.close(); return; }
    if ((el = e.target.closest('[data-demo-tab]'))) { tab = el.getAttribute('data-demo-tab'); draw(); return; }
    if ((el = e.target.closest('[data-persona]'))) {
      var id = el.getAttribute('data-persona');
      choosePersona(id);
      var u = O.persona();
      O.ui.toast('Persona switched', id === 'guest' ? 'You are now a public visitor' : 'Now acting as ' + u.name, 'ok');
      navigate(id === 'guest' ? 'index.html#/home' : landFor(u));
      draw(); return;
    }
    if ((el = e.target.closest('[data-jump]'))) {
      e.preventDefault();
      var as = el.getAttribute('data-as');
      if (as !== 'time') choosePersona(as);
      /* journey B is played in the Department of Industry workspace */
      if (as === 'u-desk' && /^M11-0[1-6]$/.test(el.getAttribute('data-jump'))) O.store.update(function (s) { s.session.orgId = 'DOI'; });
      navigate(hrefFor(el.getAttribute('data-jump')));
      return;
    }
    if ((el = e.target.closest('[data-travel]'))) { travel(+el.getAttribute('data-travel')); draw(); return; }
    if (e.target.closest('[data-process]')) {
      var done = [];
      O.store.update(function (s) { done = O.engine.autoProcess(s); }, { action: 'Simulated agency processing' });
      O.ui.toast(done.length ? 'Agencies acted on ' + done.length + ' application(s)' : 'Nothing pending', done.join(' · '), done.length ? 'ok' : 'info');
      return;
    }
    if (e.target.closest('[data-reset]')) {
      if (confirm(O.datafile && O.datafile.info().status === 'connected' ? 'Reset the SHARED demo data to the starting point? Every browser connected to the file will follow.' : 'Reset all demo data to the starting point?')) { O.store.reset(); O.ui.toast('Demo data reset', 'Everything is back to the starting point.', 'ok'); draw(); }
    }
  });
  document.addEventListener('input', function (e) {
    if (!e.target.matches('[data-screen-filter]')) return;
    var q = e.target.value.toLowerCase().trim();
    O.$$('[data-screen-list] .scr').forEach(function (r) { r.style.display = !q || r.getAttribute('data-text').indexOf(q) > -1 ? '' : 'none'; });
  });
  O.store.subscribe(function () { if (open) draw(); });
  if (O.datafile) O.datafile.on(function () { if (open) draw(); });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-play]'); if (b && O.player) { e.preventDefault(); O.player.play(b.getAttribute('data-play')); } });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-play-chain]'); if (b && O.player) { e.preventDefault(); O.player.play(b.getAttribute('data-play-chain'), { chain: true }); } });
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-df]'); if (!el || !O.datafile) return;
    var a = el.getAttribute('data-df'), D = O.datafile;
    if (a === 'create') D.create(); else if (a === 'open') D.open(); else if (a === 'reconnect') D.reconnect();
    else if (a === 'sync') D.syncNow();
    else if (a === 'reseed') { if (confirm('Replace the shared file with fresh starting data?')) D.reseed(); }
    else if (a === 'disconnect') { if (confirm('Stop sharing? This browser keeps a copy of the current data.')) D.disconnect(); }
  });
})(window.OSSC);
