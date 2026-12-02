/* =====================================================================
   Hydropower journey — TO-BE (Dec 2026, user's energy slides p.18–21)
   "A green channel and parallel licensing cut 39 touch points to 9."
   - HYDRO_CLEARANCES   the 21-row as-is register (p.19), replaces the 19 rows
   - HYDRO_TOUCHPOINTS  the 39 as-is touch points by stage (p.18)
   - HYDRO_BOTTLENECKS  A1–A4, R1–R3, P1–P4 (p.20) with the to-be answer
   - HYDRO_GATEWAYS     the 5 to-be gateways, 9 front-door interactions (p.21)
   - services: no paper copies (3 → 0), every approval gets a published
     clock (indicative to-be targets), ward recommendation, royalty return,
     repatriation and share sale
   - O.dossier          one consistent set of project facts and a value for
     every application-form field of the fictional Lali Khola project
   - O.data.siteCheck   the AI site wizard's (simulated) map checks
   Loads after js/data/hydro.js. All project data is fictional.
   ===================================================================== */
(function (O) {
  'use strict';
  if (!O.data || !O.data.HYDRO_PROJECT) return;
  var HP = O.data.HYDRO_PROJECT;
  HP.short = 'Lali Khola HEP';
  /* the investor who registers in journey O (fictional): authorised representative of the company */
  HP.investor = { name: 'Arjun Rai', mobile: '9851021600', email: 'arjun.rai@lalikholahydro.com.np', nationality: 'Nepali', idNumber: 'NIN-517-204-889' };
  HP.partnerName = String(HP.partner).replace(/\s*\(Singapore\)$/, '');

  /* ---------- Services: the to-be rules ---------- */
  function S(id, agency, name, days, output, stage, extra) {
    return Object.assign({ id: id, agency: agency, name: name, slaText: days + ' working days', standard: days, noStd: false, output: output, stage: stage, mode: 'online', channel: 'online',
      fee: 0, feeTodo: false, docs: [], steps: ['NSWIIF intake and completeness check', 'Agency desk review', 'Decision and issuance'], sectors: ['energy'], investor: ['foreign', 'domestic', 'jv'], legal: '', hydro: true }, extra || {});
  }
  var NEW = [
    S('WARD-REC', 'MUNI', 'Ward recommendation for the project', 7, 'Ward recommendation letter', 'setup', { channel: 'offline', mode: 'offline', tier: 'L', legal: 'Local Government Operation Act 2074',
      legs: [{ office: 'MUNI', act: 'Ward office recommendation (signed by the ward chair)', kind: 'consent' }], steps: ['Filed once at the NSWIIF', 'Case Manager obtains the ward letter', 'Letter added to the Entity Locker'],
      docs: ['Project profile', 'Site map'], validity: 'One-time', feeText: 'Local fee' }),
    S('DOED-ROYALTY', 'DOED', 'Yearly royalty return and progress report', 15, 'Royalty receipt and progress acknowledgement', 'aftercare', { tier: 'N', legal: 'Electricity Rules 2050 (royalty); Intergovernmental Fiscal Arrangement Act 2074',
      docs: ['Royalty statement', 'Progress report', 'Meter data'], validity: 'Yearly', feeText: 'Capacity + energy royalty (shared with province and local level)' }),
    S('DOI-REPAT', 'DOI', 'Recommendation to repatriate dividends', 15, 'DoI repatriation recommendation', 'aftercare', { tier: 'N', sectors: ['all'], investor: ['foreign', 'jv'], legal: 'FITTA 2075 s.20',
      docs: ['Audited accounts', 'Tax clearance', 'Board resolution'], validity: 'Each repatriation', feeText: '—' }),
    S('DOI-SHARESALE', 'DOI', 'Approval of a share sale by the foreign investor', 15, 'Share sale approval', 'aftercare', { tier: 'N', sectors: ['all'], investor: ['foreign', 'jv'], legal: 'FITTA 2075 s.19 (amended)',
      docs: ['Share sale agreement', 'Valuation', 'Tax clearance'], validity: 'One-time', feeText: '—' })
  ];
  NEW.forEach(function (s) { if (!O.service(s.id)) O.data.services.push(s); });

  /* No paper copies in the to-be (paper copies per licence file 3 → 0) */
  ['DOED-SURVEY', 'DOED-GEN'].forEach(function (id) { var s = O.service(id); if (s) { s.copies = 0; s.channelText = 'NSWIIF e-filing (no paper copies)'; } });
  /* Every approval gets a published clock (to-be targets, indicative — slide p.21: "to be validated with agencies") */
  var TOBE_STD = { 'MOFE-EIA': 60, 'MOFE-FOREST': 60, 'DFO-FELL': 60, 'DNPWC-BZ': 60, 'LAND-ACQ': 60, 'LOCAL-CONSENT': 30, 'NEA-GRID': 45, 'NEA-PPA': 60, 'SEBON-IPO': 60, 'NEA-COD': 30, 'MOFE-MONREP': 30, 'DOED-TRANSFER': 60, 'DOED-CUSREC': 7, 'DOC-EXEMPT': 7 };
  Object.keys(TOBE_STD).forEach(function (id) { var s = O.service(id); if (s) { s.standard = TOBE_STD[id]; s.noStd = false; s.slaText = TOBE_STD[id] + ' working days (to-be target)'; s.tobeStd = true; } });
  /* Nepali fiscal year (starts mid-July) relative to the demo's "today": fy(s, 0) current, fy(s, -1) last completed */
  function fy(s, k) { var d = O.parseDate((s || O.store.get()).meta.today), y = d.getFullYear() + 56 + ((d.getMonth() > 6 || (d.getMonth() === 6 && d.getDate() >= 16)) ? 1 : 0) + (k || 0); return y + '/' + String((y + 1) % 100).padStart(2, '0'); }
  O.data.fiscalYear = fy;
  function fyField(f) { if (f.fieldId === 'fiscalYear') Object.defineProperty(f, 'options', { enumerable: true, configurable: true, get: function () { var s = O.store && O.store.peek && O.store.peek(); return s ? [fy(s, -1), fy(s, 0)] : ['2082/83', '2083/84']; } }); }
  ['MOFE-MONREP', 'DOLOS-AUDIT'].forEach(function (id) { var m = O.data.SERVICE_META && O.data.SERVICE_META[id]; if (m) m.fields.forEach(fyField); });

  /* ---------- The as-is register: 21 rows in journey order (slide p.19) ---------- */
  O.data.HYDRO_STAGES = [
    { n: 1, key: 'intent', label: 'Intent', sub: 'Licence data, route check and the unwritten DoED concurrence', gateway: 'start' },
    { n: 2, key: 'establish', label: 'Establish', sub: 'Investment approval, company, ward, bank and survey licence', gateway: 'start' },
    { n: 3, key: 'ground', label: 'Ground', sub: 'Environment, forest, park, land and local consents; customs', gateway: 'site' },
    { n: 4, key: 'commission', label: 'Commission', sub: 'Generation licence, grid, PPA, financial closure and IPO', gateway: 'connect' },
    { n: 5, key: 'operate', label: 'Operate', sub: 'Commercial operation, royalty, yearly compliance and repatriation', gateway: 'operate' },
    { n: 6, key: 'exit', label: 'Exit', sub: 'Share sale, transfer or handover at licence end', gateway: 'transfer' }
  ];
  function R(n, stage, name, tier, authority, law, channel, time, fee, docs, validity, svcs, mode, red) { return { n: n, stage: stage, name: name, tier: tier, authority: authority, law: law, channel: channel, time: time, fee: fee, docs: docs, validity: validity, services: svcs, mode: mode, red: red || {} }; }
  O.data.HYDRO_CLEARANCES = [
    R(1, 'intent', 'DoED concurrence (unwritten)', 'N', 'DoED, asked for by Invest Nepal', 'None: practice only', 'Letter', 'Not stated', '—', 'Project profile', '—', ['INVN-FDI'], 'online', { time: 1, law: 1 }),
    R(2, 'establish', 'FDI approval (DoI or Invest Nepal)', 'N', 'DoI; Invest Nepal > NPR 6 bn (disputed)', 'FITTA s17 (amd. 2025); PPPIA', 'IMIS online', '7 days', '—', 'KYC, project profile, bank reference', 'One-time', ['INVN-FDI'], 'online'),
    R(3, 'establish', 'Company, PAN / VAT, industry regn', 'N', 'OCR; IRD; DoI', 'Companies Act; IEA 2076', 'CAMIS; IRD; IMIS', '7 + 3 days', 'By capital', 'MoA, AoA, KYC, project report', 'Register within 35 days', ['OCR-REG', 'IRD-PAN', 'DOI-IND'], 'online'),
    R(4, 'establish', 'Ward recommendation', 'L', 'Ward office', 'Local Govt Operation Act 2074', 'In person', 'Not stated', 'Local fee', 'Project profile, site map', 'One-time', ['WARD-REC'], 'offline', { time: 1, channel: 1 }),
    R(5, 'establish', 'Bank account; prior notice to NRB', 'N', 'Commercial bank; Nepal Rastra Bank', 'FITTA s16; NRB FI & FL Bylaws 2078', 'Bank; NRB notice', 'Not stated', '—', 'FDI approval, remittance advice', 'Each tranche', ['NRB-FDI'], 'online', { time: 1 }),
    R(6, 'establish', 'Survey licence', 'N', 'DoED', 'Electricity Act; Rules 2050', 'Portal + 3 copies', '30 days (paused)', 'Tiered by MW', 'Desk study, capacity, site map', 'Up to 5 years', ['DOED-SURVEY'], 'online'),
    R(7, 'ground', 'IEE / EIA approval', 'N/L', 'MoEWRI (IEE); MoFE (EIA)', 'EPA 2076; EPR 2077', 'Paper + hearing', '15 / 35 days', '—', 'Scoping, ToR, report, hearing minutes', 'Query restarts clock', ['MOFE-EIA'], 'offline', { channel: 1 }),
    R(8, 'ground', 'Forest land use; tree felling', 'N/P', 'MoFE; Cabinet; Division Forest Office', 'Forests Act 2076 s42', 'Paper, site survey', 'No time limit', 'Land or planting cost', 'Forest inventory, felling list, maps', 'Term, e.g. 25 years', ['MOFE-FOREST', 'DFO-FELL'], 'offline', { channel: 1, time: 1 }),
    R(9, 'ground', 'Protected-area or buffer-zone use', 'N', 'DNPWC; Cabinet', 'NPWC Act 2029', 'Paper', 'No time limit', '—', 'EIA, park consent', 'Contested in court', ['DNPWC-BZ'], 'offline', { channel: 1, time: 1 }),
    R(10, 'ground', 'Land acquisition, compensation', 'N', 'CDO-led committee; LRO', 'Land Acquisition Act 2034', 'In person', 'Not stated', 'Compensation', 'Cadastral maps, owner lists', '—', ['LAND-ACQ'], 'offline', { channel: 1, time: 1 }),
    R(11, 'ground', 'Local, CFUG and quarry consents', 'L/N', 'Municipality; CFUGs; CDO', 'LGOA 2074; Forests Act 2076', 'In person', 'Not stated', 'Local taxes, benefits', 'Recommendation letters, MoUs', 'Per permit', ['LOCAL-CONSENT'], 'offline', { channel: 1, time: 1 }),
    R(12, 'ground', 'Customs duty concession', 'N', 'DoED letter; Customs', 'Customs Act 2064; Finance Act', 'NNSW + DoED letter', 'Not stated', 'Concessional duty', 'Equipment list, DoED letter', 'Per consignment', ['DOED-CUSREC', 'DOC-EXEMPT'], 'online', { time: 1 }),
    R(13, 'commission', 'Generation licence', 'N', 'DoED; ministry above 100 MW', 'Electricity Act; Rules 2050', 'Portal + 3 copies', '120 days', '—', 'DPR, EIA approval, financing plan', 'Up to 50 years', ['DOED-GEN'], 'online'),
    R(14, 'commission', 'Grid connection agreement', 'N', 'Nepal Electricity Authority', 'Grid Code; Electricity Rules', 'Paper', 'No final time', 'Connection cost', 'Grid impact study, SLD', 'Life of PPA', ['NEA-GRID'], 'offline', { channel: 1, time: 1 }),
    R(15, 'commission', 'PPA and ERC consent', 'N', 'ERC; NEA', 'ERC Act 2074', 'Paper; ERC lookup', 'No time limit', '—', 'Draft PPA, tariff, licence', 'PPA term', ['NEA-PPA'], 'offline', { channel: 1, time: 1 }),
    R(16, 'commission', 'Financial closure', 'N', 'DoED (licence condition)', 'Licensing Directives 2018 s14', 'Report to DoED', '2 years', '—', 'Loan and equity agreements', '+2 years if >100 MW', ['DOED-FINCLOSE'], 'online'),
    R(17, 'commission', 'Local-share IPO (10%)', 'N', 'SEBON', 'Securities Issue Regs 2073', 'Via issue manager', 'Not stated', 'Face value NPR 100', 'Prospectus, affected-area list', 'Draft: 50% built first', ['SEBON-IPO'], 'offline', { time: 1 }),
    R(18, 'operate', 'Commercial operation; royalty', 'N', 'NEA; DoED (shared P, L)', 'Electricity Act; IGFA 2074', 'Paper', 'Not stated', 'Capacity + energy', 'Test certificates, meter data', 'Royalty yearly', ['NEA-COD', 'DOED-ROYALTY'], 'mixed', { channel: 1, time: 1 }),
    R(19, 'operate', 'Monitoring, consents, labour, tax', 'N', 'MoFE; ERC; DoLOS; SSF; IRD', 'EPR 2077; ERC Act; Labour Act', 'Mixed', 'Audit: Poush end', 'Late audit: NPR 20k', 'Monitoring reports, labour audit', 'Yearly', ['DOLOS-AUDIT', 'MOFE-MONREP'], 'mixed'),
    R(20, 'operate', 'Repatriation of profits or proceeds', 'N', 'DoI, then A-class bank', 'FITTA s20; NRB Bylaws (amd. 2025)', 'DoI letter; bank', '15 + 15 days', '—', 'Audited accounts, tax clearance, board resolution', 'Each repatriation', ['DOI-REPAT', 'NRB-REPAT'], 'online'),
    R(21, 'exit', 'Share sale, transfer or handover', 'N', 'DoI (share sale); DoED; ERC; OCR', 'FITTA s19 (amd.); Electricity Act', 'IMIS; paper', 'Not stated', '—', 'Sale deed, valuation, tax clearance', 'Handover at licence end', ['DOED-TRANSFER', 'DOI-SHARESALE'], 'mixed', { time: 1 })
  ];
  O.data.HYDRO_SOURCE = 'Energy · as-is clearances register and investor journey (Investor Services in Nepal: From Many Doors to One Front Door, pp. 18–21). Sources on the slides: Electricity Act 2049; Rules 2050; Licensing Directives 2018 s14; EPR 2077; Forests Act 2076; NPWC Act 2029; Land Acquisition Act 2034; ERC Act 2074; SEBON regs 2073; FITTA 2075 s15–20; PPPIA 2075; NRB Bylaws 2078 (5th amdt). The to-be targets are indicative, to be validated with agencies.';

  /* ---------- The as-is investor journey: 39 touch points (slide p.18) ----------
     shade: on = online · mix = online + visit or paper · paper = paper or in person; red = no published time; unwritten = no rule */
  function T(stage, name, tier, shade, red, unwritten) { return { stage: stage, name: name, tier: tier, shade: shade, red: !!red, unwritten: !!unwritten }; }
  O.data.HYDRO_TOUCHPOINTS = [
    T('intent', 'Licence data', 'N', 'mix'), T('intent', 'Invest Nepal route check', 'N', 'mix'), T('intent', 'DoED concurrence', 'N', 'on', 1, 1), T('intent', 'Grid capacity check', 'N', 'paper'),
    T('establish', 'FDI approval: DoI / Invest Nepal', 'N', 'on'), T('establish', 'Company registration', 'N', 'mix'), T('establish', 'PAN / VAT', 'N', 'mix'), T('establish', 'Industry registration', 'N', 'on'),
    T('establish', 'Ward recommendation', 'L', 'paper', 1), T('establish', 'Bank account', '', 'mix'), T('establish', 'NRB prior notice', 'N', 'mix'), T('establish', 'Survey licence', 'N', 'mix'),
    T('ground', 'IEE / EIA', 'N', 'paper'), T('ground', 'Local, CFUG consent', 'L', 'paper', 1), T('ground', 'Forest land use', 'N', 'paper', 1), T('ground', 'Tree felling', 'P', 'paper', 1),
    T('ground', 'Protected area use', 'N', 'paper', 1), T('ground', 'Land acquisition', 'N', 'paper', 1), T('ground', 'Quarry, blasting', 'N/L', 'paper', 1), T('ground', 'Duty concession', 'N', 'mix', 1),
    T('commission', 'Generation licence', 'N', 'mix'), T('commission', 'Grid connection', 'N', 'paper', 1), T('commission', 'PPA consent', 'N', 'paper', 1), T('commission', 'Financial closure', 'N', 'mix'),
    T('commission', 'Local-share IPO', 'N', 'mix', 1), T('commission', 'COD declaration', 'N', 'paper', 1),
    T('operate', 'Royalty payment', 'N', 'mix'), T('operate', 'Progress reports', 'N', 'mix'), T('operate', 'Env. monitoring', 'N', 'paper'), T('operate', 'ERC consents', 'N', 'mix', 1),
    T('operate', 'Labour, SSF, tax', 'N', 'on'), T('operate', 'Work permit, visa', 'N', 'mix', 1), T('operate', 'Repatriation: DoI, bank', 'N', 'mix'),
    T('exit', 'Licence transfer', 'N', 'mix', 1), T('exit', 'Handover at term end', 'N', 'paper'), T('exit', 'Share sale: DoI', 'N', 'on'), T('exit', 'Tax clearance', 'N', 'mix', 1),
    T('exit', 'Liquidation', 'N', 'mix', 1), T('exit', 'Proceeds out: DoI, bank', 'N', 'mix')
  ];
  O.data.HYDRO_ASIS = { touchpoints: 39, offices: 21, noTime: 18, paper: 14, unwritten: 1, noLimitConsents: 3, paperCopies: 3, ppaQueue: '16.4 GW waiting for a PPA (July 2026)' };

  /* ---------- Bottlenecks (slide p.20) and the to-be answer the demo shows ---------- */
  function B(code, group, title, text, stages, answer, chapter) { return { code: code, group: group, title: title, text: text, stages: stages, answer: answer, chapter: chapter }; }
  O.data.HYDRO_BOTTLENECKS = [
    B('A1', 'Administrative', 'Two laws, two approvers above NPR 6 bn', 'The PPP and Investment Act names Invest Nepal; the amended FITTA appears to let DoI approve any amount. Licences stay with DoED.', 'Intent · Establish · Commission', 'One approver fixed in law: the Invest Nepal desk gives the single investment approval.', 'O'),
    B('A2', 'Administrative', 'Forest clearance runs through three levels', 'Cabinet and MoFE decide, forest offices survey and order felling, users consent.', 'Ground', 'Green channel: forest land, felling and CFUG consent in one filing, with one joint field check.', 'P'),
    B('A3', 'Administrative', 'Recommenders, not deciders', 'DoED letters gate customs, land and forest steps; local letters feed the EIA.', 'Ground', 'Letters move system to system: the DoED letter reaches Customs through NNSW with no investor step.', 'P'),
    B('A4', 'Administrative', 'An unwritten step before approval', 'Invest Nepal asks for DoED concurrence before approving FDI; no law or rule provides for it.', 'Intent', 'Codified: an in-system consultation with DoED with a 5-day limit, visible on the case.', 'O'),
    B('R1', 'Regulatory', 'Three consents with no time limit', 'Forest use, grid connection and PPA consent; clearing even one tree can take years.', 'Ground · Commission', 'Every approval has a published clock: green channel 60 days; Connect 120 days with time limits for NEA and ERC.', 'P, Q'),
    B('R2', 'Regulatory', 'Rules change mid-journey', 'New survey licences on hold since April 2026, with no rule for pending files.', 'Establish · Ground · Commission', 'Pending files keep the rules at filing: each gateway stamps its filing date and rule set.', 'O'),
    B('R3', 'Regulatory', 'Deadlines bind the investor, not the state', 'PPA and financial closure are due 2 years after the licence; PPA consent has no limit.', 'Commission', 'The state\'s deadlines run on the same shared clock as the investor\'s.', 'Q'),
    B('P1', 'Procedural', 'Paper copies and restarting clocks', 'Licence files need three paper copies; an EIA query restarts the review clock.', 'Establish · Ground · Commission', 'No paper copies; one query pauses the clock (at most 15 days) instead of restarting it.', 'P'),
    B('P2', 'Procedural', 'PPA queue', '281 projects (16.4 GW) were waiting for a PPA in July 2026.', 'Commission', 'Licence, grid and PPA are processed together, in parallel lanes.', 'Q'),
    B('P3', 'Procedural', 'Local-share IPO backlog', '10% of shares go to local people by IPO; 34 firms waited on SEBON, some 2+ years.', 'Commission', 'The IPO lane runs inside the Connect gateway on its own clock, carried by the Case Manager.', 'Q'),
    B('P4', 'Procedural', 'No shared tracker', 'DoED, MoFE, DFO, NEA, ERC and SEBON each keep their own status; the developer chases each.', 'Establish · Ground · Commission · Operate · Exit', 'One case number, one shared clock and tracker for every agency and office.', 'O–S')
  ];

  /* ---------- The to-be: 5 gateways, 9 front-door interactions (slide p.21) ---------- */
  O.data.HYDRO_GATEWAYS = [
    { key: 'start', n: 1, kicker: 'Gateway 1', label: 'Start', tiers: ['N'], asis: 12, tobe: 2, sla: 30, slaText: 'SLA 30 days', chapter: 'O',
      bullets: ['One approver fixed in law (DoI or Invest Nepal)', 'One e-filing; NRB notified; no paper copies'],
      services: ['INVN-FDI', 'OCR-REG', 'IRD-PAN', 'DOI-IND', 'NRB-FDI', 'DOED-SURVEY', 'WARD-REC'],
      interactions: ['Company registration — the first application', 'One e-filing for the rest: investment approval, PAN/VAT, NRB notice, industry, survey licence, ward letter'] },
    { key: 'site', n: 2, kicker: 'Gateway 2', label: 'Site', tiers: ['N', 'P', 'L'], asis: 8, tobe: 2, sla: 60, slaText: 'SLA 60 days after EIA', chapter: 'P', green: true,
      bullets: ['Green channel: EIA, forest, park, land', 'One joint field check'],
      services: ['MOFE-EIA', 'MOFE-FOREST', 'DFO-FELL', 'DNPWC-BZ', 'LAND-ACQ', 'LOCAL-CONSENT', 'DOED-CUSREC', 'DOC-EXEMPT'],
      interactions: ['One green-channel filing with the EIA', 'Answer to the one query (clock paused)'],
      milestones: [{ key: 'filed', day: 0, label: 'File with EIA' }, { key: 'field', day: 21, label: 'Joint field check' }, { key: 'query', day: null, label: 'Paused', sub: 'One query (max 15 days)' }, { key: 'mofe', day: 45, label: 'MoFE recommends' }, { key: 'cabinet', day: 60, label: 'Cabinet decides, else escalate' }] },
    { key: 'connect', n: 3, kicker: 'Gateway 3', label: 'Connect', tiers: ['N'], asis: 6, tobe: 2, sla: 120, slaText: 'SLA 120 days', chapter: 'Q',
      bullets: ['Licence, grid and PPA processed together', 'Legal time limits for ERC and NEA'],
      services: ['DOED-GEN', 'NEA-GRID', 'NEA-PPA', 'DOED-FINCLOSE', 'SEBON-IPO', 'NEA-COD'], slaServices: ['DOED-GEN', 'NEA-GRID', 'NEA-PPA'],
      interactions: ['One filing: generation licence, grid connection and PPA', 'One filing: financial closure, local-share IPO and COD'] },
    { key: 'operate', n: 4, kicker: 'Aftercare', label: 'Operate', tiers: ['N', 'P', 'L'], asis: 7, tobe: 2, sla: 0, slaText: 'SLA Online', chapter: 'R',
      bullets: ['Royalty and monitoring filed once', 'Repatriation: DoI and bank in one case'],
      services: ['DOED-ROYALTY', 'DOLOS-AUDIT', 'MOFE-MONREP', 'DOI-REPAT', 'NRB-REPAT'],
      interactions: ['One yearly filing: royalty, progress, monitoring, ERC, labour, SSF and tax', 'Repatriation of dividends: DoI and bank in one case'] },
    { key: 'transfer', n: 5, kicker: 'Exit', label: 'Transfer', tiers: ['N'], asis: 6, tobe: 1, sla: 60, slaText: 'SLA 60 days', chapter: 'S',
      bullets: ['One filing for transfer or handover', 'DoED, ERC and DoI review in parallel'],
      services: ['DOED-TRANSFER', 'DOI-SHARESALE'],
      interactions: ['One filing for share sale, transfer and handover'] }
  ];
  O.data.HYDRO_TOBE = { touchpoints: 9, offices: 1, noLimitConsents: 0, paperCopies: 0,
    frontDoor: ['One front door', 'One profile, one case no.', 'Shared clock and tracker', 'AI site wizard: river, MW and location → forest, park and grid checks'],
    joint: ['One field visit: EIA, forest, land, park', 'Shared map record for all agencies', 'Forest staff pooled for priority projects'],
    dereg: ['Time limits in law: forest, grid, PPA', 'Pending files keep the rules at filing', 'One approver above NPR 6 bn, set in law', 'Codify or drop the DoED concurrence'] };
  O.gatewayOf = function (svcId) { return O.data.HYDRO_GATEWAYS.find(function (g) { return g.services.indexOf(svcId) > -1; }) || null; };

  /* ---------- Approval roadmap and Apply for Services for a hydropower project: the register's six stages ----------
     (Dec 2026, user's request: Intent · Establish · Ground · Commission · Operate · Exit, mapped as in the
     clearances register, slide p.19). Services outside the register go by their own stage. */
  O.data.HYDRO_ROADMAP = [
    { key: 'intent', label: 'Intent', sub: 'Licence data, route check, DoED concurrence' },
    { key: 'establish', label: 'Establish', sub: 'Investment approval, company, ward, bank, survey licence' },
    { key: 'ground', label: 'Ground', sub: 'Environment, forest, park, land, local consents, customs' },
    { key: 'commission', label: 'Commission', sub: 'Generation licence, grid, PPA, financial closure, IPO' },
    { key: 'operate', label: 'Operate', sub: 'Commercial operation, royalty, yearly compliance, repatriation' },
    { key: 'exit', label: 'Exit', sub: 'Share sale, transfer or handover' }
  ];
  var BY_STAGE = { setup: 'establish', preconstruction: 'ground', construction: 'commission', operation: 'operate', aftercare: 'operate' };
  /* approvals a hydro project may need that are not rows of the register, placed as on the as-is journey slide (p.18):
     work permits and visas under Operate, tax clearance under Exit; the foreign loan consent with financial closure */
  var EXTRA_STAGE = { 'NRB-LOAN': 'commission', 'DOLOS-WP': 'operate', 'DOLOS-WPR': 'operate', 'IMM-BIZ': 'operate', 'IMM-PROJ': 'operate', 'IMM-RES': 'operate', 'NRB-ROY': 'operate', 'IRD-VAT': 'establish', 'IRD-TCC': 'exit', 'OCR-SHARE': 'exit' };
  O.hydroStageOf = function (svc, stage) {
    if (EXTRA_STAGE[svc]) return EXTRA_STAGE[svc];
    var row = O.data.HYDRO_CLEARANCES.find(function (r) { return r.stage !== 'intent' && r.services.indexOf(svc) > -1; });
    return row ? row.stage : BY_STAGE[stage || (O.service(svc) || {}).stage] || 'establish';
  };
  /* Intent: touch points the NSWIIF now handles itself — no application by the investor */
  O.data.HYDRO_INTENT = [
    { name: 'Licence data and route check', how: 'Done by the AI site wizard in Know Your Approvals', tier: 'N' },
    { name: 'Grid capacity check', how: 'Done by the AI site wizard (NEA grid data)', tier: 'N' },
    { name: 'DoED concurrence', how: 'Asked by Invest Nepal inside the NSWIIF, 5 working days (was unwritten)', tier: 'N' }
  ];

  /* ---------- Documents in a green-channel filing ----------
     A document another approval of the SAME filing issues is linked when issued (not uploaded);
     a document from a LATER gateway (EIA approval, land deed, licence) is not asked for yet. */
  O.data.DOC_SOURCE = { 'ibn-approval': 'INVN-FDI', 'fdi-approval': 'INVN-FDI', 'incorporation': 'OCR-REG', 'pan': 'IRD-PAN', 'fdi-record': 'NRB-FDI',
    'env-clearance': 'MOFE-EIA', 'eia-approval': 'MOFE-EIA', 'lease-deed': 'LAND-ACQ', 'land-docs': 'LAND-ACQ', 'gen-licence': 'DOED-GEN', 'doi-recommendation': 'DOI-REPAT' };
  if (O.data.CAF_DOC_LOCKER) Object.keys(O.data.DOC_SOURCE).forEach(function (t) { var c = 'cert-' + O.data.DOC_SOURCE[t], l = O.data.CAF_DOC_LOCKER[t] = O.data.CAF_DOC_LOCKER[t] || []; if (l.indexOf(c) === -1) l.push(c); });
  /* → { kind: 'link'|'later', svc, label } or null */
  O.docPlan = function (s, d, type) {
    var b = (s.businesses || []).find(function (x) { return x.id === d.businessId; }); if (!b || !b.greenChannel) return null;
    var src = O.data.DOC_SOURCE[type]; if (!src) return null;
    var made = (s.documents || []).some(function (x) { return x.businessId === b.id && x.type === 'cert-' + src; }); if (made) return null;
    var sv = O.service(src), ag = sv ? O.agency(sv.agency).short : src;
    if (d.services.indexOf(src) > -1) return { kind: 'link', svc: src, label: 'Issued in this filing by ' + ag + ' — linked automatically' };
    var order = O.data.HYDRO_GATEWAYS.map(function (g) { return g.key; }), gSrc = O.gatewayOf(src), gNow = O.gatewayOf(d.services[0]);
    if (gSrc && gNow && order.indexOf(gSrc.key) > order.indexOf(gNow.key)) return { kind: 'later', svc: src, label: 'Not needed yet — comes with ' + gSrc.kicker + ' ' + gSrc.label + ' (' + sv.name + ')' };
    return null;
  };
  O.docMarker = function (v) { var m = /^(link|later):(.+)$/.exec(String(v || '')); return m ? { kind: m[1], svc: m[2] } : null; };

  /* ---------- Form definitions for the new services ---------- */
  if (O.data.SERVICE_META && O.data.CAF_DOCS) {
    Object.assign(O.data.CAF_DOCS, { 'royalty-statement': 'Royalty statement (capacity and energy)', 'progress-report': 'Yearly progress report', 'audited-accounts': 'Audited financial statements' });
    var INV = ['investor.name', 'investor.role', 'investor.idType', 'investor.idNumber', 'investor.email', 'investor.mobile'];
    var ENT = ['entity.nameEn', 'entity.legalForm', 'entity.companyNo', 'entity.pan', 'entity.address'];
    var f = function (id, label, type, req, extra) { return Object.assign({ fieldId: id, label: label, type: type, required: !!req, section: 'service' }, extra || {}); };
    var M = function (id, common, fields, docs, checklist) { O.data.SERVICE_META[id] = { serviceId: id, common: common, fields: fields, docs: docs, checklist: checklist || [] }; };
    M('WARD-REC', INV.concat(ENT, ['project.location']), [f('ward', 'Ward of the project site', 'text', 1), f('purpose', 'Purpose of the recommendation', 'textarea', 1)], ['project-profile', 'site-map'], ['Site is inside the ward']);
    M('DOED-ROYALTY', INV.concat(ENT), [f('fiscalYear', 'Fiscal year', 'select', 1), f('energyGwh', 'Energy sold in the year (GWh)', 'number', 1, { validation: { min: 0 } }), f('royaltyNpr', 'Royalty paid (NPR)', 'money', 1, { validation: { min: 0 } })], ['royalty-statement', 'progress-report', 'meter-data'], ['Royalty matches the metered energy']);
    M('DOI-REPAT', INV.concat(ENT, ['financial.foreignShare']), [f('repatType', 'Repatriation of', 'select', 1, { options: ['Dividend', 'Loan principal', 'Loan interest', 'Sale proceeds of shares'] }), f('repatAmount', 'Amount (NPR)', 'money', 1), f('fiscalYear', 'Fiscal year of the profit', 'select', 1)], ['financials', 'tax-clearance', 'board-resolution'], ['Tax clearance current', 'FDI recorded with NRB']);
    ['DOED-ROYALTY', 'DOI-REPAT'].forEach(function (id) { O.data.SERVICE_META[id].fields.forEach(fyField); });
    M('DOI-SHARESALE', INV.concat(ENT, ['entity.shareholders']), [f('buyer', 'Buyer of the shares', 'text', 1), f('salePct', 'Shares sold (%)', 'number', 1, { validation: { min: 1, max: 100 } })], ['share-agreement', 'valuation', 'tax-clearance'], ['Valuation attached', 'Tax clearance current']);
  }

  /* ---------- KYA: the clearances the old rules did not give ---------- */
  if (O.data.KYA_RULES && O.data.kyaHydro) {
    var hydro = O.data.kyaHydro, has = function (arr, v) { return (arr || []).indexOf(v) > -1; }, foreign = function (a) { return a.investorType === 'foreign' || a.investorType === 'jv'; };
    var add = function (svc, mandatory, trigger, when, why) { if (!O.data.KYA_RULES.some(function (r) { return r.svc === svc; })) O.data.KYA_RULES.push({ svc: svc, mandatory: mandatory, trigger: trigger, when: when, why: why }); };
    add('WARD-REC', true, 'location', function (a) { return hydro(a); }, function () { return 'The ward office of the project site recommends the project (Local Government Operation Act 2074). In the to-be it is part of your one e-filing; the Case Manager obtains the letter.'; });
    add('DOED-ROYALTY', true, 'hydro', function (a) { return hydro(a); }, function () { return 'Each year the plant files its royalty return and progress report with DoED; royalty is shared with the province and local level (IGFA 2074).'; });
    add('DOI-REPAT', false, 'fx', function (a) { return hydro(a) && has(a.fx, 'repat'); }, function () { return 'Dividends go home with a DoI recommendation and then the bank (FITTA s.20) — one case in the to-be.'; });
    add('NRB-REPAT', false, 'fx', function (a) { return hydro(a) && has(a.fx, 'repat'); }, function () { return 'The bank remits the dividend through Nepal Rastra Bank after the DoI recommendation (FITTA s.20; NRB Bylaws).'; });
    add('DOI-SHARESALE', false, 'activity', function (a) { return hydro(a) && foreign(a); }, function () { return 'A foreign investor selling its shares needs DoI approval (FITTA s.19, amended).'; });
    Object.assign(O.data.KYA_DEPENDS, { 'WARD-REC': ['OCR-REG'], 'DOED-ROYALTY': ['NEA-COD'], 'DOI-REPAT': ['NEA-COD'], 'DOI-SHARESALE': ['NEA-COD'] });
  }

  /* ---------- The AI site wizard's map checks (simulated) ---------- */
  if (O.simulate && O.simulate.SYSTEMS) O.simulate.SYSTEMS.gis = { mark: 'GIS', name: 'NSWIIF site wizard', sub: 'Map layers: forest, protected areas, cadastre, grid, DoED licences', color: '#1c6b4a' };
  O.data.siteCheck = function (a, river) {
    var mw = a.capacity || 0, lali = /lali/i.test(river || '');
    return {
      river: river || 'the river', mw: mw, district: a.district, province: a.province,
      intake: lali ? 'Intake at Num, Makalu Rural Municipality-4' : 'Intake on ' + river,
      forestHa: lali ? 38.4 : Math.round(mw * 0.18 * 10) / 10, cfHa: lali ? 21.6 : Math.round(mw * 0.1 * 10) / 10, cfugs: 3,
      park: a.district === 'Sankhuwasabha' ? 'Makalu Barun National Park buffer zone' : 'No protected area', parkHa: a.district === 'Sankhuwasabha' ? 4.2 : 0,
      privateHa: lali ? 48.6 : Math.round(mw * 0.22 * 10) / 10, households: lali ? 164 : Math.round(mw * 0.75),
      grid: 'Tumlingtar 220/400 kV substation (Koshi corridor), 18 km; about 240 MW spare capacity in 2031',
      licence: 'No overlapping survey or generation licence on this reach (DoED licence register)'
    };
  };

  /* ---------- The project dossier: one consistent set of facts, a value for every form field ---------- */
  function shift(s, days) { var d = O.parseDate(s.meta.today); d.setDate(d.getDate() + days); return O.isoDate(d); }
  function lastFy(s) { return fy(s, -1); }
  function certNo(s, b, type, fb) { var d = (s.documents || []).find(function (x) { return x.businessId === b.id && x.type === type; }); return d ? d.number : fb; }
  var LALI = {
    facts: {
      river: 'Lali Khola (a tributary of the Arun River)', site: 'Makalu Rural Municipality-4, Sankhuwasabha, Koshi Province', mw: 216, type: 'Run-of-river with daily pondage',
      discharge: '52 m³/s design discharge', head: '498 m gross head', energy: '1,236 GWh a year (dry season 280 GWh)', tunnel: '8.4 km headrace tunnel', line: '18 km 400 kV double-circuit line to Tumlingtar substation',
      forestHa: 38.4, cfHa: 21.6, cfugs: 3, trees: 6850, park: 'Makalu Barun National Park buffer zone', parkHa: 4.2, privateHa: 48.6, households: 164,
      equity: 12600000000, debt: 29400000000, shares: 126000000, partner: HP.partner, partnerNp: HP.partnerNp
    },
    form: {
      'investor.role': 'Authorised representative',
      'investor.nationality': 'Nepali',
      'entity.legalForm': 'Public limited company',
      'entity.address': 'Makalu Rural Municipality-4, Sankhuwasabha, Koshi Province',
      'entity.shareholders': HP.partnerName + ' (Singapore) 60%; ' + HP.partnerNp + ' (Nepal) 40%',
      'project.sector': 'Energy',
      'project.activity': 'Hydropower (run-of-river)',
      'project.products': 'Electricity: 216 MW run-of-river plant, about 1,236 GWh a year sold to NEA',
      'project.capacity': '216 MW',
      'project.location': 'Makalu Rural Municipality-4, Sankhuwasabha, Koshi Province',
      'project.landType': 'Acquisition',
      'project.landArea': '955',
      'project.jobsNepali': '408', 'project.jobsForeign': '12',
      'financial.investment': '42000000000', 'financial.foreignShare': '60', 'financial.equityPct': '30', 'financial.foreignLoan': 'Yes', 'financial.turnover': '7710000000',
      'INVN-FDI.route': 'Private investment (PIA)', 'INVN-FDI.proposalRef': 'IN-PIP-2083-0142', 'INVN-FDI.debtNpr': '29400000000', 'INVN-FDI.workSchedule': '6',
      'OCR-REG.objectives': 'To develop, build, own and operate the 216 MW Lali Khola Hydroelectric Project in Sankhuwasabha, sell its electricity to the Nepal Electricity Authority, and transfer the plant at the end of the generation licence.',
      'OCR-REG.authCap': '15000000000', 'OCR-REG.issuedCap': '12600000000', 'OCR-REG.paidCap': '3780000000',
      'IRD-PAN.vatNeeded': 'No', 'IRD-PAN.vatStart': function (s) { return shift(s, 14); },
      'DOI-IND.machineryValue': '24700000000', 'DOI-IND.powerKw': '850',
      'NRB-FDI.swiftRef': 'MT103 DBS-SG 26M0417-882', 'NRB-FDI.inflowDate': function (s) { return shift(s, -3); }, 'NRB-FDI.bankName': 'Koshi Commercial Bank Ltd. (A-class), Kathmandu',
      'DOED-SURVEY.river': 'Lali Khola (a tributary of the Arun River)', 'DOED-SURVEY.capacityMw': '216',
      'WARD-REC.ward': 'Ward 4, Makalu Rural Municipality', 'WARD-REC.purpose': 'Recommendation for the 216 MW Lali Khola Hydroelectric Project: headworks at Num and powerhouse at ward 4; survey, access road and camp sites inside the ward.',
      'MOFE-EIA.consultant': 'Himal Environment and Engineering Consult Pvt. Ltd.', 'MOFE-EIA.hearingDate': function (s) { return shift(s, -18); },
      'MOFE-FOREST.forestArea': '38.4', 'MOFE-FOREST.trees': '6850',
      'DFO-FELL.trees': '6850', 'DFO-FELL.plantRatio': '25',
      'DNPWC-BZ.area': 'Makalu Barun National Park buffer zone', 'DNPWC-BZ.bzHa': '4.2',
      'LAND-ACQ.households': '164', 'LAND-ACQ.landHa': '48.6',
      'LOCAL-CONSENT.cfugs': '3', 'LOCAL-CONSENT.quarry': 'Yes',
      'DOED-CUSREC.licenceNo': function (s, b) { return certNo(s, b, 'cert-DOED-SURVEY', 'DoED survey licence 2083/84-057'); }, 'DOED-CUSREC.equipValueUsd': '186000000',
      'DOC-EXEMPT.machineryList': '3 × 72 MW Pelton turbine-generator units with governors and excitation; 400 kV gas-insulated switchgear; 6,200 t penstock steel; intake and spillway gates; tunnel boring spares',
      'DOC-EXEMPT.valueUsd': '186000000', 'DOC-EXEMPT.port': 'Biratnagar',
      'DOED-GEN.capacityMw': '216', 'DOED-GEN.codDate': function (s) { return shift(s, 1460); },
      'NEA-GRID.capacityMw': '216', 'NEA-GRID.substation': 'Tumlingtar 220/400 kV substation (Koshi corridor)',
      'NEA-PPA.capacityMw': '216', 'NEA-PPA.tariff': '6.24',
      'DOED-FINCLOSE.lenders': 'Debt NPR 29.4 bn (70%): a consortium of nine Nepali A-class banks led by Koshi Commercial Bank Ltd. (NPR 17.6 bn) and two development finance institutions (USD 88 million). Equity NPR 12.6 bn (30%).',
      'DOED-FINCLOSE.closedOn': function (s) { return shift(s, -10); },
      'SEBON-IPO.ipoShares': '10', 'SEBON-IPO.issueManager': 'Sagarmatha Capital Ltd. (licensed merchant bank)',
      'NEA-COD.capacityMw': '216', 'NEA-COD.codTarget': function (s) { return shift(s, 30); },
      'DOED-ROYALTY.fiscalYear': lastFy, 'DOED-ROYALTY.energyGwh': '1236', 'DOED-ROYALTY.royaltyNpr': '293000000',
      'DOLOS-AUDIT.fiscalYear': lastFy, 'DOLOS-AUDIT.workers': '162',
      'MOFE-MONREP.fiscalYear': lastFy,
      'DOI-REPAT.repatType': 'Dividend', 'DOI-REPAT.repatAmount': '1250000000', 'DOI-REPAT.fiscalYear': lastFy,
      'NRB-REPAT.repatType': 'Dividend', 'NRB-REPAT.repatAmount': '1250000000',
      'DOED-TRANSFER.licenceEnd': function (s, b) { var d = (s.documents || []).find(function (x) { return x.businessId === b.id && x.type === 'cert-DOED-GEN'; }); return d && d.expiry ? d.expiry : shift(s, 60); },
      'DOI-SHARESALE.buyer': HP.partnerNp, 'DOI-SHARESALE.salePct': '60',
      'OCR-SHARE.transferor': HP.partnerName, 'OCR-SHARE.transferee': HP.partnerNp, 'OCR-SHARE.sharesQty': '75600000'
    },
    /* the documents the investor uploads: title and who issued or prepared them */
    docs: {
      'project-profile': ['Lali Khola HEP — Project profile (216 MW)', 'Lali Khola Hydropower Ltd.'],
      'project-report': ['Lali Khola HEP — Detailed Project Report, Rev. 2', 'Lali Khola Hydropower Ltd.', { capital: 12600000000, capitalPage: 14 }],
      'concept-note': ['Lali Khola HEP — Concept note and layout', 'Lali Khola Hydropower Ltd.'],
      'financing-plan': ['Financing plan: NPR 12.6 bn equity, NPR 29.4 bn debt', 'Lali Khola Hydropower Ltd.', { capital: 12600000000 }],
      'business-plan': ['Business plan and 6-year work schedule to COD', 'Lali Khola Hydropower Ltd.'],
      'bank-reference': ['Bank reference letter for Meridian Hydro Holdings', 'DBS Bank Ltd., Singapore'],
      'fcc': ['Financial credibility certificate of Meridian Hydro Holdings Pte. Ltd.', 'DBS Bank Ltd., Singapore'],
      'id-docs': ['Identity documents of the promoters and authorised signatory', 'Lali Khola Hydropower Ltd.'],
      'moa': ['Memorandum of Association of Lali Khola Hydropower Ltd.', 'Lali Khola Hydropower Ltd.', { capital: 12600000000 }], 'aoa': ['Articles of Association of Lali Khola Hydropower Ltd.', 'Lali Khola Hydropower Ltd.'],
      'site-map': ['Site map: headworks at Num, powerhouse at ward 4 (1:25,000)', 'Lali Khola Hydropower Ltd.'],
      'desk-study': ['Desk study of the Lali Khola reach', 'Lali Khola Hydropower Ltd.'], 'topo-maps': ['Topographic maps of the Lali Khola catchment', 'Survey Department sheets'],
      'hydrology': ['Initial hydrology data, Lali Khola (2011–2025 flows)', 'Lali Khola Hydropower Ltd.'],
      'scoping-tor': ['Scoping document and ToR for the EIA', 'Himal Environment and Engineering Consult Pvt. Ltd.'],
      'eia-report': ['EIA report, Lali Khola HEP (216 MW)', 'Himal Environment and Engineering Consult Pvt. Ltd.'],
      'public-hearing': ['Public hearing minutes, Makalu Rural Municipality-4', 'Makalu Rural Municipality'], 'emp': ['Environmental management plan', 'Himal Environment and Engineering Consult Pvt. Ltd.'],
      'forest-inventory': ['Forest inventory: 38.4 ha, 6,850 trees', 'Himal Environment and Engineering Consult Pvt. Ltd.'],
      'felling-list': ['Tree felling list by species (6,850 trees)', 'Himal Environment and Engineering Consult Pvt. Ltd.'], 'planting-plan': ['Compensatory planting plan (1:25)', 'Lali Khola Hydropower Ltd.'],
      'plantation-commitment': ['Compensatory plantation commitment', 'Lali Khola Hydropower Ltd.'],
      'park-consent': ['Buffer-zone management committee consent', 'Makalu Barun Buffer Zone Management Committee'],
      'cadastral-maps': ['Cadastral maps of the 48.6 ha to acquire', 'Survey Office, Sankhuwasabha'], 'owner-list': ['List of 164 landowner households', 'Lali Khola Hydropower Ltd.'],
      'local-recommendation': ['Recommendation of Makalu Rural Municipality', 'Makalu Rural Municipality'], 'local-mou': ['Local benefit-sharing MoU', 'Makalu Rural Municipality'],
      'cfug-consent': ['General assembly consent of the 3 community forest user groups', 'CFUGs of the project area'],
      'equipment-list': ['Equipment list: turbines, generators, GIS switchgear, penstock steel', 'Lali Khola Hydropower Ltd.'], 'invoice': ['Pro Forma Invoice for the electro-mechanical package (USD 186 m)', 'Supplier'],
      'packing-list': ['Packing list, first consignment (turbine runners)', 'Supplier'],
      'grid-impact': ['Grid impact study: connection at Tumlingtar 400 kV', 'Lali Khola Hydropower Ltd.'], 'sld': ['Single-line diagram, 400 kV switchyard', 'Lali Khola Hydropower Ltd.'],
      'evacuation-study': ['Power evacuation study (18 km, 400 kV)', 'Lali Khola Hydropower Ltd.'], 'financial-model': ['Financial model (tariff NPR 6.24/kWh blended)', 'Lali Khola Hydropower Ltd.'],
      'tariff-proposal': ['Tariff proposal: wet and dry season rates', 'Lali Khola Hydropower Ltd.'], 'draft-ppa': ['Draft power purchase agreement (216 MW)', 'Nepal Electricity Authority'],
      'land-docs': ['Land acquisition decision and name transfer', 'Land Revenue Office, Sankhuwasabha'],
      'loan-agreement': ['Syndicated loan agreement (NPR 29.4 bn)', 'Koshi Commercial Bank Ltd. (lead bank)'], 'equity-agreement': ['Shareholders\' agreement: Meridian 60%, Koshi Urja 40%', 'Lali Khola Hydropower Ltd.'],
      'prospectus': ['IPO prospectus: 10% shares for project-affected people', 'Sagarmatha Capital Ltd.'], 'affected-list': ['List of project-affected wards and households', 'Makalu Rural Municipality'],
      'test-certificates': ['Unit 1–3 commissioning test certificates', 'Owner\'s engineer'], 'meter-data': ['Revenue meter data at Tumlingtar substation', 'Nepal Electricity Authority'],
      'royalty-statement': ['Royalty statement FY {fy}', 'Lali Khola Hydropower Ltd.'], 'progress-report': ['Yearly progress report FY {fy}', 'Lali Khola Hydropower Ltd.'],
      'monitoring-report': ['Environmental monitoring report FY {fy}', 'Himal Environment and Engineering Consult Pvt. Ltd.'], 'labour-audit': ['Labour audit report FY {fy}', 'Registered labour auditor'],
      'financials': ['Audited financial statements FY {fy}', 'Statutory auditor'], 'audited-accounts': ['Audited financial statements FY {fy}', 'Statutory auditor'],
      'board-resolution': ['Board resolution on the dividend', 'Lali Khola Hydropower Ltd.'], 'tax-clearance': ['Tax clearance certificate', 'Inland Revenue Department'], 'tax-paid': ['Proof of tax paid FY {fy}', 'Inland Revenue Department'],
      'valuation': ['Valuation report of the plant', 'Independent valuer'], 'sale-deed': ['Handover deed', 'Lali Khola Hydropower Ltd.'], 'share-agreement': function (s, b) { var op = (s.documents || []).some(function (d) { return d.businessId === b.id && d.type === 'cert-NEA-COD'; }); return op ? ['Share sale agreement: Meridian to Koshi Urja', 'Lali Khola Hydropower Ltd.'] : ['Share subscription agreement: Meridian 60%, Koshi Urja 40%', 'Lali Khola Hydropower Ltd.']; },
      'share-transfer-deed': ['Share transfer deed (75.6 million shares)', 'Lali Khola Hydropower Ltd.'],
      'ibn-approval': ['Private investment proposal acknowledgement IN-PIP-2083-0142', 'Invest Nepal'], 'incorporation': ['Company name approval and incorporation papers', 'Office of the Company Registrar'],
      'pan': ['PAN application acknowledgement', 'Inland Revenue Department'], 'swift': ['SWIFT MT103: first equity tranche, USD 38 million', 'DBS Bank Ltd., Singapore'],
      'fdi-approval': ['Investment approval letter (FDI), Lali Khola HEP', 'Invest Nepal'], 'fdi-record': ['FDI recording certificate', 'Nepal Rastra Bank'],
      'eia-approval': ['EIA approval letter, Lali Khola HEP', 'Ministry of Forests and Environment'], 'env-clearance': ['EIA approval letter, Lali Khola HEP', 'Ministry of Forests and Environment'],
      'gen-licence': ['Generation licence, Lali Khola HEP (216 MW)', 'Department of Electricity Development'], 'doi-recommendation': ['DoI recommendation letter', 'Department of Industry'],
      'lease-deed': ['Ownership documents of the acquired parcels (48.6 ha)', 'Land Revenue Office, Sankhuwasabha'], 'shareholder-agreement': ['Updated shareholders\' agreement', 'Lali Khola Hydropower Ltd.']
    }
  };
  var DOSSIERS = { lali: LALI };
  O.dossier = {
    of: function (b) { return b && b.dossier ? DOSSIERS[b.dossier] || null : null; },
    biz: function (s, bizId) { return (s.businesses || []).find(function (x) { return x.id === bizId; }) || null; },
    /* the project's value for a form field key (common "entity.pan" or service "DOED-GEN.capacityMw"), or null */
    value: function (s, bizId, key) {
      var b = O.dossier.biz(s, bizId), d = O.dossier.of(b); if (!d) return null;
      var v = d.form[key]; return v == null ? null : String(typeof v === 'function' ? v(s, b) : v);
    },
    doc: function (s, bizId, type) { var bb = O.dossier.biz(s, bizId), d = O.dossier.of(bb); var x = d && d.docs[type]; if (typeof x === 'function') x = x(s, bb); return x ? { title: x[0].replace('{fy}', fy(s, -1)), issuer: x[1], fields: x[2] || null } : null; },
    facts: function (b) { var d = O.dossier.of(b); return d ? d.facts : null; }
  };
})(window.OSSC);
