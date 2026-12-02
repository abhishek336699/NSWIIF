/* =====================================================================
   CAF completion modes (brief 2 §7)
   - M7-02 first asks how to complete the form: MANUAL (the existing
     step-by-step wizard, unchanged) or AI-ASSISTED.
   - M7-AI  AI-assisted CAF:
       1. document collection (list from the service form configuration)
       2. "Process documents" (only then does the agent start)
       3. scanning and extraction (agent steps per document)
       4. ONE continuous, scrollable form — every section, one field per
          row, no wizard or accordion — filled field by field by the agent,
          which highlights the active field and scrolls down to the end
       5. review: every field editable, missing ones marked; validation,
          then the declaration, signature and payment of the manual flow.
   The extraction is a clearly labelled SIMULATION using sample documents.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var ROLES = ['investor', 'casemanager'];
  var SRC = { investor: 'Passport / national ID', entity: 'Certificate of incorporation and MoA', project: 'Project report (DPR)', financial: 'Project report and bank letter', service: 'Supporting documents' };
  var running = null;

  function draftOf(s, id) { return E().draft(s, id); }
  function save(id, fn) { O.store.update(function (st) { var d = E().draft(st, id); d.ai = d.ai || { stage: 'docs', filled: {}, missing: {}, edited: {} }; fn(d, st); d.savedAt = O.store.now(); }); }

  /* ---------- Mode choice (shown once per draft by M7-02) ---------- */
  function chooser(c, d) {
    var m = O.caf.build(d.services), n = Object.keys(m.sections).reduce(function (k, x) { return k + m.sections[x].fields.length; }, 0);
    return O.casework.banner(c.state, d.businessId) + O.shell.wsHead('How do you want to complete the application?', d.services.map(function (x) { return esc(O.service(x).name); }).join(' · '), null, [{ label: 'Apply for services', href: '#/M7-01' }, { label: 'Choose a mode' }]) +
      '<div class="mode-grid">' +
        '<button class="card mode-card" data-mode="manual"><span class="mc-ic">' + icon('square-pen') + '</span><b>Manual mode</b><span class="text-sm text-2">Fill the Common Application Form step by step, with the details already in your profile prefilled. Attach documents from your Entity Locker.</span><span class="text-xs text-muted">' + n + ' fields · ' + m.docs.length + ' documents</span><span class="btn btn-secondary btn-sm">Fill it myself</span></button>' +
        '<button class="card mode-card ai" data-mode="ai"><span class="mc-ic">' + icon('sparkles') + '</span><b>AI-assisted mode</b><span class="text-sm text-2">Upload your supporting documents. NSWIIF AI reads them and fills the form for you, field by field. You check, correct and complete every field before submitting.</span><span class="text-xs text-muted">Same ' + n + ' fields and ' + m.docs.length + ' documents · ' + ui.simTag() + '</span><span class="btn btn-primary btn-sm">' + icon('sparkles', 'ic-sm') + 'Let NSWIIF AI fill it</span></button>' +
      '</div><p class="text-xs text-muted mt-2">Both modes use the same form and document configuration (set by the NSWIIF administrator). You can switch to the manual form at any time.</p>';
  }
  var M702 = O.screenDef('M7-02'), baseRender = M702.render, baseMount = M702.mount;
  M702.render = function (c) {
    var d = draftOf(c.state, c.params.id);
    if (d && d.status === 'draft' && !d.mode && !c.query.step) return chooser(c, d);
    return baseRender(c);
  };
  M702.mount = function (c, root) {
    var d = draftOf(c.state, c.params.id);
    if (d && d.status === 'draft' && !d.mode && !c.query.step) {
      O.on(root, 'click', '[data-mode]', function (e, el) {
        var mode = el.getAttribute('data-mode');
        O.store.update(function (st) { var x = draftOf(st, d.id); x.mode = mode; }, { action: 'CAF mode chosen', detail: mode, target: d.id });
        if (mode === 'ai') O.go('/M7-AI/' + d.id); else O.go('/M7-02/' + d.id + '?step=' + O.caf.steps(O.caf.build(d.services))[0].key);
      });
      return;
    }
    return baseMount(c, root);
  };

  /* ---------- Simulated extraction ---------- */
  var SAMPLE = { text: 'As stated in the document', textarea: null, number: '25', money: '250000000', date: '2027-03-01', email: 'info@company.example', tel: '+977 98510 00000' };
  function extract(fd, pf, sec, ctx) {
    if (fd.type === 'textarea' && sec === 'service') return null; /* free-text explanations are not in the documents */
    if (/landArea|startDate/.test(fd.key)) return null;
    /* a project with a document set (dossier): the values come from its own documents */
    var dv = ctx && O.dossier ? O.dossier.value(ctx.s, ctx.bizId, fd.key) : null;
    if (dv != null && dv !== '') { var opts = fd.type === 'yesno' ? ['Yes', 'No'] : fd.options; if (!opts || !opts.length || opts.indexOf(dv) > -1) return dv; }
    var p = pf[fd.key]; if (p && p[0] != null && String(p[0]).trim() !== '') return String(p[0]);
    if (fd.type === 'select') return (fd.options || [])[0] || null;
    if (fd.type === 'multiselect') return (fd.options || [])[0] || null;
    if (fd.type === 'yesno') return 'Yes';
    var r = fd.validation || {};
    if (fd.type === 'number' || fd.type === 'money') return String(Math.max(r.min || 0, fd.type === 'money' ? 250000000 : 25));
    return SAMPLE[fd.type] || null;
  }
  function order(model, d) {
    var out = [];
    var ok = function (fd) { return !O.caf.sectorOk || O.caf.sectorOk(fd, d); }; /* e.g. hotel beds only on a tourism project's form */
    ['investor', 'entity', 'project', 'financial'].forEach(function (k) { model.sections[k].fields.filter(ok).forEach(function (fd) { out.push({ sec: k, fd: fd }); }); });
    d.services.forEach(function (svc) { model.sections.service.fields.filter(function (fd) { return fd.svc === svc && ok(fd); }).forEach(function (fd) { out.push({ sec: 'service', fd: fd }); }); });
    return out;
  }

  /* ---------- M7-AI screen ---------- */
  function page(c) {
    var s = c.state, d = draftOf(s, c.params.id);
    if (!d) return ui.empty({ icon: 'file-question', title: 'Application form not found', action: '<a class="btn btn-primary" href="#/M7-01">Apply for services</a>' });
    if (d.status === 'submitted') return ui.empty({ icon: 'circle-check', title: 'This application has been submitted', action: '<a class="btn btn-primary" href="#/M7-08/' + d.id + '">See confirmation</a>' });
    var ai = d.ai || { stage: 'docs', filled: {}, missing: {}, edited: {} }, model = O.caf.build(d.services), stage = ai.stage;
    var head = O.shell.wsHead('AI-assisted application', d.services.map(function (x) { return esc(O.service(x).name); }).join(' · '), '<span class="tag tag-sim">' + icon('flask-conical', 'ic-sm') + 'Simulated AI extraction</span><a class="btn btn-ghost" href="#/M7-02/' + d.id + '?step=investor">Switch to the manual form</a>', [{ label: 'Apply for services', href: '#/M7-01' }, { label: 'AI-assisted application' }]) + O.casework.banner(s, d.businessId);
    var stages = ['Upload documents', 'Process documents', 'NSWIIF AI fills the form', 'Review and submit'], si = { docs: 0, processing: 1, filling: 2, review: 3 }[stage] || 0;
    var stepper = '<div class="card card-pad mb-4">' + ui.hstepper(stages.map(function (l, i) { return { label: l, state: i < si ? 'done' : i === si ? 'current' : '' }; })) + '</div>';
    var green = !!(s.businesses.find(function (b) { return b.id === d.businessId; }) || {}).greenChannel, reusedN = Object.keys(ai.reused || {}).length, lockerN = Object.keys(ai.fromLocker || {}).length;
    var listAll = order(model, d), newN = listAll.filter(function (x) { return !(ai.reused || {})[x.fd.key]; }).length;
    var stillNeeded = model.docs.filter(function (x) { return !d.docs['type:' + x.type]; }).length;
    /* journeys O–S: what was retrieved from earlier filings and the Entity Locker */
    var retrieved = green && (reusedN || lockerN) ? ui.alert('ok', 'Information retrieved for this stage', '<b>' + reusedN + '</b> fields come from your earlier filings and your business profile, and <b>' + lockerN + '</b> documents are attached from your Entity Locker. ' + (stillNeeded ? 'Upload only the <b>' + stillNeeded + '</b> new document' + (stillNeeded > 1 ? 's' : '') + ' for this stage — ' : '') + 'NSWIIF AI fills only the <b>' + newN + '</b> new fields.', 'database') : '';
    if (stage === 'docs' || stage === 'processing') {
      var docs = E().docsFor(s, d.businessId), allReq = model.docs.every(function (x) { return x.required === false || d.docs['type:' + x.type]; });
      return head + stepper + retrieved + '<div class="card"><div class="card-head"><div><h3>' + icon('files') + ' 1. Supporting documents</h3><span class="text-sm text-muted">The list comes from the form configuration of the selected services. Each document is asked for once.</span></div>' + (stage === 'docs' ? '<button class="btn btn-secondary btn-sm" data-ai-sample>' + icon('wand-sparkles', 'ic-sm') + (green && lockerN ? 'Upload the new documents (' + stillNeeded + ')' : O.dossier && O.dossier.of(O.dossier.biz(s, d.businessId)) ? 'Upload the project documents' : 'Use the sample documents') + '</button>' : '') + '</div><div class="card-body col gap-2">' +
        model.docs.map(function (x) {
          var mk0 = O.docMarker ? O.docMarker(d.docs['type:' + x.type]) : null;
          if (mk0) { var pl = O.docPlan(s, d, x.type) || { label: mk0.kind === 'link' ? 'Issued in this filing — linked automatically' : 'Not needed yet' }; return '<div class="doc-req ok ' + mk0.kind + '"><span class="dr-ic">' + icon(mk0.kind === 'link' ? 'link' : 'clock') + '</span><div class="grow"><b>' + esc(x.label) + '</b> <span class="tag">' + (mk0.kind === 'link' ? 'Linked' : 'Later stage') + '</span><div class="text-xs text-muted">' + esc(pl.label) + '</div></div>' + ui.chip(mk0.kind === 'link' ? 'Linked' : 'Not needed yet', mk0.kind === 'link' ? 'info' : 'idle') + '</div>'; }
          var got = d.docs['type:' + x.type], gd = got && E().doc(s, got), okTypes = (O.data.CAF_DOC_LOCKER[x.type] || []).concat([x.type]), cand = docs.filter(function (z) { return okTypes.indexOf(z.type) > -1; });
          return '<div class="doc-req' + (got ? ' ok' : '') + '"><span class="dr-ic">' + icon(got ? 'circle-check' : 'file-up') + '</span><div class="grow"><b>' + esc(x.label) + '</b> ' + (x.required === false ? '<span class="tag">Optional</span>' : '<span class="tag">Mandatory</span>') +
            '<div class="text-xs text-muted">' + (got ? ((ai.fromLocker || {})[x.type] ? 'From your Entity Locker · ' : 'Uploaded · ') + esc(gd ? gd.title + ' · ' + gd.number : '') : 'Not uploaded · needed by ' + x.usedBy.map(function (z) { return O.agency(O.service(z).agency).short; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ')) + '</div></div>' +
            (stage === 'docs' && !got ? (cand.length ? '<button class="btn btn-ghost btn-sm" data-ai-locker="' + x.type + '" data-doc="' + cand[0].id + '">From locker</button>' : '') + '<button class="btn btn-secondary btn-sm" data-ai-up="' + x.type + '">' + icon('upload', 'ic-sm') + 'Upload</button>' : got ? ui.chip('Ready', 'ok') : '') + '</div>';
        }).join('') + '</div>' +
        '<div class="card-foot row row-between"><span class="text-sm text-muted">' + (allReq ? 'All mandatory documents are in. NSWIIF AI starts only when you press Process documents.' : 'Upload the mandatory documents to continue.') + '</span><button class="btn btn-primary" data-ai-process' + (allReq && stage === 'docs' ? '' : ' disabled') + '>' + icon('scan-search') + 'Process documents</button></div></div>' +
        (stage === 'processing' ? '<div class="card card-pad mt-4"><h4>' + icon('sparkles') + ' NSWIIF AI is reading your documents</h4><div data-ai-steps></div></div>' : '');
    }
    /* continuous form (filling and review) */
    var list = order(model, d), filledN = list.filter(function (x) { return ai.filled[x.fd.key]; }).length, missingN = list.filter(function (x) { return ai.missing[x.fd.key] && !String((d.data || {})[x.fd.key] || '').trim(); }).length;
    var pv = { data: d.data || {} }, secs = [['investor', 'Section 1 – Investor details'], ['entity', 'Section 2 – Business or entity'], ['project', 'Section 3 – Project details'], ['financial', 'Section 4 – Financial and investment']];
    d.services.forEach(function (svc, i) { secs.push(['svc:' + svc, 'Section ' + (5 + i) + ' – ' + O.service(svc).name]); });
    var row = function (x) {
      var k = x.fd.key, rf = (ai.reused || {})[k], st = ai.edited[k] ? ['Edited by you', 'edited'] : rf ? [/^CAF-/.test(rf) ? 'Retrieved from your earlier filing ' + rf : 'Retrieved from the ' + rf, 'reused'] : ai.missing[k] ? ['Missing — please complete', 'missing'] : ai.filled[k] ? ['AI-extracted — check', 'ai'] : ['Awaiting processing', 'wait'];
      var fd = Object.assign({}, x.fd, { lock: false });
      return '<div class="ai-row ' + st[1] + '" data-ai-key="' + esc(k) + '">' + O.cafUi.fieldHtml(fd, pv, {}, null) + '<span class="ai-tag">' + (st[1] === 'ai' ? icon('sparkles', 'ic-sm') + ' ' : st[1] === 'reused' ? icon('database', 'ic-sm') + ' ' : st[1] === 'missing' ? icon('circle-alert', 'ic-sm') + ' ' : '') + st[0] + (st[1] === 'ai' ? ' · from ' + esc(SRC[x.sec]) : '') + '</span></div>';
    };
    var secN = 0;
    var form = secs.map(function (sc) {
      var rows = list.filter(function (x) { return sc[0].indexOf('svc:') === 0 ? x.sec === 'service' && x.fd.svc === sc[0].slice(4) : x.sec === sc[0]; });
      if (!rows.length) return '';
      var done = rows.every(function (x) { return ai.filled[x.fd.key] || ai.missing[x.fd.key] || (ai.reused || {})[x.fd.key]; });
      return '<section class="ai-sec sec-' + (secN++ % 6) + (stage === 'filling' && done ? ' sec-done' : '') + '" data-ai-sec="' + esc(sc[0]) + '"><h3><span class="grow">' + esc(sc[1]) + '</span><span class="ai-sec-live">' + icon('sparkles', 'ic-sm') + ' NSWIIF AI is filling this section</span><span class="ai-sec-ok">' + icon('circle-check', 'ic-sm') + ' Filled</span></h3>' + rows.map(row).join('') + '</section>';
    }).join('');
    var probs = stage === 'review' ? O.caf.validate(model, d, O.caf.prefill(s, d)) : [];
    var banner = stage === 'filling' ? '<div class="ai-live">' + '<span class="spinner" style="width:16px;height:16px;border-width:2px"></span><b>NSWIIF AI is filling ' + (reusedN ? 'the new fields' : 'the form') + '</b> <span data-ai-count>' + filledN + ' of ' + newN + '</span> fields' + (reusedN ? ' · ' + reusedN + ' retrieved from earlier filings' : '') + ' · <span class="text-muted">extracting from ' + model.docs.filter(function (x) { return d.docs['type:' + x.type]; }).length + ' documents</span></div>'
      : '<div class="ai-done">' + icon('sparkles') + '<div class="grow"><b>NSWIIF AI filled ' + list.filter(function (x) { return ai.filled[x.fd.key]; }).length + ' of ' + newN + (reusedN ? ' new' : '') + ' fields' + (reusedN ? '; ' + reusedN + ' were retrieved from your earlier filings' : '') + '.</b> Check every value — AI can misread a document. ' + (missingN ? '<b>' + missingN + ' field' + (missingN > 1 ? 's need' : ' needs') + ' your input</b> (marked in orange).' : 'Nothing is missing.') + '</div></div>';
    return head + stepper + retrieved + '<div class="ai-form-wrap"><div class="card ai-form"><div class="card-body">' + banner + '<p class="text-xs text-muted">One continuous form: every section below, one field per row. All fields stay editable.</p>' + form +
      (stage === 'review' ? '<div class="ai-review" data-ai-review>' + (probs.length ? '<div class="alert alert-warn"><b>' + probs.length + ' thing' + (probs.length > 1 ? 's' : '') + ' to fix before submitting</b><ul class="mb-0">' + probs.map(function (p) { return '<li><a href="#" data-ai-jump="' + esc(p.key) + '">' + esc(p.text) + '</a></li>'; }).join('') + '</ul></div>' : '') +
        '<label class="check mt-2"><input type="checkbox" data-ai-reviewed' + (ai.reviewed ? ' checked' : '') + '><span>I have reviewed every field. The values extracted by NSWIIF AI are correct or corrected.</span></label>' +
        '<div class="row gap-2 mt-4"><button class="btn btn-primary" data-ai-validate>' + icon('list-checks') + 'Validate and continue to sign and pay</button></div></div>' : '') + '</div></div></div>';
  }

  function mount(c, root) {
    var s = c.state, id = c.params.id, d = draftOf(s, id); if (!d) return;
    var ai = d.ai || {}, stage = ai.stage || 'docs', model = O.caf.build(d.services);
    function upload(types) {
      return O.simulate({ system: 'agency', title: 'Secure upload', subtitle: 'Saving to your Entity Locker', steps: ['Uploading and scanning for viruses…', 'Saved'], result: types.length + ' document(s) uploaded' }).then(function () {
        save(id, function (dr, st) { types.forEach(function (t) { var docId = O.uid('d'), dd = O.dossier ? O.dossier.doc(st, dr.businessId, t) : null; st.documents.unshift({ id: docId, businessId: dr.businessId, type: t, title: dd ? dd.title : O.data.CAF_DOCS[t] || t, issuer: dd ? dd.issuer : 'Uploaded (sample document)', fields: dd && dd.fields ? O.clone(dd.fields) : undefined, number: t.toUpperCase().replace(/-/g, '').slice(0, 4) + '-' + Math.floor(Math.random() * 9000 + 1000), issued: st.meta.today, status: 'uploaded' }); dr.docs['type:' + t] = docId; }); });
        O.router.refresh();
      });
    }
    O.on(root, 'click', '[data-ai-up]', function (e, el) { upload([el.getAttribute('data-ai-up')]); });
    O.on(root, 'click', '[data-ai-locker]', function (e, el) { var t = el.getAttribute('data-ai-locker'), doc = el.getAttribute('data-doc'); save(id, function (dr) { dr.docs['type:' + t] = doc; }); O.router.refresh(); });
    O.on(root, 'click', '[data-ai-sample]', function () { var dd = draftOf(O.store.get(), id); upload(model.docs.map(function (x) { return x.type; }).filter(function (t) { return !dd.docs['type:' + t]; })); });
    O.on(root, 'click', '[data-ai-process]', function () { save(id, function (dr) { dr.ai.stage = 'processing'; }); O.router.refresh(); });
    /* green channel (journeys O–S), once per form:
       - documents another approval of this filing issues are linked; documents of a later gateway are not asked for;
       - documents already in the Entity Locker are attached;
       - information from earlier filings (and registry values now on file) is retrieved, so NSWIIF AI fills only new fields */
    var greenBiz = !!(s.businesses.find(function (b) { return b.id === d.businessId; }) || {}).greenChannel;
    if (stage === 'docs' && greenBiz && !ai.prepared) {
      var kn = O.caf.known(s, d), marks = {}, lock = {}, reuse = {}, ldocs = E().docsFor(s, d.businessId);
      model.docs.forEach(function (x) {
        if (d.docs['type:' + x.type]) return;
        var pl = O.docPlan ? O.docPlan(s, d, x.type) : null; if (pl) { marks[x.type] = pl.kind + ':' + pl.svc; return; }
        var ok = (O.data.CAF_DOC_LOCKER[x.type] || []).concat([x.type]), c = ldocs.filter(function (z) { return ok.indexOf(z.type) > -1; })[0];
        if (c) lock[x.type] = c.id;
      });
      order(model, d).forEach(function (x) { var k = x.fd.key; if (kn[k] && (d.data[k] == null || d.data[k] === '')) reuse[k] = kn[k]; });
      save(id, function (dr) {
        dr.ai.fromLocker = dr.ai.fromLocker || {}; dr.ai.reused = dr.ai.reused || {};
        Object.keys(marks).forEach(function (t) { dr.docs['type:' + t] = marks[t]; });
        Object.keys(lock).forEach(function (t) { dr.docs['type:' + t] = lock[t]; dr.ai.fromLocker[t] = 1; });
        Object.keys(reuse).forEach(function (k) { dr.data[k] = reuse[k].v; dr.ai.reused[k] = reuse[k].from; });
        dr.ai.prepared = true;
      });
      setTimeout(function () { O.router.refresh(); }, 0); return;
    }
    if (stage === 'processing') {
      var host = O.$('[data-ai-steps]', root), got = model.docs.filter(function (x) { return d.docs['type:' + x.type] && !(ai.fromLocker || {})[x.type] && !(O.docMarker && O.docMarker(d.docs['type:' + x.type])); });
      var steps = got.map(function (x) { return { label: 'Reading ' + x.label + ' (OCR)…', ms: 650 }; }).concat([{ label: 'Extracting names, numbers, dates and amounts…', ms: 700 }, { label: 'Matching the extracted data to the application form…', ms: 700 }]);
      /* the processing messages appear at the bottom: bring them into view and follow the latest one */
      var card = host.closest('.card'); if (card && O.ai.scrollTo) O.ai.scrollTo(card, 'nearest');
      O.ai.agentSteps(host, steps, { follow: true }).then(function () { if (!host.isConnected) return; save(id, function (dr) { dr.ai.stage = 'filling'; }); O.router.refresh(); });
      return;
    }
    /* edits by the investor (or the Case Manager on their behalf) */
    O.cafUi.bind(root, function (k, v) {
      save(id, function (dr) { dr.data[k] = v; dr.ai.edited[k] = 1; });
      var r = O.$('[data-ai-key="' + k + '"]', root); if (r) { r.className = 'ai-row edited'; var t = O.$('.ai-tag', r); if (t) t.innerHTML = 'Edited by you'; }
    });
    O.on(root, 'click', '[data-ai-jump]', function (e, el) { e.preventDefault(); var r = O.$('[data-ai-key="' + el.getAttribute('data-ai-jump') + '"]', root); if (r) { r.scrollIntoView({ block: 'center' }); var i = O.$('input, textarea, select', r); if (i) i.focus(); r.classList.add('flash'); } });
    O.on(root, 'change', '[data-ai-reviewed]', function (e, el) { save(id, function (dr) { dr.ai.reviewed = el.checked; }); });
    O.on(root, 'click', '[data-ai-validate]', function () {
      var st = O.store.get(), dr = draftOf(st, id), probs = O.caf.validate(model, dr, O.caf.prefill(st, dr));
      if (probs.length) { O.router.refresh(); ui.toast('Some fields need attention', probs.length + ' item(s) listed above the button.', 'warn'); return; }
      if (!dr.ai.reviewed) { ui.toast('Confirm your review', 'Tick the box to confirm you checked every value.', 'warn'); return; }
      O.go('/M7-02/' + id + '?step=declaration');
    });
    if (stage === 'filling') fill(id, root);
  }

  /* The agent fills the form field by field: highlight, type, next, scroll */
  function fill(id, root) {
    var token = {}; running = token;
    var s = O.store.get(), d = draftOf(s, id), model = O.caf.build(d.services), pf = O.caf.prefill(s, d), list = order(model, d);
    var newTotal = list.filter(function (x) { return !((d.ai || {}).reused || {})[x.fd.key]; }).length, done = list.filter(function (x) { return (d.ai || {}).filled && d.ai.filled[x.fd.key]; }).length;
    /* paced by the AI speed (and the demo speed while a journey plays); stops while the demo is paused */
    var sleep = function (ms) { return O.ai.wait ? O.ai.wait(Math.round(ms * (O.ai.timeScale ? O.ai.timeScale() : 1))) : new Promise(function (r) { setTimeout(r, O.ai.instant ? 0 : ms); }); };
    (async function () {
      for (var i = 0; i < list.length; i++) {
        if (running !== token || !root.isConnected) return;
        var x = list[i], k = x.fd.key, cur = draftOf(O.store.get(), id);
        if (cur.ai.filled[k] || cur.ai.missing[k] || (cur.ai.reused || {})[k]) continue;
        done++;
        var row = O.$('[data-ai-key="' + k + '"]', root); if (!row) continue;
        row.classList.remove('wait'); row.classList.add('active');
        /* the section being filled is highlighted; the ones before it are marked filled */
        var sec = row.closest('.ai-sec');
        if (sec && !sec.classList.contains('filling')) { O.$$('.ai-sec.filling', root).forEach(function (x) { x.classList.remove('filling'); x.classList.add('sec-done'); }); sec.classList.add('filling'); }
        var tag = O.$('.ai-tag', row); if (tag) tag.innerHTML = '<span class="spinner" style="width:12px;height:12px;border-width:2px"></span> Extracting…';
        if (O.ai.scrollTo) await O.ai.scrollTo(row, 'center'); else row.scrollIntoView({ block: 'center' });
        await sleep(380);
        var v = extract(x.fd, pf, x.sec, { s: O.store.get(), bizId: d.businessId }), single = O.$('[data-single]', row), input = O.$('input:not([type=checkbox]):not([type=radio]), textarea, select', row), multi = O.$('[data-multi]', row);
        if (v != null) {
          if (single) { var rb = Array.prototype.slice.call(single.querySelectorAll('input')).find(function (q) { return q.value === v; }); if (rb) rb.checked = true; }
          else if (multi) { var cb = Array.prototype.slice.call(multi.querySelectorAll('input')).find(function (q) { return q.value === v; }); if (cb) cb.checked = true; }
          else if (input && input.tagName === 'SELECT') input.value = v;
          else if (input && input.type === 'date') input.value = v;
          else if (input) { input.value = ''; var step = Math.max(1, Math.ceil(v.length / 24)); for (var j = 0; j < v.length; j += step) { if (running !== token) return; input.value = v.slice(0, j + step); await sleep(18); } }
        }
        await sleep(120);
        save(id, function (dr) { if (v != null) { dr.data[k] = v; dr.ai.filled[k] = 1; } else dr.ai.missing[k] = 1; });
        row.classList.remove('active'); row.classList.add(v != null ? 'ai' : 'missing');
        if (tag) tag.innerHTML = v != null ? icon('sparkles', 'ic-sm') + ' AI-extracted — check · from ' + esc(SRC[x.sec]) : icon('circle-alert', 'ic-sm') + ' Missing — please complete';
        var cnt = O.$('[data-ai-count]', root); if (cnt) cnt.textContent = done + ' of ' + newTotal;
      }
      if (running !== token) return;
      O.$$('.ai-sec.filling', root).forEach(function (x) { x.classList.remove('filling'); x.classList.add('sec-done'); });
      save(id, function (dr) { dr.ai.stage = 'review'; });
      O.router.refresh();
      setTimeout(function () { var r = O.$('[data-ai-review]'); if (r) { if (O.ai.scrollTo) O.ai.scrollTo(r, 'center'); else r.scrollIntoView({ block: 'center' }); } }, 60);
    })();
  }

  O.screen({ id: 'M7-AI', route: '/M7-AI/:id', area: 'investor', roles: ROLES, title: 'AI-assisted application', keep: true, render: page, mount: mount });
  O.cafAi = { chooser: chooser, extract: extract };
})(window.OSSC);
