/* =====================================================================
   Participating agencies (PPPIR 2020 Rule 46; study Table 3; findings deck S12/S15)
   tier: digital | semi | paper  → integration model shown in admin monitor
   ===================================================================== */
(function (O) {
  'use strict';
  O.data = O.data || {};

  O.data.TIERS = {
    digital: { label: 'Fully digital',   model: 'System-to-system integration (API)', chip: 'ok' },
    semi:    { label: 'Semi-digital',    model: 'Hybrid: data exchange + OSSC workflow', chip: 'warn' },
    paper:   { label: 'Paper-based',     model: 'OSSC agency workspace (document-based coordination)', chip: 'idle' }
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

  O.agency = function (id) { return O.data.agencies.find(function (a) { return a.id === id; }) || { id: id, short: id, name: id }; };
})(window.OSSC);
