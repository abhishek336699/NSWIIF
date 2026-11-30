/* =====================================================================
   Assisted mode — the OSSC desk files an application for a walk-in
   investor (brief §5.1). Shared by the web screen M11-08 and the iPad
   screen TAB-ASSIST, so both behave the same.
   - Only services delivered by the selected organisation are offered
     (O.orgServices(orgId), from the service catalogue). The Agency profile
     uses the organisation chosen in its header; the OSSC Manager picks one.
   - The form fields come from the service metadata (same as the online CAF),
     prefilled from the investor's business profile.
   - Submit creates one application per chosen service through the normal
     engine (E.newDraft + E.submitDraft), so each lands in that
     organisation's work queue with investor, sector, service, ID and status.
   Progress is kept in s.session.walkin (this browser only).
   ===================================================================== */
(function (O) {
  'use strict';
  var esc = O.esc, icon = O.icon;
  function E() { return O.engine; }
  var STEPS = ['Investor', 'Services', 'Application details', 'Documents', 'Consent and submit'];

  function orgFor(s, p) { return p && p.role === 'agency' ? (s.session.orgId || 'DOI') : ((s.session.walkin || {}).org || ''); }
  function walk(s, p) {
    var w = s.session.walkin || {}, org = orgFor(s, p);
    if (p && p.role === 'agency' && w.org && w.org !== org && !w.done) return { org: org }; /* organisation switched: start again */
    return Object.assign({ org: org, svcs: [], data: {}, scans: {} }, w);
  }
  function save(fn) { O.store.update(function (s) { var p = O.persona(); var w = walk(s, p); fn(w, s); s.session.walkin = w; }); }
  /* Same rule as online: an approval already applied for (and not rejected or withdrawn) cannot be applied for twice */
  function active(s, bizId, svcId) { return s.applications.find(function (a) { return a.businessId === bizId && a.serviceId === svcId && ['rejected', 'withdrawn', 'draft'].indexOf(a.status) === -1; }); }
  function owners(s, bizId) { return s.users.filter(function (u) { return (u.businesses || []).indexOf(bizId) > -1; }); }
  function draftOf(s, w) { return { businessId: w.biz, services: w.svcs, data: w.data || {}, docs: {}, planId: null }; }
  function model(w) { return O.caf.build(w.svcs); }
  /* Fields the desk fills in: service-specific ones, plus common ones with no value from the profile */
  function deskFields(s, w) {
    var m = model(w), d = draftOf(s, w), pf = O.caf.prefill(s, d), list = [];
    Object.keys(m.sections).forEach(function (k) {
      m.sections[k].fields.forEach(function (fd) {
        if (!O.caf.visible(fd, d, pf)) return;
        var v = O.caf.value(d, pf, fd.key);
        if (k === 'service' || (fd.required && !String(v).trim())) list.push(fd);
      });
    });
    return { m: m, d: d, pf: pf, list: list };
  }
  function problems(s, w) { var x = deskFields(s, w); return x.list.filter(function (fd) { return O.caf.check(fd, O.caf.value(x.d, x.pf, fd.key)); }); }
  function prefilledCount(s, w) { var x = deskFields(s, w), n = 0; Object.keys(x.m.sections).forEach(function (k) { if (k === 'service') return; x.m.sections[k].fields.forEach(function (fd) { if (String(O.caf.value(x.d, x.pf, fd.key)).trim()) n++; }); }); return n; }
  function stepOk(s, w, n) {
    if (n === 1) return !!(w.org && w.biz && w.verified);
    if (n === 2) return w.svcs.length > 0;
    if (n === 3) return !problems(s, w).length;
    if (n === 4) return model(w).docs.every(function (dc) { return w.scans[dc.type]; });
    return !!w.signed;
  }

  function render(ctx, opts) {
    var s = ctx.state, p = ctx.persona, w = walk(s, p), step = Math.max(1, Math.min(5, +(ctx.query.step || 1))), base = opts.base, tab = opts.device === 'tablet';
    for (var i = 1; i < step; i++) if (!stepOk(s, w, i)) { step = i; break; } /* cannot skip ahead */
    var org = w.org ? O.agency(w.org) : null, mgr = p.role !== 'agency';
    if (w.done) return doneHtml(s, w, base);
    var body = '';
    if (step === 1) {
      var b = w.biz && s.businesses.find(function (x) { return x.id === w.biz; });
      body = (mgr ? '<div class="field"><label>Organisation at the desk <span class="req">*</span></label><select class="select" data-as-org><option value="">Choose the organisation…</option>' + O.orgs().map(function (o) { return '<option value="' + o.id + '"' + (w.org === o.id ? ' selected' : '') + '>' + esc(o.short + ' — ' + o.name) + '</option>'; }).join('') + '</select><span class="help">Only this organisation\'s services are offered in the next step.</span></div>' : '') +
        '<div class="field"><label>Investor / business <span class="req">*</span></label><select class="select" data-as-biz><option value="">Search by business or investor name…</option>' + s.businesses.map(function (x) {
          var o = owners(s, x.id)[0]; return '<option value="' + x.id + '"' + (w.biz === x.id ? ' selected' : '') + '>' + esc(x.name + (o ? ' — ' + o.name : '') + ' · ' + O.sector(x.sector).label) + '</option>'; }).join('') + '</select><span class="help">A new investor registers first (Sign up), then the desk continues here.</span></div>' +
        (b ? '<div class="as-biz">' + icon('building-2') + '<div class="grow"><b>' + esc(b.name) + '</b><div class="text-xs text-muted">' + esc(O.sector(b.sector).label) + ' · ' + esc((b.location || {}).municipality || '') + ' · owner ' + esc((owners(s, b.id)[0] || {}).name || '—') + '</div></div>' +
          (w.verified ? O.ui.chip('Identity verified', 'ok', 'fingerprint') : '<button class="btn btn-secondary btn-sm" data-as-nid>' + icon('fingerprint', 'ic-sm') + 'Verify with National ID</button>') + '</div>' : '');
    }
    if (step === 2) {
      var svcs = O.orgServices(w.org);
      body = '<p class="text-sm text-2 mb-2">' + icon('landmark', 'ic-sm') + ' Services delivered by <b>' + esc(org.name) + '</b> (' + svcs.length + '). Tick one or more.</p>' +
        '<div class="as-svcs">' + svcs.map(function (x) {
          var on = w.svcs.indexOf(x.id) > -1, have = active(s, w.biz, x.id);
          return '<label class="ap-card' + (have ? ' taken' : '') + '"><input type="checkbox" data-as-svc="' + x.id + '"' + (on && !have ? ' checked' : '') + (have ? ' disabled' : '') + '><span class="ap-main"><span class="row gap-2 row-wrap"><b>' + esc(x.name) + '</b>' + (have ? O.ui.chip(have.status === 'approved' ? 'Approved · ' + have.id : 'Already applied · ' + have.id, have.status === 'approved' ? 'ok' : 'info') : '') + '</span><span class="ap-meta">' + icon('clock', 'ic-sm') + esc(x.slaText || (x.sla + ' working days')) + ' · ' + icon('wallet', 'ic-sm') + (E().feeNpr(x) ? O.fmt.npr(E().feeNpr(x)) : 'No fee') + '</span></span></label>';
        }).join('') + '</div>';
    }
    if (step === 3) {
      var x = deskFields(s, w), errs = ctx.query.check ? problems(s, w).map(function (f) { return f.key; }) : [];
      body = O.ui.alert('info', prefilledCount(s, w) + ' fields prefilled from the business profile', 'Shared details (company, address, capital…) come from ' + esc((s.businesses.find(function (y) { return y.id === w.biz; }) || {}).name) + '. Fill in what the selected services need.') +
        '<div class="mt-4 form-1col">' + (x.list.length ? x.list.map(function (fd) { return (fd.svc ? '' : '') + O.cafUi.fieldHtml(fd, x.d, x.pf, errs.indexOf(fd.key) > -1 ? O.caf.check(fd, O.caf.value(x.d, x.pf, fd.key)) : null); }).join('') : '<p class="text-sm text-muted">Nothing more is needed — the profile covers every field.</p>') + '</div>';
    }
    if (step === 4) {
      var docs = model(w).docs;
      body = '<p class="text-sm text-2">Scan the documents the investor brought. Documents already in the investor\'s Entity Locker are used directly.</p><div class="col gap-2 mt-2">' + docs.map(function (dc) {
        var got = w.scans[dc.type];
        return '<div class="doc-card">' + icon(got ? 'file-check' : 'file') + '<span class="grow"><b>' + esc(dc.label) + '</b><br><span class="text-xs text-muted">' + (got ? (got.from === 'locker' ? 'From the Entity Locker' : 'Scanned at the OSSC desk · OCR read') : 'Needed by ' + dc.usedBy.map(function (id) { return O.agency(O.service(id).agency).short; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ')) + '</span></span>' +
          (got ? O.ui.chip('Ready', 'ok') : '<button class="btn btn-secondary btn-sm" data-as-scan="' + dc.type + '">' + icon('scan-line', 'ic-sm') + 'Scan</button>') + '</div>';
      }).join('') + '</div>';
    }
    if (step === 5) {
      var bz = s.businesses.find(function (y) { return y.id === w.biz; }), own = owners(s, w.biz)[0] || { name: 'the investor' }, fees = E().fees ? E().fees(w.svcs) : null;
      body = '<div class="as-sum"><div><span class="text-xs text-muted">Investor</span><b>' + esc(own.name) + ' · ' + esc(bz.name) + '</b></div><div><span class="text-xs text-muted">Organisation</span><b>' + esc(org.name) + '</b></div>' +
        '<div><span class="text-xs text-muted">Services (' + w.svcs.length + ')</span><b>' + w.svcs.map(function (id) { return esc(O.service(id).name); }).join('<br>') + '</b></div><div><span class="text-xs text-muted">Documents</span><b>' + Object.keys(w.scans).length + ' ready</b></div>' +
        (fees ? '<div><span class="text-xs text-muted">Fees</span><b>' + (fees.total ? O.fmt.npr(fees.total) + ' — cash at the OSSC counter' : 'No fee') + '</b></div>' : '') + '</div>' +
        '<div class="consent mt-4"><p class="text-sm">I, <b>' + esc(own.name) + '</b>, authorise the OSSC desk officer to submit this application on my behalf and consent to sharing my data with the agencies concerned for processing it.</p></div>' +
        '<div class="m-section-title">Investor signature</div><canvas class="sigpad" width="' + (tab ? 600 : 500) + '" height="120" data-sig></canvas>' +
        (w.signed ? '<p class="text-sm" style="color:var(--ok)">' + icon('circle-check', 'ic-sm') + ' Consent signed</p>' : '<button class="link-btn text-sm" data-as-sign>' + icon('pen-line', 'ic-sm') + 'Sign (demo signature)</button>');
    }
    var nav = '<div class="card-foot row row-between">' + (step > 1 ? '<a class="btn btn-ghost" href="#' + base + '?step=' + (step - 1) + '">' + icon('arrow-left') + 'Back</a>' : '<button class="btn btn-ghost" data-as-reset>' + icon('rotate-ccw') + 'Start again</button>') +
      (step < 5 ? '<button class="btn btn-primary" data-as-next="' + step + '"' + (step === 3 ? '' : stepOk(s, w, step) ? '' : ' disabled') + '>Continue' + icon('arrow-right') + '</button>'
        : '<button class="btn btn-primary btn-lg" data-as-submit' + (w.signed ? '' : ' disabled') + '>' + icon('send') + 'Submit on behalf of the investor</button>') + '</div>';
    return '<div class="card card-pad mb-4">' + (org ? '<div class="as-org">' + icon('landmark', 'ic-sm') + ' Desk for <b>' + esc(org.short) + '</b> — ' + esc(org.name) + '</div>' : '') +
      O.ui.hstepper(STEPS.map(function (l, i) { return { label: l, state: i + 1 < step ? 'done' : i + 1 === step ? 'current' : '' }; })) + '</div>' +
      '<div class="card"><div class="card-body">' + body + '</div>' + nav + '</div>';
  }

  function doneHtml(s, w, base) {
    var apps = w.done.ids.map(function (id) { return E().app(s, id); }).filter(Boolean);
    return '<div class="card card-pad as-done">' + O.ui.alert('ok', 'Submitted for the investor', apps.length + ' application' + (apps.length > 1 ? 's' : '') + ' created and sent to the ' + esc(O.agency(w.done.org).name) + ' work queue. The investor was notified and can track them online. Receipt printed (demo).') +
      '<div class="card mt-4">' + O.ui.table([{ key: 'id', label: 'Application', render: function (a) { return '<b>' + a.id + '</b>'; } }, { key: 's', label: 'Service', render: function (a) { return esc(O.service(a.serviceId).name); } },
        { key: 'sec', label: 'Sector', render: function (a) { return esc(E().sectorOf(s, a).label); } }, { key: 'st', label: 'Status', render: function (a) { return O.ui.statusChip(a.status); } }], apps) + '</div>' +
      '<div class="row gap-2 mt-4 row-wrap"><a class="btn btn-primary" href="' + (base === '/assist' ? 'index.html#/M11-02' : '#/M11-02') + '">' + icon('list-checks') + 'Open the work queue</a><button class="btn btn-secondary" data-as-reset>' + icon('user-plus') + 'Next walk-in investor</button></div></div>';
  }

  function mount(ctx, root, opts) {
    var base = opts.base;
    O.on(root, 'change', '[data-as-org]', function (e, el) { save(function (w) { w.org = el.value; w.svcs = []; w.data = {}; w.scans = {}; }); O.router.refresh(); });
    O.on(root, 'change', '[data-as-biz]', function (e, el) { save(function (w) { w.biz = el.value; w.verified = false; w.data = {}; w.scans = {}; }); O.router.refresh(); });
    O.on(root, 'click', '[data-as-nid]', function () {
      O.simulate({ system: 'nid', title: 'Biometric check', subtitle: 'Fingerprint scanner at the OSSC desk', steps: ['Reading fingerprint…', 'Matching with National ID…'], result: 'Identity verified' })
        .then(function () { save(function (w) { w.verified = true; }); O.router.refresh(); });
    });
    O.on(root, 'change', '[data-as-svc]', function () { var l = O.$$('[data-as-svc]:checked', root).map(function (c) { return c.getAttribute('data-as-svc'); }); save(function (w) { w.svcs = l; w.scans = {}; }); var b = O.$('[data-as-next]', root); if (b) b.disabled = !l.length; });
    O.cafUi.bind(root, function (k, v) { save(function (w) { w.data = w.data || {}; w.data[k] = v; }); });
    O.on(root, 'click', '[data-as-scan]', function (e, el) {
      var t = el.getAttribute('data-as-scan');
      O.simulate({ system: 'agency', title: 'Desk scanner', steps: ['Scanning…', 'Reading text (OCR)…'], result: 'Saved to the investor\'s Entity Locker' }).then(function () {
        O.store.update(function (s) {
          var w = walk(s, O.persona()), id = O.uid('d');
          s.documents.unshift({ id: id, businessId: w.biz, type: t, title: O.data.CAF_DOCS[t] || t, issuer: 'Scanned at the OSSC desk', number: t.toUpperCase().replace(/-/g, '').slice(0, 4) + '-' + Math.floor(Math.random() * 9000 + 1000), issued: s.meta.today, verified: false });
          w.scans[t] = { id: id, from: 'desk' }; s.session.walkin = w;
        }, { action: 'Document scanned at the OSSC desk', detail: O.data.CAF_DOCS[t] || t });
        O.router.refresh();
      });
    });
    O.on(root, 'click', '[data-as-sign]', function () {
      var cv = O.$('[data-sig]', root), c = cv.getContext('2d'); c.strokeStyle = '#0b2d5c'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(30, 80); for (var x = 30; x < 420; x += 6) c.lineTo(x, 70 + Math.sin(x / 15) * 20); c.stroke();
      setTimeout(function () { save(function (w) { w.signed = O.store.now(); }); O.router.refresh(); }, 300);
    });
    O.on(root, 'click', '[data-as-next]', function (e, el) {
      var n = +el.getAttribute('data-as-next'), s = O.store.get(), w = walk(s, ctx.persona);
      if (n === 3 && problems(s, w).length) { O.go(base + '?step=3&check=1'); O.ui.toast('Some fields need attention', problems(s, w).length + ' field(s) are missing or not valid.', 'warn'); return; }
      if (n === 3) { /* documents already in the locker count as ready */
        save(function (w2, st) { model(w2).docs.forEach(function (dc) { if (w2.scans[dc.type]) return; var d = st.documents.find(function (x) { return x.businessId === w2.biz && x.type === dc.type && (!x.expiry || O.parseDate(x.expiry) >= O.parseDate(st.meta.today)); }); if (d) w2.scans[dc.type] = { id: d.id, from: 'locker' }; }); });
      }
      O.go(base + '?step=' + (n + 1));
    });
    O.on(root, 'click', '[data-as-reset]', function () { O.store.update(function (s) { s.session.walkin = null; }); O.go(base); });
    O.on(root, 'click', '[data-as-submit]', function () {
      var r, w0 = walk(O.store.get(), ctx.persona);
      O.store.update(function (s) {
        var w = walk(s, O.persona()), d = E().newDraft(s, w.biz, w.svcs, 'assisted');
        d.data = O.clone(w.data || {}); Object.keys(w.scans).forEach(function (t) { d.docs['type:' + t] = w.scans[t].id; });
        d.signed = w.signed; d.assistedBy = (O.persona() || {}).id;
        r = E().submitDraft(s, d, 'Cash at OSSC counter');
        r.apps.forEach(function (a) { a.assisted = true; var last = a.timeline[a.timeline.length - 1]; if (last) last.note = (last.note || '') + ' — submitted at the OSSC desk (assisted mode' + (opts.device === 'tablet' ? ', iPad' : '') + ')'; });
        owners(s, w.biz).forEach(function (u) { O.notify.add(s, { to: u.id, type: 'submitted', title: 'Submitted for you at the OSSC desk', body: r.apps.map(function (a) { return a.id + ' — ' + O.service(a.serviceId).name; }).join('; '), link: '#/M9-02', channels: ['app', 'sms'] }); });
        s.session.walkin = { org: w.org, done: { ids: r.apps.map(function (a) { return a.id; }), org: w.org } };
      }, { action: 'Assisted-mode application submitted', detail: w0.svcs.join(', ') });
      if (!r.apps.length) O.ui.toast('Nothing was submitted', 'These services are already applied for by this business.', 'warn');
      else O.ui.toast('Submitted for the investor', r.apps.map(function (a) { return a.id; }).join(', '), 'ok');
      O.router.refresh();
    });
  }

  O.assisted = { render: render, mount: mount, steps: STEPS };
})(window.OSSC);
