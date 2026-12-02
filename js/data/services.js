/* =====================================================================
   Service catalogue (representative subset of the 126 NSWIIF services).
   Time standards: NSWIIF SoP Chapter 5 (working days; upper value used as
   the clock standard). Where documents conflict, Ch. 5 wins (see
   docs/content-register.md). Fees: mostly not in the documents →
   placeholder values flagged TODO_CONTENT.
   stage: setup | preconstruction | construction | operation | aftercare
   ===================================================================== */
(function (O) {
  'use strict';
  O.data = O.data || {};

  function S(id, agency, name, days, output, stage, extra) {
    var d = String(days).split('-');
    return Object.assign({
      id: id, agency: agency, name: name,
      slaText: d.length > 1 ? d[0] + '–' + d[1] + ' working days' : days + ' working days',
      standard: +d[d.length - 1],
      output: output, stage: stage, mode: 'online',
      fee: null, feeTodo: true,          // TODO_CONTENT:fees
      docs: [], steps: ['NSWIIF intake and completeness check', 'Agency desk review', 'Decision and issuance'],
      sectors: ['all'], investor: ['foreign', 'domestic', 'jv'],
      legal: ''
    }, extra || {});
  }

  O.data.services = [
    /* ---- Office of the Company Registrar (SoP p.56–57) ---- */
    S('OCR-NAME', 'OCR', 'Company name reservation', '1-2', 'Name reservation letter', 'setup', { fee: 1000, feeTodo: true, legal: 'Companies Act 2006' }),
    S('OCR-REG', 'OCR', 'Company registration', '3-5', 'Certificate of Incorporation (digital)', 'setup', {
      fee: 9500, feeTodo: true, legal: 'Companies Act 2006',
      docs: ['Memorandum of Association (MoA)', 'Articles of Association (AoA)', 'ID documents of promoters', 'IBN project approval letter'] }),
    S('OCR-AMEND', 'OCR', 'MoA / AoA amendment', '5-7', 'Approved amendment', 'operation'),
    S('OCR-SHARE', 'OCR', 'Share transfer registration', '5-10', 'Updated shareholder record', 'operation', { note: 'Coordinated with NRB and DoI' }),
    S('OCR-COPY', 'OCR', 'Certified company extracts', '1-2', 'Certified copy', 'operation'),

    /* ---- Department of Industry (SoP p.58–60) ---- */
    S('DOI-FDI', 'DOI', 'Foreign investment approval (FITTA)', '15', 'FITTA approval letter', 'setup', {
      investor: ['foreign', 'jv'], legal: 'Foreign Investment and Technology Transfer Act 2019',
      docs: ['IBN project approval (projects above NPR 6 bn)', 'FDI application', 'Project report and joint venture agreement', 'Financial Credibility Certificate of the foreign investor', 'Shareholder details and passport / registration of the foreign investor'] }),
    S('DOI-IND', 'DOI', 'Industry registration / project approval', '10', 'Industry Registration Certificate', 'setup', {
      legal: 'Industrial Enterprises Act 2020',
      docs: ['IBN approval', 'Company registration certificate', 'Project proposal', 'PAN/VAT certificate', 'FDI approval (if applicable)', 'Environmental clearance (if applicable)', 'Land ownership or lease deed'] }),
    S('DOI-TTA', 'DOI', 'Technology transfer approval', '10', 'Technology Transfer Approval', 'setup', { investor: ['foreign', 'jv'], docs: ['TTA agreement', 'Tax clearance', 'IBN recommendation', 'FITTA approval'] }),
    S('DOI-INC', 'DOI', 'Industrial incentives and concessions', '20', 'Incentives recommendation letter (to MoF/IRD)', 'operation', { docs: ['IBN approval', 'Progress reports', 'Tax compliance certificates', 'Investment details'] }),
    S('DOI-AMEND', 'DOI', 'Industry amendment / ownership change', '7', 'Amended Industry Registration Certificate', 'operation'),
    S('DOI-RENEW', 'DOI', 'Industry registration renewal', '5', 'Renewed certificate (valid 1 year — assumed)', 'operation', { fee: 0, feeTodo: false, assumed: 'No renewal fee and 1-year validity are assumed: the SoP lists the service but no fee or validity.', docs: ['Renewal application', 'Tax clearance', 'Project status report', 'IBN recommendation'] }),

    /* ---- Nepal Rastra Bank (SoP p.60–63) ---- */
    S('NRB-FDI', 'NRB', 'Foreign investment recording', '15', 'FDI Recording Certificate', 'setup', {
      investor: ['foreign', 'jv'], mode: 'assisted',
      docs: ['IBN approval letter', 'Company registration', 'FITTA approval', 'SWIFT inflow messages', 'Share purchase agreement', 'Tax registration'] }),
    S('NRB-LOAN', 'NRB', 'Foreign loan / DFI consent', '30', 'DFI Consent Letter', 'preconstruction', { investor: ['foreign', 'jv'], mode: 'assisted' }),
    S('NRB-REPAT', 'NRB', 'Repatriation of dividend, principal or interest', '20', 'Repatriation approval', 'aftercare', { investor: ['foreign', 'jv'], mode: 'assisted' }),
    S('NRB-FX', 'NRB', 'Forex account and hedging approval', '15', 'Forex account approval', 'preconstruction', { investor: ['foreign', 'jv'], mode: 'assisted' }),
    S('NRB-ROY', 'NRB', 'Royalty / remittance approval', '10', 'Remittance approval certificate', 'aftercare', { investor: ['foreign', 'jv'], mode: 'assisted' }),

    /* ---- Inland Revenue Department (SoP p.63–65) ---- */
    S('IRD-PAN', 'IRD', 'PAN and VAT registration', '2-3', 'PAN certificate', 'setup', { fee: 0, feeTodo: false, docs: ['Incorporation certificate', 'MoA/AoA', 'IBN approval', 'Authorised signatories', 'IDs'] }),
    S('IRD-VAT', 'IRD', 'VAT registration', '3-5', 'VAT certificate', 'setup', { fee: 0, feeTodo: false }),
    S('IRD-TCC', 'IRD', 'Tax clearance certificate', '5', 'Tax clearance certificate', 'operation', { fee: 0, feeTodo: false }),

    /* ---- Department of Electricity Development (SoP p.66–69) ---- */
    S('DOED-SURVEY', 'DOED', 'Survey licence (hydropower)', '30', 'Survey licence (2 years)', 'preconstruction', { sectors: ['energy'], mode: 'assisted' }),
    S('DOED-GEN', 'DOED', 'Generation licence', '90', 'Generation licence (up to 30 years, BOOT)', 'preconstruction', { sectors: ['energy'], mode: 'assisted' }),
    S('DOED-GRID', 'DOED', 'Grid interconnection', '45', 'Grid Connection Agreement', 'construction', { sectors: ['energy'], mode: 'assisted' }),

    /* ---- Department of Immigration (SoP p.69–72) ---- */
    S('IMM-BIZ', 'DOIMM', 'Business visa', '7', 'Business visa (multiple entry, 1 year)', 'construction', { investor: ['foreign', 'jv'], fee: 400, feeCurrency: 'USD', feeTodo: false, feeNote: 'USD 400 / 200 / free by investment band (Annex 9)' }),
    S('IMM-RES', 'DOIMM', 'Residential visa', '15', 'Residential visa', 'operation', { investor: ['foreign', 'jv'] }),
    S('IMM-PROJ', 'DOIMM', 'Project visa', '10', 'Project visa (project duration)', 'construction', { investor: ['foreign', 'jv'] }),

    /* ---- Department of Labour and Occupational Safety (SoP p.72–74) ---- */
    S('DOLOS-WP', 'DOLOS', 'Work permit for foreign national', '10', 'Work permit (1 year, renewable)', 'construction', { investor: ['foreign', 'jv'],
      docs: ['IBN letter', 'Employer request', 'Employment contract', 'Passport', 'Qualification certificates', 'Health and insurance', 'Employer tax registration'] }),
    S('DOLOS-WPR', 'DOLOS', 'Work permit renewal', '7', 'Renewed work permit', 'operation', { investor: ['foreign', 'jv'] }),

    /* ---- Nepal Electricity Authority (SoP p.75–77) ---- */
    S('NEA-TEMP', 'NEA', 'Temporary power supply (construction)', '5-10', 'Supply clearance with cost estimate', 'construction', { mode: 'assisted' }),
    S('NEA-PERM', 'NEA', 'Permanent power connection', '10-20', 'Connection approval', 'construction', { mode: 'assisted' }),
    S('NEA-PPA', 'NEA', 'Power purchase agreement (PPA)', '60', 'Signed PPA', 'preconstruction', { sectors: ['energy'], mode: 'assisted' }),

    /* ---- Nepal Telecommunications Authority (SoP p.77–79) ---- */
    S('NTA-LIC', 'NTA', 'Telecom service licence', '20', 'Telecom Service Licence', 'setup', { sectors: ['ict'] }),
    S('NTA-SPEC', 'NTA', 'Spectrum / frequency allocation', '15', 'Spectrum allocation letter', 'preconstruction', { sectors: ['ict'] }),

    /* ---- Department of Customs (SoP Table 19; Annex 2) ---- */
    S('DOC-EXEMPT', 'DOC', 'Customs duty exemption for machinery', '10', 'Duty exemption certificate', 'construction'),
    S('DOC-EXIM', 'DOC', 'EXIM code registration', '3', 'EXIM code', 'setup'),

    /* ---- Ministry of Forests and Environment (Annex 4) ---- */
    S('MOFE-IEE', 'MOFE', 'Initial Environmental Examination (IEE) approval', '50', 'IEE approval letter (with conditions)', 'preconstruction', { mode: 'assisted', note: 'BES/IEE approved by the line ministry concerned; EIA by MoFE' }),
    S('MOFE-EIA', 'MOFE', 'Environmental Impact Assessment (EIA) approval', '180', 'EIA approval letter', 'preconstruction', { mode: 'assisted' }),
    S('MOFE-FOREST', 'MOFE', 'Use of national forest land', '60', 'Forest land use approval', 'preconstruction', { mode: 'assisted', standardTodo: true }),

    /* ---- Land (Annex 5) ---- */
    S('LAND-LEASE', 'MOLMCPA', 'Land lease registration and facilitation', '60-270', 'Lease certificate', 'preconstruction', { mode: 'assisted', fee: 5000, feeTodo: false }),

    /* ---- Ministry of Physical Infrastructure and Transport (Key Findings deck, slide 18) ---- */
    S('MOPIT-REVIEW', 'MOPIT', 'Technical and value-for-money review (PPP)', '20', 'Recommendation letter', 'preconstruction', { sectors: ['transport', 'urban'], mode: 'assisted', assumed: 'Time standard assumed; the deck notes the ministry\'s service scope is still to be finalised with Invest Nepal.' }),

    /* ---- Department of Mines and Geology (Annex 9) ---- */
    S('DOMG-MINE', 'DOMG', 'Mining permit (grant)', '5', 'Mining permit', 'preconstruction', { sectors: ['mining'], mode: 'assisted' }),

    /* ---- Department of Tourism — outside the NSWIIF agencies; facilitated (decision 29 Nov 2026) ---- */
    S('DOT-HOTEL', 'DOT', 'Tourism (hotel) licence', '15', 'Hotel operating licence', 'operation', { sectors: ['tourism'], mode: 'assisted', standardTodo: true, agencyTodo: true })
  ];

  /* ---- Required documents, word for word from SoP §5.3 (Aug 2025 draft) and doind.gov.np
          where the SoP has none. Input: caf-docs, 29 Nov 2026 ---- */
  var SOP_DOCS = {
    'OCR-NAME': ['Proposed company names (in order of preference)', 'IBN project approval letter'],
    'OCR-REG': ['Memorandum of Association (MoA)', 'Articles of Association (AoA)', 'Identification documents of promoters', 'IBN project approval letter'],
    'OCR-AMEND': ['Amendment request', 'Special resolution of the general meeting', 'Amended MoA/AoA'],
    'OCR-SHARE': ['Share transfer deed', 'Board resolution', 'DoI prior approval (if transferred to a foreign national)', 'NRB coordination letter (foreign investment)'],
    /* SoP 5.3 also lists "SWIFT transfer documents" and "NRB confirmation" here; the inflow comes after the FITTA approval
       and is recorded by NRB (NRB-FDI), so they are listed there instead (Dec 2026) */
    'DOI-FDI': ['IBN project approval (projects above NPR 6 bn)', 'FDI application', 'Shareholder details and passport / registration of the foreign investor', 'Project report and joint venture agreement (doind.gov.np)', 'Financial Credibility Certificate of the foreign investor (doind.gov.np)'],
    'DOI-IND': ['IBN approval', 'Company registration', 'Project proposal', 'PAN/VAT registration', 'FDI approval (if applicable)', 'Environmental clearance (if applicable)'],
    'DOI-TTA': ['Technology transfer agreement', 'Tax clearance (if applicable)', 'IBN recommendation', 'FITTA approval (if applicable)'],
    'DOI-INC': ['IBN approval', 'Project progress reports', 'Tax compliance certificates', 'Investment details'],
    'DOI-AMEND': ['Amendment request', 'Updated shareholder agreement', 'IBN approval letter', 'Company board resolution'],
    'DOI-RENEW': ['Renewal application', 'Tax clearance', 'Project status report', 'IBN recommendation'],
    'NRB-FDI': ['IBN approval letter', 'Company registration', 'FITTA approval (if applicable)', 'FDI inflow SWIFT messages', 'Share purchase/sale agreements', 'Tax registration'],
    'NRB-LOAN': ['Loan agreement', 'Lender KYC', 'IBN approval letter', 'Financial model', 'Repayment schedule', 'Security documents', 'Insurance coverage'],
    'NRB-REPAT': ['Audited financial statements', 'Board resolution', 'Tax clearance', 'PPA / concession agreement', 'FDI recording certificate', 'Bank certificates'],
    'NRB-FX': ['Bank application', 'Project concession agreement', 'Loan agreements', 'Investment approvals', 'Currency risk assessment'],
    'NRB-ROY': ['Technology transfer agreement', 'Tax clearance', 'Payment invoices', 'FITTA/IBN approval'],
    'IRD-PAN': ['Company incorporation certificate', 'MoA/AoA', 'IBN approval', 'Authorised signatories', 'Identification documents'],
    'IRD-VAT': ['PAN certificate', 'Application for VAT', 'Bank account details', 'Estimated transaction details'],
    'IRD-TCC': ['Application form', 'PAN', 'Financial statement', 'Proof of tax paid and audit report'],
    'DOED-SURVEY': ['Application form', 'Company registration', 'IBN recommendation', 'Project concept note', 'Topo maps', 'Initial hydrology data', 'Environmental screening', 'Fee receipt'],
    'DOED-GEN': ['DPR', 'EIA approval', 'Power evacuation study', 'Land acquisition documents', 'Financial closure plan', 'PPA draft (if available)', 'Corporate documents'],
    'DOED-GRID': ['DPR', 'Load flow studies', 'Single-line diagrams', 'Grid code compliance plan'],
    'IMM-BIZ': ['IBN recommendation', 'Passport copies', 'Project approval letter', 'FITTA/FDI documents', 'Tax registration', 'Bank reference letter'],
    'IMM-RES': ['Investment confirmation (NRB/IBN)', 'Passport', 'Biodata', 'Police clearance', 'Health certificate', 'Project documents'],
    'IMM-PROJ': ['IBN project letter', 'Employer contract', 'Passport copies', 'Work permit (if required)', 'Insurance details', 'Project timeline'],
    'DOLOS-WP': ['IBN project letter', 'Employer\'s request', 'Employment contract', 'Passport copy', 'Educational/experience certificates', 'Health and insurance documents', 'Tax registration of employer', 'Project approval letter'],
    'DOLOS-WPR': ['Existing work permit', 'Employer\'s renewal request', 'Updated employment contract', 'Tax compliance', 'Project progress report'],
    'NEA-TEMP': ['Load requirement and location', 'IBN project approval documents'],
    'NEA-PERM': ['Load requirement and location', 'IBN project approval documents', 'Land ownership or lease documents'],
    'NEA-PPA': ['DPR', 'Grid interconnection study', 'Financial model', 'Tariff proposal', 'Environmental compliance documents'],
    'NTA-LIC': ['IBN project approval', 'Company registration', 'Technical proposal', 'Spectrum requirements', 'Environmental clearance (if applicable)'],
    'NTA-SPEC': ['Frequency application form', 'Technical design', 'Equipment details', 'IBN recommendation'],
    'MOFE-IEE': ['Application form (NSWIIF format)', 'Project concept note and PIA/PDA excerpts', 'Location map and land documents', 'TOR', 'IEE report', 'Public consultation records', 'Mitigation and EMP plan'],
    'MOFE-EIA': ['Application form (NSWIIF format)', 'Project concept note and PIA/PDA excerpts', 'Scoping document and TOR', 'EIA report', 'Public hearing records', 'Environmental management plan'],
    'MOFE-FOREST': ['Application via Invest Nepal (Forest Rules 88-1, 88-2)', 'Site map of the forest area', 'Commitment on compensatory plantation or land'],
    'LAND-LEASE': ['Application with the required documents', 'Recommendation of the local government', 'Recommendation of the District Disaster Management Committee']
  };
  /* Agency's own statutory maximum (Annex 9) where it differs from the NSWIIF time standard (SoP §5.3) */
  var ANNEX_MAX = {
    'OCR-NAME': '1–7 days', 'OCR-REG': '1–7 days', 'IRD-PAN': 'same day', 'IRD-VAT': 'same day', 'DOI-IND': 'within 7 working days', 'DOI-FDI': 'same day for the automatic route (up to NPR 250 million)',
    'DOED-GEN': '120 days', 'DOLOS-WP': 'up to 30 days by law; 3–7 days if documents are complete', 'NRB-REPAT': '15 days (foreign exchange approval)', 'NRB-FDI': '15 days'
  };
  var ASSUMED = {
    'MOFE-FOREST': 'No time standard is given in the SoP (Annex 9 shows "--- days") and none was found published. 60 working days is assumed for the demonstration. Process: DFO field visit → Department of Forest and Soil Conservation → MoFE → conditional approval by OPMCM; compensatory plantation (Annex 5 §5.4).',
    'DOT-HOTEL': 'The Department of Tourism is not one of the agencies at the NSWIIF. The NSWIIF facilitates the hotel licence; time standard assumed.'
  };
  O.data.services.forEach(function (s) {
    if (SOP_DOCS[s.id]) s.docs = SOP_DOCS[s.id];
    if (ANNEX_MAX[s.id]) s.annexMax = ANNEX_MAX[s.id];
    if (ASSUMED[s.id]) s.assumed = ASSUMED[s.id];
  });
  /* Documented fees (decision D2): business visa by investment size (Annex 9), refundable FDI deposit (doind.gov.np) */
  (function () { var v = O.data.services.find(function (s) { return s.id === 'IMM-BIZ'; }); if (v) { v.fee = 400; v.feeCurrency = 'USD'; v.feeTodo = false; v.feeNote = 'US$400 a year for investment up to 10 million, US$200 for 10–100 million, free above 100 million (Annex 9).'; }
    var f = O.data.services.find(function (s) { return s.id === 'DOI-FDI'; }); if (f) f.feeNote = 'Plus a refundable deposit of NPR 20,000 after approval, returned when the industry starts operating (doind.gov.np).'; })();

  O.data.STAGES = {
    setup:           { label: 'Set up', icon: 'building-2' },
    preconstruction: { label: 'Before construction', icon: 'clipboard-list' },
    construction:    { label: 'Construction', icon: 'hard-hat' },
    operation:       { label: 'Operation', icon: 'factory' },
    aftercare:       { label: 'Aftercare', icon: 'handshake' }
  };

  O.service = function (id) { return O.data.services.find(function (s) { return s.id === id; }) || null; };
})(window.OSSC);
