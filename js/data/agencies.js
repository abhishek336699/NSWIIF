/* =====================================================================
   Participating agencies (PPPIR 2020 Rule 46; study Table 3; findings deck S12/S15)
   tier: digital | semi | paper  → integration model shown in admin monitor
   ===================================================================== */
(function (O) {
  'use strict';
  O.data = O.data || {};

  O.data.TIERS = {
    digital: { label: 'Fully digital',   model: 'System-to-system integration (API)', chip: 'ok' },
    semi:    { label: 'Semi-digital',    model: 'Hybrid: data exchange + NSWIIF workflow', chip: 'warn' },
    paper:   { label: 'Paper-based',     model: 'NSWIIF agency workspace (document-based coordination)', chip: 'idle' }
  };

  O.data.agencies = [
    { id: 'OCR',     short: 'OCR',     name: 'Office of the Company Registrar',                                   ne: 'कम्पनी रजिष्ट्रारको कार्यालय', tier: 'digital', system: 'CAMIS' },
    { id: 'DOC',     short: 'DoC',     name: 'Department of Customs',                                             ne: 'भन्सार विभाग', tier: 'digital', system: 'NNSW / ASYCUDA' },
    { id: 'DOIMM',   short: 'DoImm',   name: 'Department of Immigration',                                         ne: 'अध्यागमन विभाग', tier: 'digital', system: 'Online visa system' },
    { id: 'NTA',     short: 'NTA',     name: 'Nepal Telecommunications Authority',                                ne: 'नेपाल दूरसञ्चार प्राधिकरण', tier: 'digital', system: 'NTA licensing system' },
    { id: 'DOI',     short: 'DoI',     name: 'Department of Industry',                                            ne: 'उद्योग विभाग', tier: 'semi', system: 'IMIS' },
    { id: 'DOLOS',   short: 'DoLOS',   name: 'Department of Labour and Occupational Safety',                     ne: 'श्रम तथा व्यवसायजन्य सुरक्षा विभाग', tier: 'semi', system: 'ILIMS' },
    { id: 'IRD',     short: 'IRD',     name: 'Inland Revenue Department',                                         ne: 'आन्तरिक राजस्व विभाग', tier: 'semi', system: 'Taxpayer Portal' },
    { id: 'MOFE',    short: 'MoFE',    name: 'Ministry of Forests and Environment',                               ne: 'वन तथा वातावरण मन्त्रालय', tier: 'paper', system: '—' },
    { id: 'MOLMCPA', short: 'MoLMCPA', name: 'Ministry of Land Management, Cooperatives and Poverty Alleviation', ne: 'भूमि व्यवस्था, सहकारी तथा गरिबी निवारण मन्त्रालय', tier: 'paper', system: 'LRIMS / NeLIS (not linked)' },
    { id: 'MOPIT',   short: 'MoPIT',   name: 'Ministry of Physical Infrastructure and Transport',                ne: 'भौतिक पूर्वाधार तथा यातायात मन्त्रालय', tier: 'paper', system: 'GIOMS (internal)' },
    { id: 'DOED',    short: 'DoED',    name: 'Department of Electricity Development',                            ne: 'विद्युत विकास विभाग', tier: 'paper', system: '—' },
    { id: 'NEA',     short: 'NEA',     name: 'Nepal Electricity Authority',                                       ne: 'नेपाल विद्युत प्राधिकरण', tier: 'paper', system: 'Internal DMS' },
    { id: 'DOMG',    short: 'DoMG',    name: 'Department of Mines and Geology',                                   ne: 'खानी तथा भूगर्भ विभाग', tier: 'paper', system: '—' },
    { id: 'NRB',     short: 'NRB',     name: 'Nepal Rastra Bank',                                                 ne: 'नेपाल राष्ट्र बैंक', tier: 'paper', system: '—' },
    /* Outside the 14 consulted agencies — used by the hotel journey; to be confirmed (content register) */
    { id: 'DOT',     short: 'DoT',     name: 'Department of Tourism',                                             ne: 'पर्यटन विभाग', tier: 'paper', system: '—', extra: true }
  ];

  /* §19.5 organisation master data — services, systems and coordination from the
     Key Findings deck (slides 12 and 16–19, Feb 2026). One place for every module. */
  var MASTER = {
    OCR:     { type: 'Government office', desc: 'Company name approval, registration, amendments, changes in administration, share transactions, certified copies, dissolution and restoration.', links: ['DOC', 'DOLOS', 'DOI', 'DOIMM'], concern: 'Document validation and authenticity; reliance on notarised documents.' },
    DOC:     { type: 'Department', desc: 'Customs approvals, duty concessions and approvals for import of machinery and equipment.', links: ['OCR', 'DOLOS'], concern: 'Registration, quota and EXIM code steps not synchronised with company and industry registration.' },
    DOIMM:   { type: 'Department', desc: 'Visa issuance and extensions, including business and residential visas.', links: ['DOI', 'DOLOS'], concern: 'Integrating with external systems that do not meet equivalent security standards.' },
    NTA:     { type: 'Regulatory authority', desc: 'Telecom service licences, spectrum and frequency allocation, equipment import permissions, compliance certification, interconnection approvals and network clearances.', links: ['OCR', 'DOC'], concern: 'No robust e-KYC at company registration; cloud infrastructure coordination.' },
    DOI:     { type: 'Department', desc: 'Industry registration and amendments, renewals, incentives and concessions, foreign investment approvals, technology transfer approvals.', links: ['OCR', 'DOC', 'DOLOS', 'DOIMM', 'NRB'], concern: 'Runs its own NSWIIF (below NPR 6 bn) in hybrid mode; manual steps to digitise.' },
    DOLOS:   { type: 'Department', desc: 'Work permit issuance, renewal and extension for foreign nationals (target 7–10 working days).', links: ['DOC', 'OCR', 'DOIMM'], concern: 'Physical interviews and physically signed work permits.' },
    IRD:     { type: 'Department', desc: 'PAN and VAT registration and amendments; tax clearance certificates.', links: ['OCR', 'DOC'], concern: 'Physical biometric verification for business PAN; certificates issued at local offices.' },
    MOFE:    { type: 'Ministry', desc: 'Approval of scoping documents, terms of reference and EIA reports; forest land for national priority projects.', links: ['DOED', 'DOMG', 'MOLMCPA'], concern: 'Multi-level review hierarchy; needs document management and structured review workflows.' },
    MOLMCPA: { type: 'Ministry', desc: 'Land registration, acquisition and lease processing through departments and district offices; the ministry mainly facilitates.', links: ['MOFE'], concern: 'Coordination with MoFE, local bodies, land revenue and survey offices and the Council of Ministers.' },
    MOPIT:   { type: 'Ministry', desc: 'Reviews technical standards and value-for-money of PPP-related projects; provides recommendations as required.', links: ['MOFE'], concern: 'Service scope still to be finalised with Invest Nepal.' },
    DOED:    { type: 'Department', desc: 'Technical clearances, licences (issue, extension, revocation), capacity revisions, area amendments, facilitation during construction and operation.', links: ['MOFE', 'NEA'], concern: 'Overlapping jurisdiction between the Electricity Act and the PPP Act.' },
    NEA:     { type: 'Public utility (authority)', desc: 'Power purchase agreements and power connection facilitation for large projects.', links: ['DOED'], concern: 'Many internal departments; existing DMS supports future integration.' },
    DOMG:    { type: 'Department', desc: 'Mineral extraction permits, mining permit grant and renewal, mineral export recommendations, processing consent, royalty, monitoring.', links: ['MOFE', 'OCR', 'DOC'], concern: 'Large legacy records to digitise; GIOMS not implemented.' },
    NRB:     { type: 'Central bank', desc: 'Foreign investment and loan recording, repatriation, payment schedules and related approvals.', links: ['OCR', 'DOI'], concern: 'Service starts on information from OCR and bank statements; IT approval needed for integration.' },
    DOT:     { type: 'Department', desc: 'Tourism (hotel) licences — outside the 14 consulted agencies; facilitated by the NSWIIF.', links: ['DOI'], concern: '' }
  };
  O.data.agencies.forEach(function (a) {
    var m = MASTER[a.id] || {};
    a.type = m.type || 'Government organisation'; a.description = m.desc || ''; a.links = m.links || []; a.concern = m.concern || '';
    a.active = a.extra ? false : true;
    a.checklist = a.id;                      /* key into O.engine.CHECKLISTS / service metadata checklists */
    a.workflow = ['NSWIIF intake and completeness', 'Desk scrutiny (AI-assisted)', a.tier === 'paper' ? 'Document review in the NSWIIF workspace' : 'Processing in ' + a.system, 'Decision and e-signature'];
  });
  /* Services mapped to an organisation — derived from the catalogue, never hard-coded twice */
  O.orgServices = function (id) { return (O.data.services || []).filter(function (s) { return s.agency === id; }); };
  O.orgs = function () { return O.data.agencies.filter(function (a) { return a.active; }); };

  /* 'OIBN' is the internal ID of the NSWIIF desk at Invest Nepal (kept so saved data still works); it displays as Invest Nepal */
  /* 'INVN' is Invest Nepal's own investment-approval desk (projects above NPR 6 bn / 200 MW, hydropower journey); it is
     not one of the 14 organisations, so it appears only in the agency organisation switcher. Offline offices
     (js/data/hydro.js) resolve here too, so their names show wherever an agency name is shown. */
  O.HOST_DESK = { id: 'INVN', short: 'Invest Nepal', name: 'Invest Nepal — investment approval desk', tier: 'digital', system: 'NSWIIF', host: true };
  O.agency = function (id) {
    var a = O.data.agencies.find(function (x) { return x.id === id; });
    if (a) return a;
    if (id === 'OIBN') return { id: id, short: 'Invest Nepal', name: 'Invest Nepal' };
    if (id === 'INVN') return O.HOST_DESK;
    var off = O.office && O.office(id);
    if (off) return { id: id, short: off.short, name: off.name, tier: 'paper', offline: true };
    return { id: id, short: id, name: id };
  };
})(window.OSSC);
