/* =====================================================================
   M4 — Registration, e-KYC and secure login (public shell, English only)
   M4-01 Sign up · M4-02 e-KYC · M4-03 Link to a business
   M4-05 Log in · M4-07 Official log-in
   Every screen passes ?next= along so journey A returns to its plan.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui;

  function nextOf(ctx, dflt) { return ctx.query.next ? decodeURIComponent(ctx.query.next) : dflt; }
  function withNext(path, ctx) { return path + (ctx.query.next ? (path.indexOf('?') > -1 ? '&' : '?') + 'next=' + encodeURIComponent(ctx.query.next) : ''); }
  function authCard(title, lead, body, wide) {
    return '<div class="container auth-wrap"><div class="card auth-card' + (wide ? ' wide' : '') + '"><div class="auth-head"><img src="assets/emblem.png" alt=""><div><h2>' + esc(title) + '</h2>' + (lead ? '<p>' + lead + '</p>' : '') + '</div></div>' + body + '</div></div>';
  }
  function otpBoxes(val) {
    return '<div class="otp">' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<input maxlength="1" inputmode="numeric" value="' + (val ? val[i] : '') + '">'; }).join('') + '</div>';
  }
  function pwChecks(pw) {
    var rules = [['At least 10 characters', pw.length >= 10], ['An upper-case and a lower-case letter', /[A-Z]/.test(pw) && /[a-z]/.test(pw)], ['A number', /\d/.test(pw)], ['A symbol such as ! @ #', /[^A-Za-z0-9]/.test(pw)]];
    return '<ul class="pw-checks">' + rules.map(function (r) { return '<li class="' + (r[1] ? 'ok' : '') + '">' + icon(r[1] ? 'circle-check' : 'circle', 'ic-sm') + esc(r[0]) + '</li>'; }).join('') + '</ul>';
  }

  /* ---------------- M4-01 Sign up ---------------- */
  var TYPES = [
    { v: 'citizen', label: 'Nepali citizen', sub: 'Verify with National ID (Nagarik App)', icon: 'id-card', user: 'u-cons' },
    { v: 'foreign', label: 'Foreign national', sub: 'Verify with your passport', icon: 'globe', user: 'u-cons' },
    { v: 'rep', label: 'Company representative', sub: 'Acting for a company', icon: 'building-2', user: 'u-cons' },
    { v: 'consultant', label: 'Consultant', sub: 'Handling several clients', icon: 'briefcase-business', user: 'u-cons' }];

  O.screen({
    id: 'M4-01', route: '/M4-01', aliases: ['/signup'], area: 'auth', title: 'Sign up', keep: true,
    render: function (ctx) {
      var type = ctx.query.type || 'foreign';
      var t = TYPES.find(function (x) { return x.v === type; });
      /* demo values for a NEW investor (sign-up creates a real profile — spec §6) */
      var u = type === 'citizen' ? { name: 'Ramesh Adhikari', email: 'ramesh@himalagro.example', mobile: '+977 98510 23456' } : { name: 'Ingrid Larsen', email: 'ingrid.larsen@nordichospitality.example', mobile: '+47 912 34 567' };
      return authCard('Create your NSWIIF account', 'One verified account opens every service of the single window.',
        '<div class="field"><label>I am a</label><div class="option-grid" style="grid-template-columns:repeat(2,1fr)">' + TYPES.map(function (x) {
          return '<a class="option' + (x.v === type ? ' selected' : '') + '" href="#' + withNext('/M4-01?type=' + x.v, ctx) + '">' + icon(x.icon) + '<span><span class="o-title">' + esc(x.label) + '</span><span class="o-sub">' + esc(x.sub) + '</span></span></a>';
        }).join('') + '</div></div>' +
        '<div class="grid grid-2"><div class="field"><label>Full name (as in ' + (type === 'citizen' ? 'citizenship' : 'passport') + ') <span class="req">*</span></label><input class="input" data-rn value="' + esc(u.name) + '"></div>' +
        '<div class="field"><label>Email <span class="req">*</span></label><input class="input" type="email" data-re value="' + esc(u.email) + '"></div>' +
        '<div class="field"><label>Mobile number <span class="req">*</span></label><div class="input-group"><div class="np-mob"><span class="np-cc" title="Country calling code (Nepal) — fixed">+977</span><input class="input" data-rm inputmode="numeric" maxlength="10" placeholder="98XXXXXXXX" value="' + esc(O.npMobile.digits(u.mobile)) + '"></div><button class="btn btn-secondary" style="border-radius:0 8px 8px 0" data-otp>Send OTP</button></div><span class="help">We send a one-time password by SMS and email.</span></div>' +
        '<div class="field"><label>One-time password</label><div data-otp-box>' + otpBoxes('') + '</div><span class="help" data-otp-help>Not sent yet</span></div>' +
        '<div class="field"><label>Password <span class="req">*</span></label><input class="input" type="password" data-pw value="Pokhara#2026"></div>' +
        '<div class="field"><label>Password rules</label><div data-pw-checks>' + pwChecks('Pokhara#2026') + '</div></div></div>' +
        '<label class="check mb-4"><input type="checkbox" checked><span class="text-sm">I agree to the <a href="#/terms">terms of use</a> and the <a href="#/privacy">privacy notice</a>. My data is used only to deliver NSWIIF services.</span></label>' +
        '<button class="btn btn-primary btn-lg btn-block" data-create data-user="' + t.user + '">' + icon('user-plus') + 'Create account</button>' +
        '<p class="text-center text-sm mt-4 mb-0">Already registered? <a href="#' + withNext('/M4-05', ctx) + '">Log in</a> · Government official? <a href="#/M4-07">Official log-in</a></p>', true);
    },
    mount: function (ctx, root) {
      var otpSent = false;
      O.on(root, 'click', '[data-otp]', function () {
        O.simulate({ system: 'otp', steps: ['Sending OTP by SMS…', 'Sending OTP by email…'], result: 'OTP sent — valid for 5 minutes' }).then(function () {
          otpSent = true;
          O.$('[data-otp-box]', root).innerHTML = otpBoxes('482913');
          var n = 45, help = O.$('[data-otp-help]', root);
          var t = setInterval(function () { n--; if (!help.isConnected) return clearInterval(t); help.textContent = n > 0 ? 'Code filled from SMS (demo). Resend in 0:' + String(n).padStart(2, '0') : 'Didn\'t get it? Resend'; if (n <= 0) clearInterval(t); }, 1000);
        });
      });
      O.$('[data-pw]', root).addEventListener('input', function (e) { O.$('[data-pw-checks]', root).innerHTML = pwChecks(e.target.value); });
      O.on(root, 'click', '[data-create]', function (e, el) {
        if (!otpSent) { O.ui.toast('Verify your mobile first', 'Click "Send OTP" to receive the one-time password.', 'warn'); return; }
        var E = O.engine, res, plan;
        var d = { name: O.$('[data-rn]', root).value.trim(), email: O.$('[data-re]', root).value.trim(), mobile: O.npMobile.format(O.$('[data-rm]', root).value), nationality: ctx.query.type === 'citizen' ? 'Nepali' : '' };
        if (d.name.length < 3 || E.normMobile(d.mobile).length < 7) { O.ui.toast('Enter your name and mobile number', '', 'warn'); return; }
        O.store.update(function (s) { res = E.registerInvestor(s, d); E.login(s, res.user); plan = E.attachDraft(s, res.user); }, { action: 'Investor account created', target: d.mobile });
        if (res.existing) { O.ui.toast('Already registered', 'This mobile belongs to ' + res.user.name + ' — you are signed in; no duplicate profile was created.', 'info'); O.go(nextOf(ctx, '/M9-01')); return; }
        O.ui.toast('Account created', (plan ? 'Your Know Your Approvals plan ' + plan.id + ' is saved to your profile. ' : '') + 'Next: verify your identity (e-KYC).', 'ok');
        O.go(withNext('/M4-02', ctx));
      });
    }
  });

  /* ---------------- M4-02 e-KYC ---------------- */
  O.screen({
    id: 'M4-02', route: '/M4-02', area: 'auth', title: 'Verify your identity', keep: true,
    render: function (ctx) {
      var p = O.persona();
      if (!p) return authCard('Verify your identity', 'Please sign up or log in first.', '<a class="btn btn-primary" href="#/M4-01">Sign up</a>');
      var citizen = p.nationality === 'Nepali';
      var status = p.kyc === 'verified' ? ui.chip('Verified', 'ok', 'shield-check') : p.kyc === 'pending' ? ui.chip('Pending verification', 'warn', 'clock') : ui.chip('Not verified', 'idle', 'shield');
      if (citizen) {
        return authCard('Verify with your National ID', 'Status: ' + status,
          '<div class="consent"><h4>' + icon('shield-check') + ' Consent</h4><p class="text-sm">The NSWIIF asks the <b>Nagarik App</b> (Government of Nepal) to share, once, with your approval:</p>' +
          '<ul class="text-sm"><li>Name, date of birth and photo</li><li>Citizenship and National ID number</li><li>Permanent address</li></ul>' +
          '<p class="text-sm mb-0"><b>Purpose:</b> to verify who you are, so agencies do not ask for notarised copies again. You can see every use of your data in the consent log.</p></div>' +
          '<button class="btn btn-primary btn-lg btn-block mt-4" data-nagarik>' + icon('fingerprint') + 'Verify with Nagarik App</button>' +
          '<p class="text-xs text-muted text-center mt-2">' + ui.simTag() + ' The real Nagarik App is not contacted in this demonstration.</p>');
      }
      return authCard('Verify your identity', 'Foreign nationals verify with a passport. Status: ' + status,
        '<div data-passport-area><label class="dropzone" data-drop><input type="file" accept="image/*,.pdf" hidden data-file>' + icon('upload', 'ic-xl') + '<b>Drop a scan or photo of your passport here</b><span class="text-sm text-muted">JPG, PNG or PDF, up to 5 MB · or <u>choose a file</u></span></label>' +
        '<div class="text-center mt-2"><button class="link-btn text-sm" data-sample>' + icon('wand-sparkles', 'ic-sm') + 'Use the sample passport (demo)</button></div></div>' +
        '<div data-read class="hidden"></div>', true);
    },
    mount: function (ctx, root) {
      var next = withNext('/M4-03', ctx);
      O.on(root, 'click', '[data-nagarik]', function () {
        O.simulate({ system: 'nagarik', qr: true, steps: ['Connecting to Nagarik App…', 'Waiting for your consent in the app…', 'Fetching National ID details…'], result: 'Identity verified via Nagarik App' })
          .then(function () { O.store.update(function (s) { var u = s.users.find(function (x) { return x.id === s.session.personaId; }); u.kyc = 'verified'; }, { action: 'e-KYC verified (Nagarik App)' }); O.go(next); });
      });
      function read() {
        O.simulate({ system: 'nid', title: 'Passport check', subtitle: 'Machine-readable zone (MRZ) reader', steps: ['Uploading securely…', 'Reading the passport (MRZ)…', 'Checking validity…'], result: 'Passport details read' }).then(function () {
          var p = O.persona();
          var box = O.$('[data-read]', root);
          O.$('[data-passport-area]', root).classList.add('hidden');
          box.classList.remove('hidden');
          box.innerHTML = ui.alert('ok', 'We read these details from your passport', 'Please check them. Fields marked "from passport" were filled automatically.') +
            '<div class="grid grid-2 mt-4">' + [['Full name', p.name], ['Passport number', p.passport || 'NO-31847502'], ['Nationality', p.nationality], ['Date of birth', '14 Mar 1979'], ['Date of expiry', '02 Jul 2031'], ['Issuing country', 'Norway']].map(function (f) {
              return '<div class="field"><label>' + f[0] + ' ' + ui.sourceTag('passport') + '</label><input class="input" value="' + esc(f[1]) + '"></div>';
            }).join('') + '</div>' +
            '<div class="grid grid-2 mt-2"><button class="btn btn-primary" data-verify-online>' + icon('video') + 'Verify online now (video check)</button><button class="btn btn-secondary" data-verify-desk>' + icon('building') + 'Verify at the NSWIIF desk</button></div>' +
            '<p class="text-xs text-muted mt-2">While verification is pending you can browse and save drafts, but cannot submit applications.</p>';
        });
      }
      O.on(root, 'click', '[data-sample]', read);
      var file = O.$('[data-file]', root);
      if (file) file.addEventListener('change', read);
      var drop = O.$('[data-drop]', root);
      if (drop) {
        ['dragover', 'dragenter'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
        drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
        drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); read(); });
      }
      O.on(root, 'click', '[data-verify-online]', function () {
        O.simulate({ system: 'nid', title: 'Video identity check', subtitle: 'Face match with passport photo', steps: ['Starting camera…', 'Matching face to passport photo…'], result: 'Identity verified' })
          .then(function () { O.store.update(function (s) { s.users.find(function (x) { return x.id === s.session.personaId; }).kyc = 'verified'; }, { action: 'e-KYC verified (passport + video)' }); O.ui.toast('Identity verified', 'You can now apply for services.', 'ok'); O.go(next); });
      });
      O.on(root, 'click', '[data-verify-desk]', function () {
        O.store.update(function (s) { s.users.find(function (x) { return x.id === s.session.personaId; }).kyc = 'pending'; }, { action: 'e-KYC pending (desk)' });
        O.ui.toast('Visit the NSWIIF desk', 'Bring your passport. Until then you can save drafts but not submit.', 'info'); O.go(next);
      });
    }
  });

  /* ---------------- M4-03 Link to a business ---------------- */
  O.screen({
    id: 'M4-03', route: '/M4-03', area: 'auth', title: 'Link to a business', keep: true,
    render: function (ctx) {
      var p = O.persona();
      if (!p) return authCard('Link to a business', 'Please log in first.', '<a class="btn btn-primary" href="#/M4-05">Log in</a>');
      var kya = (O.store.get().session.kyaDraft || {}).answers || {};
      var biz = O.business();
      return authCard('Link your account to a business', 'Applications are made on behalf of a business. Link an existing company, or start a new one.',
        '<div class="grid grid-2">' +
          '<div class="card card-pad" style="box-shadow:none"><h4>' + icon('search') + ' An existing company</h4><div class="field"><label>Company registration number or PAN</label><input class="input" data-regno placeholder="e.g. 201876/080/081"></div>' +
          '<button class="btn btn-secondary btn-block" data-fetch>' + icon('download') + 'Fetch from company register</button><div data-fetched class="mt-4"></div></div>' +
          '<div class="card card-pad" style="box-shadow:none;border-color:var(--blue-500)"><h4>' + icon('sprout') + ' I am setting up a new business</h4>' +
          '<div class="field"><label>Proposed name (English)</label><input class="input" data-name-en value="' + esc(biz ? biz.name : '') + '"></div>' +
          '<div class="field"><label>Proposed name (Nepali)</label><input class="input" data-name-ne value="' + esc(biz ? biz.nameNe : '') + '"></div>' +
          '<div class="field"><label>Sector ' + (kya.sector ? ui.sourceTag('Know Your Approvals') : '') + '</label><input class="input locked" readonly value="' + esc(((O.data.SECTORS.find(function (s) { return s.id === (kya.sector || (biz && biz.sector)); }) || {}).label) || '') + '"></div>' +
          '<div class="field"><label>Your role</label><select class="select"><option>Director</option><option>Authorised signatory</option><option>Promoter</option></select></div>' +
          '<button class="btn btn-primary btn-block" data-new>' + icon('plus') + 'Create business profile</button></div>' +
        '</div>', true);
    },
    mount: function (ctx, root) {
      var next = nextOf(ctx, '/M5-01');
      O.on(root, 'click', '[data-fetch]', function () {
        O.simulate({ system: 'camis', steps: ['Connecting to CAMIS…', 'Fetching company record…'], result: 'Company found' }).then(function () {
          O.$('[data-fetched]', root).innerHTML = ui.alert('info', 'Demo', 'In this journey the investor is setting up a new business. Linking an existing company is shown with the consultant persona.');
        });
      });
      O.on(root, 'click', '[data-new]', function () {
        var en = O.$('[data-name-en]', root).value, ne = O.$('[data-name-ne]', root).value;
        O.store.update(function (s) {
          var me = s.users.find(function (x) { return x.id === s.session.personaId; });
          var b = (me.businesses || []).indexOf(s.session.businessId) > -1 && s.businesses.find(function (x) { return x.id === s.session.businessId; });
          if (!b) { var prj = O.engine.newProject(s, me, (s.session.kyaDraft || {}).answers || {}); b = s.businesses.find(function (x) { return x.id === prj.businessId; }); }
          b.name = en || b.name; b.nameNe = ne || b.nameNe; b.status = 'new';
          var k = (s.session.kyaDraft || {}).answers;
          if (b && k && k.investment) { b.investment = k.investment; }
        }, { action: 'Business profile created', detail: en });
        O.ui.toast('Business profile created', 'It fills in automatically as approvals are issued.', 'ok');
        O.go(next);
      });
    }
  });

  /* ---------------- M4-05 Log in ---------------- */
  O.screen({
    id: 'M4-05', route: '/M4-05', aliases: ['/login'], area: 'auth', title: 'Log in', keep: true,
    render: function (ctx) {
      var inv = O.store.get().users.filter(function (u) { return u.role === 'investor'; });
      return authCard('Log in', 'One login for every NSWIIF service and linked agency portals.',
        '<div class="field"><label>Registered mobile number</label>' + O.ui.mobileField('data-lm', (inv[0] || {}).mobile || '', { help: false }) + '<span class="help">Demo: ' + inv.map(function (u) { return esc(u.name) + ' ' + esc(u.mobile); }).join(' · ') + '</span></div>' +
        '<div class="field"><label>Password</label><input class="input" type="password" value="demo-password"></div>' +
        '<button class="btn btn-primary btn-lg btn-block" data-login>' + icon('log-in') + 'Log in with OTP</button>' +
        '<div class="divider-label mt-4 mb-4">or</div>' +
        '<button class="btn btn-secondary btn-lg btn-block" data-nagarik-login>' + icon('fingerprint') + 'Log in with Nagarik App</button>' +
        '<p class="text-center text-sm mt-4 mb-0">New here? <a href="#' + withNext('/M4-01', ctx) + '">Create an account</a> · <a href="#/M4-07">Government official log-in</a></p>');
    },
    mount: function (ctx, root) {
      function done(uid) {
        var plan; O.store.update(function (s) { var u0 = s.users.find(function (x) { return x.id === uid; }); O.engine.login(s, u0); plan = O.engine.attachDraft(s, u0); }, { action: 'Investor logged in', target: uid });
        var u = O.persona();
        O.ui.toast('Welcome, ' + u.name.split(' ')[0], plan ? 'Your Know Your Approvals plan ' + plan.id + ' is now saved to your profile.' : 'You are logged in.', 'ok');
        O.go(nextOf(ctx, '/M9-01'));
      }
      O.on(root, 'click', '[data-login]', function () {
        if (!O.npMobile.valid(O.$('[data-lm]', root).value)) { O.ui.toast('Check the mobile number', O.npMobile.error, 'warn'); return; }
        var found = O.engine.findInvestorByMobile(O.store.get(), O.npMobile.format(O.$('[data-lm]', root).value));
        if (!found) { O.ui.toast('Mobile number not registered', 'Create an account instead — your Know Your Approvals plan will be kept.', 'warn'); return; }
        var uid = found.id;
        O.simulate({ system: 'otp', steps: ['Checking password…', 'Sending OTP to your mobile…', 'OTP confirmed'], result: 'Logged in' }).then(function () { done(uid); });
      });
      O.on(root, 'click', '[data-nagarik-login]', function () {
        O.simulate({ system: 'nagarik', qr: true, steps: ['Connecting to Nagarik App…', 'Waiting for approval in the app…'], result: 'Signed in with Nagarik App' }).then(function () { done('u-cons'); });
      });
    }
  });

  /* ---------------- M4-07 Official log-in ---------------- */
  O.screen({
    id: 'M4-07', route: '/M4-07', area: 'auth', title: 'Official log-in', keep: true,
    render: function () {
      var off = O.store.get().users.filter(function (u) { return u.role !== 'investor'; });
      return authCard('Government official log-in', 'Separate entry for officials. Multi-factor login is compulsory.',
        '<div class="field"><label>Official user ID</label><input class="input" value="doi.desk.anjana"></div>' +
        '<div class="field"><label>Password</label><input class="input" type="password" value="demo-password"></div>' +
        '<div class="field"><label>Authenticator code (MFA) <span class="req">*</span></label>' + otpBoxes('731052') + '</div>' +
        '<div class="field"><label>Log in as (role)</label><select class="select" data-role>' + off.map(function (u) { return '<option value="' + u.id + '">' + esc(O.data.ROLE_LABELS[u.role] + ' — ' + u.name + ' (' + (u.agency === 'OIBN' ? 'Invest Nepal' : u.agency ? O.agency(u.agency).short : 'organisation chosen at log-in') + ')') + '</option>'; }).join('') + '</select>' +
        '<span class="help">Officials who hold more than one role choose one per session.</span></div>' +
        '<button class="btn btn-primary btn-lg btn-block" data-login>' + icon('shield-check') + 'Log in securely</button>' +
        '<p class="text-xs text-muted mt-4 mb-0">' + icon('scroll-text', 'ic-sm') + ' All official actions are recorded in a tamper-evident audit log.</p>');
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-login]', function () {
        var uid = O.$('[data-role]', root).value;
        O.simulate({ system: 'otp', title: 'Multi-factor authentication', steps: ['Checking credentials…', 'Verifying authenticator code…'], result: 'Signed in' }).then(function () {
          O.setPersona(uid);
          var u = O.persona();
          if (u.device === 'tablet') location.href = 'tablet.html'; else if (u.device === 'mobile') location.href = 'mobile.html'; else O.go(O.shell.homeFor(u).slice(1));
        });
      });
    }
  });
})(window.OSSC);
