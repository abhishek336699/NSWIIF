/* =====================================================================
   Service metadata repository for the dynamic Common Application Form
   (spec §9.1). JSON-style definitions — the CAF engine reads these; no
   service has a hard-coded form.

   FIELDS   library of COMMON fields, keyed by commonId (deduplicated across
            services: collected once, reused by every selected service)
   META     per service: { serviceId, orgId, stage, common: [commonId…],
            fields: [service-specific field…], docs: [docType…], checklist }
   Field:   { fieldId, commonId?, label, type, section, required, validation,
              options, showIf: { field, equals }, order, src (prefill source) }
   Types:   text | textarea | number | money | email | tel | date | select | multiselect | yesno
   To add a service: add it to the catalogue (services.js) and one entry here.
   ===================================================================== */
(function (O) {
  'use strict';
  O.data = O.data || {};

  /* ---------- Sections (display order) ---------- */
  O.data.CAF_SECTIONS = [
    { key: 'investor',  label: 'Investor information',            icon: 'user-round' },
    { key: 'entity',    label: 'Business or entity information',  icon: 'building-2' },
    { key: 'project',   label: 'Project information',             icon: 'factory' },
    { key: 'financial', label: 'Financial and investment information', icon: 'banknote' },
    { key: 'service',   label: 'Service-specific information',    icon: 'file-plus-2' },
    { key: 'documents', label: 'Supporting documents',            icon: 'files' },
    { key: 'review',    label: 'Review and submission',           icon: 'list-checks' }
  ];

  /* ---------- Common field library (commonId → definition) ---------- */
  var F = function (section, label, type, req, extra) { return Object.assign({ section: section, label: label, type: type, required: !!req }, extra || {}); };
  O.data.CAF_FIELDS = {
    'investor.name':        F('investor', 'Full name of the applicant', 'text', 1, { order: 1, src: 'e-KYC', validation: { minLength: 3 } }),
    'investor.role':        F('investor', 'Role in the business', 'select', 1, { order: 2, options: ['Director', 'Promoter', 'Authorised signatory', 'Authorised representative'] }),
    'investor.idType':      F('investor', 'Identity document', 'select', 1, { order: 3, src: 'e-KYC', options: ['National ID', 'Citizenship certificate', 'Passport'], lock: true }),
    'investor.idNumber':    F('investor', 'Identity document number', 'text', 1, { order: 4, src: 'e-KYC', lock: true }),
    'investor.email':       F('investor', 'Email', 'email', 1, { order: 5, src: 'account', validation: { pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' } }),
    'investor.mobile':      F('investor', 'Mobile number', 'tel', 1, { order: 6, src: 'account', validation: { pattern: '^\\+?[0-9 ]{7,}$' } }),
    'investor.nationality': F('investor', 'Nationality', 'text', 1, { order: 7, src: 'e-KYC' }),

    'entity.nameEn':        F('entity', 'Business name (English)', 'text', 1, { order: 1, src: 'business profile', validation: { minLength: 3 } }),
    'entity.nameNe':        F('entity', 'Business name (Nepali)', 'text', 0, { order: 2, src: 'business profile' }),
    'entity.legalForm':     F('entity', 'Legal form', 'select', 1, { order: 3, src: 'business profile', options: ['Private limited company', 'Public limited company', 'Branch of a foreign company', 'Partnership firm'] }),
    'entity.companyNo':     F('entity', 'Company registration number', 'text', 0, { order: 4, src: 'company register', lock: true }),
    'entity.pan':           F('entity', 'PAN', 'text', 0, { order: 5, src: 'IRD', lock: true }),
    'entity.address':       F('entity', 'Registered address', 'text', 1, { order: 6, src: 'business profile' }),
    'entity.shareholders':  F('entity', 'Shareholders (name, nationality, %)', 'textarea', 1, { order: 7, src: 'business profile' }),

    'project.sector':       F('project', 'Sector', 'text', 1, { order: 1, src: 'Know Your Approvals', lock: true }),
    'project.activity':     F('project', 'Activity', 'text', 1, { order: 2, src: 'Know Your Approvals' }),
    'project.products':     F('project', 'Products or services', 'text', 1, { order: 3, src: 'business profile' }),
    'project.capacity':     F('project', 'Installed capacity', 'text', 1, { order: 4, src: 'Know Your Approvals' }),
    'project.location':     F('project', 'Project location (municipality, district, province)', 'text', 1, { order: 5, src: 'Know Your Approvals' }),
    'project.landType':     F('project', 'Land', 'select', 1, { order: 6, src: 'Know Your Approvals', options: ['Owned', 'Lease (private land)', 'Lease (government land)', 'Acquisition'] }),
    'project.landArea':     F('project', 'Land area (ropani)', 'number', 1, { order: 7, validation: { min: 0.1 } }),
    'project.startDate':    F('project', 'Planned start of construction', 'date', 1, { order: 8 }),
    'project.jobsNepali':   F('project', 'Jobs planned — Nepali', 'number', 1, { order: 9, src: 'Know Your Approvals', validation: { min: 0 } }),
    'project.jobsForeign':  F('project', 'Jobs planned — foreign', 'number', 1, { order: 10, src: 'Know Your Approvals', validation: { min: 0 } }),

    'financial.investment': F('financial', 'Total investment (NPR)', 'money', 1, { order: 1, src: 'Know Your Approvals', validation: { min: 1 } }),
    'financial.foreignShare': F('financial', 'Foreign shareholding (%)', 'number', 1, { order: 2, src: 'business profile', validation: { min: 0, max: 100 } }),
    'financial.fdiUsd':     F('financial', 'Foreign investment (USD million)', 'number', 1, { order: 3, src: 'Know Your Approvals', validation: { min: 0 } }),
    'financial.equityPct':  F('financial', 'Equity share of financing (%)', 'number', 1, { order: 4, validation: { min: 0, max: 100 } }),
    'financial.foreignLoan': F('financial', 'Foreign loan', 'yesno', 1, { order: 5, src: 'Know Your Approvals' }),
    'financial.turnover':   F('financial', 'Estimated annual turnover (NPR)', 'money', 1, { order: 6, validation: { min: 0 } })
  };

  /* ---------- Common field sets ---------- */
  var INV = ['investor.name', 'investor.role', 'investor.idType', 'investor.idNumber', 'investor.email', 'investor.mobile'];
  var ENT = ['entity.nameEn', 'entity.legalForm', 'entity.companyNo', 'entity.pan', 'entity.address'];
  var PRJ = ['project.sector', 'project.activity', 'project.location'];
  var FDI = ['investor.nationality', 'entity.shareholders', 'financial.investment', 'financial.foreignShare', 'financial.fdiUsd'];
  function S(id, common, fields, docs, checklist) { return { serviceId: id, common: common, fields: fields || [], docs: docs || [], checklist: checklist || [] }; }
  function f(fieldId, label, type, req, extra) { return Object.assign({ fieldId: fieldId, label: label, type: type, required: !!req, section: 'service' }, extra || {}); }

  /* ---------- Per-service metadata ---------- */
  var META = [
    S('OCR-NAME', INV.concat(['entity.legalForm']), [f('nameOpt1', 'Proposed name — option 1', 'text', 1, { validation: { minLength: 3 } }), f('nameOpt2', 'Proposed name — option 2', 'text', 0)], ['ibn-approval'], ['Names not identical or misleading']),
    S('OCR-REG', INV.concat(['investor.nationality', 'entity.nameEn', 'entity.nameNe', 'entity.legalForm', 'entity.address', 'entity.shareholders']).concat(PRJ),
      [f('objectives', 'Main objectives of the company', 'textarea', 1, { validation: { minLength: 10 } }), f('authCap', 'Authorised capital (NPR)', 'money', 1, { validation: { min: 100000 } }), f('issuedCap', 'Issued capital (NPR)', 'money', 1, { validation: { min: 1 } }), f('paidCap', 'Paid-up capital (NPR)', 'money', 0)],
      ['moa', 'aoa', 'id-docs', 'ibn-approval'], ['MoA objectives match the approved project', 'Issued capital does not exceed authorised capital', 'Promoter identity verified']),
    S('OCR-AMEND', INV.concat(ENT), [f('amendWhat', 'What is being amended', 'select', 1, { options: ['Objectives', 'Capital', 'Name', 'Address', 'Articles'] }), f('amendText', 'Proposed amendment', 'textarea', 1)], ['special-resolution', 'moa'], ['Special resolution attached']),
    S('OCR-SHARE', INV.concat(ENT, FDI), [f('transferor', 'Transferor', 'text', 1), f('transferee', 'Transferee', 'text', 1), f('sharesQty', 'Number of shares', 'number', 1, { validation: { min: 1 } })], ['share-transfer-deed', 'board-resolution', 'fdi-approval'], ['DoI prior approval if the transferee is foreign']),
    S('OCR-COPY', INV.concat(['entity.nameEn', 'entity.companyNo']), [f('copyOf', 'Document required', 'select', 1, { options: ['Company extract', 'MoA/AoA', 'Shareholder list'] })], [], []),

    S('DOI-FDI', INV.concat(ENT, FDI, PRJ), [f('fdiInvestor', 'Foreign investor', 'text', 1), f('fdiMode', 'Mode of investment', 'select', 1, { options: ['Cash through banking channel', 'In kind (machinery)', 'Reinvestment'] }),
      f('machineryList', 'Machinery to be brought in kind', 'textarea', 1, { showIf: { field: 'fdiMode', equals: 'In kind (machinery)' } })],
      ['ibn-approval', 'project-report', 'jv-agreement', 'fcc', 'passport'], ['FDI at least NPR 20 million', 'Sector open to foreign investment', 'Investor financial capacity shown (FCC)', 'Shareholding adds up to 100%']),
    S('DOI-IND', INV.concat(ENT, PRJ, ['project.products', 'project.capacity', 'project.landType', 'project.landArea', 'project.jobsNepali', 'project.jobsForeign', 'financial.investment']),
      [f('machineryValue', 'Value of machinery (NPR)', 'money', 1, { validation: { min: 0 } }), f('powerKw', 'Electricity load (kW)', 'number', 1, { validation: { min: 0 } })],
      ['ibn-approval', 'incorporation', 'project-report', 'pan', 'fdi-approval', 'env-clearance', 'lease-deed'], ['Company registration valid', 'Land document valid on the date of application', 'Capital in the MoA matches the project report', 'Environmental clearance attached where required']),
    S('DOI-TTA', INV.concat(ENT), [f('ttaParty', 'Technology supplier', 'text', 1), f('royaltyPct', 'Royalty (% of sales)', 'number', 1, { validation: { min: 0, max: 15 } })], ['tta-agreement', 'tax-clearance', 'ibn-approval'], ['Royalty within the permitted ceiling']),
    S('DOI-INC', INV.concat(ENT, ['financial.investment']), [f('incentive', 'Incentive claimed', 'select', 1, { options: ['Income tax concession', 'Customs duty concession', 'VAT exemption', 'Employment-based concession'] }), f('incAmount', 'Amount claimed (NPR)', 'money', 1)], ['ibn-approval', 'progress-report', 'tax-clearance', 'financials'], ['Tax compliance certificate attached', 'Audited statements attached']),
    S('DOI-AMEND', INV.concat(ENT), [f('changeType', 'Change requested', 'select', 1, { options: ['Capacity', 'Ownership', 'Location', 'Product', 'Electricity load', 'Operation date'] }), f('changeDetail', 'Details of the change', 'textarea', 1)], ['board-resolution', 'shareholder-agreement', 'ibn-approval'], ['Board resolution attached']),
    S('DOI-RENEW', INV.concat(ENT), [f('changesSince', 'Changes since the last licence', 'textarea', 0)], ['tax-clearance', 'progress-report', 'ibn-approval'], ['Tax clearance current']),

    S('NRB-FDI', INV.concat(ENT, FDI), [f('swiftRef', 'SWIFT reference', 'text', 1), f('inflowDate', 'Date funds received', 'date', 1), f('bankName', 'Receiving bank in Nepal', 'text', 1)], ['ibn-approval', 'incorporation', 'fdi-approval', 'swift', 'share-agreement', 'pan'], ['Inflow amount matches the FDI approval', 'Funds came through a banking channel']),
    S('NRB-LOAN', INV.concat(ENT, ['financial.foreignLoan']), [f('lender', 'Lender', 'text', 1), f('loanUsd', 'Loan amount (USD million)', 'number', 1, { validation: { min: 0.1 } }), f('interest', 'Interest rate (%)', 'number', 1, { validation: { min: 0, max: 20 } })], ['loan-agreement', 'lender-kyc', 'ibn-approval', 'financial-model'], ['Interest within the NRB ceiling']),
    S('NRB-REPAT', INV.concat(ENT), [f('repatType', 'Repatriation of', 'select', 1, { options: ['Dividend', 'Loan principal', 'Loan interest', 'Sale proceeds of shares'] }), f('repatAmount', 'Amount (NPR)', 'money', 1)], ['financials', 'board-resolution', 'tax-clearance', 'fdi-record'], ['Tax clearance current', 'FDI recorded with NRB']),
    S('NRB-FX', INV.concat(ENT), [f('fxPurpose', 'Purpose of the account', 'text', 1)], ['bank-application', 'loan-agreement'], []),
    S('NRB-ROY', INV.concat(ENT), [f('royaltyAmount', 'Amount to remit (NPR)', 'money', 1)], ['tta-agreement', 'tax-clearance', 'invoice'], []),

    S('IRD-PAN', INV.concat(ENT, ['financial.turnover']), [f('vatNeeded', 'Also register for VAT', 'yesno', 1), f('vatStart', 'VAT start date', 'date', 1, { showIf: { field: 'vatNeeded', equals: 'Yes' } })], ['incorporation', 'moa', 'ibn-approval', 'id-docs'], ['Authorised signatory identified']),
    S('IRD-VAT', INV.concat(ENT, ['financial.turnover']), [f('vatStart', 'VAT start date', 'date', 1), f('bankAccount', 'Business bank account', 'text', 1)], ['pan', 'bank-details'], ['Turnover above the VAT threshold or voluntary']),
    S('IRD-TCC', INV.concat(ENT), [f('fiscalYear', 'Fiscal year', 'select', 1, { options: ['2081/82', '2082/83'] })], ['financials', 'tax-paid'], ['Audit report attached']),

    S('DOED-SURVEY', INV.concat(ENT, PRJ), [f('river', 'River / source', 'text', 1), f('capacityMw', 'Proposed capacity (MW)', 'number', 1, { validation: { min: 1 } })], ['ibn-approval', 'incorporation', 'concept-note', 'topo-maps', 'hydrology'], ['Area does not overlap another licence']),
    S('DOED-GEN', INV.concat(ENT, PRJ, ['financial.investment']), [f('capacityMw', 'Installed capacity (MW)', 'number', 1, { validation: { min: 1 } }), f('codDate', 'Planned commercial operation date', 'date', 1)], ['project-report', 'env-clearance', 'evacuation-study', 'land-docs', 'financial-closure'], ['EIA approval attached', 'Power evacuation study attached']),
    S('DOED-GRID', INV.concat(ENT), [f('capacityMw', 'Capacity to connect (MW)', 'number', 1), f('substation', 'Connection substation', 'text', 1)], ['project-report', 'load-flow', 'sld'], []),

    S('IMM-BIZ', INV.concat(['investor.nationality', 'entity.nameEn']), [f('visaHolder', 'Visa applicant', 'text', 1), f('passportNo', 'Passport number', 'text', 1, { validation: { minLength: 6 } }), f('visaMonths', 'Visa period requested (months)', 'number', 1, { validation: { min: 1, max: 60 } })], ['ibn-approval', 'passport', 'fdi-approval', 'pan', 'bank-reference'], ['Investment amount supports the visa band']),
    S('IMM-RES', INV.concat(['investor.nationality', 'financial.fdiUsd']), [f('passportNo', 'Passport number', 'text', 1)], ['investment-confirmation', 'passport', 'police-clearance', 'health-certificate'], ['Investment above US$100,000']),
    S('IMM-PROJ', INV.concat(['entity.nameEn']), [f('expertName', 'Expert name', 'text', 1), f('passportNo', 'Passport number', 'text', 1)], ['ibn-approval', 'employment-contract', 'passport', 'work-permit'], []),

    S('DOLOS-WP', INV.concat(['entity.nameEn', 'entity.pan', 'project.jobsForeign']), [f('workerName', 'Foreign worker', 'text', 1), f('passportNo', 'Passport number', 'text', 1), f('position', 'Position', 'text', 1), f('contractMonths', 'Contract length (months)', 'number', 1, { validation: { min: 1, max: 60 } })],
      ['ibn-approval', 'employment-contract', 'passport', 'qualifications', 'insurance', 'pan'], ['Skill not available locally (vacancy notice)', 'Contract and passport valid']),
    S('DOLOS-WPR', INV.concat(['entity.nameEn']), [f('workerName', 'Foreign worker', 'text', 1), f('permitNo', 'Existing permit number', 'text', 1)], ['work-permit', 'employment-contract', 'tax-clearance'], []),

    S('NEA-TEMP', INV.concat(ENT, ['project.location']), [f('loadKw', 'Load required (kW)', 'number', 1, { validation: { min: 1 } }), f('neededBy', 'Needed by', 'date', 1)], ['ibn-approval', 'site-map'], ['Load and location confirmed']),
    S('NEA-PERM', INV.concat(ENT, ['project.location']), [f('loadKw', 'Load required (kW)', 'number', 1, { validation: { min: 1 } }), f('voltage', 'Supply voltage', 'select', 1, { options: ['400 V', '11 kV', '33 kV', '132 kV'] })], ['ibn-approval', 'site-map', 'land-docs'], ['Infrastructure readiness checked']),
    S('NEA-PPA', INV.concat(ENT), [f('capacityMw', 'Contracted capacity (MW)', 'number', 1), f('tariff', 'Proposed tariff (NPR/kWh)', 'number', 1)], ['project-report', 'grid-study', 'financial-model', 'tariff-proposal'], []),

    S('NTA-LIC', INV.concat(ENT, PRJ, ['financial.investment']), [f('licenceType', 'Licence type', 'select', 1, { options: ['Data centre and cloud services', 'Internet service provider', 'Unified telecom service'] }), f('coverage', 'Service coverage area', 'text', 1),
      f('technology', 'Technology / network', 'select', 1, { options: ['Fibre backbone', '4G/LTE', '5G', 'Satellite'] }), f('spectrumNeeded', 'Needs radio spectrum', 'yesno', 1), f('spectrumBand', 'Band requested', 'text', 1, { showIf: { field: 'spectrumNeeded', equals: 'Yes' } })],
      ['ibn-approval', 'incorporation', 'technical-proposal', 'spectrum-requirements', 'env-clearance'], ['Technical proposal attached', 'Spectrum requirement stated', 'Foreign ownership within the 80% telecom cap']),
    S('NTA-SPEC', INV.concat(ENT), [f('band', 'Frequency band', 'text', 1), f('bandwidthMhz', 'Bandwidth (MHz)', 'number', 1, { validation: { min: 0.1 } }), f('sites', 'Number of sites', 'number', 1)], ['frequency-form', 'technical-design', 'equipment-details', 'ibn-approval'], ['Band available in the frequency plan']),

    S('DOC-EXEMPT', INV.concat(ENT), [f('machineryList', 'Machinery and equipment list', 'textarea', 1), f('valueUsd', 'Value (USD)', 'number', 1, { validation: { min: 1 } }), f('port', 'Customs point', 'select', 1, { options: ['Birgunj', 'Bhairahawa', 'Biratnagar', 'Tribhuvan Airport'] })], ['invoice', 'packing-list', 'doi-recommendation'], ['Machinery not produced in Nepal']),
    S('DOC-EXIM', INV.concat(ENT), [], ['incorporation', 'pan'], []),

    S('MOFE-IEE', INV.concat(ENT, PRJ, ['project.capacity', 'project.landArea']), [f('consultant', 'Study consultant', 'text', 1), f('beds', 'Beds (hotels)', 'number', 0, { onlyFor: ['tourism'] })], ['concept-note', 'site-map', 'tor', 'iee-report', 'public-consultation', 'emp'], ['Public consultation records attached', 'Mitigation measures and EMP included']),
    S('MOFE-EIA', INV.concat(ENT, PRJ, ['project.capacity', 'project.landArea']), [f('consultant', 'Study consultant', 'text', 1), f('beds', 'Beds (hotels)', 'number', 0, { onlyFor: ['tourism'] }), f('hearingDate', 'Public hearing held on', 'date', 1)], ['concept-note', 'scoping-tor', 'eia-report', 'public-hearing', 'emp'], ['Scoping and TOR approved', 'Public hearing records attached', 'EMP included']),
    S('MOFE-FOREST', INV.concat(ENT, PRJ), [f('forestArea', 'Forest area (ha)', 'number', 1, { validation: { min: 0.01 } }), f('trees', 'Trees to be felled', 'number', 1)], ['site-map', 'plantation-commitment'], ['Compensatory plantation arranged']),
    S('LAND-LEASE', INV.concat(ENT, ['project.location', 'project.landArea']), [f('parcels', 'Land parcel (kitta) numbers', 'text', 1), f('leaseYears', 'Lease period (years)', 'number', 1, { validation: { min: 1, max: 99 } })], ['lease-deed', 'local-recommendation'], ['Recommendation of the local government attached']),
    S('MOPIT-REVIEW', INV.concat(ENT, PRJ, ['financial.investment']), [f('pppModality', 'PPP modality', 'select', 1, { options: ['BOT', 'BOOT', 'DBFOM', 'Concession'] }), f('vfmNote', 'Value-for-money summary', 'textarea', 1)], ['project-report', 'financial-model'], ['Technical standards met', 'Value for money shown']),
    S('DOMG-MINE', INV.concat(ENT, PRJ), [f('mineral', 'Mineral', 'text', 1), f('mineArea', 'Area (ha)', 'number', 1)], ['mining-scheme', 'iee-report', 'site-map'], ['Approved mining scheme attached']),
    S('DOT-HOTEL', INV.concat(ENT, PRJ, ['project.capacity']), [f('rooms', 'Rooms', 'number', 1), f('beds', 'Beds', 'number', 1), f('category', 'Hotel category sought', 'select', 1, { options: ['Tourist standard', '3 star', '4 star', '5 star'] })], ['industry-reg', 'env-clearance', 'building-permit'], ['Building permit and fire safety'])
  ];

  /* ---------- Document types (deduplicated across services) ---------- */
  O.data.CAF_DOCS = {
    'ibn-approval': 'IBN project approval / recommendation letter', 'incorporation': 'Certificate of incorporation', 'moa': 'Memorandum of Association', 'aoa': 'Articles of Association', 'id-docs': 'Identity documents of promoters / signatories',
    'project-report': 'Project proposal / detailed project report (DPR)', 'pan': 'PAN / VAT certificate', 'fdi-approval': 'FDI approval letter (FITTA)', 'env-clearance': 'Environmental clearance (BES / IEE / EIA approval)', 'lease-deed': 'Land ownership or lease deed',
    'jv-agreement': 'Joint venture / shareholders\' agreement', 'swift': 'SWIFT inflow message / bank certificate', 'fcc': 'Financial Credibility Certificate of the foreign investor', 'passport': 'Passport', 'special-resolution': 'Special resolution of the general meeting',
    'share-transfer-deed': 'Share transfer deed', 'board-resolution': 'Board resolution', 'tta-agreement': 'Technology transfer agreement', 'tax-clearance': 'Tax clearance certificate', 'progress-report': 'Project progress report', 'financials': 'Audited financial statements',
    'shareholder-agreement': 'Updated shareholder agreement', 'share-agreement': 'Share purchase / sale agreement', 'loan-agreement': 'Loan agreement', 'lender-kyc': 'Lender KYC', 'financial-model': 'Financial model', 'fdi-record': 'FDI recording certificate (NRB)',
    'bank-application': 'Bank application', 'invoice': 'Invoice / Pro Forma Invoice', 'bank-details': 'Bank account details', 'tax-paid': 'Proof of tax paid', 'concept-note': 'Project concept note', 'topo-maps': 'Topographic maps', 'hydrology': 'Initial hydrology data',
    'evacuation-study': 'Power evacuation study', 'land-docs': 'Land acquisition documents', 'financial-closure': 'Financial closure plan', 'load-flow': 'Load flow study', 'sld': 'Single-line diagram', 'bank-reference': 'Bank reference letter',
    'investment-confirmation': 'Investment confirmation (NRB / IBN)', 'police-clearance': 'Police clearance', 'health-certificate': 'Health certificate', 'employment-contract': 'Employment contract', 'work-permit': 'Work permit', 'qualifications': 'Educational / experience certificates',
    'insurance': 'Health and insurance documents', 'site-map': 'Site / location map', 'grid-study': 'Grid interconnection study', 'tariff-proposal': 'Tariff proposal', 'technical-proposal': 'Technical proposal', 'spectrum-requirements': 'Spectrum requirements',
    'frequency-form': 'Frequency application form', 'technical-design': 'Technical design', 'equipment-details': 'Equipment details', 'packing-list': 'Packing list', 'doi-recommendation': 'DoI recommendation letter', 'tor': 'Terms of reference (TOR)', 'iee-report': 'IEE report',
    'public-consultation': 'Public consultation records', 'emp': 'Environmental management plan', 'scoping-tor': 'Scoping document and TOR', 'eia-report': 'EIA report', 'public-hearing': 'Public hearing records', 'plantation-commitment': 'Compensatory plantation commitment',
    'local-recommendation': 'Local government recommendation', 'mining-scheme': 'Approved mining scheme', 'industry-reg': 'Industry registration certificate', 'building-permit': 'Building permit'
  };
  /* Locker document types that satisfy a CAF document type */
  O.data.CAF_DOC_LOCKER = { 'incorporation': ['incorporation'], 'pan': ['pan'], 'moa': ['moa'], 'lease-deed': ['lease-deed'], 'project-report': ['project-report'], 'env-clearance': ['iee', 'eia'], 'board-resolution': ['board-resolution'], 'passport': ['passport'], 'industry-reg': ['industry-reg'] };

  var BY = {}; META.forEach(function (m) { BY[m.serviceId] = m; });
  /* Metadata for a service, enriched from the catalogue and organisation master data */
  /* Form definitions saved in the administrator's Form Builder (M18-06, brief §6.1) replace the
     default shared-field list and service fields of that service only. O.data.formOverride is a
     temporary preview of an unsaved definition. Submitted applications keep their own form data. */
  O.data.baseServiceMeta = function (id) { return BY[id] || S(id, INV.concat(ENT), [f('purpose', 'Describe the request', 'textarea', 1)], [], []); };
  O.data.savedFormDef = function (id) {
    var st = O.store && O.store.peek && O.store.peek(), fm = st && st.admin && st.admin.forms;
    return fm && fm.defs && fm.defs[id] || null;
  };
  O.data.serviceMeta = function (id) {
    var svc = O.service(id) || { id: id, name: id, agency: '', stage: 'setup' };
    var m = O.data.baseServiceMeta(id);
    var ov = (O.data.formOverride && O.data.formOverride[id]) || O.data.savedFormDef(id);
    if (ov) m = Object.assign({}, m, { common: ov.common.slice(), fields: ov.fields.map(function (x) { return Object.assign({}, x); }), version: ov.version });
    /* Required documents (brief 2 §23): [{ type, required, condition, order, note }] in the saved form; defaults: all mandatory */
    var dl = ov && ov.docs ? ov.docs.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }) : m.docs.map(function (t, i) { return { type: t, required: true, order: i + 1 }; });
    var rules = {}; dl.forEach(function (x) { rules[x.type] = x; });
    m = Object.assign({}, m, { docs: dl.map(function (x) { return x.type; }), docRules: rules, authMethods: (ov && ov.authMethods) || ['esign', 'paper', 'otp'] });
    return Object.assign({ name: svc.name, orgId: svc.agency, stage: svc.stage }, m, { fields: m.fields.map(function (x, i) { return Object.assign({ order: i + 1 }, x); }) });
  };
  O.data.SERVICE_META = BY;
})(window.OSSC);
