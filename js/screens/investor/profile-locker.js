/* =====================================================================
   Investor workspace
   M5-01/M5-02 Unified business profile (overview + tabs, source tags)
   M6-01 Entity Locker · M6-02 Document detail · M6-03 Upload · M6-04 Share
   Also: O.ui.certificate() — certificate template with QR (used by the
   locker and by the officer's "template preview").
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui;
  var INV = ['investor'];

  function biz() { return O.business(); }
  function locked(label, value, src) {
    return '<div class="pf-field"><span class="pf-label">' + esc(label) + (src ? ' ' + ui.sourceTag(src) : '') + '</span><span class="pf-value">' + (value == null || value === '' ? '<span class="text-muted">Not yet available</span>' : esc(value)) + '</span>' +
      (src && src !== 'self-declared' && src !== 'Know Your Approvals' ? '<button class="link-btn text-xs" data-howto title="Locked: comes from an agency system">' + icon('lock', 'ic-sm') + 'How to change</button>' : '') + '</div>';
  }

  /* ---------------- M5 Profile ---------------- */
  var TABS = [{ key: 'identity', label: 'Identity' }, { key: 'ownership', label: 'Ownership and capital' }, { key: 'locations', label: 'Locations and assets' },
    { key: 'activities', label: 'Activities' }, { key: 'people', label: 'People' }, { key: 'licences', label: 'Licences held' }, { key: 'compliance', label: 'Compliance' }];

  function profile(ctx, defTab) {
    var b = biz(), s = ctx.state;
    if (!b) return ui.empty({ icon: 'building-2', title: 'No business linked', action: '<a class="btn btn-primary" href="#/M4-03">Link a business</a>' });
    var tab = ctx.query.tab || defTab, p = b.profile || {};
    var reg = b.companyNo ? 'company register' : 'self-declared';
    var docs = O.engine.docsFor(s, b.id);
    var body = '';
    if (tab === 'identity') body = '<div class="pf-grid">' + locked('Business name (English)', b.name, reg) + locked('Business name (Nepali)', b.nameNe, reg) + locked('Unique business ID', b.uid, 'NSWIIF') +
      locked('Company registration number', b.companyNo, b.companyNo ? 'CAMIS (OCR)' : null) + locked('PAN', b.pan, b.pan ? 'IRD' : null) + locked('Legal form', p.legalForm, reg) +
      locked('Date of incorporation', p.incorporated ? O.fmt.date(p.incorporated) : null, p.incorporated ? 'company register' : null) +
      locked('Registered address', [b.location.municipality, 'Ward ' + b.location.ward, b.location.district, b.location.province].join(', '), reg) + '</div>';
    if (tab === 'ownership') body = '<div class="pf-grid">' + locked('Authorised capital', p.authorisedCapital ? O.fmt.npr(p.authorisedCapital) : null, reg) + locked('Paid-up capital', p.paidUpCapital ? O.fmt.npr(p.paidUpCapital) : null, reg) +
      locked('Foreign shareholding', b.foreignShare + '%', reg) + locked('Total investment', O.fmt.npr(b.investment), 'Know Your Approvals') + '</div>' +
      '<h4 class="mt-5">Shareholders</h4>' + ui.table([{ key: 'name', label: 'Name' }, { key: 'nationality', label: 'Nationality' }, { key: 'share', label: 'Share', num: true, render: function (r) { return r.share + '%'; } }], p.shareholders || []);
    if (tab === 'locations') body = '<div class="pf-grid">' + locked('Registered office', b.location.municipality + ', ' + b.location.district, reg) + locked('Project site', b.location.municipality + ', Ward ' + b.location.ward, 'self-declared') +
      locked('Province', b.location.province, 'self-declared') + locked('Land', (docs.find(function (d) { return d.type === 'lease-deed'; }) || {}).title || 'Lease (to be registered)', 'self-declared') + '</div>';
    if (tab === 'activities') body = '<div class="pf-grid">' + locked('Sector', ((O.data.SECTORS.find(function (x) { return x.id === b.sector; })) || {}).label, 'Know Your Approvals') + locked('Activity', b.activity, 'self-declared') +
      locked('Products and services', p.products, 'self-declared') + locked('Capacity', p.capacity, 'self-declared') + '</div>';
    if (tab === 'people') body = '<h4>Directors</h4>' + ui.table([{ key: 'name', label: 'Name' }, { key: 'nationality', label: 'Nationality' }, { key: 'role', label: 'Role' }], p.directors || []) +
      '<div class="pf-grid mt-5">' + locked('Nepali employees (planned)', p.employees ? O.fmt.num(p.employees.nepali) : null, 'self-declared') + locked('Foreign employees (planned)', p.employees ? O.fmt.num(p.employees.foreign) : null, 'self-declared') + '</div>';
    if (tab === 'licences') { var lic = docs.filter(function (d) { return d.kind === 'issued'; }); body = lic.length ? '<div class="grid grid-2">' + lic.map(function (d) { return ui.docCard(d); }).join('') + '</div>' : ui.empty({ icon: 'file-badge', title: 'No licences yet', text: 'Certificates appear here automatically when agencies issue them.' }); }
    if (tab === 'compliance') {
      var due = docs.filter(function (d) { return d.expiry; }).sort(function (x, y) { return x.expiry < y.expiry ? -1 : 1; });
      body = due.length ? ui.table([{ key: 'title', label: 'Document' }, { key: 'expiry', label: 'Valid until', render: function (d) { return O.fmt.date(d.expiry); } }, { key: 's', label: 'Status', render: function (d) { return O.parseDate(d.expiry) < O.parseDate(s.meta.today) ? ui.chip('Expired', 'bad') : ui.chip('Valid', 'ok'); } }], due) : ui.empty({ icon: 'calendar-check', title: 'Nothing due', text: 'Renewals and returns will appear here.' });
    }
    var stChip = { new: ui.chip('Being set up', 'info', 'sprout'), registered: ui.chip('Registered', 'ok', 'badge-check'), operating: ui.chip('Operating', 'ok', 'factory'), construction: ui.chip('Under construction', 'purple', 'hard-hat'), setup: ui.chip('Setting up', 'info', 'sprout') }[b.status] || '';
    return O.shell.wsHead('Business profile', 'One record of the business that every application reuses — nothing is typed twice.', '<a class="btn btn-secondary" href="#/M6-01">' + icon('folder-lock') + 'Entity Locker</a>', [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Business profile' }]) +
      '<div class="card card-pad pf-hero"><span class="ring" style="--p:' + b.completeness + ';--size:84px" data-label="' + b.completeness + '%"></span><div class="grow"><h2 class="mb-0">' + esc(b.name) + '</h2><div class="ne text-2">' + esc(b.nameNe || '') + '</div>' +
        '<div class="row row-wrap gap-2 mt-2">' + stChip + '<span class="chip chip-outline">' + icon('fingerprint', 'ic-sm') + esc(b.uid) + '</span>' + (b.companyNo ? '<span class="chip chip-outline">' + icon('building-2', 'ic-sm') + 'Co. ' + esc(b.companyNo) + '</span>' : '') + (b.pan ? '<span class="chip chip-outline">PAN ' + esc(b.pan) + '</span>' : '') + '</div></div>' +
        '<div class="text-sm text-2" style="max-width:280px">' + icon('info', 'ic-sm') + ' Profile completeness grows as agencies issue approvals. Locked fields come from agency systems.</div></div>' +
      '<div class="card mt-4">' + ui.tabs(TABS, tab).replace(/data-tab="([a-z]+)"/g, 'data-href="#/M5-01?tab=$1"') + '<div class="card-body">' + body + '</div></div>';
  }
  function profileMount(ctx, root) {
    O.on(root, 'click', '[data-howto]', function () { O.ui.modal({ title: 'How to change this field', body: '<p>This field comes from an agency system, so it is locked here. To change it, start a <b>change request</b> with that agency — for example a change of director goes to the Office of the Company Registrar. The profile updates automatically when the change is approved.</p>', foot: '<button class="btn btn-secondary" data-close>Close</button><button class="btn btn-primary" data-close>Start a change request</button>' }); });
  }
  O.screen({ id: 'M5-01', route: '/M5-01', area: 'investor', roles: INV, title: 'Business profile', render: function (ctx) { return profile(ctx, 'identity'); }, mount: profileMount });
  O.screen({ id: 'M5-02', route: '/M5-02', area: 'investor', roles: INV, title: 'Profile sections', render: function (ctx) { return profile(ctx, 'ownership'); }, mount: profileMount });

  /* ---------------- M6-01 Locker home ---------------- */
  O.screen({
    id: 'M6-01', route: '/M6-01', aliases: ['/locker'], area: 'investor', roles: INV, title: 'Entity Locker',
    render: function (ctx) {
      var b = biz(), s = ctx.state;
      var docs = O.engine.docsFor(s, b.id).filter(function (d) { return d.status !== 'superseded'; }), tab = ctx.query.tab || 'issued';
      var issued = docs.filter(function (d) { return d.kind === 'issued'; }), up = docs.filter(function (d) { return d.kind !== 'issued'; });
      var expiring = docs.filter(function (d) { return d.expiry && O.clock.workingDaysBetween(s.meta.today, d.expiry) <= 66; });
      var list = tab === 'issued' ? issued : up;
      var used = Math.min(95, 8 + docs.length * 3);
      return O.shell.wsHead('Entity Locker', 'Your business documents in one verified place. Upload once, use in every application, share by consent.',
          '<a class="btn btn-secondary" href="#/M6-04">' + icon('share-2') + 'Share</a><a class="btn btn-primary" href="#/M6-03">' + icon('upload') + 'Upload</a>', [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Entity Locker' }]) +
        (expiring.length ? ui.alert('warn', expiring.length + ' document(s) expired or expiring soon', expiring.map(function (d) { return esc(d.title) + ' — ' + O.fmt.date(d.expiry); }).join(' · ') + ' <a href="#/M14-01">Renew</a>') : '') +
        '<div class="grid grid-4 mt-4">' + ui.kpi({ icon: 'file-badge', label: 'Issued documents', value: String(issued.length), sub: 'Pulled from issuing agencies' }) + ui.kpi({ icon: 'upload', label: 'Uploaded documents', value: String(up.length), sub: 'Your own files' }) +
          ui.kpi({ icon: 'share-2', label: 'Active shares', value: String((s.shares || []).filter(function (x) { return x.businessId === b.id; }).length) }) +
          '<div class="card kpi"><span class="k-label">' + icon('hard-drive', 'ic-sm') + 'Storage used</span><span class="k-value">' + used + '%</span><div class="progress mt-2"><span style="width:' + used + '%"></span></div><span class="k-sub">' + (used * 5 / 100).toFixed(1) + ' GB of 5 GB</span></div></div>' +
        '<div class="card mt-4">' + ui.tabs([{ key: 'issued', label: 'Issued documents', count: issued.length }, { key: 'uploaded', label: 'Uploaded documents', count: up.length }], tab).replace(/data-tab="([a-z]+)"/g, 'data-href="#/M6-01?tab=$1"') +
        '<div class="card-body">' + (list.length ? '<div class="grid grid-2">' + list.map(function (d) { return '<a class="card-link" href="#/M6-02/' + d.id + '" style="border-radius:8px">' + ui.docCard(d, { actions: false }) + '</a>'; }).join('') + '</div>' :
          ui.empty({ icon: tab === 'issued' ? 'file-badge' : 'upload', title: tab === 'issued' ? 'No issued documents yet' : 'Nothing uploaded yet', text: tab === 'issued' ? 'Certificates arrive here automatically when an agency approves your application.' : 'Upload board resolutions, lease deeds or reports once and reuse them.', action: tab === 'issued' ? '' : '<a class="btn btn-primary" href="#/M6-03">Upload a document</a>' })) + '</div></div>';
    }
  });

  /* ---------------- M6-02 Document detail ---------------- */
  O.screen({
    id: 'M6-02', route: '/M6-02/:id', area: 'investor', roles: INV, title: 'Document detail',
    render: function (ctx) {
      var s = ctx.state, d = O.engine.doc(s, ctx.params.id || ctx.params.rest);
      if (!d) return ui.empty({ icon: 'file-x', title: 'Document not found', action: '<a class="btn btn-primary" href="#/M6-01">Back to locker</a>' });
      var b = s.businesses.find(function (x) { return x.id === d.businessId; });
      var uses = (d.usedIn || []).concat(s.applications.filter(function (a) { return (a.docs || []).indexOf(d.id) > -1 && (d.usedIn || []).indexOf(a.id) === -1; }).map(function (a) { return a.id; }));
      var versions = s.documents.filter(function (x) { return x.businessId === d.businessId && x.type && x.type === d.type; }).sort(function (x, y) { return x.issued < y.issued ? 1 : -1; });
      var preview = d.kind === 'issued' ? O.ui.certificate(d, b) :
        '<div class="doc-page"><div class="dp-head">' + icon('file-text') + ' ' + esc(d.title) + '</div>' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return '<div class="skeleton" style="animation:none;width:' + (60 + (i * 13) % 35) + '%;margin:10px 0"></div>'; }).join('') + '<p class="text-xs text-muted text-center mt-4">Page 1 of ' + (d.pages || 1) + ' — preview</p></div>';
      return O.shell.wsHead(d.title, esc(d.issuer) + ' · No. ' + esc(d.number), '<a class="btn btn-secondary" href="#/M6-04?docs=' + d.id + '">' + icon('share-2') + 'Share</a><button class="btn btn-secondary" data-dl>' + icon('download') + 'Download</button>' + (d.kind !== 'issued' ? '<a class="btn btn-secondary" href="#/M6-03?replace=' + d.id + '">' + icon('replace') + 'Replace</a>' : ''),
          [{ label: 'Entity Locker', href: '#/M6-01' }, { label: d.title }]) +
        '<div class="grid" style="grid-template-columns:minmax(0,1.5fr) minmax(300px,1fr);align-items:start">' +
        '<div class="card card-pad">' + preview + '</div>' +
        '<div class="col gap-4"><div class="card card-pad"><h4>Details</h4><dl class="kv"><dt>Status</dt><dd><span class="row row-wrap gap-2">' + ui.docStatusChips(d) + '</span></dd><dt>Issuer</dt><dd>' + esc(d.issuer) + '</dd><dt>Number</dt><dd>' + esc(d.number) + '</dd><dt>Issued</dt><dd>' + O.fmt.date(d.issued) + '</dd><dt>Expiry</dt><dd>' + (d.expiry ? O.fmt.date(d.expiry) : 'No expiry') + '</dd>' + (d.pages ? '<dt>Pages</dt><dd>' + d.pages + '</dd>' : '') + '</dl></div>' +
          '<div class="card card-pad"><h4>Version history</h4><ul class="timeline">' + versions.map(function (v, i) { return '<li class="' + (v.id === d.id ? 'current' : 'done') + '"><span class="tl-dot"></span><div class="tl-title">' + (i === 0 ? 'Current version' : 'Earlier version') + (v.id === d.id ? ' (this one)' : '') + '</div><div class="tl-meta">' + esc(v.number) + ' · ' + O.fmt.date(v.issued) + '</div></li>'; }).join('') + '</ul></div>' +
          '<div class="card card-pad"><h4>Where it has been used</h4>' + (uses.length ? '<ul class="text-sm" style="padding-left:18px;margin:0">' + uses.map(function (id) { var a = O.engine.app(s, id); return '<li><a href="#/M9-03/' + id + '">' + id + '</a> — ' + esc(a ? O.service(a.serviceId).name : '') + '</li>'; }).join('') + '</ul>' : '<p class="text-sm text-muted mb-0">Not used in any application yet.</p>') + '</div></div></div>';
    },
    mount: function (ctx, root) { O.on(root, 'click', '[data-dl]', function () { O.ui.toast('Download started', 'A PDF copy with QR verification (demo).', 'ok'); }); }
  });

  /* ---------------- M6-03 Upload ---------------- */
  var DOC_TYPES = [['board-resolution', 'Board resolution'], ['lease-deed', 'Land lease deed'], ['project-report', 'Detailed project report'], ['moa', 'Memorandum / Articles of Association'], ['jv-agreement', 'Joint venture (shareholders\') agreement'], ['passport', 'Passport of director'], ['financials', 'Audited financial statements'], ['other', 'Other']];
  O.screen({
    id: 'M6-03', route: '/M6-03', area: 'investor', roles: INV, title: 'Upload a document', keep: true,
    render: function (ctx) {
      return O.shell.wsHead('Upload a document', 'Upload once — use it in any application. Key details are read automatically.', null, [{ label: 'Entity Locker', href: '#/M6-01' }, { label: 'Upload' }]) +
        '<div class="grid" style="grid-template-columns:minmax(0,1.3fr) minmax(280px,1fr);align-items:start"><div class="card card-pad">' +
        '<div class="field"><label>Document type <span class="req">*</span></label><select class="select" data-type>' + DOC_TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (ctx.query.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>' +
        '<div class="field' + (ctx.query.type === 'other' ? '' : ' hidden') + '" data-other-wrap><label>Document name or title <span class="req">*</span></label><input class="input" data-other-name placeholder="e.g. Local government recommendation letter"><span class="help">Shown in your locker and in applications under this name.</span></div>' +
        '<label class="dropzone" data-drop><input type="file" hidden data-file accept=".pdf,image/*">' + icon('cloud-upload', 'ic-xl') + '<b>Drag and drop, or choose a file</b><span class="text-sm text-muted">PDF, JPG or PNG · up to 25 MB · scanned for viruses</span></label>' +
        '<div class="text-center mt-2"><button class="link-btn text-sm" data-sample>' + icon('wand-sparkles', 'ic-sm') + 'Use a sample file (demo)</button></div>' +
        '<div data-fields class="hidden mt-4"></div></div>' +
        '<div class="help-panel"><h5>' + icon('info') + ' Tips</h5><ul class="text-sm" style="padding-left:18px"><li>Certificates issued by agencies arrive automatically — you do not need to upload them.</li><li>Upload a clear scan; the system reads the number and dates for you.</li><li>You can add your e-signature to self-declared documents.</li></ul></div></div>';
    },
    mount: function (ctx, root) {
      function read(fname) {
        var type = O.$('[data-type]', root).value, label = DOC_TYPES.find(function (t) { return t[0] === type; })[1];
        if (type === 'other') { label = O.$('[data-other-name]', root).value.trim(); if (label.length < 3) { ui.toast('Enter the document name', 'For "Other", type the name or title of the document first.', 'warn'); return; } }
        O.simulate({ system: 'agency', title: 'Secure upload', subtitle: 'Virus scan and text reading (OCR)', steps: ['Uploading and scanning for viruses…', 'Reading key fields (OCR)…'], result: 'Details read — please check' }).then(function () {
          var box = O.$('[data-fields]', root); box.classList.remove('hidden');
          box.innerHTML = '<div class="grid grid-2">' +
            '<div class="field"><label>Title ' + ui.sourceTag('document scan') + '</label><input class="input" data-f="title" value="' + esc(label) + '"></div>' +
            '<div class="field"><label>Number / reference ' + ui.sourceTag('document scan') + '</label><input class="input" data-f="number" value="' + esc(type === 'jv-agreement' ? 'JVA-AVR-2026-01' : 'REF-' + Math.floor(Math.random() * 9000 + 1000)) + '"></div>' +
            '<div class="field"><label>Date of issue</label><input class="input" type="date" data-f="issued" value="' + O.store.today() + '"></div>' +
            '<div class="field"><label>Expiry date (if any)</label><input class="input" type="date" data-f="expiry"></div></div>' +
            '<label class="check mb-4"><input type="checkbox" data-esign><span>Add my e-signature to this document</span></label>' +
            '<button class="btn btn-primary" data-save>' + icon('save') + 'Save to locker</button>' + (fname ? '<span class="text-sm text-muted ml-2"> ' + esc(fname) + '</span>' : '');
        });
      }
      O.$('[data-type]', root).addEventListener('change', function (e) { O.$('[data-other-wrap]', root).classList.toggle('hidden', e.target.value !== 'other'); });
      O.$('[data-file]', root).addEventListener('change', function (e) { read(e.target.files[0] && e.target.files[0].name); });
      O.on(root, 'click', '[data-sample]', function () { read('sample.pdf'); });
      var drop = O.$('[data-drop]', root);
      drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
      drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
      drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); read(e.dataTransfer.files[0] && e.dataTransfer.files[0].name); });
      O.on(root, 'click', '[data-save]', function () {
        var f = {}; O.$$('[data-f]', root).forEach(function (el) { f[el.getAttribute('data-f')] = el.value; });
        var type = O.$('[data-type]', root).value, id = O.uid('d');
        O.store.update(function (s) {
          s.documents.unshift({ id: id, businessId: s.session.businessId, type: type, title: f.title, issuer: 'Self-uploaded', number: f.number, issued: f.issued, expiry: f.expiry || null,
            status: O.$('[data-esign]', root).checked ? 'verified' : 'self', kind: 'uploaded', usedIn: [] });
        }, { action: 'Document uploaded', detail: f.title });
        O.ui.toast('Saved to your locker', f.title, 'ok');
        if (ctx.query.back) O.go(decodeURIComponent(ctx.query.back)); else O.go('/M6-01?tab=uploaded');
      });
    }
  });

  /* ---------------- M6-04 Share ---------------- */
  O.screen({
    id: 'M6-04', route: '/M6-04', area: 'investor', roles: INV, title: 'Share documents', keep: true,
    render: function (ctx) {
      var s = ctx.state, b = biz(), docs = O.engine.docsFor(s, b.id), pre = (ctx.query.docs || '').split(',');
      var log = (s.shares || []).filter(function (x) { return x.businessId === b.id; });
      return O.shell.wsHead('Share documents', 'Share with an agency or an application, for a purpose and a time limit. You can withdraw consent at any time.', null, [{ label: 'Entity Locker', href: '#/M6-01' }, { label: 'Share' }]) +
        '<div class="grid grid-2" style="align-items:start"><div class="card card-pad"><h4>1. Choose documents</h4><div class="col gap-2">' + (docs.length ? docs.map(function (d) {
          return '<label class="check"><input type="checkbox" data-doc="' + d.id + '"' + (pre.indexOf(d.id) > -1 ? ' checked' : '') + '><span><b>' + esc(d.title) + '</b><br><span class="text-xs text-muted">' + esc(d.issuer) + ' · ' + esc(d.number) + '</span></span></label>';
        }).join('') : '<p class="text-muted">No documents yet.</p>') + '</div></div>' +
        '<div class="card card-pad"><h4>2. Who, why and for how long</h4>' +
          '<div class="field"><label>Share with</label><select class="select" data-to>' + O.data.agencies.map(function (a) { return '<option value="' + a.id + '">' + esc(a.name) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>Purpose</label><select class="select" data-purpose><option>Processing of my application</option><option>Inspection</option><option>Verification of a licence</option></select></div>' +
          '<div class="field"><label>Access ends after</label><select class="select" data-days><option value="30">30 days</option><option value="90">90 days</option><option value="7">7 days</option></select></div>' +
          '<button class="btn btn-primary btn-block" data-share>' + icon('share-2') + 'Review and give consent</button></div></div>' +
        '<div class="card mt-4"><div class="card-head"><h3>Sharing log</h3></div>' + ui.table([{ key: 'at', label: 'Date', render: function (r) { return O.fmt.date(r.at); } }, { key: 'docs', label: 'Documents', render: function (r) { return r.docs.length + ' document(s)'; } },
          { key: 'to', label: 'Shared with', render: function (r) { return esc(O.agency(r.to).name); } }, { key: 'purpose', label: 'Purpose' }, { key: 'until', label: 'Until', render: function (r) { return O.fmt.date(r.until); } }], log, { empty: 'Nothing shared yet.' }) + '</div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-share]', function () {
        var ids = O.$$('[data-doc]:checked', root).map(function (el) { return el.getAttribute('data-doc'); });
        if (!ids.length) { O.ui.toast('Choose at least one document', '', 'warn'); return; }
        var to = O.$('[data-to]', root).value, purpose = O.$('[data-purpose]', root).value, days = +O.$('[data-days]', root).value;
        var m = O.ui.modal({ title: 'Consent to share', body: '<p>You are sharing <b>' + ids.length + ' document(s)</b> with <b>' + esc(O.agency(to).name) + '</b> for <b>' + esc(purpose.toLowerCase()) + '</b>. Access ends automatically after ' + days + ' days. Every view is recorded in your consent log.</p>',
          foot: '<button class="btn btn-secondary" data-close>Cancel</button><button class="btn btn-primary" data-ok>I consent — share</button>' });
        O.$('[data-ok]', m.el).addEventListener('click', function () {
          O.store.update(function (s) { s.shares = s.shares || []; s.shares.unshift({ id: O.uid('sh'), businessId: s.session.businessId, docs: ids, to: to, purpose: purpose, at: s.meta.today, until: O.isoDate(new Date(O.parseDate(s.meta.today).getTime() + days * 864e5)) }); }, { action: 'Documents shared', detail: O.agency(to).short });
          m.close(); O.ui.toast('Shared', 'Consent recorded in the sharing log.', 'ok'); O.router.refresh();
        });
      });
    }
  });
})(window.OSSC);
