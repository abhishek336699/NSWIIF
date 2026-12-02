/* =====================================================================
   Dynamic Common Application Form engine (spec §9)
   O.caf.build(serviceIds)       merge metadata of the selected services:
                                 common fields deduplicated by commonId (not
                                 label), service fields kept per service,
                                 documents deduplicated by document type
   O.caf.steps(model)            only the sections that have content
   O.caf.prefill(s, draft)       values from profile, business, plan, KYA
   O.caf.visible(field, draft, pf)   conditional fields (showIf)
   O.caf.validate(model, draft, pf)  mandatory + validation rules → problems
   O.caf.split(model, draft, pf)     per-service form data for routing
   ===================================================================== */
(function (O) {
  'use strict';
  function META(id) { return O.data.serviceMeta(id); }

  function build(serviceIds) {
    var sections = {}, docs = {}, common = {};
    O.data.CAF_SECTIONS.forEach(function (sec) { sections[sec.key] = Object.assign({ fields: [] }, sec); });
    serviceIds.forEach(function (id) {
      var m = META(id);
      m.common.forEach(function (cid) {
        var def = O.data.CAF_FIELDS[cid]; if (!def) return;
        if (!common[cid]) { common[cid] = Object.assign({ key: cid, commonId: cid, usedBy: [] }, def); sections[def.section].fields.push(common[cid]); }
        if (common[cid].usedBy.indexOf(id) === -1) common[cid].usedBy.push(id);
      });
      m.fields.forEach(function (fd) { sections.service.fields.push(Object.assign({ key: id + '.' + fd.fieldId, svc: id, usedBy: [id] }, fd)); });
      m.docs.forEach(function (t, i) {
        var r = (m.docRules || {})[t] || {}, x = docs[t] = docs[t] || { type: t, label: O.data.CAF_DOCS[t] || t, usedBy: [], required: false, notes: [], order: 999 };
        x.usedBy.push(id); x.required = x.required || r.required !== false; x.order = Math.min(x.order, r.order || i + 1);
        if (r.note) x.notes.push(r.note); if (r.condition) x.condition = r.condition;
      });
    });
    Object.keys(sections).forEach(function (k) { if (k !== 'service') sections[k].fields.sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); });
    return { services: serviceIds.slice(), sections: sections, docs: Object.keys(docs).map(function (t) { return docs[t]; }).sort(function (a, b) { return a.order - b.order; }), commonCount: Object.keys(common).length,
      totalRequested: serviceIds.reduce(function (n, id) { var m = META(id); return n + m.common.length + m.fields.length; }, 0) };
  }

  function steps(model) {
    var out = O.data.CAF_SECTIONS.filter(function (sec) { return sec.key === 'review' || (sec.key === 'documents' ? model.docs.length : model.sections[sec.key].fields.length); }).map(function (sec) { return { key: sec.key, label: sec.label, icon: sec.icon }; });
    out.push({ key: 'declaration', label: 'Declaration and sign', icon: 'signature' });
    return out;
  }

  /* Prefill from the investor's profile, business, approval plan and KYA */
  function prefill(s, d) {
    /* The applicant is the business's investor — also when an NSWIIF desk officer or Case Manager fills the form on their behalf */
    var owner = O.engine.ownerOf ? O.engine.ownerOf(s, d.businessId) : null;
    var u = owner || s.users.find(function (x) { return x.id === s.session.personaId; }) || {}, b = s.businesses.find(function (x) { return x.id === d.businessId; }) || {}, p = b.profile || {}, loc = b.location || {};
    var plan = d.planId && (s.plans || []).find(function (x) { return x.id === d.planId; });
    var k = Object.assign({}, (s.session.kyaDraft || {}).answers || {}, plan ? plan.answers : {});
    var sector = (O.data.SECTORS.find(function (x) { return x.id === (k.sector || b.sector); }) || {}).label;
    var inv = k.investment || b.investment || 0, fshare = b.foreignShare != null ? b.foreignShare : (k.investorType === 'foreign' ? 100 : k.investorType === 'jv' ? 51 : 0);
    return {
      'investor.name': [u.name, 'e-KYC'], 'investor.role': ['Director', 'account'], 'investor.idType': [u.nationality === 'Nepali' ? 'National ID' : 'Passport', 'e-KYC'], 'investor.idNumber': [u.passport || 'NIN-482-119-334', 'e-KYC'],
      'investor.email': [u.email, 'account'], 'investor.mobile': [u.mobile, 'account'], 'investor.nationality': [u.nationality || '', 'e-KYC'],
      'entity.nameEn': [b.name, 'business profile'], 'entity.nameNe': [b.nameNe, 'business profile'], 'entity.legalForm': [(p.legalForm || 'Private limited company').replace(' (proposed)', ''), 'business profile'],
      'entity.companyNo': [b.companyNo || 'Will be issued by OCR', b.companyNo ? 'company register' : 'system'], 'entity.pan': [b.pan || 'Will be issued by IRD', b.pan ? 'IRD' : 'system'],
      'entity.address': [[loc.municipality, loc.district].filter(Boolean).join(', '), 'business profile'],
      'entity.shareholders': [(p.shareholders || []).map(function (x) { return x.name + ' (' + x.nationality + ') ' + x.share + '%'; }).join('; '), 'business profile'],
      'project.sector': [sector, 'Know Your Approvals'], 'project.activity': [k.activity || b.activity, 'Know Your Approvals'], 'project.products': [p.products, 'business profile'],
      'project.capacity': [k.capacity ? k.capacity + ' ' + (k.capacityUnit || '') + (k.beds ? ', ' + k.beds + ' beds' : '') : p.capacity, 'Know Your Approvals'],
      'project.location': [[k.municipality || loc.municipality, k.district || loc.district, k.province || loc.province].filter(Boolean).join(', '), 'Know Your Approvals'],
      'project.landType': [{ own: 'Owned', lease_private: 'Lease (private land)', lease_govt: 'Lease (government land)', acquire: 'Acquisition' }[k.land] || '', 'Know Your Approvals'],
      'project.jobsNepali': [String(p.employees ? p.employees.nepali : (k.staff || 0) - (k.foreignStaff || 0)), 'Know Your Approvals'], 'project.jobsForeign': [String(p.employees ? p.employees.foreign : k.foreignStaff || 0), 'Know Your Approvals'],
      'financial.investment': [inv ? String(inv) : '', 'Know Your Approvals'], 'financial.foreignShare': [String(fshare), 'business profile'],
      'financial.fdiUsd': [inv && fshare ? String(Math.round(inv * fshare / 100 / 133 / 1e5) / 10) : '', 'Know Your Approvals'], 'financial.foreignLoan': [(k.fx || []).indexOf('loan') > -1 ? 'Yes' : 'No', 'Know Your Approvals']
    };
  }
  /* Information the business already gave (Dec 2026, journeys O–S): values of its earlier SUBMITTED filings, with
     registry values now on file (company number, PAN …) taking precedence. Empty when there is no earlier filing. */
  function known(s, d) {
    var prev = (s.drafts || []).filter(function (x) { return x.businessId === d.businessId && x.status === 'submitted' && x.id !== d.id; });
    if (!prev.length) return {};
    var out = {};
    prev.forEach(function (x) { Object.keys(x.data || {}).forEach(function (k) { var v = x.data[k]; if (v != null && String(v).trim() !== '') out[k] = { v: String(v), from: x.id }; }); });
    var pf = prefill(s, d);
    Object.keys(pf).forEach(function (k) { var p = pf[k]; if (!p || p[0] == null || String(p[0]).trim() === '' || p[1] === 'system') return; if (!out[k] || /company register|IRD/.test(p[1])) out[k] = { v: String(p[0]), from: p[1] }; });
    return out;
  }
  function value(d, pf, key) { return d.data[key] != null ? d.data[key] : (pf[key] ? (pf[key][0] == null ? '' : pf[key][0]) : ''); }
  /* fd.onlyFor: sectors the field applies to (e.g. hotel beds only for tourism projects, Dec 2026) */
  function sectorOk(fd, d) { if (!fd.onlyFor) return true; var st = O.store && O.store.peek && O.store.peek(), b = st && (st.businesses || []).find(function (x) { return x.id === d.businessId; }); return !b || fd.onlyFor.indexOf(b.sector) > -1; }
  function visible(fd, d, pf) { if (!sectorOk(fd, d)) return false; if (!fd.showIf) return true; var ref = fd.svc ? fd.svc + '.' + fd.showIf.field : fd.showIf.field; return value(d, pf, ref) === fd.showIf.equals; }

  function check(fd, v) {
    var r = fd.validation || {}, s = String(v == null ? '' : v).trim();
    if (!s) return fd.required ? 'is required' : null;
    if ((fd.type === 'number' || fd.type === 'money') && isNaN(+s.replace(/,/g, ''))) return 'must be a number';
    var n = +s.replace(/,/g, '');
    if (r.min != null && (fd.type === 'number' || fd.type === 'money') && n < r.min) return 'must be at least ' + r.min;
    if (r.max != null && (fd.type === 'number' || fd.type === 'money') && n > r.max) return 'must be at most ' + r.max;
    if (r.minLength && s.length < r.minLength) return 'is too short';
    if (r.pattern && !new RegExp(r.pattern).test(s)) return 'is not in the right format';
    return null;
  }
  function validate(model, d, pf) {
    var out = [];
    Object.keys(model.sections).forEach(function (k) {
      model.sections[k].fields.forEach(function (fd) { if (!visible(fd, d, pf)) return; var e = check(fd, value(d, pf, fd.key)); if (e) out.push({ step: k, key: fd.key, text: fd.label + (fd.svc ? ' (' + O.service(fd.svc).name + ')' : '') + ' ' + e }); });
    });
    model.docs.forEach(function (doc) { if (doc.required !== false && !d.docs['type:' + doc.type]) out.push({ step: 'documents', key: 'doc:' + doc.type, text: doc.label + ' not attached' }); });
    return out;
  }
  /* Each agency receives only the fields and documents of its own service (spec §9.5) */
  function split(model, d, pf) {
    var out = {};
    model.services.forEach(function (id) {
      var m = META(id), fields = {};
      m.common.forEach(function (cid) { var def = O.data.CAF_FIELDS[cid]; if (def) fields[def.label] = value(d, pf, cid); });
      m.fields.forEach(function (fd) { var full = Object.assign({ svc: id }, fd); if (visible(full, d, pf)) fields[fd.label] = value(d, pf, id + '.' + fd.fieldId); });
      var docMap = {}; m.docs.forEach(function (t) { if (d.docs['type:' + t]) docMap[t] = d.docs['type:' + t]; });
      out[id] = { fields: fields, docs: m.docs.map(function (t) { return d.docs['type:' + t]; }).filter(function (x) { return x && !/^(link|later):/.test(x); }), docTypes: m.docs.slice(), docMap: docMap };
    });
    return out;
  }
  O.caf = { build: build, steps: steps, prefill: prefill, known: known, sectorOk: sectorOk, value: value, visible: visible, check: check, validate: validate, split: split };
})(window.OSSC);
