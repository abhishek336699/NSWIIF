/* =====================================================================
   Hydropower project journey (Dec 2026): the 19 approvals, NOCs and
   compliances of the "Energy · as-is clearances register" (user's study,
   p. 21), the offline offices the Case Manager coordinates with, and the
   services and form definitions they need.
   Channel rule (user, 1 Dec 2026): an online channel is processed in the
   authority's own profile; a paper or in-person channel is applied for
   online at the NSWIIF and the Case Manager carries the paper file to the
   office and brings the decision back (js/core/offline.js).
   Sources: the slide first; then the SoP (PDF p.66–69), the Annexes (p.20–26,
   p.40–46), the Master Manual (p.48, 62); then public sources. Values not
   in any project document are listed at #/disclaimer.
   ===================================================================== */
(function (O) {
  'use strict';
  O.data = O.data || {};

  /* ---------- Tier legend (slide) ---------- */
  O.data.HYDRO_TIERS = {
    N: { label: 'National', text: 'Federal ministry, department, regulator or its district office' },
    P: { label: 'Provincial', text: 'Provincial government office' },
    L: { label: 'Local', text: 'Municipality, rural municipality or community body' }
  };
  O.tierTag = function (t) {
    return String(t || '').split('/').map(function (x) { var d = O.data.HYDRO_TIERS[x]; return d ? '<span class="tier-tag tier-' + x + '" title="' + d.label + ' — ' + d.text + '">' + x + '</span>' : ''; }).join('');
  };

  /* ---------- Offline offices (decision 1 Dec 2026: a register the Case Manager works with, not log-in profiles).
     No personal contacts — only the office desk. Editable in Administrator → Master data → Offline offices. ---------- */
  O.data.OFFLINE_OFFICES = [
    { id: 'MOEWRI', short: 'MoEWRI', name: 'Ministry of Energy, Water Resources and Irrigation', tier: 'N', submit: 'Paper file through DoED; ministerial decision', copies: 1, turnaround: 'Not published', desk: 'Electricity Development Section' },
    { id: 'OPMCM', short: 'Council of Ministers', name: 'Council of Ministers (Office of the Prime Minister and Council of Ministers)', tier: 'N', submit: 'Ministry proposal; Cabinet decision', copies: 1, turnaround: 'Not published', desk: 'Cabinet Secretariat' },
    { id: 'DFO', short: 'DFO', name: 'Division Forest Office, Sankhuwasabha', tier: 'P', submit: 'Paper application and joint site survey', copies: 2, turnaround: 'No time limit', desk: 'Forest management desk' },
    { id: 'DNPWC', short: 'DNPWC', name: 'Department of National Parks and Wildlife Conservation', tier: 'N', submit: 'Paper application with the EIA; Cabinet decision', copies: 2, turnaround: 'No time limit', desk: 'Buffer zone management section' },
    { id: 'CDO', short: 'CDO', name: 'District Administration Office (Chief District Officer), Sankhuwasabha', tier: 'N', submit: 'In person; notice and Compensation Determination Committee', copies: 2, turnaround: 'Not published', desk: 'Land acquisition desk' },
    { id: 'LRO', short: 'LRO', name: 'Land Revenue Office, Sankhuwasabha', tier: 'N', submit: 'In person; name transfer of acquired parcels', copies: 1, turnaround: 'Not published', desk: 'Registration section' },
    { id: 'MUNI', short: 'Rural municipality', name: 'Rural municipality of the project area', tier: 'L', submit: 'In person; recommendation letter and local agreement', copies: 1, turnaround: 'Not published', desk: 'Ward and planning section' },
    { id: 'CFUG', short: 'CFUGs', name: 'Community Forest User Groups of the project area', tier: 'L', submit: 'In person; general assembly consent and MoU', copies: 1, turnaround: 'Not published', desk: 'User group executive committees' },
    { id: 'ERC', short: 'ERC', name: 'Electricity Regulatory Commission', tier: 'N', submit: 'Paper file from NEA; status lookup on the ERC website', copies: 1, turnaround: '5–7 days for concurrence (Annex p.46)', desk: 'Tariff and PPA concurrence section', lookup: true },
    { id: 'SEBON', short: 'SEBON', name: 'Securities Board of Nepal', tier: 'N', submit: 'Through a licensed issue manager', copies: 1, turnaround: 'Not published', desk: 'Primary issue department' },
    { id: 'ISSUEMGR', short: 'Issue manager', name: 'Issue manager (licensed merchant bank)', tier: 'N', submit: 'Engaged by the company; prospectus and allotment', copies: 1, turnaround: 'By agreement', desk: 'Issue management desk' },
    { id: 'SSF', short: 'SSF', name: 'Social Security Fund', tier: 'N', submit: 'Contribution records', copies: 1, turnaround: 'Yearly', desk: 'Employer services' },
    { id: 'MOFE-PAPER', short: 'MoFE', name: 'Ministry of Forests and Environment (paper desk)', tier: 'N', submit: 'Paper file and public hearing record', copies: 3, turnaround: '180 working days for EIA review (Annex p.20)', desk: 'Environment Assessment Section', agency: 'MOFE' },
    { id: 'NEA-PAPER', short: 'NEA', name: 'Nepal Electricity Authority (paper desk)', tier: 'N', submit: 'Paper file; studies and agreements signed in person', copies: 2, turnaround: 'No final time', desk: 'Power Trade Department', agency: 'NEA' },
    { id: 'DOED-PAPER', short: 'DoED', name: 'Department of Electricity Development (hard-copy registry)', tier: 'N', submit: '3 hard copies of portal applications', copies: 3, turnaround: 'On receipt', desk: 'Registry', agency: 'DOED' }
  ];
  /* Administrator edits (Master data → Offline offices) are kept in the shared data: s.meta.master.offices */
  function officeEdits() { var st = O.store && O.store.peek && O.store.peek(); return (st && st.meta && st.meta.master && st.meta.master.offices) || {}; }
  O.offices = function () { var ed = officeEdits(); return O.data.OFFLINE_OFFICES.map(function (o) { return ed[o.id] ? Object.assign({}, o, ed[o.id]) : o; }).concat(Object.keys(ed).filter(function (k) { return !O.data.OFFLINE_OFFICES.some(function (o) { return o.id === k; }); }).map(function (k) { return ed[k]; })); };
  O.office = function (id) { return O.offices().find(function (o) { return o.id === id; }) || null; };

  /* ---------- Services the register needs that the catalogue did not have ---------- */
  function S(id, agency, name, days, output, stage, extra) {
    var d = String(days).split('-'), none = days === null;
    return Object.assign({
      id: id, agency: agency, name: name,
      slaText: none ? 'No published time standard' : d.length > 1 ? d[0] + '–' + d[1] + ' working days' : days + ' working days',
      standard: none ? 0 : +d[d.length - 1], noStd: none,
      output: output, stage: stage, mode: 'online', channel: 'online',
      fee: 0, feeTodo: false, docs: [], steps: ['NSWIIF intake and completeness check', 'Agency desk review', 'Decision and issuance'],
      sectors: ['energy'], investor: ['foreign', 'domestic', 'jv'], legal: '', hydro: true
    }, extra || {});
  }
  var OFF = function (legs, extra) { return Object.assign({ channel: 'offline', mode: 'offline', legs: legs, steps: ['Applied online at the NSWIIF', 'Case Manager delivers the paper file', 'Office decision brought back and uploaded'] }, extra || {}); };
  var NEW = [
    S('INVN-FDI', 'INVN', 'Investment approval and FDI approval (Invest Nepal)', '7', 'Investment approval letter (FDI)', 'setup', { tier: 'N', sectors: ['all'], legal: 'FITTA 2075; Public-Private Partnership and Investment Act 2075; PPPIR Schedule 7',
      docs: ['KYC of promoters', 'Project profile', 'Bank reference', 'Financing sources (equity and debt)', 'Business plan and work schedule'], validity: 'One-time', feeText: '—' }),
    S('DOED-CUSREC', 'DOED', 'DoED recommendation for customs duty concession', '7', 'DoED recommendation letter (customs)', 'construction', { tier: 'N', legal: 'Customs Act 2064; Finance Act',
      docs: ['Equipment list', 'Generation or survey licence'], validity: 'Per consignment', feeText: 'Concessional duty' }),
    S('DFO-FELL', 'DFO', 'Tree felling and compensatory planting', null, 'Tree felling permit', 'preconstruction', OFF([{ office: 'DFO', act: 'Felling list and joint site survey', kind: 'visit' }, { office: 'DFO', act: 'Felling permit and planting plan', kind: 'decision' }],
      { tier: 'P', legal: 'Forests Act 2076', docs: ['Felling list', 'Planting plan'], validity: '—', feeText: 'Planting cost' })),
    S('DNPWC-BZ', 'DNPWC', 'Protected-area or buffer-zone use consent', null, 'Buffer-zone use consent', 'preconstruction', OFF([{ office: 'DNPWC', act: 'Review with the EIA and park consent', kind: 'submit' }, { office: 'OPMCM', act: 'Cabinet decision', kind: 'decision' }],
      { tier: 'N', legal: 'National Parks and Wildlife Conservation Act 2029', docs: ['EIA approval', 'Park / buffer-zone consent'], validity: 'Contested in court', feeText: '—' })),
    S('LAND-ACQ', 'CDO', 'Land acquisition and compensation', null, 'Land acquisition decision and name transfer', 'preconstruction', OFF([{ office: 'CDO', act: 'Public notice (7 days for objections)', kind: 'submit' }, { office: 'CDO', act: 'Compensation Determination Committee', kind: 'committee' }, { office: 'LRO', act: 'Name transfer of the acquired parcels', kind: 'decision' }],
      { tier: 'N', legal: 'Land Acquisition Act 2034', docs: ['Cadastral maps', 'Owner lists'], validity: '—', feeText: 'Compensation' })),
    S('LOCAL-CONSENT', 'MUNI', 'Local, CFUG and quarry consents', null, 'Local recommendation, CFUG consent and quarry permit', 'preconstruction', OFF([{ office: 'MUNI', act: 'Recommendation letter and local agreement', kind: 'consent' }, { office: 'CFUG', act: 'General assembly consent and MoU', kind: 'consent' }, { office: 'CDO', act: 'Quarry and explosives permit', kind: 'decision' }],
      { tier: 'L/N', legal: 'Local Government Operation Act 2074; Forests Act 2076', docs: ['Recommendation letters', 'MoUs'], validity: 'Per permit', feeText: 'Local taxes, benefits' })),
    S('NEA-GRID', 'NEA', 'Grid connection agreement', null, 'Connection agreement', 'construction', OFF([{ office: 'NEA-PAPER', act: 'Grid impact study review (30–45 days, Annex p.45)', kind: 'submit' }, { office: 'NEA-PAPER', act: 'Connection agreement signed', kind: 'decision' }],
      { tier: 'N', legal: 'Grid Code; Electricity Rules', docs: ['Grid impact study', 'Single-line diagram'], validity: 'Life of the PPA', feeText: 'Connection cost' })),
    S('DOED-FINCLOSE', 'DOED', 'Financial closure report (licence condition)', '15', 'Financial closure acknowledgement', 'construction', { tier: 'N', legal: 'Licensing Directives 2018, s.14',
      docs: ['Loan agreements', 'Equity agreements'], validity: '+2 years if above 100 MW', feeText: '—', channelText: 'Report to DoED' }),
    S('SEBON-IPO', 'SEBON', 'Local-share IPO (10%) for project-affected people', null, 'IPO approval and allotment', 'operation', OFF([{ office: 'ISSUEMGR', act: 'Prospectus and affected-area list', kind: 'submit' }, { office: 'SEBON', act: 'Prospectus approval', kind: 'decision' }],
      { tier: 'N', legal: 'Securities Issue and Allotment Directives / Regulations 2073', docs: ['Prospectus', 'Affected-area list'], validity: 'Draft rule: 50% built first', feeText: 'Face value NPR 100' })),
    S('NEA-COD', 'NEA', 'Commercial operation and royalty registration', null, 'Commercial operation date (COD) certificate', 'operation', OFF([{ office: 'NEA-PAPER', act: 'Test certificates and joint COD inspection', kind: 'visit' }, { office: 'NEA-PAPER', act: 'COD declared', kind: 'decision' }, { office: 'DOED-PAPER', act: 'Royalty registration (shared with province and local level)', kind: 'consent' }],
      { tier: 'N', legal: 'Electricity Act 2049; Intergovernmental Fiscal Arrangement Act 2074', docs: ['Test certificates', 'Meter data'], validity: 'Royalty yearly', feeText: 'Capacity + energy royalty' })),
    S('MOFE-MONREP', 'MOFE', 'Annual environmental monitoring report', null, 'Monitoring report acknowledgement', 'aftercare', OFF([{ office: 'MOFE-PAPER', act: 'Environmental monitoring report', kind: 'submit' }, { office: 'ERC', act: 'Annual regulatory report', kind: 'submit' }, { office: 'SSF', act: 'Social security contribution statement', kind: 'decision' }],
      { tier: 'N', legal: 'Environment Protection Rules 2077; ERC Act; Labour Act', docs: ['Monitoring reports'], validity: 'Yearly', feeText: 'Late audit: NPR 20,000' })),
    S('DOLOS-AUDIT', 'DOLOS', 'Annual labour audit report', '15', 'Labour audit acknowledgement', 'aftercare', { tier: 'N', sectors: ['all'], legal: 'Labour Act 2074',
      docs: ['Labour audit report'], validity: 'Yearly', feeText: '—' }),
    S('DOED-TRANSFER', 'DOED', 'Transfer, handover or closure at licence end', null, 'Handover certificate', 'aftercare', OFF([{ office: 'DOED-PAPER', act: 'Valuation and handover inspection', kind: 'visit' }, { office: 'ERC', act: 'Tariff and PPA close-out', kind: 'submit' }, { office: 'DOED-PAPER', act: 'Handover deed signed', kind: 'decision' }],
      { tier: 'N', legal: 'Electricity Act 2049; Companies Act 2063', docs: ['Sale deed', 'Valuation', 'Tax clearance'], validity: 'Handover at licence end', feeText: '—' }))
  ];
  NEW.forEach(function (s) { if (!O.service(s.id)) O.data.services.push(s); });

  /* Existing services as the register describes them (slide channel, tier, validity) */
  var PATCH = {
    'OCR-REG': { tier: 'N', validity: 'Register within 35 days', feeText: 'By capital' },
    'IRD-PAN': { tier: 'N' }, 'DOI-IND': { tier: 'N' }, 'DOI-FDI': { tier: 'N' },
    'NRB-FDI': { tier: 'N', channelText: 'Through the bank', validity: 'Each tranche' },
    'DOED-SURVEY': { tier: 'N', copies: 3, channelText: 'Portal + 3 copies', validity: 'Up to 5 years', feeText: 'Tiered by MW', validityYears: 5 },
    'DOED-GEN': { tier: 'N', copies: 3, channelText: 'Portal + 3 copies', ministryAbove: 100, validity: 'Up to 50 years', validityYears: 35 },
    'MOFE-EIA': OFF([{ office: 'DOED', act: 'DoED recommends the scoping document and ToR (15 days)', kind: 'submit' }, { office: 'MUNI', act: 'Public hearing in the project area', kind: 'hearing' }, { office: 'MOFE-PAPER', act: 'EIA review and approval', kind: 'decision' }],
      { tier: 'N/L', validity: 'Query restarts the clock', channelText: 'Paper + hearing' }),
    'MOFE-FOREST': OFF([{ office: 'MOFE-PAPER', act: 'Application through Invest Nepal (Forest Rules 88)', kind: 'submit' }, { office: 'DFO', act: 'Field visit and forest inventory', kind: 'visit' }, { office: 'OPMCM', act: 'Council of Ministers decision', kind: 'decision' }],
      { tier: 'N', validity: 'Term, e.g. 25 years', feeText: 'Land or planting cost' }),
    'NEA-PPA': OFF([{ office: 'NEA-PAPER', act: 'Technical review and draft PPA', kind: 'submit' }, { office: 'ERC', act: 'ERC concurrence (5–7 days)', kind: 'lookup' }, { office: 'NEA-PAPER', act: 'PPA signed', kind: 'decision' }],
      { tier: 'N', validity: 'PPA term', channelText: 'Paper; ERC lookup', name: 'Power purchase agreement and ERC consent' }),
    'DOC-EXEMPT': { tier: 'N', channelText: 'NNSW + DoED letter' }
  };
  Object.keys(PATCH).forEach(function (id) { var s = O.service(id); if (s) Object.assign(s, PATCH[id], { noStd: s.noStd || false }); });
  ['MOFE-FOREST', 'NEA-PPA'].forEach(function (id) { var s = O.service(id); if (s) { s.standard = 0; s.noStd = true; s.slaText = 'No published time standard'; } });

  /* ---------- The register: 19 rows in journey order (slide) ---------- */
  var STAGES = [
    { n: 1, key: 'explore', label: 'Explore', sub: 'Know Your Approvals and proposal registration at Invest Nepal' },
    { n: 2, key: 'establish', label: 'Establish', sub: 'Investment approval, company, inflow and survey licence' },
    { n: 3, key: 'ground', label: 'Ground', sub: 'Environment, forest, land and local consents; customs' },
    { n: 4, key: 'commission', label: 'Commission', sub: 'Generation licence, grid, PPA, financial closure and IPO' },
    { n: 5, key: 'operate', label: 'Operate', sub: 'Commercial operation, royalty and yearly compliance' },
    { n: 6, key: 'exit', label: 'Exit', sub: 'Transfer or handover at licence end' }
  ];
  O.data.HYDRO_STAGES = STAGES;
  function R(n, stage, name, tier, authority, law, channel, time, fee, docs, validity, svcs, mode, red) { return { n: n, stage: stage, name: name, tier: tier, authority: authority, law: law, channel: channel, time: time, fee: fee, docs: docs, validity: validity, services: svcs, mode: mode, red: red || {} }; }
  O.data.HYDRO_CLEARANCES = [
    R(1, 'establish', 'FDI approval (or Invest Nepal)', 'N', 'DoI; Invest Nepal above 200 MW or NPR 6 bn', 'FITTA 2075; PPP & Investment Act 2075', 'IMIS online', '7 days', '—', 'KYC, project profile, bank reference', 'One-time', ['INVN-FDI'], 'online'),
    R(2, 'establish', 'Company, PAN/VAT, industry registration', 'N', 'OCR; IRD; DoI', 'Companies Act; IEA 2076', 'CAMIS; IRD; IMIS', '7 + 3 days', 'By capital', 'MoA, AoA, KYC, project report', 'Register within 35 days', ['OCR-REG', 'IRD-PAN', 'DOI-IND'], 'online'),
    R(3, 'establish', 'Equity inflow recording', 'N', 'Nepal Rastra Bank, via the bank', 'FERA 2019', 'Through the bank', 'Not stated', '—', 'FDI approval, remittance advice', 'Each tranche', ['NRB-FDI'], 'online', { time: 1 }),
    R(4, 'establish', 'Survey licence', 'N', 'DoED', 'Electricity Act; Rules 2050', 'Portal + 3 copies', '30 days (paused)', 'Tiered by MW', 'Desk study, capacity, site map', 'Up to 5 years', ['DOED-SURVEY'], 'online'),
    R(5, 'ground', 'IEE / EIA approval', 'N/L', 'MoEWRI (IEE); MoFE (EIA)', 'EPA 2076; EPR 2077', 'Paper + hearing', '15 / 35 days', '—', 'Scoping, ToR, report, hearing minutes', 'Query restarts clock', ['MOFE-EIA'], 'offline', { channel: 1 }),
    R(6, 'ground', 'Forest land use', 'N', 'MoFE; Council of Ministers', 'Forests Act 2076 s42', 'Paper', 'No time limit', 'Land or planting cost', 'Forest inventory, EIA, maps', 'Term, e.g. 25 years', ['MOFE-FOREST'], 'offline', { channel: 1, time: 1 }),
    R(7, 'ground', 'Tree felling and planting', 'P', 'Division Forest Office', 'Forests Act 2076', 'Paper, site survey', 'No time limit', 'Planting cost', 'Felling list, planting plan', '—', ['DFO-FELL'], 'offline', { channel: 1, time: 1 }),
    R(8, 'ground', 'Protected-area or buffer-zone use', 'N', 'DNPWC; Cabinet', 'NPWC Act 2029', 'Paper', 'No time limit', '—', 'EIA, park consent', 'Contested in court', ['DNPWC-BZ'], 'offline', { channel: 1, time: 1 }),
    R(9, 'ground', 'Land acquisition, compensation', 'N', 'CDO-led committee; LRO', 'Land Acquisition Act 2034', 'In person', 'Not stated', 'Compensation', 'Cadastral maps, owner lists', '—', ['LAND-ACQ'], 'offline', { channel: 1, time: 1 }),
    R(10, 'ground', 'Local, CFUG and quarry consents', 'L/N', 'Municipality; CFUGs; CDO', 'LGOA 2074; Forests Act 2076', 'In person', 'Not stated', 'Local taxes, benefits', 'Recommendation letters, MoUs', 'Per permit', ['LOCAL-CONSENT'], 'offline', { channel: 1, time: 1 }),
    R(11, 'ground', 'Customs duty concession', 'N', 'DoED letter; Customs', 'Customs Act 2064; Finance Act', 'NNSW + DoED letter', 'Not stated', 'Concessional duty', 'Equipment list, DoED letter', 'Per consignment', ['DOED-CUSREC', 'DOC-EXEMPT'], 'online', { time: 1 }),
    R(12, 'commission', 'Generation licence', 'N', 'DoED; ministry above 100 MW', 'Electricity Act; Rules 2050', 'Portal + 3 copies', '120 days', '—', 'DPR, EIA approval, financing plan', 'Up to 50 years', ['DOED-GEN'], 'online'),
    R(13, 'commission', 'Grid connection agreement', 'N', 'Nepal Electricity Authority', 'Grid Code; Electricity Rules', 'Paper', 'No final time', 'Connection cost', 'Grid impact study, SLD', 'Life of PPA', ['NEA-GRID'], 'offline', { channel: 1, time: 1 }),
    R(14, 'commission', 'PPA and ERC consent', 'N', 'ERC; NEA', 'ERC Act 2074', 'Paper; ERC lookup', 'No time limit', '—', 'Draft PPA, tariff, licence', 'PPA term', ['NEA-PPA'], 'offline', { channel: 1, time: 1 }),
    R(15, 'commission', 'Financial closure', 'N', 'DoED (licence condition)', 'Licensing Directives 2018 s14', 'Report to DoED', '2 years', '—', 'Loan and equity agreements', '+2 years if >100 MW', ['DOED-FINCLOSE'], 'online'),
    R(16, 'commission', 'Local-share IPO (10%)', 'N', 'SEBON', 'Securities Issue Regs 2073', 'Via issue manager', 'Not stated', 'Face value NPR 100', 'Prospectus, affected-area list', 'Draft: 50% built first', ['SEBON-IPO'], 'offline', { time: 1 }),
    R(17, 'operate', 'Commercial operation; royalty', 'N', 'NEA; DoED (shared P, L)', 'Electricity Act; IGFA 2074', 'Paper', 'Not stated', 'Capacity + energy', 'Test certificates, meter data', 'Royalty yearly', ['NEA-COD'], 'offline', { channel: 1, time: 1 }),
    R(18, 'operate', 'Monitoring, consents, labour, tax', 'N', 'MoFE; ERC; DoLOS; SSF; IRD', 'EPR 2077; ERC Act; Labour Act', 'Mixed', 'Audit: Poush end', 'Late audit: NPR 20k', 'Monitoring reports, labour audit', 'Yearly', ['DOLOS-AUDIT', 'MOFE-MONREP'], 'mixed'),
    R(19, 'exit', 'Transfer, handover or closure', 'N', 'DoED; ERC; DoI; IRD; OCR', 'Electricity Act; Companies Act', 'Paper', 'Not stated', '—', 'Sale deed, valuation, tax clearance', 'Handover at licence end', ['DOED-TRANSFER'], 'offline', { channel: 1, time: 1 })
  ];
  O.data.HYDRO_SOURCE = 'Energy · as-is clearances register (Investor Services in Nepal: From Many Doors to One Front Door, p. 21). Sources on the slide: Electricity Act 2049; Rules 2050; Directives 2018 s14; EPR 2077; Forests Act 2076; NPWC Act 2029; Land Acquisition Act 2034; ERC Act 2074; SEBON regs 2073.';
  O.hydroRow = function (svcId) { return O.data.HYDRO_CLEARANCES.find(function (r) { return r.services.indexOf(svcId) > -1; }) || null; };

  /* ---------- Form definitions (service metadata) for the new services ---------- */
  if (O.data.SERVICE_META && O.data.CAF_DOCS) {
    Object.assign(O.data.CAF_DOCS, {
      'project-profile': 'Project profile', 'financing-plan': 'Financing plan (equity and debt sources)', 'business-plan': 'Business plan and work schedule', 'desk-study': 'Desk study',
      'equipment-list': 'Equipment list (for duty concession)', 'felling-list': 'Tree felling list', 'planting-plan': 'Compensatory planting plan', 'park-consent': 'Park / buffer-zone management consent',
      'cadastral-maps': 'Cadastral maps', 'owner-list': 'List of landowners and households', 'local-mou': 'Local agreement / MoU', 'cfug-consent': 'CFUG general assembly consent', 'forest-inventory': 'Forest inventory',
      'grid-impact': 'Grid impact study', 'draft-ppa': 'Draft power purchase agreement', 'gen-licence': 'Generation licence', 'equity-agreement': 'Equity / shareholders\' agreement', 'prospectus': 'Prospectus',
      'affected-list': 'Project-affected area list', 'test-certificates': 'Test certificates', 'meter-data': 'Meter data', 'monitoring-report': 'Environmental monitoring report', 'labour-audit': 'Labour audit report',
      'valuation': 'Valuation report', 'sale-deed': 'Sale / handover deed', 'eia-approval': 'EIA approval letter'
    });
    var INV = ['investor.name', 'investor.role', 'investor.idType', 'investor.idNumber', 'investor.email', 'investor.mobile'];
    var ENT = ['entity.nameEn', 'entity.legalForm', 'entity.companyNo', 'entity.pan', 'entity.address'];
    var PRJ = ['project.sector', 'project.activity', 'project.location'];
    var f = function (id, label, type, req, extra) { return Object.assign({ fieldId: id, label: label, type: type, required: !!req, section: 'service' }, extra || {}); };
    var M = function (id, common, fields, docs, checklist) { O.data.SERVICE_META[id] = { serviceId: id, common: common, fields: fields, docs: docs, checklist: checklist || [] }; };
    var MW = f('capacityMw', 'Installed capacity (MW)', 'number', 1, { validation: { min: 1 } });
    M('INVN-FDI', INV.concat(['investor.nationality'], ENT, PRJ, ['project.capacity', 'entity.shareholders', 'financial.investment', 'financial.foreignShare', 'financial.fdiUsd', 'financial.equityPct', 'financial.foreignLoan']),
      [f('route', 'Investment route', 'select', 1, { options: ['Private investment (PIA)', 'PPP — solicited', 'PPP — unsolicited (Swiss challenge)', 'Direct negotiation'] }), f('proposalRef', 'Private investment proposal reference', 'text', 0), f('debtNpr', 'Debt financing (NPR)', 'money', 1, { validation: { min: 0 } }), f('workSchedule', 'Work schedule (years to COD)', 'number', 1, { validation: { min: 1, max: 15 } })],
      ['project-profile', 'financing-plan', 'business-plan', 'id-docs', 'bank-reference', 'fcc'], ['Above NPR 6 bn or 200 MW: Invest Nepal route', 'Financing sources stated (PPPIR Schedule 7)', 'Foreign investment at least NPR 20 million']);
    M('DOED-CUSREC', INV.concat(ENT), [f('licenceNo', 'Survey or generation licence number', 'text', 1), f('equipValueUsd', 'Equipment value (USD)', 'number', 1, { validation: { min: 1 } })], ['equipment-list', 'gen-licence'], ['Equipment matches the licensed project']);
    M('DFO-FELL', INV.concat(ENT, ['project.location']), [f('trees', 'Trees to be felled', 'number', 1, { validation: { min: 1 } }), f('plantRatio', 'Planting ratio (trees planted per tree felled)', 'number', 1, { validation: { min: 1 } })], ['felling-list', 'planting-plan'], ['Joint site survey done', 'Planting plan meets the ratio']);
    M('DNPWC-BZ', INV.concat(ENT, PRJ), [f('area', 'Protected area or buffer zone', 'text', 1), f('bzHa', 'Area used inside the buffer zone (ha)', 'number', 1, { validation: { min: 0.01 } })], ['eia-approval', 'park-consent', 'site-map'], ['EIA approval attached']);
    M('LAND-ACQ', INV.concat(ENT, ['project.location']), [f('households', 'Households affected', 'number', 1, { validation: { min: 1 } }), f('landHa', 'Private land to acquire (ha)', 'number', 1, { validation: { min: 0.01 } })], ['cadastral-maps', 'owner-list'], ['Owner list matches the cadastral maps']);
    M('LOCAL-CONSENT', INV.concat(ENT, ['project.location']), [f('cfugs', 'Community forest user groups involved', 'number', 1, { validation: { min: 0 } }), f('quarry', 'Quarry or explosives needed', 'yesno', 1)], ['local-recommendation', 'local-mou', 'cfug-consent'], ['Recommendation of the rural municipality attached']);
    M('NEA-GRID', INV.concat(ENT), [MW, f('substation', 'Connection substation', 'text', 1)], ['grid-impact', 'sld'], ['Grid impact study attached']);
    M('DOED-FINCLOSE', INV.concat(ENT, ['financial.investment', 'financial.equityPct']), [f('lenders', 'Lenders', 'textarea', 1), f('closedOn', 'Financial closure reached on', 'date', 1)], ['loan-agreement', 'equity-agreement'], ['Within 2 years of the generation licence (+2 above 100 MW)']);
    M('SEBON-IPO', INV.concat(ENT), [f('ipoShares', 'Shares offered to affected people (%)', 'number', 1, { validation: { min: 1, max: 100 } }), f('issueManager', 'Issue manager', 'text', 1)], ['prospectus', 'affected-list'], ['Local share at least 10%']);
    M('NEA-COD', INV.concat(ENT), [MW, f('codTarget', 'Proposed commercial operation date', 'date', 1)], ['test-certificates', 'meter-data'], ['Joint COD inspection done']);
    M('MOFE-MONREP', INV.concat(ENT), [f('fiscalYear', 'Fiscal year', 'select', 1, { options: ['2082/83', '2083/84'] })], ['monitoring-report'], ['Report covers the EMP measures']);
    M('DOLOS-AUDIT', INV.concat(ENT), [f('fiscalYear', 'Fiscal year', 'select', 1, { options: ['2082/83', '2083/84'] }), f('workers', 'Workers employed', 'number', 1, { validation: { min: 1 } })], ['labour-audit'], ['Audit filed by Poush end']);
    M('DOED-TRANSFER', INV.concat(ENT), [f('licenceEnd', 'Licence end date', 'date', 1)], ['valuation', 'sale-deed', 'tax-clearance'], ['Valuation and tax clearance attached']);
    /* register-specific documents for existing services */
    if (O.data.SERVICE_META['DOED-SURVEY']) O.data.SERVICE_META['DOED-SURVEY'].docs = ['ibn-approval', 'incorporation', 'concept-note', 'desk-study', 'topo-maps', 'hydrology', 'site-map'];
    if (O.data.SERVICE_META['DOED-GEN']) O.data.SERVICE_META['DOED-GEN'].docs = ['project-report', 'eia-approval', 'evacuation-study', 'land-docs', 'financing-plan'];
    if (O.data.SERVICE_META['NEA-PPA']) O.data.SERVICE_META['NEA-PPA'].docs = ['project-report', 'grid-impact', 'financial-model', 'tariff-proposal', 'draft-ppa', 'gen-licence'];
    if (O.data.SERVICE_META['MOFE-FOREST']) O.data.SERVICE_META['MOFE-FOREST'].docs = ['forest-inventory', 'eia-approval', 'site-map', 'plantation-commitment'];
    Object.assign(O.data.CAF_DOC_LOCKER, { 'eia-approval': ['cert-MOFE-EIA', 'eia'], 'gen-licence': ['cert-DOED-GEN'], 'project-profile': ['project-report'] });
  }

  /* ---------- KYA: hydropower questions and sample answers (journey O) ---------- */
  if (O.data.PROVINCES && O.data.PROVINCES.Koshi.indexOf('Sankhuwasabha') === -1) O.data.PROVINCES.Koshi.push('Sankhuwasabha');
  O.data.KYA_SAMPLE_HYDRO = {
    investorType: 'jv', sector: 'energy', activity: 'Hydropower (run-of-river)', investment: 42000000000, capacity: 216, capacityUnit: 'MW',
    province: 'Koshi', district: 'Sankhuwasabha', land: 'acquire', env: ['forest', 'river', 'protected'], staff: 420, foreignStaff: 12,
    trade: ['import'], fx: ['loan', 'repat'], hydro: ['ppa', 'cfug', 'ipo', 'quarry']
  };
  /* Fictional project of the journey */
  O.data.HYDRO_PROJECT = { unit: 'Lali Khola Hydropower Ltd.', unitNe: 'लाली खोला हाइड्रोपावर लि.', name: 'Lali Khola Hydroelectric Project', mw: 216, investment: 42000000000, foreignShare: 60, partner: 'Meridian Hydro Holdings Pte. Ltd. (Singapore)', partnerNp: 'Koshi Urja Holdings Pvt. Ltd.' };

  /* ---------- KYA rules for hydropower (the approval list comes only from rules) ---------- */
  if (O.data.KYA_RULES && O.data.KYA_QUESTIONS) {
    var has = function (arr, v) { return (arr || []).indexOf(v) > -1; };
    var hydro = function (a) { return a.sector === 'energy' && /hydro/i.test(a.activity || ''); };
    var bigRoute = function (a) { return (a.investment || 0) > 6e9 || (a.sector === 'energy' && (a.capacityUnit || 'MW') === 'MW' && (a.capacity || 0) > 200); };
    var foreign = function (a) { return a.investorType === 'foreign' || a.investorType === 'jv'; };
    O.data.kyaHydro = hydro;
    O.data.KYA_QUESTIONS.push({ key: 'hydro', title: 'Which of these apply to the hydropower project?', type: 'multi',
      options: [
        { v: 'ppa', label: 'Sell the power to NEA', sub: 'Grid connection and power purchase agreement (PPA)', icon: 'plug-zap' },
        { v: 'cfug', label: 'Community forest in the project area', sub: 'CFUG consent', icon: 'trees' },
        { v: 'ipo', label: 'Public company: 10% local shares', sub: 'IPO for project-affected people', icon: 'chart-pie' },
        { v: 'quarry', label: 'Quarry or explosives', sub: 'Permit from the CDO', icon: 'mountain' },
        { v: 'none', label: 'None of these', sub: '', icon: 'circle-check' }],
      explain: 'These decide the commissioning clearances: a project selling to NEA needs a grid connection agreement and a PPA with ERC consent; a hydropower company going public offers at least 10% of its shares to people in the affected area; community forests and quarries need local consents.',
      faqs: [['Who signs the PPA?', 'The Nepal Electricity Authority, after the Electricity Regulatory Commission gives its concurrence (Annex, p.46).'], ['Why does the IPO matter?', 'SEBON rules reserve local shares for project-affected people; a draft rule asks for 50% of construction first.']] });
    var tweak = function (svc, fn) { var r = O.data.KYA_RULES.find(function (x) { return x.svc === svc; }); if (r) fn(r); };
    tweak('DOI-FDI', function (r) { var w = r.when; r.when = function (a) { return w(a) && !(hydro(a) && bigRoute(a)); }; });
    tweak('NEA-PERM', function (r) { var w = r.when; r.when = function (a) { return w(a) && !hydro(a); }; });
    tweak('MOFE-IEE', function (r) { var w = r.when; r.when = function (a) { return hydro(a) ? (a.capacity || 0) <= 50 : w(a); }; var y = r.why; r.why = function (a) { return hydro(a) ? 'A hydropower project of up to 50 MW needs an Initial Environmental Examination (Environment Protection Rules 2077).' : y(a); }; });
    tweak('MOFE-EIA', function (r) { var w = r.when; r.when = function (a) { return w(a) || (hydro(a) && (a.capacity || 0) > 50); }; var y = r.why; r.why = function (a) { return hydro(a) ? 'A hydropower project above 50 MW (' + a.capacity + ' MW) needs a full Environmental Impact Assessment with a public hearing; DoED recommends the scoping and ToR, MoFE approves (EPR 2077; Annex p.20, 41).' : y(a); }; });
    tweak('DOED-GEN', function (r) { var y = r.why; r.why = function (a) { return (a.capacity || 0) > 100 ? 'Power generation needs a generation licence. Above 100 MW DoED recommends and the Ministry of Energy, Water Resources and Irrigation decides (Annex 9, p.40).' : y(a); }; });
    var add = function (svc, mandatory, trigger, when, why) { O.data.KYA_RULES.push({ svc: svc, mandatory: mandatory, trigger: trigger, when: when, why: why }); };
    add('INVN-FDI', true, 'size', function (a) { return hydro(a) && foreign(a) && bigRoute(a); }, function (a) { return 'Your project is above ' + ((a.investment || 0) > 6e9 ? 'NPR 6 billion' : '200 MW') + ', so Invest Nepal gives the investment and FDI approval (FITTA 2075; PPP and Investment Act 2075).'; });
    add('LAND-ACQ', false, 'land', function (a) { return a.land === 'acquire'; }, function () { return 'You need private land acquired by the government: a CDO-led Compensation Determination Committee fixes compensation and the Land Revenue Office transfers the parcels (Land Acquisition Act 2034).'; });
    add('DFO-FELL', false, 'env', function (a) { return hydro(a) && has(a.env, 'forest'); }, function () { return 'Trees on the forest land must be counted, felled under permit and replanted — the Division Forest Office does a site survey (provincial).'; });
    add('DNPWC-BZ', false, 'env', function (a) { return hydro(a) && has(a.env, 'protected'); }, function () { return 'The site is in a protected area or buffer zone: DNPWC reviews with the EIA and the Cabinet decides.'; });
    add('LOCAL-CONSENT', true, 'location', function (a) { return hydro(a); }, function (a) { return 'The rural municipality recommends the project' + (has(a.hydro, 'cfug') ? ', community forest user groups give consent' : '') + (has(a.hydro, 'quarry') ? ' and the CDO permits the quarry and explosives' : '') + ' (Local Government Operation Act 2074).'; });
    add('DOED-CUSREC', false, 'trade', function (a) { return hydro(a) && has(a.trade, 'import'); }, function () { return 'DoED recommends the customs duty concession on project equipment (7 days, Annex p.41); the Department of Customs then applies it through NNSW.'; });
    add('NEA-GRID', false, 'hydro', function (a) { return hydro(a) && has(a.hydro, 'ppa'); }, function () { return 'Selling power to NEA needs a grid connection agreement with a grid impact study (Grid Code).'; });
    add('NEA-PPA', false, 'hydro', function (a) { return hydro(a) && has(a.hydro, 'ppa'); }, function () { return 'NEA signs the power purchase agreement after the Electricity Regulatory Commission concurs (ERC Act 2074).'; });
    add('DOED-FINCLOSE', true, 'size', function (a) { return hydro(a); }, function (a) { return 'Financial closure must be reported to DoED within 2 years of the generation licence' + ((a.capacity || 0) > 100 ? ' (2 more years above 100 MW)' : '') + ' (Licensing Directives 2018, s.14).'; });
    add('SEBON-IPO', false, 'hydro', function (a) { return hydro(a) && has(a.hydro, 'ipo'); }, function () { return 'A public hydropower company offers at least 10% of its shares to project-affected people through an issue manager; SEBON approves the prospectus.'; });
    add('NEA-COD', true, 'hydro', function (a) { return hydro(a); }, function () { return 'Commercial operation is declared after a joint test with NEA; royalty is then paid yearly and shared with the province and local level (IGFA 2074).'; });
    add('DOLOS-AUDIT', true, 'staff', function (a) { return hydro(a); }, function () { return 'A yearly labour audit is filed with the Department of Labour and Occupational Safety (Labour Act 2074).'; });
    add('MOFE-MONREP', true, 'env', function (a) { return hydro(a); }, function () { return 'Yearly environmental monitoring and regulatory reports go to MoFE, ERC and the Social Security Fund (EPR 2077).'; });
    add('DOED-TRANSFER', true, 'activity', function (a) { return hydro(a); }, function () { return 'At the end of the licence the plant is valued and handed over (Electricity Act 2049).'; });
    Object.assign(O.data.KYA_DEPENDS, {
      'INVN-FDI': ['OCR-REG'], 'NRB-FDI': ['DOI-FDI', 'INVN-FDI'], 'DOED-SURVEY': ['OCR-REG'], 'MOFE-EIA': ['LAND-LEASE', 'DOED-SURVEY'], 'MOFE-FOREST': ['MOFE-EIA'], 'DFO-FELL': ['MOFE-FOREST'], 'DNPWC-BZ': ['MOFE-EIA'],
      'LAND-ACQ': ['DOED-SURVEY'], 'LOCAL-CONSENT': ['DOED-SURVEY'], 'DOED-CUSREC': ['DOED-SURVEY'], 'DOC-EXEMPT': ['DOI-IND', 'DOED-CUSREC'], 'DOED-GEN': ['DOED-SURVEY', 'MOFE-EIA'], 'NEA-GRID': ['DOED-GEN'], 'NEA-PPA': ['NEA-GRID'],
      'DOED-FINCLOSE': ['DOED-GEN'], 'SEBON-IPO': ['DOED-FINCLOSE'], 'NEA-COD': ['NEA-PPA'], 'DOLOS-AUDIT': ['NEA-COD'], 'MOFE-MONREP': ['NEA-COD'], 'DOED-TRANSFER': ['NEA-COD']
    });
  }
})(window.OSSC);
