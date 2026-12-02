/* =====================================================================
   M7 Common Application Form (CAF) + M8 Payments
   M7-01 Apply for Services (linked to the KYA plan; duplicates prevented)
   M7-02 dynamic, metadata-driven wizard (O.caf engine, js/data/service-metadata.js):
   investor → entity → project → financial → service-specific → documents →
   review → declaration — only the sections the selected services need
   → M8-01 fee summary → M8-02 payment method → M8-03 status → M8-04
   e-receipt → M7-08 submission confirmation.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var INV = ['investor'];

  /* ---------- helpers ---------- */
  function biz(s) { return O.business(); }
  /* Existing (open or approved) application for the same project and approval — prevents duplicates (spec §7.5) */
  function existing(s, bizId, svc) { return s.applications.filter(function (a) { return a.businessId === bizId && a.serviceId === svc && ['rejected', 'withdrawn'].indexOf(a.status) === -1; }).pop(); }
  /* M7-01: the documents a service needs, one below another, and whether each is already in the Entity Locker */
  function svcDocs(s, bizId, svc) {
    var need = O.caf.build([svc]).docs, mine = O.engine.docsFor(s, bizId), today = s.meta.today;
    if (!need.length) return '<p class="text-xs text-muted mb-0">No documents are required for this service.</p>';
    var have = 0;
    var rows = need.map(function (dc) {
      var ok = (O.data.CAF_DOC_LOCKER[dc.type] || []).concat([dc.type]);
      var cand = mine.filter(function (x) { return ok.indexOf(x.type) > -1; });
      var valid = cand.filter(function (x) { return !x.expiry || x.expiry >= today; }).pop(), old = cand.pop();
      var st = valid ? '<span class="sd-st ok">' + icon('circle-check', 'ic-sm') + 'In Entity Locker · ' + esc(valid.title) + (valid.number ? ' · ' + esc(valid.number) : '') + '</span>'
        : old ? '<span class="sd-st warn">' + icon('triangle-alert', 'ic-sm') + 'In Entity Locker but expired on ' + O.fmt.date(old.expiry) + ' — upload a valid copy</span>'
        : '<span class="sd-st no">' + icon('file-up', 'ic-sm') + 'Not in Entity Locker — upload in the form</span>';
      if (valid) have++;
      return '<li class="sd-row' + (valid ? ' ok' : '') + '"><div class="grow"><b>' + esc(dc.label) + '</b> ' + (dc.required === false ? '<span class="tag">Optional</span>' : '<span class="tag">Mandatory</span>') +
        (dc.condition ? '<div class="text-xs text-muted">Only if: ' + esc(dc.condition) + '</div>' : '') + '</div>' + st + '</li>';
    }).join('');
    return '<div class="sd-head text-xs">' + icon('folder-open', 'ic-sm') + ' <b>Documents required (' + need.length + ')</b> · ' + have + ' of ' + need.length + ' already in your Entity Locker</div><ol class="sd-list">' + rows + '</ol>';
  }
  function stateChip(a) { return !a ? '' : a.status === 'approved' ? ui.chip('Approved', 'ok', 'circle-check') : ui.chip('Applied · ' + O.workflow.status(a.status).label, 'info', 'send'); }

  /* ---------------- M7-01 Apply for Services (linked to KYA) ---------------- */
  O.screen({
    id: 'M7-01', route: '/M7-01', area: 'investor', roles: INV, title: 'Apply for services', keep: true,
    render: function (ctx) {
      var s = ctx.state, u = ctx.persona, qp = ctx.query.plan && E().plan(s, ctx.query.plan);
      var b = qp ? s.businesses.find(function (x) { return x.id === qp.businessId; }) : biz(s);
      if (!b) return O.casework.banner(s, b && b.id) + O.shell.wsHead('Apply for services') + ui.empty({ icon: 'building-2', title: 'No project yet', action: '<a class="btn btn-primary" href="#/M2-01?new=1">' + icon('sparkles') + 'Make a plan</a>' });
      var plan = ctx.query.plan ? E().plan(s, ctx.query.plan) : E().plansFor(s, u).filter(function (p) { return p.businessId === b.id; }).pop();
      var pre = (ctx.query.services || ctx.query.add || '').split(',').filter(Boolean);
      var row = function (svc, extra) {
        var x = O.service(svc), ex = existing(s, b.id, svc), deps = (O.data.KYA_DEPENDS[svc] || []).filter(function (dep) { var a = existing(s, b.id, dep); return !(a && a.status === 'approved'); });
        var on = !ex && pre.indexOf(svc) > -1;
        return '<div class="svc-item' + (on ? ' open' : '') + '"><label class="svc-pick' + (ex ? ' taken' : '') + '"><input type="checkbox" data-pick="' + svc + '"' + (ex ? ' disabled' : on ? ' checked' : '') + '><span class="grow"><b>' + esc(x.name) + '</b> ' + (O.tierTag && x.tier ? O.tierTag(x.tier) : '') + (x.channel === 'offline' && !b.greenChannel ? '<span class="tag">' + icon('truck', 'ic-sm') + 'Paper office · Case Manager</span>' : '') + '<span class="text-xs text-muted"> · ' + esc(O.agency(x.agency).name) + ' · ' + esc(x.slaText) + (x.fee ? ' · NPR ' + O.fmt.num(E().feeNpr(x)) : '') + '</span>' +
          (extra ? '<div class="text-xs text-muted">' + esc(extra) + '</div>' : '') + (!ex && deps.length ? '<div class="text-xs dep-note">' + icon('git-branch', 'ic-sm') + ' Usually after: ' + deps.map(function (dd) { return O.service(dd).name; }).join(', ') + '</div>' : '') + '</span>' + stateChip(ex) +
          (ex ? '<a class="text-xs" href="#/M9-03/' + ex.id + '">' + ex.id + '</a>' : '') + '</label>' +
          (ex ? '' : '<div class="svc-docs" data-docs="' + svc + '"><div class="svc-docs-in">' + svcDocs(s, b.id, svc) + '</div></div>') + '</div>';
      };
      var rec = plan ? E().roadmapFor(plan.answers).map(function (rm, k) {
        var items = plan.items.filter(function (i) { return i.road === rm.key; });
        var info = rm.key === 'intent' && O.data.HYDRO_INTENT ? O.data.HYDRO_INTENT.map(function (x) { return '<div class="pick-info">' + icon('circle-check', 'ic-sm') + '<span><b>' + esc(x.name) + '</b> — ' + esc(x.how) + '</span></div>'; }).join('') : '';
        if (!items.length && !info) return '';
        return '<div class="pick-group stage-' + (k % 6) + '"><h5><span class="stage-n">' + (k + 1) + '</span>' + esc(rm.label) + ' <span class="text-xs text-muted">' + esc(rm.sub) + '</span>' + (info && !items.length ? ' <span class="tag">No application needed</span>' : '') + '</h5>' + info + items.map(function (i) { return row(i.svc, i.why); }).join('') + '</div>';
      }).join('') : '';
      var inPlan = plan ? plan.items.map(function (i) { return i.svc; }) : [];
      var others = O.data.services.filter(function (x) { return inPlan.indexOf(x.id) === -1; });
      var switcher = (u.businesses || []).length > 1 ? '<label class="row gap-2 text-sm">Project: <select class="select" style="width:auto" data-biz>' + u.businesses.map(function (id) { var bb = s.businesses.find(function (x) { return x.id === id; }) || {}; return '<option value="' + id + '"' + (id === b.id ? ' selected' : '') + '>' + esc(bb.name) + '</option>'; }).join('') + '</select></label>' : '';
      return O.casework.banner(s, b.id) + O.shell.wsHead('Apply for services', 'Approvals recommended for <b>' + esc(b.name) + '</b> come first. Tick one or several — one Common Application Form collects the shared information once.', switcher, [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Apply for services' }]) +
        (u.kyc !== 'verified' ? ui.alert('warn', 'Identity verification pending', 'You can prepare the form, but you can submit only after your identity is verified. <a href="#/M4-02">Verify now</a>') : '') +
        '<div class="apply-wrap mt-4"><div class="col gap-4">' +
          '<section class="card card-pad"><div class="row row-between mb-2"><h3 class="mb-0">' + icon('sparkles') + ' Recommended for this project</h3>' + (plan ? '<a class="text-sm" href="#/M9-04?plan=' + plan.id + '">Plan ' + plan.id + '</a>' : '') + '</div>' +
            (plan ? rec : ui.alert('info', 'No approval plan for this project yet', 'Make a plan with NSWIIF AI to see the approvals this project needs. You can still pick services from the catalogue below. <a href="#/M2-01?new=1"><b>Make a plan</b></a>')) + '</section>' +
          '<details class="card card-pad"' + (plan ? '' : ' open') + '><summary><b>' + icon('library') + ' Other services from the catalogue</b> <span class="text-xs text-muted">(' + others.length + ')</span></summary><div class="mt-2">' + others.map(function (x) { return row(x.id); }).join('') + '</div></details></div>' +
          '<aside class="card card-pad apply-sum"><h4>' + icon('package') + ' Your selection</h4><div data-sum></div><button class="btn btn-primary btn-block btn-lg mt-4" data-start disabled>' + icon('square-pen') + 'Continue to the application form</button>' +
            '<p class="text-xs text-muted mt-2 mb-0">' + icon('info', 'ic-sm') + ' Applied and approved services are greyed out so the same approval is not applied for twice.</p></aside></div>';
    },
    mount: function (ctx, root) {
      var s = O.store.get(), qp = ctx.query.plan && E().plan(s, ctx.query.plan), b = qp ? s.businesses.find(function (x) { return x.id === qp.businessId; }) : biz(s), plan = ctx.query.plan ? E().plan(s, ctx.query.plan) : E().plansFor(s, ctx.persona).filter(function (p) { return b && p.businessId === b.id; }).pop();
      function sel() { return O.$$('[data-pick]:checked', root).map(function (c) { return c.getAttribute('data-pick'); }); }
      function sum() {
        var l = sel(), f = E().fees(l), ags = l.map(function (id) { return O.service(id).agency; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
        var model = l.length ? O.caf.build(l) : null;
        O.$('[data-sum]', root).innerHTML = '<dl class="kv"><dt>Approvals</dt><dd>' + l.length + '</dd><dt>Agencies</dt><dd>' + (ags.map(function (a) { return O.agency(a).short; }).join(', ') || '—') + '</dd><dt>Fees</dt><dd>NPR ' + O.fmt.num(f.total) + '</dd>' +
          (model ? '<dt>Form</dt><dd>' + Object.keys(model.sections).reduce(function (n, k) { return n + model.sections[k].fields.length; }, 0) + ' fields (' + model.totalRequested + ' before merging) · ' + model.docs.length + ' documents</dd>' : '') + '</dl>';
        O.$('[data-start]', root).disabled = !l.length;
      }
      function docs() { O.$$('[data-pick]', root).forEach(function (c) { var it = c.closest('.svc-item'); if (it) it.classList.toggle('open', c.checked); }); }
      O.on(root, 'change', '[data-pick]', function () { docs(); sum(); }); docs(); sum();
      var bs = O.$('[data-biz]', root); if (bs) bs.addEventListener('change', function () { O.store.update(function (st) { st.session.businessId = bs.value; }); O.go('/M7-01'); });
      O.on(root, 'click', '[data-start]', function () {
        var d, l = sel();
        O.store.update(function (st) { st.session.businessId = b.id; d = E().newDraft(st, b.id, l, plan ? 'kya' : 'catalogue'); d.planId = plan ? plan.id : null; var pp = O.persona(); if (pp && pp.role === 'casemanager') { d.assistedBy = pp.id; var ac = E().actingFor(st, b.id); E().logCase(st, ac.caseId, 'Started an application form for ' + l.map(function (x) { return O.service(x).name; }).join(', ') + ' on behalf of ' + ac.onBehalfName); } }, { action: 'CAF draft created', detail: l.join(', ') });
        O.go('/M7-02/' + d.id);
      });
    }
  });

  /* ---------------- M7-02 … M7-07 Dynamic CAF wizard (metadata-driven) ---------------- */
  var saveTimer = null;
  function draftId(ctx) { var s = ctx.state; return ctx.params.id || ctx.params.rest || ((s.drafts || []).filter(function (x) { return x.status === 'draft'; }).pop() || {}).id; }
  /* Field controls are shared with assisted mode and the Form Builder preview (js/core/caf-ui.js) */
  function fieldHtml(fd, d, pf, err) { return O.cafUi.fieldHtml(fd, d, pf, err); }
  function wizard(ctx, forcedStep) {
    var s = ctx.state, id = draftId(ctx), d = E().draft(s, id);
    if (!d) return ui.empty({ icon: 'file-question', title: 'No application form open', text: 'Start by choosing services.', action: '<a class="btn btn-primary" href="#/M7-01">Apply for services</a>' });
    if (d.status === 'submitted') return ui.empty({ icon: 'circle-check', title: 'This application has been submitted', action: '<a class="btn btn-primary" href="#/M7-08/' + d.id + '">See confirmation</a>' });
    var model = O.caf.build(d.services), steps = O.caf.steps(model), pf = O.caf.prefill(s, d), probs = O.caf.validate(model, d, pf);
    var step = forcedStep || ctx.query.step || d.step; if (!steps.some(function (x) { return x.key === step; })) step = steps[0].key;
    var idx = steps.findIndex(function (x) { return x.key === step; }), errOf = function (k) { var p = probs.find(function (x) { return x.key === k; }); return p && ctx.query.check ? p.text.replace(/^.*? (is|must|not) /, '$1 ') : null; };
    var stepper = ui.stepper(steps.map(function (x, i) { var bad = probs.some(function (p) { return p.step === x.key; }); return { label: x.label, state: x.key === step ? 'current' : (bad && i < idx ? 'error' : i < idx ? 'done' : ''), href: '#/M7-02/' + d.id + '?step=' + x.key }; }));
    var body = '', sec = model.sections[step];
    if (sec && step !== 'service') body = sec.fields.filter(function (fd) { return O.caf.visible(fd, d, pf); }).map(function (fd) { return fieldHtml(fd, d, pf, errOf(fd.key)); }).join('');
    if (step === 'service') body = d.services.map(function (svc) {
      var list = sec.fields.filter(function (fd) { return fd.svc === svc && O.caf.visible(fd, d, pf); });
      return '<div class="annex"><h4>' + icon('file-plus-2', 'ic-sm') + ' ' + esc(O.service(svc).name) + ' <span class="text-xs text-muted">· ' + esc(O.agency(O.service(svc).agency).name) + '</span></h4>' + (list.length ? list.map(function (fd) { return fieldHtml(fd, d, pf, errOf(fd.key)); }).join('') : '<p class="text-sm text-muted mb-0">No extra questions for this service.</p>') + '</div>';
    }).join('');
    if (step === 'documents') {
      var docs = E().docsFor(s, d.businessId);
      body = '<p class="text-2">Each document is asked for once, even if several approvals need it. Pick it from your Entity Locker or upload it now.</p>' + model.docs.map(function (dc) {
        var okTypes = (O.data.CAF_DOC_LOCKER[dc.type] || []).concat([dc.type]), chosen = d.docs['type:' + dc.type], cand = docs.filter(function (x) { return okTypes.indexOf(x.type) > -1; });
        return '<div class="doc-req' + (chosen ? ' ok' : '') + '"><span class="dr-ic">' + icon(chosen ? 'circle-check' : 'file-up') + '</span><div class="grow"><b>' + esc(dc.label) + '</b> ' + (dc.required === false ? '<span class="tag">Optional</span>' : '<span class="tag">Mandatory</span>') + (dc.notes && dc.notes.length ? '<div class="text-xs">' + icon('info', 'ic-sm') + ' ' + esc(dc.notes.join(' · ')) + '</div>' : '') + (dc.condition ? '<div class="text-xs text-muted">Only if: ' + esc(dc.condition) + '</div>' : '') + '<div class="text-xs text-muted">Needed by: ' + dc.usedBy.map(function (x) { return O.agency(O.service(x).agency).short; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(', ') + '</div>' +
          '<select class="select mt-2" data-docpick="' + dc.type + '"><option value="">' + (cand.length ? 'Choose from locker…' : 'Nothing in the locker yet') + '</option>' + cand.map(function (x) { return '<option value="' + x.id + '"' + (chosen === x.id ? ' selected' : '') + '>' + esc(x.title + ' · ' + x.number) + '</option>'; }).join('') + '</select></div>' +
          '<button class="btn btn-secondary btn-sm" data-upload="' + dc.type + '">' + icon('upload', 'ic-sm') + 'Upload</button></div>';
      }).join('') + '<button class="link-btn text-sm mt-4" data-upload-all>' + icon('wand-sparkles', 'ic-sm') + 'Upload all sample documents (demo)</button>';
    }
    if (step === 'review') {
      var parts = O.caf.split(model, d, pf), nf = Object.keys(model.sections).reduce(function (n, k) { return n + model.sections[k].fields.length; }, 0);
      var offSv = (s.businesses.find(function (x) { return x.id === d.businessId; }) || {}).greenChannel ? [] : d.services.filter(function (x) { return O.service(x).channel === 'offline'; });
      body = (offSv.length ? ui.alert('info', 'Paper submission handled by your Case Manager', offSv.map(function (x) { var sv = O.service(x), l = (sv.legs || [])[0] || {}; return '<b>' + esc(sv.name) + '</b> → ' + esc(O.agency(l.office || sv.agency).name); }).join('<br>') + '<br>These offices still work on paper. You submit and pay here once; your Case Manager prints the form, delivers the signed copies, follows each office step and uploads the decision to your Entity Locker.', 'truck') : '') +
        (probs.length ? ui.alert('warn', probs.length + ' item(s) to complete before you can submit', '') + '<ul class="fix-list">' + probs.map(function (p) { return '<li><a href="#/M7-02/' + d.id + '?step=' + p.step + '&check=1">' + icon('circle-alert', 'ic-sm') + esc(p.text) + '</a></li>'; }).join('') + '</ul>' : ui.alert('ok', 'Everything is complete', 'Review the information below, then sign the declaration.')) +
        '<p class="text-sm text-2 mt-4">' + icon('link', 'ic-sm') + ' You answered <b>' + nf + '</b> questions instead of <b>' + model.totalRequested + '</b> — shared information was collected once.</p>' +
        O.data.CAF_SECTIONS.filter(function (x) { return model.sections[x.key] && model.sections[x.key].fields.length && x.key !== 'service'; }).map(function (x) {
          return '<details class="review-sec" open><summary><b>' + esc(x.label) + '</b> <a class="text-xs" href="#/M7-02/' + d.id + '?step=' + x.key + '">Edit</a></summary><dl class="kv">' + model.sections[x.key].fields.filter(function (fd) { return O.caf.visible(fd, d, pf); }).map(function (fd) { return '<dt>' + esc(fd.label) + '</dt><dd>' + (esc(O.caf.value(d, pf, fd.key)) || '<span class="text-bad">—</span>') + '</dd>'; }).join('') + '</dl></details>';
        }).join('') +
        '<h4 class="mt-5">What each agency will receive</h4>' + d.services.map(function (svc) {
          var p = parts[svc];
          return '<details class="review-sec"><summary><b>' + esc(O.service(svc).name) + '</b> <span class="text-xs text-muted">→ ' + esc(O.agency(O.service(svc).agency).name) + ' · ' + Object.keys(p.fields).length + ' fields · ' + p.docs.length + '/' + p.docTypes.length + ' documents</span></summary><dl class="kv">' +
            Object.keys(p.fields).map(function (k) { return '<dt>' + esc(k) + '</dt><dd>' + (esc(p.fields[k]) || '—') + '</dd>'; }).join('') + '</dl></details>';
        }).join('');
    }
    var cmActing = O.persona() && O.persona().role === 'casemanager', kycUser = cmActing ? (E().ownerOf(s, d.businessId) || { kyc: 'verified' }) : O.persona();
    if (step === 'declaration' && cmActing) {
      /* Case Manager: the investor authorises the submission; the Case Manager never signs as the investor (brief 2 §10.6) */
      var f2 = E().fees(d.services);
      body = '<div class="declaration"><p>Declaration of <b>' + esc(O.caf.value(d, pf, 'investor.name')) + '</b> (applicant): the information in this application and the attached documents is true and complete, and the NSWIIF may share it with the agencies that process the applications.</p></div>' +
        O.authz.authHtml(s, d.businessId, d.services, d.authState) +
        (probs.length ? '<div class="mt-4">' + ui.alert('warn', 'Complete the form first', probs.length + ' item(s) are missing — see Review.') + '</div>' : '') +
        '<div class="card card-pad mt-4" style="box-shadow:none"><div class="row row-between"><b>Total to pay</b><b class="text-lg">' + (f2.total ? 'NPR ' + O.fmt.num(f2.total) : 'No fee') + '</b></div><p class="text-xs text-muted mb-0">Submitted by you on behalf of the investor; the investor is the applicant.</p></div>';
    }
    if (step === 'declaration' && !cmActing) {
      var u = O.persona(), f = E().fees(d.services);
      body = '<div class="declaration"><p>I, <b>' + esc(O.caf.value(d, pf, 'investor.name')) + '</b>, declare that the information in this application and the attached documents is true and complete. I understand that false information may lead to rejection or cancellation under the prevailing law, and I consent to the NSWIIF sharing this information with the agencies that process my applications.</p></div>' +
        '<label class="check mt-4"><input type="checkbox" data-agree' + (d.signed ? ' checked' : '') + '><span>I agree to the declaration above.</span></label>' +
        '<div class="col gap-2 mt-4"><button class="btn btn-secondary" data-sign="otp"' + (d.signed ? ' disabled' : '') + '>' + icon('smartphone') + 'Sign with OTP</button><button class="btn btn-secondary" data-sign="esign"' + (d.signed ? ' disabled' : '') + '>' + icon('signature') + 'Sign with digital signature</button></div>' +
        (d.signed ? '<div class="mt-4">' + ui.alert('ok', 'Signed', 'Signed by ' + esc(u.name) + ' on ' + O.fmt.dateTime(d.signed) + '.') + '</div>' : '') +
        (probs.length ? '<div class="mt-4">' + ui.alert('warn', 'Complete the form first', probs.length + ' item(s) are missing — see Review.') + '</div>' : '') +
        '<div class="card card-pad mt-4" style="box-shadow:none"><div class="row row-between"><b>Total to pay</b><b class="text-lg">' + (f.total ? 'NPR ' + O.fmt.num(f.total) : 'No fee') + '</b></div><p class="text-xs text-muted mb-0">One payment; the money is split to each agency automatically.</p></div>' +
        (u.kyc !== 'verified' ? '<div class="mt-4">' + ui.alert('warn', 'You cannot submit yet', 'Your identity verification is pending. <a href="#/M4-02">Verify now</a>') + '</div>' : '');
    }
    var help = { investor: 'From your verified account (e-KYC). Fields marked "Used by" are shared by several approvals and asked once.', entity: 'Fields from agency systems are locked. Until the company is registered, the number shows "Will be issued".', project: 'Filled in from your Know Your Approvals plan — check and complete.', financial: 'Used by the approvals that need investment information.', service: 'Only questions for the approvals you selected appear here.', documents: 'Each document once; several agencies can use the same file.', review: 'Each agency receives only its own fields and documents.', declaration: 'Sign with an OTP or a digital signature, then pay once for all approvals.' }[step] || '';
    var next = steps[idx + 1];
    return O.casework.banner(s, d.businessId) + O.shell.wsHead('Common Application Form', d.services.map(function (x) { return esc(O.service(x).name); }).join(' · '), '<span class="autosave" data-autosave>' + icon('circle-check', 'ic-sm') + ' Saved</span><a class="btn btn-ghost" href="#/M9-01">Save and exit</a>', [{ label: 'Apply for services', href: '#/M7-01' }, { label: 'Application form' }]) +
      '<div class="caf"><aside class="card card-pad caf-steps">' + stepper + '</aside>' +
      '<section class="card"><div class="card-head"><h3>' + (idx + 1) + '. ' + esc(steps[idx].label) + '</h3><span class="text-sm text-muted">Step ' + (idx + 1) + ' of ' + steps.length + '</span></div><div class="card-body caf-form" data-form>' + body + '</div>' +
      '<div class="card-foot row row-between"><a class="btn btn-ghost' + (idx === 0 ? ' disabled' : '') + '" href="#/M7-02/' + d.id + '?step=' + (steps[idx - 1] || steps[0]).key + '">' + icon('arrow-left') + 'Back</a>' +
      (step === 'declaration' ? '<button class="btn btn-primary" data-topay' + (d.signed && !probs.length && kycUser.kyc === 'verified' ? '' : ' disabled') + '>' + icon('credit-card') + (E().fees(d.services).total ? 'Continue to payment' : 'Submit') + '</button>' : '<a class="btn btn-primary" href="#/M7-02/' + d.id + '?step=' + next.key + '">Save and continue' + icon('arrow-right') + '</a>') + '</div></section>' +
      '<aside class="col gap-4 caf-help"><div class="help-panel"><h5>' + icon('lightbulb') + ' Guidance</h5><p class="text-sm mb-0">' + esc(help) + '</p></div>' +
      '<div class="card card-pad text-sm"><b>' + icon('scale', 'ic-sm') + ' Legal basis</b><p class="mb-0 mt-2">' + d.services.map(function (x) { return esc(O.service(x).legal || O.agency(O.service(x).agency).name + ' procedures'); }).join('<br>') + '</p></div>' +
      '<div class="card card-pad text-sm"><button class="btn btn-secondary btn-block btn-sm" data-ask>' + icon('sparkles', 'ic-sm') + 'Ask NSWIIF AI</button><button class="btn btn-ghost btn-block btn-sm mt-2" data-talk>' + icon('headset', 'ic-sm') + 'Talk to an officer</button></div></aside></div>';
  }

  function wizardMount(ctx, root) {
    var s = ctx.state, id = draftId(ctx), d = E().draft(s, id); if (!d) return;
    var model = O.caf.build(d.services), steps = O.caf.steps(model), step = ctx.query.step || d.step || steps[0].key;
    if (d.step !== step) O.store.update(function (st) { E().draft(st, id).step = step; });
    /* fields that other fields depend on (showIf) trigger a re-render */
    var triggers = []; Object.keys(model.sections).forEach(function (k) { model.sections[k].fields.forEach(function (fd) { if (fd.showIf) triggers.push(fd.svc ? fd.svc + '.' + fd.showIf.field : fd.showIf.field); }); });
    function save(fn) { O.store.update(function (st) { var x = E().draft(st, id); fn(x); x.savedAt = O.store.now(); }); var a = O.$('[data-autosave]', root); if (a) a.innerHTML = icon('circle-check', 'ic-sm') + ' Saved just now'; }
    O.cafUi.bind(root, function (k, v) { save(function (x) { x.data[k] = v; }); if (triggers.indexOf(k) > -1) O.router.refresh(); });
    O.$$('[data-docpick]', root).forEach(function (el) { el.addEventListener('change', function () { save(function (x) { x.docs['type:' + el.getAttribute('data-docpick')] = el.value || null; }); O.router.refresh(); }); });
    function quickUpload(types) {
      return O.simulate({ system: 'agency', title: 'Secure upload', subtitle: 'Saving to your Entity Locker', steps: ['Uploading and scanning for viruses…', 'Reading key fields (OCR)…'], result: types.length + ' document(s) saved to your locker' }).then(function () {
        O.store.update(function (st) {
          var dr = E().draft(st, id);
          types.forEach(function (t) {
            var docId = O.uid('d');
            st.documents.unshift({ id: docId, businessId: dr.businessId, type: t, title: O.data.CAF_DOCS[t] || t, issuer: 'Self-uploaded', number: t.toUpperCase().replace(/-/g, '').slice(0, 4) + '-' + Math.floor(Math.random() * 9000 + 1000), issued: st.meta.today, expiry: t === 'passport' ? '2031-07-02' : null, status: t === 'passport' ? 'verified' : 'self', kind: 'uploaded' });
            dr.docs['type:' + t] = docId;
          });
        }, { action: 'Documents uploaded in CAF', detail: types.join(', ') });
        O.router.refresh();
      });
    }
    O.on(root, 'click', '[data-upload]', function (e, el) { quickUpload([el.getAttribute('data-upload')]); });
    O.on(root, 'click', '[data-upload-all]', function () { var dd = E().draft(O.store.get(), id); quickUpload(model.docs.map(function (x) { return x.type; }).filter(function (t) { return !dd.docs['type:' + t]; })); });
    O.on(root, 'click', '[data-sign]', function (e, el) {
      if (!O.$('[data-agree]', root).checked) { O.ui.toast('Tick the declaration first', '', 'warn'); return; }
      var otp = el.getAttribute('data-sign') === 'otp';
      O.simulate(otp ? { system: 'otp', steps: ['Sending OTP to your mobile…', 'OTP confirmed'], result: 'Signed with OTP' } : { system: 'esign', steps: ['Reading your signing certificate…', 'Applying digital signature…'], result: 'Digitally signed' })
        .then(function () { save(function (x) { x.signed = O.store.now(); x.signMethod = otp ? 'OTP' : 'Digital signature'; }); O.router.refresh(); });
    });
    if (O.persona() && O.persona().role === 'casemanager') O.authz.mount(root, { biz: function () { return E().draft(O.store.get(), id).businessId; }, set: function (patch) {
      O.store.update(function (st) { var x = E().draft(st, id); if ('auth' in patch) { x.authState = patch.auth; if (patch.auth && patch.auth.record) { x.authorization = patch.auth.record; x.signed = patch.auth.record.at; x.signMethod = patch.auth.record.label + ' (investor, collected by the Case Manager)'; } else { x.authorization = null; x.signed = null; } } });
      O.router.refresh(); } });
    O.on(root, 'click', '[data-topay]', function () {
      if (E().fees(d.services).total) { O.go('/M8-01/' + id); return; }
      O.store.update(function (st) { E().submitDraft(st, E().draft(st, id), 'No fee payable'); }, { action: 'CAF submitted (no fee)', target: id }); O.go('/M7-08/' + id);
    });
    O.on(root, 'click', '[data-ask]', function () { if (O.chatbot && O.chatbot.open) O.chatbot.open(); });
    O.on(root, 'click', '[data-talk]', function () { O.ui.toast('Request sent', 'Your NSWIIF case manager will call you within one working day.', 'ok'); });
  }

  O.screen({ id: 'M7-02', route: '/M7-02/:id', area: 'investor', roles: INV, title: 'Application form', keep: true, render: function (c) { return wizard(c); }, mount: wizardMount });
  [['M7-03', 'entity', 'Prefilled fields'], ['M7-04', 'service', 'Service-specific information'], ['M7-05', 'documents', 'Documents'], ['M7-06', 'review', 'Review and check'], ['M7-07', 'declaration', 'Declaration and sign']].forEach(function (x) {
    O.screen({ id: x[0], route: '/' + x[0], area: 'investor', roles: INV, title: x[2], keep: true,
      render: function (c) { c.query.step = x[1]; return wizard(c, x[1]); }, mount: function (c, r) { c.query.step = x[1]; wizardMount(c, r); } });
  });

  /* ---------------- M8-01 Fee summary ---------------- */
  /* Payment opens only for a complete, signed form (guards direct links) */
  function notReady(s, d) {
    if (!d || d.status !== 'draft') return null;
    var probs = O.caf.validate(O.caf.build(d.services), d, O.caf.prefill(s, d));
    if (!probs.length && d.signed) return null;
    return ui.empty({ icon: 'file-warning', title: 'Complete the application form first', text: probs.length ? probs.length + ' item(s) still to complete.' : 'Sign the declaration first.', action: '<a class="btn btn-primary" href="#/M7-02/' + d.id + '?step=' + (probs.length ? 'review&check=1' : 'declaration') + '">Open the form</a>' });
  }
  function draftFromCtx(ctx) { var s = ctx.state; return E().draft(s, ctx.params.id || ctx.params.rest) || (s.drafts || []).filter(function (x) { return x.status === 'draft'; }).pop(); }
  O.screen({
    id: 'M8-01', route: '/M8-01/:id', aliases: ['/M8-01'], area: 'investor', roles: INV, title: 'Fee summary',
    render: function (ctx) {
      var d = draftFromCtx(ctx);
      if (!d) return ui.empty({ icon: 'receipt', title: 'Nothing to pay', action: '<a class="btn btn-primary" href="#/M8-05">Payment history</a>' });
      var nr = notReady(ctx.state, d); if (nr) return nr;
      var f = E().fees(d.services);
      return O.shell.wsHead('Fee summary', 'All fees for this application in one payment. The money is split to each agency automatically.', null, [{ label: 'Application form', href: '#/M7-02/' + d.id + '?step=declaration' }, { label: 'Fee summary' }]) +
        '<div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr);align-items:start"><div class="card">' +
        '<table class="table"><thead><tr><th>Service</th><th>Agency</th><th class="num">Fee (NPR)</th></tr></thead><tbody>' + f.lines.map(function (l) {
          return '<tr><td><b>' + esc(l.svc.name) + '</b>' + (l.todo ? ' <span class="text-xs text-muted">(illustrative)</span>' : '') + '</td><td>' + esc(l.agency.name) + '</td><td class="num">' + O.fmt.num(l.amount) + '</td></tr>';
        }).join('') + (f.charge ? '<tr><td>NSWIIF e-service charge</td><td>Invest Nepal</td><td class="num">' + O.fmt.num(f.charge) + '</td></tr><tr><td>VAT on service charge (13%)</td><td>IRD</td><td class="num">' + O.fmt.num(f.tax) + '</td></tr>' : '') +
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
      var nr = notReady(ctx.state, d); if (nr) return nr;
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
          O.simulate({ system: 'agency', title: 'NSWIIF integration layer', subtitle: 'Routing to agencies', steps: ['Sending applications to agency systems…', 'Receiving acknowledgements…'], result: r.apps.length + ' applications acknowledged' })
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
        '<div class="card receipt"><div class="row row-between"><div class="row gap-2"><img src="assets/emblem.png" alt="" style="width:52px"><div><b>Invest Nepal</b><div class="text-sm text-muted">National Single Window for Industry and Investment Facilitation · e-receipt</div></div></div><div class="cert-qr">' + O.qrSvg('http://localhost:8090/index.html#/verify?no=' + encodeURIComponent(p.id)) + '<span>Verify</span></div></div><hr>' +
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
        '<h4 class="mt-5">What happens next</h4><ol class="text-2"><li>The NSWIIF checks your application is complete (usually the same day).</li><li>Each agency reviews its part. If they need anything, you get <b>one</b> consolidated query and the time clock pauses until you reply.</li><li>Certificates arrive in your Entity Locker, and your plan moves to the next stage.</li></ol>' +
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
