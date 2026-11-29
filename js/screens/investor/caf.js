/* =====================================================================
   M7 Common Application Form (CAF) + M8 Payments — journey A steps 5–6
   M7-01 Choose services (bundle) → M7-02 wizard (M7-03 prefilled fields,
   M7-04 service annexes, M7-05 documents, M7-06 review, M7-07 declaration)
   → M8-01 fee summary → M8-02 payment method → M8-03 status → M8-04
   e-receipt → M7-08 submission confirmation.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var INV = ['investor'];

  /* Documents each service needs in the CAF (type → shared across services) */
  var CAF_DOCS = {
    'OCR-REG': [['moa', 'Memorandum and Articles of Association (draft)'], ['passport', 'Passports / IDs of promoters'], ['board-resolution', 'Promoters\' consent to incorporate']],
    'DOI-FDI': [['jv-agreement', 'Joint venture (shareholders\') agreement'], ['passport', 'Passports of foreign investors'], ['financials', 'Financial Credibility Certificate (FCC) of the foreign investor']],
    'IRD-PAN': [['moa', 'Memorandum and Articles of Association'], ['passport', 'Passports / IDs of directors']],
    'NRB-FDI': [['jv-agreement', 'Share purchase / JV agreement'], ['financials', 'SWIFT inflow message']],
    'DOI-IND': [['moa', 'Memorandum and Articles of Association'], ['lease-deed', 'Land ownership or lease deed'], ['project-report', 'Detailed project report']]
  };
  function docsFor(svc) { return CAF_DOCS[svc] || (O.service(svc).docs || []).slice(0, 3).map(function (n) { return ['other', n]; }); }
  var DOC_LABEL = { 'moa': 'Memorandum and Articles of Association', 'passport': 'Passport of director / promoter', 'board-resolution': 'Promoters\' consent / board resolution', 'jv-agreement': 'Joint venture (shareholders\') agreement', 'financials': 'Bank certificate of foreign investor', 'lease-deed': 'Land lease deed', 'project-report': 'Detailed project report', 'other': 'Supporting document' };

  /* ---------- Sections and fields ---------- */
  var STEPS = [
    { key: 'applicant', label: 'Applicant' }, { key: 'business', label: 'Business' }, { key: 'ownership', label: 'Ownership' }, { key: 'project', label: 'Project' },
    { key: 'location', label: 'Location and land' }, { key: 'environment', label: 'Environment' }, { key: 'employment', label: 'Employment' }, { key: 'finance', label: 'Finance' },
    { key: 'annexes', label: 'Service annexes' }, { key: 'documents', label: 'Documents' }, { key: 'review', label: 'Review and check' }, { key: 'declaration', label: 'Declaration and sign' }];

  function prefill(s, d) {
    var u = O.persona() || {}, b = s.businesses.find(function (x) { return x.id === d.businessId; }) || {}, p = b.profile || {};
    var k = (s.session.kyaDraft || {}).answers || {};
    var plan = E().planFor(s, u); if (plan) k = Object.assign({}, plan.answers, k);
    var fdiUsd = Math.round((b.investment || 0) * (b.foreignShare || 0) / 100 / 133 / 1e5) / 10;
    return {
      applicantName: [u.name, 'e-KYC'], applicantRole: ['Director', 'account'], idType: [u.nationality === 'Nepali' ? 'National ID' : 'Passport', 'e-KYC'], idNumber: [u.passport || 'NIN-482-119-334', 'e-KYC'],
      email: [u.email, 'account'], mobile: [u.mobile, 'account'],
      nameEn: [b.name, 'business profile'], nameNe: [b.nameNe, 'business profile'], legalForm: [p.legalForm || 'Private limited company', 'business profile'],
      companyNo: [b.companyNo || 'Will be issued by OCR', b.companyNo ? 'company register' : 'system'], pan: [b.pan || 'Will be issued by IRD', b.pan ? 'IRD' : 'system'],
      address: [[b.location && b.location.municipality, b.location && b.location.district].filter(Boolean).join(', '), 'business profile'],
      fdiAmount: [fdiUsd ? String(fdiUsd) : '', 'Know Your Approvals'], fdiCurrency: ['USD million', null],
      sector: [((O.data.SECTORS.find(function (x) { return x.id === (k.sector || b.sector); })) || {}).label, 'Know Your Approvals'], activity: [k.activity || b.activity, 'Know Your Approvals'],
      products: [p.products, 'business profile'], capacity: [k.capacity ? k.capacity + ' ' + (k.capacityUnit || '') : p.capacity, 'Know Your Approvals'],
      investment: [O.fmt.npr(k.investment || b.investment), 'Know Your Approvals'], startDate: ['2027-04-01', null], phases: ['Single phase', null],
      province: [k.province || (b.location || {}).province, 'Know Your Approvals'], district: [k.district || (b.location || {}).district, 'Know Your Approvals'], municipality: [k.municipality || (b.location || {}).municipality, 'Know Your Approvals'],
      ward: [String((b.location || {}).ward || ''), 'business profile'], parcels: ['', null], landType: [{ own: 'Owned', lease_private: 'Lease (private land)', lease_govt: 'Lease (government land)', acquire: 'Acquisition' }[k.land] || '', 'Know Your Approvals'], landArea: ['', null],
      forest: [(k.env || []).indexOf('forest') > -1 ? 'Yes' : 'No', 'Know Your Approvals'], river: [(k.env || []).indexOf('river') > -1 ? 'Within 100 m' : 'More than 100 m', 'Know Your Approvals'],
      study: [(k.sector === 'tourism' && k.capacity >= 50) ? 'Initial Environmental Examination (IEE)' : 'Brief Environmental Study (BES)', 'Know Your Approvals'],
      jobsNepali: [String(p.employees ? p.employees.nepali : (k.staff || 0) - (k.foreignStaff || 0)), 'Know Your Approvals'], jobsForeign: [String(p.employees ? p.employees.foreign : k.foreignStaff || 0), 'Know Your Approvals'],
      equityPct: ['35', null], loanPct: ['65', null], foreignLoan: [(k.fx || []).indexOf('loan') > -1 ? 'Yes' : 'No', 'Know Your Approvals'], fxNeeds: [(k.fx || []).indexOf('repat') > -1 ? 'Repatriation of dividends' : 'None', 'Know Your Approvals'],
      nameOpt1: [b.name, 'business profile'], nameOpt2: [(b.name || '').replace('Resorts', 'Resort & Spa'), null], objectives: ['To establish and operate a hotel, resort and related tourism services', null],
      authCap: [p.authorisedCapital ? O.fmt.npr(p.authorisedCapital) : '', 'business profile'], issuedCap: [p.authorisedCapital ? O.fmt.npr(p.authorisedCapital * 0.8) : '', null],
      fdiInvestor: [p.shareholders && p.shareholders[0] ? p.shareholders[0].name + ' (' + p.shareholders[0].nationality + ')' : '', 'business profile'], fdiMode: ['Cash through banking channel', null],
      turnover: ['NPR 1.2 billion (year 3)', null], vat: ['Yes — VAT registration needed', 'Know Your Approvals']
    };
  }

  var FIELDS = {
    applicant: [['applicantName', 'Full name', 1], ['applicantRole', 'Role in the business', 1], ['idType', 'ID type', 1, 'lock'], ['idNumber', 'ID number', 1, 'lock'], ['email', 'Email', 1], ['mobile', 'Mobile', 1]],
    business: [['nameEn', 'Business name (English)', 1], ['nameNe', 'Business name (Nepali)', 1], ['legalForm', 'Legal form', 1], ['companyNo', 'Company registration number', 0, 'lock'], ['pan', 'PAN', 0, 'lock'], ['address', 'Registered address', 1]],
    project: [['sector', 'Sector', 1], ['activity', 'Activity', 1], ['products', 'Products or services', 1], ['capacity', 'Capacity', 1], ['investment', 'Total investment', 1], ['startDate', 'Planned start of construction', 1, 'date'], ['phases', 'Phases', 0]],
    location: [['province', 'Province', 1], ['district', 'District', 1], ['municipality', 'Municipality', 1], ['ward', 'Ward', 1], ['landType', 'Land: own or lease', 1], ['parcels', 'Land parcel (kitta) numbers', 1], ['landArea', 'Area (ropani)', 1]],
    environment: [['forest', 'Uses forest land?', 1], ['river', 'Distance to river or protected area', 1], ['study', 'Environmental study needed', 1, 'lock']],
    employment: [['jobsNepali', 'Jobs planned — Nepali', 1], ['jobsForeign', 'Jobs planned — foreign', 1]],
    finance: [['equityPct', 'Equity share of financing (%)', 1], ['loanPct', 'Loan share of financing (%)', 1], ['foreignLoan', 'Foreign loan?', 1], ['fxNeeds', 'Foreign exchange needs', 0]]
  };
  var ANNEX = {
    'OCR-REG': { title: 'Company registration annex (OCR)', fields: [['nameOpt1', 'Proposed name — option 1', 1], ['nameOpt2', 'Proposed name — option 2', 0], ['objectives', 'Main objectives', 1], ['authCap', 'Authorised capital', 1], ['issuedCap', 'Issued capital', 1]] },
    'DOI-FDI': { title: 'Foreign investment annex (DoI, FITTA)', fields: [['fdiInvestor', 'Foreign investor', 1], ['fdiAmount', 'Foreign investment amount (USD million)', 1], ['fdiMode', 'Mode of investment', 1]] },
    'IRD-PAN': { title: 'PAN / VAT annex (IRD)', fields: [['turnover', 'Estimated annual turnover', 1], ['vat', 'VAT registration', 1]] }
  };

  function val(d, pf, key) { return d.data[key] != null ? d.data[key] : (pf[key] ? pf[key][0] : ''); }
  function field(d, pf, f) {
    var key = f[0], v = val(d, pf, key), src = pf[key] && pf[key][1] && d.data[key] == null ? pf[key][1] : null, lock = f[3] === 'lock';
    return '<div class="field"><label>' + esc(f[1]) + (f[2] ? ' <span class="req">*</span>' : '') + (src ? ' ' + ui.sourceTag(src) : '') + '</label>' +
      '<input class="input' + (lock ? ' locked' : '') + (f[2] && !v ? ' invalid' : '') + '" data-k="' + key + '" value="' + esc(v) + '"' + (lock ? ' readonly' : '') + (f[3] === 'date' ? ' type="date"' : '') + '>' +
      (lock ? '<span class="help">' + icon('lock', 'ic-sm') + ' From an agency system — cannot be edited here</span>' : f[2] && !v ? '<span class="err">' + icon('circle-alert', 'ic-sm') + ' Required</span>' : '') + '</div>';
  }

  /* Missing items for review */
  function problems(s, d) {
    var pf = prefill(s, d), out = [];
    Object.keys(FIELDS).forEach(function (st) { FIELDS[st].forEach(function (f) { if (f[2] && !val(d, pf, f[0])) out.push({ step: st, text: f[1] + ' is empty' }); }); });
    d.services.forEach(function (svc) { if (ANNEX[svc]) ANNEX[svc].fields.forEach(function (f) { if (f[2] && !val(d, pf, f[0])) out.push({ step: 'annexes', text: ANNEX[svc].title + ': ' + f[1] + ' is empty' }); }); });
    neededTypes(d).forEach(function (t) { if (!d.docs['type:' + t]) out.push({ step: 'documents', text: DOC_LABEL[t] + ' not attached' }); });
    return out;
  }
  function neededTypes(d) {
    var types = [];
    d.services.forEach(function (svc) { docsFor(svc).forEach(function (x) { if (types.indexOf(x[0]) === -1) types.push(x[0]); }); });
    return types;
  }

  /* ---------------- M7-01 Choose services ---------------- */
  O.screen({
    id: 'M7-01', route: '/M7-01', area: 'investor', roles: INV, title: 'Apply — choose services', keep: true,
    render: function (ctx) {
      var s = ctx.state, u = ctx.persona, b = O.business();
      var plan = E().planFor(s, u);
      var sel = (ctx.query.services || ctx.query.add || '').split(',').filter(Boolean);
      if (!sel.length && plan) sel = plan.items.filter(function (i) { return E().planItemStatus(s, plan, i).state === 'ready'; }).slice(0, 3).map(function (i) { return i.svc; });
      var f = E().fees(sel);
      var approved = function (id) { return s.applications.some(function (a) { return a.businessId === b.id && a.serviceId === id && a.status === 'approved'; }); };
      var blocked = sel.filter(function (id) { return (O.data.KYA_DEPENDS[id] || []).some(function (dep) { return sel.indexOf(dep) === -1 && !approved(dep); }); });
      var agencies = sel.map(function (id) { return O.service(id).agency; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      var maxDays = sel.reduce(function (m, id) { return Math.max(m, O.service(id).standard); }, 0);
      var addable = (plan ? plan.items.map(function (i) { return i.svc; }) : O.data.services.map(function (x) { return x.id; })).filter(function (id) { return sel.indexOf(id) === -1; });
      var kycWarn = u.kyc !== 'verified' ? ui.alert('warn', 'Identity verification pending', 'You can prepare and save this application, but you can submit only after your identity is verified. <a href="#/M4-02">Verify now</a>') : '';
      return O.shell.wsHead('Apply for services', 'One form for one or many services. You fill it once; each agency receives only what it needs.', null, [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Apply' }]) + kycWarn +
        '<div class="grid mt-4" style="grid-template-columns:minmax(0,1.6fr) minmax(300px,1fr);align-items:start"><div class="card"><div class="card-head"><h3>Services in this application</h3>' + (ctx.query.plan ? ui.sourceTag('your KYA plan') : '') + '</div><div class="card-body col gap-2">' +
        (sel.length ? sel.map(function (id) {
          var svc = O.service(id), ag = O.agency(svc.agency), bl = blocked.indexOf(id) > -1;
          return '<div class="bundle-row' + (bl ? ' blocked' : '') + '"><span class="t-icon" style="width:38px;height:38px">' + icon('file-check') + '</span><div class="grow"><b>' + esc(svc.name) + '</b><div class="text-sm text-2">' + esc(ag.name) + ' · ' + esc(svc.slaText) + '</div>' +
            (bl ? '<div class="text-xs" style="color:var(--warn)">' + icon('lock', 'ic-sm') + ' Opens after ' + (O.data.KYA_DEPENDS[id] || []).map(function (x) { return O.service(x).name; }).join(', ') + ' is approved</div>' : '') + '</div>' +
            '<span class="text-sm nowrap">' + (svc.fee == null ? 'Fee TBC' : 'NPR ' + O.fmt.num(E().feeNpr(svc))) + '</span><button class="btn-icon" data-remove="' + id + '" title="Remove">' + icon('x') + '</button></div>';
        }).join('') : ui.empty({ icon: 'list-plus', title: 'No services chosen', text: 'Add services from your plan or the catalogue.' })) +
        '<div class="row gap-2 mt-2"><select class="select" data-add style="max-width:420px"><option value="">+ Add a service…</option>' + addable.map(function (id) { var x = O.service(id); return '<option value="' + id + '">' + esc(x.name + ' (' + O.agency(x.agency).short + ')') + '</option>'; }).join('') + '</select>' +
        '<a class="btn btn-ghost" href="#/M1-03">Browse catalogue</a></div></div></div>' +
        '<div class="card card-pad bundle-sum"><h4>' + icon('package') + ' Bundle summary</h4><dl class="kv"><dt>Services</dt><dd>' + sel.length + '</dd><dt>Agencies receiving</dt><dd>' + agencies.map(function (a) { return O.agency(a).short; }).join(', ') + '</dd>' +
          '<dt>Longest time standard</dt><dd>' + maxDays + ' working days (agencies work in parallel)</dd><dt>Combined fees</dt><dd><b>NPR ' + O.fmt.num(f.total) + '</b></dd></dl>' +
          '<button class="btn btn-primary btn-block btn-lg mt-4" data-start' + (sel.length && !blocked.length ? '' : ' disabled') + '>' + icon('square-pen') + 'Fill in the form</button>' +
          (blocked.length ? '<p class="text-xs mt-2" style="color:var(--warn)">Remove the locked services, or add the services they depend on.</p>' : '') +
          '<p class="text-xs text-muted mt-2 mb-0">' + icon('info', 'ic-sm') + ' You will see each agency\'s part before you submit.</p></div></div>';
    },
    mount: function (ctx, root) {
      var sel = O.$$('[data-remove]', root).map(function (b) { return b.getAttribute('data-remove'); });
      function go(list) { O.go('/M7-01?' + (ctx.query.plan ? 'plan=1&' : '') + 'services=' + list.join(',')); }
      O.on(root, 'click', '[data-remove]', function (e, el) { go(sel.filter(function (x) { return x !== el.getAttribute('data-remove'); })); });
      O.$('[data-add]', root).addEventListener('change', function (e) { if (e.target.value) go(sel.concat([e.target.value])); });
      O.on(root, 'click', '[data-start]', function () {
        var d;
        O.store.update(function (s) { d = E().newDraft(s, s.session.businessId, sel, ctx.query.plan ? 'kya' : 'catalogue'); }, { action: 'CAF draft created', detail: sel.join(', ') });
        O.go('/M7-02/' + d.id);
      });
    }
  });

  /* ---------------- M7-02 … M7-07 Wizard ---------------- */
  var saveTimer = null;
  function wizard(ctx, forcedStep) {
    var s = ctx.state, id = ctx.params.id || ctx.params.rest || ((s.drafts || []).filter(function (x) { return x.status === 'draft'; }).pop() || {}).id;
    var d = E().draft(s, id);
    if (!d) return ui.empty({ icon: 'file-question', title: 'No application form open', text: 'Start by choosing services.', action: '<a class="btn btn-primary" href="#/M7-01">Choose services</a>' });
    if (d.status === 'submitted') return ui.empty({ icon: 'circle-check', title: 'This application has been submitted', action: '<a class="btn btn-primary" href="#/M7-08/' + d.id + '">See confirmation</a>' });
    var step = forcedStep || ctx.query.step || d.step || 'applicant';
    var idx = STEPS.findIndex(function (x) { return x.key === step; });
    var pf = prefill(s, d), probs = problems(s, d);
    var stepper = ui.stepper(STEPS.map(function (x, i) {
      var bad = probs.some(function (p) { return p.step === x.key; });
      return { label: x.label, state: x.key === step ? 'current' : (bad && i < idx ? 'error' : i < idx ? 'done' : ''), href: '#/M7-02/' + d.id + '?step=' + x.key };
    }));
    var body = '';
    if (FIELDS[step]) body = '<div class="grid grid-2">' + FIELDS[step].map(function (f) { return field(d, pf, f); }).join('') + '</div>';
    if (step === 'ownership') {
      var sh = (d.data.shareholders) || ((O.business() || {}).profile || {}).shareholders || [];
      body = '<h4>Shareholders ' + ui.sourceTag('business profile') + '</h4><div class="repeat">' + sh.map(function (r, i) {
        return '<div class="grid" style="grid-template-columns:2fr 1fr 110px 40px;gap:10px;align-items:end"><div class="field mb-0"><label>Name</label><input class="input" data-sh="' + i + ':name" value="' + esc(r.name) + '"></div><div class="field mb-0"><label>Nationality</label><input class="input" data-sh="' + i + ':nationality" value="' + esc(r.nationality) + '"></div><div class="field mb-0"><label>Share %</label><input class="input" type="number" data-sh="' + i + ':share" value="' + r.share + '"></div><button class="btn-icon" data-sh-del="' + i + '" title="Remove">' + icon('trash-2') + '</button></div>';
      }).join('') + '</div><button class="btn btn-ghost btn-sm mt-2" data-sh-add>' + icon('plus', 'ic-sm') + 'Add shareholder</button>' +
        '<p class="text-sm mt-4 ' + (sh.reduce(function (n, r) { return n + (+r.share || 0); }, 0) === 100 ? 'text-muted' : '') + '" style="' + (sh.reduce(function (n, r) { return n + (+r.share || 0); }, 0) === 100 ? '' : 'color:var(--bad)') + '">Total: ' + sh.reduce(function (n, r) { return n + (+r.share || 0); }, 0) + '% (must be 100%)</p>' +
        '<div class="grid grid-2 mt-4">' + field(d, pf, ['fdiAmount', 'Foreign investment amount (USD million)', 1]) + field(d, pf, ['fdiCurrency', 'Currency', 0]) + '</div>';
    }
    if (step === 'location') body += '<div class="map-pin">' + icon('map-pin', 'ic-lg') + '<span>Pin: ' + esc(val(d, pf, 'municipality')) + ', Ward ' + esc(val(d, pf, 'ward')) + ' · 28.2096° N, 83.9856° E <span class="text-xs text-muted">(map picker — demo)</span></span></div>';
    if (step === 'annexes') body = d.services.map(function (svc) {
      if (!ANNEX[svc]) return '<div class="annex"><h4>' + esc(O.service(svc).name) + '</h4><p class="text-sm text-muted mb-0">No extra questions for this service.</p></div>';
      return '<div class="annex"><h4>' + icon('file-plus-2', 'ic-sm') + ' ' + esc(ANNEX[svc].title) + '</h4><p class="text-xs text-muted">Shown because you chose ' + esc(O.service(svc).name) + '.</p><div class="grid grid-2">' + ANNEX[svc].fields.map(function (f) { return field(d, pf, f); }).join('') + '</div></div>';
    }).join('');
    if (step === 'documents') {
      var docs = O.engine.docsFor(s, d.businessId);
      body = '<p class="text-2">Each document is needed once, even if several services ask for it. Pick it from your Entity Locker or upload it now.</p>' +
        neededTypes(d).map(function (t) {
          var users = d.services.filter(function (svc) { return docsFor(svc).some(function (x) { return x[0] === t; }); });
          var chosen = d.docs['type:' + t], cand = docs.filter(function (x) { return x.type === t; });
          return '<div class="doc-req' + (chosen ? ' ok' : '') + '"><span class="dr-ic">' + icon(chosen ? 'circle-check' : 'file-up') + '</span><div class="grow"><b>' + esc(DOC_LABEL[t]) + '</b><div class="text-xs text-muted">Needed by: ' + users.map(function (x) { return O.agency(O.service(x).agency).short; }).join(', ') + (users.length > 1 ? ' — one upload serves all' : '') + '</div></div>' +
            '<select class="select" data-docpick="' + t + '" style="max-width:280px"><option value="">' + (cand.length ? 'Choose from locker…' : 'Nothing in locker yet') + '</option>' + cand.map(function (x) { return '<option value="' + x.id + '"' + (chosen === x.id ? ' selected' : '') + '>' + esc(x.title + ' · ' + x.number) + '</option>'; }).join('') + '</select>' +
            '<button class="btn btn-secondary btn-sm" data-upload="' + t + '">' + icon('upload', 'ic-sm') + 'Upload</button></div>';
        }).join('') + '<button class="link-btn text-sm mt-4" data-upload-all>' + icon('wand-sparkles', 'ic-sm') + 'Upload all sample documents (demo)</button>';
    }
    if (step === 'review') {
      var byAgency = {};
      d.services.forEach(function (svc) { var a = O.service(svc).agency; (byAgency[a] = byAgency[a] || []).push(svc); });
      body = (probs.length ? ui.alert('warn', probs.length + ' item(s) to fix before you can submit', '') + '<ul class="fix-list">' + probs.map(function (p) { return '<li><a href="#/M7-02/' + d.id + '?step=' + p.step + '">' + icon('circle-alert', 'ic-sm') + esc(p.text) + '</a></li>'; }).join('') + '</ul>' : ui.alert('ok', 'Everything needed is filled in', 'Check the summary and what each agency will receive.')) +
        '<h4 class="mt-5">Summary</h4><div class="grid grid-2">' + ['applicant', 'business', 'project', 'location', 'employment', 'finance'].map(function (st) {
          return '<div class="card card-pad" style="box-shadow:none"><div class="row row-between"><b>' + esc(STEPS.find(function (x) { return x.key === st; }).label) + '</b><a class="text-xs" href="#/M7-02/' + d.id + '?step=' + st + '">Edit</a></div><dl class="kv mt-2">' + FIELDS[st].slice(0, 4).map(function (f) { return '<dt>' + esc(f[1]) + '</dt><dd>' + esc(val(d, pf, f[0]) || '—') + '</dd>'; }).join('') + '</dl></div>';
        }).join('') + '</div>' +
        '<h4 class="mt-5">What each agency will receive</h4><div class="grid grid-3">' + Object.keys(byAgency).map(function (a) {
          var types = []; byAgency[a].forEach(function (svc) { docsFor(svc).forEach(function (x) { if (types.indexOf(x[0]) === -1) types.push(x[0]); }); });
          return '<div class="card card-pad" style="box-shadow:none;border-top:3px solid var(--blue-600)"><b>' + esc(O.agency(a).name) + '</b><p class="text-sm text-2 mt-2 mb-2">' + byAgency[a].map(function (x) { return esc(O.service(x).name); }).join(', ') + '</p>' +
            '<div class="text-xs text-muted">Sections: Applicant, Business, Project' + (a === 'DOI' ? ', Ownership, Finance, FDI annex' : a === 'OCR' ? ', Ownership, Company annex' : ', PAN/VAT annex') + '</div><div class="text-xs text-muted mt-2">Documents: ' + types.map(function (t) { return DOC_LABEL[t]; }).join('; ') + '</div></div>';
        }).join('') + '</div>';
    }
    if (step === 'declaration') {
      var u = O.persona(), f = E().fees(d.services);
      body = '<div class="declaration"><p>I, <b>' + esc(val(d, pf, 'applicantName')) + '</b>, declare that the information in this application and the attached documents is true and complete. I understand that false information may lead to rejection or cancellation under the prevailing law, and I consent to the OSSC sharing this application with the agencies listed for the purpose of processing it.</p></div>' +
        '<label class="check mt-4"><input type="checkbox" data-agree' + (d.signed ? ' checked' : '') + '><span>I agree to the declaration above.</span></label>' +
        '<div class="grid grid-2 mt-4"><button class="btn btn-secondary" data-sign="otp"' + (d.signed ? ' disabled' : '') + '>' + icon('smartphone') + 'Sign with OTP</button><button class="btn btn-secondary" data-sign="esign"' + (d.signed ? ' disabled' : '') + '>' + icon('signature') + 'Sign with digital signature</button></div>' +
        (d.signed ? '<div class="mt-4">' + ui.alert('ok', 'Signed', 'Signed by ' + esc(u.name) + ' on ' + O.fmt.dateTime(d.signed) + '.') + '</div>' : '') +
        '<div class="card card-pad mt-4" style="box-shadow:none"><div class="row row-between"><b>Total to pay</b><b class="text-lg">NPR ' + O.fmt.num(f.total) + '</b></div><p class="text-xs text-muted mb-0">One payment; the money is split to each agency automatically.</p></div>' +
        (u.kyc !== 'verified' ? '<div class="mt-4">' + ui.alert('warn', 'You cannot submit yet', 'Your identity verification is pending. <a href="#/M4-02">Verify now</a>') + '</div>' : '');
    }
    var help = { applicant: 'These details come from your verified account (e-KYC). Change them in Account and security.', business: 'Fields from agency systems are locked. Until the company is registered, the number shows "Will be issued".', ownership: 'List every shareholder. Foreign investment must match the joint venture agreement.', project: 'Use the same capacity and investment as in your project report — officers check that documents agree.', location: 'Parcel numbers are on the land ownership certificate or lease deed (lalpurja).', environment: 'The study type comes from your Know Your Approvals answers.', employment: 'Foreign staff numbers decide how many work permits you will need.', finance: 'Foreign loans need prior consent from Nepal Rastra Bank.', annexes: 'Only the questions for the services you chose are shown.', documents: 'Documents are attached by reference to your Entity Locker — agencies see the same verified copy.', review: 'Fix the items listed, then continue to sign.', declaration: 'Signing locks the form. You then pay all fees in one payment.' }[step];
    return O.shell.wsHead('Common Application Form', d.services.map(function (x) { return esc(O.service(x).name); }).join(' · '), '<span class="autosave" data-autosave>' + icon('circle-check', 'ic-sm') + ' Saved ' + timeAgo(d.savedAt) + '</span><a class="btn btn-ghost" href="#/M9-01">Save and exit</a>', [{ label: 'Apply', href: '#/M7-01' }, { label: d.id }]) +
      '<div class="caf"><aside class="card card-pad caf-steps">' + stepper + '</aside>' +
      '<section class="card"><div class="card-head"><h3>' + (idx + 1) + '. ' + esc(STEPS[idx].label) + '</h3><span class="text-sm text-muted">Step ' + (idx + 1) + ' of ' + STEPS.length + '</span></div><div class="card-body" data-form>' + body + '</div>' +
      '<div class="card-foot row row-between"><a class="btn btn-ghost' + (idx === 0 ? ' disabled' : '') + '" href="#/M7-02/' + d.id + '?step=' + (STEPS[idx - 1] || STEPS[0]).key + '">' + icon('arrow-left') + 'Back</a>' +
      (step === 'declaration' ? '<button class="btn btn-primary" data-topay' + (d.signed && !probs.length && O.persona().kyc === 'verified' ? '' : ' disabled') + '>' + icon('credit-card') + 'Continue to payment</button>' : '<a class="btn btn-primary" href="#/M7-02/' + d.id + '?step=' + STEPS[idx + 1].key + '">Save and continue' + icon('arrow-right') + '</a>') + '</div></section>' +
      '<aside class="col gap-4 caf-help"><div class="help-panel"><h5>' + icon('lightbulb') + ' Guidance</h5><p class="text-sm mb-0">' + esc(help) + '</p></div>' +
      '<div class="card card-pad text-sm"><b>' + icon('scale', 'ic-sm') + ' Legal basis</b><p class="mb-0 mt-2">' + d.services.map(function (x) { return esc(O.service(x).legal || O.agency(O.service(x).agency).name + ' procedures'); }).join('<br>') + '</p></div>' +
      '<div class="card card-pad text-sm"><button class="btn btn-secondary btn-block btn-sm" data-ask>' + icon('bot', 'ic-sm') + 'Ask the assistant</button><button class="btn btn-ghost btn-block btn-sm mt-2" data-talk>' + icon('headset', 'ic-sm') + 'Talk to an officer</button></div></aside></div>';
  }
  function timeAgo(ts) {
    var sec = Math.max(1, Math.round((Date.now() - (wizard.lastSave || Date.now())) / 1000));
    return ts ? (sec < 60 ? sec + ' seconds ago' : Math.round(sec / 60) + ' min ago') : 'just now';
  }

  function wizardMount(ctx, root) {
    var s = ctx.state, id = ctx.params.id || ctx.params.rest || ((s.drafts || []).filter(function (x) { return x.status === 'draft'; }).pop() || {}).id;
    var d = E().draft(s, id); if (!d) return;
    var step = ctx.query.step || 'applicant';
    if (d.step !== step) O.store.update(function (st) { E().draft(st, id).step = step; });
    function save(fn) {
      O.store.update(function (st) { var x = E().draft(st, id); fn(x); x.savedAt = O.store.now(); });
      wizard.lastSave = Date.now();
      var a = O.$('[data-autosave]', root); if (a) a.innerHTML = icon('circle-check', 'ic-sm') + ' Saved just now';
    }
    O.$$('[data-k]', root).forEach(function (el) { el.addEventListener('input', O.debounce(function () { save(function (x) { x.data[el.getAttribute('data-k')] = el.value; }); el.classList.remove('invalid'); }, 400)); });
    O.$$('[data-sh]', root).forEach(function (el) { el.addEventListener('change', function () {
      var p = el.getAttribute('data-sh').split(':');
      save(function (x) { x.data.shareholders = x.data.shareholders || O.clone(((O.business() || {}).profile || {}).shareholders || []); x.data.shareholders[+p[0]][p[1]] = p[1] === 'share' ? +el.value : el.value; });
      O.router.refresh();
    }); });
    O.on(root, 'click', '[data-sh-add]', function () { save(function (x) { x.data.shareholders = x.data.shareholders || O.clone(((O.business() || {}).profile || {}).shareholders || []); x.data.shareholders.push({ name: '', nationality: '', share: 0 }); }); O.router.refresh(); });
    O.on(root, 'click', '[data-sh-del]', function (e, el) { save(function (x) { x.data.shareholders = x.data.shareholders || O.clone(((O.business() || {}).profile || {}).shareholders || []); x.data.shareholders.splice(+el.getAttribute('data-sh-del'), 1); }); O.router.refresh(); });
    O.$$('[data-docpick]', root).forEach(function (el) { el.addEventListener('change', function () { save(function (x) { x.docs['type:' + el.getAttribute('data-docpick')] = el.value || null; }); O.router.refresh(); }); });
    function quickUpload(types) {
      return O.simulate({ system: 'agency', title: 'Secure upload', subtitle: 'Saving to your Entity Locker', steps: ['Uploading and scanning for viruses…', 'Reading key fields (OCR)…'], result: types.length + ' document(s) saved to your locker' }).then(function () {
        save(function (x) {});
        O.store.update(function (st) {
          var dr = E().draft(st, id);
          types.forEach(function (t) {
            var docId = O.uid('d');
            st.documents.unshift({ id: docId, businessId: dr.businessId, type: t, title: DOC_LABEL[t], issuer: 'Self-uploaded', number: t.toUpperCase().slice(0, 3) + '-AVR-' + Math.floor(Math.random() * 900 + 100), issued: st.meta.today, expiry: t === 'passport' ? '2031-07-02' : null, status: t === 'passport' ? 'verified' : 'self', kind: 'uploaded', usedIn: [] });
            dr.docs['type:' + t] = docId;
          });
        }, { action: 'Documents uploaded in CAF', detail: types.join(', ') });
        O.router.refresh();
      });
    }
    O.on(root, 'click', '[data-upload]', function (e, el) { quickUpload([el.getAttribute('data-upload')]); });
    O.on(root, 'click', '[data-upload-all]', function () { quickUpload(neededTypes(d).filter(function (t) { return !d.docs['type:' + t]; })); });
    O.on(root, 'click', '[data-sign]', function (e, el) {
      if (!O.$('[data-agree]', root).checked) { O.ui.toast('Tick the declaration first', '', 'warn'); return; }
      var otp = el.getAttribute('data-sign') === 'otp';
      O.simulate(otp ? { system: 'otp', steps: ['Sending OTP to your mobile…', 'OTP confirmed'], result: 'Signed with OTP' } : { system: 'esign', steps: ['Reading your signing certificate…', 'Applying digital signature…'], result: 'Digitally signed' })
        .then(function () { save(function (x) { x.signed = O.store.now(); x.signMethod = otp ? 'OTP' : 'Digital signature'; }); O.router.refresh(); });
    });
    O.on(root, 'click', '[data-topay]', function () { O.go('/M8-01/' + id); });
    O.on(root, 'click', '[data-ask]', function () { if (O.chatbot && O.chatbot.open) O.chatbot.open(); else O.ui.toast('AI assistant', 'The chat window arrives in round 2.', 'info'); });
    O.on(root, 'click', '[data-talk]', function () { O.ui.toast('Request sent', 'Your OSSC case manager will call you within one working day.', 'ok'); });
    clearInterval(saveTimer);
    saveTimer = setInterval(function () { var a = O.$('[data-autosave]', root); if (!a || !a.isConnected) return clearInterval(saveTimer); a.innerHTML = icon('circle-check', 'ic-sm') + ' Saved ' + timeAgo(1); }, 5000);
  }

  O.screen({ id: 'M7-02', route: '/M7-02/:id', area: 'investor', roles: INV, title: 'Application form', keep: true, render: function (c) { return wizard(c); }, mount: wizardMount });
  [['M7-03', 'business', 'Prefilled fields'], ['M7-04', 'annexes', 'Service annexes'], ['M7-05', 'documents', 'Documents'], ['M7-06', 'review', 'Review and check'], ['M7-07', 'declaration', 'Declaration and sign']].forEach(function (x) {
    O.screen({ id: x[0], route: '/' + x[0], area: 'investor', roles: INV, title: x[2], keep: true,
      render: function (c) { c.query.step = x[1]; return wizard(c, x[1]); }, mount: function (c, r) { c.query.step = x[1]; wizardMount(c, r); } });
  });

  /* ---------------- M8-01 Fee summary ---------------- */
  function draftFromCtx(ctx) { var s = ctx.state; return E().draft(s, ctx.params.id || ctx.params.rest) || (s.drafts || []).filter(function (x) { return x.status === 'draft'; }).pop(); }
  O.screen({
    id: 'M8-01', route: '/M8-01/:id', aliases: ['/M8-01'], area: 'investor', roles: INV, title: 'Fee summary',
    render: function (ctx) {
      var d = draftFromCtx(ctx);
      if (!d) return ui.empty({ icon: 'receipt', title: 'Nothing to pay', action: '<a class="btn btn-primary" href="#/M8-05">Payment history</a>' });
      var f = E().fees(d.services);
      return O.shell.wsHead('Fee summary', 'All fees for this application in one payment. The money is split to each agency automatically.', null, [{ label: 'Application form', href: '#/M7-02/' + d.id + '?step=declaration' }, { label: 'Fee summary' }]) +
        '<div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr);align-items:start"><div class="card">' +
        '<table class="table"><thead><tr><th>Service</th><th>Agency</th><th class="num">Fee (NPR)</th></tr></thead><tbody>' + f.lines.map(function (l) {
          return '<tr><td><b>' + esc(l.svc.name) + '</b>' + (l.todo ? ' <span class="text-xs text-muted">(illustrative)</span>' : '') + '</td><td>' + esc(l.agency.name) + '</td><td class="num">' + O.fmt.num(l.amount) + '</td></tr>';
        }).join('') + (f.charge ? '<tr><td>OSSC e-service charge</td><td>OIBN</td><td class="num">' + O.fmt.num(f.charge) + '</td></tr><tr><td>VAT on service charge (13%)</td><td>IRD</td><td class="num">' + O.fmt.num(f.tax) + '</td></tr>' : '') +
        '<tr class="total-row"><td colspan="2"><b>Total</b></td><td class="num"><b>' + O.fmt.num(f.total) + '</b></td></tr></tbody></table></div>' +
        '<div class="card card-pad"><div class="k-label text-sm text-2">Amount to pay</div><div style="font-size:2rem;font-weight:700;color:var(--blue-800)">NPR ' + O.fmt.num(f.total) + '</div>' +
        '<a class="btn btn-primary btn-block btn-lg mt-4" href="#/M8-02/' + d.id + '">' + icon('credit-card') + 'Choose payment method</a><p class="text-xs text-muted mt-2 mb-0">' + icon('info', 'ic-sm') + ' If a fee changes after you saved the draft, you will see the new amount here.</p></div></div>';
    }
  });

  /* ---------------- M8-02 Payment method ---------------- */
  O.screen({
    id: 'M8-02', route: '/M8-02/:id', aliases: ['/M8-02'], area: 'investor', roles: INV, title: 'Payment method', keep: true,
    render: function (ctx) {
      var d = draftFromCtx(ctx);
      if (!d) return ui.empty({ icon: 'receipt', title: 'Nothing to pay' });
      var f = E().fees(d.services), m = ctx.query.m || 'connectips';
      var opts = [['connectips', 'connectIPS', 'Pay from any Nepali bank account', 'landmark'], ['bank', 'Bank transfer (NPR)', 'From the company\'s account at a Nepali bank', 'building-2'], ['voucher', 'Pay at a bank (voucher)', 'Print a voucher and pay at any bank counter', 'ticket']];
      return O.shell.wsHead('Pay NPR ' + O.fmt.num(f.total), 'Choose how to pay. Payment goes through approved government gateways.', null, [{ label: 'Fee summary', href: '#/M8-01/' + d.id }, { label: 'Payment method' }]) +
        '<div class="card card-pad" style="max-width:760px"><div class="option-grid" style="grid-template-columns:repeat(3,1fr)">' + opts.map(function (o) {
          return '<a class="option' + (m === o[0] ? ' selected' : '') + '" href="#/M8-02/' + d.id + '?m=' + o[0] + '">' + icon(o[3]) + '<span><span class="o-title">' + o[1] + '</span><span class="o-sub">' + o[2] + '</span></span></a>';
        }).join('') + '</div>' +
        '<p class="text-xs text-muted mt-4">' + icon('info', 'ic-sm') + ' All fees are paid in Nepali rupees (NPR). Foreign investors pay through the company\'s bank account in Nepal or an authorised representative.</p>' +
        '<button class="btn btn-primary btn-lg mt-5" data-pay="' + m + '">' + icon('lock') + (m === 'voucher' ? 'Generate voucher' : 'Pay NPR ' + O.fmt.num(f.total)) + '</button> <span class="text-xs text-muted">' + ui.simTag() + '</span></div>';
    },
    mount: function (ctx, root) {
      var d = draftFromCtx(ctx); if (!d) return;
      O.on(root, 'click', '[data-pay]', function (e, el) {
        var m = el.getAttribute('data-pay');
        var cfg = m === 'connectips' ? { system: 'connectips', steps: ['Generating payment voucher…', 'Redirecting to connectIPS…', 'Validating transaction with NCHL…'], result: 'Payment successful' }
          : m === 'bank' ? { system: 'connectips', title: 'Bank transfer (NPR)', steps: ['Generating EBP reference…', 'Bank confirming transfer…'], result: 'Transfer received' }
          : { system: 'connectips', title: 'Bank voucher', steps: ['Generating voucher…', 'Simulating payment at bank counter…'], result: 'Bank confirmed payment' };
        O.simulate(cfg).then(function () {
          var r;
          O.store.update(function (s) { var dr = E().draft(s, d.id); r = E().submitDraft(s, dr, { connectips: 'connectIPS', bank: 'Bank transfer (NPR)', voucher: 'Bank voucher' }[m]); }, { action: 'Payment and submission', detail: d.id });
          O.simulate({ system: 'agency', title: 'OSSC integration layer', subtitle: 'Routing to agencies', steps: ['Sending applications to agency systems…', 'Receiving acknowledgements…'], result: r.apps.length + ' applications acknowledged' })
            .then(function () { O.go('/M8-03/' + r.payment.id); });
        });
      });
    }
  });

  /* ---------------- M8-03 Payment status ---------------- */
  function payment(ctx) { var s = ctx.state, id = ctx.params.id || ctx.params.rest; return s.payments.find(function (p) { return p.id === id; }) || s.payments[0]; }
  O.screen({
    id: 'M8-03', route: '/M8-03/:id', aliases: ['/M8-03'], area: 'investor', roles: INV, title: 'Payment status',
    render: function (ctx) {
      var p = payment(ctx); if (!p) return ui.empty({ icon: 'receipt', title: 'No payment found' });
      return '<div class="card card-pad text-center" style="max-width:640px;margin:24px auto"><span class="pay-ok">' + icon('circle-check', 'ic-xl') + '</span><h2 class="mt-4">Payment successful</h2>' +
        '<p class="text-2">NPR <b>' + O.fmt.num(p.amount) + '</b> paid by ' + esc(p.method) + '. Reference <b>' + esc(p.ref) + '</b>.</p>' +
        '<div class="row gap-2" style="justify-content:center"><a class="btn btn-primary" href="#/M7-08/' + p.draftId + '">' + icon('list-checks') + 'See my application numbers</a><a class="btn btn-secondary" href="#/M8-04/' + p.id + '">' + icon('receipt') + 'E-receipt</a></div></div>';
    }
  });

  /* ---------------- M8-04 E-receipt ---------------- */
  O.screen({
    id: 'M8-04', route: '/M8-04/:id', aliases: ['/M8-04'], area: 'investor', roles: INV, title: 'E-receipt',
    render: function (ctx) {
      var p = payment(ctx); if (!p) return ui.empty({ icon: 'receipt', title: 'No receipt' });
      var b = ctx.state.businesses.find(function (x) { return x.id === p.businessId; });
      return O.shell.wsHead('E-receipt', null, '<button class="btn btn-secondary" onclick="window.print()">' + icon('download') + 'Download</button><button class="btn btn-secondary" data-share>' + icon('share-2') + 'Share</button>', [{ label: 'Payments', href: '#/M8-05' }, { label: p.id }]) +
        '<div class="card receipt"><div class="row row-between"><div class="row gap-2"><img src="assets/emblem.png" alt="" style="width:52px"><div><b>Office of the Investment Board Nepal</b><div class="text-sm text-muted">One Stop Service Centre · e-receipt</div></div></div><div class="cert-qr">' + O.qrSvg('http://localhost:8090/index.html#/verify?no=' + encodeURIComponent(p.id)) + '<span>Verify</span></div></div><hr>' +
        '<dl class="kv"><dt>Receipt no.</dt><dd>' + esc(p.id) + '</dd><dt>Paid by</dt><dd>' + esc(b ? b.name : '') + '</dd><dt>Date</dt><dd>' + O.fmt.dateTime(p.at) + '</dd><dt>Method</dt><dd>' + esc(p.method) + ' · ' + esc(p.ref) + '</dd></dl>' +
        '<table class="table mt-4"><thead><tr><th>Service</th><th>Credited to</th><th class="num">NPR</th></tr></thead><tbody>' + (p.lines || []).map(function (l) { return '<tr><td>' + esc(O.service(l.svc).name) + '</td><td>' + esc(O.agency(l.agency).name) + '</td><td class="num">' + O.fmt.num(l.amount) + '</td></tr>'; }).join('') +
        '<tr class="total-row"><td colspan="2"><b>Total</b></td><td class="num"><b>' + O.fmt.num(p.amount) + '</b></td></tr></tbody></table></div>';
    },
    mount: function (ctx, root) { O.on(root, 'click', '[data-share]', function () { O.ui.toast('Receipt link copied', '', 'ok'); }); }
  });

  /* ---------------- M7-08 Submission confirmation ---------------- */
  O.screen({
    id: 'M7-08', route: '/M7-08/:id', aliases: ['/M7-08'], area: 'investor', roles: INV, title: 'Submitted',
    render: function (ctx) {
      var s = ctx.state, d = E().draft(s, ctx.params.id || ctx.params.rest) || (s.drafts || []).filter(function (x) { return x.status === 'submitted'; }).pop();
      if (!d || !d.appIds) return ui.empty({ icon: 'send', title: 'Nothing submitted yet' });
      var apps = d.appIds.map(function (id) { return E().app(s, id); });
      return '<div class="card card-pad" style="max-width:900px;margin:12px auto"><div class="row gap-4"><span class="pay-ok">' + icon('send', 'ic-xl') + '</span><div><h2 class="mb-0">Your application has been submitted</h2><p class="text-2 mb-0">Each agency has received its part. You can follow everything on your dashboard.</p></div></div>' +
        '<table class="table mt-5"><thead><tr><th>Application number</th><th>Service</th><th>Agency</th><th>Expected decision by</th></tr></thead><tbody>' + apps.map(function (a) {
          return '<tr class="clickable" data-href="#/M9-03/' + a.id + '"><td><b>' + a.id + '</b></td><td>' + esc(O.service(a.serviceId).name) + '</td><td>' + esc(O.agency(a.agency).short) + '</td><td>' + O.fmt.date(O.clock.addWorkingDays(a.clock.start, a.clock.standard)) + '</td></tr>';
        }).join('') + '</tbody></table>' +
        '<h4 class="mt-5">What happens next</h4><ol class="text-2"><li>The OSSC checks your application is complete (usually the same day).</li><li>Each agency reviews its part. If they need anything, you get <b>one</b> consolidated query and the time clock pauses until you reply.</li><li>Certificates arrive in your Entity Locker, and your plan moves to the next stage.</li></ol>' +
        '<div class="row gap-2 mt-4"><a class="btn btn-primary" href="#/M9-01">' + icon('layout-dashboard') + 'Go to my dashboard</a><a class="btn btn-secondary" href="#/M8-04/' + d.paymentId + '">' + icon('receipt') + 'E-receipt</a></div></div>';
    }
  });

  /* ---------------- M8-05 Payment history (simple, round 1) ---------------- */
  O.screen({
    id: 'M8-05', route: '/M8-05', area: 'investor', roles: INV, title: 'Payments',
    render: function (ctx) {
      var s = ctx.state, u = ctx.persona;
      var list = s.payments.filter(function (p) { return (u.businesses || []).indexOf(p.businessId) > -1; });
      return O.shell.wsHead('Payments', 'All payments with their receipts.', null, [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Payments' }]) + '<div class="card">' +
        ui.table([{ key: 'id', label: 'Receipt', render: function (p) { return '<b>' + p.id + '</b>'; } }, { key: 'at', label: 'Date', render: function (p) { return O.fmt.date(p.at); } }, { key: 'm', label: 'Method', render: function (p) { return esc(p.method); } },
          { key: 'a', label: 'Amount (NPR)', num: true, render: function (p) { return O.fmt.num(p.amount); } }, { key: 's', label: 'Status', render: function () { return ui.chip('Successful', 'ok', 'circle-check'); } }], list, { rowLink: function (p) { return '#/M8-04/' + p.id; }, empty: 'No payments yet.' }) + '</div>';
    }
  });
})(window.OSSC);
