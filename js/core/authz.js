/* =====================================================================
   Identity verification and investor authorisation — shared by assisted
   mode (NSWIIF desk, web and iPad) and the Case Manager (brief 2 §8, §9).
   Identity: the identification type and number are shown (or asked) BEFORE
   verifying; the system contacted and its response are shown.
   Authorisation: digital signature, signed paper form (scanned into the
   Entity Locker) or OTP consent on the registered mobile — only the
   methods the service accepts (Form builder). Every record keeps the
   investor, the acting officer, the method, time and reference.
   All checks are demonstration simulations and are labelled as such.
   ===================================================================== */
(function (O) {
  'use strict';
  var esc = O.esc, icon = O.icon;
  var ID_TYPES = [
    { id: 'company', label: 'Company registration number', who: 'business', system: 'Office of the Company Registrar — company register', hint: 'e.g. 187654/074/075', re: /^\d{3,7}\/\d{3}\/\d{3}$/ },
    { id: 'pan', label: 'PAN (Permanent Account Number)', who: 'business', system: 'Inland Revenue Department — taxpayer register', hint: '9 digits', re: /^\d{9}$/ },
    { id: 'nin', label: 'National identity number', who: 'person', system: 'National ID and Civil Registration (Nagarik app)', hint: 'e.g. 482-119-334-7', re: /^\d{3}-?\d{3}-?\d{3}-?\d{1,4}$/ },
    { id: 'citizenship', label: 'Citizenship certificate number', who: 'person', system: 'District Administration Office records (via the National ID system)', hint: 'e.g. 27-01-76-04512', re: /^[\d\-\/]{6,20}$/ },
    { id: 'passport', label: 'Passport number', who: 'person', system: 'Department of Passports / Department of Immigration', hint: '6–9 letters or digits', re: /^[A-Z0-9]{6,9}$/i }
  ];
  var METHODS = { esign: ['Digital signature', 'signature', 'Sign the application electronically with the investor\'s signing certificate.'], paper: ['Signed paper form', 'file-up', 'Upload a scanned copy of the form signed by the investor.'], otp: ['OTP consent', 'smartphone', 'Send a one-time password to the investor\'s registered mobile and record the consent.'] };
  function type(id) { return ID_TYPES.find(function (t) { return t.id === id; }) || ID_TYPES[0]; }
  function owner(s, bizId) { return O.engine.ownerOf(s, bizId); }
  function investorOf(s, bizId) { var c = O.engine.caseOf(s, bizId); return owner(s, bizId) || O.engine.caseInvestor(s, c); }

  /* What is already known about this investor/business */
  function known(s, bizId) {
    var b = s.businesses.find(function (x) { return x.id === bizId; }) || {}, u = investorOf(s, bizId) || {};
    if (b.companyNo) return { type: 'company', number: b.companyNo, name: b.name };
    if (b.pan) return { type: 'pan', number: b.pan, name: b.name };
    if (u.nin) return { type: 'nin', number: u.nin, name: u.name };
    return { type: 'nin', number: '', name: u.name || '' };
  }

  /* number already on record for a given identification type */
  function numberFor(s, bizId, typeId) {
    var b = s.businesses.find(function (x) { return x.id === bizId; }) || {}, u = investorOf(s, bizId) || {};
    return { company: b.companyNo, pan: b.pan, nin: u.nin, passport: u.passport, citizenship: u.citizenshipNo }[typeId] || '';
  }
  function identityHtml(s, bizId, idState) {
    var k = known(s, bizId), cur = idState && idState.draft ? idState.draft : k, t = type(cur.type), res = idState && idState.result;
    var b = s.businesses.find(function (x) { return x.id === bizId; }) || {}, u = investorOf(s, bizId) || {};
    return '<div class="az-id"><div class="az-head">' + icon('fingerprint') + '<b>Investor identity verification</b>' + (k.number ? '<span class="text-xs text-muted">Identification already on record — shown below</span>' : '<span class="text-xs text-muted">No identification on record — choose the type and enter the number</span>') + '</div>' +
      '<div class="field"><label>Identification type <span class="req">*</span></label><select class="select" data-az-type>' + ID_TYPES.map(function (x) { return '<option value="' + x.id + '"' + (x.id === t.id ? ' selected' : '') + '>' + esc(x.label) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>Identification number <span class="req">*</span></label><input class="input" data-az-num value="' + esc(cur.number || '') + '" placeholder="' + esc(t.hint) + '"><span class="help">Checked against: ' + esc(t.system) + '</span></div>' +
      '<div class="field"><label>Registered ' + (t.who === 'business' ? 'business' : 'investor') + ' name</label><input class="input locked" readonly value="' + esc(t.who === 'business' ? b.name : (u.name || '')) + '"></div>' +
      (res ? resultCard(res) : '') +
      '<button class="btn btn-secondary" data-az-verify>' + icon('shield-check', 'ic-sm') + (res ? 'Verify again' : 'Verify identity') + '</button> <span class="text-xs text-muted">' + O.ui.simTag() + '</span></div>';
  }
  function resultCard(r) {
    var ok = r.status === 'Verified';
    return '<div class="az-res ' + (ok ? 'ok' : 'bad') + '">' + icon(ok ? 'circle-check' : 'circle-x') + '<div class="grow"><b>' + (ok ? 'Verified' : 'Not verified') + '</b> — ' + esc(r.typeLabel) + ' <code>' + esc(r.number) + '</code>' +
      '<div class="text-xs">' + (ok ? 'Name on record: <b>' + esc(r.name) + '</b> · status ' + esc(r.recordStatus) + ' · reference ' + esc(r.ref) : esc(r.reason)) + '</div><div class="text-xs text-muted">' + esc(r.system) + ' · ' + O.fmt.dateTime(r.at) + '</div></div></div>';
  }
  /* Simulated call to the identity system; resolves to a result record */
  function verify(s, bizId, typeId, number) {
    var t = type(typeId), b = s.businesses.find(function (x) { return x.id === bizId; }) || {}, u = investorOf(s, bizId) || {};
    var ok = t.re.test(String(number || '').trim());
    return O.simulate({ system: t.id === 'nin' || t.id === 'citizenship' ? 'nid' : 'agency', title: 'Verifying identity', subtitle: t.system, steps: ['Sending ' + t.label.toLowerCase() + ' ' + number + ' to ' + t.system + '…', ok ? 'Record found — matching the name…' : 'No matching record…'], result: ok ? 'Identity verified' : 'Not verified' })
      .then(function () {
        return { type: t.id, typeLabel: t.label, number: String(number).trim(), system: t.system, at: O.store.now(), status: ok ? 'Verified' : 'Not verified', name: t.who === 'business' ? b.name : u.name, recordStatus: t.who === 'business' ? 'Active' : 'Valid', ref: 'VRF-' + String(Date.now()).slice(-6), reason: ok ? '' : 'The number is not in the expected format for this identification type (' + t.hint + '). Check it and try again.' };
      });
  }

  /* ---------- Authorisation ---------- */
  function allowed(serviceIds) {
    var all = ['esign', 'paper', 'otp'];
    (serviceIds || []).forEach(function (id) { var m = O.data.serviceMeta(id).authMethods || all; all = all.filter(function (x) { return m.indexOf(x) > -1; }); });
    return all.length ? all : ['esign'];
  }
  function authHtml(s, bizId, serviceIds, st, opts) {
    opts = opts || {};
    var inv = investorOf(s, bizId) || { name: 'the investor' }, ms = allowed(serviceIds), b = s.businesses.find(function (x) { return x.id === bizId; }) || {};
    var actor = O.persona() || {};
    if (st && st.record) return '<div class="az-auth">' + doneCard(st.record) + '<button class="link-btn text-sm" data-az-reauth>' + icon('rotate-ccw', 'ic-sm') + 'Use a different method</button></div>';
    var sel = st && st.method && ms.indexOf(st.method) > -1 ? st.method : ms[0];
    return '<div class="az-auth"><div class="az-head">' + icon('stamp') + '<b>Investor authorisation</b><span class="text-xs text-muted">Select the method to authorise this submission</span></div>' +
      '<div class="consent"><p class="text-sm mb-1"><b>What is being authorised</b></p><p class="text-sm mb-0">I, <b>' + esc(inv.name) + '</b>, for <b>' + esc(b.name || '') + '</b>, authorise <b>' + esc(actor.name || 'the NSWIIF officer') + '</b> (' + esc((O.data.ROLE_LABELS || {})[actor.role] || 'NSWIIF') + ') to submit ' + (serviceIds.length === 1 ? 'the application for <b>' + esc(O.service(serviceIds[0]).name) + '</b>' : 'the applications for <b>' + serviceIds.map(function (x) { return esc(O.service(x).name); }).join('</b>, <b>') + '</b>') + ' on my behalf, and consent to sharing my data with the agencies concerned for processing it.</p></div>' +
      '<div class="az-methods">' + ms.map(function (k) { var m = METHODS[k]; return '<label class="ap-card' + (k === sel ? ' on' : '') + '"><input type="radio" name="az-m" data-az-method="' + k + '"' + (k === sel ? ' checked' : '') + '><span class="ap-main"><b>' + icon(m[1], 'ic-sm') + ' ' + m[0] + '</b><span class="ap-why">' + esc(m[2]) + '</span></span></label>'; }).join('') + '</div>' +
      (ms.length < 3 ? '<p class="text-xs text-muted">Only the methods accepted for ' + (serviceIds.length === 1 ? 'this service' : 'all selected services') + ' are offered (set in the Form builder).</p>' : '') +
      '<div class="az-do">' + (sel === 'esign' ? '<canvas class="sigpad" width="' + (opts.wide ? 600 : 480) + '" height="110" data-az-sig></canvas><button class="btn btn-primary" data-az-do="esign">' + icon('signature', 'ic-sm') + 'Sign digitally</button>'
        : sel === 'paper' ? '<p class="text-sm">Print the declaration, have the investor sign it, then scan it.</p><button class="btn btn-primary" data-az-do="paper">' + icon('scan-line', 'ic-sm') + 'Scan and upload the signed form</button>'
        : '<p class="text-sm">A one-time password goes to the investor\'s registered mobile <b>' + esc(inv.mobile || 'on record') + '</b>. The investor reads it out or types it here.</p><button class="btn btn-primary" data-az-do="otp">' + icon('send', 'ic-sm') + 'Send OTP to the investor</button>') + '</div></div>';
  }
  function doneCard(r) {
    return '<div class="az-res ok">' + icon('circle-check') + '<div class="grow"><b>Authorised — ' + esc(r.label) + '</b><div class="text-xs">Investor <b>' + esc(r.investorName) + '</b> · acting officer <b>' + esc(r.officerName) + '</b> (' + esc(r.officerRole) + ') · reference ' + esc(r.ref) + (r.docId ? ' · signed form saved to the Entity Locker' : '') + '</div><div class="text-xs text-muted">' + O.fmt.dateTime(r.at) + '</div></div></div>';
  }
  /* Run the chosen method; resolves to the authorisation record */
  function perform(s, bizId, method, root) {
    var inv = investorOf(s, bizId) || {}, actor = O.persona() || {};
    var rec = function (extra) { return Object.assign({ method: method, label: METHODS[method][0], at: O.store.now(), investorId: inv.id || null, investorName: inv.name, officerId: actor.id, officerName: actor.name, officerRole: (O.data.ROLE_LABELS || {})[actor.role] || actor.role, ref: 'AUTH-' + String(Date.now()).slice(-7), businessId: bizId }, extra || {}); };
    if (method === 'esign') {
      var cv = root && O.$('[data-az-sig]', root); if (cv) { var c = cv.getContext('2d'); c.strokeStyle = '#0b2d5c'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(30, 72); for (var x = 30; x < 400; x += 6) c.lineTo(x, 62 + Math.sin(x / 15) * 18); c.stroke(); }
      return O.simulate({ system: 'esign', title: 'Digital signature', subtitle: inv.name, steps: ['Reading the investor\'s signing certificate…', 'Signing the declaration…'], result: 'Digitally signed' }).then(function () { return rec(); });
    }
    if (method === 'paper') {
      return O.simulate({ system: 'agency', title: 'Scanning the signed form', steps: ['Scanning…', 'Checking the signature page…', 'Saving to the Entity Locker…'], result: 'Signed form saved' }).then(function () {
        var id = O.uid('d');
        O.store.update(function (st) { st.documents.unshift({ id: id, businessId: bizId, type: 'signed-consent', title: 'Signed authorisation form (assisted submission)', issuer: 'Signed by ' + inv.name + '; scanned by ' + actor.name, number: 'SAF-' + String(Date.now()).slice(-5), issued: st.meta.today, verified: true }); }, { action: 'Signed authorisation form uploaded', detail: inv.name });
        return rec({ docId: id });
      });
    }
    return new Promise(function (resolve, reject) {
      var done = false;
      O.simulate({ system: 'otp', title: 'Sending OTP', steps: ['Sending a one-time password to ' + (inv.mobile || 'the registered mobile') + '…'], result: 'OTP sent' }).then(function () {
        var m = O.ui.modal({ title: 'Investor\'s OTP consent', body: '<p class="text-sm">Enter the 6-digit code the investor received on <b>' + esc(inv.mobile || 'the registered mobile') + '</b> <span class="text-xs text-muted">(demo code 482913)</span>.</p><input class="input" data-az-otp inputmode="numeric" maxlength="6"><div data-az-err></div>',
          foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-az-otp-ok>Confirm consent</button>', onClose: function () { if (!done) reject(new Error('cancelled')); } });
        O.on(m.el, 'click', '[data-az-otp-ok]', function () {
          if (O.$('[data-az-otp]', m.el).value !== '482913') { O.$('[data-az-err]', m.el).innerHTML = O.ui.alert('bad', 'The code does not match.'); return; }
          var r = rec(); done = true; resolve(r); m.close();
        });
      });
    });
  }

  /* Wire one identity block and one authorisation block inside root.
     io = { biz(), services(), get(): {identity, auth}, set(patch), wide } */
  function mount(root, io) {
    O.on(root, 'change', '[data-az-type]', function (e, el) { var t = type(el.value); io.set({ identity: { draft: { type: t.id, number: numberFor(O.store.get(), io.biz(), t.id) } }, verified: false }); });
    O.on(root, 'click', '[data-az-verify]', function () {
      var t = O.$('[data-az-type]', root).value, n = O.$('[data-az-num]', root).value.trim();
      if (!n) { O.ui.toast('Enter the identification number', '', 'warn'); return; }
      verify(O.store.get(), io.biz(), t, n).then(function (r) { io.set({ identity: { draft: { type: t, number: n }, result: r }, verified: r.status === 'Verified' }); });
    });
    O.on(root, 'change', '[data-az-method]', function (e, el) { io.set({ auth: { method: el.getAttribute('data-az-method') } }); });
    O.on(root, 'click', '[data-az-reauth]', function () { io.set({ auth: null }); });
    O.on(root, 'click', '[data-az-do]', function (e, el) {
      perform(O.store.get(), io.biz(), el.getAttribute('data-az-do'), root).then(function (r) { io.set({ auth: { method: r.method, record: r } }); }, function () { /* cancelled */ });
    });
  }
  /* Keep the record with the applications and in the authorisation history */
  function record(s, rec, appIds, caseId) {
    if (!rec) return;
    (s.authorizations = s.authorizations || []).unshift(Object.assign({}, rec, { appIds: appIds || [], caseId: caseId || null }));
    (appIds || []).forEach(function (id) { var a = s.applications.find(function (x) { return x.id === id; }); if (a) a.authorization = Object.assign({}, rec); });
  }

  O.authz = { ID_TYPES: ID_TYPES, METHODS: METHODS, known: known, identityHtml: identityHtml, authHtml: authHtml, mount: mount, verify: verify, perform: perform, allowed: allowed, record: record, resultCard: resultCard, doneCard: doneCard };
})(window.OSSC);
