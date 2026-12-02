/* =====================================================================
   Agentic AI scrutiny (spec §12) — SIMULATED, rule-based and offline.
   E.caseDocs(s, app)      required documents of the service (metadata) →
                           the attached document for each, or missing
   E.caseFields(s, app)    mandatory fields of the service → value or missing
   E.aiScrutiny(s, app)    the full report (nothing is saved here)
   E.AI_STEPS(app)         the visible agent activities, in order
   E.saveAiReport(s, app, rep, by)   store the report against the application
   E.aiQueryText(app, items, officer) one consolidated query from the
                           officer-selected (and edited) suggested queries
   The report is a RECOMMENDATION. The officer confirms every decision.
   ===================================================================== */
(function (O) {
  'use strict';
  var E = O.engine;

  function meta(app) { return O.data.serviceMeta(app.serviceId); }
  function biz(s, id) { return s.businesses.find(function (b) { return b.id === id; }) || { location: {}, profile: {} }; }
  function hash(str) { var h = 7; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100000; return h; }
  function expired(s, d) { return d && d.expiry && O.parseDate(d.expiry) < O.parseDate(s.meta.today); }
  function typeOk(d, t) { if (!d) return false; if (d.type === t || d.caseType === t) return true; return (O.data.CAF_DOC_LOCKER[t] || []).indexOf(d.type) > -1; }

  /* ---------- Documents of the case, by required type ---------- */
  E.caseDocs = function (s, app) {
    var m = meta(app), real = (app.docs || []).map(function (id) { return E.doc(s, id); }).filter(Boolean);
    var used = {}, out = [];
    (app.docTypes && app.docTypes.length ? app.docTypes : m.docs).forEach(function (t) {
      var label = O.data.CAF_DOCS[t] || t;
      /* green channel: linked to an approval of the same filing, or not needed until a later gateway */
      var mk = app.docMap && O.docMarker ? O.docMarker(app.docMap[t]) : null, pend = null;
      var d = mk ? null : app.docMap && app.docMap[t] ? E.doc(s, app.docMap[t]) : real.find(function (x) { return !used[x.id] && typeOk(x, t); });
      if (mk) {
        d = (s.documents || []).find(function (x) { return x.businessId === app.businessId && x.type === 'cert-' + mk.svc; }) || null;
        var msv = O.service(mk.svc) || { name: mk.svc, agency: mk.svc }, mg = O.gatewayOf ? O.gatewayOf(mk.svc) : null;
        if (!d) pend = { kind: mk.kind, svc: mk.svc, label: mk.kind === 'link' ? 'Issued in the same filing by ' + O.agency(msv.agency).short + ' (' + msv.name + ') — linked when issued' : 'Not needed at this stage — comes with ' + (mg ? mg.kicker + ' ' + mg.label : 'a later stage') + ' (' + msv.name + ')' };
      }
      if (!d && !app.cafId && (app.missingDocs || []).indexOf(t) === -1) {
        /* seeded case: the file was attached at submission (no locker record) */
        var h = hash(app.id + t);
        d = { id: 'v-' + app.id + '-' + t, virtual: true, caseType: t, type: t, title: label, number: t.slice(0, 3).toUpperCase() + '-' + (2000 + h % 7000), issued: app.submittedAt, pages: 2 + h % 30,
          expiry: (app.expiredDocs || []).indexOf(t) > -1 ? O.clock.addWorkingDays(app.submittedAt || s.meta.today, -15) : null, kind: 'upload' };
      }
      if (d) used[d.id] = true;
      out.push({ type: t, label: label, doc: d || null, pending: pend });
    });
    var extra = real.filter(function (x) { return !used[x.id]; }).map(function (x) { return { type: x.type, label: x.title, doc: x, extra: true }; });
    return out.concat(extra);
  };

  /* ---------- Mandatory fields of the service ---------- */
  E.caseFields = function (s, app) {
    var m = meta(app), b = biz(s, app.businessId), out = [];
    var defs = m.common.map(function (cid) { return O.data.CAF_FIELDS[cid] && Object.assign({ key: cid }, O.data.CAF_FIELDS[cid]); }).filter(Boolean)
      .concat(m.fields.map(function (f) { return Object.assign({ key: app.serviceId + '.' + f.fieldId }, f); }));
    var fd = app.formData || {};
    defs.forEach(function (f) {
      if (f.showIf) { var ref = m.fields.find(function (x) { return x.fieldId === f.showIf.field; }); if (ref && (fd[ref.label] || '') !== f.showIf.equals) return; }
      var v;
      if (app.cafId) v = fd[f.label];
      else v = (app.missingFields || []).indexOf(f.label) > -1 ? '' : seedValue(f, b, app);
      out.push({ key: f.key, label: f.label, required: !!f.required, value: v == null ? '' : String(v), ok: !f.required || !!String(v == null ? '' : v).trim() });
    });
    return out;
  };
  function seedValue(f, b, app) {
    var map = { 'entity.nameEn': b.name, 'entity.companyNo': b.companyNo, 'entity.pan': b.pan, 'project.activity': b.activity, 'financial.investment': b.investment, 'financial.foreignShare': b.foreignShare,
      'project.location': [b.location.municipality, b.location.district, b.location.province].filter(Boolean).join(', ') };
    return map[f.key] != null && map[f.key] !== '' ? map[f.key] : 'As stated in the application';
  }

  /* ---------- Checklist evaluation (organisation- and service-specific) ---------- */
  function evalItem(item, ctx) {
    var t = item.toLowerCase(), a = ctx.app, b = ctx.b;
    if ((a.checkFail || []).some(function (x) { return x.item === item; })) { var cf = a.checkFail.find(function (x) { return x.item === item; }); return { r: 'fail', why: cf.why, query: cf.query }; }
    /* NRB: the inward remittance (SWIFT message from the bank) against the approved foreign investment */
    var swift = ctx.docs.find(function (x) { return x.type === 'swift' && x.doc; });
    if (/banking channel/.test(t) && swift) return { r: 'ok', why: 'SWIFT message attached (' + swift.doc.title + ').' };
    if (/inflow amount matches/.test(t) && swift && O.dossier && O.dossier.facts(b)) return { r: 'ok', why: 'First tranche (' + swift.doc.title.replace(/^.*?:\s*/, '') + ') is within the approved foreign investment of NPR ' + ((b.investment || 0) * (b.foreignShare || 0) / 100 / 1e9).toFixed(1) + ' bn.' };
    if (/above npr 6 bn or 200 mw/.test(t)) {
      var mw = parseFloat((b.profile || {}).capacity) || 0;
      return (b.investment || 0) > 6e9 || mw > 200 ? { r: 'ok', why: O.fmt.nprShort(b.investment) + (mw ? ', ' + mw + ' MW' : '') + ': above the threshold, so Invest Nepal approves (PPP and Investment Act 2075).' } : { r: 'fail', why: 'Below NPR 6 bn and 200 MW: the Department of Industry approves.', query: 'The project is below NPR 6 billion and 200 MW; please apply to the Department of Industry instead.' };
    }
    if (/(fdi|foreign investment) at least npr ([\d.]+) million/.test(t)) {
      var min = +t.match(/(?:fdi|foreign investment) at least npr ([\d.]+) million/)[1] * 1e6, fdi = (b.investment || 0) * (b.foreignShare || 0) / 100;
      return fdi >= min ? { r: 'ok', why: 'Foreign investment ' + O.fmt.nprShort(fdi) + ' (' + b.foreignShare + '% of ' + O.fmt.nprShort(b.investment) + ').' } : { r: 'fail', why: 'Foreign investment ' + O.fmt.nprShort(fdi) + ' is below NPR ' + (min / 1e6) + ' million.', query: 'The foreign investment stated is below the minimum of NPR ' + (min / 1e6) + ' million. Please confirm the amount.' };
    }
    if (/80% telecom cap/.test(t)) return (b.foreignShare || 0) <= 80 ? { r: 'ok', why: 'Foreign ownership ' + (b.foreignShare || 0) + '%.' } : { r: 'fail', why: 'Foreign ownership ' + b.foreignShare + '% exceeds 80%.', query: 'Foreign ownership of ' + b.foreignShare + '% exceeds the 80% telecom cap. Please submit a revised shareholding structure.' };
    if (/valid/.test(t)) {
      var exp = ctx.docs.filter(function (x) { return x.doc && expired(ctx.s, x.doc); });
      var hit = exp.filter(function (x) { return /land|lease/.test(t) ? /lease|land/.test(x.type) : /passport|contract/.test(t) ? /passport|contract/.test(x.type) : true; });
      var later = ctx.docs.find(function (x) { return x.pending && x.pending.kind === 'later' && (/land|lease/.test(t) ? /lease|land/.test(x.type) : false); });
      if (later) return { r: 'ok', why: 'No land document yet: ' + later.pending.label.charAt(0).toLowerCase() + later.pending.label.slice(1) + '.' };
      if (/company registration/.test(t)) return b.companyNo ? { r: 'ok', why: 'Company ' + b.companyNo + ' active in the OCR register (CAMIS).' } : { r: 'verify', why: 'Company number not yet issued.' };
      return hit.length ? { r: 'fail', linked: true, why: hit.map(function (x) { return x.doc.title + ' expired on ' + O.fmt.date(x.doc.expiry); }).join('; ') + '.', query: hit.map(function (x) { return 'The ' + x.doc.title.toLowerCase() + ' (No. ' + x.doc.number + ') expired on ' + O.fmt.date(x.doc.expiry) + '. Please upload a valid copy.'; }).join(' ') } : { r: 'ok', why: 'Validity dates of the attached documents checked.' };
    }
    if (/matches|consistent/.test(t) && /capital/.test(t)) {
      var cap = ctx.inconsistencies.find(function (x) { return x.kind === 'capital'; });
      if (cap) return { r: 'fail', why: cap.why, linked: true };
      var withCap = ctx.docs.filter(function (x) { return x.doc && x.doc.fields && x.doc.fields.capital; });
      if (withCap.length > 1) return { r: 'ok', why: 'Capital is the same in ' + withCap.length + ' documents.' };
      var F = O.dossier ? O.dossier.facts(b) : null;
      if (withCap.length === 1 && F && withCap[0].doc.fields.capital === F.equity) return { r: 'ok', why: 'Capital NPR ' + (F.equity / 1e9).toFixed(1) + ' bn in the ' + withCap[0].doc.title + ' matches the issued capital in the MoA filed with OCR in the same e-filing.' };
      return { r: 'verify', why: 'Capital figures could not be read from two documents; check the MoA and the report.' };
    }
    if (/attached|stated|included/.test(t)) {
      var d = ctx.docs.find(function (x) { var w = x.label.toLowerCase().split(/[^a-z]+/).filter(function (k) { return k.length > 3; })[0]; return w && t.indexOf(w) > -1; });
      if (d) return d.doc ? { r: 'ok', why: d.label + ' attached (' + d.doc.number + ').' } : d.pending ? { r: 'ok', why: d.pending.label + '.' } : { r: 'fail', why: d.label + ' is not attached.', linked: true };
    }
    return { r: 'verify', why: 'Needs the officer\'s judgement against the source documents.' };
  }

  /* ---------- The report ---------- */
  E.aiScrutiny = function (s, app) {
    var m = meta(app), b = biz(s, app.businessId), svc = O.service(app.serviceId), org = O.agency(app.agency);
    var docs = E.caseDocs(s, app), fields = E.caseFields(s, app), base = E.scrutiny(s, app);
    var req = docs.filter(function (x) { return !x.extra; }), missingDocs = req.filter(function (x) { return !x.doc && !x.pending; });
    var missingFields = fields.filter(function (f) { return !f.ok; });
    var inconsistencies = [];
    base.flags.forEach(function (f) { if (f.kind === 'mismatch') inconsistencies.push({ kind: 'capital', title: f.title, why: f.why, query: f.query }); });
    docs.forEach(function (x) { if (x.doc && expired(s, x.doc)) inconsistencies.push({ kind: 'expired', title: x.doc.title + ' has expired', why: 'Expiry ' + O.fmt.date(x.doc.expiry) + ' is before today (' + O.fmt.date(s.meta.today) + ').', query: 'The ' + x.doc.title.toLowerCase() + ' (No. ' + x.doc.number + ') expired on ' + O.fmt.date(x.doc.expiry) + '. Please upload a valid copy.' }); });
    if (app.cafId && app.formData) {
      var inv = +String(app.formData['Total investment (NPR)'] || '').replace(/,/g, '');
      if (inv && b.investment && Math.abs(inv - b.investment) / b.investment > 0.1) inconsistencies.push({ kind: 'investment', title: 'Investment differs from the business profile', why: 'Application: ' + O.fmt.nprShort(inv) + ' · business profile: ' + O.fmt.nprShort(b.investment) + '.', query: 'The total investment in the application (' + O.fmt.nprShort(inv) + ') differs from your business profile (' + O.fmt.nprShort(b.investment) + '). Please confirm the correct figure.' });
    }
    (app.inconsistent || []).forEach(function (x) { inconsistencies.push(Object.assign({ kind: 'seed' }, x)); });
    var ctx = { s: s, app: app, b: b, docs: docs, inconsistencies: inconsistencies };
    var checklist = m.checklist.map(function (item) { return Object.assign({ item: item }, evalItem(item, ctx)); });

    var queries = [];
    missingDocs.forEach(function (x) { queries.push({ id: 'doc-' + x.type, kind: 'Missing document', text: 'Please upload the ' + x.label.toLowerCase() + '; it is required for ' + svc.name + '.' }); });
    missingFields.forEach(function (f) { queries.push({ id: 'fld-' + f.key, kind: 'Missing information', text: 'Please provide "' + f.label + '" — it was left blank in the application.' }); });
    inconsistencies.forEach(function (x, i) { queries.push({ id: 'inc-' + i, kind: 'Inconsistency', text: x.query }); });
    checklist.forEach(function (c, i) { if (c.r === 'fail' && !c.linked && c.query && !queries.some(function (q) { return q.text === c.query; })) queries.push({ id: 'chk-' + i, kind: 'Checklist', text: c.query }); });

    var rep = ['project-report', 'eia-report', 'iee-report', 'technical-proposal', 'concept-note'].map(function (t) { return docs.find(function (x) { return x.type === t && x.doc; }); }).filter(Boolean)[0];
    var dpr = rep ? dprSummary(rep.doc, b, app) : null;
    var confirmed = checklist.filter(function (c) { return c.r === 'ok'; }).map(function (c) { return c.item + ' — ' + c.why; })
      .concat(base.passes.filter(function (p) { return !/required documents attached/.test(p); }))
      .concat(req.length - missingDocs.length ? [(req.length - missingDocs.length) + ' of ' + req.length + ' required documents attached'] : []);
    var verify = checklist.filter(function (c) { return c.r === 'verify'; }).map(function (c) { return c.item + ' — ' + c.why; })
      .concat(docs.filter(function (x) { return x.doc && x.doc.status === 'self'; }).length ? ['Self-uploaded documents (' + docs.filter(function (x) { return x.doc && x.doc.status === 'self'; }).length + ') — authenticity to be confirmed against originals'] : []);
    var findings = missingDocs.length + missingFields.length + inconsistencies.length + checklist.filter(function (c) { return c.r === 'fail' && !c.linked; }).length;
    var prof = b.profile || {};
    return {
      at: O.store.now(), service: svc.name, org: org.name, findings: findings,
      overview: { app: app.id, service: svc.name, org: org.name, orgType: org.type, business: b.name, submitted: app.submittedAt, status: O.workflow.status(app.status).label, standard: svc.standard + ' working days', source: app.cafId ? 'Common Application Form ' + app.cafId : 'Application submitted through the NSWIIF' },
      project: [['Sector / activity', b.activity], ['Location', [b.location.municipality, b.location.district, b.location.province].filter(Boolean).join(', ')], ['Total investment', O.fmt.npr(b.investment)], ['Foreign share', (b.foreignShare || 0) + '%'], ['Capacity', prof.capacity && prof.capacity !== b.activity ? prof.capacity : 'See the application'], ['Employment', ((prof.employees || {}).nepali || 0) + ' Nepali, ' + ((prof.employees || {}).foreign || 0) + ' foreign']],
      docs: docs.map(function (x) { return { label: x.label, extra: !!x.extra, present: !!x.doc, number: x.doc && x.doc.number, expired: !!(x.doc && expired(s, x.doc)), self: !!(x.doc && x.doc.status === 'self') }; }),
      docCompleteness: { required: req.length, attached: req.length - missingDocs.length, missing: missingDocs.map(function (x) { return x.label; }) },
      fieldCompleteness: { required: fields.filter(function (f) { return f.required; }).length, filled: fields.filter(function (f) { return f.required && f.ok; }).length, missing: missingFields.map(function (f) { return f.label; }) },
      checklist: checklist.map(function (c) { return { item: c.item, r: c.r, why: c.why }; }),
      inconsistencies: inconsistencies.map(function (x) { return { title: x.title, why: x.why }; }),
      dpr: dpr, confirmed: confirmed, verify: verify, queries: queries,
      summary: findings ? findings + (findings > 1 ? ' items need' : ' item needs') + ' the investor\'s attention' + (verify.length ? ' and ' + verify.length + (verify.length > 1 ? ' need' : ' needs') + ' your verification' : '') + '. I drafted ' + queries.length + ' suggested quer' + (queries.length > 1 ? 'ies' : 'y') + ' for you to review.'
        : 'No missing documents, blank fields or inconsistencies found.' + (verify.length ? ' ' + verify.length + (verify.length > 1 ? ' items still need' : ' item still needs') + ' your verification.' : '') + ' You may proceed with your own review.'
    };
  };
  function dprSummary(d, b, app) {
    var pts = ['Total investment ' + O.fmt.nprShort(b.investment) + ', ' + (b.foreignShare || 0) + '% foreign', 'Location: ' + [b.location.district, b.location.province].filter(Boolean).join(', ')];
    if (d.fields && d.fields.capital) pts.push('Capital stated in the report: ' + O.fmt.nprShort(d.fields.capital) + (d.fields.capitalPage ? ' (p. ' + d.fields.capitalPage + ')' : ''));
    var e = (b.profile || {}).employees; if (e) pts.push('Employment: ' + e.nepali + ' Nepali, ' + e.foreign + ' foreign');
    (app.inconsistent || []).forEach(function (x) { if (x.dpr) pts.push(x.dpr); });
    return { title: d.title + (d.number ? ' (' + d.number + ')' : ''), pages: d.pages || 0, points: pts };
  }

  E.AI_STEPS = function (app) {
    var org = O.agency(app.agency), svc = O.service(app.serviceId);
    return [{ label: 'Fetching the application and its form data', ms: 450 }, { label: 'Checking mandatory fields against the ' + svc.name + ' metadata', ms: 500 }, { label: 'Checking required documents and validity dates', ms: 550 },
      { label: 'Applying the ' + org.short + ' checklist for this service', ms: 550 }, { label: 'Cross-checking figures between documents and the application', ms: 600 }, { label: 'Reading the project report (DPR)', ms: 650 },
      { label: 'Writing observations', ms: 400 }, { label: 'Drafting suggested queries', ms: 400 }];
  };

  E.saveAiReport = function (s, app, rep, by) {
    rep.by = by; rep.run = ((app.aiReport && app.aiReport.run) || 0) + 1;
    app.aiReport = rep;
    app.timeline.push({ at: O.store.now(), status: app.status, by: by, note: 'AI scrutiny run (' + rep.findings + ' finding' + (rep.findings === 1 ? '' : 's') + ') — recommendation only' });
  };

  E.aiQueryText = function (app, items, officer) {
    var org = O.agency(app.agency);
    return 'Dear applicant,\n\nWhile checking your application ' + app.id + ' (' + O.service(app.serviceId).name + ') we found the following. Please address all points together in one reply:\n\n' +
      items.map(function (t, i) { return (i + 1) + '. ' + t; }).join('\n') + '\n\nThe time clock is paused until we receive your reply.\n\n' + (officer || 'Desk officer') + ', ' + org.name + ' (through the NSWIIF)';
  };
  E.suggestQuery = function (flags) { return flags.length ? E.aiQueryText({ id: '', agency: 'DOI', serviceId: 'DOI-IND' }, flags.map(function (f) { return f.query; })) : ''; };
})(window.OSSC);
