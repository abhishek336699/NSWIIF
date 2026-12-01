/* =====================================================================
   Know Your Approvals (M2): questions + rule table.
   The approval list comes ONLY from these rules (brief M2 note):
   AI helps read free text and explain results, it never adds approvals.
   Each question has an "Explain" text and related FAQs (user rule 9).
   ===================================================================== */
(function (O) {
  'use strict';
  O.data = O.data || {};

  O.data.UNITS = [['MW', 'Power capacity'], ['rooms', 'Hotels'], ['beds', 'Hotels, hospitals'], ['tonnes per day', 'Factories'], ['ropani', 'Land area (hill)'], ['bigha', 'Land area (Terai)']];
  O.data.SECTORS = [
    { id: 'tourism', label: 'Tourism and hospitality', icon: 'hotel', activities: ['Hotel or resort', 'Adventure tourism', 'Cable car', 'Travel and tour operator'] },
    { id: 'energy', label: 'Energy (hydro, solar, wind)', icon: 'zap', activities: ['Hydropower (run-of-river)', 'Hydropower (storage)', 'Solar farm', 'Transmission line'] },
    { id: 'manufacturing', label: 'Manufacturing and industry', icon: 'factory', activities: ['Cement', 'Steel', 'Pharmaceuticals', 'Textiles and garments'] },
    { id: 'agro', label: 'Agro and food processing', icon: 'wheat', activities: ['Fruit and vegetable processing', 'Dairy', 'Tea and coffee', 'Animal feed'] },
    { id: 'ict', label: 'ICT and digital', icon: 'cpu', activities: ['Data centre', 'Telecom services', 'IT-enabled services', 'Software development'] },
    { id: 'transport', label: 'Transport and logistics', icon: 'truck', activities: ['Expressway (PPP)', 'Dry port / ICD', 'Airport services', 'Urban transit'] },
    { id: 'health', label: 'Health and education', icon: 'hospital', activities: ['Hospital', 'Medical college', 'University campus'] },
    { id: 'mining', label: 'Mines and minerals', icon: 'pickaxe', activities: ['Limestone mining', 'Metal ore', 'Construction minerals'] },
    { id: 'urban', label: 'Urban infrastructure', icon: 'building-2', activities: ['Smart city', 'Water and sanitation', 'Solid waste management'] },
    { id: 'sez', label: 'Industrial parks and SEZs', icon: 'warehouse', activities: ['Special economic zone unit', 'Industrial park developer'] }
  ];

  O.data.PROVINCES = {
    Koshi: ['Morang', 'Sunsari', 'Jhapa', 'Ilam'], Madhesh: ['Parsa', 'Bara', 'Dhanusha'], Bagmati: ['Kathmandu', 'Lalitpur', 'Chitwan', 'Nuwakot', 'Makwanpur'],
    Gandaki: ['Kaski', 'Tanahun', 'Syangja', 'Mustang'], Lumbini: ['Rupandehi', 'Palpa', 'Dang', 'Banke'], Karnali: ['Surkhet', 'Jumla'], Sudurpashchim: ['Kailali', 'Kanchanpur']
  };

  /* ---------- Questions (one per card) ---------- */
  O.data.KYA_QUESTIONS = [
    { key: 'investorType', title: 'Who is investing?', type: 'options',
      options: [
        { v: 'foreign', label: 'Foreign investor', sub: '100% foreign-owned company', icon: 'globe' },
        { v: 'jv', label: 'Joint venture', sub: 'Foreign and Nepali partners together', icon: 'handshake' },
        { v: 'domestic', label: 'Nepali investor', sub: 'Owned by Nepali citizens or companies', icon: 'flag' }],
      explain: 'Foreign money in a project brings extra approvals: foreign investment approval under FITTA 2019 (Department of Industry), recording of the investment at Nepal Rastra Bank, and visas for foreign directors. A joint venture follows the foreign route for its foreign share.',
      faqs: [['Is there a minimum foreign investment?', 'Yes. The Department of Industry publishes a minimum amount per foreign investor; check the service page for the current figure.'],
        ['Can a foreign company own 100%?', 'In most sectors, yes. A short "negative list" of sectors is closed or restricted to foreign investment.'],
        ['What counts as a joint venture?', 'Any company with both foreign and Nepali shareholders.']] },
    { key: 'sector', title: 'Which sector is your project in?', type: 'sector',
      explain: 'The sector decides the sector regulator, licences and incentives. For example, a hotel needs a tourism licence; a hydropower project needs survey and generation licences from DoED.',
      faqs: [['My project fits two sectors — which one?', 'Choose the main activity that earns most of the revenue. An officer can add others later.'],
        ['Which sectors are priority sectors?', 'Energy, transport, tourism, agro-processing, ICT, health and education, SEZs and urban infrastructure (IBN Master Manual).']] },
    { key: 'activity', title: 'What exactly will the project do?', type: 'activity',
      explain: 'The activity narrows the licences. For tourism, a hotel or resort is licensed differently from a trekking agency.',
      faqs: [['I cannot find my activity', 'Choose the closest one and describe it later in the application form; the officer will confirm.']] },
    { key: 'size', title: 'How big is the project?', type: 'size',
      explain: 'Size decides who handles your case. The NSWIIF at Invest Nepal handles projects above NPR 6 billion and energy projects above 200 MW (SoP); smaller projects are handled by the Department of Industry\'s OSS. Foreign investment must be at least NPR 20 million per project (Department of Industry). Capacity also decides the environmental study: for hotels, 51–100 beds need an IEE and more than 100 beds an EIA (Environment Protection Rules 2077).',
      faqs: [['Why NPR 6 billion?', 'The Public-Private Partnership and Investment Act 2019 gives the Investment Board projects above this value.'],
        ['Is the amount final?', 'No. Use your best estimate; you can update it in the application.'], ['Is there a minimum foreign investment?', 'Yes — NPR 20 million per project, with no upper limit (Department of Industry).'], ['Do I need a residential visa?', 'A foreign investor bringing more than US$100,000 at one time may get a residential visa on the Department of Industry\'s recommendation. Most investors start with a business visa.']] },
    { key: 'location', title: 'Where will the project be?', type: 'location',
      explain: 'Location decides the local government, the land office and the district offices involved. Some areas (protected areas, border zones) need extra clearances.',
      faqs: [['I have not chosen a site yet', 'Choose the most likely province. The approval list will change little; time and land steps may change.']] },
    { key: 'land', title: 'How will you get the land?', type: 'options',
      options: [
        { v: 'own', label: 'Buy or already own', sub: 'Private land in the company name', icon: 'house' },
        { v: 'lease_private', label: 'Lease private land', sub: 'Lease deed registered at the Land Revenue Office', icon: 'file-pen-line' },
        { v: 'lease_govt', label: 'Lease government land', sub: 'Facilitated by Invest Nepal; Council of Ministers decision', icon: 'landmark' },
        { v: 'acquire', label: 'Land acquisition by government', sub: 'Under the Land Acquisition Act 2034', icon: 'map' }],
      explain: 'Land is often the longest step. Leasing government land goes through the Land Revenue Office, the ministry and the Council of Ministers (60–270 working days, Annex 5 of the NSWIIF SOP). Private land is faster but must be registered.',
      faqs: [['Can a foreign company own land?', 'Land for an approved industry can be held by the Nepali-registered company, subject to limits.'],
        ['How long does a lease take?', 'Government land: 60–270 working days. Private lease deed registration: a few days at the Land Revenue Office.']] },
    { key: 'env', title: 'Does the site involve any of these?', type: 'multi',
      options: [
        { v: 'forest', label: 'Forest land', sub: 'National or community forest', icon: 'trees' },
        { v: 'river', label: 'Close to a river or lake', sub: 'Within 100 m', icon: 'waves' },
        { v: 'protected', label: 'Protected area or buffer zone', sub: 'National park, conservation area', icon: 'shield' },
        { v: 'none', label: 'None of these', sub: '', icon: 'circle-check' }],
      explain: 'These triggers decide which environmental study you need — Brief Environmental Study (BES), Initial Environmental Examination (IEE) or full Environmental Impact Assessment (EIA) — and whether forest-land approval is needed.',
      faqs: [['What is the difference between IEE and EIA?', 'IEE is for medium projects (about 50 working days of review); EIA is for large or sensitive projects (about 180 working days) and includes a public hearing.']] },
    { key: 'staff', title: 'How many people will you employ?', type: 'staff',
      explain: 'Foreign staff need work permits from the Department of Labour and Occupational Safety and visas from the Department of Immigration. Nepali employment counts towards incentives.',
      faqs: [['How long does a work permit take?', 'About 10 working days through the NSWIIF, once documents are complete.']] },
    { key: 'trade', title: 'Will you import machinery or export products?', type: 'multi',
      options: [
        { v: 'import', label: 'Import machinery or equipment', sub: 'Duty concessions may apply', icon: 'ship' },
        { v: 'export', label: 'Export products or services', sub: '', icon: 'plane' },
        { v: 'none', label: 'Neither', sub: '', icon: 'circle-check' }],
      explain: 'Imported project machinery can get customs duty exemption from the Department of Customs. Exporters need an EXIM code.',
      faqs: [['Is machinery duty-free?', 'Many industries get concessional or zero duty on project machinery; the exemption certificate is applied for through the NSWIIF.']] },
    { key: 'fx', title: 'Will you need foreign exchange services?', type: 'multi',
      options: [
        { v: 'loan', label: 'Foreign loan', sub: 'Loan from a foreign bank or lender', icon: 'landmark' },
        { v: 'repat', label: 'Send profits home (repatriation)', sub: 'Dividends, royalties', icon: 'banknote' },
        { v: 'none', label: 'Not now', sub: '', icon: 'circle-check' }],
      explain: 'Nepal Rastra Bank approves foreign loans and repatriation. Recording your foreign investment at NRB at the start makes later repatriation simple.',
      faqs: [['Can I repatriate profits?', 'Yes. FITTA 2019 guarantees repatriation of dividends and sale proceeds after tax, with NRB approval.']] }
  ];

  /* ---------- Rules: if these answers, then this approval ---------- */
  function foreign(a) { return a.investorType === 'foreign' || a.investorType === 'jv'; }
  function has(arr, v) { return (arr || []).indexOf(v) > -1; }
  /* Hotel beds: entered, or 2 beds per room if only rooms are given (Environment Protection Rules 2077: 51–100 beds IEE, >100 beds EIA) */
  function beds(a) { return a.beds || (a.sector === 'tourism' && (a.capacityUnit || 'rooms') === 'rooms' ? (a.capacity || 0) * 2 : 0); }
  O.data.kyaBeds = beds;

  O.data.KYA_RULES = [
    { svc: 'OCR-REG',     mandatory: true,  trigger: 'investorType', when: function () { return true; },
      why: function () { return 'Every project needs a company registered in Nepal.'; } },
    { svc: 'IRD-PAN',     mandatory: true,  trigger: 'investorType', when: function () { return true; },
      why: function () { return 'Every company needs a Permanent Account Number (PAN); VAT registration is included because turnover will exceed the VAT threshold.'; } },
    { svc: 'DOI-FDI',     mandatory: true,  trigger: 'investorType', when: foreign,
      why: function (a) { return 'You said the project has ' + (a.investorType === 'jv' ? 'foreign partners (joint venture)' : 'foreign owners') + ', so foreign investment approval under FITTA 2019 is needed.'; } },
    { svc: 'NRB-FDI',     mandatory: true,  trigger: 'investorType', when: foreign,
      why: function () { return 'Foreign investment must be recorded at Nepal Rastra Bank when the money arrives. This also makes later repatriation possible.'; } },
    { svc: 'DOI-IND',     mandatory: true,  trigger: 'sector', when: function (a) { return a.sector && a.sector !== 'ict'; },
      why: function (a) { return 'Projects in the ' + ((O.data.SECTORS.find(function (s) { return s.id === a.sector; }) || {}).label || 'chosen') + ' sector register as an industry with the Department of Industry.'; } },
    { svc: 'LAND-LEASE',  mandatory: false, trigger: 'land', when: function (a) { return a.land === 'lease_private' || a.land === 'lease_govt'; },
      why: function (a) { return a.land === 'lease_govt' ? 'You plan to lease government land, which needs a Council of Ministers decision facilitated by Invest Nepal.' : 'You plan to lease land, so the lease deed must be registered at the Land Revenue Office.'; } },
    { svc: 'MOFE-IEE',    mandatory: false, trigger: 'size', when: function (a) { return a.sector === 'tourism' ? (beds(a) > 50 && beds(a) <= 100) || (beds(a) > 0 && beds(a) <= 25 && (has(a.env, 'forest') || has(a.env, 'protected'))) : (a.investment || 0) >= 6e9 || has(a.env, 'river'); },
      why: function (a) { return a.sector === 'tourism' ? 'A hotel or resort with ' + beds(a) + ' beds needs an Initial Environmental Examination (IEE) — 51 to 100 beds, or a small hotel in a forest or protected area (Environment Protection Rules 2077). For hotels the IEE is approved by the tourism line ministry.' : 'Your project size or location requires an Initial Environmental Examination (IEE).'; } },
    { svc: 'MOFE-EIA',    mandatory: false, trigger: 'size', when: function (a) { return a.sector === 'tourism' && beds(a) > 100; },
      why: function (a) { return 'A hotel or resort with ' + beds(a) + ' beds (more than 100) needs a full Environmental Impact Assessment (EIA), approved by the Ministry of Forests and Environment (Environment Protection Rules 2077).'; } },
    { svc: 'MOFE-FOREST', mandatory: false, trigger: 'env', when: function (a) { return has(a.env, 'forest'); },
      why: function () { return 'You said the site involves forest land, which needs approval for use of national forest land.'; } },
    { svc: 'DOED-SURVEY', mandatory: true,  trigger: 'activity', when: function (a) { return a.sector === 'energy' && /hydro/i.test(a.activity || ''); },
      why: function () { return 'Hydropower projects need a survey licence from DoED before studies start.'; } },
    { svc: 'DOED-GEN',    mandatory: true,  trigger: 'activity', when: function (a) { return a.sector === 'energy'; },
      why: function () { return 'Power generation needs a generation licence from DoED.'; } },
    { svc: 'DOC-EXEMPT',  mandatory: false, trigger: 'trade', when: function (a) { return has(a.trade, 'import'); },
      why: function () { return 'You will import machinery, which can be exempt from customs duty.'; } },
    { svc: 'NEA-PERM',    mandatory: true,  trigger: 'location', when: function (a) { return a.sector !== 'ict'; },
      why: function () { return 'The site needs a power connection from the Nepal Electricity Authority.'; } },
    { svc: 'DOLOS-WP',    mandatory: false, trigger: 'staff', when: function (a) { return (a.foreignStaff || 0) > 0; },
      why: function (a) { return 'You plan ' + a.foreignStaff + ' foreign staff, who each need a work permit.'; } },
    { svc: 'IMM-BIZ',     mandatory: false, trigger: 'investorType', when: foreign,
      why: function () { return 'Foreign directors and investors need a business visa to stay and work on the project.'; } },
    { svc: 'NRB-LOAN',    mandatory: false, trigger: 'fx', when: function (a) { return has(a.fx, 'loan'); },
      why: function () { return 'A foreign loan needs prior consent from Nepal Rastra Bank.'; } },
    { svc: 'DOT-HOTEL',   mandatory: true,  trigger: 'activity', when: function (a) { return a.sector === 'tourism' && /hotel|resort/i.test(a.activity || ''); },
      why: function () { return 'A hotel or resort needs a tourism (hotel) licence before it opens.'; } },
    { svc: 'NTA-LIC',     mandatory: true,  trigger: 'activity', when: function (a) { return a.sector === 'ict' && /telecom/i.test(a.activity || ''); },
      why: function () { return 'Telecom services need a licence from the Nepal Telecommunications Authority.'; } }
  ];

  /* Order of approvals (dependencies) — used for "opens after X is approved" */
  O.data.KYA_DEPENDS = {
    'IRD-PAN': ['OCR-REG'], 'DOI-FDI': ['OCR-REG'], 'NRB-FDI': ['DOI-FDI'], 'DOI-IND': ['OCR-REG', 'IRD-PAN'],
    'MOFE-IEE': ['LAND-LEASE'], 'DOC-EXEMPT': ['DOI-IND'], 'NEA-PERM': ['LAND-LEASE'], 'DOLOS-WP': ['DOI-IND'],
    'IMM-BIZ': ['DOI-FDI'], 'DOT-HOTEL': ['DOI-IND', 'MOFE-IEE', 'MOFE-EIA'], 'MOFE-EIA': ['LAND-LEASE'], 'DOED-GEN': ['DOED-SURVEY'], 'NRB-LOAN': ['NRB-FDI']
  };

  /* Sample answers used by the demo ("Fill journey A answers") and the free-text reader */
  O.data.KYA_SAMPLE = {
    investorType: 'jv', sector: 'tourism', activity: 'Hotel or resort', investment: 7200000000, capacity: 60, capacityUnit: 'rooms', beds: 120,
    province: 'Gandaki', district: 'Kaski', municipality: 'Pokhara Metropolitan City', land: 'lease_private', env: ['none'],
    staff: 140, foreignStaff: 4, trade: ['import'], fx: ['repat']
  };
})(window.OSSC);
